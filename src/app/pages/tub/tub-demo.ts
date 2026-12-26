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
import type { Board } from './tub-boards';
import { FALL, frameOf, pauseSeconds, type TubFrame, watchSeconds } from './tub-frame';
import { choose, drop, sit, startPlay, takeOut, type TubPlay } from './tub-game';
import { type Point, SEAT, tubLayout } from './tub-layout';
import { type TubMessageKey, tubText } from './tub-messages';
import { TubScene } from './tub-scene';
import type { FilmKind } from './tub-stages';

/** One picture of a film. */
export interface DemoStep {
  readonly caption: TubMessageKey;
  readonly ms: number;
  readonly play: TubPlay;
  /** Where the finger is, in the units of the bath. */
  readonly finger: Point | null;
}
/** What is said, and what the finger does meanwhile. */
type Shot =
  | { readonly says: TubMessageKey; readonly ms?: number }
  /** It taps something on the shelf, or in the glass. */
  | { readonly says: TubMessageKey; readonly drops: number }
  | { readonly says: TubMessageKey; readonly out: number }
  /** It takes an animal and shows it its place. */
  | { readonly says: TubMessageKey; readonly crew: number; readonly seat?: number; readonly next?: TubMessageKey }; // prettier-ignore
interface Film {
  readonly board: Board;
  readonly shots: readonly Shot[];
}

/** A small round for every kind of level, always the same one. */
export const FILMS: Readonly<Record<FilmKind, Film>> = {
  hop: {
    board: { kind: 'hop', wants: 'float', gaps: 2, things: ['candle', 'key', 'pumpkin'] },
    shots: [
      { says: 'capMouse' },
      { says: 'capTap', drops: 0 },
      { says: 'capSinks', drops: 1 },
      { says: 'capFloats', drops: 2 },
    ],
  },
  twins: {
    board: { kind: 'hop', wants: 'float', gaps: 1, things: ['ironball', 'woodball'] },
    shots: [{ says: 'capSame' }, { says: 'capMetal', drops: 0 }, { says: 'capWood', drops: 1 }],
  },
  crab: {
    board: { kind: 'hop', wants: 'sink', gaps: 2, things: ['marble', 'cork', 'coin'] },
    shots: [
      { says: 'capCrab' },
      { says: 'capComes', drops: 0 },
      { says: 'capStays', drops: 1 },
      { says: 'capComes', drops: 2 },
    ],
  },
  hollow: {
    board: { kind: 'hop', wants: 'float', gaps: 1, things: ['ironball', 'pot'] },
    shots: [{ says: 'capSame2' }, { says: 'capSolid', drops: 0 }, { says: 'capHollow', drops: 1 }],
  },
  salt: {
    board: { kind: 'hop', wants: 'float', gaps: 2, things: ['egg', 'pebble', 'potato'], salt: true }, // prettier-ignore
    shots: [
      { says: 'capSalt' },
      { says: 'capEgg', drops: 0 },
      { says: 'capStill', drops: 1 },
      { says: 'capPotato', drops: 2 },
    ],
  },
  rise: {
    board: { kind: 'rise', goal: 3, start: [], take: 1, kilos: false, pieces: [{ cubes: 1, made: 'gold' }, { cubes: 3, made: 'stone' }] }, // prettier-ignore
    shots: [
      { says: 'capDuck' },
      { says: 'capCube', drops: 0 },
      { says: 'capOut', out: 0 },
      { says: 'capThree', drops: 1 },
    ],
  },
  more: {
    board: { kind: 'rise', goal: 5, start: [], take: 2, kilos: false, pieces: [{ cubes: 4, made: 'iron' }, { cubes: 2, made: 'gold' }, { cubes: 3, made: 'stone' }] }, // prettier-ignore
    shots: [
      { says: 'capDuck' },
      { says: 'capCube', drops: 1 },
      { says: 'capOver', drops: 0 },
      { says: 'capThree', drops: 2 },
    ],
  },
  same: {
    board: { kind: 'rise', goal: 3, start: [], take: 1, kilos: true, pieces: [{ cubes: 2, made: 'gold' }, { cubes: 3, made: 'stone' }] }, // prettier-ignore
    shots: [
      { says: 'capKilos' },
      { says: 'capHeavy', drops: 0 },
      { says: 'capOut', out: 0 },
      { says: 'capBig', drops: 1 },
    ],
  },
  wood: {
    board: { kind: 'rise', goal: 3, start: [], take: 2, kilos: false, pieces: [{ cubes: 2, made: 'wood' }, { cubes: 2, made: 'stone' }, { cubes: 4, made: 'iron' }] }, // prettier-ignore
    shots: [{ says: 'capWooden', drops: 0 }, { says: 'capHalf' }, { says: 'capTwoMore', drops: 1 }],
  },
  load: {
    board: { kind: 'load', goal: 7, start: [], take: 2, cargo: [{ kilos: 3, look: 'crate' }, { kilos: 1, look: 'barrel' }, { kilos: 4, look: 'chest' }] }, // prettier-ignore
    shots: [{ says: 'capBoat' }, { says: 'capKilo', drops: 0 }, { says: 'capSum', drops: 2 }],
  },
  pick: {
    board: { kind: 'raft', seats: 2, aboard: [{ who: 'pig', seat: -1 }], crew: ['mouse', 'hedgehog', 'cat'], limit: 4, take: 1, wet: [-2, 1] }, // prettier-ignore
    shots: [{ says: 'capFree' }, { says: 'capLight', crew: 0 }, { says: 'capFits', crew: 1 }],
  },
  move: {
    board: {
      kind: 'raft',
      seats: 2,
      aboard: [],
      crew: ['pig', 'hedgehog'],
      limit: 4,
      from: [-1, 1],
    },
    shots: [{ says: 'capCrooked' }, { says: 'capWho', crew: 1, seat: 2, next: 'capStep' }],
  },
  raft: {
    board: { kind: 'raft', seats: 2, aboard: [{ who: 'hedgehog', seat: -1 }], crew: ['mouse'], limit: 4 }, // prettier-ignore
    shots: [
      { says: 'capRaft' },
      { says: 'capSit', crew: 0, seat: 1 },
      { says: 'capFar', crew: 0, seat: 2 },
    ],
  },
  order: {
    board: { kind: 'raft', seats: 2, aboard: [], crew: ['pig', 'hedgehog'], limit: 4 },
    shots: [
      { says: 'capAll' },
      { says: 'capTips', crew: 0, seat: 2 },
      { says: 'capSit', crew: 0, seat: 1 },
      { says: 'capFar', crew: 1, seat: -2 },
    ],
  },
};

