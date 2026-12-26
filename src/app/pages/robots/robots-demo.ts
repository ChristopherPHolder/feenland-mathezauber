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
import { RobotPart } from './robots-art';
import type { RobotsFrame } from './robots-frame';
import {
  flip,
  isDone,
  placedOf,
  put,
  type RobotPlay,
  startPlay,
  takeOut,
  turn,
} from './robots-game';
import { benchLayout, robotLayout } from './robots-layout';
import { robotsText, type RobotsMessageKey } from './robots-messages';
import { type Cell, cellsOf, extentOf, type Freedom, type Part, poseCells } from './robots-parts';
import { RobotsScene } from './robots-scene';
import { type Belly, bellyOf } from './robots-solver';
import type { RobotsStage, RobotTask } from './robots-stages';

/**
 * The films: put parts in, turn them, flip them, leave one out; and what is new about the special
 * robots: a rusty part, two sides alike, two bellies, a picture on a square, or rust and pictures.
 */
export type DemoKind =
  | 'fit'
  | 'turn'
  | 'flip'
  | 'spare'
  | 'rust'
  | 'mirror'
  | 'two'
  | 'socket'
  | 'mix';
export function demoOf({ robots }: Pick<RobotsStage, 'robots'>): DemoKind {
  const { spare, freedom, bellies, rusty, sockets } = robots[0]!;
  if (bellies !== 'one') return bellies;
  if (rusty) return sockets ? 'mix' : 'rust';
  if (sockets) return 'socket';
  return spare ? 'spare' : freedom === 'still' ? 'fit' : freedom;
}

/** One picture of a film. */
export interface DemoStep {
  readonly caption: RobotsMessageKey;
  readonly ms: number;
  readonly play: RobotPlay;
  readonly held?: number;
  /** The finger is on a part, on a square of the belly, or on a tool. */
  readonly finger?: { readonly piece: number } | { readonly cell: Cell } | 'turn' | 'flip';
}

const task = (
  robot: number,
  freedom: Freedom,
  belly: string,
  parts: readonly (readonly [part: Part, turn: number, rusty?: boolean])[],
  spare = 0,
  more: Pick<Belly, 'sockets' | 'mirror'> = {},
): RobotTask => ({
  robot,
  freedom,
  spare,
  belly: { ...bellyOf(cellsOf(belly)), ...more },
  pieces: parts.map(([part, turn, rusty]) => ({ part, rusty, pose: { turn, mirror: false } })),
});
/** The small robots of the films. Each film plays the game itself on one of them. */
const TASKS: Readonly<Record<DemoKind, RobotTask>> = {
  fit: task(2, 'still', '###/###', [
    ['battery', 0],
    ['fuse', 1],
  ]),
  turn: task(4, 'turn', '####/####', [
    ['spring', 0],
    ['lever', 3],
  ]),
  flip: task(8, 'flip', '####/####', [
    ['lever', 0],
    ['spring', 0],
  ]),
  spare: task(
    3,
    'turn',
    '####/####',
    [
      ['battery', 0],
      ['spring', 0],
      ['lever', 0],
    ],
    1,
  ),
  rust: task(15, 'turn', '####/####', [
    ['spring', 1],
    ['lever', 0, true],
  ]),
  mirror: task(
    16,
    'flip',
    '####/####/#..#',
    [
      ['motor', 0],
      ['motor', 0],
    ],
    0,
    { mirror: true },
  ),
  two: task(17, 'turn', '##.#/##.#/...#', [
    ['spring', 0],
    ['battery', 0],
  ]),
  socket: task(
    18,
    'flip',
    '###/###',
    [
      ['battery', 0],
      ['fuse', 1],
    ],
    0,
    { sockets: [{ cell: [0, 0], part: 'fuse' }] },
  ),
  mix: task(
    20,
    'flip',
    '####/####',
    [
      ['lever', 0, true],
      ['spring', 0],
    ],
    0,
    { sockets: [{ cell: [2, 1], part: 'spring' }] },
  ),
};

