import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { FilmControls } from '@feenland/ui';
import { LocaleService } from '../../core/locale';
import { MotionPreference } from '../../core/motion';
import { demoFilm } from '../../shared/demo-film';
import { pastureDemoText, type PastureDemoKey } from './pasture-demo-text';
import { WILD } from './pasture-dragons';
import type { PastureFrame } from './pasture-frame';
import { hillView, workFor, type Work } from './pasture-frames';
import { answerIcon, PastureIcon } from './pasture-icon';
import { PastureLabels } from './pasture-labels';
import { cellMiddle, edgeSpot, layoutFor, project } from './pasture-layout';
import type { DemoKind } from './pasture-levels';
import { pastureText } from './pasture-messages';
import { PastureOrder } from './pasture-order';
import { PastureScene } from './pasture-scene';
import { allCells, edgesOf, fenceOf, walkOrder, type Cells, type Grid } from './pasture-shapes';
import {
  answersOf,
  type Ask,
  type CountTask,
  type LayTask,
  type Order,
  type Task,
} from './pasture-tasks';

/** One picture of a film: what lies on the hill, and where the finger points. */
export interface DemoStep {
  readonly caption: PastureDemoKey;
  readonly ms: number;
  readonly work: Work;
  /** Waiting, on an answer (its place in the row), on the big button, on a tile or on a side. */
  readonly finger:
    | 'rest'
    | 'go'
    | { readonly tool: number }
    | { readonly cell: number }
    | { readonly edge: number };
}

const SMALL: Grid = { cols: 4, rows: 3 };
const WIDE: Grid = { cols: 5, rows: 3 };
const LONG: Grid = { cols: 6, rows: 3 };
// The numbers along the sides need a patch of ground round the lawn.
const RIMMED: Grid = { cols: 5, rows: 4 };
const PAIR: Grid = { cols: 9, rows: 3 };
const ANY: Order = {
  tiles: null,
  fence: null,
  shape: 'any',
  not: null,
  ring: false,
  wishes: [],
};
const ask = (what: Ask['what'], right: number, ...all: readonly number[]): Ask => ({
  what,
  options: all.map((value) => ({ value, help: value === right ? null : 'helpWalk' })),
});
const lay = (
  from: LayTask['from'],
  grid: Grid,
  order: Partial<Order>,
  more: Partial<LayTask> = {},
): LayTask => {
  const blocked = (more.things ?? []).map(({ cell }) => cell);
  return {
    kind: 'lay',
    from,
    grid,
    things: [],
    order: { ...ANY, ...order },
    plot: allCells(grid).filter((cell) => !blocked.includes(cell)),
    start: [],
    stock: null,
    brush: 'cell',
    counts: false,
    ask: null,
    ...more,
  };
};
const count = (
  from: CountTask['from'],
  cells: Cells,
  asked: Ask,
  more: Partial<CountTask> = {},
): CountTask => ({
  kind: 'count',
  from,
  grid: SMALL,
  things: [],
  cells,
  bare: false,
  cloud: [],
  standing: [],
  signs: false,
  ask: asked,
  ...more,
});

const ROW = [0, 1, 2, 3];
const SQUARE = [1, 2, 5, 6];
const ROUND_SQUARE = walkOrder(SMALL, fenceOf(SMALL, SQUARE));
const TWO = [5, 6];
const ROUND_TWO = walkOrder(SMALL, fenceOf(SMALL, TWO));

