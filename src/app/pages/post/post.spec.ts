import { WritableSignal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { recordedRounds } from '../../testing/recorded-rounds';
import { Post } from './post';
import type { PostFrame } from './post-frame';
import { fillings, type Letter, mendings } from './post-letters';
import { POST_CARDS } from './post-levels';
import { postTranslations } from './post-messages';
import { PostScores } from './post-scores';
import { solve } from './post-solver';
import {
  type Card,
  fieldName,
  fly,
  houseOf,
  onPlan,
  type Token,
  type Village,
} from './post-village';

const en = postTranslations.en;
const LEVELS = POST_CARDS.map(({ stage }) => stage);

/** Moves time on in quarter seconds, letting the page and its effects catch up at each step. */
function step(fixture: ComponentFixture<unknown>, ms: number) {
  for (let t = 0; t < ms; t += 250) {
    vi.advanceTimersByTime(Math.min(250, ms - t));
    fixture.detectChanges();
  }
}

/**
 * A whole round is a few hundred taps. Angular takes that many changes for an endless loop unless
 * the browser gets a turn in between, as it always does after a real tap.
 */
const browserTurn = () => Promise.resolve();

interface Internals {
  round: WritableSignal<{
    letters: readonly Letter[];
    village: Village;
    comebackOf: readonly (number | null)[];
    index: number;
    phase: string;
    showing: boolean;
    desk: { route: readonly Token[]; mark: number | null };
    results: readonly boolean[];
    score: number;
    slips: number;
    streak: number;
    rain: boolean;
    complete: boolean;
  }>;
  letter(): Letter;
  frame(): PostFrame;
  nextTap(): string | null;
  secondsLeft(): number;
}

function setup(id: string, pace = 'off') {
  localStorage.setItem('feenland.post-pace.v1', pace);
  TestBed.configureTestingModule({
    imports: [Post],
    providers: [
      provideRouter([]),
      { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id })) } },
    ],
  });
  const fixture = TestBed.createComponent(Post);
  fixture.detectChanges();
  const page = fixture.nativeElement as HTMLElement;
  const game = fixture.componentInstance as unknown as Internals;
  const click = (selector: string, index = 0) => {
    const button = page.querySelectorAll<HTMLButtonElement>(selector)[index];
    if (!button) throw new Error(`No ${selector} ${index}`);
    button.click();
    // A finger is never faster than a frame.
    vi.advanceTimersByTime(20);
    fixture.detectChanges();
  };
  const press = (key: string) => {
    document.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
    fixture.detectChanges();
  };
  const home = () => houseOf(game.round().village, game.letter().to).at;
  const arrives = (route: readonly Token[]) =>
    fly(
      game.round().village,
      game.letter().start,
      route,
      home(),
      game.letter().pickups,
      game.letter().rules,
    ).landing === 'home';
  const until = (phase: string) => {
    for (let t = 0; t < 40 && game.round().phase !== phase; t++) step(fixture, 500);
    expect(game.round().phase).toBe(phase);
  };
  const card = (one: Token) => click(`.pile-card[data-card=${one}]`);
  const route = () => {
    const { start, pickups, loop, most, rules, pile } = game.letter();
    const cards = pile.filter((one): one is Card => one !== 'open');
    return solve(game.round().village, start, home(), pickups, { loop, most, rules, cards })!.route;
  };
  /** Lays the shortest way there is. */
  const lay = (cards = route()) => {
    for (const one of cards) {
      if (one === 'close') click('.end-place');
      else card(one);
    }
  };
  const fit = () => {
    const { given, gaps, pile } = game.letter();
    const right = fillings(given, gaps, pile).find(arrives)!;
    for (const gap of gaps) card(right[gap]!);
  };
  const mend = (well = true) => {
    const { given } = game.letter();
    const right = mendings(given).find(arrives)!;
    const at = right.findIndex((one, index) => one !== given[index]);
    click('app-post-strip .tile', at);
    card(
      well
        ? right[at]!
        : (['ahead', 'left', 'right'] as const).find(
            (one) => one !== right[at] && one !== given[at],
          )!,
    );
  };
  const houses = (selector: string) => [...page.querySelectorAll<HTMLButtonElement>(selector)];
  /** The button of the right house, or of a wrong one that is still free. */
  const pick = (well = true) => {
    const { mode, options, to } = game.letter();
    if (mode === 'plan') {
      const before = game.round().phase;
      for (const spot of houses('.spot:not(.tried)')) {
        const at = spot.style;
        const { x, y } = planned(game);
        if ((+at.gridColumn - 1 === x && +at.gridRow - 1 === y) !== well) continue;
        spot.click();
        fixture.detectChanges();
        return before;
      }
      throw new Error('No house on the plan');
    }
    const at = well ? options.indexOf(to) : options.findIndex((who, n) => who !== to && free(n));
    click('.choices button', at);
    return '';
  };
  const free = (at: number) => !houses('.choices button')[at]!.classList.contains('tried');
  const solveIt = () => {
    until('lay');
    const { mode } = game.letter();
    if (mode === 'lay') lay();
    else if (mode === 'gaps') fit();
    else if (mode === 'mend') mend();
    else pick();
    if (mode === 'lay' || mode === 'gaps' || mode === 'mend') click('.fly');
    until('home');
  };
  const goOn = () => {
    click('button.next');
    step(fixture, 1000);
  };
  return {
    fixture,
    page,
    game,
    click,
    press,
    card,
    lay,
    route,
    mend,
    pick,
    solve: solveIt,
    goOn,
    until,
    start: () => {
      click('.start-dock button');
      step(fixture, 1000);
    },
    laid: () => game.round().desk.route,
    hint: () => page.querySelector('.hint')?.textContent?.trim() ?? '',
    question: () => page.querySelector('.question')!.textContent!.trim(),
  };
}
/** Where the wanted house lies on the plan, turned or not. */
function planned(game: Internals) {
  const { turn, to } = game.letter();
  let { x, y } = houseOf(game.round().village, to).at;
  for (let n = 0; n < turn; n++) [x, y] = [4 - y, x];
  return { x, y };
}

