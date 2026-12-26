import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { WritableSignal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { LocaleService } from '../../core/locale';
import { ProgressService } from '../../core/progress';
import { recordedRounds } from '../../testing/recorded-rounds';
import { Weaver } from './weaver';
import { DEMO_TASKS } from './weaver-demo';
import { CLASH_SECONDS, type WeaverFrame } from './weaver-frame';
import { ROUND_LENGTH, weaverStages } from './weaver-stages';
import { answersOf, tilesAt, trayOf, windSeconds, type Task } from './weaver-tasks';
import { weaverTranslations } from './weaver-messages';
import { WeaverScores } from './weaver-scores';
import { WeaverSounds } from './weaver-sounds';

const en = weaverTranslations.en;

interface Internals {
  round: WritableSignal<{
    tasks: readonly Task[];
    comebackOf: readonly (number | null)[];
    results: readonly boolean[];
    index: number;
    filled: number;
    size: number;
    slips: number;
    misses: number;
    songs: number;
    busy: boolean;
    solved: boolean;
    gone: boolean;
    complete: boolean;
    score: number;
    threads: number;
  }>;
  frame(): WeaverFrame;
  nextTap(): string | null;
}
type Page = ComponentFixture<Weaver>;

/** Moves time on in quarter seconds, letting the page and its effects catch up at each step. */
function step(fixture: ComponentFixture<unknown>, ms: number) {
  for (let t = 0; t < ms; t += 250) {
    vi.advanceTimersByTime(Math.min(250, ms - t));
    fixture.detectChanges();
  }
}

function setup(id: string): Page {
  TestBed.configureTestingModule({
    imports: [Weaver],
    providers: [
      provideRouter([]),
      { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id })) } },
    ],
  });
  TestBed.inject(LocaleService).select('en');
  const fixture = TestBed.createComponent(Weaver);
  fixture.detectChanges();
  return fixture;
}

const el = (fixture: Page) => fixture.nativeElement as HTMLElement;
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
    tasks: state.tasks.map((item, index) => (index === state.index ? next : item)),
    filled: 0,
    slips: 0,
    size: next.kind === 'piece' ? 1 : next.kind === 'build' ? tilesAt(next, next.shown) : 0,
  }));
  fixture.detectChanges();
}

const PICKS = 'app-weaver-basket button';
function pick(fixture: Page, right: boolean) {
  const now = task(fixture);
  const answer = answersOf(now)[round(fixture).filled];
  const at = trayOf(now, round(fixture).filled).findIndex((item) => (item === answer) === right);
  click(fixture, PICKS, at);
}
function sizeTo(fixture: Page, size: number) {
  for (let taps = 0; taps < 20 && round(fixture).size !== size; taps++)
    click(fixture, round(fixture).size < size ? '.nudge.more' : '.nudge.less');
}

/** One wrong try, whatever the kind of turn, and the wait until it is over. */
function slip(fixture: Page) {
  const now = task(fixture);
  if (now.kind === 'mend') click(fixture, '.bead-button', now.at === 0 ? 1 : 0);
  else if (now.kind === 'piece' || now.kind === 'build') {
    if (now.kind === 'piece') sizeTo(fixture, 1);
    click(fixture, '.go');
  } else pick(fixture, false);
  step(fixture, CLASH_SECONDS * 1000 + 100);
}

/** Solves the turn on screen right away. */
function solve(fixture: Page) {
  const now = task(fixture);
  if (now.kind === 'piece') {
    sizeTo(fixture, now.unit.length);
    click(fixture, '.go');
  } else if (now.kind === 'build') {
    sizeTo(fixture, tilesAt(now, now.shown + 1));
    click(fixture, '.go');
  } else {
    if (now.kind === 'mend') click(fixture, '.bead-button', now.at);
    for (let left = answersOf(now).length; left > 0; left--) pick(fixture, true);
  }
  for (let wait = 0; wait < 40 && !round(fixture).solved; wait++) step(fixture, 250);
  expect(round(fixture).solved).toBe(true);
}
const goOn = (fixture: Page) => click(fixture, '.after .primary');

