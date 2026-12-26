import type { AvatarSpec } from '../../core/players/avatar-spec';
import type { TripId } from './suitcase-levels';
import type { Thing } from './suitcase-things';

/** A new thing is held up over the open case, then drops in. */
export const SHOW_SECONDS = 1.25;
/** The very first one takes longer: the whole sentence is said. */
export const FIRST_SHOW_SECONDS = 2.3;
/** What stays at home is held up a little longer: the list changes in the middle. */
export const HOME_SECONDS = 1.7;
export const DROP_SECONDS = 0.5;
/** Two things of the list are held up side by side, then change over and stay up a moment. */
export const PAIR_SECONDS = 1.9;
export const CHANGE_SECONDS = 0.7;
export const CHANGED_SECONDS = 1.6;
/** The dragon breathes in, sneezes, and everything has landed on the shelf. */
export const INHALE_SECONDS = 0.7;
export const SCATTER_SECONDS = 1.15;
export const SNEEZE_SECONDS = INHALE_SECONDS + SCATTER_SECONDS;
/** A thing the child packs flies this long; the next tap need not wait for it. */
export const FLY_SECONDS = 0.5;
/** What the dragon packed itself hops back in, one thing after the other. */
export const ALONG_SECONDS = 1.25;
export const ALONG_GAP = 0.1;
/** Looking again: each thing is held up this long. */
export const PEEK_SECONDS = 0.95;
/** The lid falls shut and the catches snap. */
export const CLOSE_SECONDS = 0.9;
/** The last case: it stands up, gets its sticker, and off they go. */
export const FINALE_SECONDS = 3.6;
/** The sticker lands this long into the finale. */
export const STICKER_SECONDS = 1.3;

export interface PlacedThing extends Thing {
  /** Its place on the shelf. */
  readonly cell: number;
  /** In the case (or on its way in). */
  readonly packed: boolean;
}

export type CaseMood = 'wait' | 'happy' | 'oops' | 'proud';

/** Everything the scene shows: the 3D world and the flat scene draw the same frame. */
export interface SuitcaseFrame {
  readonly things: readonly PlacedThing[];
  /** Places on the shelf; some may be empty. */
  readonly cells: number;
  readonly trip: TripId;
  readonly hero: AvatarSpec;
  /** The travel dragon's id (`DRAGONS`). */
  readonly dragon: string;
  readonly open: boolean;
  /** Held up over the case for everyone to see. */
  readonly shown: string | null;
  /** Two things of the list held up side by side, left and right: they change places in it. */
  readonly pair: readonly [string, string] | null;
  /** Who holds it up: whoever picked it. */
  readonly by: 'dragon' | 'hero';
  /** What is held up comes off the list: it stays at home. */
  readonly takenOut: boolean;
  /** The child is choosing what goes in next. */
  readonly choosing: boolean;
  /** The list goes back in last thing first. */
  readonly backwards: boolean;
  readonly golden: boolean;
  readonly mood: CaseMood;
  /** They play with the balloon: it waits outside, and the time track lies across the top. */
  readonly timed: boolean;
  /** Share of the time left until the balloon is off, or null while nobody packs. */
  readonly timer: number | null;
  /** The list is being packed right now, not shown again. */
  readonly packing: boolean;
  /** Stickers on the case, in level order. */
  readonly stickers: readonly boolean[];
  /** The last case is packed: they set off. */
  readonly leaving: boolean;
  /** The thing last tapped by mistake. */
  readonly slip: string | null;
  // Counters: a world plays an event once each time one goes up.
  readonly sneezes: number;
  readonly packs: number;
  readonly slips: number;
  readonly closes: number;
}
