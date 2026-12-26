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
import { MazePiece } from './maze-art';
import {
  catIn,
  cellOf,
  DOWN,
  type Gate,
  gatesOf,
  LEFT,
  type Maze,
  push,
  reach,
  RIGHT,
  sameGate,
  standsAt,
  UP,
  walkTo,
  wayTo,
} from './maze-board';
import { climbs, type FrameBook, type MazeFrame, walkSeconds } from './maze-frame';
import { nearest } from './maze-game';
import { gateAt, layoutFor } from './maze-layout';
import { mazeText, type MazeMessageKey } from './maze-messages';
import { MazeScene } from './maze-scene';
import type { MazeStage } from './maze-stages';

/**
 * The films: one push, a loose piece that has to be turned, and taking turns with the hare. Then
 * the levels with something of their own: two books, the cat, the secret passage, the hare as a
 * helper, three books, and one book for both.
 */
export type DemoKind = 'round' | 'loose' | 'match' | 'two' | 'cat' | 'hatch' | 'both' | 'three' | 'same'; // prettier-ignore
export function demoOf(stage: MazeStage): DemoKind {
  if (stage.kind === 'match') return stage.same ? 'same' : 'match';
  const { plan, together } = stage;
  if (together) return together;
  return plan.cat ? 'cat' : plan.doors ? 'hatch' : plan.spare ? 'loose' : 'round';
}

/** One picture of a film. */
export interface DemoStep {
  readonly caption: MazeMessageKey;
  readonly ms: number;
  readonly maze: Maze;
  readonly books: readonly FrameBook[];
  /** The finger is on this arrow, or on the loose piece. */
  readonly finger?: Gate | 'loose';
  readonly turn?: number;
  /** The last push: nothing slides in the first picture. */
  readonly push?: { readonly n: number; readonly gate: Gate };
  readonly walk?: MazeFrame['walk'];
  /** The ways of the mole and of its book glow. */
  readonly glow?: boolean;
  readonly mood?: MazeFrame['mood'];
}

const FLOOR = [
  RIGHT | DOWN, LEFT | RIGHT, DOWN | LEFT,
  LEFT | RIGHT, UP | DOWN, RIGHT | DOWN,
  UP | RIGHT, LEFT | RIGHT | UP, LEFT | UP,
]; // prettier-ignore
/** Every sign says where the ways of a piece lead. */
const SIGNS: Readonly<Record<string, number>> = {
  '│': UP | DOWN, '─': LEFT | RIGHT, '└': UP | RIGHT, '┌': RIGHT | DOWN, '┐': DOWN | LEFT, '┘': UP | LEFT, '├': UP | RIGHT | DOWN, '┤': UP | DOWN | LEFT, '┬': LEFT | RIGHT | DOWN, '┴': LEFT | RIGHT | UP,
}; // prettier-ignore
interface Drawn {
  readonly floor: string;
  readonly pushes: readonly Gate[];
  /** Where the books lie: the mole's, but in `both` the second one is the hare's. */
  readonly books: readonly number[];
  readonly rows?: readonly number[];
  readonly cat?: number;
  readonly doors?: readonly [number, number];
}
type Special = Exclude<DemoKind, 'round' | 'loose' | 'match'>;
const gate = (lie: Gate['lie'], way: Gate['way']): Gate => ({ lie, line: 1, way });
const DRAWN: Readonly<Record<Special, Drawn>> = {
  two: { floor: '┬┤┤─┘│┴─┴', pushes: [gate('col', 1)], books: [2, 8] },
  cat: { floor: '─┤─┐└└└┬┴', pushes: [gate('col', 1)], books: [8], rows: [1, 2], cat: 3 },
  hatch: { floor: '──│└┬└──┘', pushes: [gate('col', -1)], books: [8], doors: [4, 6] },
  both: { floor: '├││┘├┌├├┤', pushes: [gate('row', -1)], books: [6, 8] },
  three: { floor: '┬└─│┴─┌┬┴', pushes: [gate('col', 1), gate('row', 1)], books: [2, 6, 8] },
  same: { floor: '││┘┬└┐┐└│', pushes: [gate('row', -1)], books: [7] },
};
const isSpecial = (kind: DemoKind): kind is Special => kind in DRAWN;
const KINDS = [1, 4, 6] as const;

