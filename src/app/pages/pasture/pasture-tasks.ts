import { pick, randomInt, shuffle, type Random } from '../../core/random';
import type { Line, PastureStage, Recipe, Wish } from './pasture-levels';
import {
  allCells,
  boxOf,
  cellAt,
  colOf,
  cornerOnly,
  fenceLength,
  fenceOf,
  hasHole,
  isOne,
  isRectangle,
  isRinged,
  longestRun,
  cuttable,
  doubled,
  grassIn,
  mirrored,
  neighbours,
  nestIn,
  offWall,
  nooksIn,
  partsOf,
  rectCells,
  rowOf,
  RUN,
  shapeKey,
  walkOrder,
  trimmed,
  type Box,
  type Cells,
  type Edges,
  type Grid,
} from './pasture-shapes';

// ---- Orders ------------------------------------------------------------------------------------------

export interface Thing {
  readonly what: 'pond' | 'rock' | 'tree';
  readonly cell: number;
}
/** Everything an order asks for; what is null or empty does not matter. */
export interface Order {
  readonly tiles: number | null;
  readonly fence: number | 'least' | 'most' | null;
  /**
   * `plot`: grass on every patch of earth. `mirror`: the other half of what lies there. `giant`:
   * the meadow in `small` with every side twice as long.
   */
  readonly shape: 'any' | 'rect' | 'plot' | 'mirror' | 'giant';
  readonly small?: { readonly grid: Grid; readonly cells: Cells };
  /** As many tiles as this fence can hold. */
  readonly full?: boolean;
  /** Not this rectangle again: how wide and how high (or turned). */
  readonly not: readonly [number, number] | null;
  /** Grass on every side of the pond. */
  readonly ring: boolean;
  readonly wishes: readonly Wish[];
}
/** The rule a slip leads to. Never a number, never a place. */
export type Help =
  | 'helpEmpty'
  | 'helpGap'
  | 'helpCart'
  | 'helpTiles'
  | 'helpCorner'
  | 'helpApart'
  | 'helpRect'
  | 'helpOther'
  | 'helpRing'
  | 'helpFenceLong'
  | 'helpFenceShort'
  | 'helpLeast'
  | 'helpMost'
  | 'helpRun'
  | 'helpNest'
  | 'helpNook'
  | 'helpOpen'
  | 'helpCountTiles'
  | 'helpRows'
  | 'helpNotFence'
  | 'helpThings'
  | 'helpNotTiles'
  | 'helpWalk'
  | 'helpCorners'
  | 'helpTwoSides'
  | 'helpInner'
  | 'helpMissing'
  | 'helpCutTwo'
  | 'helpOnePart'
  | 'helpCompareTiles'
  | 'helpCompareFence'
  | 'helpPartner'
  | 'helpMirror'
  | 'helpDouble'
  | 'helpHalves'
  | 'helpWall'
  | 'helpLean'
  | 'helpTwice'
  | 'helpSameShape'
  | 'helpShare'
  | 'helpTwoKnown'
  | 'helpRoom';
export interface Option {
  readonly value: number;
  /** Null for the right one. */
  readonly help: Help | null;
}
/** "How many?", with numbers to choose from. */
export interface Ask {
  readonly what: 'tiles' | 'fence' | 'missing' | 'needed' | 'rows';
  readonly options: readonly Option[];
}
interface Ground {
  readonly from: Recipe['kind'];
  readonly grid: Grid;
  readonly things: readonly Thing[];
  /** A stone wall along the back: no fence is needed there. */
  readonly wall?: boolean;
  /** A brook down the middle, the mirror. */
  readonly brook?: Line;
}
/** Lay the grass: tiles go down and up again until the meadow fits the order. */
export interface LayTask extends Ground {
  readonly kind: 'lay';
  readonly order: Order;
  /** Where grass can grow. */
  readonly plot: Cells;
  /** What lies there already. */
  readonly start: Cells;
  /** Grass on the other side of the brook. It belongs to the meadow and stays where it is. */
  readonly given?: Cells;
  /** How many tiles there are in all, on the hill and in the cart; null: as many as you like. */
  readonly stock: number | null;
  /** A tap lays one tile, or rolls out a whole row. */
  readonly brush: 'cell' | 'row';
  /** The fence stands by itself, and the numbers of tiles and pieces run along. */
  readonly counts: boolean;
  /** What the dragon asks when the grass is down. */
  readonly ask: Ask | null;
}
/** Build the fence round a meadow, piece by piece. */
export interface FenceTask extends Ground {
  readonly kind: 'fence';
  readonly cells: Cells;
  readonly ask: Ask;
}
/** Look at a meadow and say how many. */
export interface CountTask extends Ground {
  readonly kind: 'count';
  readonly cells: Cells;
  /** Only the plot is there, no grass yet. */
  readonly bare: boolean;
  readonly cloud: Cells;
  /** All that shows of the meadow while clouds hide the rest; else it is there as a whole. */
  readonly seen?: Cells;
  /** Tiles that are cut from corner to corner. */
  readonly halves?: readonly number[];
  /** The part of the fence that stands already. */
  readonly standing: Edges;
  readonly signs: boolean;
  readonly ask: Ask;
}
/** Two meadows side by side. */
export interface CompareTask extends Ground {
  readonly kind: 'compare';
  readonly left: Cells;
  readonly right: Cells;
  readonly what: 'tiles' | 'fence';
}
export type Task = LayTask | FenceTask | CountTask | CompareTask;
export type Side = 'left' | 'right' | 'same';
export type Answer = number | Side;

export const MOST_TILES = 30;
const BIG: Grid = { cols: 6, rows: 5 };
const SMALL: Grid = { cols: 5, rows: 4 };
/** Few big tiles: every side is a place for a finger. */
const TINY: Grid = { cols: 4, rows: 3 };

export const blockedBy = (things: readonly Thing[]): Cells => things.map(({ cell }) => cell);
export const pondOf = (things: readonly Thing[]): Cells =>
  things.filter(({ what }) => what === 'pond').map(({ cell }) => cell);

/** Where this meadow needs a fence: all round, but not along a wall. */
export function fenceIn({ grid, wall }: Pick<Ground, 'grid' | 'wall'>, cells: Cells): Edges {
  const fence = fenceOf(grid, cells);
  return wall ? offWall(grid, fence) : fence;
}

// ---- Judging -------------------------------------------------------------------------------------------