/** The film's task. Every meadow and number in it is made up and fixed. */
export const DEMO_TASKS: Readonly<Record<DemoKind, Task>> = {
  cover: lay(
    'cover',
    SMALL,
    { shape: 'plot' },
    { plot: [1, 5, 6, 9], ask: ask('tiles', 4, 3, 4, 5) },
  ),
  rows: count('rows', allCells(SMALL), ask('tiles', 12, 7, 8, 12, 14), { cloud: [5, 6] }),
  rect: lay('rect', WIDE, { tiles: 8, shape: 'rect' }),
  pond: lay(
    'ring',
    WIDE,
    { tiles: 8, ring: true },
    {
      things: [{ what: 'pond', cell: 7 }],
    },
  ),
  steps: {
    kind: 'fence',
    from: 'steps',
    grid: SMALL,
    things: [],
    cells: TWO,
    ask: ask('fence', 6, 4, 6, 8),
  },
  missing: count('missing', SQUARE, ask('missing', 3, 3, 4, 5, 8), {
    standing: ROUND_SQUARE.slice(3),
  }),
  measure: count('measure', [0, 1, 2, 4, 5, 6], ask('fence', 10, 5, 6, 10, 14)),
  sameTiles: lay(
    'sameTiles',
    SMALL,
    { tiles: 4, fence: 10 },
    { start: SQUARE, stock: 4, counts: true },
  ),
  sameFence: lay(
    'sameFence',
    SMALL,
    { tiles: 4, fence: 8 },
    { start: [1, 5, 6], stock: 4, counts: true },
  ),
  compare: {
    kind: 'compare',
    from: 'compare',
    grid: PAIR,
    things: [],
    left: [0, 1, 2, 9, 10, 11],
    right: [13, 14, 15, 16, 17],
    what: 'tiles',
  },
  signs: count('measure', [6, 7, 8, 11, 12, 13], ask('tiles', 6, 5, 6, 8, 10), {
    grid: RIMMED,
    signs: true,
  }),
  best: lay(
    'best',
    SMALL,
    { tiles: 4, fence: 'least' },
    { start: [4, 5, 6, 7], stock: 4, counts: true },
  ),
  mirror: lay(
    'mirror',
    SMALL,
    { tiles: 3, shape: 'mirror' },
    { given: [1, 4, 5], plot: [2, 3, 6, 7, 10, 11], brook: 'up' },
  ),
  // A mountain: corners 0 and 1 are the back ones.
  halves: count('halves', [1, 2, 4, 5, 6, 7], ask('tiles', 4, 2, 4, 6, 7), {
    halves: [4, 9, 16, 29],
  }),
  wall: count('wall', [0, 1, 2, 4, 5, 6], ask('fence', 7, 6, 7, 8, 10), { wall: true }),
  giant: lay('giant', WIDE, {
    tiles: 8,
    shape: 'giant',
    small: { grid: { cols: 2, rows: 1 }, cells: [0, 1] },
  }),
  hidden: count('hidden', allCells(SMALL), ask('rows', 3, 2, 3, 4), {
    seen: ROW,
    cloud: allCells(SMALL).slice(4),
  }),
  biggest: lay('biggest', SMALL, { fence: 10, full: true }, { start: [1, 5, 6, 7], counts: true }),
  grand: lay('grand', LONG, { tiles: 6, fence: 14, wishes: ['run'] }, { stock: 6, counts: true }),
};

const SUMMARY: Readonly<Record<DemoKind, PastureDemoKey>> = {
  cover: 'summaryCover',
  rows: 'summaryRows',
  rect: 'summaryRect',
  pond: 'summaryPond',
  steps: 'summarySteps',
  missing: 'summaryMissing',
  measure: 'summaryMeasure',
  sameTiles: 'summarySameTiles',
  sameFence: 'summarySameFence',
  compare: 'summaryCompare',
  signs: 'summarySigns',
  best: 'summaryBest',
  grand: 'summaryGrand',
  mirror: 'summaryMirror',
  halves: 'summaryHalves',
  wall: 'summaryWall',
  giant: 'summaryGiant',
  hidden: 'summaryHidden',
  biggest: 'summaryBiggest',
};

