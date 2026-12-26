import { type Random, shuffle } from '../../core/random';
import {
  type Cell,
  extentOf,
  type Freedom,
  type Part,
  type Pose,
  poseCells,
  posesOf,
} from './robots-parts';

/** The hole in a robot's belly: at most thirty squares, so that a set of them is one number. */
export interface Belly {
  readonly cells: readonly Cell[];
  readonly width: number;
  readonly height: number;
  /** Squares with a picture: only the part in the picture goes there. */
  readonly sockets?: readonly Socket[];
  /** The robot has two sides alike, and a line between them. */
  readonly mirror?: boolean;
}
export interface Socket {
  readonly cell: Cell;
  readonly part: Part;
}
export const bellyOf = (cells: readonly Cell[]): Belly => ({ cells, ...extentOf(cells) });

/** Not every square can be reached from the first one: the robot has two bellies. */
export function inTwo({ cells }: Belly): boolean {
  const near = new Set([cells[0]!]);
  for (const [x, y] of near)
    for (const cell of cells)
      if (Math.abs(cell[0] - x) + Math.abs(cell[1] - y) === 1) near.add(cell);
  return near.size < cells.length;
}

/** A part with the pose it lies in. */
export interface Piece {
  readonly part: Part;
  readonly pose: Pose;
  /** It is rusty and stays the way it lies. */
  readonly rusty?: boolean;
}
export const freedomOf = ({ rusty }: Piece, freedom: Freedom): Freedom =>
  rusty ? 'still' : freedom;
/** A part in the belly, its upper left corner at `at`. */
export interface Placed extends Piece {
  readonly at: Cell;
}

const indexOf = ({ cells }: Belly, x: number, y: number) =>
  cells.findIndex(([cx, cy]) => cx === x && cy === y);
/** The squares a part covers, as bits; 0 when it sticks out or lies on a square for another one. */
export function maskOf(belly: Belly, { part, pose, at }: Placed): number {
  let mask = 0;
  for (const [x, y] of poseCells(part, pose)) {
    const n = indexOf(belly, x + at[0], y + at[1]);
    if (n < 0) return 0;
    if (belly.sockets?.some(({ cell, part: own }) => own !== part && indexOf(belly, ...cell) === n))
      return 0;
    mask |= 1 << n;
  }
  return mask;
}
export const fullMask = ({ cells }: Belly): number => (1 << cells.length) - 1;

export interface Option extends Placed {
  /** Which of the pieces it is. */
  readonly piece: number;
  readonly mask: number;
}
/** Every way every piece could lie in the empty belly. */
export function optionsOf(
  belly: Belly,
  pieces: readonly Piece[],
  freedom: Freedom,
): readonly Option[] {
  return pieces.flatMap((one, piece) => {
    const { part } = one;
    return posesOf(part, one.pose, freedomOf(one, freedom)).flatMap((pose) => {
      const { width, height } = extentOf(poseCells(part, pose));
      const found: Option[] = [];
      for (let y = 0; y + height <= belly.height; y++)
        for (let x = 0; x + width <= belly.width; x++) {
          const mask = maskOf(belly, { part, pose, at: [x, y] });
          if (mask) found.push({ piece, part, pose, at: [x, y], mask });
        }
      return found;
    });
  });
}

export interface SearchLimits {
  /** Stop after so many ways to fill it. */
  readonly most: number;
  /** Give up after so many steps. */
  readonly steps?: number;
}
/**
 * Ways to fill the belly: always at the free square that has the fewest choices. Pieces may be left
 * over. `taken` and `used` say what lies in it already.
 */
export function fillings(
  options: readonly Option[],
  full: number,
  { most, steps = 200_000 }: SearchLimits,
  taken = 0,
  used = 0,
): readonly (readonly Option[])[] {
  const found: (readonly Option[])[] = [];
  let left = steps;
  const search = (covered: number, gone: number, way: readonly Option[]) => {
    if (covered === full) return void found.push(way);
    if (--left < 0) return;
    const open = options.filter(({ piece, mask }) => !(gone & (1 << piece)) && !(covered & mask));
    let best: readonly Option[] | null = null;
    for (let free = full & ~covered; free; free &= free - 1) {
      const bit = free & -free;
      const here = open.filter(({ mask }) => mask & bit);
      if (!best || here.length < best.length) best = here;
      if (!best.length) return;
    }
    for (const option of best!) {
      search(covered | option.mask, gone | (1 << option.piece), [...way, option]);
      if (found.length >= most || left < 0) return;
    }
  };
  search(taken, used, []);
  return found;
}

/** Cuts a belly into so many different parts, by chance; null when it did not work out. */
export function cutUp(
  belly: Belly,
  parts: readonly Part[],
  count: number,
  random: Random,
): readonly Placed[] | null {
  const pieces = parts.map((part) => ({ part, pose: { turn: 0, mirror: false } }));
  const all = shuffle(random, optionsOf(belly, pieces, 'flip'));
  const full = fullMask(belly);
  const sizes = parts.map((part) => poseCells(part, { turn: 0, mirror: false }).length);
  const [least, largest] = [Math.min(...sizes), Math.max(...sizes)];
  let steps = 1500;
  const search = (covered: number, way: readonly Option[]): readonly Option[] | null => {
    if (covered === full) return way.length === count ? way : null;
    const more = count - way.length;
    let room = 0;
    for (let free = full & ~covered; free; free &= free - 1) room++;
    if (room < more * least || room > more * largest || --steps < 0) return null;
    const free = full & ~covered;
    const bit = free & -free;
    for (const option of all) {
      if (!(option.mask & bit) || option.mask & covered) continue;
      if (way.some(({ piece }) => piece === option.piece)) continue;
      const done = search(covered | option.mask, [...way, option]);
      if (done || steps < 0) return done;
    }
    return null;
  };
  return search(0, []);
}
