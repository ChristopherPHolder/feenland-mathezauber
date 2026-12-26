import { type WritableSignal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { LocaleService } from '../../core/locale';
import { ProgressService } from '../../core/progress';
import { recordedRounds } from '../../testing/recorded-rounds';
import { Fair } from './fair';
import { DEMO_TASKS } from './fair-demo';
import { MISS_SECONDS, type FairFrame } from './fair-frame';
import { shelfOf, workFor, type Work } from './fair-frames';
import { fairStage, fairStages, type DemoKind } from './fair-stages';
import { fairTranslations } from './fair-messages';
import { FairScores } from './fair-scores';
import { FairSounds } from './fair-sounds';
import {
  allCombos,
  answerOf,
  answersOf,
  bagsOfSize,
  countFields,
  isRow,
  lanternSeconds,
  meets,
  sameCombo,
  type Task,
} from './fair-tasks';
import { FAIR_PARTS, type Bag, type Kind } from './fair-things';

const en = fairTranslations.en;

type Round = Work & {
  readonly tasks: readonly Task[];
  readonly comebackOf: readonly (number | null)[];
  readonly results: readonly boolean[];
  readonly index: number;
  readonly slips: number;
  readonly misses: number;
  readonly busy: boolean;
  readonly drawing: boolean;
  readonly gone: boolean;
  readonly complete: boolean;
  readonly score: number;
  readonly sparks: number;
  readonly help: string | null;
};
interface Internals {
  round: WritableSignal<Round>;
  frame(): FairFrame;
  nextTap(): string | null;
}
type Page = ComponentFixture<Fair>;

/** Moves time on in quarter seconds, letting the page and its effects catch up at each step. */
function step(fixture: ComponentFixture<unknown>, ms: number) {
  for (let t = 0; t < ms; t += 250) {
    vi.advanceTimersByTime(Math.min(250, ms - t));
    fixture.detectChanges();
  }
}
function setup(id: string): Page {
  TestBed.configureTestingModule({
    imports: [Fair],
    providers: [
      provideRouter([]),
      { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id })) } },
    ],
  });
  TestBed.inject(LocaleService).select('en');
  const fixture = TestBed.createComponent(Fair);
  fixture.detectChanges();
  return fixture;
}

const el = (fixture: Page) => fixture.nativeElement as HTMLElement;
const track = (fixture: Page) => el(fixture).querySelector<HTMLElement>('ui-time-track');
const inside = (fixture: Page) => fixture.componentInstance as unknown as Internals;
const round = (fixture: Page) => inside(fixture).round();
const task = (fixture: Page) => round(fixture).tasks[round(fixture).index];
const text = (fixture: Page, selector: string) =>
  el(fixture).querySelector(selector)?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
function click(fixture: Page, selector: string, index = 0) {
  const button = el(fixture).querySelectorAll<HTMLElement>(selector)[index];
  if (!button) throw new Error(`No ${selector} ${index}`);
  button.click();
  fixture.detectChanges();
}
const start = (fixture: Page) => click(fixture, '.start-dock button');

/** Puts a known task up. */
function useTask(fixture: Page, next: Task) {
  inside(fixture).round.update((state) => ({
    ...state,
    ...workFor(next),
    tasks: state.tasks.map((item, index) => (index === state.index ? next : item)),
    slips: 0,
    busy: false,
    help: null,
  }));
  fixture.detectChanges();
}

function fillTo(fixture: Page, want: Bag) {
  const now = task(fixture);
  if (now.kind !== 'fill') throw new Error('Not a bag to fill');
  now.kinds.forEach((kind, n) => {
    for (let taps = 0; round(fixture).bag[kind] > want[kind] && taps < 20; taps++)
      click(fixture, 'app-fair-bag-maker .less', n);
  });
  now.kinds.forEach((kind, n) => {
    for (let taps = 0; round(fixture).bag[kind] < want[kind] && taps < 20; taps++)
      click(fixture, 'app-fair-bag-maker .add', n);
  });
}
/** Every bag a fill order can be answered with. */
const bagsFor = (now: Extract<Task, { kind: 'fill' }>) =>
  (now.size === null ? [1, 2, 3, 4, 5, 6, 7, 8, 9] : [now.size]).flatMap((size) =>
    bagsOfSize(now.kinds, size),
  );