/** The film's pictures for each kind of level. The last one is where the film rests. */
export function demoSteps(kind: DemoKind): readonly DemoStep[] {
  const start = workFor(DEMO_TASKS[kind]);
  const step = (
    caption: PastureDemoKey,
    ms: number,
    finger: DemoStep['finger'] = 'rest',
    work: Partial<Work> = {},
  ): DemoStep => ({ caption, ms, finger, work: { ...start, ...work } });
  const laid = (...cells: number[]) => ({ laid: cells });
  const done = (...cells: number[]) => ({ laid: cells, solved: true });
  switch (kind) {
    case 'cover':
      return [
        step('capEarth', 1800),
        step('capLay', 1200, { cell: 1 }, laid(1)),
        step('capLay', 1000, { cell: 5 }, laid(1, 5)),
        step('capLay', 1300, { cell: 9 }, laid(1, 5, 6, 9)),
        step('capCount', 2000, { tool: 1 }, { ...laid(1, 5, 6, 9), asking: true }),
        step('capCount', 2400, 'rest', { ...done(1, 5, 6, 9), asking: true }),
      ];
    case 'rows':
      return [
        step('capRow', 2300, { cell: 0 }),
        step('capRows', 2300, { cell: 8 }),
        step('capSum', 2200, { tool: 2 }),
        step('capSum', 2600, 'rest', { solved: true }),
      ];
    case 'rect':
      return [
        step('capRect', 2000),
        step('capFirstRow', 1000, { cell: 1 }, laid(0, 1)),
        step('capFirstRow', 1300, { cell: 3 }, laid(0, 1, 2, 3)),
        step('capSameRow', 1700, { cell: 8 }, laid(0, 1, 2, 3, 5, 6, 7, 8)),
        step('capGate', 1700, 'go', laid(0, 1, 2, 3, 5, 6, 7, 8)),
        step('capGate', 2400, 'rest', done(0, 1, 2, 3, 5, 6, 7, 8)),
      ];
    case 'pond':
      return [
        step('capPond', 2000),
        step('capPond', 1100, { cell: 3 }, laid(1, 2, 3)),
        step('capPond', 1100, { cell: 8 }, laid(1, 2, 3, 6, 8)),
        step('capPond', 1300, { cell: 13 }, laid(1, 2, 3, 6, 8, 11, 12, 13)),
        step('capGate', 1700, 'go', laid(1, 2, 3, 6, 8, 11, 12, 13)),
        step('capGate', 2600, 'rest', done(1, 2, 3, 6, 8, 11, 12, 13)),
      ];
    case 'steps': {
      const built = (pieces: number) => ({ fence: ROUND_TWO.slice(0, pieces) });
      return [
        step('capSides', 2000),
        step('capSides', 1100, { edge: ROUND_TWO[1] }, built(2)),
        step('capSides', 1100, { edge: ROUND_TWO[3] }, built(4)),
        step('capSides', 1300, { edge: ROUND_TWO[5] }, built(6)),
        step('capCount', 2000, { tool: 1 }, { ...built(6), asking: true }),
        step('capCount', 2400, 'rest', { ...built(6), asking: true, solved: true }),
      ];
    }
    case 'missing':
      return [
        step('capStands', 2300),
        step('capOpen', 2300, { edge: ROUND_SQUARE[1] }),
        step('capOpen', 2000, { tool: 0 }),
        step('capClosed', 2600, 'rest', { solved: true }),
      ];
    case 'measure':
      return [
        step('capWalk', 1300, { cell: 0 }),
        step('capWalk', 1100, { cell: 2 }),
        step('capWalk', 1100, { cell: 6 }),
        step('capWalk', 1300, { cell: 4 }),
        step('capEvery', 2100, { tool: 2 }),
        step('capEvery', 2600, 'rest', { solved: true }),
      ];
    case 'sameTiles':
      return [
        step('capLonger', 2200),
        step('capPick', 1700, { cell: 1 }, laid(2, 5, 6)),
        step('capMove', 1900, { cell: 4 }, laid(2, 4, 5, 6)),
        step('capGate', 1700, 'go', laid(2, 4, 5, 6)),
        step('capGate', 2600, 'rest', done(2, 4, 5, 6)),
      ];
    case 'sameFence':
      return [
        step('capMore', 2200),
        step('capNotch', 2000, { cell: 2 }, laid(1, 2, 5, 6)),
        step('capSame', 2000, 'rest', laid(1, 2, 5, 6)),
        step('capGate', 1700, 'go', laid(1, 2, 5, 6)),
        step('capGate', 2600, 'rest', done(1, 2, 5, 6)),
      ];
    case 'compare':
      return [
        step('capInside', 2300, { cell: 10 }),
        step('capLong', 2400, { cell: 15 }),
        step('capInside', 2000, { tool: 0 }),
        step('capInside', 2800, 'rest', { solved: true }),
      ];
    case 'signs':
      return [
        step('capAcross', 2200, { cell: 7 }),
        step('capDown', 2200, { cell: 13 }),
        step('capDown', 2000, { tool: 1 }),
        step('capDown', 2800, 'rest', { solved: true }),
      ];
    case 'best':
      return [
        step('capShort', 1900),
        step('capPick', 1300, { cell: 4 }, laid(5, 6, 7)),
        step('capMove', 1300, { cell: 1 }, laid(1, 5, 6, 7)),
        step('capMove', 1500, { cell: 2 }, laid(1, 2, 5, 6)),
        step('capSnug', 1900, 'go', laid(1, 2, 5, 6)),
        step('capSnug', 2600, 'rest', done(1, 2, 5, 6)),
      ];
    case 'mirror':
      return [
        step('capBrook', 2000),
        step('capPartner', 1300, { cell: 2 }, laid(2)),
        step('capPartner', 1100, { cell: 6 }, laid(2, 6)),
        step('capPartner', 1500, { cell: 7 }, laid(2, 6, 7)),
        step('capGate', 1700, 'go', laid(2, 6, 7)),
        step('capGate', 2600, 'rest', done(2, 6, 7)),
      ];
    case 'halves':
      return [
        step('capWhole', 2000, { cell: 5 }),
        step('capPair', 1500, { cell: 1 }),
        step('capPair', 1500, { cell: 2 }),
        step('capPairs', 2000, { tool: 1 }),
        step('capPairs', 2800, 'rest', { solved: true }),
      ];
    case 'wall':
      return [
        step('capWall', 2300, { edge: 1 }),
        step('capOthers', 1300, { edge: edgesOf(SMALL, 6)[1] }),
        step('capOthers', 1300, { edge: edgesOf(SMALL, 5)[2] }),
        step('capOthers', 1300, { edge: edgesOf(SMALL, 4)[3] }),
        step('capOthers', 2000, { tool: 1 }),
        step('capOthers', 2600, 'rest', { solved: true }),
      ];
    case 'giant':
      return [
        step('capTwice', 2000),
        step('capTwice', 1500, { cell: 3 }, laid(0, 1, 2, 3)),
        step('capDeep', 1900, { cell: 8 }, laid(0, 1, 2, 3, 5, 6, 7, 8)),
        step('capGate', 1700, 'go', laid(0, 1, 2, 3, 5, 6, 7, 8)),
        step('capGate', 2600, 'rest', done(0, 1, 2, 3, 5, 6, 7, 8)),
      ];
    case 'hidden':
      return [
        step('capRow', 2200, { cell: 0 }),
        step('capAll', 2200),
        step('capFits', 2200, { tool: 1 }),
        step('capFits', 2800, 'rest', { solved: true }),
      ];
    case 'biggest':
      return [
        step('capRoom', 2000),
        step('capFill', 1500, { cell: 2 }, laid(1, 2, 5, 6, 7)),
        step('capFill', 1500, { cell: 3 }, laid(1, 2, 3, 5, 6, 7)),
        step('capStill', 2000, 'rest', laid(1, 2, 3, 5, 6, 7)),
        step('capGate', 1700, 'go', laid(1, 2, 3, 5, 6, 7)),
        step('capGate', 2600, 'rest', done(1, 2, 3, 5, 6, 7)),
      ];
    case 'grand':
      return [
        step('capWish', 2200),
        step('capWish', 1100, { cell: 7 }, laid(6, 7)),
        step('capWish', 1400, { cell: 10 }, laid(6, 7, 8, 9, 10)),
        step('capMore', 1700, { cell: 14 }, laid(6, 7, 8, 9, 10, 14)),
        step('capGate', 1700, 'go', laid(6, 7, 8, 9, 10, 14)),
        step('capGate', 2800, 'rest', done(6, 7, 8, 9, 10, 14)),
      ];
  }
}

