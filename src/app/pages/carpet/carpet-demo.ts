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
import type { CarpetFrame } from './carpet-frame';
import type { DesignId } from './carpet-designs';
import { loomView, NO_WORK, sumLine, type Work } from './carpet-frames';
import { CarpetLabels } from './carpet-labels';
import { foldX, layoutFor } from './carpet-layout';
import type { DemoKind } from './carpet-levels';
import { carpetText, type CarpetMessageKey } from './carpet-messages';
import { CarpetScene } from './carpet-scene';
import { allKnots, answerTo, askOf, bigStrips, chunksFor, type Task } from './carpet-tasks';
import { CarpetWords } from './carpet-words';

/** One picture of a film: how far the turn is, and which button the finger is on. */
export interface DemoStep {
  readonly caption: CarpetMessageKey;
  readonly ms: number;
  readonly work: Work;
  /** The place of a button in the row, the clip on the carpet, or nowhere while it waits. */
  readonly finger: number | 'clip' | null;
  /** The number on the pad. */
  readonly typed?: number;
}

const patch = (strips: number, knots: number) => ({ strips, knots });
/** The film's carpets: fixed, and never the numbers of the level they stand on. */
export const DEMO_TASKS: Readonly<Record<DemoKind, Task>> = {
  small: { kind: 'fold', strips: 9, knots: 3 },
  fold: { kind: 'fold', strips: 16, knots: 6 },
  long: { kind: 'fold', strips: 41, knots: 6 },
  pair: {
    kind: 'pair',
    strips: 14,
    knots: 3,
    pairs: [
      [patch(10, 3), patch(4, 1)],
      [patch(10, 3), patch(4, 3)],
      [patch(10, 3), patch(5, 3)],
    ],
  },
  nearly: { kind: 'nearly', strips: 19, knots: 2 },
  tens: { kind: 'tens', strips: 30, knots: 2 },
  share: { kind: 'share', strips: 17, knots: 3 },
  chunk: { kind: 'share', strips: 22, knots: 2 },
  quarters: { kind: 'quarters', strips: 15, knots: 12 },
  join: { kind: 'join', strips: 20, knots: 2, first: 16 },
  round: { kind: 'round', strips: 18, knots: 3, gap: -2 },
  swap: { kind: 'swap', strips: 12, knots: 5 },
  hole: { kind: 'hole', strips: 20, knots: 4, holes: [{ c: 6, r: 1, strips: 3, knots: 2 }] },
  loose: { kind: 'share', strips: 12, knots: 4, loose: 2 },
  blocks: { kind: 'blocks', strips: 20, knots: 20 },
};
const SUMMARY: Readonly<Record<DemoKind, CarpetMessageKey>> = {
  small: 'summaryFold',
  fold: 'summaryFold',
  long: 'summaryFold',
  pair: 'summaryPair',
  nearly: 'summaryNearly',
  tens: 'summaryTens',
  share: 'summaryShare',
  chunk: 'summaryShare',
  quarters: 'summaryQuarters',
  join: 'summaryJoin',
  round: 'summaryRound',
  swap: 'summarySwap',
  hole: 'summaryHole',
  loose: 'summaryLoose',
  blocks: 'summaryBlocks',
};
/** The button that sends a number: after the sum and the number itself. */
const OK = 2;