export function grants(grid: Grid, cells: Cells, wish: Wish): boolean {
  if (wish === 'run') return longestRun(grid, cells).length >= RUN;
  return wish === 'nest' ? nestIn(grid, cells).length > 0 : nooksIn(grid, cells).length > 0;
}
/** The shortest and the longest fence for so many tiles, where there is room enough. */
export const leastFence = (tiles: number): number => 2 * Math.ceil(2 * Math.sqrt(tiles));
/** The most tiles a fence of this length can hold on this ground; at a wall, the wall helps. */
export function mostTiles({ cols, rows }: Grid, fence: number, wall = false): number {
  let most = 0;
  for (let wide = 1; wide <= cols; wide++)
    for (let high = 1; high <= rows; high++)
      if ((wall ? wide : 2 * wide) + 2 * high === fence) most = Math.max(most, wide * high);
  return most;
}
export const mostFence = (tiles: number): number => 2 * tiles + 2;

const WISH_HELP: Readonly<Record<Wish, Help>> = {
  run: 'helpRun',
  nest: 'helpNest',
  nook: 'helpNook',
};

/** What is still wrong with a meadow, the simplest thing first; null when it fits the order. */
export function judge(task: LayTask, cells: Cells): Help | null {
  const { grid, order, plot, things, stock } = task;
  if (!cells.length) return 'helpEmpty';
  if (order.shape === 'mirror') {
    const want = mirrored(grid, task.given ?? [], task.brook ?? 'up');
    if (cells.some((cell) => !want.includes(cell))) return 'helpMirror';
    return cells.length < want.length ? 'helpPartner' : null;
  }
  if (order.shape === 'plot') return cells.length < plot.length ? 'helpGap' : null;
  // Tiles left in the cart: not finished, which is no slip.
  if (stock !== null && order.tiles === stock && cells.length < stock) return 'helpCart';
  const big = order.shape === 'giant';
  if (!big && order.tiles !== null && cells.length !== order.tiles) return 'helpTiles';
  if (!isOne(grid, cells)) return cornerOnly(grid, cells) ? 'helpCorner' : 'helpApart';
  if (big && order.small) {
    const want = doubled(order.small.grid, order.small.cells);
    if (shapeKey(want.grid, want.cells) === shapeKey(grid, cells)) return null;
    const sides = (on: Grid, of: Cells) => {
      const { wide, high } = boxOf(on, of);
      return `${Math.max(wide, high)}x${Math.min(wide, high)}`;
    };
    return sides(want.grid, want.cells) === sides(grid, cells) ? 'helpSameShape' : 'helpTwice';
  }
  if (order.shape === 'rect' && !isRectangle(grid, cells)) return 'helpRect';
  if (order.not) {
    const { wide, high } = boxOf(grid, cells);
    const [a, b] = order.not;
    if ((wide === a && high === b) || (wide === b && high === a)) return 'helpOther';
  }
  if (order.ring && !isRinged(grid, cells, pondOf(things))) return 'helpRing';
  const fence = fenceIn(task, cells).length;
  if (typeof order.fence === 'number' && fence !== order.fence)
    return fence < order.fence ? 'helpFenceShort' : task.wall ? 'helpLean' : 'helpFenceLong';
  if (order.fence === 'least' && fence > leastFence(cells.length)) return 'helpLeast';
  if (order.fence === 'most' && fence < mostFence(cells.length)) return 'helpMost';
  if (order.full && cells.length < mostTiles(grid, fence, task.wall)) return 'helpRoom';
  const missing = order.wishes.find((wish) => !grants(grid, cells, wish));
  return missing ? WISH_HELP[missing] : null;
}
/** Not finished is no slip: grass, tiles or fence are still to be laid. */
export const isUnfinished = (help: Help): boolean =>
  help === 'helpEmpty' ||
  help === 'helpGap' ||
  help === 'helpCart' ||
  help === 'helpOpen' ||
  help === 'helpPartner';

export function sideOf(task: CompareTask): Side {
  const size = (cells: Cells) =>
    task.what === 'tiles' ? cells.length : fenceLength(task.grid, cells);
  const difference = size(task.left) - size(task.right);
  return difference === 0 ? 'same' : difference > 0 ? 'left' : 'right';
}
export const askOf = (task: Task): Ask | null => (task.kind === 'compare' ? null : task.ask);
export function answerOf(task: Task): Answer | null {
  if (task.kind === 'compare') return sideOf(task);
  return task.ask?.options.find(({ help }) => help === null)?.value ?? null;
}
export function answersOf(task: Task): readonly Answer[] {
  if (task.kind === 'compare') return ['left', 'same', 'right'];
  return task.ask?.options.map(({ value }) => value) ?? [];
}
export function helpFor(task: Task, answer: Answer): Help {
  if (task.kind === 'compare')
    return task.what === 'tiles' ? 'helpCompareTiles' : 'helpCompareFence';
  return task.ask?.options.find(({ value }) => value === answer)?.help ?? 'helpWalk';
}

// ---- Growing shapes ---------------------------------------------------------------------------------------

/**
 * Lets a meadow grow tile by tile from `seed`. `pull` above 0 likes places with grass on many
 * sides (round meadows), below 0 places with grass on one side (long, thin ones).
 */
export function grow(
  grid: Grid,
  blocked: Cells,
  tiles: number,
  pull: number,
  random: Random,
  seed: Cells = [],
): Cells | null {
  const free = new Set(allCells(grid).filter((cell) => !blocked.includes(cell)));
  const grass = new Set(seed);
  if (!grass.size) grass.add(pick(random, [...free]));
  while (grass.size < tiles) {
    const rim = new Map<number, number>();
    for (const cell of grass)
      for (const next of neighbours(grid, cell))
        if (free.has(next) && !grass.has(next)) rim.set(next, (rim.get(next) ?? 0) + 1);
    if (!rim.size) return null;
    const places = [...rim].map(([cell, sides]) => ({ cell, weight: Math.exp(pull * sides) }));
    let at = random() * places.reduce((sum, { weight }) => sum + weight, 0);
    const place = places.find(({ weight }) => (at -= weight) <= 0) ?? places[places.length - 1];
    grass.add(place.cell);
  }
  return [...grass].sort((a, b) => a - b);
}

