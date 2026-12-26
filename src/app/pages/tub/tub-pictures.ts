import { ball, type Bit, box, type Corner, curve, line, shape } from '../../shared/bits/bits';
import type { Piece } from './tub-boards';
import { BANK, cellsOf, CUBE } from './tub-layout';
import type { CubeMade, StuffId } from './tub-stuff';

/*
 * The things on the shelf, standing on y = 0 with their middle at x = 0, in the units of the bath.
 * Whatever floats is drawn the way it lies in the water.
 */

const [WOOD, WOOD2, WOOD3, STEEL, STEEL2, STEEL3] = ['#d49a5b', '#a86c33', '#f0c990', '#c3cede', '#8493ab', '#f2f6fb']; // prettier-ignore
const pair = (one: (side: 1 | -1) => readonly Bit[]): readonly Bit[] => [...one(-1), ...one(1)];

const PICTURES: Readonly<Record<StuffId, () => readonly Bit[]>> = {
  cork: () => [
    shape('#d9a870', [[-0.32, -0.6], [0.32, -0.6], [0.26, 0], [-0.26, 0]], { z: -0.2, deep: 0.45 }), // prettier-ignore
    ball('#ecc795', 0, -0.6, 0.64, 0.16, { deep: 0.27 }),
    ...[[-0.14, -0.3], [0.1, -0.42], [0.12, -0.16], [-0.08, -0.12]].map(([x, y]) => ball('#a87440', x!, y!, 0.07, 0.05, { z: 0.22, deep: 0.04 })), // prettier-ignore
  ],
  woodspoon: () => [
    line(WOOD!, [-0.25, -0.17], [0.72, -0.17], 0.14, { z: 0, deep: 0.1 }),
    ball(WOOD!, -0.46, -0.17, 0.58, 0.34, { deep: 0.26 }),
    ball(WOOD2!, -0.46, -0.24, 0.4, 0.16, { z: 0.06, deep: 0.22 }),
  ],
  woodball: () => [
    ball(WOOD!, 0, -0.45, 0.9, 0.9, { deep: 0.45 }),
    ...[-0.24, 0, 0.24].map((x) => line(WOOD2!, [x - 0.03, -0.66 + Math.abs(x) * 0.5], [x + 0.03, -0.24 - Math.abs(x) * 0.5], 0.045, { z: 0.36, deep: 0.08 })), // prettier-ignore
    ball(WOOD3!, -0.2, -0.66, 0.16, 0.1, { z: 0.34, deep: 0.05, turn: -30 }),
  ],
  plank: () => [
    box(WOOD!, 0, -0.17, 1.4, 0.34, { r: 0.06, z: -0.35, deep: 0.7 }),
    box(WOOD3!, 0, -0.31, 1.4, 0.07, { r: 0.03, z: -0.35, deep: 0.72 }),
    ...[-0.42, 0, 0.42].map((x) => ball('#7a4a20', x, -0.17, 0.17, 0.17, { z: 0.33, deep: 0.05 })),
  ],
  log: () => [
    box('#9a6233', -0.05, -0.48, 1.45, 0.94, { r: 0.4, z: -0.42, deep: 0.84 }),
    ...[-0.74, -0.5, -0.27].map((y, n) => line('#7a4822', [-0.55 + n * 0.12, y], [0.3, y], 0.05, { z: 0.38, deep: 0.07 })), // prettier-ignore
    ball(WOOD3!, 0.58, -0.48, 0.42, 0.9, { z: 0.05, deep: 0.42 }),
    ball('#c98d4c', 0.61, -0.48, 0.26, 0.56, { z: 0.09, deep: 0.42 }),
    ball(WOOD3!, 0.63, -0.48, 0.13, 0.26, { z: 0.12, deep: 0.42 }),
    line('#7a4822', [-0.3, -0.9], [-0.42, -1.12], 0.13, { z: 0, deep: 0.1 }),
    ball('#7ec850', -0.5, -1.16, 0.28, 0.16, { z: 0.02, deep: 0.08, turn: 20 }),
  ],
  candle: () => [
    box('#f3e4ff', -0.08, -0.25, 1.24, 0.5, { r: 0.12, z: -0.25, deep: 0.5 }),
    ...[-0.5, -0.2, 0.1, 0.38].map((x) => line('#c79af0', [x, -0.44], [x + 0.14, -0.06], 0.06, { z: 0.22, deep: 0.05 })), // prettier-ignore
    line('#4a4458', [0.54, -0.25], [0.7, -0.29], 0.05, { z: 0.02, deep: 0.05 }),
  ],
  iceblock: () => [
    box('#b9e8fb', 0, -0.56, 1.12, 1.12, { r: 0.16, z: -0.5, deep: 1 }),
    box('#e4f8ff', -0.3, -0.72, 0.16, 0.5, { r: 0.08, z: 0.5, deep: 0.03, turn: 18 }),
    ball('#ffffff', 0.24, -0.4, 0.13, 0.13, { z: 0.49, deep: 0.03 }),
    ball('#ffffff', 0.06, -0.24, 0.08, 0.08, { z: 0.49, deep: 0.03 }),
    ball('#ffffff', 0.32, -0.8, 0.09, 0.09, { z: 0.49, deep: 0.03 }),
  ],
  apple: () => [
    ball('#e23b3b', -0.18, -0.45, 0.64, 0.88, { deep: 0.44 }),
    ball('#e23b3b', 0.18, -0.45, 0.64, 0.88, { deep: 0.44 }),
    ball('#ff9d8c', -0.28, -0.62, 0.14, 0.24, { z: 0.36, deep: 0.06, turn: 18 }),
    line('#6b4320', [0, -0.82], [0.07, -1.06], 0.07, { z: 0, deep: 0.06 }),
    ball('#69b83c', 0.24, -1.02, 0.34, 0.16, { z: 0, deep: 0.06, turn: -18 }),
  ],
  pumpkin: () => [
    ...pair((side) => [ball('#ef8a1f', side * 0.42, -0.56, 0.66, 1, { z: -0.05, deep: 0.5 })]),
    ...pair((side) => [ball('#f7a03a', side * 0.2, -0.57, 0.6, 1.1, { z: 0.06, deep: 0.54 })]),
    ball('#ffb454', 0, -0.57, 0.42, 1.12, { z: 0.1, deep: 0.56 }),
    line('#5c8a34', [0, -1.08], [0.1, -1.3], 0.15, { z: 0, deep: 0.1 }),
  ],
  metalspoon: () => [
    line(STEEL2!, [-0.2, -0.12], [0.72, -0.12], 0.11, { z: 0, deep: 0.1 }),
    ball(STEEL!, -0.46, -0.17, 0.6, 0.34, { deep: 0.26 }),
    ball(STEEL2!, -0.46, -0.24, 0.42, 0.16, { z: 0.06, deep: 0.22 }),
    ball(STEEL3!, -0.6, -0.16, 0.12, 0.1, { z: 0.22, deep: 0.05 }),
  ],
  ironball: () => [
    ball('#5b6578', 0, -0.45, 0.9, 0.9, { deep: 0.45 }),
    ball('#9aa6bc', -0.16, -0.62, 0.32, 0.24, { z: 0.28, deep: 0.12, turn: -30 }),
    ball(STEEL3!, -0.2, -0.66, 0.13, 0.1, { z: 0.38, deep: 0.05, turn: -30 }),
  ],
  sieve: () => [
    box(STEEL!, -0.1, -0.2, 1.1, 0.4, { r: 0.08, z: -0.35, deep: 0.7 }),
    box(STEEL2!, -0.1, -0.4, 1.2, 0.1, { r: 0.05, z: -0.38, deep: 0.76 }),
    line(STEEL2!, [0.44, -0.4], [0.78, -0.52], 0.1, { z: 0, deep: 0.08 }),
    ...[-0.46, -0.22, 0.02, 0.26].flatMap((x) => [-0.13, -0.26].map((y) => ball('#4a566c', x, y, 0.09, 0.08, { z: 0.34, deep: 0.03 }))), // prettier-ignore
  ],
  nail: () => [
    line(STEEL2!, [-0.4, -0.1], [0.42, -0.1], 0.11, { z: 0, deep: 0.08 }),
    shape(STEEL2!, [[0.4, -0.155], [0.62, -0.1], [0.4, -0.045]], { z: 0, deep: 0.08 }), // prettier-ignore
    box(STEEL!, -0.42, -0.14, 0.09, 0.28, { r: 0.03, z: -0.1, deep: 0.26 }),
  ],
  coin: () => [
    ball('#e0a51f', 0, -0.36, 0.72, 0.72, { deep: 0.08 }),
    ball('#ffd55c', 0, -0.36, 0.56, 0.56, { z: 0.04, deep: 0.07 }),
    shape('#e0a51f', [[0, -0.54], [0.06, -0.41], [0.19, -0.4], [0.09, -0.31], [0.12, -0.18], [0, -0.25], [-0.12, -0.18], [-0.09, -0.31], [-0.19, -0.4], [-0.06, -0.41]], { z: 0.1, deep: 0.03 }), // prettier-ignore
  ],
  key: () => [
    ...Array.from({ length: 9 }, (_, n) => {
      const at = (k: number): Corner => [-0.42 + Math.cos((k / 9) * Math.PI * 2) * 0.2, -0.26 + Math.sin((k / 9) * Math.PI * 2) * 0.2]; // prettier-ignore
      return line('#d9a02c', at(n), at(n + 1), 0.11, { z: 0, deep: 0.1 });
    }),
    line('#d9a02c', [-0.2, -0.26], [0.6, -0.26], 0.11, { z: 0, deep: 0.1 }),
    line('#d9a02c', [0.38, -0.24], [0.38, -0.08], 0.1, { z: 0, deep: 0.1 }),
    line('#d9a02c', [0.58, -0.24], [0.58, -0.06], 0.1, { z: 0, deep: 0.1 }),
  ],
  pebble: () => [
    ball('#9aa0ad', 0, -0.23, 0.72, 0.46, { deep: 0.3 }),
    ball('#c4c9d3', -0.12, -0.33, 0.28, 0.12, { z: 0.16, deep: 0.1 }),
  ],
  rock: () => [
    shape('#8b8f9e', curve([[-0.75, 0], [-0.7, -0.6], [-0.3, -1.12], [0.25, -1.05], [0.68, -0.66], [0.76, 0]], 3), { z: -0.45, deep: 0.8 }), // prettier-ignore
    shape('#a9aebc', [[-0.5, -0.55], [-0.24, -0.98], [0.16, -0.94], [0, -0.5]], { z: 0.35, deep: 0.1 }), // prettier-ignore
    shape('#767a8a', [[0.1, -0.44], [0.56, -0.56], [0.62, -0.06], [0.2, -0.06]], { z: 0.35, deep: 0.08 }), // prettier-ignore
  ],
  marble: () => [
    ball('#4fb3e8', 0, -0.27, 0.54, 0.54, { deep: 0.27 }),
    ball('#ffd23e', 0.02, -0.26, 0.14, 0.38, { z: 0.16, deep: 0.1, turn: 28 }),
    ball('#ffffff', -0.1, -0.4, 0.13, 0.09, { z: 0.22, deep: 0.05, turn: -30 }),
  ],
  brick: () => [
    box('#c4593a', 0, -0.36, 1.3, 0.72, { r: 0.05, z: -0.35, deep: 0.7 }),
    box('#dc7552', 0, -0.68, 1.3, 0.09, { r: 0.03, z: -0.35, deep: 0.72 }),
    ...[-0.36, 0, 0.36].map((x) => box('#7d3220', x, -0.36, 0.2, 0.26, { r: 0.09, z: 0.34, deep: 0.04 })), // prettier-ignore
  ],
  potato: () => [
    ball('#cfa364', 0, -0.32, 1.02, 0.64, { deep: 0.34, turn: -6 }),
    ...[[-0.28, -0.4], [0.1, -0.24], [0.3, -0.42], [-0.06, -0.48]].map(([x, y]) => ball('#93693a', x!, y!, 0.09, 0.05, { z: 0.28, deep: 0.05 })), // prettier-ignore
  ],
  grape: () => [
    ball('#7a3fa8', 0, -0.23, 0.44, 0.46, { deep: 0.22 }),
    ball('#c9a0ea', -0.09, -0.33, 0.11, 0.09, { z: 0.17, deep: 0.05 }),
    line('#6b8a3a', [0, -0.45], [0.05, -0.58], 0.05, { z: 0, deep: 0.05 }),
  ],
};
export const stuffBits = (id: StuffId): readonly Bit[] => PICTURES[id]();

