import { ball, type Bit, box, type Corner, line, shape } from '../../shared/bits/bits';
import { ART } from './museum-art';
import { both, DARK_GOLD, DARK_WOOD, GOLD, INK, WHITE, WOOD } from './museum-art-old';
import type { ThingId } from './museum-things';

/** Things that hold other things: the chest from the attic and the board with something missing. */

/** The same picture, smaller and somewhere else. */
const small = (
  bits: readonly Bit[],
  size: number,
  x: number,
  y: number,
  z: number,
): readonly Bit[] =>
  bits.map((bit) => {
    const far = bit.kind === 'line';
    return {
      ...bit,
      x: bit.x * size + x,
      y: bit.y * size + y,
      w: bit.w * size + (far ? x : 0),
      h: bit.h * size + (far ? y : 0),
      r: bit.r * size,
      z: bit.z * size + z,
      deep: bit.deep * size,
      ...(bit.points && { points: bit.points.map(([px, py]): Corner => [px * size + x, py * size + y]) }), // prettier-ignore
    };
  });

/** So far from the middle stand the things in the chest and on the board; the signs know it too. */
export const CHEST_STEP = 1.42;
export const BOARD_STEP = 1.3;

/** An old chest with its lid up, and three things looking out of it. */
export const chestBits = (things: readonly ThingId[]): readonly Bit[] => [
  // The lid at the back, with its lining
  box(DARK_WOOD, 0, -2.75, 4.5, 2.1, { r: 0.35, z: 0, deep: 0.3 }),
  box('#a8344a', 0, -2.7, 4.1, 1.7, { r: 0.25, z: 0.3, deep: 0.03 }),
  box('#4a2c18', 0, -1.4, 4.3, 0.9, { r: 0.05, z: 0.3, deep: 0.1 }),
  ...things.flatMap((id, n) => small(ART[id], 0.36, (n - 1) * CHEST_STEP, -1.25, 0.45)),
  // The front with room for the signs
  box(WOOD, 0, -0.68, 4.5, 1.36, { r: 0.1, z: 0.9, deep: 0.35 }),
  ...both((side) => [box(GOLD, side * 2.12, -0.68, 0.26, 1.4, { r: 0.06, z: 1.22, deep: 0.08 })]),
  line(DARK_GOLD, [-2.2, -1.32], [2.2, -1.32], 0.12, { z: 1.25, deep: 0.1 }),
];

/** Something is missing between two things: this one, a question mark, that one. */
export const boardBits = ([one, other]: readonly [ThingId, ThingId]): readonly Bit[] => [
  ...both((side) => [
    line(DARK_WOOD, [side * 1, -0.9], [side * 1.5, -0.1], 0.24, { z: 0, deep: 0.24 }),
  ]),
  box(DARK_WOOD, 0, -2.4, 4.5, 3.1, { r: 0.2, z: 0.1, deep: 0.25 }),
  box('#fbf3e2', 0, -2.4, 4.15, 2.75, { r: 0.12, z: 0.35, deep: 0.03 }),
  ...small(ART[one], 0.33, -BOARD_STEP, -1.95, 0.4),
  ...small(ART[other], 0.33, BOARD_STEP, -1.95, 0.4),
  // The empty place between them
  box(GOLD, 0, -2.62, 1, 1.4, { r: 0.18, z: 0.4, deep: 0.1 }),
  line(INK, [-0.2, -2.95], [-0.08, -3.1], 0.15, { z: 0.52, deep: 0.05 }),
  line(INK, [-0.08, -3.1], [0.14, -3.06], 0.15, { z: 0.52, deep: 0.05 }),
  line(INK, [0.14, -3.06], [0.2, -2.86], 0.15, { z: 0.52, deep: 0.05 }),
  line(INK, [0.2, -2.86], [0, -2.62], 0.15, { z: 0.52, deep: 0.05 }),
  line(INK, [0, -2.62], [0, -2.48], 0.15, { z: 0.52, deep: 0.05 }),
  ball(INK, 0, -2.2, 0.2, 0.2, { z: 0.52, deep: 0.05 }),
  // Time runs from the left to the right.
  line(DARK_GOLD, [-1.75, -1.28], [1.5, -1.28], 0.14, { z: 0.4, deep: 0.06 }),
  shape(DARK_GOLD, [[1.4, -1.52], [1.85, -1.28], [1.4, -1.04]], { z: 0.4, deep: 0.06 }), // prettier-ignore
];

