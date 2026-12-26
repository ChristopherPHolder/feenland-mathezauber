import { WritableSignal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { FactMemory } from '../../core/facts/fact-memory';
import { behindLoader } from '../../testing/loading-scene';
import { recordedRounds } from '../../testing/recorded-rounds';
import { Theatre } from './theatre';
import type { TheatreFrame } from './theatre-frame';
import { theatreTranslations } from './theatre-messages';
import { type Story, sumOf } from './theatre-rounds';
import { TheatreScores } from './theatre-scores';
import { sumKey } from './theatre-sums';

const en = theatreTranslations.en;

/** Moves time on in quarter seconds, letting the page and its effects catch up at each step. */
function step(fixture: ComponentFixture<unknown>, ms: number) {
  for (let t = 0; t < ms; t += 250) {
    vi.advanceTimersByTime(Math.min(250, ms - t));
    fixture.detectChanges();
  }
}

interface Internals {
  round: WritableSignal<{
    stories: readonly Story[];
    comebackOf: readonly (number | null)[];
    index: number;
    step: string;
    placed: number;
    results: readonly boolean[];
    score: number;
    complete: boolean;
    restless: boolean;
    streak: number;
  }>;
  story(): Story;
  frame(): TheatreFrame;
  selectPace(pace: 'off'): void;
  nextTap(): string | null;
  secondsLeft(): number;
}

function setup(id: string, pace = 'off') {
  localStorage.setItem('feenland.theatre-pace.v1', pace);
  TestBed.configureTestingModule({
    imports: [Theatre],
    providers: [
      provideRouter([]),
      { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id })) } },
    ],
  });
  const fixture = TestBed.createComponent(Theatre);
  fixture.detectChanges();
  const page = fixture.nativeElement as HTMLElement;
  const game = fixture.componentInstance as unknown as Internals;
  const click = (selector: string, index = 0) => {
    const button = page.querySelectorAll<HTMLButtonElement>(selector)[index];
    if (!button) throw new Error(`No ${selector} ${index}`);
    button.click();
    fixture.detectChanges();
  };
  const type = (value: number) => {
    for (const digit of String(value)) {
      const keys = [...page.querySelectorAll<HTMLButtonElement>('ui-number-pad .key')];
      keys.find((key) => key.textContent!.trim() === digit)!.click();
    }
    fixture.detectChanges();
    click('ui-number-pad .ok');
  };
  /** Waits for the curtain, then jumps to the question. */
  const watch = () => {
    step(fixture, 2500);
    if (page.querySelector('.skip')) click('.skip');
  };
  const wrong = (choices: readonly boolean[]) => choices.findIndex((right) => !right);
  const right = (choices: readonly boolean[]) => choices.indexOf(true);
  const plans = () => game.story().plans.map((plan) => plan === game.story().plan);
  const sums = () => game.story().sums.map((sum) => sumKey(sum) === sumKey(game.story().sum));
  const cards = () => game.story().cards!.map((card) => card.play === game.story().play);
  const solve = () => {
    if (game.round().step === 'card') click('.story-card', right(cards()));
    while (game.round().step === 'order') {
      clickLine(game.round().placed);
      step(fixture, 500);
    }
    watch();
    if (game.round().step === 'ask') clickLine(game.story().asks!.indexOf(game.story().play), true);
    if (game.round().step === 'plan') click('.plan-card', right(plans()));
    if (game.round().step === 'missing') clickLine(0);
    if (game.round().step === 'sum') click('.sum-card', right(sums()));
    type(game.story().answer);
  };
  /** Taps a line card: a sentence or question by its place in the story, or by where it lies. */
  function clickLine(line: number, lies = false) {
    click('.line-card', lies ? line : game.story().mixed!.indexOf(line));
  }
  const goOn = () => {
    click('.next');
    step(fixture, 1000);
  };
  return {
    fixture,
    page,
    game,
    click,
    type,
    watch,
    solve,
    goOn,
    clickLine,
    start: () => click('.start-dock button'),
    wrongPlan: () => click('.plan-card', wrong(plans())),
    rightPlan: () => click('.plan-card', right(plans())),
    wrongSum: () => click('.sum-card:not(.tried)', game.story().sums.length > 1 ? firstWrong() : 0),
    rightSum: () => click('.sum-card', right(sums())),
    wrongCard: () => click('.story-card', wrong(cards())),
    hint: () => page.querySelector('.hint')?.textContent?.trim() ?? '',
    question: () => page.querySelector('.question')!.textContent!.trim(),
  };
  /** Among the sums not tried yet, the first that does not fit. */
  function firstWrong() {
    const open = [...page.querySelectorAll('.sum-card')]
      .map((card, index) => ({ tried: card.classList.contains('tried'), right: sums()[index] }))
      .filter((card) => !card.tried);
    return open.findIndex((card) => !card.right);
  }
}