const CUBES: Readonly<Record<CubeMade, readonly [face: string, edge: string, shine: string]>> = {
  stone: ['#9ba1b0', '#747a8b', '#c3c8d4'],
  iron: ['#5d6c86', '#3d495f', '#93a4c2'],
  gold: ['#f6bd2c', '#b97f0c', '#ffe48a'],
};
/** A piece made of cubes, all in one; the lines between them can be counted. */
export function pieceBits({ cubes, made }: Piece, flip = false): readonly Bit[] {
  const [face, edge, shine] = CUBES[made];
  const wide = cubes > 1 ? 1 : 0.5;
  return cellsOf(cubes, flip).flatMap(([across, up]) => {
    const [x, y] = [(across + 0.5 - wide) * CUBE, -(up + 0.5) * CUBE];
    return [
      box(edge, x, y, CUBE * 0.985, CUBE * 0.985, { r: 0.08, z: -CUBE / 2, deep: CUBE * 0.9 }),
      box(face, x, y, CUBE * 0.84, CUBE * 0.84, { r: 0.08, z: CUBE * 0.38, deep: 0.08 }),
      line(shine, [x - CUBE * 0.27, y - CUBE * 0.28], [x + CUBE * 0.05, y - CUBE * 0.28], 0.07, { z: CUBE * 0.44, deep: 0.04 }), // prettier-ignore
    ];
  });
}

/** A golden soap dish hooked onto the edge of the bath; on the right one waits the cheese. */
export const bankBits = (side: number): readonly Bit[] => [
  box('#b98010', 0, -BANK + 0.2, 1.3, 0.16, { r: 0.06, z: -0.45, deep: 0.9 }),
  box('#f2b930', 0, -BANK + 0.08, 1.42, 0.16, { r: 0.07, z: -0.5, deep: 1 }),
  ...(side > 0
    ? [
        shape('#ffcf3e', [[0.04, -BANK], [0.66, -BANK - 0.58], [0.66, -BANK]], { z: -0.25, deep: 0.4 }), // prettier-ignore
        ball('#e09c12', 0.5, -BANK - 0.15, 0.15, 0.13, { z: 0.13, deep: 0.03 }),
        ball('#e09c12', 0.56, -BANK - 0.38, 0.1, 0.1, { z: 0.13, deep: 0.03 }),
      ]
    : []),
];
