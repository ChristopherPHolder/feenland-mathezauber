import type { WritableSignal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { recordedRounds } from '../../testing/recorded-rounds';
import { Express } from './express';
import { type Board, boardOf } from './express-board';
import type { ExpressFrame } from './express-frame';
import { expressTranslations } from './express-messages';
import type { Riddle, SeatRiddle } from './express-riddles';
import { CRATES, fillSquare, FIELDS, fits, type Square } from './express-squares';
import { ANIMALS } from './express-things';
import { thingName } from './express-words';

const en = expressTranslations.en;
const LEVELS = Array.from({ length: 20 }, (_, index) => index + 1);

/** Moves time on in quarter seconds, letting the page and its effects catch up at each step. */
function step(fixture: ComponentFixture<unknown>, ms: number) {
  for (let t = 0; t < ms; t += 250) {
    vi.advanceTimersByTime(Math.min(250, ms - t));
    fixture.detectChanges();
  }
}
/**
 * A whole journey is a few hundred taps. Angular takes that many changes for an endless loop
 * unless the browser gets a turn in between, as it always does after a real tap.
 */
const browserTurn = () => Promise.resolve();

interface Internals {
  round: WritableSignal<{
    riddles: readonly Riddle[];
    comebackOf: readonly (number | null)[];
    index: number;
    phase: string;
    board: Board;
    picked: string | null;
    square: Square;
    needed: readonly number[];
    results: readonly boolean[];
    score: number;
    slips: number;
    streak: number;
    late: boolean;
    complete: boolean;
  }>;
  riddle(): Riddle;
  frame(): ExpressFrame;
  waiting(): readonly { item: string }[];
  nextTap(): string | null;
  secondsLeft(): number;
}

function setup(id: string, pace = 'off') {
  localStorage.setItem('feenland.express-pace.v1', pace);
  TestBed.configureTestingModule({
    imports: [Express],
    providers: [
      provideRouter([]),
      { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id })) } },
    ],
  });
  const fixture = TestBed.createComponent(Express);
  fixture.detectChanges();
  const page = fixture.nativeElement as HTMLElement;
  const game = fixture.componentInstance as unknown as Internals;
  const all = (selector: string) => [...page.querySelectorAll<HTMLButtonElement>(selector)];
  const click = (selector: string, index = 0) => {
    const button = all(selector)[index];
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
  /** Taps somebody on the platform, then a carriage. `wrong` turns the whole train round. */
  const seatAll = (wrong = false) => {
    const riddle = game.riddle() as SeatRiddle;
    const { seats } = boardOf(riddle, riddle.solution);
    const { size } = riddle.setting;
    for (const [item, right] of Object.entries(seats)) {
      const car = wrong ? (right! + 1) % size : right!;
      const spot = game.waiting().findIndex((one) => one.item === item);
      click('.wait', spot);
      click('button.car:not(.roof)', car);
    }
  };
  const load = (numbers: readonly number[]) => {
    const { given } = game.riddle() as { given: Square };
    for (const at of FIELDS) {
      if (given[at] !== null) continue;
      click('.field', at);
      for (const digit of String(numbers[at])) press(digit);
    }
  };
  /** Crates that fit; for the wagon before it with the same signs, others than last time. */
  const waysNow = () => {
    const riddle = game.riddle();
    if (riddle.mode !== 'square') return [];
    const used = riddle.like === null ? null : answers[riddle.like];
    return fillSquare(riddle.given).filter(
      (way) => !used || CRATES.some((at) => way[at] !== used[at]),
    );
  };
  const go = () => click('.play-area .go');
  const answers: Record<number, readonly number[]> = {};
  const solve = (wrong = false) => {
    const riddle = game.riddle();
    if (riddle.mode === 'square') {
      const [way] = waysNow();
      const gap = FIELDS.find((at) => riddle.given[at] === null)!;
      load(wrong ? way!.map((one, at) => (at === gap ? one + 1 : one)) : way!);
      if (!wrong) answers[game.round().index] = way!;
    } else if (riddle.spare !== null) {
      const other = riddle.clues.findIndex(
        (_, at) => at !== riddle.spare && !game.round().needed.includes(at),
      );
      click('.clue', wrong ? other : riddle.spare);
    } else {
      if (Object.keys(game.round().board.seats).length)
        click('.tool', riddle.theme === 'you' ? 0 : 1);
      seatAll(wrong);
    }
    go();
  };
  return {
    fixture,
    page,
    game,
    all,
    click,
    press,
    seatAll,
    load,
    solve,
    go,
    goOn: () => {
      click('button.next');
      step(fixture, 500);
    },
    start: () => {
      click('.start-dock button');
      step(fixture, 500);
    },
    hint: () => page.querySelector('.hint')?.textContent?.trim() ?? '',
  };
}

