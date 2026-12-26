import { type WritableSignal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { LocaleService } from '../../core/locale';
import { ProgressService } from '../../core/progress';
import { recordedRounds } from '../../testing/recorded-rounds';
import { Pasture } from './pasture';
import { DEMO_TASKS } from './pasture-demo';
import { MISS_SECONDS, type PastureFrame } from './pasture-frame';
import { workFor, type Work } from './pasture-frames';
import { pastureStage, pastureStages, type DemoKind } from './pasture-levels';
import { pastureTranslations } from './pasture-messages';
import { parsePasture, PastureScores } from './pasture-scores';
import {
  allCells,
  colOf,
  fenceLength,
  homeNumbers,
  mirrored,
  rectCells,
  rowOf,
  type Cells,
} from './pasture-shapes';
import { PastureSounds } from './pasture-sounds';
import {
  answerOf,
  answersOf,
  finished,
  grow,
  isUnfinished,
  judge,
  rectangles,
  sunSeconds,
  type LayTask,
  type Task,
} from './pasture-tasks';

const en = pastureTranslations.en;

type Round = Work & {
  readonly tasks: readonly Task[];
  readonly comebackOf: readonly (number | null)[];
  readonly results: readonly boolean[];
  readonly index: number;
  readonly slips: number;
  readonly misses: number;
  readonly busy: boolean;
  readonly gone: boolean;
  readonly complete: boolean;
  readonly score: number;
  readonly sparks: number;
};
interface Internals {
  round: WritableSignal<Round>;
  frame(): PastureFrame;
  nextTap(): string | null;
}
type Page = ComponentFixture<Pasture>;

/** Moves time on in quarter seconds, letting the page and its effects catch up at each step. */
function step(fixture: ComponentFixture<unknown>, ms: number) {
  for (let t = 0; t < ms; t += 250) {
    vi.advanceTimersByTime(Math.min(250, ms - t));
    fixture.detectChanges();
  }
}
function setup(id: string): Page {
  TestBed.configureTestingModule({
    imports: [Pasture],
    providers: [
      provideRouter([]),
      { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id })) } },
    ],
  });
  TestBed.inject(LocaleService).select('en');
  const fixture = TestBed.createComponent(Pasture);
  fixture.detectChanges();
  return fixture;
}

const turnsOf = (stage: number) => pastureStage(`pasture-${stage}`)!.turns;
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
const tapGround = (fixture: Page, id: number) =>
  click(fixture, `app-pasture-grid button[data-id="${id}"]`);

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

