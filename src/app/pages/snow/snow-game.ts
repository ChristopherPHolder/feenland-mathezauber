import {
  around,
  besides,
  cellOf,
  cellsIn,
  type Grid,
  squaresOf,
  stepsTo,
  swapped,
  type Thing,
  waysToLie,
  xOf,
  yOf,
} from './snow-field';
import type { SnowTask } from './snow-stages';

/** The child's own team, or the fox. */
export type Team = 'me' | 'fox';
/** Where the nose of the dog points: -1 left or down, 1 right or up. */
export interface Nose {
  readonly x: -1 | 0 | 1;
  readonly y: -1 | 0 | 1;
}
export interface Hole {
  readonly n: number;
  readonly by: Team;
  /** Which of the things lies there. */
  readonly thing: number | null;
  readonly nose: Nose | null;
  /** So often the dog barks: once for every step that is left. */
  readonly far: number | null;
}
export interface SnowPlay {
  readonly task: SnowTask;
  readonly holes: readonly Hole[];
  /** Every empty hole costs a biscuit. 0 without biscuits to count. */
  readonly biscuits: number;
  /** How often the tin was empty. */
  readonly tins: number;
  /** Empty holes of the child. */
  readonly misses: number;
}
/**
 * What the dog finds: what was asked for, a part of something, its last part, nothing, or a hole that
 * was there already.
 */
export type Outcome = 'found' | 'part' | 'whole' | 'empty' | 'again';

export const startPlay = (task: SnowTask, holes: readonly Hole[] = []): SnowPlay => ({
  task,
  holes,
  biscuits: task.biscuits,
  tins: 0,
  misses: 0,
});
export const holeAt = ({ holes }: SnowPlay, n: number): Hole | undefined =>
  holes.find((hole) => hole.n === n);
/** The squares things are lying on. */
export const thingAt = ({ grid, things }: SnowTask, n: number): number | null => {
  const at = things.findIndex((thing) => squaresOf(grid, thing).includes(n));
  return at < 0 ? null : at;
};
const isOut = ({ task, holes }: SnowPlay, thing: Thing): boolean =>
  squaresOf(task.grid, thing).every((n) => holes.some((hole) => hole.n === n));
export const isDone = (play: SnowPlay): boolean =>
  play.task.goal !== null
    ? !!holeAt(play, play.task.goal)
    : play.task.things.every((thing) => isOut(play, thing));
export const partsOf = ({ holes }: SnowPlay, team: Team): number =>
  holes.filter(({ by, thing }) => by === team && thing !== null).length;

const sign = (d: number) => Math.sign(d) as -1 | 0 | 1;
/** Sends a dog to a square, where it digs. */
export function send(
  play: SnowPlay,
  n: number,
  by: Team = 'me',
): { readonly play: SnowPlay; readonly outcome: Outcome } {
  const { task, holes } = play;
  const { grid, goal, kind } = task;
  if (holeAt(play, n) && n !== goal) return { play, outcome: 'again' };
  const thing = thingAt(task, n);
  const right = goal === null ? thing !== null : n === goal;
  const nose =
    kind === 'nose' && !right && goal !== null
      ? { x: sign(xOf(grid, goal) - xOf(grid, n)), y: sign(yOf(grid, goal) - yOf(grid, n)) }
      : null;
  const far = kind === 'bark' && !right && goal !== null ? stepsTo(grid, n, goal) : null;
  const next: SnowPlay = { ...play, holes: [...holes, { n, by, thing, nose, far }] };
  if (right) {
    if (goal !== null) return { play: next, outcome: 'found' };
    return { play: next, outcome: isOut(next, task.things[thing!]!) ? 'whole' : 'part' };
  }
  if (by === 'fox') return { play: next, outcome: 'empty' };
  const left = play.biscuits - 1;
  const empty = play.biscuits > 0 && left === 0;
  return {
    outcome: 'empty',
    play: {
      ...next,
      misses: play.misses + 1,
      biscuits: empty ? task.biscuits : Math.max(0, left),
      tins: play.tins + (empty ? 1 : 0),
    },
  };
}
/** The dog stands where the letter and the number are the other way round. */
export const isSwapped = ({ grid, goal }: SnowTask, n: number): boolean =>
  goal !== null && swapped(grid, goal) === n;

