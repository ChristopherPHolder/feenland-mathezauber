import type { Land, Place, Region, Shell, Tile } from './turtle-land';

/** The land a tile will join, and the tile in the child's hand over the shell. */
export interface Held {
  readonly tile: Tile;
  readonly place: Place;
  /** The fields it would join. */
  readonly joins: readonly number[];
}

/**
 * Everything a scene needs to draw one moment. The 3D world and the flat scene draw the same frame
 * and decide nothing.
 */
export interface TurtleFrame {
  /** A number of its own for every land: a new one starts with a clean shell. */
  readonly game: number;
  readonly shell: Shell;
  readonly rival: Shell | null;
  readonly held: Held | null;
  /** The spots of the last tile laid here and on the neighbour's shell. */
  readonly last: readonly number[];
  readonly rivalLast: readonly number[];
  /** Animals that have hopped out, per field. */
  readonly animals: readonly number[];
  /** The landscape that is being counted. */
  readonly counting: Region | null;
  /** Counts the moments a scene acts out: tiles laid, wrong numbers, right ones, and the gull. */
  readonly laid: number;
  readonly misses: number;
  readonly cheers: number;
  readonly gulls: number;
  readonly mood: 'build' | 'count' | 'walk';
}

/** Who moves into which landscape. */
export const ANIMAL_OF = {
  meadow: 'bunny',
  forest: 'squirrel',
  lake: 'duck',
  sand: 'otter',
  mountain: 'lamb',
} as const satisfies Record<Land, string>;

/** From the hand to the shell, in seconds. */
export const DROP = 0.32;
/** The turtle gets up and walks off with the land on its back before the finish card comes. */
export const WALK = 4.6;
/** More animals than this on one field would only be a heap. */
export const MOST_ANIMALS = 4;
