import type { Level } from '../../core/catalog';
import type { MessageKey } from '../../core/messages';
import {
  BIG_WINDOWS,
  BUILD_TOWERS,
  COUNT_TOWERS,
  FACE_TOWERS,
  FIRST_OUTLINES,
  FIRST_WINDOWS,
  FLIP_OUTLINES,
  LAKE_WINDOWS,
  Outline,
  outlineSolution,
  PAIR_WINDOWS,
  SEVEN_OUTLINES,
  TURN_OUTLINES,
  VIEW_TOWERS,
} from './glass-designs';
import {
  cubeCount,
  distinctPoses,
  flipPose,
  GlassGrid,
  isGiven,
  isSymmetric,
  MirrorLine,
  MirrorWindow,
  paintCells,
  pictureKey,
  Pose,
  shapeOf,
  stackPicture,
  symmetryLines,
  Tower,
  TowerPicture,
  towerView,
  turnTower,
  ViewSide,
  visibleCubes,
  windowColours,
} from './glass-shapes';
import { pick, shuffle, type Random } from '../../core/random';
// Re-exported for branches opened before core/random existed; import from core/random instead.
export { shuffle, type Random } from '../../core/random';

/** One window or tower of a commission. */
export type Task =
  /** Glaze the other side of the mirror line, then fire it. */
  | { readonly kind: 'mirror'; readonly window: MirrorWindow }
  /** Three windows with the same line: which one is the same on both sides? */
  | {
      readonly kind: 'spot';
      readonly line: MirrorLine;
      readonly windows: readonly GlassGrid[];
      readonly answer: number;
    }
  /** One window: where does its mirror line run? */
  | {
      readonly kind: 'line';
      readonly window: GlassGrid;
      readonly options: readonly MirrorLine[];
      readonly answer: MirrorLine;
    }
  /** Fill the outline with glass pieces; `poses` is how each piece lies in the tray at first. */
  | {
      readonly kind: 'pieces';
      readonly outline: Outline;
      readonly poses: readonly Pose[];
      /** Whether the child names a piece's shape once the window is full. */
      readonly name: boolean;
    }
  /** How many cubes make the tower? */
  | {
      readonly kind: 'count';
      readonly tower: Tower;
      readonly choices: readonly number[];
    }
  /**
   * Build the tower on the plate: from its numbered plan, or from a picture of its front and its
   * side, where any tower that looks the same from both is right.
   */
  | { readonly kind: 'build'; readonly tower: Tower; readonly from: BuildFrom }
  /** Which picture shows the tower from above, the front or the side? */
  | {
      readonly kind: 'view';
      readonly tower: Tower;
      readonly side: ViewSide;
      readonly choices: readonly TowerPicture[];
      readonly answer: number;
    };

export type BuildFrom = 'plan' | 'views';
export type TaskKind = Task['kind'];
export type GlassTopic = 'mirror' | 'pieces' | 'towers' | 'master';

export interface GlassStage {
  readonly stage: number;
  readonly topic: GlassTopic;
  /** The topic the level sits in on the games hub. */
  readonly group: MessageKey;
  /** The little picture on the level card. */
  readonly example: string;
  /** Windows and towers in the commission, the showpiece last. */
  readonly length: number;
  /** Stars the commission needs to count as mastered. */
  readonly masteryStars: 2 | 3;
  readonly plan: (random: Random) => Task[];
}

/** Three first-try windows in a row make the next one rainbow glass. */
export const RAINBOW_STREAK = 3;

export function int(random: Random, from: number, to: number) {
  return from + Math.floor(random() * (to - from + 1));
}

// ---- Mirror tasks -----------------------------------------------------------------------------

const mirror = (window: MirrorWindow): Task => ({ kind: 'mirror', window });

