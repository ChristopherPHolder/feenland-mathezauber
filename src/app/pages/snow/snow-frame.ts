import type { DogId } from './snow-breeds';
import type { Grid, Thing, ThingId } from './snow-field';
import type { Help, Hole, Outcome, Team } from './snow-game';

/** A dog on its way to a square. */
export interface Trip {
  /** A number of its own for every trip. */
  readonly id: number;
  readonly by: Team;
  readonly to: number;
}
/**
 * Everything a scene needs to draw one moment. The 3D world and the flat scene draw the same frame
 * and decide nothing.
 */
export interface SnowFrame {
  /** A number of its own for every fresh field. */
  readonly game: number;
  readonly grid: Grid;
  readonly dog: DogId;
  /** The fox plays too. */
  readonly fox: boolean;
  readonly holes: readonly Hole[];
  /** Long things: only what lies in a hole can be seen. */
  readonly things: readonly Thing[];
  /** Small things that were found, where they lay. */
  readonly finds: readonly { readonly n: number; readonly id: ThingId }[];
  /** The flag on the square to name. */
  readonly flag: number | null;
  /** The posts of a fence, and the last one once it is found. */
  readonly poles: readonly number[];
  readonly post: number | null;
  /** The square the child has put a peg into, and the one under a mouse or in the focus. */
  readonly mark: number | null;
  readonly cursor: number | null;
  readonly help: Help | null;
  /** The letter and the number that are called already. */
  readonly picked: { readonly column: number | null; readonly row: number | null };
  /** The dog that runs just now, and what the last one found. */
  readonly trip: Trip | null;
  readonly last: (Trip & { readonly outcome: Outcome }) | null;
  /** How often it has snowed everything in, and how near the next time is (0 to 1). */
  readonly storms: number;
  readonly near: number | null;
  readonly mood: 'play' | 'done' | 'party';
}

/** From the path to any square. */
export const RUN = 1.05;
/** Digging, and the glad or the sad face after it. */
export const DIGS = 0.45;
export const LOOKS = 0.95;
/** The fox thinks before it runs. */
export const THINKS = 1;
/** A thing found on a field that stays, before the next call. */
export const NEXT = 1.7;
/** Everything found, before the next field comes. */
export const SHOW = 3.4;
/** The whole team together, before the finish card comes. */
export const PARTY = 4;
