import type { Cell, Part, Pose } from './robots-parts';
import type { Belly } from './robots-solver';

/** A part in the belly. */
export interface Lying {
  /** Which of the parts on the table it was. */
  readonly piece: number;
  readonly part: Part;
  readonly pose: Pose;
  readonly rusty?: boolean;
  readonly at: Cell;
}

/**
 * Everything a scene needs to draw one moment. The 3D world and the flat scene draw the same frame
 * and decide nothing.
 */
export interface RobotsFrame {
  /** A number of its own for every robot of a round. */
  readonly game: number;
  /** Which robot, from 1. */
  readonly robot: number;
  readonly belly: Belly;
  readonly lying: readonly Lying[];
  /** Where the part in the child's hand would go. */
  readonly preview: Lying | null;
  /** The lamp shines on this square, on this part, or shows where one goes. */
  readonly corner: Cell | null;
  readonly wrong: number | null;
  readonly hint: Lying | null;
  /** How often it has hiccuped. */
  readonly hiccups: number;
  /** How near the hiccup is, from 0 to 1; null without a timer. */
  readonly near: number | null;
  /** The others of this round, once all of them are awake. */
  readonly friends: readonly number[];
  readonly mood: 'sleep' | 'awake' | 'party';
}

/** The lid shuts, the eyes open, and off it goes. */
export const LID = 0.55;
export const WAKES = 0.9;
/** What it does when it is awake, before the next robot rolls in. */
export const SHOW = 4;
/** All of them together, before the finish card comes. */
export const PARTY = 4.4;
/** The part that a hiccup throws out is on its way back to the table. */
export const HIC = 0.8;
