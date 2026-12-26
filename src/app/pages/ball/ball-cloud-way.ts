import { type BallLayout, MOON, type Spot } from './ball-layout';

/**
 * The cloud that comes over the moon while the clock runs. It covers the same piece of the moon
 * every second, so half of the moon is half of the time. Counted in cells, as in the layout.
 */

/** So much of a disc of radius 1 lies on the left of `x`. */
export function leftOf(x: number): number {
  const at = Math.max(-1, Math.min(1, x));
  return 0.5 + (at * Math.sqrt(1 - at * at) + Math.asin(at)) / Math.PI;
}
/** The other way round: where the edge has to be, to cover so much of it. */
function edgeOf(share: number): number {
  let [from, to] = [-1, 1];
  for (let n = 0; n < 20; n++) {
    const middle = (from + to) / 2;
    if (leftOf(middle) < share) from = middle;
    else to = middle;
  }
  return (from + to) / 2;
}
/** Where the bumpy front of the cloud is; null: it is away, beyond the left edge of the picture. */
export function cloudFront(gone: number | null, { cx, cell }: BallLayout): number {
  if (gone === null) return -cx / cell - 0.9;
  const share = Math.max(0, Math.min(1, gone));
  // Its front has bumps: at first it only just does not touch, in the end nothing looks out.
  return edgeOf(share) * MOON - 0.35 + share * 0.6;
}

/** Little lights along the hedge that go out one after the other as the cloud comes. */
export const LIGHTS = 14;
export const lightSpots = ({ cx, cell, width, hedge }: BallLayout): readonly Spot[] =>
  Array.from({ length: LIGHTS }, (_, n) => ({
    x: (((n + 0.5) / LIGHTS) * width - cx) / cell,
    y: hedge - 0.06 - ((n * 0.618) % 1) * 0.22,
  }));
/** How bright light number `n` is, 0 to 1. */
export const lightLeft = (n: number, gone: number | null): number =>
  Math.max(0, Math.min(1, n + 1 - (gone ?? 0) * LIGHTS));