// ---- What stands in the hall itself ------------------------------------------------------------------

/** The earth from the top down; the deepest layer is rock. */
const EARTH = ['#a57d50', '#c29b66', '#d8b985', '#b0a08a'];
const PEBBLES = ['#8b6a45', '#a98354', '#bd9c68', '#8f8270'];
/** A cut through the ground behind glass, four units high and so wide, with so many layers. */
export function groundBits(wide: number, layers: number): readonly Bit[] {
  const high = 4 / layers;
  const half = wide / 2;
  const blades = Math.round(wide * 3);
  return [
    box(DARK_GOLD, 0, -1.95, wide + 0.24, 4.2, { r: 0.12, z: -0.1, deep: 0.1 }),
    ...Array.from({ length: layers }, (_, n) => {
      const color = n === layers - 1 ? 3 : n;
      const top = -4 + n * high;
      return [
        box(EARTH[color]!, 0, top + high / 2, wide, high, { r: 0.02, z: 0, deep: 0.1 }),
        // Pebbles here and there, always the same ones
        ...Array.from({ length: Math.round(wide * 1.4) }, (_, k) => {
          const x = -half + 0.2 + ((k * 0.618 + n * 0.37) % 1) * (wide - 0.4);
          const y = top + high * (0.2 + 0.68 * ((k * 0.414 + n * 0.23) % 1));
          return ball(PEBBLES[color]!, x, y, 0.09 + 0.05 * (k % 3), 0.07 + 0.03 * (k % 2), { z: 0.1, deep: 0.02 }); // prettier-ignore
        }),
        ...(n
          ? [line(PEBBLES[color]!, [-half, top], [half, top], 0.035, { z: 0.1, deep: 0.02 })]
          : []),
      ];
    }).flat(),
    // Grass on top
    box('#5f9e4c', 0, -4.03, wide + 0.1, 0.16, { r: 0.06, z: 0.02, deep: 0.16 }),
    ...Array.from({ length: blades }, (_, k) => {
      const x = -half + ((k + 0.5) / blades) * wide;
      return shape(k % 2 ? '#5f9e4c' : '#7fbb5e', [[x - 0.09, -4.05], [x + 0.09, -4.05], [x + 0.05 * ((k % 3) - 1), -4.24 - 0.05 * (k % 2)]], { z: 0.1, deep: 0.05 }); // prettier-ignore
    }),
  ];
}

/** Where the flags of the rope hang, in units over the plinth. */
export const FLAG_UP = 5.05;
/** The time rope: posts with flags, so far apart, and a rope that hangs between them. */
export const ropeBits = (pieces: number, step: number): readonly Bit[] => [
  ...Array.from({ length: pieces }, (_, n) => {
    const x = (n - pieces / 2) * step;
    const sag = [0, 0.62, 0.94, 0.94, 0.62, 0].map((y, k): [number, number] => [x + (k / 5) * step, -4.1 + y * 0.9]); // prettier-ignore
    return sag.slice(1).map((to, k) => line('#c8384c', sag[k]!, to, 0.2, { z: -0.5, deep: 0.2 }));
  }).flat(),
  ...Array.from({ length: pieces + 1 }, (_, n) => {
    const x = (n - pieces / 2) * step;
    return [
      line(DARK_GOLD, [x, 0], [x, -4.6], 0.16, { z: -0.4, deep: 0.2 }),
      ball(GOLD, x, -4.1, 0.4, 0.4, { z: -0.3, deep: 0.2 }),
      box('#c8384c', x, -FLAG_UP, step * 0.92, 1.24, { r: 0.2, z: -0.3, deep: 0.12 }),
      box(WHITE, x, -FLAG_UP, step * 0.92 - 0.22, 1.02, { r: 0.14, z: -0.18, deep: 0.03 }),
    ];
  }).flat(),
];