/** So many empty holes a snowstorm fills up again. */
const STORM = 3;
export function storm(play: SnowPlay): SnowPlay {
  if (isDone(play)) return play;
  const covered = play.holes.filter(({ thing }) => thing === null).slice(-STORM);
  if (!covered.length) return play;
  return { ...play, holes: play.holes.filter((hole) => !covered.includes(hole)) };
}

// ---- What can be known ----------------------------------------------------------------------------------

/** Where the dog's nose, or its barking, still allows the thing to be. */
export function noseArea({ task, holes }: SnowPlay): readonly number[] {
  const { grid } = task;
  return cellsIn(grid).filter((n) =>
    holes.every(
      (hole) =>
        hole.n !== n &&
        (hole.far === null || stepsTo(grid, hole.n, n) === hole.far) &&
        (!hole.nose ||
          (sign(xOf(grid, n) - xOf(grid, hole.n)) === hole.nose.x &&
            sign(yOf(grid, n) - yOf(grid, hole.n)) === hole.nose.y)),
    ),
  );
}
/** What the numbers at the edge say: so many squares of every column and every row are taken. */
export interface Counts {
  readonly columns: readonly number[];
  readonly rows: readonly number[];
}
export function countSquares(grid: Grid, squares: readonly number[]): Counts {
  const many = (length: number, of: (n: number) => number) =>
    Array.from({ length }, (_, k) => squares.filter((n) => of(n) === k).length);
  return {
    columns: many(grid.columns, (n) => xOf(grid, n)),
    rows: many(grid.rows, (n) => yOf(grid, n)),
  };
}
export const countsOf = ({ grid, things }: SnowTask): Counts =>
  countSquares(
    grid,
    things.flatMap((thing) => squaresOf(grid, thing)),
  );
/** The numbers at the edge as they are drawn: `full` when all of a row has been found. */
export interface Edge {
  readonly columns: readonly { readonly n: number; readonly full: boolean }[];
  readonly rows: readonly { readonly n: number; readonly full: boolean }[];
}
export function edgeOf({ task, holes }: SnowPlay): Edge | null {
  if (!task.counts) return null;
  const total = countsOf(task);
  const found = countSquares(
    task.grid,
    holes.filter(({ thing }) => thing !== null).map(({ n }) => n),
  );
  const marks = (all: readonly number[], mine: readonly number[]) =>
    all.map((n, k) => ({ n, full: n > 0 && mine[k] === n }));
  return {
    columns: marks(total.columns, found.columns),
    rows: marks(total.rows, found.rows),
  };
}
/**
 * With the numbers at the edge: on how many of all the ways to lay out what is still hidden there is
 * something on each square. Only from what the child can see.
 */
function layouts(play: SnowPlay): ReadonlyMap<number, number> {
  const { task, holes } = play;
  const { grid, things } = task;
  const out = things.filter((thing) => isOut(play, thing));
  const hidden = things.filter((thing) => !isOut(play, thing));
  const done = out.flatMap((thing) => squaresOf(grid, thing));
  const shut = new Set([
    ...holes.filter(({ thing }) => thing === null).map(({ n }) => n),
    ...task.trees,
    ...done,
    ...around(grid, done),
  ]);
  const parts = holes.filter(({ n, thing }) => thing !== null && !done.includes(n));
  const total = countsOf(task);
  const gone = countSquares(grid, done);
  const columns = total.columns.map((n, k) => n - gone.columns[k]!);
  const rows = total.rows.map((n, k) => n - gone.rows[k]!);
  const all = new Map<number, number>();
  const taken = new Set<number>();
  const lay = (at: number) => {
    const thing = hidden[at];
    if (!thing) {
      if (parts.some(({ n }) => !taken.has(n))) return;
      for (const n of taken) if (!holeAt(play, n)) all.set(n, (all.get(n) ?? 0) + 1);
      return;
    }
    for (const way of waysToLie(grid, thing.long)) {
      if (way.some((n) => shut.has(n) || taken.has(n))) continue;
      if ([...around(grid, way)].some((n) => taken.has(n))) continue;
      for (const n of way) {
        columns[xOf(grid, n)]!--;
        rows[yOf(grid, n)]!--;
        taken.add(n);
      }
      if (way.every((n) => columns[xOf(grid, n)]! >= 0 && rows[yOf(grid, n)]! >= 0)) lay(at + 1);
      for (const n of way) {
        columns[xOf(grid, n)]!++;
        rows[yOf(grid, n)]!++;
        taken.delete(n);
      }
    }
  };
  lay(0);
  return all;
}
/**
 * How many ways there still are for something to lie on each square, from the holes alone. Where a
 * part of something shows only the ways through all of it count.
 */