export function demoSteps(kind: DemoKind): readonly DemoStep[] {
  const steps: DemoStep[] = [];
  let play = startPlay(TASKS[kind]);
  const show = (caption: RobotsMessageKey, ms: number, more: Partial<DemoStep> = {}) =>
    steps.push({ caption, ms, play, ...more });
  const takes = (caption: RobotsMessageKey, piece: number, ms = 1000) => {
    show(caption, ms, { finger: { piece } });
    show(caption, 400, { held: piece, finger: { piece } });
  };
  /** The finger taps a square, and the part goes in. */
  const puts = (caption: RobotsMessageKey, piece: number, at: Cell, ms = 900) => {
    const [first] = poseCells(play.task.pieces[piece]!.part, play.poses[piece]!);
    show(caption, ms, { held: piece, finger: { cell: [at[0] + first![0], at[1] + first![1]] } });
    play = put(play, piece, at);
  };
  switch (kind) {
    case 'fit':
      show('capTake', 1100);
      takes('capTake', 0);
      puts('capPut', 0, [0, 0]);
      show('capPut', 900);
      takes('capMore', 1);
      puts('capMore', 1, [2, 0]);
      break;
    case 'turn':
      show('capTake', 1100);
      takes('capTake', 1);
      show('capNoFit', 1500, { held: 1, finger: { cell: [0, 0] } });
      show('capTurn', 1100, { held: 1, finger: 'turn' });
      play = turn(play, 1);
      show('capTurn', 1000, { held: 1, finger: 'turn' });
      puts('capFits', 1, [0, 0]);
      show('capFits', 1000);
      takes('capMore', 0, 700);
      puts('capMore', 0, [1, 1], 700);
      break;
    case 'flip':
      show('capTake', 1100);
      takes('capTake', 1, 800);
      puts('capPut', 1, [0, 1], 800);
      takes('capTake', 0, 800);
      show('capNoFit', 1500, { held: 0, finger: { cell: [0, 0] } });
      show('capFlip', 1100, { held: 0, finger: 'flip' });
      play = flip(play, 0);
      show('capFlip', 1000, { held: 0, finger: 'flip' });
      puts('capFits', 0, [0, 0]);
      break;
    case 'spare':
      show('capTake', 1000);
      takes('capTake', 0, 700);
      puts('capPut', 0, [0, 0], 800);
      show('capMissing', 2000);
      show('capOut', 1300, { finger: { cell: [1, 1] } });
      play = takeOut(play, 0);
      show('capOut', 900);
      takes('capMore', 2, 700);
      puts('capMore', 2, [0, 0], 700);
      takes('capMore', 1, 700);
      puts('capMore', 1, [1, 1], 700);
      break;
    case 'rust':
      show('capTake', 1000);
      takes('capTake', 1, 800);
      show('capRusty', 2400, { held: 1, finger: 'turn' });
      puts('capAsIs', 1, [0, 0], 1500);
      show('capAsIs', 700);
      takes('capTurn', 0, 700);
      show('capTurn', 900, { held: 0, finger: 'turn' });
      play = turn(play, 0);
      puts('capFits', 0, [1, 1]);
      break;
    case 'mirror':
      show('capTwice', 1900);
      takes('capPut', 0, 700);
      puts('capPut', 0, [0, 0]);
      show('capPut', 600);
      takes('capFlip', 1, 700);
      show('capFlip', 1000, { held: 1, finger: 'flip' });
      play = flip(play, 1);
      show('capFlip', 900, { held: 1, finger: 'flip' });
      puts('capMirror', 1, [2, 0], 1100);
      break;
    case 'two':
      show('capTwo', 1800);
      takes('capPut', 1, 700);
      puts('capPut', 1, [0, 0]);
      show('capBoth', 1800);
      takes('capTurn', 0, 700);
      show('capTurn', 900, { held: 0, finger: 'turn' });
      play = turn(play, 0);
      puts('capFits', 0, [3, 0]);
      break;
    case 'socket':
      show('capPicture', 1700);
      takes('capTake', 0, 700);
      show('capSocket', 1700, { held: 0, finger: { cell: [0, 0] } });
      takes('capPicture', 1, 900);
      puts('capFits', 1, [0, 0], 1100);
      show('capFits', 700);
      takes('capMore', 0, 700);
      puts('capMore', 0, [1, 0], 800);
      break;
    case 'mix':
      show('capPicture', 1800);
      takes('capPicture', 1, 800);
      puts('capFits', 1, [1, 1], 1100);
      show('capFits', 700);
      takes('capRusty', 0, 700);
      show('capRusty', 1700, { held: 0, finger: 'turn' });
      puts('capAsIs', 0, [0, 0], 1500);
      break;
  }
  show('capWakes', 2600);
  if (kind === 'spare') show('capSpare', 2200, { finger: { piece: 0 } });
  return steps;
}

/** The film's own units: everything is laid out for this size and scaled to the box it gets. */
export const STAGE = { width: 560, height: 420 } as const;
/** The robot takes the upper part, the bench the lower one. */
export const SCENE_HIGH = 300;

/** The bench takes this much, the tools stand beside it. */
export const BENCH = { left: 14, width: 416, high: 104, top: 8 } as const;

export function demoFrame({ play, held }: DemoStep): RobotsFrame {
  const { belly, robot } = play.task;
  return {
    game: 1,
    robot,
    belly,
    lying: play.order.map((piece) => ({ piece, ...placedOf(play, piece)! })),
    preview: null,
    corner: null,
    wrong: null,
    hint: null,
    hiccups: 0,
    near: null,
    friends: [],
    mood: held === undefined && isDone(play) ? 'awake' : 'sleep',
  };
}

const SUMMARY: Readonly<Record<DemoKind, RobotsMessageKey>> = {
  fit: 'summaryFit',
  turn: 'summaryTurn',
  flip: 'summaryFlip',
  spare: 'summarySpare',
  rust: 'summaryRust',
  mirror: 'summaryMirror',
  two: 'summaryTwo',
  socket: 'summarySocket',
  mix: 'summaryMix',
};

