/*
 * The time as the shadow of the rain cloud: it travels over the town from the left edge to the right
 * one, and the sunny part gets smaller. The 3D world and the flat scene use the same outline.
 */

/** The lumps along the edge of the cloud: how high they are, and how far they stick out. */
const LUMPS = [0.9, 1.25, 0.8, 1.1, 0.95, 1.3, 0.85, 1.05] as const;
/** The shadow has a soft rim that comes a little before it. */
export const RIM = 0.16;

export type ShadowPoint = readonly [x: number, y: number];

/**
 * The outline of the shadow with its lumpy front at `x` 0 and everything else to the left of it.
 * `unit` is about as long as a street.
 */
export function shadowOutline(
  wide: number,
  high: number,
  unit: number,
  rim = 0,
): readonly ShadowPoint[] {
  const points: ShadowPoint[] = [];
  const grow = rim * unit;
  let y = -unit;
  for (let n = 0; y < high + unit; n++) {
    const r = unit * 0.62 * LUMPS[n % LUMPS.length]!;
    // Every lump is the right half of a circle, flattened a little.
    for (let k = 0; k <= 14; k++) {
      const turn = -Math.PI / 2 + (k / 14) * Math.PI;
      points.push([Math.cos(turn) * (r * 0.72) + grow, y + r + Math.sin(turn) * r]);
    }
    y += r * 2;
  }
  return [...points, [-wide, y], [-wide, -unit]];
}

/** How far the lumps stick out: so far before the picture the shadow waits. */
export const lumpOf = (unit: number): number => unit * (0.62 * 1.3 * 0.72 + RIM);

/** Where the front is on its way from `from` to `to`, when so much of the time is gone. */
export const frontAt = (cloud: number, from: number, to: number, unit: number): number =>
  from - lumpOf(unit) + (to - from + lumpOf(unit) * 1.15) * cloud;

/** The first drops fall when the shadow is well over the town, and there are more and more. */
export const dropsAt = (cloud: number, many: number): number =>
  cloud >= 1 ? many : Math.round(Math.max(0, (cloud - 0.55) / 0.45) * many * 0.4);
