import type { Help } from './nuts-game';
import type { Parts, Roll } from './nuts-machine';
import type { NutKind } from './nuts-stages';

/** Nuts that are rolling just now. */
export interface FrameRun {
  /** A number of its own for every time the flap opens. */
  readonly id: number;
  readonly rolls: readonly Roll[];
  /** After so many the flap stays shut. */
  readonly until: number;
}
/**
 * Everything a scene needs to draw one moment. The 3D world and the flat scene draw the same frame
 * and decide nothing.
 */
export interface NutFrame {
  /** A number of its own for every fresh machine. */
  readonly game: number;
  readonly rows: number;
  /** As they were when the flap opened: a scene tips the switches while the nuts roll. */
  readonly parts: Parts;
  /** Which of them are screwed on. */
  readonly fixed: readonly boolean[];
  /** Empty places show their pegs. */
  readonly pegs: boolean;
  readonly nuts: readonly NutKind[];
  /** So many have room on the branch. Where there is no nut yet, a ring waits for it. */
  readonly slots: number;
  /** Boards that the child has turned over. */
  readonly turned: readonly number[];
  /** The owl that a nut has woken up. */
  readonly awake: number | null;
  /** The golden one of them. */
  readonly gold: number | null;
  /** What every basket is for: a kind, a number, or null where none stands. */
  readonly baskets: readonly (NutKind | number | null)[];
  /** The squirrel stands under this place with its basket. Null: it sits on the oak and watches. */
  readonly squirrel: number | null;
  /** The places at the bottom are for the squirrel, not for baskets. */
  readonly stands: boolean;
  /** The place under a mouse or in the focus. */
  readonly cursor: number | null;
  readonly help: Help | null;
  readonly run: FrameRun | null;
  /** How often the wind has let the nuts go, and how near the next time is (0 to 1). */
  readonly gusts: number;
  readonly near: number | null;
  /** The share of the time that is over: so many leaves are down. Null without the wind. */
  readonly gone: number | null;
  readonly mood: 'play' | 'glad' | 'sad' | 'party';
}

/** After everything has landed: long enough to see where. */
export const LOOKS = 1.7;
/** Before the next machine comes, and before the next nut on the same machine. */
export const SHOW = 3;
export const NEXT = 1.5;
/** The feast at the end, before the finish card comes. */
export const PARTY = 4;

/** The owl that one of these nuts has landed on. */
export const wokenBy = ({ rolls, until }: FrameRun): number | null =>
  rolls.slice(0, until).flatMap(({ steps }) => steps.filter(({ owl }) => owl))[0]?.place ?? null;
