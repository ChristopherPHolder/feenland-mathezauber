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
import { FilmCaption, FilmControls } from '@feenland/ui';
import { LocaleService } from '../../core/locale';
import { MotionPreference } from '../../core/motion';
import { demoFilm } from '../../shared/demo-film';
import { CREATURE_IDS } from './dive-creatures';
import type { DiveFrame } from './dive-frame';
import { diveView } from './dive-frames';
import { DiveLabels } from './dive-labels';
import { boatPlace, depthY, layoutFor } from './dive-layout';
import type { DiveStage, TaskKind, Unit } from './dive-levels';
import { diveText, type DiveMessageKey } from './dive-messages';
import { DiveScene } from './dive-scene';
import { splitParts, startWork, type Task, type Work } from './dive-tasks';
import { DiveWords } from './dive-words';

/**
 * The films: one for each kind of dive, one for going too far and back again, one for a rope with
 * only a few steps and one for more than nine of a kind.
 */
export type DemoKind = TaskKind | 'clever' | 'steps' | 'many';
export function demoOf({ turns: [first] }: Pick<DiveStage, 'turns'>): DemoKind {
  const recipe = first!;
  if (recipe.kind === 'pumps' && recipe.tight) return 'clever';
  if (recipe.kind === 'read' && recipe.span / recipe.tick < 10) return 'steps';
  if (recipe.kind === 'map' && recipe.many) return 'many';
  return recipe.kind;
}

/** One picture of a film: how far the dive is, and what the finger is on. */
export interface DemoStep {
  readonly caption: DiveMessageKey;
  readonly ms: number;
  readonly work: Work;
  /** The place of a button in the row, the boat, a depth on the rope, or nowhere while it waits. */
  readonly finger: number | 'boat' | { readonly mark: number } | null;
  /** What stands on the pad. */
  readonly typed?: string;
}

const hundred = { from: 300, to: 400, tick: 10, named: 50 };
/** The film's dives: always the same, and hardly ever the ones of the level they stand on. */
export const DEMO_TASKS: Readonly<Record<DemoKind, Task>> = {
  read: { kind: 'read', at: 340, sea: 1000, rope: hundred },
  steer: { kind: 'steer', at: 370, sea: 1000, rope: hundred },
  map: {
    kind: 'map',
    at: 3045,
    sea: 10000,
    rope: { from: 0, to: 10000, tick: 1000, named: 5000 },
    parts: [
      { unit: 1, n: 5 },
      { unit: 1000, n: 3 },
      { unit: 10, n: 4 },
    ],
  },
  pumps: {
    kind: 'pumps',
    at: 120,
    start: 0,
    units: [100, 10],
    air: 5,
    sea: 1000,
    rope: { from: 0, to: 200, tick: 20, named: 100 },
  },
  steps: {
    kind: 'read',
    at: 375,
    sea: 1000,
    rope: { from: 300, to: 400, tick: 25, named: 100 },
  },
  many: {
    kind: 'map',
    at: 440,
    sea: 1000,
    rope: { from: 0, to: 1000, tick: 100, named: 500 },
    parts: [
      { unit: 10, n: 14 },
      { unit: 100, n: 3 },
    ],
  },
  way: {
    kind: 'way',
    at: 3400,
    start: 2700,
    sea: 10000,
    rope: { from: 2500, to: 3500, tick: 100, named: 500 },
  },
  visit: {
    kind: 'visit',
    at: 3000,
    unit: 1000,
    sea: 10000,
    depths: [3800, 3300, 2600],
    rope: { from: 2000, to: 4000, tick: 1000, named: 1000 },
  },
  clever: {
    kind: 'pumps',
    at: 90,
    start: 0,
    units: [100, 10],
    air: 4,
    sea: 1000,
    rope: { from: 0, to: 100, tick: 10, named: 50 },
  },
  near: {
    kind: 'near',
    at: 3700,
    unit: 1000,
    sea: 10000,
    stations: [3000, 4000],
    rope: { from: 3000, to: 4000, tick: 100, named: 1000 },
  },
  order: {
    kind: 'order',
    at: 7200,
    sea: 10000,
    depths: [7200, 980, 4100],
    rope: { from: 0, to: 10000, tick: 1000, named: 5000 },
  },
  guess: {
    kind: 'guess',
    at: 700,
    sea: 1000,
    rope: { from: 0, to: 1000, tick: 0, named: 1000 },
  },
};
const SUMMARY: Readonly<Record<DemoKind, DiveMessageKey>> = {
  read: 'summaryRead',
  steer: 'summarySteer',
  steps: 'summarySteps',
  map: 'summaryMap',
  many: 'summaryMany',
  way: 'summaryWay',
  visit: 'summaryVisit',
  pumps: 'summaryPumps',
  clever: 'summaryPumps',
  near: 'summaryNear',
  order: 'summaryOrder',
  guess: 'summaryGuess',
};

