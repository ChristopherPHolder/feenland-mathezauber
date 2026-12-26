import type { Dragon } from '../../core/dragons/dragons';
import type { Cells, Edges, Grid } from './pasture-shapes';
import type { Fun, Thing } from './pasture-tasks';

/**
 * Everything a scene needs to draw one moment of the hillside. The 3D world and the flat scene
 * draw the same frame and decide nothing; the 3D world makes small scenes out of what changed.
 */
export interface PastureFrame {
  /** A new number clears the ground for a new dragon. */
  readonly turn: number;
  readonly grid: Grid;
  readonly things: readonly Thing[];
  /** Where grass can grow: bare earth, as long as nothing lies there. */
  readonly plot: Cells;
  readonly cells: Cells;
  /** Tiles without one corner (see `halfCell`): their other half stays bare earth. */
  readonly halves?: readonly number[];
  /** A stone wall along the back of the ground. */
  readonly wall?: boolean;
  /** A brook through the middle, up the hill or across it. */
  readonly brook?: 'up' | 'across';
  /** Mown to one lawn: no tiles to count. */
  readonly mown: boolean;
  readonly cloud: Cells;
  readonly fence: Edges;
  /** Pegs at the corners say "the fence comes here". */
  readonly pegs: boolean;
  readonly dragon: { readonly who: Dragon; readonly stage: number } | null;
  /** Shown once the order is done: the dragon goes in and does this. */
  readonly fun: Fun | null;
  readonly finale: boolean;
  readonly mood: 'wait' | 'oops' | 'happy';
  /** How much of the evening sun is left, 1 to 0; null without it. */
  readonly sun: number | null;
  /** The time track lies across the top: the scene leaves it free. */
  readonly timed?: boolean;
  /** Counts up with every slip. */
  readonly misses: number;
}

/** After a slip the round waits this long, in seconds. */
export const MISS_SECONDS = 0.9;
/** Between two pieces of a fence that builds itself. */
export const PIECE_SECONDS = 0.07;
/** How long the little scene at the end takes before the dragon is where it wants to be. */
export const moveInSeconds = (pieces: number): number => 0.35 + pieces * PIECE_SECONDS + 1.5;
