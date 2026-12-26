import { clamp01 } from './motion';

/** What is left of a candle that has burned down. */
const STUMP = 0.1;

/** How high the wax still is, as a share of the new candle. */
export const waxLeft = (gone: number): number => 1 - (1 - STUMP) * clamp01(gone);
/** How far drip `n` has run down, as a share of the new candle; never further than to the foot. */
export function dripLength(gone: number, n: number): number {
  const runs = clamp01((gone - 0.02 - n * 0.12) / 0.4);
  return Math.min(waxLeft(gone), 0.06 + runs * 0.62);
}
