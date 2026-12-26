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
import { Bits } from '../../shared/bits/bits-art';
import { demoFilm } from '../../shared/demo-film';
import { hamsterBits } from './cog-animals';
import { frameOf } from './cog-frame';
import { type CogPlay, holdCog, rightOf, say, sendHamster, startPlay, sendTo, takeOut, tapPeg, twistBelt } from './cog-game'; // prettier-ignore
import type { Belt, Board, Cog, Dancer, Pace, Peg, Size, Way } from './cog-gears';
import { cogLayout, FLAT, liftOf, middleOf } from './cog-layout';
import { COGS } from './cog-look';
import { type CogMessageKey, cogText } from './cog-messages';
import { CogScene } from './cog-scene';
import type { FilmKind } from './cog-stages';
import { cogOutline, cornersToPath } from './cog-turn';

/** One picture of a film. */
export interface DemoStep {
  readonly caption: CogMessageKey;
  readonly ms: number;
  readonly play: CogPlay;
  /** Where the finger is: on something on the table, or on the hamster's button. */
  readonly finger: Peg | 'go' | null;
  /** The cog it brings along. */
  readonly brings: Size | null;
}

const cog = (x: number, y: number, size: Size): Cog => ({ x, y, size });
const above = (x: number, y: number, size: Size): Cog => ({ x, y, size, floor: 1 });
const peg = (x: number, y: number): Peg => ({ x, y });
const dancer = (at: number, who: number, way: Way | null = null, pace: Pace | null = null): Dancer => ({ at, who, way, pace }); // prettier-ignore
const belt = (a: number, b: number, crossed = false): Belt => ({ a, b, crossed });
const table = (width: number, height: number, more: Partial<Board>): Board => ({
  kind: 'set',
  ask: null,
  width,
  height,
  cogs: [],
  pegs: [],
  tray: [],
  belts: [],
  dancers: [],
  rounds: 0,
  choices: [],
  live: false,
  ...more,
});

/** What is said, and what the finger does meanwhile. */
type Shot =
  | { readonly says: CogMessageKey; readonly ms?: number }
  /** It goes from cog to cog. */
  | { readonly says: CogMessageKey; readonly follows: readonly number[] }
  /** It brings a cog to a peg; or without one, takes away what is there. */
  | { readonly says: CogMessageKey; readonly peg: number; readonly size?: Size }
  | { readonly says: CogMessageKey; readonly out: number }
  /** The hamster hops onto this cog. */
  | { readonly says: CogMessageKey; readonly hops: number }
  | { readonly says: CogMessageKey; readonly belt: number }
  | { readonly says: CogMessageKey; readonly dancer: number }
  /** How often it goes round is said below the table, not on it. */
  | { readonly says: CogMessageKey; readonly answers: true }
  | { readonly says: CogMessageKey; readonly goes: true };
interface Film {
  readonly board: Board;
  readonly shots: readonly Shot[];
}