interface Want {
  readonly grid: Grid;
  readonly blocked?: Cells;
  readonly tiles: number;
  readonly fence?: number;
  readonly seed?: (random: Random) => Cells;
  readonly fits?: (cells: Cells) => boolean;
}
/** A meadow in one piece, without holes, that is like this; or null when there seems to be none. */
export function findShape(want: Want, random: Random): Cells | null {
  const { grid, blocked = [], tiles, fence } = want;
  const low = leastFence(tiles);
  const high = mostFence(tiles);
  // Pull towards round shapes for a short fence, towards long ones for a long one.
  const aim = fence === undefined ? null : 1 - (2 * (fence - low)) / Math.max(1, high - low);
  for (let tries = 0; tries < 6000; tries++) {
    const pull = aim === null ? random() * 3 - 1.2 : aim * 2.4 + (random() - 0.5) * 2;
    const cells = grow(grid, blocked, tiles, pull, random, want.seed?.(random));
    if (!cells || hasHole(grid, [...cells, ...blocked])) continue;
    if (fence !== undefined && fenceLength(grid, cells) !== fence) continue;
    if (want.fits && !want.fits(cells)) continue;
    return cells;
  }
  return null;
}
const must = <T>(value: T | null): T => {
  if (value === null) throw new Error('No meadow like this');
  return value;
};

/** A rectangle somewhere near the middle of the ground. */
function middle(grid: Grid, wide: number, high: number): Cells {
  return rectCells(grid, {
    col: Math.floor((grid.cols - wide) / 2),
    row: Math.floor((grid.rows - high) / 2),
    wide,
    high,
  });
}
/** All the rectangles of so many tiles that fit on the ground, lying ones first. */
export function rectangles(grid: Grid, tiles: number): readonly (readonly [number, number])[] {
  return Array.from({ length: grid.cols }, (_, n) => grid.cols - n).flatMap((wide) =>
    tiles % wide === 0 && tiles / wide <= grid.rows ? [[wide, tiles / wide] as const] : [],
  );
}
/** The same without its turned twins, as [long side, short side]. */
const rectShapes = (grid: Grid, tiles: number): readonly (readonly [number, number])[] => {
  const seen = new Map<string, readonly [number, number]>();
  for (const [a, b] of rectangles(grid, tiles)) {
    const long = Math.max(a, b);
    seen.set(`${long}`, [long, Math.min(a, b)]);
  }
  return [...seen.values()];
};
function anyRect(grid: Grid, [low, high]: readonly [number, number], random: Random) {
  const all: (readonly [number, number])[] = [];
  for (let tiles = low; tiles <= high; tiles++)
    for (const [wide, rows] of rectangles(grid, tiles))
      if (Math.min(wide, rows) > 1 || tiles < 5) all.push([wide, rows]);
  return pick(random, all);
}

// ---- Numbers to choose from ---------------------------------------------------------------------------------

/**
 * The right number among the slips children really make, in order of size. How many of them are
 * smaller is drawn first, so the right one stands in every place and "take the biggest" is no
 * way out.
 */
function options(
  answer: number,
  slips: readonly (readonly [number, Help])[],
  spare: Help,
  count: number,
  random: Random,
  least = 1,
): readonly Option[] {
  const chosen = new Map<number, Help | null>([[answer, null]]);
  const near = [1, 2, 3, 4].map((n) => [n, spare] as const);
  const take = (sign: 1 | -1, places: number) => {
    let left = places;
    const wrong = [
      ...shuffle(random, slips),
      ...near.map(([n, help]) => [answer + sign * n, help] as const),
    ];
    for (const [value, help] of wrong) {
      if (left === 0) return;
      if (value < least || (value - answer) * sign <= 0 || chosen.has(value)) continue;
      chosen.set(value, help);
      left--;
    }
  };
  const smaller = Math.min(randomInt(random, 0, count - 1), answer - least);
  take(-1, smaller);
  take(1, count - 1 - smaller);
  return [...chosen].map(([value, help]) => ({ value, help })).sort((a, b) => a.value - b.value);
}

/** Slips for "how many pieces of fence?": tiles counted, corners twice or left out, two sides. */
function fenceSlips(grid: Grid, cells: Cells): readonly (readonly [number, Help])[] {
  const fence = fenceLength(grid, cells);
  const { wide, high } = boxOf(grid, cells);
  const slips: [number, Help][] = [
    [cells.length, 'helpNotTiles'],
    [fence - 4, 'helpCorners'],
    [fence + 4, 'helpCorners'],
  ];
  if (isRectangle(grid, cells)) slips.push([wide + high, 'helpTwoSides']);
  else {
    // The sides of the notch are easy to walk past.
    const notch = cutOf(grid, cells);
    if (notch) slips.push([fence - notch.wide - notch.high, 'helpInner']);
  }
  return slips.filter(([value]) => value > 2);
}
/** The corner that is cut out of an L. */
function cutOf(grid: Grid, cells: Cells): { wide: number; high: number; tiles: number } | null {
  const box = boxOf(grid, cells);
  const gone = rectCells(grid, box).filter((cell) => !cells.includes(cell));
  if (!gone.length || !isRectangle(grid, gone)) return null;
  const { wide, high } = boxOf(grid, gone);
  return { wide, high, tiles: gone.length };
}
function tileSlips(grid: Grid, cells: Cells): readonly (readonly [number, Help])[] {
  const { wide, high } = boxOf(grid, cells);
  const fence = fenceLength(grid, cells);
  if (isRectangle(grid, cells))
    return [
      [wide + high, 'helpRows'],
      [wide * (high - 1), 'helpRows'],
      [wide * (high + 1), 'helpRows'],
      [(wide - 1) * high, 'helpRows'],
      [fence, 'helpNotFence'],
    ];
  const cut = cutOf(grid, cells);
  return [
    [wide * high, 'helpCutTwo'],
    [fence, 'helpNotFence'],
    ...(cut
      ? ([
          [wide * (high - cut.high), 'helpOnePart'],
          [cells.length - cut.wide, 'helpOnePart'],
        ] as [number, Help][])
      : ([[cells.length - 1, 'helpOnePart']] as [number, Help][])),
  ];
}

// ---- Making an order ------------------------------------------------------------------------------------------