describe('the Pattern Weaver', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
  });

  it.each(weaverStages.map((stage) => stage.stage))(
    'level %i plays from the start to three stars and its blanket in the hall',
    (stage) => {
      const fixture = setup(`weaver-${stage}`);
      start(fixture);
      for (let turn = 0; turn < ROUND_LENGTH; turn++) {
        expect(round(fixture).index).toBe(turn);
        solve(fixture);
        expect(text(fixture, '.status')).toBe(en.statusFirst);
        goOn(fixture);
      }
      expect(round(fixture).complete).toBe(true);
      expect(el(fixture).querySelectorAll('.star.earned')).toHaveLength(3);
      expect(text(fixture, '.blanket-card h2')).toBe(en.perfectRound);
      const scores = TestBed.inject(WeaverScores);
      expect(scores.blankets().find((hook) => hook.stage === stage)?.rows).toHaveLength(
        ROUND_LENGTH,
      );
      expect(scores.best()[`weaver-${stage}`]).toBe(round(fixture).score);
      const { stars, mastered } = TestBed.inject(ProgressService).progress();
      expect(stars?.[`weaver-${stage}`]).toBe(3);
      expect(mastered).toContain(`weaver-${stage}`);
    },
  );

  it('brings a missed kind of turn back before the festival ribbon, and it wins the star back', () => {
    const rounds = recordedRounds();
    const fixture = setup('weaver-1');
    start(fixture);
    slip(fixture);
    expect(round(fixture)).toMatchObject({ slips: 1, misses: 1, busy: false });
    solve(fixture);
    expect(text(fixture, '.status')).toBe(en.statusBack);
    expect(round(fixture).tasks).toHaveLength(ROUND_LENGTH + 1);
    expect(round(fixture).comebackOf[ROUND_LENGTH - 1]).toBe(0);
    for (let turn = 0; turn < ROUND_LENGTH; turn++) {
      goOn(fixture);
      solve(fixture);
    }
    goOn(fixture);
    expect(round(fixture).complete).toBe(true);
    expect(round(fixture).results.filter((first) => first)).toHaveLength(ROUND_LENGTH);
    // The stars let the second chance count; the history keeps the seven turns of the round.
    expect(rounds()).toEqual([
      { levelId: 'weaver-1', stars: 3, correct: ROUND_LENGTH - 1, mistakes: 1 },
    ]);
    expect(el(fixture).querySelectorAll('.star.earned')).toHaveLength(3);
  });

  it.each(Object.values(DEMO_TASKS))(
    'helps after a slip with $kind without giving the answer away',
    (known) => {
      const fixture = setup('weaver-1');
      start(fixture);
      useTask(fixture, known);
      const before = round(fixture).score;
      slip(fixture);
      const hint = text(fixture, '.hint');
      expect(hint.length).toBeGreaterThan(20);
      for (const answer of answersOf(known)) {
        const name = typeof answer === 'number' ? `${answer}` : en[answer];
        expect(hint).not.toContain(name);
      }
      expect(round(fixture).score).toBe(before);
      expect(round(fixture).solved).toBe(false);
      // From the second slip on the ribbon plays itself; nothing on it points at the answer.
      const songs = round(fixture).songs;
      slip(fixture);
      expect(round(fixture).songs).toBe(songs + 1);
      solve(fixture);
    },
  );

  it('takes twice the smallest piece as nearly there, not as a slip', () => {
    const fixture = setup('weaver-4');
    start(fixture);
    useTask(fixture, { kind: 'piece', unit: ['berry', 'leaf'], shown: 7 });
    sizeTo(fixture, 4);
    click(fixture, '.go');
    expect(text(fixture, '.hint')).toContain(en.helpTwice);
    expect(round(fixture)).toMatchObject({ slips: 0, misses: 0, solved: false });
    solve(fixture);
    expect(text(fixture, '.status')).toBe(en.statusFirst);
  });

  it('has no wind at first; with wind a gust takes only the bonus thread', () => {
    const fixture = setup('weaver-1');
    start(fixture);
    expect(el(fixture).querySelector('ui-time-track')).toBeNull();
    expect(inside(fixture).frame().timer).toBeNull();
    TestBed.resetTestingModule();

    localStorage.setItem('feenland.weaver-pace.v1', 'fast');
    const windy = setup('weaver-1');
    start(windy);
    expect(el(windy).querySelector('ui-time-track')).not.toBeNull();
    solve(windy);
    const quick = round(windy);
    expect(quick.threads).toBe(1);
    goOn(windy);
    step(windy, (windSeconds('fast', task(windy).kind) + 1) * 1000);
    expect(round(windy).gone).toBe(true);
    expect(round(windy).solved).toBe(false);
    expect(el(windy).querySelector('ui-time-track[data-state="over"]')).not.toBeNull();
    solve(windy);
    expect(round(windy)).toMatchObject({ threads: 1, results: [true, true], misses: 0 });
  });

  it('goes on by itself after a finished ribbon', () => {
    const fixture = setup('weaver-1');
    start(fixture);
    solve(fixture);
    step(fixture, 6000);
    expect(round(fixture).index).toBe(1);
  });

  it('can be played with the keyboard', () => {
    const fixture = setup('weaver-4');
    start(fixture);
    const key = (name: string) => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true }));
      fixture.detectChanges();
    };
    useTask(fixture, { kind: 'piece', unit: ['berry', 'leaf'], shown: 7 });
    key('ArrowRight');
    expect(round(fixture).size).toBe(2);
    key('Enter');
    step(fixture, 4000);
    expect(round(fixture).solved || round(fixture).index === 1).toBe(true);
    useTask(fixture, DEMO_TASKS.next);
    inside(fixture).round.update((state) => ({ ...state, solved: false, busy: false }));
    key('2');
    expect(round(fixture).filled).toBe(1);
  });

  it('describes the ribbon in words, with the open pegs and the mirror', () => {
    const fixture = setup('weaver-6');
    start(fixture);
    useTask(fixture, DEMO_TASKS.mirror);
    const said = text(fixture, '.says .sr-only');
    expect(said).toContain(en.srMirror);
    expect(said).toContain(en.srEmpty);
    expect(said).toContain(en.bloom);
  });

  it('describes two ribbons, the magic mirror and the bead to count', () => {
    const fixture = setup('weaver-14');
    start(fixture);
    const said = () => text(fixture, '.says .sr-only');
    useTask(fixture, DEMO_TASKS.twin);
    expect(said()).toMatch(/^Above: red ball.* Below: yellow star.*empty\.$/);
    useTask(fixture, DEMO_TASKS.meet);
    expect(said()).toContain(en.srBothRoll);
    expect(text(fixture, '.status')).toContain('every 2 above, every 3 below');
    useTask(fixture, DEMO_TASKS.swap);
    expect(said()).toContain('swaps red ball and yellow star');
    useTask(fixture, DEMO_TASKS.count);
    expect(said()).toContain('Count this bead: yellow star.');
    expect(el(fixture).querySelector('.asked-bead')).not.toBeNull();
  });

  it('shows the jumps between the numbers only once the help is on', () => {
    const fixture = setup('weaver-17');
    start(fixture);
    useTask(fixture, DEMO_TASKS.turns);
    const jumps = () =>
      [...el(fixture).querySelectorAll('.jump')].map((jump) => jump.textContent?.trim());
    expect(jumps()).toEqual(['', '', '', '']);
    slip(fixture);
    slip(fixture);
    // The jumps that were made, never the one that is asked for.
    expect(jumps()).toEqual(['+5', '−2', '+5', '−2']);
  });

  it('plays a ribbon with holes to its end, with a rest for every hole', () => {
    const fixture = setup('weaver-13');
    start(fixture);
    useTask(fixture, DEMO_TASKS.holes);
    const song = vi.spyOn(fixture.debugElement.injector.get(WeaverSounds), 'song');
    click(fixture, '.listen');
    const [beads] = song.mock.calls[0];
    expect(beads).toHaveLength(8);
    expect(beads.map((bead) => bead === null)).toEqual([
      false,
      false,
      true,
      false,
      false,
      false,
      true,
      false,
    ]);
  });

  it('points at the whole basket, never at the right bead', () => {
    const fixture = setup('weaver-1');
    start(fixture);
    expect(inside(fixture).nextTap()).toBe('basket');
    expect(el(fixture).querySelector('.controls')!.getAttribute('data-guide')).toBe('basket');
    const looks = [...el(fixture).querySelectorAll(PICKS)].map((button) => button.className);
    expect(new Set(looks).size).toBe(1);
  });

  it('opens the film while the wind waits', () => {
    localStorage.setItem('feenland.weaver-pace.v1', 'fast');
    const fixture = setup('weaver-1');
    start(fixture);
    click(fixture, 'ui-play-bar .help');
    expect(el(fixture).querySelector('ui-coach-dialog app-weaver-demo')).not.toBeNull();
    step(fixture, 60_000);
    expect(round(fixture).gone).toBe(false);
  });

  it('waits with the finish card until the film is closed', () => {
    const fixture = setup('weaver-1');
    start(fixture);
    for (let turn = 1; turn < ROUND_LENGTH; turn++) {
      solve(fixture);
      goOn(fixture);
    }
    solve(fixture);
    click(fixture, 'ui-play-bar .help');
    step(fixture, 20_000);
    expect(round(fixture).complete).toBe(false);
    expect(el(fixture).querySelector('ui-coach-dialog')).not.toBeNull();
    click(fixture, 'ui-coach-dialog .primary');
    expect(round(fixture).complete).toBe(true);
    expect(el(fixture).querySelector('ui-coach-dialog')).toBeNull();
  });

  it('visits the hall and hangs a ribbon of its own from the free loom', () => {
    const fixture = setup('weaver-1');
    click(fixture, '.places button', 0);
    expect(el(fixture).querySelectorAll('app-weaver-hall .wall li')).toHaveLength(20);
    expect(text(fixture, 'app-weaver-hall')).toContain(en.hallOwnNone);
    click(fixture, '.to-loom');
    const loom = 'app-weaver-studio ';
    click(fixture, `${loom}.beads button`, 0);
    click(fixture, `${loom}.beads button`, 2);
    click(fixture, `${loom}.ways button`, 1);
    click(fixture, `${loom}.cloths button`, 3);
    click(fixture, `${loom}.desk > .button`);
    step(fixture, 4000);
    click(fixture, `${loom}.desk > .button`);
    expect(TestBed.inject(WeaverScores).own()).toEqual([
      { beads: ['berry', 'star'], mirror: true, color: 3 },
    ]);
    click(fixture, `${loom}.desk > .button`);
    expect(el(fixture).querySelectorAll('app-weaver-hall .own li')).toHaveLength(1);
    click(fixture, 'app-weaver-hall .down');
    expect(TestBed.inject(WeaverScores).own()).toEqual([]);
  });

  it('stops its timers when the child leaves', () => {
    const fixture = setup('weaver-1');
    const play = vi.spyOn(fixture.debugElement.injector.get(WeaverSounds), 'play');
    start(fixture);
    solve(fixture);
    play.mockClear();
    fixture.destroy();
    vi.advanceTimersByTime(20_000);
    expect(play).not.toHaveBeenCalled();
  });

  it.each(['en', 'de', 'es', 'fr'] as const)('has every text in %s', (locale) => {
    const keys = Object.keys(en).sort();
    expect(Object.keys(weaverTranslations[locale]).sort()).toEqual(keys);
    for (const [key, value] of Object.entries(weaverTranslations[locale])) {
      expect(value.trim(), key).not.toBe('');
      const slots = (words: string) => (words.match(/\{\w+\}/g) ?? []).sort();
      expect(slots(value), key).toEqual(slots(en[key as keyof typeof en]));
    }
  });
});