/** The film's own units: everything is laid out for this size and scaled to the box it gets. */
export const STAGE = { width: 400, height: 190, tools: 58 } as const;

/** What the hill shows in one picture of the film. */
export function demoFrame(kind: DemoKind, step: DemoStep): PastureFrame {
  return {
    ...hillView(DEMO_TASKS[kind], step.work),
    turn: 0,
    dragon: { who: WILD[3], stage: 0 },
    finale: false,
    mood: step.work.solved ? 'happy' : 'wait',
    sun: null,
    misses: 0,
  };
}

interface Tool {
  readonly text: string;
  readonly icon: boolean;
}

/**
 * A tiny "how to play" film on the game's own flat hill, so a child sees the move instead of
 * reading about it. It plays once by itself and waits on the last picture; the round button
 * pauses it or plays it again, and it holds while it is scrolled out of view. Under calm motion
 * it does not play: the button shows the next still picture.
 */
@Component({
  selector: 'app-pasture-demo',
  imports: [FilmControls, PastureIcon, PastureLabels, PastureOrder, PastureScene],
  template: `
    <div #film class="film" aria-hidden="true" [attr.data-kind]="kind()" [attr.data-step]="shown()">
      <div class="stage" [style.--k]="scale()">
        <app-pasture-scene [frame]="frame()" [width]="stage.width" [height]="stage.height" />
        <app-pasture-labels
          [task]="task()"
          [solved]="step().work.solved"
          [width]="stage.width"
          [height]="stage.height"
        />
        @if (!step().work.solved) {
          <app-pasture-order
            [tight]="true"
            [task]="task()"
            [laid]="step().work.laid"
            [asking]="step().work.asking"
            [width]="stage.width"
            [height]="stage.height"
          />
        }
        <div class="tools">
          @for (tool of tools(); track $index) {
            <span class="tool" [class.pressed]="pressed($index)">
              @if (tool.icon) {
                <app-pasture-icon [kind]="icon()" />
              }
              {{ tool.text }}
            </span>
          }
          @if (goText(); as go) {
            <span class="go" [class.pressed]="step().finger === 'go'">{{ go }}</span>
          }
        </div>
        <svg class="finger" viewBox="0 0 28 37" [style.translate]="finger()">
          <path
            d="M10 18V4a3.5 3.5 0 0 1 7 0v10l7 1.6a4 4 0 0 1 2.8 4.5L25.4 30a7 7 0 0 1-7 5.8H12a7 7 0 0 1-5.6-3L1 26a3 3 0 0 1 4.6-3.9L10 26z"
          />
        </svg>
      </div>
    </div>
    <div class="controls">
      <p class="caption" aria-hidden="true">{{ t(step().caption) }}</p>
      <ui-film-controls
        [count]="steps().length - 1"
        [current]="shown()"
        [playing]="playing()"
        [playLabel]="t(calm() ? 'demoNext' : 'demoReplay')"
        [pauseLabel]="t('demoPause')"
        (toggle)="toggle()"
      />
    </div>
    <p class="sr-only">{{ t(summary()) }}</p>
  `,
  styleUrl: './pasture-demo.css',
})
export class PastureDemo {
  private readonly i = inject(LocaleService);
  private readonly motion = inject(MotionPreference);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly kind = input.required<DemoKind>();