const ANY: Order = {
  tiles: null,
  fence: null,
  shape: 'any',
  not: null,
  ring: false,
  wishes: [],
};
const layTask = (more: Partial<LayTask> & Pick<LayTask, 'from' | 'grid' | 'order'>): LayTask => {
  const things = more.things ?? [];
  const blocked = blockedBy(things);
  return {
    kind: 'lay',
    things,
    plot: allCells(more.grid).filter((cell) => !blocked.includes(cell)),
    start: [],
    stock: null,
    brush: 'cell',
    counts: false,
    ask: null,
    ...more,
  };
};
const countTask = (
  more: Partial<CountTask> & Pick<CountTask, 'from' | 'grid' | 'cells' | 'ask'>,
): CountTask => ({
  kind: 'count',
  things: [],
  bare: false,
  cloud: [],
  standing: [],
  signs: false,
  ...more,
});

/** Cells that are neither on the rim of the ground nor beside one another. */
function scatter(grid: Grid, count: number, random: Random): Cells {
  const inner = allCells(grid).filter((cell) => {
    const col = colOf(grid, cell);
    const row = rowOf(grid, cell);
    return col > 0 && row > 0 && col < grid.cols - 1 && row < grid.rows - 1;
  });
  const chosen: number[] = [];
  for (const cell of shuffle(random, inner)) {
    if (chosen.length === count) break;
    const near = (other: number) =>
      Math.abs(colOf(grid, cell) - colOf(grid, other)) <= 1 &&
      Math.abs(rowOf(grid, cell) - rowOf(grid, other)) <= 1;
    if (!chosen.some(near)) chosen.push(cell);
  }
  return chosen;
}
/** A shape of two rectangles: an L (one corner gone) or a T. */
function twoRects(
  shape: 'corner' | 'tee',
  [low, high]: readonly [number, number],
  random: Random,
): Cells {
  const grid = BIG;
  for (;;) {
    const wide = randomInt(random, 3, 6);
    const rows = randomInt(random, shape === 'tee' ? 2 : 3, 5);
    const box = middle(grid, wide, rows);
    const { col, row } = boxOf(grid, box);
    const cutWide = randomInt(random, 1, wide - 1);
    const cutHigh = randomInt(random, 1, rows - 1);
    let gone: Cells;
    if (shape === 'corner') {
      const right = random() < 0.5;
      const front = random() < 0.5;
      gone = rectCells(grid, {
        col: right ? col + wide - cutWide : col,
        row: front ? row + rows - cutHigh : row,
        wide: cutWide,
        high: cutHigh,
      });
    } else {
      // The stem of the T leaves room on both sides.
      const stem = randomInt(random, 1, wide - 2);
      const left = randomInt(random, 1, wide - stem - 1);
      const front = random() < 0.5;
      gone = box.filter((cell) => {
        const c = colOf(grid, cell) - col;
        const r = rowOf(grid, cell) - row;
        return (front ? r >= rows - cutHigh : r < cutHigh) && (c < left || c >= left + stem);
      });
    }
    const cells = box.filter((cell) => !gone.includes(cell));
    if (cells.length >= low && cells.length <= high) return cells;
  }
}

function makeCompare(recipe: Extract<Recipe, { kind: 'compare' }>, random: Random): CompareTask {
  const half: Grid = { cols: 5, rows: 5 };
  const tilesOf = (cells: Cells) => cells.length;
  const fenceIn = (cells: Cells) => fenceLength(half, cells);
  const any = () => must(findShape({ grid: half, tiles: randomInt(random, 4, 12) }, random));
  const { pair, ask } = recipe;
  for (;;) {
    let one: Cells;
    let two: Cells;
    if (pair === 'notch') {
      const wide = randomInt(random, 3, 5);
      const high = randomInt(random, 2, 4);
      one = middle(half, wide, high);
      const { col, row } = boxOf(half, one);
      const cutWide = randomInt(random, 1, wide - 1);
      const cutHigh = randomInt(random, 1, high - 1);
      const gone = rectCells(half, {
        col: random() < 0.5 ? col : col + wide - cutWide,
        row: random() < 0.5 ? row : row + high - cutHigh,
        wide: cutWide,
        high: cutHigh,
      });
      two = one.filter((cell) => !gone.includes(cell));
      if (two.length < 3) continue;
    } else {
      one = any();
      two = any();
    }
    const tiles = tilesOf(one) - tilesOf(two);
    const fence = fenceIn(one) - fenceIn(two);
    const fits =
      pair === 'plain'
        ? tiles >= 2 && fence >= 2
        : pair === 'trap'
          ? tiles >= 2 && fence <= -2
          : pair === 'sameTiles'
            ? tiles === 0 && fence >= 4
            : fence === 0 && tiles >= (pair === 'notch' ? 1 : 2);
    if (!fits) continue;
    // Side by side in any order, with a path between them and no more ground than they need.
    const [left, right] = random() < 0.5 ? [two, one] : [one, two];
    const [here, there] = [boxOf(half, left), boxOf(half, right)];
    const grid: Grid = {
      cols: here.wide + 1 + there.wide,
      rows: Math.max(here.high, there.high),
    };
    const moved = (cells: Cells, { col, row, high }: Box, to: number): Cells => {
      const down = Math.floor((grid.rows - high) / 2) - row;
      return cells.map((cell) =>
        cellAt(grid, colOf(half, cell) - col + to, rowOf(half, cell) + down),
      );
    };
    return {
      kind: 'compare',
      from: 'compare',
      grid,
      things: [],
      left: moved(left, here, 0),
      right: moved(right, there, here.wide + 1),
      what: ask,
    };
  }
}

/** Two cells side by side, or one, with room for grass all round. */
function pondCells(size: 1 | 2, random: Random): Cells {
  const inner = scatter(BIG, 1, random)[0];
  if (size === 1) return [inner];
  const beside = neighbours(BIG, inner).filter((cell) => {
    const col = colOf(BIG, cell);
    const row = rowOf(BIG, cell);
    return col > 0 && row > 0 && col < BIG.cols - 1 && row < BIG.rows - 1;
  });
  return [inner, pick(random, beside)];
}

/** A meadow of so many tiles, a rectangle or anything but, with no ground around it. */
function plotOf(ground: Grid, tiles: readonly [number, number], rect: boolean, random: Random) {
  const cells = rect
    ? middle(ground, ...anyRect(ground, tiles, random))
    : must(
        findShape(
          {
            grid: ground,
            tiles: randomInt(random, ...tiles),
            fits: (shape) => !isRectangle(ground, shape),
          },
          random,
        ),
      );
  return trimmed(ground, cells);
}

/** One patch of ground all round, for the numbers beside a mown lawn. */
function withRim({ grid, cells }: { readonly grid: Grid; readonly cells: Cells }) {
  const wider: Grid = { cols: grid.cols + 2, rows: grid.rows + 2 };
  return {
    grid: wider,
    cells: cells.map((cell) => cellAt(wider, colOf(grid, cell) + 1, rowOf(grid, cell) + 1)),
  };
}

