import type { Board, Piece } from './tub-boards';
import { seatsOf } from './tub-boards';

/**
 * Where everything is, seen from the side: `x` from the middle, `y` upwards, both in units. In the
 * bath `y = 0` is the water at rest; in the glass it is the glass's floor.
 */
export interface Point {
  readonly x: number;
  readonly y: number;
}
/** From one gap to the next, and from one place on the raft to the next. */
export const GAP = 1.7;
export const SEAT = 1.15;
/** An edge of a cube, how wide the glass is inside, and how high one cube lifts its water. */
export const CUBE = 0.9;
export const GLASS = 1.84;
export const LINE = (CUBE * CUBE) / (CUBE * 2);
/** So deep the water stands in the glass before anything goes in. */
export const BEFORE = 1.7;
/** The banks on both sides are so high over the water. */
export const BANK = 0.42;
/** The deck of the raft over the water. */
export const DECK = 0.34;
/** The boat: half its length, how high its side is, how deep it lies empty, and by how much one kilo more pushes it down. */
export const BOAT = 2.25;
export const HULL = 1.9;
export const EMPTY = 0.3;
export const KILO = 0.14;
/** The deck over the water, with so many kilos on it. */
export const deckOf = (kilos: number): number => HULL - EMPTY - kilos * KILO;
/** Where the cargo stands, one beside the other. */
export const HOLD: readonly number[] = [-0.65, 0.48, 1.61];
const ROW = 1.8;
const WALL = 0.34;

export interface TubLayout {
  readonly width: number;
  readonly height: number;
  /** Pixels per unit. */
  readonly unit: number;
  readonly place: (point: Point) => Point;
  /** Half the bath inside. */
  readonly half: number;
  /** The bottom of the bath, or of the bath behind the glass. */
  readonly floor: number;
  /** How high and how low the picture reaches. */
  readonly top: number;
  readonly low: number;
  /** Where every thing, piece or animal waits, standing on its shelf. */
  readonly rack: readonly Point[];
  /** The shelves: from left to right, at a height. */
  readonly shelves: readonly { readonly from: number; readonly to: number; readonly y: number }[];
  /** The middle of every gap. */
  readonly gaps: readonly number[];
  /** The middle of the glass, and how high the ledge is on which the duck wants to be. */
  readonly glass: number;
  readonly ledge: number;
}

/** The ledge beside the glass is level with the water when everything right is in. */
export const ledgeOf = (goal: number): number => BEFORE + goal * LINE;
export const gapX = (gap: number, gaps: number): number => (gap - (gaps - 1) / 2) * GAP;

interface Shape {
  readonly half: number;
  /** Everything over the water that has to be seen, and at least so much under it. */
  readonly air: number;
  readonly deep: number;
  readonly most: number;
  readonly rows: number;
}
const each = (n: number, rows: number) => (rows ? Math.ceil(n / rows) : 0);
/** So many wait on the shelves. */
function waiting(board: Board): number {
  if (board.kind === 'hop') return board.things.length;
  if (board.kind === 'rise') return board.pieces.length;
  return board.kind === 'load' ? board.cargo.length : board.from ? 0 : board.crew.length;
}

export function tubLayout(
  w: number,
  h: number,
  board: Board,
  { timed = false }: { readonly timed?: boolean } = {},
): TubLayout {
  const width = w || 640;
  const height = h || 480;
  const head = timed ? 54 : 6;
  const free = height - head - 4;
  const things = waiting(board);
  const shape = (rows: number): Shape => {
    const row = (each(things, rows) * 1.5) / 2 + 0.2;
    if (board.kind === 'hop') return { half: Math.max((board.gaps * GAP) / 2 + 1.5, row), air: 2.2 + rows * ROW, deep: 2.5, most: 5, rows }; // prettier-ignore
    if (board.kind === 'raft') return { half: Math.max(board.seats * SEAT + 1.35, row), air: 2.5 + rows * ROW, deep: 1.8, most: 4.2, rows }; // prettier-ignore
    if (board.kind === 'load') return { half: Math.max(BOAT + 1.05, row), air: deckOf(0) + 1.42 + rows * ROW, deep: 2.2, most: 4, rows }; // prettier-ignore
    // On a block of wood the duck sits higher.
    const block = board.pieces.some(({ made }) => made === 'wood') ? 0.75 : 0;
    return { half: 4.5, air: ledgeOf(Math.max(board.goal, 5)) + 1.25 + block, deep: 1.15, most: 1.7, rows }; // prettier-ignore
  };
  const unitOf = ({ half, air, deep }: Shape) =>
    Math.min(width / (half * 2 + WALL * 2 + 0.3), free / (air + deep + 0.5), 76);
  const [one, two] = [shape(things ? 1 : 0), shape(2)];
  const best = board.kind !== 'rise' && things > 3 && unitOf(two) > unitOf(one) * 1.04 ? two : one;
  const unit = unitOf(best);
  const { half, air, most, rows } = best;
  // What is left over makes the water deeper first; the rest is the wall over the shelf and the floor.
  const deep = Math.min(most, free / unit - air - 0.5);
  const rest = free / unit - air - deep - 0.5;
  const zero = head + unit * (air + rest * 0.55);
  const place = ({ x, y }: Point): Point => ({ x: width / 2 + x * unit, y: zero - y * unit });
  const top = zero / unit;
  const base = {
    width,
    height,
    unit,
    place,
    half,
    floor: -deep,
    top,
    low: -(height - zero) / unit,
  };

  if (board.kind === 'rise') {
    // Two and two, one over the other, to the left of the glass.
    const cells: readonly Point[] = [{ x: -3.42, y: 2.35 }, { x: -1.32, y: 2.35 }, { x: -3.42, y: 0.1 }, { x: -1.32, y: 0.1 }]; // prettier-ignore
    const rack = board.pieces.map((_, n) => cells[n]!);
    return {
      ...base,
      rack,
      shelves: [2.35, 0.1].map((y) => ({ from: -4.45, to: -0.3, y })),
      gaps: [],
      glass: 1.05,
      ledge: ledgeOf(board.goal),
    };
  }
  const low = best.air - rows * ROW;
  const inRow = each(things, rows);
  const step = Math.min(1.95, (half * 2 - 0.4) / inRow);
  const rack = Array.from({ length: things }, (_, n) => {
    const row = Math.floor(n / inRow);
    const many = Math.min(inRow, things - row * inRow);
    return { x: ((n % inRow) - (many - 1) / 2) * step, y: low + (rows - 1 - row) * ROW };
  });
  const wide = Math.min(half, (inRow * step) / 2 + 0.15);
  return {
    ...base,
    rack,
    shelves: Array.from({ length: rows }, (_, n) => ({ from: -wide, to: wide, y: low + n * ROW })),
    gaps: board.kind === 'hop' ? Array.from({ length: board.gaps }, (_, n) => gapX(n, board.gaps)) : [], // prettier-ignore
    glass: 0,
    ledge: 0,
  };
}