/** Every way the free fields of a wheel can be painted. */
function wheelsFor(now: Extract<Task, { kind: 'wheel' }>): Kind[][] {
  let all: Kind[][] = [[]];
  now.start.forEach((kind, n) => {
    all = all.flatMap((fields) =>
      (now.fixed[n] ? [kind] : now.paints).map((paint) => [...fields, paint]),
    );
  });
  return all;
}
function paintTo(fixture: Page, want: readonly Kind[]) {
  want.forEach((kind, n) => {
    for (let taps = 0; round(fixture).fields[n] !== kind && taps < 6; taps++)
      click(fixture, `.field`, n);
  });
}
function shelve(fixture: Page, combo: readonly number[]) {
  const now = task(fixture);
  if (now.kind !== 'ways') throw new Error('No shelf');
  // Lanterns of a row that was there already still hang on their hooks: take them down first.
  while (isRow(now) && el(fixture).querySelector('app-fair-parts .held'))
    click(fixture, 'app-fair-parts .held');
  combo.forEach((choice, row) => {
    const parts = el(fixture).querySelectorAll('app-fair-parts .row')[isRow(now) ? 0 : row];
    parts.querySelectorAll<HTMLElement>('button')[choice].click();
    fixture.detectChanges();
  });
  click(fixture, '.go');
}

/** One wrong try, whatever the kind of turn, and the wait until it is over. */
function slip(fixture: Page) {
  const now = task(fixture);
  if (now.kind === 'fill') {
    fillTo(
      fixture,
      bagsFor(now).find((bag) => !meets(now.order, bag))!,
    );
    click(fixture, '.go');
  } else if (now.kind === 'wheel') {
    paintTo(
      fixture,
      wheelsFor(now).find((fields) => !meets(now.order, countFields(fields)))!,
    );
    click(fixture, '.go');
  } else if (now.kind === 'ways') {
    if (!shelfOf(now, round(fixture)).length) shelve(fixture, allCombos(now)[0]);
    shelve(fixture, shelfOf(now, round(fixture))[0]);
  } else {
    const wrong = answersOf(now).findIndex((answer) => answer !== answerOf(now));
    click(fixture, 'app-fair-answers button', wrong);
  }
  step(fixture, MISS_SECONDS * 1000 + 100);
}

/** Solves the turn on screen. */
function solve(fixture: Page) {
  const now = task(fixture);
  if (now.kind === 'fill') {
    fillTo(
      fixture,
      bagsFor(now).find((bag) => meets(now.order, bag))!,
    );
    click(fixture, '.go');
  } else if (now.kind === 'wheel') {
    paintTo(
      fixture,
      wheelsFor(now).find((fields) => meets(now.order, countFields(fields)))!,
    );
    click(fixture, '.go');
  } else if (now.kind === 'ways') {
    for (const combo of allCombos(now))
      if (!shelfOf(now, round(fixture)).some((other) => sameCombo(other, combo)))
        shelve(fixture, combo);
    if (now.open) click(fixture, '.all');
    step(fixture, 750);
  } else click(fixture, 'app-fair-answers button', answersOf(now).indexOf(answerOf(now)!));
  expect(round(fixture).solved, now.kind).toBe(true);
}
const goOn = (fixture: Page) => click(fixture, '.after .primary');

