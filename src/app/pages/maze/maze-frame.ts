import { apart, type Gate, type Tile } from './maze-board';

/** A book on its piece of floor. */
export interface FrameBook {
  /** Which piece it lies on. It may be the loose one: then the book is outside for now. */
  readonly tile: number;
  readonly kind: number;
  /** Whose it is: 0 the mole's, 1 the hare's. */
  readonly who: 0 | 1;
  /** Both of them want it. */
  readonly shared?: boolean;
}
/**
 * Everything a scene needs to draw one moment. The 3D world and the flat scene draw the same frame
 * and decide nothing.
 */
export interface MazeFrame {
  /** A number of its own for every library: a new one is built up piece by piece. */
  readonly number: number;
  readonly size: number;
  /** Row by row. */
  readonly tiles: readonly Tile[];
  readonly gates: readonly Gate[];
  /** The last push; the count says whether it is a new one. */
  readonly push: { readonly n: number; readonly gate: Gate } | null;
  /** The pieces that the mole and the hare stand on. */
  readonly at: readonly number[];
  /** Somebody walks through these cells. */
  readonly walk: { readonly n: number; readonly who: number; readonly cells: readonly number[] };
  readonly books: readonly FrameBook[];
  /** The piece the cat sleeps on, and the two with a hatch. */
  readonly cat?: number;
  readonly doors?: readonly number[];
  /** The pieces somebody can walk to from where they stand, and those with a way to the book. */
  readonly near: readonly number[];
  readonly far: readonly number[];
  /** Help: something in this line has to move. */
  readonly line: Gate | null;
  /** How much of the candle is left, 1 to 0; null without one. */
  readonly light: number | null;
  /** The candle has burned down. */
  readonly dark: boolean;
  /** How often somebody wanted to go where no way leads. */
  readonly noes: number;
  /** A book is found, or the round is over and all the books fly. */
  readonly mood: 'play' | 'found' | 'party';
}

/** How long a line slides, in seconds. */
export const SLIDE = 0.65;
/** One step from a piece to the next. */
export const PACE = 0.2;
/** A found book is held up before the next one is asked for. */
export const FOUND = 1.7;
/** The first of several books: a shorter look at it, then on to the next one. */
export const FIRST = 0.9;
/** A new library is built up. */
export const BUILD = 0.9;
export const PARTY = 4.4;
export const walkSeconds = (cells: number): number => Math.max(0, cells - 1) * PACE;
/**
 * A way through the secret passage takes a little longer: whoever stands on a hatch climbs down,
 * and climbs up again at the other one. Both of these cells come twice.
 */
export const climbs = (size: number, cells: readonly number[]): readonly number[] =>
  cells.flatMap((cell, n) => {
    const jumps = (to: number | undefined) => to !== undefined && apart(size, cell, to) > 1;
    return jumps(cells[n - 1]) || jumps(cells[n + 1]) ? [cell, cell] : [cell];
  });