describe('The Story Theatre', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('opens on the level card with the film, the posters and the pace, timer off', () => {
    const { page, start, game } = setup('theatre-3');
    expect(page.querySelectorAll('.ui-level')).toHaveLength(20);
    expect(page.querySelector('.ui-level[aria-current="page"]')!.textContent!.trim()).toBe('3');
    expect(page.querySelector('app-theatre-demo')).not.toBeNull();
    expect(page.querySelectorAll('app-theatre-poster')).toHaveLength(20);
    expect(page.querySelectorAll('.ui-pace-card input')).toHaveLength(4);
    start();
    expect(game.frame().curtain).toBe(true);
    expect(game.frame().patience).toBeNull();
  });

  it('acts the story sentence by sentence, then asks', () => {
    const { fixture, page, start, game, question } = setup('theatre-1');
    start();
    step(fixture, 2000);
    expect(game.frame().curtain).toBe(false);
    expect(page.querySelector('.skip')).not.toBeNull();
    expect(page.querySelector('.cards')).toBeNull();
    step(fixture, 16_000);
    expect(page.querySelector('.skip')).toBeNull();
    expect(question()).toBe(en.askPlan);
    expect(page.querySelectorAll('.plan-card')).toHaveLength(2);
  });

  it('goes from what happens to the sum to the answer to the ending', () => {
    const facts = vi.spyOn(FactMemory.prototype, 'known');
    const { page, start, watch, game, rightPlan, rightSum, type, question } = setup('theatre-1');
    start();
    watch();
    rightPlan();
    expect(question()).toBe(en.askSum);
    rightSum();
    expect(page.querySelector('ui-number-pad')).not.toBeNull();
    // The stage still keeps the answer to itself.
    expect(game.frame().asked).toBe('?');
    type(game.story().answer);
    expect(game.round()).toMatchObject({ step: 'ending', results: [true], score: 20 });
    expect(page.querySelector('.tale .ending')!.textContent).toContain(`${game.story().answer}`);
    expect(page.querySelector('ui-reward-burst')).not.toBeNull();
    expect(game.frame().cheers).toBe(1);
    expect(facts).toHaveBeenCalledWith(sumKey(game.story().sum));
  });

  it('helps after a slip without saying the answer, and keeps the choice on the table', () => {
    const { page, start, watch, game, wrongPlan, rightPlan, wrongSum, rightSum, type, hint } =
      setup('theatre-5');
    const missed = vi.spyOn(FactMemory.prototype, 'missed');
    const known = vi.spyOn(FactMemory.prototype, 'known');
    start();
    watch();
    wrongPlan();
    expect(hint()).toContain(en.hintPlan);
    expect(page.querySelectorAll('.plan-card.tried')).toHaveLength(1);
    expect(page.querySelector('.plan-card.tried')!.getAttribute('aria-disabled')).toBe('true');
    rightPlan();
    expect(page.querySelector('.hint')).toBeNull();
    wrongSum();
    expect(hint()).not.toMatch(/\d/);
    expect(page.querySelector('app-theatre-strips')).toBeNull();
    wrongSum();
    // Paper strips from the second slip on: the numbers, and a "?" for the one to find.
    const strips = page.querySelector('app-theatre-strips')!.textContent!;
    expect(strips).toContain('?');
    expect(strips.match(/\d+/g)!.map(Number)).not.toContain(game.story().answer);
    // Never a halo on the one choice that is left.
    expect(game.nextTap()).toBeNull();
    rightSum();
    type(game.story().answer + 1);
    expect(hint()).toContain(en.tooMany);
    expect(hint()).not.toMatch(/\d/);
    expect(game.frame().asked).toBe(`${game.story().answer + 1}`);
    expect(missed).toHaveBeenCalledTimes(1);
    type(game.story().answer);
    expect(game.round()).toMatchObject({ step: 'ending', results: [false], score: 10 });
    // Only the first try at a sum goes into the memory.
    expect(known).not.toHaveBeenCalled();
  });

  it('plays the story again when asked, and then asks again', () => {
    const { fixture, page, start, watch, click, game } = setup('theatre-2');
    start();
    watch();
    click('.replay');
    expect(page.querySelector('.skip')).not.toBeNull();
    step(fixture, 16_000);
    expect(page.querySelectorAll('.plan-card').length).toBeGreaterThan(0);
    expect(game.round().step).toBe('plan');
  });

  it('brings a missed kind of story back before the finale and counts first tries only', () => {
    const rounds = recordedRounds();
    const { start, watch, wrongPlan, solve, goOn, game, page } = setup('theatre-1');
    start();
    watch();
    wrongPlan();
    solve();
    expect(game.round().stories).toHaveLength(7);
    expect(game.round().comebackOf[5]).toBe(0);
    goOn();
    for (let story = 1; story < 7; story++) {
      solve();
      goOn();
    }
    expect(game.round().complete).toBe(true);
    // Six stories of its own: five right first time. The second chance does not count again.
    expect(rounds()).toEqual([{ levelId: 'theatre-1', stars: 3, correct: 5, mistakes: 1 }]);
    expect(page.querySelector('app-level-winnings')).not.toBeNull();
    expect(TestBed.inject(TheatreScores).posters()).toBe(1);
  });

  it('turns the spotlight on after three first tries in a row and doubles the points', () => {
    const { start, solve, goOn, game } = setup('theatre-2');
    start();
    for (let story = 0; story < 3; story++) {
      expect(game.frame().golden).toBe(false);
      solve();
      if (story < 2) goOn();
    }
    expect(game.frame().golden).toBe(true);
    goOn();
    const before = game.round().score;
    solve();
    expect(game.round().score - before).toBe(40);
  });

  it('gives the sum and lets the child pick its story in "Make the story"', () => {
    const { start, page, game, wrongCard, hint, solve, question } = setup('theatre-13');
    start();
    expect(question()).toBe(en.askCard);
    expect(game.frame().curtain).toBe(true);
    expect(page.querySelectorAll('.story-card')).toHaveLength(3);
    wrongCard();
    expect(hint()).toContain(en.hintCard);
    solve();
    expect(game.round().step).toBe('ending');
    expect(game.round().results).toEqual([false]);
  });

  it('hangs a sum on the stage and asks for its question in "Which question?"', () => {
    const { start, watch, page, game, question, clickLine, hint, type } = setup('theatre-15');
    start();
    watch();
    const { asks, play, sum, answer } = game.story();
    expect(game.round().step).toBe('ask');
    expect(question().replaceAll('\u00a0', ' ')).toContain(sumKey(sum));
    expect(page.querySelectorAll('.line-card')).toHaveLength(3);
    expect(page.querySelector('.sum-card')).toBeNull();
    clickLine(
      asks!.findIndex((ask) => ask !== play),
      true,
    );
    expect(hint()).toContain(en.hintQuestion);
    expect(hint()).not.toMatch(/\d/);
    clickLine(asks!.indexOf(play), true);
    type(answer);
    expect(game.round()).toMatchObject({ step: 'ending', results: [false] });
  });

  it('knows that nobody can know, asks for the number and then solves the story', () => {
    const { start, watch, solve, goOn, page, game, hint, wrongPlan, rightPlan, clickLine } =
      setup('theatre-18');
    start();
    while (game.story().plan !== 'unknown') {
      solve();
      goOn();
    }
    watch();
    const { a, b } = game.story().numbers;
    const tale = () => (page.querySelector('.tale')!.textContent!.match(/\d+/g) ?? []).map(Number);
    expect(tale()).toEqual([a]);
    wrongPlan();
    expect(hint()).toContain(en.hintGap);
    rightPlan();
    expect(game.round().step).toBe('missing');
    clickLine(2);
    expect(hint()).toContain(en.hintAsk);
    clickLine(0);
    // Now the number stands in the story and on its board.
    expect(game.round().step).toBe('sum');
    expect(tale()).toEqual([a, b]);
    expect(game.frame().tableau.boards.map((board) => board.value)).toContain(b);
    solve();
    expect(game.round().step).toBe('ending');
  });

  it('acts each sentence as soon as it stands in its place in "Mixed-up story"', () => {
    const { fixture, start, page, game, question, clickLine, hint, solve } = setup(
      'theatre-19',
      'normal',
    );
    start();
    step(fixture, 1200);
    expect(game.frame().curtain).toBe(true);
    expect(question()).toBe(en.askFirst);
    clickLine(1);
    expect(hint()).toContain(en.hintSentence);
    clickLine(0);
    expect(game.frame().curtain).toBe(false);
    expect(question()).toBe(en.askNext);
    expect(page.querySelectorAll('.line-card.placed')).toHaveLength(1);
    // A sentence that has its place stays there, and the next one need not wait for the puppets.
    clickLine(0);
    expect(game.round().placed).toBe(1);
    clickLine(1);
    step(fixture, 12_000);
    expect(game.round().step).toBe('order');
    clickLine(2);
    clickLine(3);
    expect(game.round().step).toBe('sum');
    solve();
    expect(game.round()).toMatchObject({ step: 'ending', results: [false] });
  });

  it('says so when the answer belongs to another question about the same pile', () => {
    const { start, watch, solve, goOn, page, game, rightSum, type, hint } = setup('theatre-17');
    start();
    while (game.story().sum.ops[0] !== '÷') {
      solve();
      goOn();
    }
    watch();
    expect(page.querySelector('.plan-card')).toBeNull();
    rightSum();
    expect(page.querySelector('.answer-line')!.textContent).not.toContain('=');
    const { a, b } = game.story().numbers;
    const { answer } = game.story();
    type([a % b, Math.floor(a / b)].find((n) => n !== answer)!);
    expect(hint()).toContain(en.hintOther);
    type(answer);
    expect(game.round().step).toBe('ending');
    expect(page.querySelector('.answer-line')!.textContent).toMatch(/\d+ ÷ \d+/);
  });

  it.each(['theatre-15', 'theatre-16', 'theatre-17', 'theatre-18', 'theatre-19', 'theatre-20'])(
    '%s can be played to the end with three stars',
    (id) => {
      const { start, solve, goOn, game, page } = setup(id);
      start();
      while (!game.round().complete) {
        solve();
        goOn();
      }
      expect(game.round().results.every(Boolean)).toBe(true);
      expect(game.round().results).toHaveLength(6);
      expect(page.querySelectorAll('.acts li')).toHaveLength(6);
      expect(TestBed.inject(TheatreScores).posters()).toBe(1);
    },
  );

  it('lets the audience fall asleep without taking anything away', async () => {
    const { fixture, start, watch, game, solve, page } = setup('theatre-1', 'fast');
    start();
    // The patience does not run while the puppets act.
    step(fixture, 1500);
    expect(game.frame().patience).toBeNull();
    watch();
    expect(game.frame().patience).toBeGreaterThan(0.8);
    for (let second = 0; second < 30; second++) {
      step(fixture, 1000);
      await Promise.resolve();
    }
    expect(game.frame().restless).toBe(true);
    expect(page.querySelector('.status')!.textContent).toContain(en.restless);
    solve();
    expect(game.round().score).toBe(20);
  });

  it('wakes the audience when the clock is switched off', async () => {
    const { fixture, start, watch, game } = setup('theatre-1', 'fast');
    start();
    watch();
    for (let second = 0; second < 40; second++) {
      step(fixture, 1000);
      await Promise.resolve();
    }
    expect(game.frame()).toMatchObject({ restless: true, timed: true });
    game.selectPace('off');
    expect(game.frame()).toMatchObject({ restless: false, timed: false, patience: null });
  });

  it('gives the bonus for a story solved in time', () => {
    const { start, solve, game, page } = setup('theatre-1', 'normal');
    start();
    solve();
    expect(game.round().score).toBe(35);
    expect(page.querySelector('ui-time-track')?.getAttribute('data-state')).toBe('won');
  });

  it('shows the patience on the time track, and nothing of it without a timer', async () => {
    const { fixture, start, watch, solve, page } = setup('theatre-1', 'fast');
    const state = () => page.querySelector('ui-time-track')?.getAttribute('data-state');
    start();
    watch();
    expect(state()).toBe('running');
    for (let second = 0; second < 30; second++) {
      step(fixture, 1000);
      await Promise.resolve();
    }
    expect(state()).toBe('over');
    solve();
    expect(state()).toBeUndefined();
  });

  it('has no track without a timer', () => {
    const { start, watch, page } = setup('theatre-1');
    start();
    watch();
    expect(page.querySelector('ui-time-track')).toBeNull();
  });

  it('takes the answer from the keyboard', () => {
    const { fixture, start, watch, rightPlan, rightSum, game } = setup('theatre-1');
    start();
    watch();
    rightPlan();
    rightSum();
    const press = (key: string) => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
      fixture.detectChanges();
    };
    press('9');
    press('Backspace');
    for (const digit of String(game.story().answer)) press(digit);
    press('Enter');
    expect(game.round().step).toBe('ending');
  });

  it('holds the show while the film explains', () => {
    const { fixture, start, watch, click, game, page } = setup('theatre-1', 'normal');
    start();
    watch();
    click('.help');
    expect(page.querySelector('ui-coach-dialog app-theatre-demo')).not.toBeNull();
    const left = game.secondsLeft();
    step(fixture, 10_000);
    expect(game.secondsLeft()).toBe(left);
  });

  it('starts every story with a stage of its own, also in the next show', () => {
    const { start, solve, goOn, game, click } = setup('theatre-1');
    start();
    const seen = [game.frame().story];
    for (let story = 0; story < 6; story++) {
      solve();
      goOn();
      if (!game.round().complete) seen.push(game.frame().story);
    }
    click('.outcome .again, .outcome button.button:not(.primary)');
    seen.push(game.frame().story);
    expect(new Set(seen).size).toBe(seen.length);
  });

  it('writes the sums as German children do', () => {
    localStorage.setItem('feenland.locale', 'de');
    const { game, page, start, watch, rightPlan } = setup('theatre-9');
    start();
    watch();
    const numbers = { a: 12, b: 3 };
    game.round.update((round) => ({
      ...round,
      stories: round.stories.map((story, index) =>
        index
          ? story
          : {
              ...story,
              play: 'shareCookies',
              numbers,
              sum: sumOf('shareCookies', numbers),
              answer: 4,
              plan: 'share',
              sums: [sumOf('shareCookies', numbers), sumOf('groupsAcorns', numbers)],
            },
      ),
    }));
    rightPlan();
    const cards = [...page.querySelectorAll('.sum-card')].map((card) => card.textContent!.trim());
    expect(cards).toEqual(['12 : 3', '12 · 3']);
  });

  it('does not act a story out again that was skipped behind the loader', () => {
    const { made, show } = behindLoader(() => setup('theatre-1'));
    made.start();
    made.click('.skip');
    show();
    for (let second = 0; second < 5; second++) {
      step(made.fixture, 1000);
      expect(made.page.querySelector('.skip')).toBeNull();
    }
  });
});