/** A meadow that fits the order. */
function rightMeadow(now: LayTask): Cells {
  const { grid, order, things } = now;
  if (order.shape === 'plot') return now.plot;
  if (order.shape === 'mirror') return mirrored(grid, now.given!, now.brook!);
  if (now.brush === 'row') return now.plot.slice(0, order.tiles!);
  const blocked = things.map(({ cell }) => cell);
  // Round a pond the grass starts as the ring: growing one by chance can take for ever.
  const near = (cell: number) =>
    order.ring &&
    blocked.some(
      (wet) =>
        Math.abs(colOf(grid, cell) - colOf(grid, wet)) <= 1 &&
        Math.abs(rowOf(grid, cell) - rowOf(grid, wet)) <= 1,
    );
  const ring = now.plot.filter(near);
  const boxes = order.shape === 'rect' ? rectangles(grid, order.tiles!) : [];
  if (order.small) {
    const { small } = order;
    return allCells(grid).filter((cell) => {
      const [col, row] = [colOf(grid, cell) >> 1, rowOf(grid, cell) >> 1];
      return col < small.grid.cols && small.cells.includes(row * small.grid.cols + col);
    });
  }
  if (order.full)
    for (const cell of allCells(grid)) {
      const box = { col: 0, row: 0, wide: colOf(grid, cell) + 1, high: rowOf(grid, cell) + 1 };
      if (judge(now, rectCells(grid, box)) === null) return rectCells(grid, box);
    }
  for (let n = 0; n < 60_000; n++) {
    const box = boxes[n % Math.max(1, boxes.length)];
    const cells = box
      ? rectCells(grid, { col: 0, row: 0, wide: box[0], high: box[1] })
      : grow(
          grid,
          blocked,
          order.tiles!,
          Math.random() * 8 - 4,
          Math.random,
          // One tile short of the whole ring, a corner stays bare: each is tried in turn.
          ring.length > order.tiles! ? ring.filter((_, at) => at !== n % ring.length) : ring,
        );
    if (cells && judge(now, cells) === null) return cells;
  }
  throw new Error(`No meadow for ${JSON.stringify(order)}`);
}
/** Grass that uses every tile, but not the way the order says. */
function wrongMeadow(now: LayTask): Cells {
  if (now.brush === 'row') return now.plot.filter((cell) => rowOf(now.grid, cell) === 0);
  for (let n = 0; n < 5000; n++) {
    const cells = [...now.plot].sort(() => Math.random() - 0.5).slice(0, now.order.tiles ?? 4);
    const help = judge(now, cells);
    if (help && !isUnfinished(help)) return cells;
  }
  throw new Error('No wrong meadow');
}
function lay(fixture: Page, want: Cells) {
  const now = task(fixture);
  if (now.kind !== 'lay') throw new Error('No grass to lay');
  if (now.brush === 'row') {
    for (let row = 0; row < now.grid.rows; row++) {
      const cells = now.plot.filter((cell) => rowOf(now.grid, cell) === row);
      const [is, wanted] = [round(fixture).laid, want].map((all) => all.includes(cells[0]));
      if (is !== wanted) tapGround(fixture, row);
    }
    return;
  }
  for (const cell of round(fixture).laid) if (!want.includes(cell)) tapGround(fixture, cell);
  for (const cell of want) if (!round(fixture).laid.includes(cell)) tapGround(fixture, cell);
}
/** Lays the grass or builds the fence there is a question about. */
function build(fixture: Page) {
  const now = task(fixture);
  if (round(fixture).asking) return;
  if (now.kind === 'lay' && now.ask) lay(fixture, rightMeadow(now));
  else if (now.kind === 'fence') {
    const { length } = el(fixture).querySelectorAll('app-pasture-grid button');
    for (let n = 0; n < length; n++) click(fixture, 'app-pasture-grid button', n);
  } else return;
  step(fixture, 750);
  expect(round(fixture).asking).toBe(true);
}

/** One wrong try, whatever the kind of turn, and the wait until it is over. */
function slip(fixture: Page) {
  const now = task(fixture);
  build(fixture);
  if (now.kind === 'lay' && !now.ask) {
    lay(fixture, wrongMeadow(now));
    click(fixture, '.go');
  } else {
    const wrong = answersOf(now).findIndex((answer) => answer !== answerOf(now));
    click(fixture, 'app-pasture-answers button', wrong);
  }
  step(fixture, MISS_SECONDS * 1000 + 100);
}
/** Solves the turn on screen. */
function solve(fixture: Page) {
  const now = task(fixture);
  build(fixture);
  if (now.kind === 'lay' && !now.ask) {
    lay(fixture, rightMeadow(now));
    click(fixture, '.go');
  } else click(fixture, 'app-pasture-answers button', answersOf(now).indexOf(answerOf(now)!));
  expect(round(fixture).solved, now.kind).toBe(true);
}
const goOn = (fixture: Page) => click(fixture, '.after .primary');