/** Half a meadow beside the brook, and the whole one that the mirror makes of it. */
function halfOf(line: Line, half: readonly [number, number], random: Random) {
  const grid: Grid = line === 'up' ? { cols: 6, rows: 4 } : { cols: 5, rows: 4 };
  const far = random() < 0.5;
  const mine = allCells(grid).filter((cell) =>
    line === 'up'
      ? colOf(grid, cell) >= grid.cols / 2 === far
      : rowOf(grid, cell) >= grid.rows / 2 === far,
  );
  const other = mirrored(grid, mine, line);
  const cells = must(
    findShape(
      {
        grid,
        blocked: other,
        tiles: randomInt(random, ...half),
        fits: (shape) => {
          const whole = [...shape, ...mirrored(grid, shape, line)];
          // It lies at the water, and there is something to look at: no plain row.
          return isOne(grid, whole) && !hasHole(grid, whole) && !isRectangle(grid, shape);
        },
      },
      random,
    ),
  );
  return { grid, cells, other };
}

/** A meadow with slanted corners: a box with a roof, a mountain, or any shape at all. */
function slanted(recipe: Extract<Recipe, { kind: 'halves' }>, random: Random) {
  const [low, high] = recipe.tiles;
  for (;;) {
    let grid = SMALL;
    let cells: Cells;
    if (recipe.shape === 'peak') {
      // Two steps up on either side, one step for each half.
      const flat = randomInt(random, 0, 2);
      grid = { cols: 4 + flat, rows: randomInt(random, 2, 3) };
      cells = allCells(grid).filter((cell) => {
        const col = colOf(grid, cell);
        return rowOf(grid, cell) > 0 || (col > 0 && col < grid.cols - 1);
      });
    } else if (recipe.shape === 'roof') {
      grid = { cols: randomInt(random, 3, 5), rows: randomInt(random, 2, 4) };
      cells = allCells(grid);
    } else
      ({ grid, cells } = trimmed(
        SMALL,
        must(
          findShape(
            {
              grid: SMALL,
              tiles: randomInt(random, low, high) + recipe.halves / 2,
              fits: (shape) => !isRectangle(SMALL, shape),
            },
            random,
          ),
        ),
      ));
    const chosen = new Map<number, number>();
    const corners = cuttable(grid, cells);
    const wanted =
      recipe.shape === 'free'
        ? shuffle(random, corners)
        : // A roof and a mountain slope at the back, a stone at all four corners.
          [...corners].sort((a, b) => Number(a % 4 > 1) - Number(b % 4 > 1));
    for (const half of wanted)
      if (chosen.size < recipe.halves && !chosen.has(half >> 2)) chosen.set(half >> 2, half);
    const halves = [...chosen.values()].sort((a, b) => a - b);
    const area = grassIn(cells, halves);
    if (halves.length === recipe.halves && area >= low && area <= high)
      return { grid, cells, halves };
  }
}