/** The film's own units: everything is laid out for this size and scaled to the box it gets. */
export const STAGE = { width: 560, height: 420 } as const;
const KINDS = Object.keys(FILMS);

export function demoSteps(kind: FilmKind): readonly DemoStep[] {
  const { board, shots } = FILMS[kind];
  const at = tubLayout(STAGE.width, STAGE.height, board);
  const steps: DemoStep[] = [];
  let play = startPlay(board);
  const show = (caption: TubMessageKey, ms: number, finger: Point | null = null) =>
    steps.push({ caption, ms, play, finger });
  const waits = (n: number): Point => ({ x: at.rack[n]!.x, y: at.rack[n]!.y + 0.3 });
  const after = () => 1000 * (play.solved ? watchSeconds(board) : Math.max(FALL + 1.5, pauseSeconds(play.last.what))); // prettier-ignore
  for (const shot of shots) {
    const { says } = shot;
    if ('drops' in shot) {
      show(says, 1000, waits(shot.drops));
      play = drop(play, shot.drops);
      show(says, after());
    } else if ('out' in shot) {
      show(says, 1000, { x: at.glass, y: 0.5 });
      play = takeOut(play, shot.out);
      show(says, 1100);
    } else if ('crew' in shot) {
      const { crew, seat, next = says } = shot;
      const sits = play.seats[crew] ?? null;
      show(says, 900, sits === null ? waits(crew) : { x: sits * SEAT, y: 0.8 });
      play = choose(play, crew);
      if (seat !== undefined) {
        show(next, 900, { x: seat * SEAT, y: 0.35 });
        play = sit(play, seat);
      }
      show(next, after());
    } else show(says, shot.ms ?? 2300);
  }
  show('capDone', 3000);
  return steps;
}

/**
 * A tiny "how to play" film on the game's own flat scene, so a child sees the move instead of
 * reading about it. It plays once by itself and waits on the last picture; the round button pauses
 * it or plays it again, and it holds while it is scrolled out of view. Under calm motion it does
 * not play: the button shows the next still picture.
 */
@Component({
  selector: 'app-tub-demo',
  imports: [FilmCaption, FilmControls, TubScene],
  template: `
    <div #film class="film" aria-hidden="true" [attr.data-kind]="kind()" [attr.data-step]="shown()">
      <div class="stage" [style.--k]="scale()">
        <app-tub-scene class="in-film" [frame]="frame()" [layout]="layout()" />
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
  styleUrl: './tub-demo.css',
})
export class TubDemo {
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
  protected readonly step = computed(() => this.steps()[this.shown()]!);
  /** From the start again it is a fresh bath, whatever swam in it at the end. */
  private readonly runs = signal(0);
  protected readonly frame = computed((): TubFrame => {
    const { play } = this.step();
    return frameOf(play, {
      number: this.runs() * KINDS.length + KINDS.indexOf(this.kind()),
      ...(this.shown() === this.steps().length - 1 ? { mood: 'glad' } : {}),
    });
  });

  /** The film's box in the page, as a share of the size it is drawn for. */
  protected readonly scale = signal(1);
  private readonly film = viewChild.required<ElementRef<HTMLElement>>('film');

  protected readonly layout = computed(() =>
    tubLayout(STAGE.width, STAGE.height, FILMS[this.kind()].board),
  );
  /** Where the finger points, in pixels of the film. */
  protected readonly finger = computed(() => {
    const { finger } = this.step();
    const { x, y } = finger ? this.layout().place(finger) : { x: STAGE.width - 40, y: STAGE.height + 30 }; // prettier-ignore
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
    effect(() => {
      if (!this.shown()) untracked(() => this.runs.update((n) => n + 1));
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
  protected t(key: TubMessageKey) {
    return tubText(this.i.locale(), key);
  }

  /** Pauses or plays the film; under calm motion, shows the next still (and starts over). */
  protected toggle() {
    if (this.calm()) this.still.update((step) => (step + 1) % this.steps().length);
    else this.player.toggle();
  }
}