export function chances(play: SnowPlay): ReadonlyMap<number, number> {
  if (play.task.counts) return layouts(play);
  const { task, holes } = play;
  const { grid, things } = task;
  const out = things.filter((thing) => isOut(play, thing));
  const hidden = things.filter((thing) => !isOut(play, thing));
  const shut = new Set([
    ...holes.filter(({ thing }) => thing === null).map(({ n }) => n),
    ...task.trees,
  ]);
  for (const thing of out) {
    const squares = squaresOf(grid, thing);
    for (const n of [...squares, ...around(grid, squares)]) shut.add(n);
  }
  const dug = new Set(holes.map(({ n }) => n));
  // Parts of the same thing lie side by side; different things never touch.
  const open = hidden
    .map((thing) => squaresOf(grid, thing).filter((n) => dug.has(n)))
    .filter((parts) => parts.length);
  const parts = open[0];
  const all = new Map<number, number>();
  const longs = parts
    ? [...new Set(hidden.map(({ long }) => long))]
    : hidden.map(({ long }) => long);
  for (const long of longs)
    for (const way of waysToLie(grid, long)) {
      if (way.some((n) => shut.has(n))) continue;
      if (parts ? !parts.every((n) => way.includes(n)) : way.some((n) => dug.has(n))) continue;
      // It would touch a part of something else.
      const near = around(grid, way);
      if (
        open.some((other) => other !== parts && other.some((n) => near.has(n) || way.includes(n)))
      )
        continue;
      if (parts && way.length === parts.length) continue;
      for (const n of way)
        if (!dug.has(n) && (!parts || parts.some((one) => besides(grid, one).includes(n))))
          all.set(n, (all.get(n) ?? 0) + 1);
    }
  return all;
}
/** The best squares to dig next. */
export function bestSquares(play: SnowPlay, most = 4): readonly number[] {
  const ways = [...chances(play)].sort(([a, x], [b, y]) => y - x || a - b);
  const top = ways[0]?.[1] ?? 0;
  return ways
    .filter(([, count]) => count * 1.25 >= top)
    .slice(0, most)
    .map(([n]) => n);
}

/** The way from the flag to the square: along first, and then up or down. */
export type StepWay = 'right' | 'left' | 'up' | 'down';
export interface Step {
  readonly way: StepWay;
  readonly n: number;
}
export function stepsOf({ grid, from, goal }: SnowTask): readonly Step[] {
  if (from === null || goal === null) return [];
  const [dx, dy] = [xOf(grid, goal) - xOf(grid, from), yOf(grid, goal) - yOf(grid, from)];
  return [
    { way: dx > 0 ? 'right' : 'left', n: Math.abs(dx) },
    { way: dy > 0 ? 'up' : 'down', n: Math.abs(dy) },
  ];
}

// ---- The help ----------------------------------------------------------------------------------------------

/** What the whistle shows: squares that light up, and the letter or the number to look at. */
export interface Help {
  readonly squares: readonly number[];
  readonly column: number | null;
  readonly row: number | null;
}
const between = (from: number, to: number): readonly number[] => {
  const way = Math.sign(to - from);
  return Array.from(
    { length: Math.max(0, Math.abs(to - from) - 1) },
    (_, k) => from + way * (k + 1),
  );
};
const upTo = (n: number): readonly number[] => Array.from({ length: n }, (_, k) => k);

/** The squares of one line from here to there, without the last one. */
const lineTo = (grid: Grid, [x, y]: Place, [tx, ty]: Place): readonly number[] => {
  const long = Math.max(Math.abs(tx - x), Math.abs(ty - y));
  return Array.from({ length: long }, (_, k) =>
    cellOf(grid, x + Math.sign(tx - x) * k, y + Math.sign(ty - y) * k),
  );
};
type Place = readonly [x: number, y: number];