/** Makes an order from its recipe. */
export function makeTask(recipe: Recipe, random: Random = Math.random): Task {
  switch (recipe.kind) {
    case 'cover': {
      const tiles = randomInt(random, ...recipe.tiles);
      // A plot to look at is all the ground there is: its tiles are as big as the screen allows.
      const { grid, cells: plot } = trimmed(
        SMALL,
        must(
          findShape(
            { grid: SMALL, tiles, fits: (cells) => !isRectangle(SMALL, cells) || tiles < 5 },
            random,
          ),
        ),
      );
      const slips: [number, Help][] = [
        [tiles - 1, 'helpCountTiles'],
        [tiles + 1, 'helpCountTiles'],
        [fenceLength(grid, plot), 'helpNotFence'],
      ];
      return layTask({
        from: 'cover',
        grid,
        plot,
        order: { ...ANY, shape: 'plot' },
        ask: { what: 'tiles', options: options(tiles, slips, 'helpCountTiles', 3, random) },
      });
    }
    case 'free':
      return layTask({
        from: 'free',
        grid: SMALL,
        order: { ...ANY, tiles: randomInt(random, ...recipe.tiles) },
      });
    case 'rolls': {
      const wide = randomInt(random, ...recipe.wide);
      const rows = randomInt(random, ...recipe.rows);
      return layTask({
        from: 'rolls',
        grid: { cols: wide, rows: 5 },
        order: { ...ANY, tiles: wide * rows },
        brush: 'row',
      });
    }
    case 'rows': {
      const wide = randomInt(random, ...recipe.wide);
      const rows = randomInt(random, ...recipe.rows);
      const grid: Grid = { cols: wide, rows };
      const cells = allCells(grid);
      const answer = wide * rows;
      return countTask({
        from: 'rows',
        grid,
        cells,
        // The rim stays free, so the child sees how long a row is and how many rows there are.
        cloud: recipe.cloud
          ? rectCells(grid, { col: 1, row: 1, wide: wide - 2, high: rows - 2 })
          : [],
        ask: {
          what: 'tiles',
          options: options(answer, tileSlips(grid, cells), 'helpRows', 4, random),
        },
      });
    }
    case 'rect': {
      const tiles = pick(random, recipe.tiles);
      return layTask({
        from: 'rect',
        grid: BIG,
        order: {
          ...ANY,
          tiles,
          shape: 'rect',
          not: recipe.other ? pick(random, rectShapes(BIG, tiles)) : null,
        },
      });
    }
    case 'ring':
      for (;;) {
        const pond = pondCells(recipe.pond, random);
        const tiles = randomInt(random, ...recipe.tiles);
        // One ring of grass has to fit: every side of the pond, and the corners between them.
        const seed = allCells(BIG).filter(
          (cell) =>
            !pond.includes(cell) &&
            pond.some(
              (wet) =>
                Math.abs(colOf(BIG, cell) - colOf(BIG, wet)) <= 1 &&
                Math.abs(rowOf(BIG, cell) - rowOf(BIG, wet)) <= 1,
            ),
        );
        if (seed.length - 1 > tiles) continue;
        return layTask({
          from: 'ring',
          grid: BIG,
          things: pond.map((cell) => ({ what: 'pond', cell })),
          order: { ...ANY, tiles, ring: true },
        });
      }
    case 'plot': {
      const wide = randomInt(random, ...recipe.wide);
      const rows = randomInt(random, ...recipe.rows);
      const grid: Grid = { cols: wide, rows };
      const all = allCells(grid);
      const spots = shuffle(random, all).slice(0, recipe.things);
      const kinds = shuffle(random, ['pond', 'rock', 'tree'] as const);
      const answer = all.length - spots.length;
      const slips: [number, Help][] = [
        [all.length, 'helpThings'],
        [all.length + spots.length, 'helpThings'],
        [answer - wide, 'helpRows'],
        [answer - 1, 'helpThings'],
        [2 * (wide + rows), 'helpNotFence'],
      ];
      return countTask({
        from: 'plot',
        grid,
        things: spots.map((cell, n) => ({ what: kinds[n % kinds.length], cell })),
        cells: all.filter((cell) => !spots.includes(cell)),
        bare: true,
        ask: { what: 'needed', options: options(answer, slips, 'helpThings', 4, random) },
      });
    }
    case 'steps': {
      const { grid, cells } = plotOf(TINY, recipe.tiles, !!recipe.rect, random);
      return {
        kind: 'fence',
        from: 'steps',
        grid,
        things: [],
        cells,
        ask: {
          what: 'fence',
          options: options(
            fenceLength(grid, cells),
            fenceSlips(grid, cells),
            'helpWalk',
            3,
            random,
          ),
        },
      };
    }
    case 'missing': {
      const { grid, cells } = plotOf(SMALL, recipe.tiles, !!recipe.rect, random);
      const walk = walkOrder(BIG, fenceOf(grid, cells));
      const answer = randomInt(random, 3, Math.min(7, walk.length - 3));
      const from = randomInt(random, 0, walk.length - 1);
      const standing = walk
        .map((_, n) => walk[(from + n) % walk.length])
        .slice(0, walk.length - answer);
      const slips: [number, Help][] = [
        [standing.length, 'helpMissing'],
        [walk.length, 'helpMissing'],
        [answer + 1, 'helpWalk'],
        [answer - 1, 'helpWalk'],
        [answer + 2, 'helpCorners'],
      ];
      return countTask({
        from: 'missing',
        grid,
        cells,
        standing,
        ask: { what: 'missing', options: options(answer, slips, 'helpWalk', 4, random) },
      });
    }
    case 'measure': {
      const found =
        recipe.shape === 'rect'
          ? middle(BIG, ...anyRect(BIG, recipe.tiles, random))
          : twoRects(recipe.shape, recipe.tiles, random);
      const { grid, cells } = recipe.signs ? withRim(trimmed(BIG, found)) : trimmed(BIG, found);
      const fence = recipe.ask === 'fence';
      return countTask({
        from: 'measure',
        grid,
        cells,
        signs: !!recipe.signs,
        ask: {
          what: recipe.ask,
          options: options(
            fence ? fenceLength(grid, cells) : cells.length,
            fence ? fenceSlips(grid, cells) : tileSlips(grid, cells),
            fence ? 'helpWalk' : 'helpCountTiles',
            4,
            random,
          ),
        },
      });
    }
    case 'sameTiles':
    case 'sameFence': {
      const same = recipe.kind === 'sameTiles';
      const before = same ? recipe.tiles : recipe.from;
      const after = same ? recipe.tiles : recipe.to;
      const start = must(
        findShape({ grid: BIG, tiles: before, fence: same ? recipe.from : recipe.fence }, random),
      );
      return layTask({
        from: recipe.kind,
        grid: BIG,
        start,
        stock: Math.max(before, after),
        order: { ...ANY, tiles: after, fence: same ? recipe.to : recipe.fence },
        counts: true,
      });
    }
    case 'compare':
      return makeCompare(recipe, random);
    case 'best': {
      const { tiles, fence } = recipe;
      const goal = fence === 'least' ? leastFence(tiles) : mostFence(tiles);
      // It starts well away from the goal, so there is something to find out.
      const start = must(
        findShape(
          {
            grid: BIG,
            tiles,
            fits: (cells) =>
              Math.abs(fenceLength(BIG, cells) - goal) >= (tiles > 6 ? 4 : 2) &&
              fenceLength(BIG, cells) !== goal,
          },
          random,
        ),
      );
      return layTask({
        from: 'best',
        grid: BIG,
        start,
        stock: tiles,
        order: { ...ANY, tiles, fence },
        counts: true,
      });
    }
    case 'mirror': {
      const { grid, cells, other } = halfOf(recipe.line, recipe.half, random);
      return layTask({
        from: 'mirror',
        grid,
        plot: other,
        given: cells,
        brook: recipe.line,
        order: { ...ANY, tiles: cells.length, shape: 'mirror' },
      });
    }
    case 'double': {
      const { grid, cells, other } = halfOf(recipe.line, recipe.half, random);
      const whole = [...cells, ...mirrored(grid, cells, recipe.line)].sort((a, b) => a - b);
      const half = cells.length;
      const slips: [number, Help][] = [
        [half, 'helpDouble'],
        [half + 2, 'helpDouble'],
        [whole.length + 2, 'helpCountTiles'],
        [fenceLength(grid, whole), 'helpNotFence'],
      ];
      return countTask({
        from: 'double',
        grid,
        cells: whole,
        seen: cells,
        cloud: other,
        brook: recipe.line,
        ask: { what: 'tiles', options: options(whole.length, slips, 'helpDouble', 4, random) },
      });
    }
    case 'halves': {
      const { grid, cells, halves } = slanted(recipe, random);
      const answer = grassIn(cells, halves);
      const slips: [number, Help][] = [
        [cells.length, 'helpHalves'],
        [cells.length - halves.length, 'helpHalves'],
        [answer + 1, 'helpHalves'],
        [answer - 1, 'helpCountTiles'],
      ];
      return countTask({
        from: 'halves',
        grid,
        cells,
        halves,
        ask: { what: 'tiles', options: options(answer, slips, 'helpHalves', 4, random) },
      });
    }
    case 'wall': {
      const found =
        recipe.shape === 'rect'
          ? middle(BIG, ...anyRect(BIG, recipe.tiles, random))
          : twoRects('corner', recipe.tiles, random);
      const { grid, cells } = trimmed(BIG, found);
      const round = fenceLength(grid, cells);
      const answer = offWall(grid, fenceOf(grid, cells)).length;
      const slips: [number, Help][] = [
        [round, 'helpWall'],
        [answer - boxOf(grid, cells).wide, 'helpWall'],
        [cells.length, 'helpNotTiles'],
        [answer + 1, 'helpWalk'],
        [answer - 1, 'helpWalk'],
      ];
      return countTask({
        from: 'wall',
        grid,
        cells,
        wall: true,
        ask: {
          what: 'fence',
          options: options(
            answer,
            slips.filter(([value]) => value > 2),
            'helpWalk',
            4,
            random,
          ),
        },
      });
    }
    case 'lean': {
      const tiles = randomInt(random, ...recipe.tiles);
      // Less fence than any meadow out in the open could do with.
      const cells = must(
        findShape(
          {
            grid: BIG,
            tiles,
            fits: (shape) => fenceIn({ grid: BIG, wall: true }, shape).length < leastFence(tiles),
          },
          random,
        ),
      );
      return layTask({
        from: 'lean',
        grid: BIG,
        wall: true,
        stock: tiles,
        order: { ...ANY, tiles, fence: fenceIn({ grid: BIG, wall: true }, cells).length },
        counts: true,
      });
    }
    case 'giant': {
      const ground: Grid = { cols: 3, rows: 2 };
      const small = trimmed(ground, must(findShape({ grid: ground, tiles: recipe.small }, random)));
      return layTask({
        from: 'giant',
        grid: BIG,
        order: { ...ANY, tiles: recipe.small * 4, shape: 'giant', small },
      });
    }
    case 'hidden': {
      const wide = randomInt(random, ...recipe.wide);
      const rows = randomInt(random, ...recipe.rows);
      // The ground is as deep for every order, so it does not give the number of rows away.
      const grid: Grid = { cols: wide, rows: BIG.rows };
      const cells = rectCells(grid, { col: 0, row: 0, wide, high: rows });
      const seen = cells.slice(0, wide);
      const fence = recipe.know === 'fence';
      const round = 2 * (wide + rows);
      const slips: [number, Help][] = fence
        ? [
            [round / 2 - 1, 'helpTwoKnown'],
            [round - 2 * wide, 'helpTwoKnown'],
            [round - wide, 'helpTwoKnown'],
          ]
        : [
            [wide, 'helpShare'],
            [rows + 1, 'helpShare'],
            [rows - 1, 'helpShare'],
          ];
      const spare = fence ? 'helpTwoKnown' : 'helpShare';
      const rim = fenceOf(grid, cells);
      return countTask({
        from: 'hidden',
        grid,
        cells,
        seen,
        cloud: allCells(grid).slice(wide),
        standing: fence ? fenceOf(grid, seen).filter((edge) => rim.includes(edge)) : [],
        ask: { what: 'rows', options: options(rows, slips, spare, 4, random, 2) },
      });
    }
    case 'biggest': {
      const { fence, wall } = recipe;
      const most = mostTiles(BIG, fence, wall);
      // It has its fence already, but there is room for more grass inside.
      const start = must(
        findShape(
          {
            grid: BIG,
            // Fewer tiles than this cannot have so long a fence.
            tiles: randomInt(random, Math.max(fence / 2 - 1, most - 7), most - 2),
            fits: (shape) => fenceIn({ grid: BIG, wall }, shape).length === fence,
          },
          random,
        ),
      );
      return layTask({
        from: 'biggest',
        grid: BIG,
        wall,
        start,
        order: { ...ANY, fence, full: true },
        counts: true,
      });
    }
    case 'grand':
      for (;;) {
        const kinds = shuffle(random, ['rock', 'tree'] as const);
        const things = scatter(BIG, recipe.things, random).map((cell, n) => ({
          what: kinds[n % 2],
          cell,
        }));
        const blocked = blockedBy(things);
        const tiles = randomInt(random, ...recipe.tiles);
        const cells = findShape(
          {
            grid: BIG,
            blocked,
            tiles,
            seed: recipe.wishes.includes('run') ? (r) => runSeed(blocked, r) : undefined,
            fits: (shape) => recipe.wishes.every((wish) => grants(BIG, shape, wish)),
          },
          random,
        );
        if (!cells) continue;
        return layTask({
          from: 'grand',
          grid: BIG,
          things,
          stock: tiles,
          order: {
            ...ANY,
            tiles,
            fence: fenceLength(BIG, cells),
            wishes: recipe.wishes,
          },
          counts: true,
        });
      }
  }
}