  protected readonly stage = STAGE;
  protected readonly task = computed(() => DEMO_TASKS[this.kind()]);
  protected readonly steps = computed(() => demoSteps(this.kind()));
  protected readonly summary = computed(() => SUMMARY[this.kind()]);

  /** The device asks for less motion (the Settings switch is `MotionPreference`). */
  private readonly reduced = signal(false);
  protected readonly calm = computed(() => this.motion.calm() || this.reduced());
  private readonly player = demoFilm(() => this.steps().map((step) => step.ms), {
    autoplay: false,
  });
  /** Under calm motion the film is a row of stills: this is the one on screen. */
  private readonly still = signal(0);
  protected readonly playing = computed(() => !this.calm() && this.player.playing());
  protected readonly shown = computed(() =>
    Math.min(this.calm() ? this.still() : this.player.step(), this.steps().length - 1),
  );
  protected readonly step = computed(() => this.steps()[this.shown()]);
  protected readonly frame = computed(() => demoFrame(this.kind(), this.step()));

  /** The film's box in the page, as a share of the size it is drawn for. */
  protected readonly scale = signal(1);
  private readonly film = viewChild.required<ElementRef<HTMLElement>>('film');

  protected readonly icon = computed(() => answerIcon(this.task()));
  /** The row under the hill: the same answers as on the game's own buttons. */
  protected readonly tools = computed<readonly Tool[]>(() => {
    const task = this.task();
    const { work } = this.step();
    if ((task.kind === 'lay' || task.kind === 'fence') && !work.asking) return [];
    const signs: Record<string, string> = { left: '←', same: '=', right: '→' };
    return answersOf(task).map((answer) => ({
      text: signs[answer] ?? `${answer}`,
      icon: typeof answer === 'number',
    }));
  });
  /** The big button, where the level has one. */
  protected readonly goText = computed(() => {
    const task = this.task();
    return task.kind === 'lay' && !task.ask ? pastureText(this.i.locale(), 'ready') : '';
  });

