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
import { make, type Owner, type Side } from './lake-board';
import { LakeDesk, signText } from './lake-desk';
import type { LakeFrame } from './lake-frame';
import { layoutFor, padBox } from './lake-layout';
import type { LakeSign } from './lake-levels';
import { lakeText, type LakeMessageKey } from './lake-messages';
import { LakeScene } from './lake-scene';
import type { LakeBoard, LakeShape } from './lake-stages';

/** The film's small lake: made-up numbers, the same moves for every sign. */
export interface DemoLake {
  readonly stones: readonly number[];
  readonly pads: readonly number[];
  /** Where the fireflies fly, one turn after the other: sun, moon, sun. */
  readonly flights: readonly [number, number, number];
  /** Where the moon firefly sits at first. */
  readonly start: number;
}
export const DEMO_LAKES: Readonly<Record<LakeSign, DemoLake>> = {
  '+': {
    stones: [1, 2, 3, 4, 5, 6],
    pads: [8, 6, 4, 9, 3, 6, 7, 5, 10, 4, 8, 9],
    flights: [4, 2, 3],
    start: 3,
  },
  '−': {
    stones: [2, 3, 4, 7, 8, 9],
    pads: [1, 6, 2, 4, 3, 1, 5, 7, 2, 4, 6, 3],
    flights: [8, 2, 9],
    start: 3,
  },
  '×': {
    stones: [2, 3, 4, 5, 6, 7],
    pads: [18, 8, 15, 6, 21, 14, 12, 10, 20, 9, 16, 25],
    flights: [4, 2, 5],
    start: 3,
  },
  '÷': {
    stones: [2, 3, 4, 6, 12, 24],
    pads: [3, 6, 8, 2, 4, 3, 4, 12, 6, 2, 8, 3],
    flights: [12, 2, 24],
    start: 3,
  },
};
/** What wins on a lake: its shape, and how many lanterns it takes. */
export type DemoGoal = Pick<LakeBoard, 'shape' | 'need'>;
/** The pads the first two lanterns go on, the sun's and the moon's. */
const FIRST = [6, 1] as const;
/** The suns there from the start, and the pad where the last one makes the shape whole. */
function demoShape({ shape = 'row', need }: DemoGoal) {
  if (shape === 'corner') return { there: [5], last: 10 } as const;
  if (shape === 'square') return { there: [5, 9], last: 10 } as const;
  return { there: need === 4 ? [4, 5] : [5], last: 7 } as const;
}
/** The pads the three lanterns go on, one after the other. */
export const demoPads = (goal: DemoGoal) => [...FIRST, demoShape(goal).last] as const;
/** The numbers on the film's lake: the last lantern's is where this shape needs it. */
export function demoNumbers(sign: LakeSign, goal: DemoGoal): readonly number[] {
  const { pads } = DEMO_LAKES[sign];
  const { last } = demoShape(goal);
  return pads.map((value, pad) => (pad === last ? pads[7]! : pad === 7 ? pads[last]! : value));
}
const GRID = { cols: 4, rows: 3 } as const;

/** One picture of the film. */
export interface DemoStep {
  readonly caption: LakeMessageKey;
  readonly ms: number;
  readonly side: Side;
  readonly picked: number | null;
  /** Where this side's firefly sat, and where the other one sits. */
  readonly from: number | null;
  readonly waiting: number;
  readonly value: number | null;
  readonly owners: readonly Owner[];
  readonly won: boolean;
  readonly finger: 'rest' | { readonly stone: number } | { readonly pad: number };
}

/** The film's pictures. The last one is where it rests. */
export function demoSteps(sign: LakeSign, goal: DemoGoal): readonly DemoStep[] {
  const { stones, flights, start } = DEMO_LAKES[sign];
  const [a, b, c] = flights;
  const { there } = demoShape(goal);
  const flown = demoPads(goal);
  const lanterns = (done: number): readonly Owner[] =>
    Array.from({ length: 12 }, (_, pad) => {
      if (there.some((one) => one === pad)) return 0;
      if (pad === 2) return 1;
      const at = flown.findIndex((one) => one === pad);
      return at >= 0 && at < done ? ((at % 2) as Side) : null;
    });
  const tap = (stone: number) => ({ stone: stones.indexOf(stone) });
  const base = {
    side: 0,
    picked: null,
    from: null,
    waiting: start,
    value: null,
    won: false,
  } as const;
  const first = { ...base, owners: lanterns(0) };
  const moon = { ...base, side: 1, from: start, waiting: a } as const;
  const last = { ...base, from: a, waiting: b, owners: lanterns(2) };
  return [
    { ...first, caption: 'capFly', ms: 1700, finger: 'rest' },
    { ...first, caption: 'capFly', ms: 1500, picked: a, finger: tap(a) },
    { ...first, caption: 'capSum', ms: 2100, picked: a, finger: { pad: flown[0] } },
    {
      ...first,
      caption: 'capLight',
      ms: 1900,
      picked: a,
      value: make(sign, a, start),
      owners: lanterns(1),
      finger: { pad: flown[0] },
    },
    { ...moon, caption: 'capThem', ms: 1300, picked: b, owners: lanterns(1), finger: 'rest' },
    {
      ...moon,
      caption: 'capThem',
      ms: 1500,
      picked: b,
      value: make(sign, a, b),
      owners: lanterns(2),
      finger: 'rest',
    },
    { ...last, caption: 'capAhead', ms: 2300, finger: { pad: flown[2] } },
    { ...last, caption: 'capAhead', ms: 1500, picked: c, finger: tap(c) },
    {
      ...last,
      caption: capOf(goal),
      ms: 3000,
      picked: c,
      value: make(sign, b, c),
      owners: lanterns(3),
      won: true,
      finger: 'rest',
    },
  ];
}