describe('Dragon Meadows', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
  });

  it.each(pastureStages.map((stage) => stage.stage))(
    'level %i plays from the start to three stars and leaves its meadow on the hill',
    (stage) => {
      const id = `pasture-${stage}`;
      const fixture = setup(id);
      start(fixture);
      const { length } = turnsOf(stage);
      let last: Cells = [];
      for (let turn = 0; turn < length; turn++) {
        expect(round(fixture).index).toBe(turn);
        solve(fixture);
        last = finished(task(fixture), round(fixture).laid);
        goOn(fixture);
      }
      expect(round(fixture).complete).toBe(true);
      expect(el(fixture).querySelectorAll('.star.earned')).toHaveLength(3);
      expect(text(fixture, '.home-card h2')).toBe(en.perfectRound);
      const scores = TestBed.inject(PastureScores);
      expect(scores.built()).toBe(1);
      expect(scores.meadows()[id].cells).toHaveLength(last.length);
      expect(scores.best()[id]).toBe(round(fixture).score);
      const { stars, mastered } = TestBed.inject(ProgressService).progress();
      expect(stars?.[id]).toBe(3);
      expect(mastered).toContain(id);
    },
  );

  it('brings a missed kind of order back before the big one, and it wins the star back', () => {
    const rounds = recordedRounds();
    const fixture = setup('pasture-7');
    const { length } = turnsOf(7);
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
    // The stars let the second chance count; the history keeps the orders of the round.
    expect(rounds()).toEqual([
      { levelId: 'pasture-7', stars: 3, correct: length - 1, mistakes: 1 },
    ]);
  });

  it.each(Object.entries(DEMO_TASKS) as [DemoKind, Task][])(
    'helps after a slip (%s) with a rule, not with the answer',
    (_, known) => {
      const fixture = setup('pasture-1');
      start(fixture);
      useTask(fixture, known);
      build(fixture);
      const looks = () =>
        [...el(fixture).querySelectorAll('app-pasture-answers button')].map((b) => b.className);
      const plain = looks();
      const before = round(fixture).score;
      slip(fixture);
      const hint = text(fixture, '.hint');
      expect(hint.length).toBeGreaterThan(15);
      expect(hint).not.toMatch(/\d/);
      expect(hint).not.toMatch(/\b(left|right)\b(?! and)/);
      expect(looks()).toEqual(plain);
      expect(round(fixture)).toMatchObject({ score: before, solved: false });
      solve(fixture);
    },
  );

  it('keeps what lies on the hill after a wrong try: one tile moved is enough', () => {
    const fixture = setup('pasture-8');
    start(fixture);
    // Four tiles in a square, but the dragon wants a longer fence.
    useTask(fixture, DEMO_TASKS.sameTiles);
    click(fixture, '.go');
    expect(text(fixture, '.hint')).toContain(en.helpFenceShort);
    step(fixture, MISS_SECONDS * 1000 + 100);
    expect(round(fixture).laid).toEqual([1, 2, 5, 6]);
    tapGround(fixture, 1);
    tapGround(fixture, 4);
    click(fixture, '.go');
    expect(round(fixture).solved).toBe(true);
  });

  it('takes an empty cart and grass left in it as nearly there, not as a slip', () => {
    const fixture = setup('pasture-8');
    start(fixture);
    useTask(fixture, DEMO_TASKS.sameTiles);
    tapGround(fixture, 0);
    expect(round(fixture).laid).toEqual([1, 2, 5, 6]);
    expect(text(fixture, '.hint')).toBe(en.cartEmpty);
    tapGround(fixture, 1);
    click(fixture, '.go');
    expect(text(fixture, '.hint')).toContain(en.helpCart);
    expect(round(fixture)).toMatchObject({ slips: 0, misses: 0, solved: false });
  });

  it('says to pick a tile up first while the cart is empty, then where to lay it', () => {
    const fixture = setup('pasture-8');
    start(fixture);
    useTask(fixture, DEMO_TASKS.sameTiles);
    expect(text(fixture, '.tap-ground')).toContain(en.tapMove);
    tapGround(fixture, 1);
    expect(text(fixture, '.tap-ground')).toContain(en.tapGrass);
  });

  it('fences in slanted corners and remembers them on the hill', () => {
    const fixture = setup('pasture-16');
    start(fixture);
    const halves = DEMO_TASKS.halves;
    inside(fixture).round.update((state) => ({ ...state, index: state.tasks.length - 1 }));
    useTask(fixture, halves);
    solve(fixture);
    // A mountain of 2 + 4 tiles: two pieces straight up the sides, four below, four slanted ones.
    expect(inside(fixture).frame().fence).toHaveLength(4);
    goOn(fixture);
    const home = TestBed.inject(PastureScores).meadows()['pasture-16'];
    expect(home.halves).toHaveLength(4);
    expect(homeNumbers(home)).toEqual({ n: 4, f: 8 });
    expect(parsePasture(JSON.parse(localStorage.getItem('feenland.pasture.v1')!)).meadows).toEqual({
      'pasture-16': home,
    });
  });

  it('leaves the first half at the brook where it is', () => {
    const fixture = setup('pasture-15');
    start(fixture);
    useTask(fixture, DEMO_TASKS.mirror);
    expect(inside(fixture).frame().cells).toEqual([1, 4, 5]);
    expect(el(fixture).querySelector('app-pasture-grid button[data-id="1"]')).toBeNull();
    tapGround(fixture, 2);
    click(fixture, '.go');
    expect(text(fixture, '.hint')).toBe(en.helpPartner);
    expect(round(fixture)).toMatchObject({ slips: 0, solved: false });
  });

  it('says kindly that tiles touching at a corner are not one meadow', () => {
    const fixture = setup('pasture-1');
    start(fixture);
    const rect = DEMO_TASKS.rect as LayTask;
    useTask(fixture, { ...rect, order: { ...rect.order, tiles: 2, shape: 'any' } });
    tapGround(fixture, 0);
    tapGround(fixture, 6);
    click(fixture, '.go');
    expect(text(fixture, '.hint')).toContain(en.helpCorner);
  });

  it('counts tiles and fence for the child only in the riddles', () => {
    const fixture = setup('pasture-3');
    start(fixture);
    expect(el(fixture).querySelector('app-pasture-order .now')).toBeNull();
    useTask(fixture, DEMO_TASKS.sameTiles);
    expect(el(fixture).querySelectorAll('app-pasture-order .now')).toHaveLength(2);
    // The tiles are right, and the fence is on its way: the numbers follow every tap.
    expect(inside(fixture).frame().fence).toHaveLength(8);
    tapGround(fixture, 1);
    tapGround(fixture, 4);
    expect(inside(fixture).frame().fence).toHaveLength(10);
  });

  it('has no sun at first; with one, running late takes only the bonus spark', () => {
    const fixture = setup('pasture-6');
    start(fixture);
    expect(inside(fixture).frame().sun).toBeNull();
    expect(el(fixture).querySelector('ui-time-track')).toBeNull();
    TestBed.resetTestingModule();

    localStorage.setItem('feenland.pasture-pace.v1', 'fast');
    const timed = setup('pasture-6');
    start(timed);
    expect(inside(timed).frame().sun).toBeGreaterThan(0.9);
    solve(timed);
    expect(round(timed).sparks).toBe(1);
    expect(el(timed).querySelector('ui-time-track[data-state="won"]')).not.toBeNull();
    goOn(timed);
    step(timed, (sunSeconds('fast', task(timed)) + 1) * 1000);
    expect(round(timed)).toMatchObject({ gone: true, solved: false });
    expect(el(timed).querySelector('ui-time-track[data-state="over"]')).not.toBeNull();
    solve(timed);
    expect(round(timed)).toMatchObject({ sparks: 1, results: [true, true], misses: 0 });
  });

  it('goes on by itself once the dragon has played', () => {
    const fixture = setup('pasture-7');
    start(fixture);
    solve(fixture);
    step(fixture, 14_000);
    expect(round(fixture).index).toBe(1);
  });

  it('can be played with the keyboard', () => {
    const fixture = setup('pasture-7');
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
    useTask(fixture, DEMO_TASKS.rect);
    lay(fixture, [0, 1, 2, 3, 5, 6, 7, 8]);
    key('Enter');
    expect(round(fixture).results).toEqual([true, true]);
  });

  it('tells in words what lies on the hill, and the words follow', () => {
    const fixture = setup('pasture-8');
    start(fixture);
    useTask(fixture, DEMO_TASKS.sameTiles);
    const before = text(fixture, '.controls .sr-only');
    expect(before.length).toBeGreaterThan(20);
    tapGround(fixture, 1);
    expect(text(fixture, '.controls .sr-only')).not.toBe(before);
  });

  it('points at all the answers together, never at the right one', () => {
    const fixture = setup('pasture-7');
    start(fixture);
    expect(inside(fixture).nextTap()).toBe('answers');
    expect(el(fixture).querySelector('.controls')!.getAttribute('data-guide')).toBe('answers');
    const looks = [...el(fixture).querySelectorAll('app-pasture-answers button')];
    expect(new Set(looks.map((button) => button.className)).size).toBe(1);
  });

  it('holds the sun and the next dragon while the film is open', () => {
    localStorage.setItem('feenland.pasture-pace.v1', 'fast');
    const fixture = setup('pasture-7');
    start(fixture);
    click(fixture, 'ui-play-bar .help');
    expect(el(fixture).querySelector('ui-coach-dialog app-pasture-demo')).not.toBeNull();
    step(fixture, 60_000);
    expect(round(fixture).gone).toBe(false);
    click(fixture, 'ui-coach-dialog .primary');
    solve(fixture);
    click(fixture, 'ui-play-bar .help');
    step(fixture, 30_000);
    expect(round(fixture).index).toBe(0);
    click(fixture, 'ui-coach-dialog .primary');
    step(fixture, 1000);
    expect(round(fixture).index).toBe(1);
  });

  it('shows the hillside and the free plot, and comes back', () => {
    const fixture = setup('pasture-1');
    click(fixture, '.places button', 0);
    expect(el(fixture).querySelectorAll('app-pasture-hill .view a')).toHaveLength(
      pastureStages.length,
    );
    click(fixture, 'app-pasture-hill .back');
    click(fixture, '.places button', 1);
    const free = 'app-pasture-free app-pasture-grid button';
    const before = el(fixture).querySelectorAll(`${free}[aria-pressed="true"]`).length;
    click(fixture, `${free}[aria-pressed="false"]`);
    expect(el(fixture).querySelectorAll(`${free}[aria-pressed="true"]`)).toHaveLength(before + 1);
    expect(text(fixture, 'app-pasture-free .numbers')).toContain(`${before + 1}`);
    click(fixture, 'app-pasture-free .go');
    step(fixture, 2000);
    click(fixture, 'app-pasture-free .back');
    expect(el(fixture).querySelector('.start-dock')).not.toBeNull();
    // Building freely brings no stars and no points.
    expect(TestBed.inject(ProgressService).progress().stars?.['pasture-1']).toBeUndefined();
    expect(TestBed.inject(PastureScores).built()).toBe(0);
  });

  it('says hello and good night on the hillside', () => {
    localStorage.setItem(
      'feenland.pasture.v1',
      JSON.stringify({
        version: 1,
        best: {},
        meadows: { 'pasture-3': { cols: 3, rows: 2, cells: [0, 1, 2, 3, 4, 5], dragon: 'ember' } },
      }),
    );
    const fixture = setup('pasture-1');
    click(fixture, '.places button', 0);
    const home = el(fixture).querySelector('app-pasture-hill .view button')!;
    expect(home.textContent! + home.getAttribute('aria-label')).toMatch(/6.*10/);
    click(fixture, 'app-pasture-hill .view button');
    click(fixture, '.bedtime');
    expect(text(fixture, '.bedtime')).toBe(en.hillMorning);
    expect(fenceLength({ cols: 3, rows: 2 }, [0, 1, 2, 3, 4, 5])).toBe(10);
  });

  it('stops its timers when the child leaves', () => {
    const fixture = setup('pasture-7');
    const play = vi.spyOn(fixture.debugElement.injector.get(PastureSounds), 'play');
    start(fixture);
    solve(fixture);
    play.mockClear();
    fixture.destroy();
    vi.advanceTimersByTime(20_000);
    expect(play).not.toHaveBeenCalled();
  });
});