/** The mole at the back on the left, the hare on the right; their books lie in front of them. */
export function demoMaze(kind: DemoKind): Maze {
  if (isSpecial(kind)) {
    const { floor, rows = [1], cat, doors } = DRAWN[kind];
    return {
      size: 3,
      tiles: [...floor].map((sign, id) => ({ id, open: SIGNS[sign]! })),
      spare: null,
      rows,
      cols: [1],
      at: kind === 'both' || kind === 'same' ? [0, 2] : [0],
      ...(cat === undefined ? {} : { cat }),
      ...(doors ? { doors } : {}),
    };
  }
  return {
    size: 3,
    // Against the hare there is no way along the back, so each of them needs a push.
    tiles: FLOOR.map((open, id) => ({ id, open: kind === 'match' && id === 1 ? UP | DOWN : open })),
    spare: kind === 'round' ? null : { id: 9, open: LEFT | RIGHT },
    rows: [1],
    cols: [1],
    at: kind === 'match' ? [0, 2] : [0],
  };
}
const MINE: FrameBook = { tile: 6, kind: 1, who: 0 };
const THEIRS: FrameBook = { tile: 8, kind: 4, who: 1 };
const [RIGHTWARDS, LEFTWARDS] = [1, -1].map((way) => ({ lie: 'row', line: 1, way }) as Gate) as [Gate, Gate]; // prettier-ignore