  protected readonly finger = computed(() => {
    const { finger } = this.step();
    const y = STAGE.height + 24;
    if (finger === 'rest') return `366px ${y + 2}px`;
    if (finger === 'go') return `${STAGE.width / 2 + 30}px ${y}px`;
    if ('tool' in finger) {
      // The row is centred: an answer is 62 wide with a gap of 6.
      const left = STAGE.width / 2 - (this.tools().length * 68 - 6) / 2;
      return `${left + finger.tool * 68 + 26}px ${y}px`;
    }
    const { grid } = this.task();
    const at = layoutFor(STAGE.width, STAGE.height, grid);
    if ('edge' in finger) {
      const spot = edgeSpot(at, finger.edge);
      return `${spot.x - 12}px ${spot.y - 4}px`;
    }
    const { x, z } = cellMiddle(grid, finger.cell);
    const spot = project(at, x, 0, z);
    return `${spot.x - 12}px ${spot.y - 4}px`;
  });

  constructor() {
    const destroyRef = inject(DestroyRef);
    // Another kind of level: its film starts from the first picture.
    let seen: DemoKind | null = null;
    effect(() => {
      const kind = this.kind();
      if (seen !== null && seen !== kind) {
        this.still.set(0);
        untracked(() => {
          if (!this.calm()) this.player.replayFrom(0);
        });
      }
      seen = kind;
    });
    // Calm motion switched on while the film runs: it stops where it is, as a still.
    effect(() => {
      if (!this.calm()) return;
      untracked(() => {
        this.still.set(this.player.step());
        if (this.player.playing()) this.player.toggle();
      });
    });
    afterNextRender(() => {
      const element = this.film().nativeElement;
      const view = element.ownerDocument.defaultView;
      const query = view?.matchMedia?.('(prefers-reduced-motion: reduce)');
      this.reduced.set(!!query?.matches);
      const onMotion = () => this.reduced.set(!!query?.matches);
      query?.addEventListener?.('change', onMotion);

      const measure = (width: number) => {
        if (width > 0) this.scale.set(width / STAGE.width);
      };
      measure(element.getBoundingClientRect().width);
      const sizes =
        typeof ResizeObserver === 'undefined'
          ? undefined
          : new ResizeObserver(([entry]) => measure(entry?.contentRect.width ?? 0));
      sizes?.observe(element);

      // Scrolled out of view the film holds, and plays on when it is back.
      let held = false;
      const views =
        typeof IntersectionObserver === 'undefined'
          ? undefined
          : new IntersectionObserver(([entry]) => {
              const visible = entry?.isIntersecting ?? true;
              if (!visible && this.player.playing()) {
                held = true;
                this.player.toggle();
              } else if (visible && held) {
                held = false;
                if (!this.calm()) this.player.play();
              }
            });
      views?.observe(this.host.nativeElement);

      if (!this.calm()) this.player.play();
      destroyRef.onDestroy(() => {
        query?.removeEventListener?.('change', onMotion);
        sizes?.disconnect();
        views?.disconnect();
      });
    });
  }

  protected t(key: PastureDemoKey) {
    return pastureDemoText(this.i.locale(), key);
  }
  protected pressed(index: number) {
    const { finger } = this.step();
    return typeof finger === 'object' && 'tool' in finger && finger.tool === index;
  }

  /** Pauses or plays the film; under calm motion, shows the next still (and starts over). */
  protected toggle() {
    if (this.calm()) this.still.update((step) => (step + 1) % this.steps().length);
    else this.player.toggle();
  }
}