describe('The Riddle Express', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('opens on the level card with the film, the pace and the line, clock off', () => {
    const { page, start, game } = setup('express-3');
    expect(page.querySelectorAll('.ui-level')).toHaveLength(20);
    expect(page.querySelector('.ui-level[aria-current="page"]')!.textContent!.trim()).toBe('3');
    expect(page.querySelector('app-express-demo')).not.toBeNull();
    expect(page.querySelector('app-express-line')).not.toBeNull();
    expect(page.querySelectorAll('.ui-pace-card input')).toHaveLength(4);
    start();
    expect(game.frame().clock).toBeNull();
    expect(game.frame().riders.every(({ car }) => car === null)).toBe(true);
  });

  it('seats, swaps and takes out, and none of it counts as a try', () => {
    const { page, start, click, game, press } = setup('express-1');
    start();
    const waiting = () => page.querySelectorAll('.wait').length;
    expect(waiting()).toBe(3);
    click('.wait');
    const { picked } = game.round();
    expect(picked).not.toBeNull();
    click('button.car', 1);
    expect(game.round().board.seats).toEqual({ [picked!]: 1 });
    expect(waiting()).toBe(2);
    // A tap on somebody in the train picks them up; another carriage takes them.
    click('button.car', 1);
    expect(game.round().picked).toBe(picked);
    click('button.car', 0);
    expect(game.round().board.seats).toEqual({ [picked!]: 0 });
    // By keyboard: a number seats whoever is picked up, Backspace takes them out.
    click('.wait');
    press('1');
    expect(Object.values(game.round().board.seats)).toEqual([0]);
    click('button.car', 0);
    press('Backspace');
    expect(game.round().board.seats).toEqual({});
    click('.wait');
    press('2');
    click('.tool', 1);
    expect(waiting()).toBe(3);
    expect(game.round().slips).toBe(0);
  });

  it('names every height and weight as it is written on its sign', async () => {
    const { start, all, solve, goOn, game } = setup('express-7');
    start();
    const kinds = new Set<string>();
    while (!game.round().complete) {
      const signs = all('.wait');
      expect(signs.length).toBeGreaterThan(2);
      for (const sign of signs) {
        // The names keep a number and its unit on one line with no-break spaces.
        const plain = (text: string) => text.replace(/\s+/g, ' ').trim();
        const written = plain(sign.textContent!);
        expect(plain(sign.getAttribute('aria-label')!)).toContain(written);
        kinds.add(/\d kg$/.test(written) ? 'kg' : /^1 m \d\d cm$/.test(written) ? 'cm' : written);
      }
      solve();
      goOn();
      await browserTurn();
    }
    expect(kinds).toEqual(new Set(['kg', 'cm']));
  });

  it('writes "not here" with the pencil, and leaves everybody where they are', () => {
    const { page, start, click, game, all } = setup('express-4');
    start();
    click('.tool.pencil');
    expect(all('.tool.pencil')[0]!.getAttribute('aria-pressed')).toBe('true');
    click('.wait');
    click('button.car', 0);
    expect(game.round().board.seats).toEqual({});
    expect(page.querySelectorAll('.note')).toHaveLength(1);
    click('button.car', 0);
    expect(page.querySelectorAll('.note')).toHaveLength(0);
    expect(game.round().slips).toBe(0);
  });

  it('says what is missing when the train is not full, and counts no try', () => {
    const { start, go, game, hint } = setup('express-2');
    start();
    go();
    expect(hint()).toContain(en.seatFirst);
    expect(game.round().slips).toBe(0);
    expect(game.round().phase).toBe('think');
  });

  it('has the passenger speak up again, then says what the word means, never who sits where', () => {
    const { page, start, solve, go, game, hint, all } = setup('express-2');
    start();
    solve(true);
    expect(game.round().slips).toBe(1);
    expect(game.round().phase).toBe('think');
    const { clues } = game.riddle() as SeatRiddle;
    const spoken = clues.map(({ who }) => thingName('en', who as 'fox').toLowerCase());
    expect(spoken.some((who) => hint().toLowerCase().includes(who))).toBe(true);
    expect(page.querySelectorAll('.clue.is-looked')).toHaveLength(1);
    // Everybody stays where the child put them, and nobody is marked as right.
    expect(Object.keys(game.round().board.seats)).toHaveLength(3);
    expect(page.querySelector('.car.is-right, .car.is-wrong')).toBeNull();
    go();
    expect(hint()).not.toMatch(/\d/);
    for (const who of ANIMALS)
      expect(hint().toLowerCase()).not.toContain(thingName('en', who).toLowerCase());
    expect(all('button.car')).toHaveLength(3);
  });

  it('shines the lamp on a clue only while somebody still waits', () => {
    const { page, start, click, seatAll, game, hint } = setup('express-2');
    start();
    click('.tool', 2);
    expect(page.querySelectorAll('.clue.is-looked')).toHaveLength(1);
    expect(hint()).toContain(en.lampClue);
    seatAll(true);
    click('.tool', 2);
    expect(hint()).toContain(en.lampAll);
    expect(page.querySelectorAll('.clue.is-looked')).toHaveLength(0);
    expect(game.round().slips).toBe(0);
  });

  it('never points at one carriage: the ring goes round the platform, the train or the button', () => {
    const { start, click, seatAll, game, fixture } = setup('express-1');
    start();
    expect(game.nextTap()).toBe('platform');
    click('.wait');
    expect(game.nextTap()).toBe('train');
    click('.wait');
    seatAll(true);
    // Right or wrong, a full train looks the same.
    const full = game.nextTap();
    step(fixture, 20_000);
    expect(game.nextTap()).toBe('go');
    expect([null, 'go']).toContain(full);
  });

  it('takes any crates that give the four sums, 0 too, and asks for others next time', async () => {
    const { start, game, load, go, goOn, solve, hint } = setup('express-11');
    start();
    const { given } = game.riddle() as { given: Square };
    const ways = fillSquare(given);
    expect(ways.length).toBeGreaterThanOrEqual(3);
    load(ways.at(-1)!);
    go();
    expect(game.round().phase).toBe('ride');
    expect(fits(game.round().square)).toBe(true);
    goOn();
    await browserTurn();
    solve();
    goOn();
    const again = game.riddle() as { given: Square; like: number };
    expect(again.like).toBe(1);
    const before = fillSquare(again.given)[0]!;
    load(before);
    go();
    // The same crates once more are no mistake, only not what is asked.
    expect(hint()).toContain(en.likeSame);
    expect(game.round().slips).toBe(0);
    expect(game.round().phase).toBe('think');
    load(fillSquare(again.given)[1]!);
    go();
    expect(game.round().phase).toBe('ride');
    expect(game.round().results).toEqual([true, true, true]);
  });

  it('goes from crate to crate with Enter, also with the focus on a crate', () => {
    const { page, start, press, game, fixture } = setup('express-9');
    start();
    const active = () => page.querySelector<HTMLElement>('.field.is-active');
    const first = active()!;
    first.focus();
    press('7');
    first.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    fixture.detectChanges();
    expect(active()).not.toBe(first);
    expect(game.round().square.filter((one) => one !== null)).toHaveLength(5);
  });

  it('shows another way to sit when a clue was needed after all', () => {
    const { page, start, solve, game, hint } = setup('express-12');
    start();
    const before = JSON.stringify(game.round().board.seats);
    solve(true);
    expect(hint()).toContain(en.spareNeeded);
    expect(JSON.stringify(game.round().board.seats)).not.toBe(before);
    expect(page.querySelectorAll('.clue.is-needed')).toHaveLength(1);
    solve();
    expect(game.round().results).toEqual([false]);
    expect(JSON.stringify(game.round().board.seats)).toBe(before);
  });

  it('says where a level comes in the game, whatever its number is', () => {
    const { page } = setup('express-14');
    expect(page.textContent).toContain('Level 5 of 20');
    expect(page.querySelector('.ui-level[aria-current="page"]')!.textContent!.trim()).toBe('5');
    TestBed.resetTestingModule();
    expect(setup('express-13').page.textContent).toContain('Level 20 of 20');
  });

  it('never says who is mixed up before the train is right', () => {
    const { page, start, click, solve, go, game, hint } = setup('express-20');
    start();
    click('.tool', 2);
    expect(hint()).toContain(en.lampFib);
    expect(page.querySelectorAll('.clue.is-looked, .clue.is-struck')).toHaveLength(0);
    solve(true);
    expect(game.round().slips).toBe(1);
    expect(hint()).toContain(en.slipFib);
    go();
    expect(hint()).toContain(en.hintFib);
    expect(page.querySelectorAll('.clue.is-looked, .clue.is-struck')).toHaveLength(0);
    solve();
    expect(game.round().phase).toBe('ride');
    expect(page.querySelectorAll('.clue.is-struck')).toHaveLength(1);
    const { clues, fib } = game.riddle() as SeatRiddle;
    expect(page.querySelector('.status')!.textContent!.toLowerCase()).toContain(
      thingName('en', clues[fib!]!.who as 'fox').toLowerCase(),
    );
  });

  it('asks for the place before when the race runs backwards', () => {
    const { page, start } = setup('express-18');
    start();
    expect(page.querySelector('.question')!.textContent).toContain(en.askBefore);
  });

  it.each(LEVELS)('level %i can be played to the end', async (level) => {
    const rounds = recordedRounds();
    const { start, solve, goOn, game, page } = setup(`express-${level}`);
    start();
    const { length } = game.round().riddles;
    for (let at = 0; at < length; at++) {
      solve();
      expect(game.round().phase, `stop ${at}`).toBe('ride');
      goOn();
      await browserTurn();
    }
    expect(game.round().complete).toBe(true);
    expect(rounds()).toEqual([
      { levelId: `express-${level}`, stars: 3, correct: length, mistakes: 0 },
    ]);
    expect(page.querySelector('app-level-winnings')).not.toBeNull();
    expect(page.querySelectorAll('app-express-line .is-fresh')).toHaveLength(2);
  });

  it.each([2, 7, 8, 10, 12, 14, 17, 18, 19, 20])(
    'level %i brings a missed riddle back as another one, and counts first tries only',
    async (level) => {
      const rounds = recordedRounds();
      const { start, solve, goOn, game, page } = setup(`express-${level}`);
      start();
      const own = game.round().riddles.length;
      solve(true);
      solve();
      expect(game.round().riddles).toHaveLength(own + 1);
      expect(game.round().comebackOf[own - 1]).toBe(0);
      expect(page.querySelectorAll('.stop.comeback')).toHaveLength(1);
      goOn();
      for (let at = 1; at <= own; at++) {
        await browserTurn();
        solve();
        goOn();
      }
      expect(game.round().complete).toBe(true);
      expect(rounds()).toEqual([
        { levelId: `express-${level}`, stars: 3, correct: own - 1, mistakes: 1 },
      ]);
    },
  );

  it('gets up full steam after three first tries in a row, and doubles the train', async () => {
    const { start, solve, goOn, game } = setup('express-1');
    start();
    for (let at = 0; at < 3; at++) {
      expect(game.frame().steam).toBe(false);
      solve();
      goOn();
      await browserTurn();
    }
    expect(game.frame().steam).toBe(true);
    const before = game.round().score;
    solve();
    expect(game.round().score - before).toBe(40);
  });

  it('lets the clock run out without taking anything away', async () => {
    const { fixture, page, start, solve, goOn, game } = setup('express-1', 'fast');
    start();
    expect(game.frame().clock).toBeGreaterThan(0.8);
    const track = () => page.querySelector('ui-time-track')?.getAttribute('data-state');
    expect(track()).toBe('running');
    for (let second = 0; second < 40; second++) {
      step(fixture, 1000);
      await browserTurn();
    }
    expect(game.round().late).toBe(true);
    expect(page.textContent).toContain(en.statusLate);
    expect(track()).toBe('over');
    solve();
    // Nothing to win any more: no prize flies.
    expect(track()).toBeUndefined();
    expect(game.round().results).toEqual([true]);
    expect(game.round().score).toBe(20);
    goOn();
    expect(game.round().late).toBe(false);
    solve();
    expect(game.round().score).toBe(55);
    expect(track()).toBe('won');
  });

  it('goes back to daylight when the clock is switched off after the time is up', async () => {
    const { fixture, page, start, game } = setup('express-1', 'fast');
    start();
    for (let second = 0; second < 40; second++) {
      step(fixture, 1000);
      await browserTurn();
    }
    expect(game.frame().late).toBe(true);
    page.querySelector<HTMLButtonElement>('ui-time-track .off')!.click();
    fixture.detectChanges();
    expect(page.querySelector('ui-time-track')).toBeNull();
    expect(game.frame()).toMatchObject({ late: false, clock: null });
  });

  it('has no time track without a clock', () => {
    const { page, start, game } = setup('express-1');
    start();
    expect(page.querySelector('ui-time-track')).toBeNull();
    expect(game.frame().timed).toBe(false);
  });

  it('stands still while the help is open: clock and train wait', () => {
    const { fixture, page, start, click, game, solve } = setup('express-2', 'normal');
    start();
    const left = game.secondsLeft();
    click('.help');
    expect(page.querySelector('ui-coach-dialog app-express-demo')).not.toBeNull();
    step(fixture, 10_000);
    expect(game.secondsLeft()).toBe(left);
    click('ui-coach-dialog .button.primary');
    solve();
    // Under way the next stop comes by itself, but not behind the help.
    click('.help');
    step(fixture, 20_000);
    expect(game.round().index).toBe(0);
    expect(game.round().phase).toBe('ride');
  });

  it('goes on to the next stop by itself after a while', () => {
    const { fixture, start, solve, game } = setup('express-1');
    start();
    solve();
    step(fixture, 8000);
    expect(game.round().index).toBe(1);
    expect(game.round().phase).toBe('think');
  });

  it('gives every riddle a number of its own, also on the next journey', async () => {
    const { start, solve, goOn, game, click } = setup('express-1');
    start();
    const seen = [game.frame().riddle];
    while (!game.round().complete) {
      solve();
      goOn();
      await browserTurn();
      if (!game.round().complete) seen.push(game.frame().riddle);
    }
    click('.outcome-actions button');
    seen.push(game.frame().riddle);
    expect(new Set(seen).size).toBe(seen.length);
  });

  it('says who sits where in the names of the buttons, in the chosen language', () => {
    localStorage.setItem('feenland.locale', 'de');
    const { start, click, all } = setup('express-1');
    start();
    click('.wait');
    click('button.car', 0);
    const names = all('button.car').map((one) => one.getAttribute('aria-label'));
    expect(names[0]).toMatch(/^Wagen 1: \p{Lu}/u);
    expect(names[1]).toMatch(/^Wagen 2: leer/);
    expect(names.join()).not.toMatch(/[{}]/);
  });
});
