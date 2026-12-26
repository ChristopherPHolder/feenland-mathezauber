import { clamp01 } from '../../shared/three/motion';
import { type Bit, box } from '../../shared/bits/bits';
import type { Grid } from './snow-field';
import { BESIDE, type SnowLayout } from './snow-layout';

/*
 * How the snow piles up while the time runs out: a bank climbs up the huts, the trees and the
 * striped poles behind the field, and drifts grow along the path and at the edges of the picture.
 * The field and its letters stay clear. The 3D world and the flat scene both draw this plan.
 */

// ---- Behind the field, in the units of the village: the snow at 0, one unit high ----------------------------

export const BANKS = ['back', 'front'] as const;
export type Bank = (typeof BANKS)[number];
/** The upper edge of a bank as a wavy line; `bankUp` moves it. */
export const bankWave = (bank: Bank, x: number): number =>
  bank === 'back'
    ? 0.075 + 0.045 * Math.sin(x * 3.1 + 1) + 0.02 * Math.sin(x * 7.3)
    : 0.04 + 0.04 * Math.sin(x * 2.3 + 4) + 0.018 * Math.sin(x * 5.9 + 2);
/** In the end only the roofs and the tips of the trees look out. */
export const bankUp = (gone: number): number => -0.15 + 0.43 * clamp01(gone);

/** Poles that mark the way in deep snow: every stripe that has gone is a part of the time. */
export const POLES = [
  -5.7, -4.05, -3.2, -2.45, -0.62, -0.1, 0.42, 1.62, 2.7, 3.35, 4.1, 5.6,
] as const;
const STRIPE = 0.075;
export const poleBits = (x: number): readonly Bit[] =>
  Array.from({ length: 6 }, (_, n) =>
    box(n % 2 ? '#ffffff' : '#e03e52', x, -(n + 0.5) * STRIPE, 0.055, STRIPE, {
      r: 0.004,
      deep: 0.05,
    }),
  );

/** A grey sky comes with the snow, and the ground gets a little darker than the fresh drifts. */
export const STORMY = '#93a5c6';
export const SHADY = '#d3deef';

// ---- On the field's side: in squares from the lower left corner --------------------------------------------

export interface Drift {
  readonly x: number;
  readonly y: number;
  readonly wide: number;
  readonly high: number;
}
/** How high the poles beside the field are. */
export const TALL = 2.6;
/** On either side of the field, where there is room: a pole, and the drifts round it. */
export function besideAt(at: SnowLayout, { columns, rows }: Grid) {
  const from = -at.left / at.cell;
  const to = (at.width - at.left) / at.cell;
  return [
    { edge: from, room: -from - BESIDE - 0.1, way: 1 },
    { edge: to, room: to - columns - 0.35, way: -1 },
  ]
    .filter(({ room }) => room > 0.9)
    .map(({ edge, room, way }) => {
      const wide = Math.min(room, 2.4) / 2;
      return { edge, x: edge + way * (room - wide), y: rows * 0.3, wide };
    });
}
/** `spare` is how many more squares show left and right of the scene. */
export function driftsAt(at: SnowLayout, grid: Grid, gone: number, spare = 0): readonly Drift[] {
  const share = clamp01(gone);
  if (!share) return [];
  const from = -at.left / at.cell - spare;
  const to = (at.width - at.left) / at.cell + spare;
  const drifts: Drift[] = [];
  // In front of the path, up to the paws of the dogs.
  for (let n = 0; from + n * 1.15 < to + 0.6; n++) {
    const lump = 0.75 + ((n * 5) % 4) * 0.14;
    drifts.push({
      x: from + n * 1.15,
      y: at.lane - 1.05 - ((n * 3) % 2) * 0.12,
      wide: 0.95 * lump * (0.5 + share * 0.5),
      high: 0.75 * lump * share,
    });
  }
  // At the edges, as far as there is room beside the numbers.
  for (const { edge, x, y, wide } of besideAt(at, grid)) {
    for (let n = 0; n < grid.rows; n++) {
      const lump = 0.75 + ((n * 3 + (x > 0 ? 1 : 0)) % 4) * 0.08;
      drifts.push({
        x: edge,
        y: n + 0.4,
        wide: wide * 1.8 * lump * share,
        high: 0.7 * lump * share,
      });
    }
    drifts.push({ x, y: y - 0.2, wide: wide * (0.5 + 0.5 * share), high: TALL * 0.86 * share });
  }
  return drifts;
}
export const MOST_DRIFTS = 70;