describe('The Dragon Post', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('opens on the level card with the film, the pace and the album, timer off', () => {
    const { page, start, game } = setup('post-3');
    expect(page.querySelectorAll('.ui-level')).toHaveLength(20);
    expect(page.querySelector('.ui-level[aria-current="page"]')!.textContent!.trim()).toBe('3');
    expect(page.querySelector('app-post-demo')).not.toBeNull();
    expect(page.querySelectorAll('.album app-post-stamp')).toHaveLength(40);
    expect(page.querySelectorAll('.ui-pace-card input')).toHaveLength(4);
    start();
    expect(game.frame().sky).toBeNull();
    expect(page.querySelector('ui-time-track')).toBeNull();
  });

  it('shows at once where every card of a first letter leads', () => {
    const { game, page, start, card, click, route, until } = setup('post-1');
    start();
    expect(game.frame().ghost).toBeNull();
    expect(page.querySelector('.strip .hint')!.textContent).toBe(en.routeHint);
    const { start: from } = game.letter();
    expect(from.heading).toBe(0);
    card('ahead');
    expect(game.frame().ghost!.pose).toEqual({ ...from, y: from.y - 1 });
    expect(game.frame().trail).toHaveLength(2);
    expect(page.querySelector('.strip .hint')).toBeNull();
    card('right');
    expect(game.frame().ghost!.pose).toEqual({ ...from, y: from.y - 1, heading: 1 });
    // The real dragon has not moved, and the goal stays lit.
    expect(game.frame().pose).toEqual(from);
    expect(game.frame().to).toBe(game.letter().to);
    click('.tool', 3);
    expect(game.frame().ghost).toBeNull();
    for (const one of route()) card(one);
    click('.fly');
    expect(game.frame().ghost).toBeNull();
    until('home');
  });

  it('hides the way where it is planned in the head, until a letter went wrong twice', () => {
    const { game, start, card, click, until } = setup('post-4');
    start();
    const { village, letters } = game.round();
    const { start: from } = letters[0]!;
    // Out of the village, or against whatever is in the way: never home without the letter.
    const wrong = (['left', 'right'] as const).find(
      (one) => fly(village, from, [one, 'ahead'], from).landing !== 'home',
    )!;
    for (let miss = 0; miss < 2; miss++) {
      if (miss === 0) card(wrong);
      expect(game.frame().ghost).toBeNull();
      click('.fly');
      until('miss');
      until('lay');
    }
    expect(game.frame().ghost!.pose.x).toBe(from.x);
    expect(game.frame().ghost!.pose.heading).not.toBe(from.heading);
  });

  it('flies exactly what was laid, and lights the card that is flown', () => {
    const { fixture, page, start, lay, route, click, game, until } = setup('post-2');
    start();
    const { start: from } = game.letter();
    expect(game.frame().pose).toEqual(from);
    const way = route();
    lay(way);
    expect(page.querySelectorAll('app-post-strip .tile:not(.end-place)')).toHaveLength(way.length);
    click('.fly');
    const flight = fly(
      game.round().village,
      from,
      way,
      houseOf(game.round().village, game.letter().to).at,
    );
    const lit: number[] = [];
    for (let t = 0; t < 200 && game.round().phase === 'fly'; t++) {
      vi.advanceTimersByTime(60);
      fixture.detectChanges();
      const now = page.querySelector('app-post-strip .lit');
      const at = [...page.querySelectorAll('app-post-strip .tile')].indexOf(now!);
      if (at >= 0 && lit.at(-1) !== at) {
        lit.push(at);
        expect(game.frame().pose).toEqual(flight.steps[at]!.pose);
      }
    }
    expect(lit).toEqual(way.map((_, index) => index));
    until('home');
    expect(game.round().results).toEqual([true]);
    expect(page.querySelector('ui-reward-burst')).not.toBeNull();
    expect(TestBed.inject(PostScores).stamps()).toBe(1);
  });

  it('keeps the cards after a miss, says where to look and names no card', () => {
    const { page, start, lay, route, card, click, until, hint, game, laid } = setup('post-2');
    start();
    const way = route();
    lay(way.slice(0, -1));
    click('.fly');
    until('miss');
    expect(hint()).toContain(en.hintLead);
    expect(hint()).toContain(en.lookCount);
    expect(hint()).not.toMatch(/\d/);
    until('lay');
    expect(laid()).toEqual(way.slice(0, -1));
    expect(game.frame().pose).toEqual(game.letter().start);
    // The hint stays, and only the missing card is needed.
    expect(hint()).toContain(en.lookCount);
    card(way.at(-1)!);
    click('.fly');
    until('home');
    expect(game.round().results).toEqual([false]);
    expect(page.querySelector('.hint')).toBeNull();
  });

  it('mends a way without starting over: in between, moved, taken out', () => {
    const { page, start, card, click, laid } = setup('post-3');
    start();
    for (const one of ['ahead', 'ahead', 'left'] as const) card(one);
    click('app-post-strip .tile', 0);
    card('right');
    expect(laid()).toEqual(['ahead', 'right', 'ahead', 'left']);
    const tool = (label: string) => click(`.tool[aria-label="${label}"]`);
    tool(en.toolOn);
    expect(laid()).toEqual(['ahead', 'ahead', 'right', 'left']);
    tool(en.toolBack);
    tool(en.toolOut);
    expect(laid()).toEqual(['ahead', 'ahead', 'left']);
    click('.end-place');
    card('ahead');
    expect(laid()).toEqual(['ahead', 'ahead', 'left', 'ahead']);
    tool(en.toolClear);
    expect(laid()).toEqual([]);
    expect(page.querySelector<HTMLButtonElement>('.fly')!.disabled).toBe(true);
  });

  it('is played with the keyboard alone', () => {
    const { start, press, route, until, laid, game } = setup('post-2');
    start();
    press('ArrowLeft');
    press('Backspace');
    expect(laid()).toEqual([]);
    const keys = { ahead: 'ArrowUp', left: 'ArrowLeft', right: 'ArrowRight' } as const;
    for (const one of route()) press(keys[one as keyof typeof keys]);
    press('Enter');
    until('home');
    press('Enter');
    expect(game.round().index).toBe(1);
  });

  it('takes any way that arrives, and lets the child look for a shorter one', () => {
    const { page, start, click, card, route, lay, until, game } = setup('post-12');
    start();
    // Turning once round first costs four cards and changes nothing.
    const { most, best } = game.letter();
    expect(most).toBeGreaterThanOrEqual(best + 4);
    for (let n = 0; n < 4; n++) card('left');
    lay(route());
    click('.fly');
    until('home');
    expect(game.round().results).toEqual([true]);
    const before = game.round().score;
    click('.shorter');
    until('lay');
    for (let n = 0; n < 4; n++) {
      click('app-post-strip .tile', 0);
      click(`.tool[aria-label="${en.toolOut}"]`);
    }
    click('.fly');
    until('home');
    expect(game.round().score).toBe(before + 10);
    expect(game.round().results).toEqual([true]);
    expect(page.querySelector('.shorter')).toBeNull();
    expect(page.querySelector('.status')!.textContent).toContain(en.shorterYes);
  });

  it('shows the spoilt way once, and that flight is not the child’s', () => {
    const { start, game, until, mend, click, hint, laid } = setup('post-7');
    start();
    expect(game.round().showing).toBe(true);
    until('miss');
    expect(game.round().slips).toBe(0);
    until('lay');
    expect(laid()).toEqual(game.letter().given);
    mend(false);
    click('.fly');
    until('miss');
    expect(game.round().slips).toBe(1);
    expect(hint()).not.toMatch(/\d/);
    until('lay');
    click('.reset');
    expect(laid()).toEqual(game.letter().given);
    mend();
    click('.fly');
    until('home');
    expect(game.round().results).toEqual([false]);
  });

  it('keeps a wrong house on the table, greyed, and points at none', () => {
    const { page, start, pick, until, hint, game } = setup('post-8');
    start();
    pick(false);
    expect(page.querySelectorAll('.choice.tried')).toHaveLength(1);
    expect(page.querySelector('.choice.tried')!.getAttribute('aria-disabled')).toBe('true');
    expect(hint()).toContain(en.lookFollow);
    // Never a halo once a choice is gone, and no name of the right house anywhere.
    expect(game.nextTap()).toBeNull();
    expect(game.frame().to).toBeNull();
    pick(false);
    expect(hint()).toContain(en.lookFinger);
    pick();
    until('home');
    expect(game.round().results).toEqual([false]);
  });

  it('looks for a house on the turned plan without showing it in the village', () => {
    const { page, start, pick, until, game, solve, goOn } = setup('post-10');
    start();
    while (game.letter().mode !== 'plan') {
      solve();
      goOn();
    }
    pick(false);
    expect(page.querySelectorAll('.spot.tried')).toHaveLength(1);
    expect(page.querySelector('.hint')!.textContent).toContain(en.lookTurned);
    pick();
    until('home');
    expect(game.round().results.at(-1)).toBe(false);
  });

  it('says the plan in words, with the star and never whose house is where', () => {
    const { page, start, game, solve, goOn } = setup('post-10');
    start();
    while (game.letter().mode !== 'spot') {
      solve();
      goOn();
    }
    const { village } = game.round();
    const { to, turn } = game.letter();
    const words = page.querySelector('app-post-plan .sr-only')!.textContent;
    const star = fieldName(onPlan(houseOf(village, to).at, turn));
    expect(words).toContain(en.planStar.replace('{at}', star));
    expect(words).toContain(
      en.boardOffice.replace('{at}', fieldName(onPlan(village.office, turn))),
    );
    const squares = village.houses.map(({ at }) => fieldName(onPlan(at, turn))).sort();
    expect(words).toContain(en.planHouses.replace('{at}', squares.join(', ')));
    for (const { who } of village.houses) expect(words).not.toContain(en[who]);
  });

  it('counts the levels in the order they are played, whatever their ids', () => {
    const { page } = setup('post-15');
    const row = [...page.querySelectorAll('.ui-level')].map((one) => one.textContent!.trim());
    expect(row).toEqual(LEVELS.map((_, index) => `${index + 1}`));
    expect(page.querySelector('.ui-level[aria-current="page"]')!.textContent!.trim()).toBe('5');
    expect(page.querySelector('app-game-header')!.textContent).toContain('Level 5 of 20');
  });

  it('calls at the houses of a mail round one after the other', () => {
    const { page, start, lay, click, until, game, hint, question } = setup('post-15');
    start();
    const { stops, to } = game.letter();
    expect(page.querySelectorAll('.round .picture')).toHaveLength(2);
    expect(page.querySelector('.for')!.textContent).toBe(
      `In this order: ${en[stops[0]!]}, ${en[to]}`,
    );
    expect(question()).toBe(en.askStops);
    expect(game.frame().stops!.map(({ who, nr, done }) => [who, nr, done])).toEqual([
      [stops[0], 1, false],
      [to, 2, false],
    ]);
    expect(game.frame().loose).toEqual([]);
    // Only as far as the first house.
    const { village } = game.round();
    const first = solve(village, game.letter().start, houseOf(village, stops[0]!).at)!.route;
    lay(first);
    click('.fly');
    until('miss');
    expect(game.frame().stops![0]!.done).toBe(true);
    expect(hint()).toContain(en.sawFirstOnly);
    until('lay');
    expect(game.frame().stops![0]!.done).toBe(false);
    click(`.tool[aria-label="${en.toolClear}"]`);
    lay();
    click('.fly');
    until('home');
    expect(game.frame().stops!.every(({ done }) => done)).toBe(true);
  });

  it('has compass cards, on the keyboard too, in the letters of the language', () => {
    localStorage.setItem('feenland.locale', 'de');
    const { page, start, press, laid, game } = setup('post-16');
    start();
    const cards = [...page.querySelectorAll('.pile-card')];
    expect(cards.map((one) => one.textContent!.trim())).toEqual(['N', 'O', 'S', 'W']);
    expect(cards[1]!.getAttribute('aria-label')).toBe('Ein Feld nach Osten');
    expect(game.frame().compass!.letters).toEqual(['N', 'O', 'S', 'W']);
    for (const key of ['o', 'ArrowUp', 'n']) press(key);
    expect(laid()).toEqual(['east', 'north']);
    expect(page.querySelector('.board .sr-only')!.textContent).toMatch(/Nach Norden geht es /);
  });

  it('leaves out the card for one turn, and says so', () => {
    const { page, start, question } = setup('post-17');
    start();
    expect(page.querySelectorAll('.pile-card')).toHaveLength(2);
    expect(page.querySelector('.pile-card[data-card=right]')).toBeNull();
    expect(question()).toBe(en.askNoRight);
  });

  it('counts the ready-made card once and prints its three cards on it', () => {
    const { page, start, card, game } = setup('post-19');
    start();
    const { rules, most } = game.letter();
    expect(page.querySelectorAll('.pile-card[data-card=pack] g')).toHaveLength(3);
    expect(page.querySelector('.pile-card[data-card=pack]')!.getAttribute('aria-label')).toMatch(
      /^Three in one: .+, .+, .+$/,
    );
    card('pack');
    expect(page.querySelector('.count')!.textContent).toContain(`1 / ${most}`);
    expect(game.frame().ghost!.pose).toEqual(
      fly(game.round().village, game.letter().start, ['pack'], game.letter().start, [], rules).end,
    );
  });

  it('asks how often a loop goes round, and flies the wrong number too', () => {
    const { page, start, card, click, until, game, hint, press } = setup('post-20');
    start();
    const { given, gaps, pile } = game.letter();
    const right = given[gaps[0]!]!;
    expect(page.querySelector('app-post-strip [data-card=open]')!.textContent).toContain('?');
    expect(page.querySelectorAll('.pile-card')).toHaveLength(4);
    card(pile.find((one) => one !== right)!);
    click('.fly');
    until('miss');
    expect(hint()).toContain(en.lookTimes);
    until('lay');
    press(right.slice(1));
    expect(page.querySelector('app-post-strip .end')!.textContent!.trim()).toBe(
      `×${right.slice(1)}`,
    );
    click('.fly');
    until('home');
    expect(game.round().results).toEqual([false]);
  });

  it.each(LEVELS)('level %i can be played to the end', async (level) => {
    const rounds = recordedRounds();
    const { start, solve, goOn, game, page } = setup(`post-${level}`);
    start();
    const { length } = game.round().letters;
    for (let letter = 0; letter < length; letter++) {
      solve();
      goOn();
      await browserTurn();
    }
    expect(game.round().complete).toBe(true);
    expect(rounds()).toEqual([
      { levelId: `post-${level}`, stars: 3, correct: length, mistakes: 0 },
    ]);
    expect(page.querySelector('app-level-winnings')).not.toBeNull();
  });

  it('brings a missed letter back as another one, and counts first tries only', async () => {
    const rounds = recordedRounds();
    const { start, card, click, until, solve, goOn, game, page } = setup('post-1');
    start();
    const own = game.round().letters.length;
    for (let n = 0; n < game.letter().best + 1; n++) card('ahead');
    click('.fly');
    until('miss');
    until('lay');
    click(`.tool[aria-label="${en.toolClear}"]`);
    solve();
    expect(game.round().letters).toHaveLength(own + 1);
    expect(game.round().comebackOf[own - 1]).toBe(0);
    expect(page.querySelectorAll('.slot.comeback')).toHaveLength(1);
    goOn();
    for (let letter = 1; letter <= own; letter++) {
      solve();
      goOn();
      await browserTurn();
    }
    expect(game.round().complete).toBe(true);
    expect(rounds()).toEqual([{ levelId: 'post-1', stars: 3, correct: own - 1, mistakes: 1 }]);
    // Six letters of its own: the second chance is not listed as one more.
    expect(page.querySelectorAll('.letters li')).toHaveLength(own);
  });

  it('gives a tailwind after three first tries in a row and doubles the letter', async () => {
    const { start, solve, goOn, game } = setup('post-1');
    start();
    for (let letter = 0; letter < 3; letter++) {
      expect(game.frame().tailwind).toBe(false);
      solve();
      goOn();
      await browserTurn();
    }
    expect(game.frame().tailwind).toBe(true);
    const before = game.round().score;
    solve();
    expect(game.round().score - before).toBeGreaterThanOrEqual(40);
  });

  it('lets it rain without taking anything away, and the sun shines again on the next', async () => {
    const { fixture, page, start, solve, goOn, game } = setup('post-1', 'fast');
    start();
    expect(game.frame().sky).toBeGreaterThan(0.8);
    for (let second = 0; second < 45; second++) {
      step(fixture, 1000);
      await Promise.resolve();
    }
    expect(game.round().rain).toBe(true);
    expect(page.querySelector('.status')!.textContent).toContain(en.statusRain);
    solve();
    expect(game.round().results).toEqual([true]);
    expect(game.round().score).toBe(20);
    goOn();
    expect(game.round().rain).toBe(false);
    solve();
    expect(game.round().score).toBe(55);
  });

  it('stands still while the help is open: the clouds and the dragon wait', () => {
    const { fixture, page, start, lay, click, game } = setup('post-2', 'normal');
    start();
    lay();
    const left = game.secondsLeft();
    click('.help');
    expect(page.querySelector('ui-coach-dialog app-post-demo')).not.toBeNull();
    step(fixture, 10_000);
    expect(game.secondsLeft()).toBe(left);
    page
      .querySelector('ui-coach-dialog')!
      .querySelectorAll('button')[0]!
      .dispatchEvent(new Event('click'));
  });

  it('gives every letter a number of its own, also in the next round', async () => {
    const { start, solve, goOn, game, click } = setup('post-1');
    start();
    const seen = [game.frame().letter];
    while (!game.round().complete) {
      solve();
      goOn();
      await browserTurn();
      if (!game.round().complete) seen.push(game.frame().letter);
    }
    click('.outcome-actions button');
    seen.push(game.frame().letter);
    expect(new Set(seen).size).toBe(seen.length);
  });

  it('shows the time as a cloud on the track, until it rains', async () => {
    const { page, start, fixture, game } = setup('post-1', 'fast');
    start();
    expect(page.querySelector('ui-time-track[data-state="running"]')).not.toBeNull();
    for (let t = 0; t < 100 && !game.round().rain; t++) {
      step(fixture, 1000);
      await browserTurn();
    }
    expect(game.round().rain).toBe(true);
    expect(page.querySelector('ui-time-track[data-state="over"]')).not.toBeNull();
  });

  it('says the village in words for whoever does not see it', () => {
    localStorage.setItem('feenland.locale', 'de');
    const { page, start } = setup('post-11');
    start();
    const words = page.querySelector('.board .sr-only')!.textContent!;
    expect(words).toMatch(/Der Drache steht auf [A-E][1-5] und schaut /);
    expect(words).toMatch(/Post [A-E][1-5]\./);
    expect(words).not.toMatch(/[{}]/);
  });
});