/** The same window with one cell changed on the side the child would glaze, so it is lopsided. */
export function breakWindow(window: MirrorWindow, random: Random, avoid = -1): GlassGrid {
  const cells = paintCells(window).filter((index) => index !== avoid);
  const colours = windowColours(window);
  for (let tries = 0; tries < 20; tries++) {
    const index = pick(random, cells);
    const next = [...window.cells];
    next[index] = next[index] ? 0 : pick(random, colours);
    const grid = { w: window.w, h: window.h, cells: next };
    if (!isSymmetric(grid, window.line)) return grid;
  }
  // Every window has a cell that breaks it; fall back to emptying the first filled one.
  const index = cells.find((i) => window.cells[i] > 0) ?? cells[0];
  const next = [...window.cells];
  next[index] = next[index] ? 0 : (colours[0] ?? 1);
  return { w: window.w, h: window.h, cells: next };
}

/** Three windows with the same line, exactly one of them symmetric. */
export function spotTask(window: MirrorWindow, random: Random): Task {
  const first = breakWindow(window, random);
  const changed = first.cells.findIndex((cell, index) => cell !== window.cells[index]);
  const second = breakWindow(window, random, changed);
  const answer = int(random, 0, 2);
  const broken = [first, second];
  const windows = [0, 1, 2].map((slot) =>
    slot === answer
      ? { w: window.w, h: window.h, cells: window.cells }
      : broken[slot < answer ? slot : slot - 1],
  );
  return { kind: 'spot', line: window.line, windows, answer };
}

/** The lines a window could have: across, down, and corner to corner on a square window. */
export const lineOptions = (grid: GlassGrid): MirrorLine[] =>
  grid.w === grid.h ? ['vertical', 'horizontal', 'diagonal'] : ['vertical', 'horizontal'];

/** Windows symmetric about exactly one of the lines a child can pick for them. */
export const LINE_WINDOWS: readonly MirrorWindow[] = [
  ...FIRST_WINDOWS,
  ...PAIR_WINDOWS,
  ...LAKE_WINDOWS,
  ...BIG_WINDOWS,
].filter((window) => symmetryLines(window).length === 1);

export function lineTask(window: MirrorWindow): Task {
  return {
    kind: 'line',
    window: { w: window.w, h: window.h, cells: window.cells },
    options: lineOptions(window),
    answer: window.line,
  };
}

// ---- Piece tasks ------------------------------------------------------------------------------

type Turning = 'none' | 'turn' | 'flip' | 'any';

/** How each piece lies in the tray: as it fits, turned, flipped over, or anyhow. */
export function trayPoses(outline: Outline, turning: Turning, random: Random): Pose[] {
  return outlineSolution(outline).map((placement) => {
    const fit = placement.pose;
    if (turning === 'none') return fit;
    if (turning === 'any') return pick(random, distinctPoses(placement.kind));
    const start = turning === 'flip' ? flipPose(fit) : fit;
    const looks = (pose: Pose) => JSON.stringify(shapeOf(placement.kind, pose));
    const turned = [1, 2, 3]
      .map((n) => ({ turn: (start.turn + n) % 4, flip: start.flip }))
      .filter((pose) => looks(pose) !== looks(fit));
    // A square looks the same however it lies; it simply stays as it is.
    return turned.length ? pick(random, turned) : start;
  });
}

/** The fitted pieces' order in the tray matches the outline's `kinds` via its solution. */
export function piecesTask(outline: Outline, turning: Turning, random: Random, name = false): Task {
  return { kind: 'pieces', outline, poses: trayPoses(outline, turning, random), name };
}

// ---- Tower tasks ------------------------------------------------------------------------------

/** The answer and three near misses, smallest first: one may be the cubes you can see. */
export function countChoices(tower: Tower, random: Random): number[] {
  const n = cubeCount(tower);
  const seen = visibleCubes(tower);
  const near = shuffle(
    random,
    [n - 2, n - 1, n + 1, n + 2].filter((m) => m > 0 && m !== seen),
  );
  const wrong = [...(seen !== n ? [seen] : []), ...near].slice(0, 3);
  return [n, ...wrong].sort((a, b) => a - b);
}