/** A line to run along, clear of what stands on the ground. */
function runSeed(blocked: Cells, random: Random): Cells {
  const lines = allCells(BIG).flatMap((cell) => {
    const found: Cells[] = [];
    if (colOf(BIG, cell) + RUN <= BIG.cols)
      found.push(Array.from({ length: RUN }, (_, n) => cell + n));
    if (rowOf(BIG, cell) + RUN <= BIG.rows)
      found.push(Array.from({ length: RUN }, (_, n) => cell + n * BIG.cols));
    return found.filter((line) => !line.some((other) => blocked.includes(other)));
  });
  return pick(random, lines);
}
/** Two orders with the same key would be the same order for the child. */
export function taskKey(task: Task): string {
  const things = task.things.map(({ cell }) => cell).join(',');
  switch (task.kind) {
    case 'lay': {
      const { order } = task;
      return [
        task.from,
        order.tiles,
        order.fence,
        order.not?.join('x'),
        order.wishes.join('+'),
        things,
        order.shape === 'plot' ? shapeKey(task.grid, task.plot) : '',
        order.small ? `${order.small.grid.cols}:${order.small.cells.join()}` : '',
        task.given?.join() ?? '',
        task.wall ? 'wall' : '',
        task.start.length ? shapeKey(task.grid, task.start) : '',
        task.brush === 'row' ? task.grid.cols : '',
      ].join('|');
    }
    case 'compare':
      return ['compare', shapeKey(task.grid, task.left), shapeKey(task.grid, task.right)].join('|');
    default:
      return [
        task.from,
        task.ask.what,
        shapeKey(task.grid, task.cells),
        task.kind === 'count' ? (task.halves ?? []).join() + '/' + task.standing.length : '',
        things,
        task.kind === 'count' ? answerOf(task) : '',
      ].join('|');
  }
}

/** The meadow that stands when an order is done: the one laid, the one shown, the one chosen. */
export function finished(task: Task, laid: Cells): Cells {
  if (task.kind === 'lay') return task.given ? [...task.given, ...laid] : laid;
  if (task.kind === 'compare') return sideOf(task) === 'right' ? task.right : task.left;
  return task.cells;
}

