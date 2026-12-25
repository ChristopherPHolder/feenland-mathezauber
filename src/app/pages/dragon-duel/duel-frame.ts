import type { Dragon } from '../../core/dragons/dragons';
import type { Outfit } from '../../core/dragons/treasures';
import type { Hit, SpriteId } from './duel';

/** What the bars over the arena take from its edges, in pixels: the scene is framed in the rest. */
export interface ArenaRoom {
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

/** What the arena shows; the page owns the duel. */
export interface ArenaFrame {
  readonly dragon: Dragon;
  /** The dragon's form: 0 the hatchling, 1 young, 2 final. */
  readonly form: number;
  /** The treasures it wears. */
  readonly outfit?: Outfit;
  /** The sprite, and with it the place they fight in. */
  readonly sprite: SpriteId;
  readonly phase: 'intro' | 'fighting' | 'won' | 'napping';
  /** The sprite's charge from 0 to 1. */
  readonly charge: number;
  /** Counters: each new value plays its effect once. */
  readonly hits: number;
  readonly zaps: number;
  readonly giggles: number;
  /** The last hit was a critical, weak-spot or power hit: a bigger blast. */
  readonly big: boolean;
  /** The last hit, for its damage number and how hard it lands. */
  readonly hit: Hit | null;
  /** The storm (the boss's, or any sprite's in a rematch): a darker sky and a fiercer sprite. */
  readonly storm: boolean;
  /** A rematch: the sprite is back, a little bigger. */
  readonly rematch?: boolean;
  /** The duel just starts: both come in from the sides. */
  readonly entering?: boolean;
  readonly room?: ArenaRoom;
}

/** The entrance before the first sum: the names, and both fighters come in. */
export const ENTRANCE_SECONDS = 1.9;
/** The dragon winds up for this long before its attack leaves its mouth. */
export const WIND_SECONDS = 0.16;
/** The attack's flight from mouth to sprite. */
export const FLIGHT_SECONDS = 0.42;
/** When the attack lands after a right answer; the impact sound waits for it. */
export const IMPACT_SECONDS = WIND_SECONDS + FLIGHT_SECONDS;
