import { type Bit, box, shape } from '../../shared/bits/bits';
import { DARK_WOOD, HILLS, PINE } from './snow-looks';

// What stands behind the field: one drawing for the 3D world and the flat scene.

const house = (x: number, size: number, wall: string, roof: string): readonly Bit[] => {
  const at = (dx: number, dy: number): readonly [number, number] => [x + dx * size, dy * size];
  return [
    box(wall, x, -0.24 * size, 0.62 * size, 0.5 * size, { r: 0.02, deep: 0.1 }),
    shape(roof, [at(-0.44, -0.44), at(0, -0.86), at(0.44, -0.44)], { z: 0.08, deep: 0.06 }),
    shape(
      '#ffffff',
      [at(-0.47, -0.5), at(0, -0.95), at(0.47, -0.5), at(0.36, -0.5), at(0, -0.8), at(-0.36, -0.5)],
      { z: 0.13, deep: 0.05 },
    ),
    box(roof, x + 0.24 * size, -0.82 * size, 0.1 * size, 0.24 * size, { r: 0.01, deep: 0.06 }),
    box('#ffd766', x - 0.15 * size, -0.28 * size, 0.15 * size, 0.17 * size, {
      r: 0.02,
      z: 0.1,
      deep: 0.04,
    }),
    box('#ffd766', x + 0.16 * size, -0.28 * size, 0.15 * size, 0.17 * size, {
      r: 0.02,
      z: 0.1,
      deep: 0.04,
    }),
    box(DARK_WOOD, x, -0.13 * size, 0.13 * size, 0.27 * size, { r: 0.02, z: 0.1, deep: 0.04 }),
  ];
};
export const tree = (x: number, size: number): readonly Bit[] =>
  [0, 1, 2].flatMap((n) => {
    const [w, y] = [(0.3 - n * 0.07) * size, (-0.1 - n * 0.24) * size];
    return [
      shape(n % 2 ? PINE.light : PINE.dark, [
        [x - w, y],
        [x, y - 0.42 * size],
        [x + w, y],
      ]),
      shape(
        '#ffffff',
        [
          [x - w * 0.45, y - 0.23 * size],
          [x, y - 0.42 * size],
          [x + w * 0.45, y - 0.23 * size],
          [x, y - 0.17 * size],
        ],
        { z: 0.1, deep: 0.04 },
      ),
    ];
  });
/** The village at the edge of the wood, as a drawing: the snow at 0 and one unit high. */
export const VILLAGE: readonly Bit[] = [
  ...[-5.1, -4.4, -3.6, -2.75, 2.9, 3.7, 4.5, 5.3].flatMap((x, n) =>
    tree(x, 0.42 + (n % 3) * 0.09),
  ),
  ...house(-2.1, 0.5, '#e8a06a', '#a4452f'),
  ...tree(-1.62, 0.44),
  ...house(-1.1, 0.42, '#f2d08c', '#8c4a2c'),
  ...house(1.32, 0.46, '#d98a7a', '#7d3a35'),
  ...tree(0.9, 0.4),
  ...house(2.3, 0.52, '#f0c27a', '#9a4030'),
  ...tree(1.85, 0.5),
];
/** The corners of the mountains behind it, and of their white tops. */
export const PEAKS: readonly (readonly [x: number, high: number, wide: number])[] = [
  [-4.6, 0.86, 1],
  [-3, 1.12, 1.2],
  [-1.3, 0.9, 1],
  [0.1, 1.2, 1.25],
  [1.8, 0.94, 1.05],
  [3.3, 1.14, 1.2],
  [4.9, 0.88, 1],
];
export const mountainBits = (): readonly Bit[] =>
  PEAKS.flatMap(([x, high, wide]) => [
    shape(HILLS.rock, [
      [x - wide, 0],
      [x, -high],
      [x + wide, 0],
    ]),
    shape(HILLS.shade, [
      [x + wide * 0.12, 0],
      [x, -high],
      [x + wide, 0],
    ]),
    shape(HILLS.cap, [
      [x - wide * 0.3, -high * 0.7],
      [x, -high],
      [x + wide * 0.3, -high * 0.7],
      [x + wide * 0.12, -high * 0.62],
      [x, -high * 0.72],
      [x - wide * 0.13, -high * 0.6],
    ]),
  ]);