/** The film's pictures for each kind of level. The last one is where the film rests. */
export function demoSteps(kind: DemoKind): readonly DemoStep[] {
  const task = DEMO_TASKS[kind];
  const step = (
    caption: DiveMessageKey,
    ms: number,
    finger: DemoStep['finger'] = null,
    work: Partial<Work> = {},
    typed?: string,
  ): DemoStep => ({ caption, ms, finger, typed, work: { ...startWork(task), ...work } });
  const { at } = task;
  const found = (work: Partial<Work> = {}) =>
    step('capHere', 2600, null, { hold: at, ...work, solved: true });
  switch (kind) {
    case 'read':
      return [
        step('capRead', 1900),
        ...[310, 320, 330, 340].map((mark) => step('capCount', 650, { mark })),
        step('capCount', 1300, 1, {}, '340'),
        found(),
      ];
    case 'steps':
      return [
        step('capSteps', 1500),
        ...[325, 350, 375, 400].map((mark) => step('capSteps', 650, { mark })),
        step('capShare', 2000, null, {}, '25 + 25 + 25 + 25'),
        step('capCount', 1300, { mark: 375 }),
        step('capCount', 1300, 1, {}, '375'),
        found(),
      ];
    case 'many':
      return [
        step('capMany', 2000, 0, {}, ''),
        step('capTen', 2400, null, { middle: true }, ''),
        step('capTen', 1500, 2, { middle: true }, '4'),
        step('capMap', 1500, 1, { middle: true }, '440'),
        found(),
      ];
    case 'way':
      return [
        step('capWay', 2000),
        step('capThousand', 1800, { mark: 3000 }, {}, '300'),
        step('capOnward', 1800, { mark: 3400 }, {}, '300 + 400'),
        step('capOnward', 1400, 1, {}, '700'),
        found(),
      ];
    case 'visit':
      return [
        step('capVisit', 2000, { mark: 3000 }),
        step('capBetween', 2200, { mark: 2500 }, { middle: true }),
        step('capGuest', 1500, 1, { middle: true }),
        step('capGuest', 1500, 2, { middle: true, placed: [1] }),
        found({ middle: true, placed: [0, 1, 2] }),
      ];
    case 'steer':
      return [
        step('capSteer', 1500),
        ...[300, 320, 350, 370].map((hold) => step('capSteer', 700, 'boat', { hold })),
        step('capStop', 1400, 0, { hold: at }),
        found(),
      ];
    case 'map':
      return [
        step('capMap', 2000, null, {}, ''),
        step('capMap', 1000, 1, {}, '3'),
        step('capZero', 1900, null, {}, '30'),
        step('capMap', 1000, 2, {}, '304'),
        step('capMap', 1300, 0, {}, '3045'),
        found(),
      ];
    case 'pumps':
      return [
        step('capPumps', 1500),
        step('capPumps', 1300, 0, { hold: 100, strokes: 1 }),
        step('capThen', 1000, 1, { hold: 110, strokes: 2 }),
        step('capThen', 1000, 1, { hold: 120, strokes: 3 }),
        found({ strokes: 3 }),
      ];
    case 'clever':
      return [
        step('capFar', 1500),
        step('capFar', 1600, 0, { hold: 100, strokes: 1 }),
        step('capBack', 1500, 1, { hold: 90, strokes: 2 }),
        found({ strokes: 2 }),
      ];
    case 'near':
      return [
        step('capNear', 1900),
        step('capMiddle', 1900, { mark: 3500 }),
        step('capNearest', 1700, 1),
        found(),
      ];
    case 'order':
      return [
        step('capOrder', 1900),
        step('capOrder', 1300, 1),
        step('capNext', 1500, 2, { placed: [1] }),
        found({ placed: [0, 1, 2] }),
      ];
    case 'guess':
      return [
        step('capGuess', 1700),
        step('capHalf', 1000, 'boat', { hold: 260 }),
        step('capHalf', 1500, 'boat', { hold: 500, middle: true }),
        step('capAbout', 1300, 'boat', { hold: 720, middle: true }),
        step('capAbout', 1300, 0, { hold: 720, middle: true }),
        found({ hold: 720 }),
      ];
  }
}

