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
import { frameOf, lightSeconds } from './ray-frame';
import {
  guess,
  lightOf,
  openGate,
  openShutter,
  type RayPlay,
  startPlay,
  tapStand,
  turnMirror,
} from './ray-game';
import { gateCell, rayLayout } from './ray-layout';
import { type RayMessageKey, rayText } from './ray-messages';
import type { Board, Cell, Mirror, Tilt, Tint } from './ray-optics';
import { RayScene } from './ray-scene';
import type { FilmKind } from './ray-stages';

/** One picture of a film. */
export interface DemoStep {
  readonly caption: RayMessageKey;
  readonly ms: number;
  readonly play: RayPlay;
  /** Where the finger is: on something in the hall, or on the button that opens the shutter. */
  readonly finger: Cell | 'open' | null;
}

const at = (x: number, y: number): Cell => ({ x, y });
const mirror = (x: number, y: number, tilt: Tilt, half = false): Mirror => ({ x, y, tilt, half });
const animal = (kind: number, x: number, y: number, tint: Tint | null = null) => ({ x, y, animal: kind, tint }); // prettier-ignore
const hall = (more: Partial<Board>): Board => ({
  kind: 'turn',
  cols: 4,
  rows: 3,
  suns: [{ x: 0, y: 2, way: 0 }],
  mirrors: [],
  pillars: [],
  glasses: [],
  crystals: [],
  statues: [],
  bats: [],
  stands: [],
  hand: 0,
  open: false,
  ...more,
});

/** What is said, and what the finger does: it follows the light, taps a thing or opens the shutter. */
type Shot =
  | { readonly says: RayMessageKey; readonly ms?: number }
  | { readonly says: RayMessageKey; readonly follows: readonly Cell[] }
  | { readonly says: RayMessageKey; readonly taps: 'mirror' | 'stand' | 'statue' | 'gate'; readonly n: number } // prettier-ignore
  | { readonly says: RayMessageKey; readonly opens: true };
interface Film {
  readonly hall: Board;
  readonly shots: readonly Shot[];
}