// ---- Pieces made of cubes -----------------------------------------------------------------------------------

export type Cell = readonly [across: number, up: number];
const CELLS: Readonly<Record<Piece['cubes'], readonly Cell[]>> = {
  1: [[0, 0]],
  2: [[0, 0], [1, 0]], // prettier-ignore
  3: [[0, 0], [1, 0], [0, 1]], // prettier-ignore
  4: [[0, 0], [1, 0], [0, 1], [1, 1]], // prettier-ignore
};
/** The cubes of a piece; its corner is at the bottom left. */
export const cellsOf = (cubes: Piece['cubes'], flip = false): readonly Cell[] =>
  flip ? CELLS[cubes].map(([x, y]) => [(cubes > 1 ? 1 : 0) - x, y]) : CELLS[cubes];
export const cellsWide = (cubes: Piece['cubes']): number => (cubes > 1 ? 2 : 1);
export const cellsHigh = (cubes: Piece['cubes']): number => (cubes > 2 ? 2 : 1);

export interface Lies {
  /** The column its left cube is in, and the row of its lowest one. */
  readonly column: 0 | 1;
  readonly row: number;
  readonly flip: boolean;
}
/** How pieces come to lie in the glass, one after the other. */
export function pack(pieces: readonly Piece[]): readonly Lies[] {
  const high = [0, 0];
  return pieces.map(({ cubes }) => {
    let best: Lies & { readonly top: number } = { column: 0, row: 0, flip: false, top: Infinity };
    for (const flip of [false, true])
      for (const column of cubes > 1 ? ([0] as const) : ([0, 1] as const)) {
        const cells = cellsOf(cubes, flip);
        const row = Math.max(...cells.filter(([, up]) => !up).map(([x]) => high[column + x]!));
        const top = Math.max(...high.map((old, k) => Math.max(old, ...cells.filter(([x]) => column + x === k).map(([, up]) => row + up + 1)))); // prettier-ignore
        if (row + top * 0.01 < best.row + best.top * 0.01 || best.top === Infinity) best = { column, row, flip, top }; // prettier-ignore
      }
    for (const [x, up] of cellsOf(cubes, best.flip))
      high[best.column + x] = Math.max(high[best.column + x]!, best.row + up + 1);
    return best;
  });
}

// ---- What a finger means ------------------------------------------------------------------------------------

export interface Target extends Point {
  readonly kind: 'rack' | 'seat' | 'inside' | 'rider';
  /** Which thing, piece or animal; or the place on the raft. */
  readonly n: number;
}
/** The one of these under a finger: the nearest, and nothing is smaller than a finger. */
export function targetAt(
  at: TubLayout,
  targets: readonly Target[],
  x: number,
  y: number,
): Target | null {
  // prettier-ignore
  let best: Target | null = null;
  let least = Math.max(30, at.unit * 1.15);
  for (const target of targets) {
    const place = at.place(target);
    const far = Math.hypot(place.x - x, place.y - y);
    if (far < least) [best, least] = [target, far];
  }
  return best;
}
export const seatPlaces = (board: Extract<Board, { kind: 'raft' }>): readonly Point[] =>
  seatsOf(board).map((seat) => ({ x: seat * SEAT, y: DECK }));