/** The film's own units: everything is laid out for this size and scaled to the box it gets. */
export const STAGE = { width: 400, height: 190 } as const;

export function demoFrame(
  kind: DemoKind,
  { work }: DemoStep,
  write: (n: number) => string,
): DiveFrame {
  return {
    ...diveView(DEMO_TASKS[kind], work, {
      write,
      metres: (n) => `${write(n)}\u00a0m`,
      creature: 'turtle',
      crew: CREATURE_IDS.slice(5, 9),
    }),
    turn: 0,
    mood: work.solved ? 'happy' : 'wait',
    misses: 0,
    special: false,
  };
}
interface Tool {
  readonly width: number;
  readonly text: string;
  /** What was typed, a line of the sea chart, or the big button. */
  readonly look?: 'typed' | 'line' | 'chip' | 'stop';
  readonly unit?: Unit;
}
const GAP = 5;

/**
 * A tiny "how to play" film on the game's own flat scene, so a child sees the move instead of
 * reading about it. It plays once by itself and waits on the last picture; the round button pauses
 * it or plays it again, and it holds while it is scrolled out of view. Under calm motion it does
 * not play: the button shows the next still picture.
 */
@Component({
  selector: 'app-dive-demo',
  imports: [DiveLabels, DiveScene, FilmCaption, FilmControls],
  template: `
    <div #film class="film" aria-hidden="true" [attr.data-kind]="kind()" [attr.data-step]="shown()">
      <div class="stage" [style.--k]="scale()">
        <app-dive-scene [frame]="frame()" [width]="stage.width" [height]="stage.height" />
        <app-dive-labels [frame]="frame()" [width]="stage.width" [height]="stage.height" />
        <div class="tools">
          @for (tool of tools(); track $index) {
            <span
              class="tool"
              [style.width.px]="tool.width"
              [class.pressed]="step().finger === $index"
              [attr.data-look]="tool.look"
              [attr.data-unit]="tool.unit"
            >
              {{ tool.text }}
            </span>
          }
        </div>
        @if (handle(); as at) {
          <svg class="handle" viewBox="0 0 44 44" [style.left.px]="at.x" [style.top.px]="at.y">
            <rect x="7" y="3" width="30" height="38" rx="15" />
            <path d="M15 17l7-7 7 7M15 27l7 7 7-7" />
          </svg>
        }
        <svg class="finger" viewBox="0 0 28 37" [style.translate]="finger()">
          <path
            d="M10 18V4a3.5 3.5 0 0 1 7 0v10l7 1.6a4 4 0 0 1 2.8 4.5L25.4 30a7 7 0 0 1-7 5.8H12a7 7 0 0 1-5.6-3L1 26a3 3 0 0 1 4.6-3.9L10 26z"
          />
        </svg>
      </div>
    </div>
    <div class="controls">
      <ui-film-caption
        class="caption"
        aria-hidden="true"
        [all]="captions()"
        [text]="t(step().caption)"
      />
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
  styleUrl: './dive-demo.css',
})
export class DiveDemo {
  private readonly i = inject(LocaleService);
  private readonly motion = inject(MotionPreference);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly kind = input.required<DemoKind>();

  protected readonly stage = STAGE;
  protected readonly steps = computed(() => demoSteps(this.kind()));
  protected readonly summary = computed(() => SUMMARY[this.kind()]);
  protected readonly captions = computed(() => [
    ...new Set(this.steps().map(({ caption }) => this.t(caption))),
  ]);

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
  protected readonly step = computed(() => this.steps()[this.shown()]!);
  private readonly words = computed(() => new DiveWords(this.i.locale(), (n) => this.i.format(n)));
  private readonly task = computed(() => DEMO_TASKS[this.kind()]);
  protected readonly frame = computed(() =>
    demoFrame(this.kind(), this.step(), this.words().write),
  );
  private readonly at = layoutFor(STAGE.width, STAGE.height);
  /** Beside the boat, while the child steers it. */
  protected readonly handle = computed(() => {
    const frame = this.frame();
    if ((frame.kind !== 'steer' && frame.kind !== 'guess') || frame.mood === 'happy') return null;
    const { x, y } = boatPlace(this.at, frame);
    return { x: x + this.at.unit * 2.3, y };
  });

  /** The film's box in the page, as a share of the size it is drawn for. */
  protected readonly scale = signal(1);
  private readonly film = viewChild.required<ElementRef<HTMLElement>>('film');

  /** The row under the water: the same buttons as the game's own. */
  protected readonly tools = computed<readonly Tool[]>(() => {
    const task = this.task();
    const words = this.words();
    const { work, typed } = this.step();
    if (work.solved)
      return [{ width: 330, text: words.sum(task) ?? words.metres(task.at), look: 'line' }];
    switch (this.kind()) {
      case 'read':
      case 'steps':
      case 'way':
        return [
          {
            width: { read: 108, way: 136, steps: 196 }[this.kind() as 'read' | 'way' | 'steps'],
            text: `${typed ?? '?'} m`,
            look: 'typed',
          },
          { width: 70, text: this.t('ok') },
        ];
      case 'map':
      case 'many':
        return [
          ...(work.middle ? splitParts(task.parts!) : task.parts!).map((part) => ({
            width: 92,
            text: words.part(part),
            look: 'chip' as const,
            unit: part.unit,
          })),
          { width: 76, text: typed || '?', look: 'typed' },
        ];
      case 'pumps':
        return [
          { width: 100, text: `↓ ${words.write(100)}`, look: 'chip', unit: 100 },
          { width: 100, text: `↓ ${words.write(10)}`, look: 'chip', unit: 10 },
        ];
      case 'clever':
        return [
          { width: 100, text: `↓ ${words.write(100)}`, look: 'chip', unit: 100 },
          { width: 100, text: `↑ ${words.write(10)}`, look: 'chip', unit: 10 },
        ];
      case 'near':
        return task.stations!.map((depth) => ({ width: 116, text: words.metres(depth) }));
      case 'order':
      case 'visit':
        return task.depths!.map((depth) => ({ width: 106, text: words.metres(depth) }));
      default:
        return [{ width: 190, text: this.t('stopHere'), look: 'stop' }];
    }
  });

  protected readonly finger = computed(() => {
    const { finger } = this.step();
    const y = STAGE.height + 26;
    if (finger === null) return `366px ${y + 14}px`;
    if (finger === 'boat') {
      const at = this.handle()!;
      return `${at.x - 6}px ${at.y + 4}px`;
    }
    if (typeof finger === 'object')
      return `${this.at.rope.x + 2}px ${depthY(this.at, this.task().rope, finger.mark) + 1}px`;
    const tools = this.tools();
    const all = tools.reduce((sum, { width }) => sum + width + GAP, -GAP);
    const before = tools.slice(0, finger).reduce((sum, { width }) => sum + width + GAP, 0);
    const tool = tools[finger]!;
    return `${(STAGE.width - all) / 2 + before + tool.width / 2 - 8}px ${y}px`;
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

  protected t(key: DiveMessageKey) {
    return diveText(this.i.locale(), key);
  }

  /** Pauses or plays the film; under calm motion, shows the next still (and starts over). */
  protected toggle() {
    if (this.calm()) this.still.update((step) => (step + 1) % this.steps().length);
    else this.player.toggle();
  }
}