// ---- What the dragon does there --------------------------------------------------------------------------------

export type Play = 'dash' | 'nap' | 'hide' | 'drink' | 'romp';
export interface Fun {
  readonly play: Play;
  /** The tiles it happens on: the line to dash along, the nest, the hiding place, the way round. */
  readonly cells: Cells;
}
/** A dragon does what its wish was, else what this meadow is good for. */
export function funIn(
  grid: Grid,
  cells: Cells,
  things: readonly Thing[] = [],
  wishes: readonly Wish[] = [],
): Fun {
  const part = partsOf(grid, cells)[0] ?? [];
  const run = longestRun(grid, part);
  const nest = nestIn(grid, part);
  const nooks = nooksIn(grid, part);
  const wet = pondOf(things);
  const shore = part.filter((cell) => neighbours(grid, cell).some((next) => wet.includes(next)));
  const wish = wishes[wishes.length - 1];
  if (wish === 'nook' && nooks.length) return { play: 'hide', cells: nooks };
  if (wish === 'nest' && nest.length) return { play: 'nap', cells: nest };
  if (wish === 'run' && run.length) return { play: 'dash', cells: run };
  if (shore.length) return { play: 'drink', cells: [shore[shore.length - 1]] };
  if (run.length >= RUN) return { play: 'dash', cells: run };
  if (nooks.length && part.length > 5) return { play: 'hide', cells: nooks };
  if (nest.length && part.length > 7) return { play: 'nap', cells: nest };
  return { play: 'romp', cells: run.length > 1 ? run : part };
}

// ---- A round ------------------------------------------------------------------------------------------------------

/** The orders of a round, how each is made, and for each: null, or the one it is the second chance for. */
export interface RoundPlan {
  readonly tasks: readonly Task[];
  readonly recipes: readonly Recipe[];
  readonly comebackOf: readonly (number | null)[];
}
export const MAX_COMEBACKS = 2;

/** The same step the other way: from the long fence back to the short one, from many tiles to few. */
const turnedBack = (recipe: Recipe): Recipe =>
  recipe.kind === 'sameTiles' || recipe.kind === 'sameFence'
    ? { ...recipe, from: recipe.to, to: recipe.from }
    : recipe;
/** Makes an order whose key is not in `used`. Some have one start only; those are turned round. */
function fresh(recipe: Recipe, used: readonly Task[], random: Random): Task {
  const keys = new Set(used.map(taskKey));
  let task = makeTask(recipe, random);
  for (let tries = 0; tries < 60 && keys.has(taskKey(task)); tries++)
    task = makeTask(tries < 20 ? recipe : turnedBack(recipe), random);
  return task;
}
export function createRound(stage: PastureStage, random: Random = Math.random): RoundPlan {
  const last = stage.turns.length - 1;
  const recipes = stage.mixed
    ? [...shuffle(random, stage.turns.slice(0, last)), stage.turns[last]]
    : stage.turns;
  const tasks: Task[] = [];
  for (const recipe of recipes) tasks.push(fresh(recipe, tasks, random));
  return { tasks, recipes, comebackOf: tasks.map(() => null) };
}
/**
 * Brings the kind of order at `index` back once, with another meadow, just before the big one. A
 * second chance does not come back again, and neither does the big order.
 */
export function withComeback(
  plan: RoundPlan,
  index: number,
  random: Random = Math.random,
): RoundPlan {
  const last = plan.tasks.length - 1;
  const comebacks = plan.comebackOf.filter((of) => of !== null).length;
  if (index >= last || comebacks >= MAX_COMEBACKS) return plan;
  if (plan.comebackOf[index] !== null || plan.comebackOf.includes(index)) return plan;
  const recipe = plan.recipes[index];
  const task = fresh(recipe, plan.tasks, random);
  const before = <T>(list: readonly T[], item: T): readonly T[] => [
    ...list.slice(0, last),
    item,
    list[last],
  ];
  return {
    tasks: before(plan.tasks, task),
    recipes: before(plan.recipes, recipe),
    comebackOf: before(plan.comebackOf, index),
  };
}

// ---- The evening sun, points and stars ----------------------------------------------------------------------------

/** Seconds until the sun is down, for a middling order. */
export const PASTURE_PACES = [
  { id: 'off', label: 'paceOff', base: 0 },
  { id: 'relaxed', label: 'paceRelaxed', base: 60 },
  { id: 'normal', label: 'paceNormal', base: 36 },
  { id: 'fast', label: 'paceFast', base: 22 },
] as const;
export type PasturePace = (typeof PASTURE_PACES)[number]['id'];

export function sunSeconds(pace: PasturePace, task: Task): number {
  const base = PASTURE_PACES.find((item) => item.id === pace)?.base ?? 0;
  const share =
    task.kind === 'compare'
      ? 0.8
      : task.kind === 'count'
        ? 0.9
        : task.kind === 'fence'
          ? 0.6 + fenceLength(task.grid, task.cells) * 0.06
          : task.counts
            ? 1.5 + (task.order.wishes.length ? 0.8 : 0)
            : 0.7 + (task.order.tiles ?? task.plot.length) * (task.brush === 'row' ? 0.01 : 0.05);
  return Math.round(base * share);
}
export function parsePasturePace(value: unknown): PasturePace {
  return PASTURE_PACES.find((pace) => pace.id === value)?.id ?? 'off';
}

export const POINTS = { dragon: 10, firstTry: 10, spark: 15 } as const;
export interface Settled {
  readonly firstTry: boolean;
  /** Done while the sun was up: the bonus spark is kept. */
  readonly inTime: boolean;
  readonly finale: boolean;
}
/** The big order pays double, but not the bonus spark. */
export function pasturePoints({ firstTry, inTime, finale }: Settled): number {
  return (
    (POINTS.dragon + (firstTry ? POINTS.firstTry : 0)) * (finale ? 2 : 1) +
    (inTime ? POINTS.spark : 0)
  );
}
/**
 * Three stars when all but one of the round's dragons got their meadow on the first try, two for
 * half of them. A second chance won counts for the order it came back for. The sun never takes
 * a star.
 */
export function roundStars(firstTries: number, turns: number): 1 | 2 | 3 {
  return firstTries >= turns - 1 ? 3 : firstTries >= Math.ceil(turns / 2) ? 2 : 1;
}
export const isMastered = (stage: PastureStage, stars: number): boolean =>
  stars >= stage.masteryStars;
