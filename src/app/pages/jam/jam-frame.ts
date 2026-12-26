import { type Crawler, friendOf, type Leaf, wantsOut } from './jam-leaf';

/** Pulled to here; the ladybird also changes her row. */
export interface Held {
  readonly id: string;
  readonly at: number;
  readonly lane?: number;
}

/**
 * Everything a scene needs to draw one moment. The 3D world and the flat scene draw the same frame
 * and decide nothing.
 */
export interface JamFrame {
  /** A number of its own for every leaf: a new one grows out of the branch. */
  readonly game: number;
  /** The leaf as it was at first: it says where the flowers are. */
  readonly start: Leaf;
  readonly leaf: Leaf;
  /** The caterpillar under the finger, and where that has pulled it, in parts of a cell. */
  readonly held: Held | null;
  /** Who has crawled off this leaf, in this order. */
  readonly out: readonly string[];
  /** Who already hangs on the branch from the leaves before, and how many it will be in the end. */
  readonly cocoons: readonly string[];
  readonly total: number;
  /** The lamp shines on these. */
  readonly lit: readonly string[];
  /** "Pull me": these wiggle while a child learns the game. */
  readonly calls: readonly string[];
  /** Somebody could not get further that way. */
  readonly bumps: number;
  readonly bump: { readonly id: string; readonly way: 1 | -1 } | null;
  /** The snail has been here and has taken a bite. */
  readonly bitten: boolean;
  /** The butterflies of this level. */
  readonly fly: number;
  readonly mood: 'play' | 'free' | 'hatch';
}

/** Where somebody shows now: under the finger, or tied to the one who is, or in its place. */
export function shownAt({ leaf, held }: Pick<JamFrame, 'leaf' | 'held'>, one: Crawler): Crawler {
  if (!held) return one;
  if (held.id === one.id) return { ...one, at: held.at, lane: held.lane ?? one.lane };
  const friend = friendOf(leaf, one);
  return friend?.id === held.id ? { ...one, at: one.at + held.at - friend.at } : one;
}

/** Where the two of them want to go: to the right of a row, or above a column. */
export const flowersOf = (leaf: Leaf): readonly Crawler[] => leaf.crawlers.filter(wantsOut);

/** From the leaf onto the branch and into a cocoon, in seconds. */
export const LEAVE = 1.7;
/** Between a free leaf and the next one. */
export const NEXT_LEAF = 2.3;
/** The cocoons open and the butterflies fly off before the finish card comes. */
export const HATCH = 4.8;
