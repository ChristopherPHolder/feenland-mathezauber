import type { ToyId } from '../../shared/toys/toy-list';

/**
 * Everything a scene needs to draw one moment. The 3D world and the flat scene draw the same frame
 * and decide nothing.
 */
export interface AgentFrame {
  /** A number of its own for every new message. */
  readonly number: number;
  /** What the message says: it jumps out of the machine when it has been read. */
  readonly toy: ToyId;
  /** The places of the message: is its letter found? A lamp burns over each one that is. */
  readonly full: readonly boolean[];
  /** How often something was wrong. */
  readonly noes: number;
  /** The machine turns its wheels: one more for every letter and every turn. */
  readonly turns: number;
  readonly mood: 'play' | 'open' | 'party';
  /** What the chameleon has caught in this round; its colour is that of the last one. */
  readonly caught: readonly ToyId[];
  /** How much light the torch has left, 1 to 0; null without a timer or when the message is read. */
  readonly light: number | null;
  /** The torch has gone out. */
  readonly late: boolean;
}

/** The hatch opens and the thing jumps out … */
export const HATCH = 0.45;
/** … the tongue gets it … */
export const TONGUE = 1.25;
/** … it has been swallowed, and the chameleon changes its colour. */
export const COLOUR = 1.6;
/** From the last letter to the next message. */
export const OPEN = 3;
export const PARTY = 4.2;
