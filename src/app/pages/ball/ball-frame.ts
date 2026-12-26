import type { Help, Who } from './ball-game';
import { DANCE, FLY } from './ball-layout';
import type { Wing } from './ball-wings';

/** What Nox is doing: it watches, looks for a trio, has found one, or has seen none. */
export type NoxMood = 'watches' | 'looks' | 'calls' | 'dozes';
/**
 * Everything a scene needs to draw one moment. The 3D world and the flat scene draw the same frame
 * and decide nothing.
 */
export interface BallFrame {
  /** A number of its own for every fresh garden. */
  readonly game: number;
  /** They dance already, and nobody can send them back. */
  readonly there: readonly Wing[];
  readonly field: readonly (Wing | null)[];
  /** Places whose butterflies are on the floor, in this order. */
  readonly picked: readonly number[];
  /** A number of its own for every dance. Null: nobody is dancing. */
  readonly dance: number | null;
  readonly want: number;
  readonly found: readonly Who[];
  /** Null: Nox is not here. */
  readonly nox: NoxMood | null;
  /** The place under a mouse or in the focus. */
  readonly cursor: number | null;
  readonly help: Help | null;
  /** How often a cloud has come over the moon, and how much of it the next one covers (0 to 1). */
  readonly clouds: number;
  readonly near: number | null;
  readonly mood: 'play' | 'glad' | 'sad' | 'party';
}

/** When the third has come: a moment to look, and then it is judged. */
export const JUDGES = FLY + 0.25;
/** The dance, until they are off. */
export const DANCES = DANCE + 0.1;
/** Three that do not fit stay on the floor so long, to look at why. */
export const LOOKS = 4;
/** Before the next garden comes, when nobody had to dance. */
export const SHOW = 1.8;
/** Nox looks for a trio, and then calls one after the other. */
export const THINKS = 1.7;
export const CALLS = 0.5;
export const DOZES = 1.8;
/** The feast at the end, before the finish card comes. */
export const PARTY = 4;