/** A small machine for every kind of level, always the same one. */
export const FILMS: Readonly<Record<FilmKind, Film>> = {
  // The hamster runs already, as in the first level.
  live: {
    board: table(8, 4, {
      cogs: [cog(2, 2, 2), cog(7, 2, 1)],
      pegs: [peg(5, 2)],
      tray: [1],
      dancers: [dancer(1, 0)],
      live: true,
    }),
    shots: [{ says: 'capGoal' }, { says: 'capPut', peg: 0, size: 1 }],
  },
  way: {
    board: table(10, 4, {
      kind: 'pick',
      ask: 'way',
      cogs: [cog(2, 2, 2), cog(5, 2, 1), cog(8, 2, 2)],
      dancers: [dancer(1, 1, 1), dancer(2, 2, 1)],
    }),
    shots: [
      { says: 'capTap' },
      { says: 'capOther', follows: [0, 1, 2] },
      { says: 'capTap', dancer: 1 },
    ],
  },
  turn: {
    board: table(10, 4, {
      cogs: [cog(2, 2, 2), cog(9, 2, 1)],
      pegs: [peg(5, 2), peg(6, 2), peg(7, 2)],
      tray: [1, 1, 2],
      dancers: [dancer(1, 3, -1)],
    }),
    shots: [
      { says: 'capGoal' },
      { says: 'capPut', peg: 1, size: 2 },
      { says: 'capGo', goes: true },
      { says: 'capWrong' },
      { says: 'capTake', peg: 1 },
      { says: 'capMore', peg: 0, size: 1 },
      { says: 'capMore', peg: 2, size: 1 },
    ],
  },
  two: {
    board: table(14, 4, {
      cogs: [cog(6, 2, 2), cog(1, 2, 1), cog(13, 2, 1)],
      pegs: [peg(3, 2), peg(9, 2), peg(10, 2), peg(11, 2)],
      tray: [1, 1, 1, 2],
      dancers: [dancer(1, 4, 1), dancer(2, 5, -1)],
    }),
    shots: [
      { says: 'capPut', peg: 0, size: 1 },
      { says: 'capMore', peg: 1, size: 1 },
      { says: 'capMore', peg: 3, size: 1 },
      { says: 'capGo', goes: true },
    ],
  },
  speed: {
    board: table(12, 6, {
      kind: 'pick',
      ask: 'fast',
      cogs: [cog(2, 3, 2), cog(7, 3, 3), cog(11, 3, 1)],
      dancers: [dancer(1, 0), dancer(2, 5)],
    }),
    shots: [
      { says: 'capFast' },
      { says: 'capSmall', follows: [2] },
      { says: 'capFast', dancer: 1 },
    ],
  },
  pace: {
    board: table(9, 6, {
      cogs: [cog(2, 3, 2)],
      pegs: [peg(5, 3), peg(7, 3)],
      tray: [1, 1, 3],
      dancers: [dancer(2, 1, null, 'hare')],
    }),
    shots: [
      { says: 'capHare' },
      { says: 'capPut', peg: 0, size: 1 },
      { says: 'capSmall', peg: 1, size: 1 },
      { says: 'capGo', goes: true },
    ],
  },
  belt: {
    board: table(12, 9, {
      kind: 'pick',
      ask: 'way',
      cogs: [cog(2, 4.5, 2), cog(9, 2, 2), cog(9, 7, 2)],
      belts: [belt(0, 1), belt(0, 2, true)],
      dancers: [dancer(1, 2, -1), dancer(2, 3, -1)],
    }),
    shots: [
      { says: 'capTap' },
      { says: 'capBelt', follows: [0, 1] },
      { says: 'capCross', follows: [0, 2] },
      { says: 'capTap', dancer: 1 },
    ],
  },
  stuck: {
    board: table(10, 6, {
      kind: 'take',
      cogs: [cog(2, 3, 2), cog(5, 3, 1), cog(6.732, 2, 1), cog(6.732, 4, 1), cog(8.464, 1, 1)],
      dancers: [dancer(4, 4)],
    }),
    shots: [
      { says: 'capStuck', follows: [1, 2, 3] },
      { says: 'capTake', out: 3 },
      { says: 'capGo', goes: true },
    ],
  },
  count: {
    board: table(6, 4, {
      kind: 'count',
      cogs: [cog(2, 2, 2), cog(5, 2, 1)],
      dancers: [dancer(1, 0)],
      rounds: 1,
      choices: [1, 2, 3],
    }),
    shots: [
      { says: 'capCount' },
      { says: 'capCount', follows: [0, 1] },
      { says: 'capTwice', answers: true },
    ],
  },
  still: {
    board: table(12, 4, {
      kind: 'pick',
      ask: 'still',
      cogs: [cog(2, 2, 2), cog(5, 2, 1), cog(7, 2, 1), cog(10, 2, 1)],
      dancers: [dancer(2, 0), dancer(3, 5)],
    }),
    shots: [
      { says: 'capStill' },
      { says: 'capTouch', follows: [0, 1, 2] },
      { says: 'capGap', follows: [3] },
      { says: 'capStill', dancer: 1 },
    ],
  },
  seat: {
    board: table(10, 4, {
      kind: 'seat',
      cogs: [cog(2, 2, 2), cog(5, 2, 1), cog(8, 2, 2)],
      dancers: [dancer(2, 1, -1)],
    }),
    shots: [{ says: 'capGoal' }, { says: 'capMove', hops: 1 }, { says: 'capGo', goes: true }],
  },
  twist: {
    board: table(12, 9, {
      kind: 'twist',
      cogs: [cog(2, 4.5, 2), cog(9, 2, 2), cog(9, 7, 2)],
      belts: [belt(0, 1, true), belt(0, 2)],
      dancers: [dancer(1, 2, 1), dancer(2, 3, -1)],
    }),
    shots: [
      { says: 'capGoal' },
      { says: 'capTwist', belt: 1 },
      { says: 'capBack', belt: 0 },
      { says: 'capGo', goes: true },
    ],
  },
  times: {
    board: table(12, 7.4, {
      cogs: [cog(2, 3.2, 2)],
      pegs: [peg(5, 3.2), peg(6, 3.2), peg(5.5, 5.137), peg(9, 3.2)],
      tray: [1, 2, 2, 3],
      dancers: [{ ...dancer(4, 4), times: 2 }],
      rounds: 1,
    }),
    shots: [
      { says: 'capTimes' },
      { says: 'capUnder', peg: 3, size: 1 },
      { says: 'capPut', peg: 1, size: 2 },
      { says: 'capGo', goes: true },
    ],
  },
  tower: {
    board: table(11, 6, {
      kind: 'pick',
      ask: 'fast',
      cogs: [above(3, 3, 3), above(7, 3, 1), cog(7, 3, 2), cog(10, 3, 1)],
      dancers: [dancer(1, 3), dancer(3, 1)],
    }),
    shots: [
      { says: 'capFast' },
      { says: 'capAxle', follows: [1, 2] },
      { says: 'capFaster', follows: [2, 3] },
      { says: 'capFast', dancer: 1 },
    ],
  },
  stairs: {
    board: table(9, 4, {
      kind: 'count',
      cogs: [above(2, 2, 2), above(5, 2, 1), cog(5, 2, 2), cog(8, 2, 1)],
      dancers: [dancer(3, 2)],
      rounds: 1,
      choices: [2, 3, 4, 5],
    }),
    shots: [
      { says: 'capTwice', follows: [0, 1] },
      { says: 'capAxle', follows: [2] },
      { says: 'capAgain', follows: [3] },
      { says: 'capFour', answers: true },
    ],
  },
};

