import type { Dragon } from '../../core/dragons/dragons';
import type { Outfit } from '../../core/dragons/treasures';
import type { Hit, SpriteId } from './duel';

/** Day for the meadow sprites, a sunset for the sky sprites, a starry night for the last two. */
export type DuelSky = 'day' | 'dusk' | 'night';

/** What the arena shows; the page owns the duel. */
export interface ArenaFrame {
  readonly dragon: Dragon;
  /** The dragon's form: 0 the hatchling, 1 young, 2 final. */
  readonly form: number;
  /** The treasures it wears. */
  readonly outfit?: Outfit;
  readonly sprite: SpriteId;
  readonly sky: DuelSky;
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
}

export function skyFor(stage: number): DuelSky {
  return stage <= 3 ? 'day' : stage <= 6 ? 'dusk' : 'night';
}

/** The dragon winds up for this long before its attack leaves its mouth. */
export const WIND_SECONDS = 0.16;
/** The attack's flight from mouth to sprite. */
export const FLIGHT_SECONDS = 0.42;
/** When the attack lands after a right answer; the impact sound waits for it. */
export const IMPACT_SECONDS = WIND_SECONDS + FLIGHT_SECONDS;
