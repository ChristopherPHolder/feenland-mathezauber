import { ball, type Bit, box, type Corner, curve, line, shape } from '../../shared/bits/bits';
import { BLOT, DESK, MARK, PAPER, WORM } from './popup-looks';

/** An ink blot, one unit big, with its middle at 0, 0. */
export const blotBits: readonly Bit[] = [
  shape(
    BLOT,
    curve([
      [-0.1, -0.44],
      [0.16, -0.32],
      [0.36, -0.36],
      [0.38, -0.1],
      [0.46, 0.12],
      [0.24, 0.24],
      [0.12, 0.42],
      [-0.12, 0.32],
      [-0.36, 0.34],
      [-0.34, 0.06],
      [-0.46, -0.14],
      [-0.26, -0.24],
    ]),
    { deep: 0.04 },
  ),
  ball(BLOT, 0.44, -0.4, 0.12, 0.12, { deep: 0.04 }),
  ball(BLOT, -0.44, 0.42, 0.09, 0.09, { deep: 0.04 }),
];
/** The bookmark hangs from the upper edge of the page: its upper end is at 0, 0. */
export const markBits = (bitten: boolean): readonly Bit[] =>
  bitten
    ? [
        shape(
          MARK.gold,
          [
            [-0.24, 0],
            [0.24, 0],
            [0.24, 0.34],
            [0.14, 0.26],
            [0.05, 0.42],
            [-0.06, 0.3],
            [-0.16, 0.46],
            [-0.24, 0.32],
          ],
          { deep: 0.05 },
        ),
      ]
    : [
        shape(
          MARK.gold,
          [
            [-0.24, 0],
            [0.24, 0],
            [0.24, 1],
            [0, 0.8],
            [-0.24, 1],
          ],
          { deep: 0.05 },
        ),
        box(MARK.deep, 0, 0.1, 0.48, 0.06, { z: 0.05, deep: 0.02, r: 0 }),
        ball(MARK.deep, 0, 0.42, 0.24, 0.24, { z: 0.05, deep: 0.03 }),
      ];
/** Out of the upper edge of the book, with the marks of the teeth. The edge is at 0. */
const bite = (more: number): readonly Corner[] =>
  Array.from({ length: 25 }, (_, n): Corner => {
    const turn = (n / 24) * Math.PI;
    const teeth = 1 - 0.2 * Math.abs(Math.cos(turn * 1.5));
    return [-Math.cos(turn) * (0.5 + more) * teeth, Math.sin(turn) * (0.62 + more) * teeth];
  });
export const biteBits: readonly Bit[] = [
  shape(PAPER.edge, bite(0.07), { deep: 0.01 }),
  shape(DESK.dark, bite(0), { z: 0.01, deep: 0.01 }),
];
/** One part of the worm, and its head with glasses. */
export const partBits: readonly Bit[] = [
  ball(WORM.body, 0, 0, 0.5, 0.52, { deep: 0.24 }),
  ball(WORM.light, 0, 0.06, 0.3, 0.3, { z: 0.06, deep: 0.2 }),
];
export const headBits = (full: boolean): readonly Bit[] => [
  line(WORM.dark, [-0.1, -0.3], [-0.2, -0.52], 0.05),
  line(WORM.dark, [0.12, -0.3], [0.22, -0.52], 0.05),
  ball(WORM.dark, -0.2, -0.54, 0.1),
  ball(WORM.dark, 0.22, -0.54, 0.1),
  ball(WORM.body, 0, 0, 0.72, 0.7, { deep: 0.32 }),
  ball('#ffffff', -0.13, -0.06, 0.25, 0.25, { z: 0.24, deep: 0.1 }),
  ball('#ffffff', 0.17, -0.06, 0.25, 0.25, { z: 0.24, deep: 0.1 }),
  ball(WORM.glass, full ? -0.13 : -0.1, -0.05, 0.12, 0.12, { z: 0.32, deep: 0.06 }),
  ball(WORM.glass, full ? 0.17 : 0.2, -0.05, 0.12, 0.12, { z: 0.32, deep: 0.06 }),
  ...[-0.13, 0.17].flatMap((x) =>
    Array.from({ length: 8 }, (_, n): Bit => {
      const [a, b] = [n, n + 1].map((k) => (k / 8) * Math.PI * 2);
      return line(
        WORM.glass,
        [x + Math.cos(a!) * 0.155, -0.06 + Math.sin(a!) * 0.155],
        [x + Math.cos(b!) * 0.155, -0.06 + Math.sin(b!) * 0.155],
        0.035,
        { z: 0.33, deep: 0.05 },
      );
    }),
  ),
  full
    ? ball('#7a2f3f', 0.02, 0.2, 0.22, 0.16, { z: 0.26, deep: 0.06 })
    : line(WORM.glass, [-0.08, 0.18], [0.14, 0.18], 0.04, { z: 0.28, deep: 0.05 }),
];

/** What lies on the desk beside the book, seen from above. */
export const pencilBits = (color: string): readonly Bit[] => [
  box(color, 0, 0, 0.26, 2.3, { r: 0.05, deep: 0.24 }),
  box('#ffe3b8', 0, 1.25, 0.24, 0.24, { r: 0.02, deep: 0.22 }),
  shape(
    '#ffe3b8',
    [
      [-0.12, 1.34],
      [0.12, 1.34],
      [0, 1.7],
    ],
    { deep: 0.2 },
  ),
  ball('#4a4560', 0, 1.62, 0.09, 0.16, { deep: 0.14 }),
  box('#c9ced8', 0, -1.2, 0.28, 0.2, { r: 0.02, deep: 0.25 }),
  box('#f28a9a', 0, -1.4, 0.26, 0.24, { r: 0.09, deep: 0.24 }),
];
export const cupBits: readonly Bit[] = [
  ball('#f3ead9', 0, 0, 2.1, 2.1, { deep: 0.1 }),
  ball('#e2d5bd', 0, 0, 1.6, 1.6, { z: 0.08, deep: 0.08 }),
  box('#5f8fc0', 0.76, 0, 0.6, 0.24, { z: 0.5, deep: 0.2, r: 0.1 }),
  ball('#5f8fc0', 0, 0, 1.26, 1.26, { z: 0.1, deep: 0.9 }),
  ball('#6b3f2a', 0, 0, 1.02, 1.02, { z: 0.5, deep: 0.56 }),
  ball('#8a5a3c', -0.12, -0.1, 0.5, 0.36, { z: 0.6, deep: 0.48 }),
];