/** A small hall for every kind of level, always the same one. */
export const FILMS: Readonly<Record<FilmKind, Film>> = {
  // The light is on already, as in the first level.
  live: {
    hall: hall({
      open: true,
      mirrors: [mirror(2, 2, '\\'), mirror(2, 0, '/')],
      statues: [animal(1, 0, 0)],
    }),
    shots: [
      { says: 'capGoal' },
      { says: 'capTurn', taps: 'mirror', n: 0 },
      { says: 'capMiss' },
      { says: 'capFix', taps: 'mirror', n: 1 },
    ],
  },
  turn: {
    hall: hall({ mirrors: [mirror(2, 2, '\\')], statues: [animal(1, 2, 0)] }),
    shots: [
      { says: 'capGoal' },
      { says: 'capOpen', opens: true },
      { says: 'capMiss' },
      { says: 'capTurn', taps: 'mirror', n: 0 },
    ],
  },
  guess: {
    hall: hall({
      kind: 'guess',
      mirrors: [mirror(2, 2, '/')],
      statues: [animal(4, 0, 0), animal(5, 2, 0), animal(3, 3, 1)],
    }),
    shots: [
      { says: 'capThink' },
      { says: 'capThink', follows: [at(0, 2), at(2, 2), at(2, 1)] },
      { says: 'capTap', taps: 'statue', n: 1 },
    ],
  },
  crystal: {
    hall: hall({
      mirrors: [mirror(1, 2, '\\'), mirror(1, 0, '\\')],
      crystals: [at(2, 0)],
      statues: [animal(2, 3, 0)],
    }),
    shots: [
      { says: 'capCrystal' },
      { says: 'capFix', taps: 'mirror', n: 0 },
      { says: 'capOpen', opens: true },
      { says: 'capMiss' },
      { says: 'capFix', taps: 'mirror', n: 1 },
    ],
  },
  bat: {
    hall: hall({
      suns: [{ x: 0, y: 1, way: 0 }],
      mirrors: [mirror(2, 1, '/')],
      statues: [animal(7, 2, 2)],
      bats: [at(2, 0)],
    }),
    shots: [
      { says: 'capGoal' },
      { says: 'capOpen', opens: true },
      { says: 'capBat' },
      { says: 'capFix', taps: 'mirror', n: 0 },
    ],
  },
  set: {
    hall: hall({
      kind: 'set',
      suns: [{ x: 0, y: 0, way: 0 }],
      stands: [at(2, 0), at(1, 2), at(3, 1)],
      hand: 1,
      statues: [animal(9, 2, 2)],
    }),
    shots: [
      { says: 'capThink' },
      { says: 'capSet', taps: 'stand', n: 0 },
      { says: 'capAgain', taps: 'stand', n: 0 },
      { says: 'capOpen', opens: true },
    ],
  },
  half: {
    hall: hall({
      suns: [{ x: 0, y: 1, way: 0 }],
      mirrors: [mirror(2, 1, '\\', true)],
      statues: [animal(12, 3, 1), animal(8, 2, 0)],
    }),
    shots: [
      { says: 'capHalf' },
      { says: 'capOpen', opens: true },
      { says: 'capMiss' },
      { says: 'capFix', taps: 'mirror', n: 0 },
    ],
  },
  glass: {
    hall: hall({
      mirrors: [mirror(2, 2, '\\')],
      glasses: [{ x: 1, y: 2, tint: 'red' }],
      statues: [animal(13, 2, 0, 'red')],
    }),
    shots: [
      { says: 'capTint' },
      { says: 'capGlass', follows: [at(1, 2)] },
      { says: 'capFix', taps: 'mirror', n: 0 },
      { says: 'capOpen', opens: true },
    ],
  },
  suns: {
    hall: hall({
      suns: [
        { x: 0, y: 0, way: 0 },
        { x: 0, y: 1, way: 0 },
      ],
      mirrors: [mirror(2, 0, '/')],
      statues: [animal(6, 2, 2), animal(10, 3, 1)],
    }),
    shots: [
      { says: 'capSuns' },
      { says: 'capOpen', opens: true },
      { says: 'capMiss' },
      { says: 'capFix', taps: 'mirror', n: 0 },
    ],
  },
  // The bat wakes up first, and then a stone stops the light on its way.
  shade: {
    hall: hall({
      kind: 'shade',
      suns: [
        { x: 0, y: 0, way: 0 },
        { x: 0, y: 2, way: 0 },
      ],
      stands: [at(1, 0), at(1, 2)],
      hand: 1,
      statues: [animal(3, 3, 0)],
      bats: [at(3, 2)],
    }),
    shots: [
      { says: 'capShade' },
      { says: 'capOpen', opens: true },
      { says: 'capBat' },
      { says: 'capStone', taps: 'stand', n: 1 },
    ],
  },
  twins: {
    hall: hall({
      mirrors: [{ ...mirror(2, 2, '\\'), twin: 0 }, { ...mirror(2, 0, '\\'), twin: 0 }], // prettier-ignore
      statues: [animal(4, 3, 0)],
    }),
    shots: [
      { says: 'capGoal' },
      { says: 'capTwins', taps: 'mirror', n: 0 },
      { says: 'capOpen', opens: true },
    ],
  },
  rails: {
    hall: hall({
      mirrors: [{ ...mirror(1, 2, '/'), rail: [at(1, 2), at(2, 2), at(3, 2)] }],
      statues: [animal(9, 2, 0)],
    }),
    shots: [
      { says: 'capSlide' },
      { says: 'capOpen', opens: true },
      { says: 'capMiss' },
      { says: 'capSlide', taps: 'mirror', n: 0 },
    ],
  },
  gate: {
    hall: hall({
      kind: 'gate',
      suns: [
        { x: 0, y: 2, way: 0 },
        { x: 3, y: 1, way: 2 },
        { x: 0, y: 0, way: 1 },
      ],
      mirrors: [mirror(2, 2, '/'), mirror(2, 0, '\\')],
      statues: [animal(8, 1, 0)],
    }),
    shots: [
      { says: 'capWindow' },
      { says: 'capBack', follows: [at(1, 0), at(2, 0), at(2, 2), at(0, 2)] },
      { says: 'capWindow', taps: 'gate', n: 0 },
    ],
  },
  prism: {
    hall: hall({
      suns: [{ x: 0, y: 1, way: 0 }],
      mirrors: [mirror(3, 1, '\\')],
      prisms: [{ x: 1, y: 1, way: 0, tints: ['red', 'green', 'blue'] }],
      statues: [animal(13, 1, 0, 'red'), animal(6, 3, 0, 'green'), animal(10, 1, 2, 'blue')],
    }),
    shots: [
      { says: 'capPrism' },
      { says: 'capOpen', opens: true },
      { says: 'capMiss' },
      { says: 'capFix', taps: 'mirror', n: 0 },
    ],
  },
};

