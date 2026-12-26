import type { Beast, Pile } from './farm-rules';

/** One of the two farms as it is to be drawn. */
export interface FrameFarm {
  readonly herd: readonly Beast[];
  readonly goods: Pile;
  /** So many animals fit into its yard. A new piece of fence makes it bigger. */
  readonly places: number;
}
/**
 * Everything a scene needs to draw one moment. The 3D world and the flat scene draw the same frame
 * and decide nothing.
 */
export interface FarmFrame {
  /** A number of its own for every new farm: nothing of the old one walks or flies on. */
  readonly number: number;
  /** The child's farm, and in a match the fox's. */
  readonly farms: readonly FrameFarm[];
  /** So many trays of ten stand ready for each good. */
  readonly trays: Pile;
  /** What the trucks on the road ask for; null: the place is empty. */
  readonly trucks: readonly (Pile | null)[];
  /** Filled and on its way: which truck, and by whom. */
  readonly leaves: { readonly n: number; readonly truck: number; readonly who: 0 | 1 } | null;
  /** How many nights have passed; it becomes dark once for each. */
  readonly nights: number;
  /** The sun of the bonus has gone down. */
  readonly late: boolean;
  /** The share of the day that is over: so far the evening has come. Null without a clock. */
  readonly gone: number | null;
  /** How often somebody wanted what they cannot pay. */
  readonly noes: number;
  readonly mood: 'play' | 'night' | 'full' | 'party';
  /** Who is glad about it. */
  readonly glad: 0 | 1;
}

/** An animal walks from the gate to its place. */
export const WALK = 0.8;
/** It gets dark, and in the middle of the night the animals give. */
export const DUSK = 0.75;
/** From "good night" to the next morning. */
export const NIGHT = 1.9;
/** A full truck is loaded and drives off. */
export const FULL = 2.3;
export const PARTY = 4.2;
