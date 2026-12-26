import { clamp01 } from '../../shared/three/motion';
import { DEPTH, onScreen, PITCH, type WildLayout } from './wild-layout';

/*
 * The heat of the day: while the time runs out, the pool in front of the land dries up to a puddle.
 * Where the lowest step is water itself, it goes back from the shore instead. The first rain fills
 * it again. Counted in units of the land, so the 3D world and the flat scene show the same.
 */

/** Nobody stands further to the front than this. */
const FEET = DEPTH / 2 + 0.12;

export interface Pool {
  /** Its middle, and half of its width and of its depth. */
  readonly z: number;
  readonly rx: number;
  readonly rz: number;
}
/** How much land there is to see in front of the lowest row, from front to back. */
export const roomOf = (at: WildLayout): number =>
  Math.max(0, (at.height - onScreen(at, [0, 0, FEET])[1]) / (at.scale * Math.sin(PITCH)));

/** The pool lies in the middle of that; where there is hardly room it goes on under the desk. */
export function poolOf(at: WildLayout): Pool {
  const deep = Math.min(3.4, Math.max(1.3, roomOf(at) * 0.9));
  return { z: FEET + deep / 2, rx: Math.min(3.2, at.width / 2 / at.scale - 0.3), rz: deep / 2 };
}
/** So much of the pool is left: it never dries up altogether. */
export const waterLeft = (gone: number): number => 1 - 0.82 * clamp01(gone);

/** The outline of the pool, once around: a little crooked, 1 is as far as `rx` and `rz`. */
export const POOL_EDGE: readonly (readonly [x: number, z: number])[] = Array.from(
  { length: 40 },
  (_, n) => {
    const a = (n / 40) * Math.PI * 2;
    const far = 0.93 + 0.045 * Math.sin(a * 3 + 0.6) + 0.025 * Math.sin(a * 5 + 2);
    return [Math.cos(a) * far, Math.sin(a) * far];
  },
);
/** Cracks in the dry ground: from the middle to the edge and across, in shares of the pool. */
export const CRACKS: readonly (readonly (readonly [x: number, z: number])[])[] = [
  ...Array.from({ length: 11 }, (_, n) => {
    const a = ((n + 0.3 * Math.sin(n * 4.7)) / 11) * Math.PI * 2;
    return [0.24, 0.42, 0.6, 0.78].map((far, k): readonly [number, number] => {
      const bend = a + 0.11 * Math.sin(n * 2.3 + k * 2.1);
      return [Math.cos(bend) * far, Math.sin(bend) * far];
    });
  }),
  ...Array.from({ length: 11 }, (_, n) => {
    const far = 0.44 + 0.2 * ((n * 0.618) % 1);
    return [0, 0.5, 1].map((k): readonly [number, number] => {
      const a = ((n + k) / 11) * Math.PI * 2;
      const out = far + 0.05 * Math.sin(k * 5 + n);
      return [Math.cos(a) * out, Math.sin(a) * out];
    });
  }),
];
/** Pebbles on the bottom, in shares of the pool, with their size in units. */
export const PEBBLES: readonly (readonly [x: number, z: number, size: number])[] = [
  [-0.66, 0.2, 0.13],
  [-0.56, 0.34, 0.08],
  [0.5, -0.42, 0.11],
  [0.7, 0.16, 0.14],
  [0.26, 0.6, 0.1],
  [-0.24, -0.58, 0.09],
  [-0.34, 0.6, 0.07],
];

/** So high the bottom goes up to the front, where the lowest step is water: steeper with less room. */
const HIGH = 0.3;
/** The shore is never straight, and little islands come first. */
const bumps = (x: number, z: number): number =>
  0.05 * Math.sin(x * 1.15 + 0.7) * Math.cos(z * 1.3 + x * 0.35) +
  0.018 * Math.sin(x * 3.1 + z * 2);
/** How high the bottom is over the water when all the time is gone. */
export const bottomAt = (x: number, z: number, deep: number): number =>
  HIGH * Math.min((z - FEET - 0.15) / deep, 1) + bumps(x, z);
/** How much lower it still is: at the beginning there is nothing of it to be seen. */
export const sunk = (gone: number): number => (HIGH + 0.07) * (1 - clamp01(gone)) ** 1.35;
/** Where the water ends at `x`, from the back to the front. */
export function shoreAt(x: number, gone: number, deep: number): number {
  const low = sunk(gone);
  for (let z = FEET; z < FEET + deep + 1; z += 0.06) if (bottomAt(x, z, deep) > low) return z;
  return FEET + deep + 1;
}
/** How much shore can be seen, from front to back. */
export const shoreDeep = (at: WildLayout): number => Math.min(5, Math.max(1.2, roomOf(at)));

/**
 * At the foot of every step that stands in water a strip of beach comes out as well: `high` is how
 * far up, `edgeAt` how crooked it is.
 */
export const beachHigh = (gone: number): number => 0.5 * clamp01(gone);
export const edgeAt = (x: number): number =>
  1 + 0.14 * Math.sin(x * 1.9 + 0.4) + 0.08 * Math.sin(x * 4.3);
/** The steps that stand in water: the first has none before it. */
export const beaches = (water: readonly boolean[]): readonly number[] =>
  water.flatMap((_, tier) => (tier && water[tier - 1] ? [tier] : []));