export function demoSteps(kind: FilmKind): readonly DemoStep[] {
  const film = FILMS[kind];
  const steps: DemoStep[] = [];
  let play = startPlay(film.hall);
  const show = (caption: RayMessageKey, ms: number, finger: DemoStep['finger'] = null) =>
    steps.push({ caption, ms, play, finger });
  const lit = () => lightSeconds(lightOf(play).legs) * 1000;
  for (const shot of film.shots) {
    if ('follows' in shot) for (const cell of shot.follows) show(shot.says, 900, cell);
    else if ('opens' in shot) {
      show(shot.says, 1200, 'open');
      play = openShutter(play);
      show(shot.says, lit() + 500);
    } else if ('taps' in shot) {
      const { taps, n } = shot;
      const cell = (taps === 'mirror' ? film.hall.mirrors : taps === 'stand' ? film.hall.stands : taps === 'gate' ? film.hall.suns.map(gateCell) : film.hall.statues)[n]!; // prettier-ignore
      show(shot.says, 1200, cell);
      play = (
        taps === 'mirror'
          ? turnMirror
          : taps === 'stand'
            ? tapStand
            : taps === 'gate'
              ? openGate
              : guess
      )(play, n);
      show(shot.says, play.solved ? lit() + 300 : 900, taps === 'stand' ? cell : null);
    } else show(shot.says, shot.ms ?? 2300);
  }
  show('capDone', 3200);
  return steps;
}

/** The film's own units: everything is laid out for this size and scaled to the box it gets. */
export const STAGE = { width: 560, height: 420 } as const;
const KINDS = Object.keys(FILMS);

/**
 * A tiny "how to play" film on the game's own flat scene, so a child sees the move instead of
 * reading about it. It plays once by itself and waits on the last picture; the round button pauses
 * it or plays it again, and it holds while it is scrolled out of view. Under calm motion it does
 * not play: the button shows the next still picture.
 */
@Component({
  selector: 'app-ray-demo',
  imports: [FilmCaption, FilmControls, RayScene],
  template: `
    <div #film class="film" aria-hidden="true" [attr.data-kind]="kind()" [attr.data-step]="shown()">
      <div class="stage" [style.--k]="scale()">
        <app-ray-scene class="in-film" [frame]="frame()" [layout]="layout()" />
        <span
          class="open"
          [class.on]="step().finger === 'open'"
          [class.gone]="step().play.open || opensItself()"
        >
          <svg viewBox="0 0 32 32">
            <path
              d="M16 2v4M16 26v4M2 16h4M26 16h4M6.100 6.100l2.800 2.800M23.100 23.100l2.800 2.800M25.900 6.100l-2.800 2.800M8.900 23.100l-2.800 2.800"
            />
            <circle cx="16" cy="16" r="6.500" />
          </svg>
        </span>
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
        [count]="shot(steps().length - 1)"
        [current]="shot(shown())"
        [playing]="playing()"
        [playLabel]="t(calm() ? 'demoNext' : 'demoReplay')"
        [pauseLabel]="t('demoPause')"
        (toggle)="toggle()"
      />
    </div>
    <p class="sr-only">{{ t('film') }}</p>
  `,
  styleUrl: './ray-demo.css',
})
export class RayDemo {
  private readonly i = inject(LocaleService);
  private readonly motion = inject(MotionPreference);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly kind = input.required<FilmKind>();

  protected readonly steps = computed(() => demoSteps(this.kind()));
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
  /** Where an animal or a window is tapped there is no button. */
  protected readonly opensItself = computed(() => {
    const { kind } = FILMS[this.kind()].hall;
    return kind === 'guess' || kind === 'gate';
  });
  protected readonly step = computed(() => this.steps()[this.shown()]!);
  protected readonly frame = computed(() => {
    const { play } = this.step();
    return frameOf(play, {
      number: KINDS.indexOf(this.kind()),
      ...(play.solved ? { mood: 'glad' } : {}),
    });
  });

  /** The film's box in the page, as a share of the size it is drawn for. */
  protected readonly scale = signal(1);
  private readonly film = viewChild.required<ElementRef<HTMLElement>>('film');

  protected readonly layout = computed(() =>
    rayLayout(STAGE.width, STAGE.height, FILMS[this.kind()].hall),
  );
  /** Where the finger points, in pixels of the film. */
  protected readonly finger = computed(() => {
    const { finger } = this.step();
    const at = this.layout();
    let [x, y] = [STAGE.width - 40, STAGE.height + 30];
    if (finger === 'open') [x, y] = [52, STAGE.height - 44];
    else if (finger) ({ x, y } = at.place(finger));
    return `${x - 15}px ${y}px`;
  });

  constructor() {
    const destroyRef = inject(DestroyRef);
    // Another kind of level: its film starts from the first picture.
    let seen: FilmKind | null = null;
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

  /** What happens under one caption is one dot, however much happens. */
  protected shot(step: number) {
    const steps = this.steps();
    return steps.filter(({ caption }, n) => n && n <= step && caption !== steps[n - 1]!.caption)
      .length;
  }
  protected t(key: RayMessageKey) {
    return rayText(this.i.locale(), key);
  }

  /** Pauses or plays the film; under calm motion, shows the next still (and starts over). */
  protected toggle() {
    if (this.calm()) this.still.update((step) => (step + 1) % this.steps().length);
    else this.player.toggle();
  }
}