/** The film's pictures for each kind of level. The last one is where the film rests. */
export function demoSteps(kind: DemoKind): readonly DemoStep[] {
  const step = (
    caption: CarpetMessageKey,
    ms: number,
    finger: DemoStep['finger'] = null,
    work: Partial<Work> = {},
    typed?: number,
  ): DemoStep => ({ caption, ms, finger, typed, work: { ...NO_WORK, ...work } });
  const solved = true;
  const task = DEMO_TASKS[kind];
  const { strips, knots } = task;
  const n = strips * knots;
  switch (kind) {
    case 'small':
    case 'fold':
    case 'long': {
      const fold = kind === 'small' ? 5 : kind === 'fold' ? 10 : 40;
      const [left, right] = [fold * knots, (strips - fold) * knots];
      const caption = kind === 'small' ? 'capFold' : 'capFoldTen';
      const near = kind === 'long' ? 20 : fold - 2;
      return [
        step('capBig', 1800),
        step(caption, 700, 'clip'),
        step(caption, 700, 'clip', { hold: near }),
        step(caption, 1100, 'clip', { hold: fold }),
        step(caption, 1300, 0, { hold: fold }),
        step('capPiece', 1700, OK, { answered: { fold } }, left),
        step('capPiece', 1700, OK, { answered: { fold, left } }, right),
        step('capSum', 1900, OK, { answered: { fold, left, right } }, n),
        step('capFly', 2600, null, { answered: { fold, left, right, sum: n }, solved }),
      ];
    }
    case 'pair':
      return [
        step('capPair', 2200),
        step('capPairRight', 2200, 1),
        step('capSum', 2000, OK, { answered: { pair: 1 } }, n),
        step('capFly', 2600, null, { answered: { pair: 1, sum: n }, solved }),
      ];
    case 'nearly':
      return [
        step('capNearly', 2200),
        step('capPretend', 2200, OK, {}, n + knots),
        step('capAway', 2300, OK, { answered: { big: n + knots } }, n),
        step('capFly', 2600, null, { answered: { big: n + knots, sum: n }, solved }),
      ];
    case 'tens':
      return [
        step('capBundles', 2200),
        step('capNoZero', 2200, OK, {}, n / 10),
        step('capZero', 2200, OK, { answered: { small: n / 10 } }, n),
        step('capFly', 2600, null, { answered: { small: n / 10, sum: n }, solved }),
      ];
    case 'join':
      return [
        step('capJoin', 2300),
        step('capSew', 2100, OK, {}, strips),
        step('capEasy', 2100, OK, { answered: { together: strips } }, n),
        step('capFly', 2600, null, { answered: { together: strips, sum: n }, solved }),
      ];
    case 'swap': {
      const half = strips / 2;
      return [
        step('capHalf', 2000),
        step('capHalf', 1700, OK, {}, half),
        step('capUnder', 2300, null, { answered: { half } }),
        step('capEasy', 2100, OK, { answered: { half } }, n),
        step('capFly', 2600, null, { answered: { half, sum: n }, solved }),
      ];
    }
    case 'round':
    case 'hole': {
      const [big, off] = [bigStrips(task) * knots, answerTo(task, 'off', {})!];
      const holes = kind === 'hole';
      const sum = holes ? big - off : n;
      return [
        step(holes ? 'capHole' : 'capNear', 2200),
        step(holes ? 'capMended' : 'capTens', 2100, OK, {}, big),
        step(holes ? 'capGone' : 'capOff', 2100, OK, { answered: { big } }, off),
        step('capTakeOff', 2100, OK, { answered: { big, off } }, sum),
        step('capFly', 2600, null, { answered: { big, off, sum }, solved }),
      ];
    }
    case 'blocks': {
      const small = n / 100;
      return [
        step('capBlocks', 2300),
        step('capBlocks', 1900, OK, {}, small),
        step('capHundreds', 2300, OK, { answered: { small } }, n),
        step('capFly', 2600, null, { answered: { small, sum: n }, solved }),
      ];
    }
    case 'loose': {
      const loose = task.loose!;
      const rest = allKnots(task) - 10 * knots;
      const more = strips - 10;
      return [
        step('capShare', 1800),
        step('capChunk', 1500),
        step('capRest', 1900, OK, {}, rest),
        step('capMore', 1900, OK, { answered: { rest } }, more),
        step('capLoose', 2300, OK, { answered: { rest, more } }, loose),
        step('capSum', 1800, OK, { answered: { rest, more, loose } }, strips),
        step('capFly', 2600, null, { answered: { rest, more, loose, sum: strips }, solved }),
      ];
    }
    case 'share':
    case 'chunk': {
      const first = kind === 'chunk' ? 20 : 10;
      const chunk = kind === 'chunk' ? { chunk: first } : {};
      const rest = n - first * knots;
      const more = strips - first;
      return [
        step('capShare', 1900),
        step('capChunk', 1900, kind === 'chunk' ? 1 : null),
        step('capRest', 2100, OK, { answered: chunk }, rest),
        step('capMore', 2100, OK, { answered: { ...chunk, rest } }, more),
        step('capSum', 2000, OK, { answered: { ...chunk, rest, more } }, strips),
        step('capFly', 2600, null, { answered: { ...chunk, rest, more, sum: strips }, solved }),
      ];
    }
    case 'quarters': {
      const answered = {
        left: 100,
        right: (strips - 10) * 10,
        left2: 10 * (knots - 10),
        right2: (strips - 10) * (knots - 10),
      };
      return [
        step('capTwice', 2100),
        step('capPiece', 1500, OK, {}, answered.left),
        step('capPiece', 1400, OK, { answered: { left: 100 } }, answered.right),
        step('capPiece', 1200, null, { answered: { left: 100, right: answered.right } }),
        step('capSum', 2200, OK, { answered }, n),
        step('capFly', 2600, null, { answered: { ...answered, sum: n }, solved }),
      ];
    }
  }
}

/** The film's own units: everything is laid out for this size and scaled to the box it gets. */
export const STAGE = { width: 400, height: 190 } as const;