/** What the film of a special level says before the first push, and while a way opens. */
const TOLD: Readonly<Record<Special, { readonly first: readonly MazeMessageKey[]; readonly push: readonly MazeMessageKey[]; readonly open: MazeMessageKey }>> = {
  two: { first: ['capTwo'], push: ['capOnePush'], open: 'capBoth' },
  cat: { first: ['capWant'], push: ['capOther'], open: 'capWay' },
  hatch: { first: ['capWant', 'capHatch'], push: ['capPush'], open: 'capWay' },
  both: { first: ['capPals'], push: ['capOnePush'], open: 'capBoth' },
  three: { first: ['capThree'], push: ['capFirst', 'capRest'], open: 'capWay' },
  same: { first: ['capSame'], push: ['capOnce'], open: 'capWay' },
}; // prettier-ignore
function specialSteps(kind: Special): readonly DemoStep[] {
  const { pushes, books: tiles, doors } = DRAWN[kind];
  const { first, push: said, open } = TOLD[kind];
  let maze = demoMaze(kind);
  let books = tiles.map((tile, n): FrameBook => ({ tile, kind: KINDS[n]!, who: kind === 'both' && n ? 1 : 0, ...(kind === 'same' ? { shared: true } : {}) })); // prettier-ignore
  const steps: DemoStep[] = first.map((caption) => ({ caption, ms: 2100, maze, books }));
  if (kind === 'cat') {
    const hers = gate('row', -1);
    steps.push({ caption: 'capCat', ms: 1900, maze, books });
    steps.push({ caption: 'capNoCat', ms: 2000, maze, books, finger: hers });
  }
  let walks = 0;
  pushes.forEach((at, n) => {
    steps.push({ ...steps.at(-1)!, caption: said[n]!, ms: 1200, maze, books, finger: at });
    maze = push(maze, at);
    const slid = { n: n + 1, gate: at };
    steps.push({ caption: said[n]!, ms: 900, maze, books, push: slid, finger: at });
    if (n < 1) steps.push({ caption: open, ms: 1400, maze, books, push: slid, glow: true });
    for (let next = nearest(maze, books); next; next = nearest(maze, books)) {
      const { book, cell } = next;
      const { who } = book;
      const cells = climbs(maze.size, wayTo(maze, standsAt(maze, who), cell)!);
      const caption = kind === 'same' ? 'capQuick' : doors ? 'capUp' : books.length > 1 ? steps.at(-1)!.caption : 'capFound'; // prettier-ignore
      maze = walkTo(maze, who, cell);
      const long = walkSeconds(cells.length) * 1000 + 80;
      if (doors) {
        // The picture stays; only the words change on the way.
        const walk = { n: ++walks, who, cells };
        steps.push({ caption: 'capDown', ms: 700, maze, books, push: slid, walk });
        steps.push({ caption, ms: long - 700, maze, books, push: slid, walk });
      } else steps.push({ caption, ms: long, maze, books, push: slid, walk: { n: ++walks, who, cells } }); // prettier-ignore
      const last = books.length < 2;
      steps.push({ caption: last && !doors && kind !== 'same' ? 'capFound' : caption, ms: last ? 2300 : 700, maze, books, push: slid, walk: { n: walks, who, cells: [] }, mood: 'found' }); // prettier-ignore
      if (last) break;
      books = books.filter((one) => one !== book);
    }
  });
  return steps;
}
export function demoSteps(kind: DemoKind): readonly DemoStep[] {
  if (isSpecial(kind)) return specialSteps(kind);
  const maze = demoMaze(kind);
  const books = kind === 'match' ? [MINE, THEIRS] : [MINE];
  const turn = kind === 'loose' ? 1 : 0;
  const gate = kind === 'loose' ? RIGHTWARDS : LEFTWARDS;
  const open = push(maze, gate, turn);
  const slid = { n: 1, gate };
  const goal = cellOf(open, MINE.tile);
  const cells = wayTo(open, standsAt(open, 0), goal)!;
  const there = walkTo(open, 0, goal);
  const walk = { n: 1, who: 0, cells };
  const stands = { n: 1, who: 0, cells: [] };
  if (kind === 'match') {
    const next = push(there, LEFTWARDS, 1);
    const last = { n: 2, gate: LEFTWARDS };
    const hers = cellOf(next, THEIRS.tile);
    const way = wayTo(next, standsAt(next, 1), hers)!;
    const done = walkTo(next, 1, hers);
    const rest = [THEIRS];
    return [
      { caption: 'capHare', ms: 2300, maze, books },
      { caption: 'capOnce', ms: 1000, maze, books, finger: gate },
      { caption: 'capOnce', ms: 1200, maze: open, books, push: slid },
      { caption: 'capThen', ms: 1000, maze: there, books, push: slid, walk },
      { caption: 'capFound', ms: 1500, maze: there, books, push: slid, walk: stands, mood: 'found' }, // prettier-ignore
      {
        caption: 'capHares',
        ms: 1300,
        maze: there,
        books: rest,
        push: slid,
        walk: stands,
        turn: 1,
      },
      { caption: 'capHares', ms: 1100, maze: next, books: rest, push: last, walk: stands },
      { caption: 'capHares', ms: 900, maze: done, books: rest, push: last, walk: { n: 2, who: 1, cells: way } }, // prettier-ignore
      { caption: 'capHares', ms: 2000, maze: done, books: rest, push: last, walk: { n: 2, who: 1, cells: [] }, mood: 'found' }, // prettier-ignore
    ];
  }
  const first: readonly DemoStep[] =
    kind === 'loose'
      ? [
          { caption: 'capLoose', ms: 1700, maze, books },
          { caption: 'capTurn', ms: 900, maze, books, finger: 'loose' },
          { caption: 'capTurn', ms: 1100, maze, books, finger: 'loose', turn },
          { caption: 'capIn', ms: 1100, maze, books, finger: gate, turn },
        ]
      : [{ caption: 'capPush', ms: 1400, maze, books, finger: gate }];
  return [
    { caption: 'capWant', ms: 1900, maze, books },
    { caption: 'capWall', ms: 1900, maze, books, glow: true },
    ...first,
    { caption: 'capSlide', ms: 1500, maze: open, books, finger: gate, push: slid },
    { caption: 'capWay', ms: 1500, maze: open, books, push: slid, glow: true },
    { caption: 'capFound', ms: 700, maze: there, books, push: slid, walk },
    { caption: 'capFound', ms: 2400, maze: there, books, push: slid, walk: stands, mood: 'found' },
  ];
}
/** The film's own units: everything is laid out for this size and scaled to the box it gets. */
export const STAGE = { width: 400, height: 278 } as const;
const LAYOUT = layoutFor(STAGE.width, STAGE.height, 3);

