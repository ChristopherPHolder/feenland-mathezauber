import { clamp01 } from '../../shared/three/motion';
import { turnOf } from '../../shared/three/time-gone';
import { DISTANCE, type Layout, PITCH, type Point } from './wash-layout';

/*
 * The rain that is on its way, as something in the sky: one cloud after the other comes up from the
 * left, until they cover the sun and the whole sky over the garden. The 3D world and the flat scene
 * both paint this plan.
 */

const PUFFS = 9;
/** Up and down a little, so that they make one ragged cloud and no string of beads. */
const HIGH = [0.1, 0.5, -0.05, 0.35, 0.6];

/** A cloud where it shows in the plane of the lines; it is about 1.8 times as wide as its size. */
export interface Puff extends Point {
  readonly size: number;
}
/** Half of the garden's width, in units. */
const halfOf = (at: Layout): number => at.width / 2 / at.scale;

/** `spare` is how much more sky there is on either side, in pixels. */
export function stormAt(at: Layout, gone: number, spare = 0): readonly Puff[] {
  const half = halfOf(at) + spare / at.scale;
  const apart = (2 * half) / (PUFFS - 1);
  const size = Math.max(2, apart * 1.35);
  return Array.from({ length: PUFFS }, (_, n) => {
    const turn = turnOf(gone, n, PUFFS, 2.4);
    return {
      x: -half + n * apart - (1 - turn) * 1.8,
      y: at.top + 0.72 + HIGH[n % HIGH.length]!,
      size: size * turn * (1 + (n % 3) * 0.12),
    };
  }).filter((one) => one.size > 0.01);
}
/** The sun has its place in the sky over the lines, where the clouds get to it late. */
export const sunAt = (at: Layout): Point => ({ x: halfOf(at) * 0.36, y: at.top + 1.2 });

/** From a fair cloud to a rain cloud, as red, green and blue from 0 to 255. */
const FAIR = [214, 224, 240] as const;
const RAIN = [104, 118, 160] as const;
export const cloudColor = (gone: number): string =>
  `rgb(${FAIR.map((one, n) => Math.round(one + (RAIN[n]! - one) * clamp01(gone * 1.1))).join(', ')})`;

/** Where something far behind the lines has to be to show at this place of their plane. */
export function behind({ x, y }: Point, z: number): Point {
  const [sin, cos] = [Math.sin(PITCH), Math.cos(PITCH)];
  const near = DISTANCE / (DISTANCE - y * sin);
  const up = y * cos * near;
  const back = (up * (DISTANCE - z * cos) + z * sin * DISTANCE) / (DISTANCE * cos + up * sin);
  return { x: (x * near * (DISTANCE - back * sin - z * cos)) / DISTANCE, y: back };
}