/** Pictures that look like a view of the tower but are not this one. */
function lookAlikes(tower: Tower, side: ViewSide, random: Random): TowerPicture[] {
  const right = towerView(tower, side);
  const turned = turnTower(tower);
  const candidates: TowerPicture[] = [];
  const asSide = (picture: TowerPicture): TowerPicture => ({ ...picture, side });
  if (side === 'top') {
    candidates.push(asSide(towerView(turned, 'top')));
    candidates.push({ ...right, cells: mirrorRows(right) });
    const cells = [...right.cells];
    const empty = cells.findIndex((cell) => !cell);
    if (empty >= 0) cells[empty] = 1;
    else cells[int(random, 0, cells.length - 1)] = 0;
    candidates.push({ ...right, cells });
  } else {
    const other: ViewSide = side === 'front' ? 'side' : 'front';
    candidates.push(asSide(towerView(tower, other)));
    candidates.push({ ...right, cells: mirrorRows(right) });
    const stacks = columnHeights(right);
    const bump = int(random, 0, stacks.length - 1);
    candidates.push(
      stackPicture(
        side,
        stacks.map((h, i) => (i === bump ? (h > 1 && random() < 0.5 ? h - 1 : h + 1) : h)),
      ),
    );
    candidates.push(asSide(towerView(turned, side)));
  }
  const seen = new Set([pictureKey(right)]);
  return shuffle(random, candidates).filter((picture) => {
    const key = pictureKey(picture);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

const mirrorRows = (picture: TowerPicture) =>
  picture.cells.map(
    (_, index) =>
      picture.cells[
        Math.floor(index / picture.w) * picture.w + (picture.w - 1 - (index % picture.w))
      ],
  );

const columnHeights = (picture: TowerPicture) =>
  Array.from({ length: picture.w }, (_, x) => {
    let h = 0;
    for (let row = 0; row < picture.h; row++) if (picture.cells[row * picture.w + x]) h++;
    return h;
  });

/** Which of the two pictures a built tower does not match yet; empty when it matches both. */
export function viewMismatches(goal: Tower, heights: readonly number[]): ('front' | 'side')[] {
  const built = { ...goal, heights };
  return (['front', 'side'] as const).filter(
    (side) => pictureKey(towerView(built, side)) !== pictureKey(towerView(goal, side)),
  );
}

/** Whether the tower on the plate is the one asked for. */
export function towerDone(task: Extract<Task, { kind: 'build' }>, heights: readonly number[]) {
  return task.from === 'views'
    ? viewMismatches(task.tower, heights).length === 0
    : task.tower.heights.every((h, i) => h === heights[i]);
}

export function viewTask(tower: Tower, side: ViewSide, random: Random): Task {
  const wrong = lookAlikes(tower, side, random).slice(0, 2);
  const answer = int(random, 0, wrong.length);
  const choices = [...wrong];
  choices.splice(answer, 0, towerView(tower, side));
  return { kind: 'view', tower, side, choices, answer };
}

// ---- The levels, easiest first (ids never change; glass-13 came later and sits at 11) ------------------------------------------------------------------------

/** Takes `count` items, easiest first, from a pool sorted by size, with a little variety. */
function climb<T>(random: Random, pool: readonly T[], count: number): T[] {
  const picks: T[] = [];
  const step = pool.length / count;
  for (let i = 0; i < count; i++) {
    const from = Math.floor(i * step);
    const to = Math.max(from, Math.floor((i + 1) * step) - 1);
    picks.push(pool[int(random, from, to)]);
  }
  return picks;
}

const byGiven = (lines: readonly MirrorLine[]) =>
  BIG_WINDOWS.filter((window) => lines.includes(window.line));

export const glassStages: readonly GlassStage[] = [
  {
    stage: 1,
    topic: 'mirror',
    group: 'glassMirrorTopic',
    example: '◧ | ◨',
    length: 6,
    masteryStars: 2,
    plan: (random) => [
      ...shuffle(random, FIRST_WINDOWS).slice(0, 3).map(mirror),
      ...shuffle(random, PAIR_WINDOWS).slice(0, 2).map(mirror),
      mirror(pick(random, byGiven(['vertical']))),
    ],
  },
  {
    stage: 2,
    topic: 'mirror',
    group: 'glassMirrorTopic',
    example: '⬒ ⬓',
    length: 6,
    masteryStars: 2,
    plan: (random) => [
      ...shuffle(random, LAKE_WINDOWS).slice(0, 5).map(mirror),
      mirror(pick(random, byGiven(['horizontal']))),
    ],
  },
  {
    stage: 3,
    topic: 'mirror',
    group: 'glassMirrorTopic',
    example: '◧◨ ?',
    length: 6,
    masteryStars: 2,
    plan: (random) => {
      const spots = shuffle(random, [...FIRST_WINDOWS, ...PAIR_WINDOWS, ...LAKE_WINDOWS]);
      const lines = shuffle(
        random,
        LINE_WINDOWS.filter((w) => w.w <= 6),
      );
      return [
        spotTask(spots[0], random),
        lineTask(lines[0]),
        spotTask(spots[1], random),
        lineTask(lines[1]),
        spotTask(spots[2], random),
        mirror(pick(random, [...PAIR_WINDOWS, ...LAKE_WINDOWS])),
      ];
    },
  },
  {
    stage: 4,
    topic: 'mirror',
    group: 'glassMirrorTopic',
    example: '◩ ⟋ ◪',
    length: 6,
    masteryStars: 2,
    plan: (random) => {
      const v = shuffle(random, byGiven(['vertical']));
      const h = shuffle(random, byGiven(['horizontal']));
      const d = shuffle(random, byGiven(['diagonal']));
      return [v[0], h[0], d[0], v[1], h[1], d[1]].map(mirror);
    },
  },
  {
    stage: 5,
    topic: 'pieces',
    group: 'glassPiecesTopic',
    example: '△ + □',
    length: 6,
    masteryStars: 2,
    plan: (random) => [
      ...shuffle(random, FIRST_OUTLINES)
        .slice(0, 5)
        .map((outline) => piecesTask(outline, 'none', random)),
      piecesTask(pick(random, TURN_OUTLINES.slice(0, 2)), 'none', random),
    ],
  },
  {
    stage: 6,
    topic: 'pieces',
    group: 'glassPiecesTopic',
    example: '◺ ↻ ◸',
    length: 5,
    masteryStars: 2,
    plan: (random) => {
      const pool = shuffle(random, TURN_OUTLINES);
      const big = pool.find((outline) => outline.kinds.length === 5)!;
      const rest = pool.filter((outline) => outline !== big).slice(0, 4);
      return [...rest, big].map((outline) => piecesTask(outline, 'turn', random));
    },
  },
  {
    stage: 7,
    topic: 'pieces',
    group: 'glassPiecesTopic',
    example: '▱ ⇋ ▱',
    length: 5,
    masteryStars: 2,
    plan: (random) => {
      const pool = shuffle(random, FLIP_OUTLINES);
      const big = pool.find((outline) => outline.kinds.length === 5)!;
      const rest = pool.filter((outline) => outline !== big).slice(0, 4);
      return [...rest, big].map((outline) => piecesTask(outline, 'flip', random, true));
    },
  },
  {
    stage: 8,
    topic: 'pieces',
    group: 'glassPiecesTopic',
    example: '7 ◺ ▱ □',
    // Two windows and a showpiece: a seven-piece window takes a child about a minute and a half
    // (see glass-balance.spec.ts), so four ran well past four minutes.
    length: 3,
    masteryStars: 2,
    plan: (random) =>
      shuffle(random, SEVEN_OUTLINES)
        .slice(0, 3)
        .map((outline, index) => piecesTask(outline, index === 0 ? 'turn' : 'any', random)),
  },
  {
    stage: 9,
    topic: 'towers',
    group: 'glassTowerTopic',
    example: '3 + 2 + 1 = 6',
    length: 6,
    masteryStars: 2,
    plan: (random) =>
      climb(random, COUNT_TOWERS, 6).map((tower) => ({
        kind: 'count',
        tower,
        choices: countChoices(tower, random),
      })),
  },
  {
    stage: 10,
    topic: 'towers',
    group: 'glassTowerTopic',
    example: '2 1 / 1 0',
    length: 6,
    masteryStars: 2,
    plan: (random) =>
      climb(random, BUILD_TOWERS, 6).map((tower) => ({ kind: 'build', tower, from: 'plan' })),
  },
  {
    stage: 13,
    topic: 'towers',
    group: 'glassTowerTopic',
    example: '▥ ▤ → ⬚',
    length: 6,
    masteryStars: 2,
    plan: (random) =>
      climb(random, FACE_TOWERS, 6).map((tower) => ({ kind: 'build', tower, from: 'views' })),
  },
  {
    stage: 11,
    topic: 'towers',
    group: 'glassTowerTopic',
    example: '⬚ ⊡ ▥',
    length: 6,
    masteryStars: 2,
    plan: (random) => {
      const sides: ViewSide[] = ['top', 'front', 'side', 'top', 'front', 'side'];
      return climb(random, VIEW_TOWERS, 6).map((tower, index) =>
        viewTask(tower, sides[index], random),
      );
    },
  },
  {
    stage: 12,
    topic: 'master',
    group: 'glassMasterTopic',
    example: '◧ ▱ ⬚',
    length: 6,
    masteryStars: 3,
    plan: (random) => {
      const counted = COUNT_TOWERS[int(random, 7, COUNT_TOWERS.length - 1)];
      const sides: ViewSide[] = ['top', 'front', 'side'];
      return [
        mirror(pick(random, BIG_WINDOWS)),
        random() < 0.5
          ? spotTask(pick(random, PAIR_WINDOWS), random)
          : lineTask(pick(random, LINE_WINDOWS)),
        piecesTask(pick(random, FLIP_OUTLINES), 'any', random, true),
        { kind: 'count', tower: counted, choices: countChoices(counted, random) },
        viewTask(pick(random, VIEW_TOWERS.slice(3)), pick(random, sides), random),
        random() < 0.5
          ? { kind: 'build', tower: pick(random, BUILD_TOWERS.slice(6)), from: 'plan' }
          : { kind: 'build', tower: pick(random, FACE_TOWERS.slice(5)), from: 'views' },
      ];
    },
  },
];

export const TOTAL_STAGES = glassStages.length;

export const glassLevels: readonly Level[] = glassStages.map((stage) => ({
  id: `glass-${stage.stage}`,
  example: stage.example,
  title: `glass${stage.stage}` as MessageKey,
  description: `glass${stage.stage}Help` as MessageKey,
  skills: [stage.topic === 'master' ? 'geometry' : `geometry-${stage.topic}`],
  format: 'glass-workshop',
  group: stage.group,
}));

export function glassStage(id: string | null | undefined): GlassStage | undefined {
  const match = /^glass-(\d{1,2})$/.exec(id ?? '');
  return match ? glassStages.find((stage) => stage.stage === Number(match[1])) : undefined;
}

export function glassPosition(stage: GlassStage): number {
  return glassStages.indexOf(stage) + 1;
}

export function createCommission(stage: GlassStage, random: Random = Math.random): Task[] {
  return stage.plan(random).slice(0, stage.length);
}

// ---- Timer, points and stars ------------------------------------------------------------------

/** How long the kiln stays hot for one window: the bonus is lost when it cools, nothing else. */
export const GLASS_PACES = [
  { id: 'off', label: 'paceOff', base: 0 },
  { id: 'relaxed', label: 'paceRelaxed', base: 90 },
  { id: 'normal', label: 'paceNormal', base: 60 },
  { id: 'fast', label: 'paceFast', base: 40 },
] as const;

export type GlassPace = (typeof GLASS_PACES)[number]['id'];

export function parseGlassPace(value: unknown): GlassPace {
  return GLASS_PACES.find((pace) => pace.id === value)?.id ?? 'off';
}

/** How much work a task is, roughly 1 for a typical one, to size the kiln timer. */
export function taskSize(task: Task): number {
  switch (task.kind) {
    case 'mirror':
      return Math.min(
        1.6,
        0.5 +
          task.window.cells.filter((c, i) => c && !isGiven(task.window, task.window.line, i))
            .length /
            14,
      );
    case 'pieces':
      return 0.5 + task.outline.kinds.length / 6;
    case 'build':
      return 0.6 + cubeCount(task.tower) / 14;
    default:
      return 0.6;
  }
}

export function kilnSeconds(pace: GlassPace, task: Task): number {
  const base = GLASS_PACES.find((item) => item.id === pace)?.base ?? 0;
  return base ? Math.round(base * taskSize(task)) : 0;
}

export const POINTS = { task: 10, firstTry: 10, hot: 15 } as const;

export interface Firing {
  readonly firstTry: boolean;
  /** Finished while the kiln was still hot. */
  readonly hot: boolean;
  readonly rainbow: boolean;
  readonly showpiece: boolean;
}

/** Points for a window: rainbow glass and the showpiece double it, not the heat bonus. */
export function firingPoints(firing: Firing): number {
  const glass =
    (POINTS.task + (firing.firstTry ? POINTS.firstTry : 0)) *
    (firing.showpiece ? 2 : 1) *
    (firing.rainbow ? 2 : 1);
  return glass + (firing.hot ? POINTS.hot : 0);
}

/**
 * Whether a task counts as right first time. Glass pieces may bounce once while a child tries a
 * spot: fitting shapes is trying things.
 */
export function cleanTask(task: Task, slips: number): boolean {
  return slips <= (task.kind === 'pieces' ? 1 : 0);
}

/** Towers a child got wrong that come back once, before the showpiece, at most this many. */
export const MAX_ENCORES = 2;

/**
 * A missed tower to build comes back once before the showpiece, so the child builds it again
 * after the hint instead of only being told. Choices are left out: a second go at the same
 * picture would test memory, not seeing. Returns the new task list and encore marks, or null
 * when nothing comes back. `again[i]` says task `i` is itself an encore.
 */
export function withEncore(
  tasks: readonly Task[],
  again: readonly boolean[],
  index: number,
  firstTry: boolean,
): { tasks: Task[]; again: boolean[] } | null {
  const task = tasks[index];
  const last = tasks.length - 1;
  if (firstTry || task.kind !== 'build' || index >= last || again[index]) return null;
  if (again.filter(Boolean).length >= MAX_ENCORES) return null;
  return {
    tasks: [...tasks.slice(0, last), task, tasks[last]],
    again: [...again.slice(0, last), true, again[last] ?? false],
  };
}

/** Three stars with at most one window that needed another go; two for half of them. */
export function commissionStars(firstTries: number, length: number): 1 | 2 | 3 {
  if (firstTries >= length - 1) return 3;
  return firstTries >= Math.ceil(length / 2) ? 2 : 1;
}

export function isMastered(stage: GlassStage, stars: number): boolean {
  return stars >= stage.masteryStars;
}

/** Who orders the windows: the customer changes with the level. */
export type Customer = 'frog' | 'queen' | 'dragon' | 'owl';
export const CUSTOMERS: readonly Customer[] = ['frog', 'queen', 'dragon', 'owl'];
export const customerFor = (stage: GlassStage): Customer =>
  CUSTOMERS[(stage.stage - 1) % CUSTOMERS.length];