export function demoFrame({ maze, books, push: last, walk, glow, mood }: DemoStep): MazeFrame {
  const ids = (from: readonly number[]) =>
    glow ? from.flatMap((cell) => reach(maze, cell)).map((cell) => maze.tiles[cell]!.id) : [];
  return {
    number: 0,
    size: maze.size,
    tiles: maze.tiles,
    gates: gatesOf(maze),
    push: last ?? null,
    at: maze.at,
    walk: walk ?? { n: 0, who: 0, cells: [] },
    books,
    ...(maze.cat === undefined ? {} : { cat: maze.cat }),
    doors: maze.doors ?? [],
    near: ids(maze.at.map((_, who) => standsAt(maze, who))),
    far: ids(books.map(({ tile }) => cellOf(maze, tile))),
    line: null,
    light: null,
    dark: false,
    noes: 0,
    mood: mood ?? 'play',
  };
}

const SUMMARY: Readonly<Record<DemoKind, MazeMessageKey>> = {
  round: 'summaryRound',
  loose: 'summaryLoose',
  match: 'summaryMatch',
  two: 'summaryTwo',
  cat: 'summaryCat',
  hatch: 'summaryDoor',
  both: 'summaryBoth',
  three: 'summaryThree',
  same: 'summarySame',
};

/**
 * A tiny "how to play" film on the game's own flat scene, so a child sees the move instead of
 * reading about it. It plays once by itself and waits on the last picture; the round button pauses
 * it or plays it again, and it holds while it is scrolled out of view. Under calm motion it does
 * not play: the button shows the next still picture.
 */
@Component({
  selector: 'app-maze-demo',
  imports: [FilmCaption, FilmControls, MazePiece, MazeScene],
  template: `
    <div #film class="film" aria-hidden="true" [attr.data-kind]="kind()" [attr.data-step]="shown()">
      <div class="stage" [style.--k]="scale()">
        <app-maze-scene [frame]="frame()" [width]="stage.width" [height]="stage.height" />
        @for (arrow of arrows(); track $index) {
          <span
            class="arrow"
            [class.pressed]="arrow.pressed"
            [class.shut]="arrow.shut"
            [style.translate]="arrow.at"
            [style.rotate.deg]="arrow.turn"
          >
            <svg viewBox="0 0 24 24">
              <path
                [attr.d]="arrow.shut ? 'M4 11h7l-7 9h7M14 4h6l-6 7h6' : 'M4 12h15M13 6l6 6-6 6'"
              />
            </svg>
          </span>
        }
        @if (step().maze.spare; as spare) {
          <div class="loose">
            <app-maze-piece [open]="spare.open" [turn]="step().turn ?? 0" />
          </div>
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
  styleUrl: './maze-demo.css',
})
export class MazeDemo {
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
  protected readonly frame = computed(() => demoFrame(this.step()));

  /** The film's box in the page, as a share of the size it is drawn for. */
  protected readonly scale = signal(1);
  private readonly film = viewChild.required<ElementRef<HTMLElement>>('film');

  protected readonly finger = computed(() => {
    const { finger } = this.step();
    if (!finger) return `372px ${STAGE.height + 30}px`;
    if (finger === 'loose') return `40px ${STAGE.height - 46}px`;
    const { x, y } = gateAt(LAYOUT, finger);
    return `${x - 8}px ${y - 1}px`;
  });
  protected readonly arrows = computed(() => {
    const { maze, finger } = this.step();
    return gatesOf(maze).map((gate) => {
      const { x, y } = gateAt(LAYOUT, gate);
      const back = gate.way > 0 ? 0 : 180;
      return {
        at: `${x}px ${y}px`,
        shut: catIn(maze, gate),
        turn: catIn(maze, gate) ? 0 : gate.lie === 'row' ? back : back + 90,
        pressed: !!finger && finger !== 'loose' && sameGate(finger, gate),
      };
    });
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

  protected t(key: MazeMessageKey) {
    return mazeText(this.i.locale(), key);
  }

  /** Pauses or plays the film; under calm motion, shows the next still (and starts over). */
  protected toggle() {
    if (this.calm()) this.still.update((step) => (step + 1) % this.steps().length);
    else this.player.toggle();
  }
}