describe('the Wishing Fair', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
  });

  it.each(fairStages.map((stage) => stage.stage))(
    'level %i plays from the start to three stars and lights its part of the fair',
    (stage) => {
      const fixture = setup(`fair-${stage}`);
      start(fixture);
      const { length } = fairStage(`fair-${stage}`)!.turns;
      for (let turn = 0; turn < length; turn++) {
        expect(round(fixture).index).toBe(turn);
        solve(fixture);
        goOn(fixture);
      }
      expect(round(fixture).complete).toBe(true);
      expect(el(fixture).querySelectorAll('.star.earned')).toHaveLength(3);
      expect(text(fixture, '.park-card h2')).toBe(en.perfectRound);
      expect(text(fixture, '.new-part')).toContain(en[FAIR_PARTS[stage - 1]]);
      const scores = TestBed.inject(FairScores);
      expect(scores.lit()).toEqual([FAIR_PARTS[stage - 1]]);
      expect(scores.best()[`fair-${stage}`]).toBe(round(fixture).score);
      const { stars, mastered } = TestBed.inject(ProgressService).progress();
      expect(stars?.[`fair-${stage}`]).toBe(3);
      expect(mastered).toContain(`fair-${stage}`);
    },
  );

  it('brings a missed kind of turn back before the big wish, and it wins the star back', () => {
    const rounds = recordedRounds();
    const fixture = setup('fair-1');
    const { length } = fairStages[0].turns;
    start(fixture);
    slip(fixture);
    expect(round(fixture)).toMatchObject({ slips: 1, misses: 1, busy: false });
    solve(fixture);
    expect(round(fixture).tasks).toHaveLength(length + 1);
    expect(round(fixture).comebackOf[length - 1]).toBe(0);
    for (let turn = 0; turn < length; turn++) {
      goOn(fixture);
      solve(fixture);
    }
    goOn(fixture);
    expect(round(fixture).complete).toBe(true);
    // The stars let the second chance count; the history keeps the turns of the round.
    expect(rounds()).toEqual([{ levelId: 'fair-1', stars: 3, correct: length - 1, mistakes: 1 }]);
    expect(el(fixture).querySelectorAll('.star.earned')).toHaveLength(3);
  });

  it.each(Object.entries(DEMO_TASKS) as [DemoKind, Task][])(
    'helps after a slip (%s) with a rule, not with the answer',
    (_, known) => {
      const fixture = setup('fair-1');
      start(fixture);
      useTask(fixture, known);
      const before = round(fixture).score;
      const looks = () =>
        [...el(fixture).querySelectorAll('app-fair-answers button')].map((b) => b.className);
      const plain = looks();
      slip(fixture);
      const hint = text(fixture, '.hint');
      expect(hint.length).toBeGreaterThan(15);
      const answer = answerOf(known);
      if (typeof answer === 'number') expect(hint).not.toMatch(new RegExp(`\\b${answer}\\b`));
      for (const kind of ['red', 'blue', 'yellow', 'green']) expect(hint).not.toContain(kind);
      expect(round(fixture).score).toBe(before);
      expect(round(fixture).solved).toBe(false);
      // From the second slip on the balls lie in order; no answer looks different from before.
      slip(fixture);
      expect(
        inside(fixture).frame().sorted || known.kind === 'dice' || known.kind === 'faces',
      ).toBe(true);
      expect(looks()).toEqual(plain);
      solve(fixture);
    },
  );

  it('takes a bag of the wrong size as nearly there, not as a slip', () => {
    const fixture = setup('fair-5');
    start(fixture);
    useTask(fixture, {
      kind: 'fill',
      order: { is: 'more', a: 'red', b: 'blue' },
      size: 6,
      kinds: ['red', 'blue'],
      start: { red: 1, blue: 1, yellow: 0, green: 0 },
    });
    fillTo(fixture, { red: 3, blue: 1, yellow: 0, green: 0 });
    click(fixture, '.go');
    expect(text(fixture, '.hint')).toContain(en.helpSize);
    expect(round(fixture)).toMatchObject({ slips: 0, misses: 0, solved: false });
    solve(fixture);
    expect(round(fixture).results).toEqual([true]);
  });

  it('keeps a right prediction right, whatever is drawn', () => {
    const fixture = setup('fair-3');
    start(fixture);
    solve(fixture);
    const { score } = round(fixture);
    // Ten draws that all go against the bag.
    inside(fixture).round.update((state) => ({
      ...state,
      draws: state.draws.map((draw) => ({ ...draw, bars: [0] })),
    }));
    step(fixture, 5500);
    expect(round(fixture)).toMatchObject({ drawing: false, results: [true], score });
    expect(text(fixture, '.status')).not.toMatch(/wrong|lost|almost/i);
    click(fixture, '.more');
    expect(round(fixture).draws).toHaveLength(20);
    step(fixture, 30_000);
    // Looking on is free: it earns nothing, costs nothing, and the round waits.
    expect(round(fixture)).toMatchObject({ index: 0, drawing: false, results: [true], score });
  });

  it('has no lantern at first; with one, running late takes only the bonus spark', () => {
    const fixture = setup('fair-1');
    start(fixture);
    expect(inside(fixture).frame()).toMatchObject({ timed: false, timer: null });
    expect(track(fixture)).toBeNull();
    TestBed.resetTestingModule();

    localStorage.setItem('feenland.fair-pace.v1', 'fast');
    const timed = setup('fair-1');
    start(timed);
    expect(inside(timed).frame().timer).toBeGreaterThan(0.9);
    expect(track(timed)!.dataset['state']).toBe('running');
    solve(timed);
    expect(round(timed).sparks).toBe(1);
    // The bonus flies off to the score.
    timed.detectChanges();
    expect(track(timed)!.dataset['state']).toBe('won');
    goOn(timed);
    step(timed, (lanternSeconds('fast', task(timed)) + 1) * 1000);
    expect(round(timed)).toMatchObject({ gone: true, solved: false });
    timed.detectChanges();
    expect(track(timed)!.dataset['state']).toBe('over');
    expect(inside(timed).frame()).toMatchObject({ timed: true, timer: 0, gone: true });
    solve(timed);
    expect(round(timed)).toMatchObject({ sparks: 1, results: [true, true], misses: 0 });
    // The lights are back on, and there is no bonus to send off.
    timed.detectChanges();
    expect(track(timed)).toBeNull();
    expect(inside(timed).frame().gone).toBe(false);
    goOn(timed);
    timed.detectChanges();
    click(timed, 'ui-time-track .off');
    expect(track(timed)).toBeNull();
    expect(inside(timed).frame().timed).toBe(false);
  });

  it('goes on by itself once the draws have been seen', () => {
    const fixture = setup('fair-1');
    start(fixture);
    solve(fixture);
    step(fixture, 14_000);
    expect(round(fixture).index).toBe(1);
  });

  it('can be played with the keyboard', () => {
    const fixture = setup('fair-2');
    start(fixture);
    const key = (name: string) => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true }));
      fixture.detectChanges();
    };
    const now = task(fixture);
    key(`${answersOf(now).indexOf(answerOf(now)!) + 1}`);
    expect(round(fixture).results).toEqual([true]);
    key('Enter');
    expect(round(fixture).index).toBe(1);
    useTask(fixture, DEMO_TASKS.fill);
    solveFill(fixture);
    key('Enter');
    expect(round(fixture).results).toEqual([true, true]);
  });
  function solveFill(fixture: Page) {
    const now = task(fixture);
    if (now.kind === 'fill')
      fillTo(
        fixture,
        bagsFor(now).find((bag) => meets(now.order, bag))!,
      );
  }

  it('tells in words what lies in the bags and on the shelf', () => {
    const fixture = setup('fair-4');
    start(fixture);
    useTask(fixture, DEMO_TASKS.bags);
    expect(text(fixture, '.controls .sr-only')).toContain('green: 6');
    useTask(fixture, DEMO_TASKS.ways);
    expect(text(fixture, '.controls .sr-only').length).toBeGreaterThan(40);
  });

  it('points at all the answers together, never at the right one', () => {
    const fixture = setup('fair-3');
    start(fixture);
    expect(inside(fixture).nextTap()).toBe('answers');
    expect(el(fixture).querySelector('.controls')!.getAttribute('data-guide')).toBe('answers');
    const looks = [...el(fixture).querySelectorAll('app-fair-answers button')];
    expect(new Set(looks.map((button) => button.className)).size).toBe(1);
  });

  it('holds the lantern, the draws and the next guest while the film is open', () => {
    localStorage.setItem('feenland.fair-pace.v1', 'fast');
    const fixture = setup('fair-1');
    start(fixture);
    click(fixture, 'ui-play-bar .help');
    expect(el(fixture).querySelector('ui-coach-dialog app-fair-demo')).not.toBeNull();
    step(fixture, 60_000);
    expect(round(fixture).gone).toBe(false);
    click(fixture, 'ui-coach-dialog .primary');
    solve(fixture);
    click(fixture, 'ui-play-bar .help');
    step(fixture, 30_000);
    expect(round(fixture)).toMatchObject({ index: 0, shown: 0 });
    click(fixture, 'ui-coach-dialog .primary');
    step(fixture, 5000);
    click(fixture, 'ui-play-bar .help');
    step(fixture, 30_000);
    expect(round(fixture).index).toBe(0);
    click(fixture, 'ui-coach-dialog .primary');
    step(fixture, 5000);
    expect(round(fixture).index).toBe(1);
  });

  it('shows the fair and the try-out stall, and comes back', () => {
    const fixture = setup('fair-1');
    click(fixture, '.places button', 0);
    expect(el(fixture).querySelectorAll('app-fair-park .parts a')).toHaveLength(FAIR_PARTS.length);
    expect(text(fixture, 'app-fair-park')).toContain(en.parkNone);
    click(fixture, 'app-fair-park .back');
    click(fixture, '.places button', 1);
    click(fixture, 'app-fair-tryout .add', 0);
    click(fixture, 'app-fair-tryout .draw');
    step(fixture, 6000);
    expect(text(fixture, 'app-fair-tryout .drawn')).toContain('10');
    click(fixture, 'app-fair-tryout .back');
    expect(el(fixture).querySelector('.start-dock')).not.toBeNull();
    // Trying out brings no stars and no points.
    expect(TestBed.inject(ProgressService).progress().stars?.['fair-1']).toBeUndefined();
    expect(TestBed.inject(FairScores).lit()).toEqual([]);
  });

  it('stops its timers when the child leaves', () => {
    const fixture = setup('fair-1');
    const sounds = fixture.debugElement.injector.get(FairSounds);
    const play = vi.spyOn(sounds, 'play');
    const drawn = vi.spyOn(sounds, 'drawn');
    start(fixture);
    solve(fixture);
    play.mockClear();
    fixture.destroy();
    vi.advanceTimersByTime(20_000);
    expect(play).not.toHaveBeenCalled();
    expect(drawn).not.toHaveBeenCalled();
  });
});
