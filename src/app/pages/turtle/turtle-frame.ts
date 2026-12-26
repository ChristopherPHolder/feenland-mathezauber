import { isField, type Land, type Place, type Region, type Shell, type Tile } from './turtle-land';

/** The land a tile will join, and the tile in the child's hand over the shell. */
export interface Held {
  /** As it will be once it lies there. */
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
  /** On a rainbow all sorts of animals meet: who came first is first. */
  readonly visitors: Visitors;
  /** Fields at the edge of the shell where the wished-for river falls into the sea. */
  readonly falls: readonly number[];
  /** The landscape that is being counted. */
  readonly counting: Region | null;
  /** Counts the moments a scene acts out: tiles laid, wrong numbers, right ones, and the gull. */
  readonly laid: number;
  readonly misses: number;
  readonly cheers: number;
  readonly gulls: number;
  readonly mood: 'build' | 'count' | 'walk';
}

export type Visitors = Readonly<Record<number, readonly Land[]>>;
/** One animal from every house on every field of these landscapes, in this order. */
export function settlers(
  { spots }: Shell,
  regions: readonly Region[],
): Pick<TurtleFrame, 'animals' | 'visitors'> {
  const animals = spots.map(() => 0);
  const visitors: Record<number, Land[]> = {};
  for (const { land, fields, houses } of regions)
    for (const at of fields) {
      animals[at]! += houses;
      if (!isField(spots[at]!))
        visitors[at] = [...(visitors[at] ?? []), ...Array.from({ length: houses }, () => land)];
    }
  return { animals, visitors };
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
