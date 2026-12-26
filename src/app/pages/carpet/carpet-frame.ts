import type { DesignId } from './carpet-designs';
import type { TaskKind } from './carpet-levels';
import type { Hole, Patch } from './carpet-tasks';

/**
 * Everything a scene needs to draw one moment of the harbour in the clouds. The 3D world and the
 * flat scene draw the same frame and decide nothing.
 */
export interface CarpetFrame {
  /** A new number brings a new carpet onto the frame. */
  readonly turn: number;
  readonly loom: Loom;
  /** The pieces that hang on the frame, left to right and top to bottom. */
  readonly pieces: readonly Piece[];
  /** The pieces hang apart, folded; before that they are one carpet with a line in it. */
  readonly cut: boolean;
  /** Where the fold is held right now, while the child looks for a place. */
  readonly fold: number | null;
  /** Strips that are still rolled up beside the frame; the number is what the roll says. */
  readonly roll: { readonly text: string } | null;
  readonly design: DesignId;
  /** Only a few seconds: it goes back to `wait` by itself. */
  readonly mood: 'wait' | 'oops' | 'happy';
  /** Counts up with every slip. */
  readonly misses: number;
  /** The towers of the city: one for each carpet of the round, and how many are lit. */
  readonly towers: number;
  readonly lit: number;
  /** The last carpet of the level. */
  readonly special: boolean;
  /** How much of the candle is left, 1 to 0; null without it. */
  readonly candle: number | null;
}

/** What stays the same through a whole turn: the layout is made for this and never jumps. */
export interface Loom {
  readonly kind: TaskKind;
  /** The frame has room for this many strips. */
  readonly room: number;
  readonly knots: number;
  /** The most pieces side by side, and one above the other. */
  readonly across: number;
  readonly down: number;
  /** The size of the pattern, where it is not the room: pieces that move take theirs with them. */
  readonly weave?: Patch;
  readonly holes?: readonly Hole[];
}
/** The strips and knots the pattern is made for. */
export const weaveOf = ({ weave, room, knots }: Loom): Patch => weave ?? { strips: room, knots };

export interface Piece extends Patch {
  /** Where it starts, in strips and knots from the top left corner. */
  readonly c: number;
  readonly r: number;
  /** Its place among the pieces: moves it aside when they hang apart. */
  readonly column: number;
  readonly row: number;
  readonly text: string;
  /** The number of its knots is known. */
  readonly known: boolean;
  /** The question is about this one. */
  readonly active: boolean;
  /** Strips too many: they are only basted on, and fall off in the end. */
  readonly spare: boolean;
  /** Its first strip in the pattern, where that is not `c`: this piece can hang elsewhere. */
  readonly from?: number;
}
/** Where a piece starts in the pattern. */
export const patternOf = ({ c, r, from }: Pick<Piece, 'c' | 'r' | 'from'>) =>
  from === undefined ? { c, r } : { c: from, r: 0 };

/** After a slip the round waits this long, in seconds. */
export const MISS_SECONDS = 0.9;
/** The new carpet unrolls from the beam. */
export const HANG = 0.6;
/** From the last answer until the tower lights up: the carpet comes off, turns and flies over. */
export const LIFT = 0.7;
export const FLIGHT = 1.7;
export const flightSeconds = LIFT + FLIGHT;
