import type { Locale } from '../../core/messages';
import { type Random, shuffle } from '../../core/random';

/**
 * The snowfield: squares with letters along the bottom and numbers up the side, or crossings of
 * lines that have a number both ways and begin at 0. Counted from the lower left corner, row by row.
 */
export interface Grid {
  readonly columns: number;
  readonly rows: number;
  /** The crossings of lines, with numbers only. */
  readonly points: boolean;
}
export const cellOf = ({ columns }: Grid, x: number, y: number): number => y * columns + x;
export const xOf = ({ columns }: Grid, n: number): number => n % columns;
export const yOf = ({ columns }: Grid, n: number): number => Math.floor(n / columns);
export const sizeOf = ({ columns, rows }: Grid): number => columns * rows;
export const cellsIn = (grid: Grid): readonly number[] =>
  Array.from({ length: sizeOf(grid) }, (_, n) => n);

const LETTERS = 'ABCDEFGH';
export const columnName = ({ points }: Grid, x: number): string =>
  points ? String(x) : LETTERS[x]!;
export const rowName = ({ points }: Grid, y: number): string => String(points ? y : y + 1);
/** How schools write a point: with a bar in German, a semicolon in French, a comma elsewhere. */
const BETWEEN: Readonly<Record<Locale, string>> = { de: ' | ', en: ', ', fr: ' ; ', es: ', ' };
/** What a square or a crossing is called: "C4", or "(3 | 4)". */
export function nameOf(grid: Grid, n: number, locale: Locale): string {
  const [x, y] = [columnName(grid, xOf(grid, n)), rowName(grid, yOf(grid, n))];
  return grid.points ? `(${x}${BETWEEN[locale]}${y})` : `${x}${y}`;
}

// ---- What lies under the snow ----------------------------------------------------------------------

export const SMALL_THINGS = [
  'mitten',
  'hat',
  'ball',
  'boot',
  'lantern',
  'key',
  'teddy',
  'flask',
  'bell',
  'drum',
] as const;
export const LONG_THINGS = ['shovel', 'scarf', 'sledge', 'skis', 'ladder'] as const;
export type ThingId = (typeof SMALL_THINGS)[number] | (typeof LONG_THINGS)[number];
/** So many squares a thing is long. */
export const LONG: Readonly<Record<(typeof LONG_THINGS)[number], number>> = {
  shovel: 2,
  scarf: 2,
  sledge: 3,
  skis: 3,
  ladder: 4,
};
export const longOf = (id: ThingId): number => (LONG as Readonly<Record<string, number>>)[id] ?? 1;

export interface Thing {
  readonly id: ThingId;
  /** Its lower left square. */
  readonly at: number;
  readonly long: number;
  /** It lies up the field and not across it. */
  readonly up: boolean;
}
export const squaresOf = (grid: Grid, { at, long, up }: Omit<Thing, 'id'>): readonly number[] =>
  Array.from({ length: long }, (_, k) => at + k * (up ? grid.columns : 1));
/** The squares right beside a square: two or four of them. */
export function besides(grid: Grid, n: number): readonly number[] {
  const [x, y] = [xOf(grid, n), yOf(grid, n)];
  return [
    ...(x > 0 ? [n - 1] : []),
    ...(x < grid.columns - 1 ? [n + 1] : []),
    ...(y > 0 ? [n - grid.columns] : []),
    ...(y < grid.rows - 1 ? [n + grid.columns] : []),
  ];
}
/** Everything round these squares, corners too: nothing else lies there. */
export function around(grid: Grid, squares: readonly number[]): ReadonlySet<number> {
  const near = new Set<number>();
  for (const n of squares)
    for (const dx of [-1, 0, 1])
      for (const dy of [-1, 0, 1]) {
        const [x, y] = [xOf(grid, n) + dx, yOf(grid, n) + dy];
        if (x >= 0 && y >= 0 && x < grid.columns && y < grid.rows) near.add(cellOf(grid, x, y));
      }
  for (const n of squares) near.delete(n);
  return near;
}
/** Every way a thing of this length can lie on the field. */
export function waysToLie(grid: Grid, long: number): readonly (readonly number[])[] {
  return cellsIn(grid).flatMap((at) => [
    ...(xOf(grid, at) + long <= grid.columns ? [squaresOf(grid, { at, long, up: false })] : []),
    ...(long > 1 && yOf(grid, at) + long <= grid.rows
      ? [squaresOf(grid, { at, long, up: true })]
      : []),
  ]);
}

/** Hides these things so that no two of them touch, not even at a corner, and none under a tree. */
export function hide(
  grid: Grid,
  ids: readonly ThingId[],
  random: Random,
  trees: readonly number[] = [],
): readonly Thing[] {
  const longest = [...ids].sort((a, b) => longOf(b) - longOf(a));
  for (let attempt = 0; attempt < 200; attempt++) {
    const taken = new Set<number>(trees);
    const things: Thing[] = [];
    for (const id of longest) {
      const long = longOf(id);
      const free = waysToLie(grid, long).filter((way) => way.every((n) => !taken.has(n)));
      if (!free.length) break;
      const way = free[Math.floor(random() * free.length)]!;
      things.push({ id, at: way[0]!, long, up: long > 1 && way[1]! - way[0]! !== 1 });
      for (const n of [...way, ...around(grid, way)]) taken.add(n);
    }
    if (things.length === ids.length) return things;
  }
  throw new Error('No room on the field');
}

/** So many steps from square to square, along and up. */
export const stepsTo = (grid: Grid, from: number, to: number): number =>
  Math.abs(xOf(grid, to) - xOf(grid, from)) + Math.abs(yOf(grid, to) - yOf(grid, from));

/** The other way round: 4C for C4. Null when that is no square, or the same one. */
export function swapped(grid: Grid, n: number): number | null {
  const [x, y] = [xOf(grid, n), yOf(grid, n)];
  return x === y || y >= grid.columns || x >= grid.rows ? null : cellOf(grid, y, x);
}
/**
 * Squares to find one after the other. Where the letter and the number could be mixed up without
 * anybody noticing (A1, B2) there is at most one of them.
 */
export function pickGoals(grid: Grid, count: number, random: Random): readonly number[] {
  const goals: number[] = [];
  let same = 0;
  for (const n of shuffle(random, cellsIn(grid))) {
    if (goals.length === count) break;
    const even = xOf(grid, n) === yOf(grid, n);
    // On a big field they do not lie side by side either.
    const wide = count * 5 < sizeOf(grid);
    if ((even && same) || (wide && goals.some((one) => besides(grid, one).includes(n)))) continue;
    if (even) same++;
    goals.push(n);
  }
  return goals;
}