export function demoSteps(kind: FilmKind): readonly DemoStep[] {
  const { board, shots } = FILMS[kind];
  const steps: DemoStep[] = [];
  let play = startPlay(board);
  const show = (
    caption: CogMessageKey,
    ms: number,
    finger: DemoStep['finger'] = null,
    brings: Size | null = null,
  ) =>
    // prettier-ignore
    steps.push({ caption, ms, play, finger, brings });
  /** Long enough to see how it turns. */
  const after = () => (play.solved ? (board.rounds ? 2900 : 1400) : 900);
  for (const shot of shots) {
    const { says } = shot;
    if ('follows' in shot) for (const n of shot.follows) show(says, 1000, board.cogs[n]!);
    else if ('goes' in shot) {
      show(says, 1100, 'go');
      play = sendHamster(play);
      show(says, after());
    } else if ('peg' in shot) {
      const at = board.pegs[shot.peg]!;
      if (shot.size) play = holdCog(play, shot.size);
      show(says, 1200, at, shot.size ?? null);
      play = tapPeg(play, shot.peg);
      show(says, after());
    } else if ('out' in shot) {
      show(says, 1200, board.cogs[shot.out]!);
      play = takeOut(play, shot.out);
      show(says, after());
    } else if ('hops' in shot) {
      show(says, 1400, board.cogs[shot.hops]!);
      play = sendTo(play, shot.hops);
      show(says, 1300);
    } else if ('belt' in shot) {
      show(says, 1400, middleOf(board.belts[shot.belt]!, board.cogs));
      play = twistBelt(play, shot.belt);
      show(says, 1100);
    } else if ('dancer' in shot) {
      show(says, 1200, board.cogs[board.dancers[shot.dancer]!.at]!);
      play = say(play, shot.dancer);
      show(says, after());
    } else if ('answers' in shot) {
      play = say(play, rightOf(board));
      show(says, 2900);
    } else show(says, shot.ms ?? 2300);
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
  selector: 'app-cog-demo',
  imports: [Bits, FilmCaption, FilmControls, CogScene],
  template: `
    <div #film class="film" aria-hidden="true" [attr.data-kind]="kind()" [attr.data-step]="shown()">
      <div class="stage" [style.--k]="scale()">
        <app-cog-scene class="in-film" [frame]="frame()" [layout]="layout()" />
        <span
          class="open"
          [class.on]="step().finger === 'go'"
          [class.gone]="!goes() || step().play.runs"
        >
          <svg viewBox="-1.8 -3 4 3.2"><g [appBits]="hamster"></g></svg>
        </span>
        @if (carried(); as cog) {
          <svg
            class="carried"
            viewBox="-3.4 -3.4 6.8 6.8"
            preserveAspectRatio="none"
            [style.translate]="carriedAt()"
            [style.width.px]="cogSize()"
            [style.height.px]="cogSize() * flat"
          >
            <path [attr.d]="cog.d" [attr.fill]="cog.face" [attr.stroke]="cog.dark" />
            <circle [attr.r]="cog.hub" [attr.fill]="cog.dark" />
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
        [text]="says(step().caption)"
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
  styleUrl: './cog-demo.css',
})
export class CogDemo {
  private readonly i = inject(LocaleService);
  private readonly motion = inject(MotionPreference);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly kind = input.required<FilmKind>();

  protected readonly steps = computed(() => demoSteps(this.kind()));
  protected readonly captions = computed(() => [
    ...new Set(this.steps().map(({ caption }) => this.says(caption))),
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
    cogLayout(STAGE.width, STAGE.height, FILMS[this.kind()].board),
  );
  /** Where the finger points, in pixels of the film. */
  private readonly tip = computed((): readonly [number, number] => {
    const { finger, play } = this.step();
    const at = this.layout();
    if (finger === 'go') return [52, STAGE.height - 40];
    if (!finger) return [STAGE.width - 40, STAGE.height + 30];
    const { x, y } = at.place(finger);
    // A dancer is tapped on its head, not on its feet.
    const up = liftOf(finger as Partial<Cog>);
    return [x, y - at.unit * (up + (play.board.kind === 'pick' ? 0.7 : 0))];
  });
  protected readonly finger = computed(() => `${this.tip()[0] - 15}px ${this.tip()[1]}px`);
  /** The cog that the finger brings along. */
  protected readonly carried = computed(() => {
    const { brings } = this.step();
    return (
      brings && { d: cornersToPath(cogOutline(brings)), ...COGS[brings], hub: brings * 0.2 + 0.08 }
    );
  });
  protected readonly carriedAt = computed(() => {
    const [x, y] = this.tip();
    const size = this.layout().unit * 6.8;
    return `${x - size / 2}px ${y - (size * FLAT) / 2}px`;
  });
  protected readonly cogSize = computed(() => this.layout().unit * 6.8);
  /** Only where something is tried out there is a button for the hamster. */
  protected readonly goes = computed(() => this.steps().some(({ finger }) => finger === 'go'));
  /** It lies on the table, seen from the same side. */
  protected readonly flat = FLAT;
  protected readonly hamster = hamsterBits('sits');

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
  /** What happens, with the name of who dances. */
  protected says(key: CogMessageKey) {
    const who = FILMS[this.kind()].board.dancers[0]!.who;
    return cogText(this.i.locale(), key, { name: this.t(`who${who}` as CogMessageKey) });
  }
  protected t(key: CogMessageKey) {
    return cogText(this.i.locale(), key);
  }

  /** Pauses or plays the film; under calm motion, shows the next still (and starts over). */
  protected toggle() {
    if (this.calm()) this.still.update((step) => (step + 1) % this.steps().length);
    else this.player.toggle();
  }
}