function capOf({ shape = 'row', need }: DemoGoal): LakeMessageKey {
  if (shape === 'row') return need === 4 ? 'capRow4' : 'capRow';
  return shape === 'corner' ? 'capCorner' : 'capSquare';
}

/** The film's own units: laid out for this size and scaled to the box it gets. */
export const STAGE = { width: 420, height: 200, lake: 244 } as const;

export function demoFrame(step: DemoStep, goal: DemoGoal): LakeFrame {
  const { there, last } = demoShape(goal);
  return {
    lake: 0,
    ...GRID,
    rocks: [],
    owners: step.owners,
    turn: step.side,
    perch: [null, null],
    flying: false,
    last: null,
    placed: 0,
    slips: 0,
    slipPad: null,
    line: step.won ? [...there, FIRST[0], last] : null,
    winner: step.won ? 0 : null,
    guest: 'frog',
    mood: 'wait',
    timed: false,
    candle: null,
  };
}

/**
 * A tiny "how to play" film on the game's own flat lake, so a child sees the move instead of
 * reading about it. It plays once by itself and waits on the last picture; the round button
 * pauses it or plays it again. Under calm motion the button shows the next still picture.
 */
@Component({
  selector: 'app-lake-demo',
  imports: [FilmControls, LakeDesk, LakeScene],
  template: `
    <div #film class="film" aria-hidden="true" [attr.data-step]="shown()">
      <div class="stage" [style.--k]="scale()">
        <div class="lake">
          <app-lake-scene [frame]="frame()" [width]="stage.lake" [height]="stage.height" />
          @for (pad of pads(); track $index) {
            <span
              class="number"
              [class.is-gone]="frame().line?.includes($index)"
              [style.left.px]="pad.x"
              [style.top.px]="pad.y"
              >{{ pad.value }}</span
            >
          }
        </div>
        <app-lake-desk
          [sign]="sign()"
          [signText]="signText()"
          [side]="step().side"
          [stones]="lake().stones"
          [picked]="step().picked"
          [from]="step().from"
          [waiting]="step().waiting"
          [value]="step().value"
          [locked]="true"
          [still]="true"
        />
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
    <p class="sr-only">{{ t('story') }}</p>
  `,
  styleUrl: './lake-demo.css',
})
export class LakeDemo {
  protected readonly i = inject(LocaleService);
  private readonly motion = inject(MotionPreference);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly sign = input.required<LakeSign>();
  readonly shape = input<LakeShape>('row');
  readonly need = input(3);
  private readonly goal = computed<DemoGoal>(() => ({ shape: this.shape(), need: this.need() }));

  protected readonly stage = STAGE;
  protected readonly lake = computed(() => DEMO_LAKES[this.sign()]);
  protected readonly steps = computed(() => demoSteps(this.sign(), this.goal()));
  protected readonly signText = computed(() => signText(this.i, this.sign()));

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
  protected readonly frame = computed(() => demoFrame(this.step(), this.goal()));

  private readonly at = layoutFor(STAGE.lake, STAGE.height, GRID);
  protected readonly pads = computed(() =>
    demoNumbers(this.sign(), this.goal()).map((value, pad) => ({
      value,
      ...padBox(this.at, pad, this.step().owners[pad] !== null).label,
    })),
  );
  protected readonly finger = computed(() => {
    const { finger } = this.step();
    if (finger === 'rest') return `${STAGE.lake - 16}px ${STAGE.height - 40}px`;
    if ('pad' in finger) {
      const { x, y } = padBox(this.at, finger.pad).label;
      return `${x - 4}px ${y + 4}px`;
    }
    // Three numbers in a row on the desk beside the lake: see the film's own style sheet.
    const left = STAGE.lake + 16 + (finger.stone % 3) * 50;
    return `${left + 14}px ${112 + Math.floor(finger.stone / 3) * 48}px`;
  });

  protected readonly scale = signal(1);
  private readonly film = viewChild.required<ElementRef<HTMLElement>>('film');

  constructor() {
    const destroyRef = inject(DestroyRef);
    // Another kind of sum: its film starts from the first picture.
    let seen: LakeSign | null = null;
    effect(() => {
      const sign = this.sign();
      if (seen !== null && seen !== sign) {
        this.still.set(0);
        untracked(() => {
          if (!this.calm()) this.player.replayFrom(0);
        });
      }
      seen = sign;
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

  protected t(key: LakeMessageKey) {
    return lakeText(this.i.locale(), key);
  }

  /** Pauses or plays the film; under calm motion, shows the next still (and starts over). */
  protected toggle() {
    if (this.calm()) this.still.update((step) => (step + 1) % this.steps().length);
    else this.player.toggle();
  }
}