export function demoFrame(kind: DemoKind, { work }: DemoStep, times: string): CarpetFrame {
  return {
    ...loomView(DEMO_TASKS[kind], work, times),
    turn: 0,
    design: DEMO_DESIGN[kind],
    mood: work.solved ? 'happy' : 'wait',
    misses: 0,
    towers: 5,
    lit: work.solved ? 4 : 3,
    special: false,
    candle: null,
  };
}
const DEMO_DESIGN: Readonly<Record<DemoKind, DesignId>> = {
  small: 'candy',
  fold: 'sea',
  long: 'meadow',
  pair: 'honey',
  nearly: 'berry',
  tens: 'peacock',
  share: 'fire',
  chunk: 'sunrise',
  quarters: 'night',
  join: 'lemon',
  round: 'coral',
  swap: 'zebra',
  hole: 'lavender',
  loose: 'autumn',
  blocks: 'thunder',
};
interface Tool {
  readonly width: number;
  readonly text: string;
  /** A number that was typed, or the words of a sum: not a button. */
  readonly look?: 'typed' | 'line' | 'fold';
}
const GAP = 5;

/**
 * A tiny "how to play" film on the game's own flat scene, so a child sees the move instead of
 * reading about it. It plays once by itself and waits on the last picture; the round button pauses
 * it or plays it again, and it holds while it is scrolled out of view. Under calm motion it does
 * not play: the button shows the next still picture.
 */
@Component({
  selector: 'app-carpet-demo',
  imports: [CarpetLabels, CarpetScene, FilmCaption, FilmControls],
  template: `
    <div #film class="film" aria-hidden="true" [attr.data-kind]="kind()" [attr.data-step]="shown()">
      <div class="stage" [style.--k]="scale()">
        <app-carpet-scene [frame]="frame()" [width]="stage.width" [height]="stage.height" />
        <app-carpet-labels
          [frame]="frame()"
          [sign]="sign()"
          [width]="stage.width"
          [height]="stage.height"
        />
        <div class="tools">
          @for (tool of tools(); track $index) {
            <span
              class="tool"
              [style.width.px]="tool.width"
              [class.pressed]="step().finger === $index"
              [attr.data-look]="tool.look"
            >
              {{ tool.text }}
            </span>
          }
        </div>
        @if (clip(); as x) {
          <svg class="clip" viewBox="0 0 44 44" [style.left.px]="x">
            <rect x="3" y="7" width="38" height="30" rx="15" />
            <path d="M17 15l-7 7 7 7M27 15l7 7-7 7" />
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
  styleUrl: './carpet-demo.css',
})
export class CarpetDemo {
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
  protected readonly words = computed(() => new CarpetWords(this.i.locale(), this.i.t('divide')));
  private readonly task = computed(() => DEMO_TASKS[this.kind()]);
  protected readonly frame = computed(() =>
    demoFrame(this.kind(), this.step(), this.words().times),
  );
  protected readonly sign = computed(() => this.words().sign(this.task()));
  /** The clip on the crease, while the child looks for the place. */
  protected readonly clip = computed(() => {
    const frame = this.frame();
    if (frame.fold === null) return null;
    return foldX(layoutFor(STAGE.width, STAGE.height, frame.loom), frame.fold, frame);
  });

  /** The film's box in the page, as a share of the size it is drawn for. */
  protected readonly scale = signal(1);
  private readonly film = viewChild.required<ElementRef<HTMLElement>>('film');

  /** The row under the frame: the same buttons as the game's own. */
  protected readonly tools = computed<readonly Tool[]>(() => {
    const task = this.task();
    const { work, typed } = this.step();
    if (work.solved)
      return [{ width: 330, text: this.words().equation(task, work.answered), look: 'line' }];
    const ask = askOf(task, work.answered);
    const { times, divide } = this.words();
    switch (ask) {
      case 'fold':
        return [{ width: 200, text: this.t('foldHere'), look: 'fold' }];
      case 'pair':
        return task.pairs!.map(([a, b]) => ({
          width: 124,
          text: `${a.strips} ${times} ${a.knots} + ${b.strips} ${times} ${b.knots}`,
        }));
      case 'chunk':
        return chunksFor(task).map((chunk) => ({ width: 84, text: `${chunk}` }));
      default:
        return [
          {
            width: 158,
            text: `${sumLine(task, work.answered, { times, divide })} =`,
            look: 'line',
          },
          { width: 74, text: typed === undefined ? '?' : `${typed}`, look: 'typed' },
          { width: 62, text: this.t('ok') },
        ];
    }
  });

  protected readonly finger = computed(() => {
    const { finger } = this.step();
    const y = STAGE.height + 26;
    if (finger === null) return `366px ${y + 14}px`;
    if (finger === 'clip') return `${(this.clip() ?? 0) - 8}px ${STAGE.height - 14}px`;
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

  protected t(key: CarpetMessageKey) {
    return carpetText(this.i.locale(), key);
  }

  /** Pauses or plays the film; under calm motion, shows the next still (and starts over). */
  protected toggle() {
    if (this.calm()) this.still.update((step) => (step + 1) % this.steps().length);
    else this.player.toggle();
  }
}