/**
 * A tiny "how to play" film on the game's own flat scene, so a child sees the move instead of
 * reading about it. It plays once by itself and waits on the last picture; the round button pauses
 * it or plays it again, and it holds while it is scrolled out of view. Under calm motion it does
 * not play: the button shows the next still picture.
 */
@Component({
  selector: 'app-robots-demo',
  imports: [FilmCaption, FilmControls, RobotPart, RobotsScene],
  template: `
    <div #film class="film" aria-hidden="true" [attr.data-kind]="kind()" [attr.data-step]="shown()">
      <div class="stage" [style.--k]="scale()">
        <app-robots-scene [frame]="frame()" [width]="stage.width" [height]="sceneHigh" />
        <div class="desk">
          @for (one of bench(); track one.piece) {
            <svg
              class="one"
              [class.held]="one.held"
              [class.gone]="one.inside"
              [attr.viewBox]="one.box"
              [style.left.px]="one.x"
              [style.top.px]="one.y"
              [style.width.px]="one.size"
            >
              <g [appRobotPart]="one.part" [pose]="one.pose" [rusty]="one.rusty" />
            </svg>
          }
          @if (tools().length) {
            @for (tool of tools(); track tool.kind) {
              <span class="tool" [style.left.px]="tool.x">
                <svg viewBox="0 0 32 32">
                  @if (tool.kind === 'turn') {
                    <path d="M25 11a11 11 0 1 0 2 7" />
                    <path class="tip" d="M27.500 4v8.500H19z" />
                  } @else {
                    <path d="M16 4v24" stroke-dasharray="3 4" />
                    <path d="M12 9v14H3z" />
                    <path class="tip" d="M20 9v14h9z" />
                  }
                </svg>
              </span>
            }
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
    <p class="sr-only">{{ t(summary()) }}</p>
  `,
  styleUrl: './robots-demo.css',
})
export class RobotsDemo {
  private readonly i = inject(LocaleService);
  private readonly motion = inject(MotionPreference);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly kind = input.required<DemoKind>();

  protected readonly stage = STAGE;
  protected readonly sceneHigh = SCENE_HIGH;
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
  protected readonly frame = computed(() => demoFrame(this.step()));

  /** The film's box in the page, as a share of the size it is drawn for. */
  protected readonly scale = signal(1);
  private readonly film = viewChild.required<ElementRef<HTMLElement>>('film');

  protected readonly tools = computed(() => {
    const { freedom } = this.step().play.task;
    return (['turn', 'flip'] as const)
      .slice(0, freedom === 'still' ? 0 : freedom === 'turn' ? 1 : 2)
      .map((kind, n) => ({ kind, x: freedom === 'turn' ? 468 : 442 + n * 56 }));
  });
  /** Every part keeps its place on the bench from the first picture to the last. */
  protected readonly bench = computed(() => {
    const { play, held } = this.step();
    const { pieces, freedom } = play.task;
    const { left, width, high, top } = BENCH;
    const reaches = pieces.map(({ part, pose }) => {
      const { width: wide, height: tall } = extentOf(poseCells(part, pose));
      return Math.max(wide, tall);
    });
    const room = freedom === 'still' ? STAGE.width - left * 2 : width;
    const { slots, cell } = benchLayout(room, high, reaches, { edge: 0 });
    return slots.map(({ x, y, size }, piece) => {
      const reach = size / cell;
      return {
        piece,
        ...pieces[piece]!,
        pose: play.poses[piece]!,
        inside: !!play.at[piece],
        held: piece === held,
        x: x + left,
        y: y + top,
        size,
        box: `${-reach / 2} ${-reach / 2} ${reach} ${reach}`,
      };
    });
  });
  protected readonly finger = computed(() => {
    const { finger, play } = this.step();
    const place = (x: number, y: number) => `${x - 18}px ${y}px`;
    if (!finger) return place(530, STAGE.height + 40);
    if (finger === 'turn' || finger === 'flip') {
      const { x } = this.tools().find(({ kind }) => kind === finger)!;
      return place(x + 25, SCENE_HIGH + 66);
    }
    if ('piece' in finger) {
      const { x, y, size } = this.bench()[finger.piece]!;
      return place(x + size / 2, SCENE_HIGH + y + size / 2);
    }
    const { left, top, cell } = robotLayout(STAGE.width, SCENE_HIGH, play.task.belly);
    const [x, y] = finger.cell;
    return place(left + (x + 0.5) * cell, top + (y + 0.5) * cell);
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

  /** What happens under one caption is one dot, however much happens. */
  protected shot(step: number) {
    const steps = this.steps();
    return steps.filter(({ caption }, n) => n && n <= step && caption !== steps[n - 1]!.caption)
      .length;
  }
  protected t(key: RobotsMessageKey) {
    return robotsText(this.i.locale(), key);
  }

  /** Pauses or plays the film; under calm motion, shows the next still (and starts over). */
  protected toggle() {
    if (this.calm()) this.still.update((step) => (step + 1) % this.steps().length);
    else this.player.toggle();
  }
}