/** First one way, and asked again the other way too. The square itself never lights up. */
export function helpFor(play: SnowPlay, again: boolean): Help {
  const { task } = play;
  const { grid, goal, kind, poles, from, axis } = task;
  const none = { column: null, row: null };
  if (kind === 'nose' || kind === 'bark') return { squares: noseArea(play), ...none };
  if (goal === null) return { squares: bestSquares(play), ...none };
  const [x, y] = [xOf(grid, goal), yOf(grid, goal)];
  if (kind === 'corner') {
    const above = poles.find((n) => xOf(grid, n) === x)!;
    const beside = poles.find((n) => yOf(grid, n) === y)!;
    return {
      squares: [
        ...between(yOf(grid, above), y).map((k) => cellOf(grid, x, k)),
        ...(again ? between(xOf(grid, beside), x).map((k) => cellOf(grid, k, y)) : []),
      ],
      ...none,
    };
  }
  // From the flag along to the letter, and then on to the square.
  if (kind === 'steps' && from !== null) {
    const start: Place = [xOf(grid, from), yOf(grid, from)];
    const turn = cellOf(grid, x, start[1]);
    const along = [...lineTo(grid, start, [x, start[1]]).slice(1), turn];
    return {
      squares: [...along, ...(again ? lineTo(grid, [x, start[1]], [x, y]).slice(1) : [])],
      ...none,
    };
  }
  // From the lonely post to the stream, and then as far on the other side.
  if (kind === 'mirror' && axis) {
    const up = axis.way === 'column';
    const twin: Place = up ? [2 * axis.at - x, y] : [x, 2 * axis.at - y];
    const ice: Place = up ? [axis.at, y] : [x, axis.at];
    return {
      squares: [
        ...lineTo(grid, twin, ice).slice(1),
        cellOf(grid, ...ice),
        ...(again ? lineTo(grid, ice, [x, y]).slice(1) : []),
      ],
      ...none,
    };
  }
  return {
    squares: [
      ...upTo(y).map((k) => cellOf(grid, x, k)),
      ...(again ? upTo(x).map((k) => cellOf(grid, k, y)) : []),
    ],
    // A square to find: look at its letter first. A square to name: the light only leads to it.
    column: kind === 'go' ? x : null,
    row: kind === 'go' && again ? y : null,
  };
}

// ---- The fox -----------------------------------------------------------------------------------------------

/** Where the fox digs. `skill` is how often it thinks before it runs, from 0 to 1. */
export function foxCall(play: SnowPlay, skill: number, random: () => number): number {
  const { grid, trees } = play.task;
  const free = cellsIn(grid).filter((n) => !holeAt(play, n) && !trees.includes(n));
  const pick = (from: readonly number[]) => from[Math.floor(random() * from.length)]!;
  const good = random() < skill ? bestSquares(play) : [];
  return pick(good.length ? good : free);
}

// ---- Stars, points and time ----------------------------------------------------------------------

export const FOUND_POINTS = 15;
/** Every part of something long, and every square before the fox. */
export const PART_POINTS = 3;
/** The child did it alone: without a wrong square, or before the tin was empty, or before the fox. */
export const CLEAN_POINTS = 15;
export const CLOCK_POINTS = 10;

/** Three stars when everything was found alone, two when at least half of it was. */
export function starsFor(clean: readonly boolean[]): 1 | 2 | 3 {
  const good = clean.filter(Boolean).length;
  if (good === clean.length) return 3;
  return good * 2 >= clean.length ? 2 : 1;
}

export type SnowPace = 'off' | 'relaxed' | 'normal' | 'fast';
/** How much of the usual time there is before the snowstorm. */
export const SNOW_PACES = [
  { id: 'off', label: 'paceOff', share: 0 },
  { id: 'relaxed', label: 'paceRelaxed', share: 1.6 },
  { id: 'normal', label: 'paceNormal', share: 1.1 },
  { id: 'fast', label: 'paceFast', share: 0.7 },
] as const satisfies readonly { id: SnowPace; label: string; share: number }[];
export const parseSnowPace = (value: unknown): SnowPace =>
  SNOW_PACES.find(({ id }) => id === value)?.id ?? 'off';
/** Seconds for one square to find or to name, and for one hole of a search. */
const ONE = {
  go: 11,
  call: 13,
  steps: 18,
  corner: 18,
  mirror: 20,
  nose: 10,
  bark: 14,
  search: 5,
  match: 5,
} as const;
export function clockSeconds(
  pace: SnowPace,
  { kind, grid }: Pick<SnowTask, 'kind' | 'grid'>,
): number {
  const { share } = SNOW_PACES.find(({ id }) => id === pace)!;
  const holes =
    kind === 'nose' || kind === 'bark'
      ? 3.5
      : kind === 'search' || kind === 'match'
        ? 2 + (grid.columns * grid.rows) / 3.4
        : 1;
  return Math.round(share * ONE[kind] * holes);
}
