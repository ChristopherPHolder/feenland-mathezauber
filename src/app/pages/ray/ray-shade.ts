import { clamp01 } from '../../shared/three/motion';

/*
 * The shadow of the palace wall, which creeps over the hedges and through the hall while the sun
 * goes down: its battlements and onion towers show in the edge. The 3D world lets it fall from a
 * wall nobody sees, the flat scene paints it. Counted in cells, with the middle of the picture at 0.
 */

/** From one tooth of the wall to the next, and how far one stands out. */
const TOOTH = 1.1;
const OUT = 0.5;
/** Every so many teeth there is a tower. */
const TOWER = 4;

type Corner = readonly [out: number, along: number];
/** An onion on a neck, from its foot to its other foot. */
const ONION: readonly Corner[] = [
  [0, -0.5],
  [0.7, -0.42],
  [0.8, -0.62],
  [1.05, -0.66],
  [1.35, -0.42],
  [1.55, -0.12],
  [1.9, 0],
  [1.55, 0.12],
  [1.35, 0.42],
  [1.05, 0.66],
  [0.8, 0.62],
  [0.7, 0.42],
  [0, 0.5],
];
/** The edge of the shadow, `long` cells to either side; at 0 out it is where `reachOf` says. */
export function wallEdge(long: number): readonly Corner[] {
  const many = Math.ceil(long / TOOTH);
  return Array.from({ length: many * 2 + 1 }, (_, n): readonly Corner[] => {
    const along = (n - many) * TOOTH;
    if ((n - many + 2) % TOWER === 0) return ONION.map(([out, at]) => [out, along + at]);
    const half = TOOTH * 0.27;
    return [
      [0, along - half],
      [OUT, along - half],
      [OUT, along + half],
      [0, along + half],
    ];
  }).flat();
}
/** The furthest anything sticks out of the edge. */
export const FURTHEST = Math.max(...ONION.map(([out]) => out));

/** How far to the right the shadow has come in a picture that is `half` cells wide to each side. */
export const reachOf = (gone: number, half: number): number =>
  -half - FURTHEST - 0.3 + clamp01(gone) * (2 * half + FURTHEST + 0.6);
