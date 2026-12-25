import type { Line, LineState } from './wash-lines';

/** A sock in the air: under a finger, or held up because it was tapped. */
export interface Held {
  readonly id: number;
  /** Where the finger is, in units of the layout; null while it only waits to be hung. */
  readonly at: { readonly x: number; readonly y: number } | null;
}

/**
 * Everything a scene needs to draw one moment. The 3D world and the flat scene draw the same frame
 * and decide nothing.
 */
export interface WashFrame {
  /** A number of its own for every wash: Wilma spins new lines for it. */
  readonly game: number;
  readonly lines: readonly Line[];
  readonly states: readonly LineState[];
  /** From one number of a row to the next, for the sign on the post. */
  readonly step: number;
  readonly held: Held | null;
  /** Where the last one was let go; null when it was only tapped. */
  readonly came: { readonly id: number; readonly x: number; readonly y: number } | null;
  /** The line the sock in the air would go to. */
  readonly over: number | null;
  /** The lamp shines on these. */
  readonly lit: readonly number[];
  /** "Hang it here": lines that wave while a child learns the game. */
  readonly calls: readonly number[];
  /** Something could not be hung there. */
  readonly bumps: number;
  readonly bump: number | null;
  /** How near the rain is, from 0 to 1; null without a timer. */
  readonly cloud: number | null;
  /** The rain was quicker. */
  readonly wet: boolean;
  /** Wilma's new socks in this level. */
  readonly pattern: number;
  readonly mood: 'play' | 'dry' | 'party';
}

/** The socks dance and are folded away, before the next wash. */
export const DRY = 2.6;
/** Wilma tries on her new socks before the finish card comes. */
export const PARTY = 4.8;
/** The lines are spun and what hangs already comes flying. */
export const SPIN = 0.8;
