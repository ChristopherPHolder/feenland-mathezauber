import { ball, type Bit, box, type Corner, curve, line, shape } from '../../shared/bits/bits';
import type { CargoLook, Piece } from './tub-boards';
import { BANK, BOAT, cellsOf, CUBE, EMPTY, HULL, KILO } from './tub-layout';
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
  egg: () => [
    ball('#f3dcc0', 0, -0.3, 0.8, 0.6, { deep: 0.3 }),
    ball('#fff6e8', -0.14, -0.42, 0.26, 0.14, { z: 0.2, deep: 0.08, turn: -12 }),
    ...[[0.2, -0.26], [0.02, -0.16], [0.26, -0.4]].map(([x, y]) => ball('#c99b70', x!, y!, 0.05, 0.04, { z: 0.23, deep: 0.04 })), // prettier-ignore
  ],
  // With its lid on
  pot: () => [
    box('#4f8fd8', 0, -0.36, 1.16, 0.72, { r: 0.16, z: -0.48, deep: 0.96 }),
    box('#8fc0f2', -0.34, -0.38, 0.14, 0.44, { r: 0.07, z: 0.47, deep: 0.03 }),
    ...pair((side) => [box('#2b4f86', side * 0.68, -0.56, 0.26, 0.13, { r: 0.05, z: -0.1, deep: 0.2 })]), // prettier-ignore
    box(STEEL2!, 0, -0.75, 1.24, 0.1, { r: 0.05, z: -0.5, deep: 1 }),
    box(STEEL!, 0, -0.83, 0.9, 0.1, { r: 0.05, z: -0.36, deep: 0.72 }),
    ball('#2b4f86', 0, -0.92, 0.2, 0.14, { z: 0, deep: 0.1 }),
  ],
  bowl: () => [
    shape('#d8764e', curve([[-0.66, -0.5], [0.66, -0.5], [0.48, -0.16], [0.24, 0], [-0.24, 0], [-0.48, -0.16]], 3), { z: -0.42, deep: 0.84 }), // prettier-ignore
    box('#f0a27a', 0, -0.48, 1.36, 0.1, { r: 0.05, z: -0.46, deep: 0.92 }),
    ...[-0.36, -0.12, 0.12, 0.36].map((x) => ball('#fff0d8', x, -0.28, 0.12, 0.12, { z: 0.42, deep: 0.03 })), // prettier-ignore
  ],
  // Lying on its side, with a cork in it
  bottle: () => [
    box('#6fc39a', -0.18, -0.24, 0.94, 0.48, { r: 0.12, z: -0.24, deep: 0.48 }),
    box('#6fc39a', 0.4, -0.24, 0.3, 0.2, { r: 0.05, z: -0.1, deep: 0.2 }),
    box('#d9a870', 0.62, -0.24, 0.2, 0.17, { r: 0.04, z: -0.08, deep: 0.17 }),
    box('#c8f0dc', -0.2, -0.37, 0.7, 0.07, { r: 0.03, z: 0.23, deep: 0.03 }),
    box('#a8e2c6', -0.2, -0.2, 0.62, 0.16, { r: 0.07, z: 0.23, deep: 0.02 }),
  ],
  // A toy boat made of tin
  tinboat: () => [
    shape('#c3cede', [[-0.7, -0.42], [0.78, -0.42], [0.5, 0], [-0.56, 0]], { z: -0.3, deep: 0.6 }), // prettier-ignore
    shape('#e8504a', [[-0.64, -0.2], [0.63, -0.2], [0.5, 0], [-0.56, 0]], { z: 0.3, deep: 0.03 }), // prettier-ignore
    box(STEEL3!, 0.02, -0.41, 1.44, 0.07, { r: 0.03, z: -0.32, deep: 0.64 }),
    ...[-0.36, 0, 0.36].map((x) => ball(STEEL2!, x, -0.3, 0.08, 0.08, { z: 0.3, deep: 0.03 })),
  ],
};
export const stuffBits = (id: StuffId): readonly Bit[] => PICTURES[id]();

const CUBES: Readonly<Record<CubeMade, readonly [face: string, edge: string, shine: string]>> = {
  stone: ['#9ba1b0', '#747a8b', '#c3c8d4'],
  iron: ['#5d6c86', '#3d495f', '#93a4c2'],
  gold: ['#f6bd2c', '#b97f0c', '#ffe48a'],
  wood: ['#cf9356', '#8d5a28', '#efc693'],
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
      // The rings of the tree
      ...(made === 'wood'
        ? [
            [0.52, 0.4],
            [0.3, 0.2],
          ].flatMap(([wide, inner]) => [
            ball(edge, x, y + CUBE * 0.06, CUBE * wide!, CUBE * wide! * 0.8, { z: CUBE * 0.47, deep: 0.05 }), // prettier-ignore
            ball(face, x, y + CUBE * 0.06, CUBE * inner!, CUBE * inner! * 0.8, { z: CUBE * 0.48, deep: 0.06 }), // prettier-ignore
          ])
        : []),
    ];
  });
}

/** What the boat carries: a big crate, a barrel and a small chest. How big they are says nothing. */
const CARGO: Readonly<Record<CargoLook, () => readonly Bit[]>> = {
  crate: () => [
    box('#a86c33', 0, -0.52, 1.08, 1.04, { r: 0.05, z: -0.4, deep: 0.78 }),
    ...[-0.86, -0.52, -0.18].map((y) => box('#d49a5b', 0, y, 1, 0.29, { r: 0.03, z: 0.37, deep: 0.04 })), // prettier-ignore
    ...pair((side) => [box('#8d5a28', side * 0.46, -0.52, 0.12, 1.04, { r: 0.03, z: 0.39, deep: 0.05 })]), // prettier-ignore
  ],
  barrel: () => [
    box('#b5643a', 0, -0.47, 0.84, 0.94, { r: 0.24, z: -0.38, deep: 0.76 }),
    ...[-0.8, -0.13].map((y) => box('#59627a', 0, y, 0.86, 0.1, { r: 0.03, z: -0.39, deep: 0.8 })), // prettier-ignore
    ...[-0.24, 0.24].map((x) => line('#8a4423', [x, -0.72], [x, -0.2], 0.03, { z: 0.38, deep: 0.02 })), // prettier-ignore
  ],
  chest: () => [
    box('#7a4a20', 0, -0.27, 0.92, 0.54, { r: 0.05, z: -0.3, deep: 0.6 }),
    box('#9a6233', 0, -0.62, 0.96, 0.3, { r: 0.13, z: -0.32, deep: 0.64 }),
    ...pair((side) => [box('#f2b930', side * 0.4, -0.38, 0.08, 0.76, { r: 0.03, z: 0.31, deep: 0.03 })]), // prettier-ignore
    box('#f2b930', 0, -0.52, 0.16, 0.16, { r: 0.04, z: 0.32, deep: 0.04 }),
  ],
};
/** Where the kilos are written: in the middle of it. */
export const cargoSign: Readonly<Record<CargoLook, number>> = { crate: 0.46, barrel: 0.44, chest: 0.24 }; // prettier-ignore
export const cargoBits = (look: CargoLook): readonly Bit[] => CARGO[look]();

/** So far under the deck the water stands with so many kilos on board. */
export const markOf = (kilos: number): number => HULL - EMPTY - kilos * KILO;
/** The boat, with its deck at y = 0: a line for every kilo, and the red one it may go down to. */
export function boatBits(goal: number): readonly Bit[] {
  const side = (x: number, y: number): Corner => [x, y];
  return [
    shape('#3a6ea8', [side(-BOAT, 0), side(BOAT, 0), side(BOAT - 0.16, HULL), side(-BOAT + 0.16, HULL)], { z: -0.75, deep: 1.4 }), // prettier-ignore
    shape('#5b93cf', [side(-BOAT + 0.1, 0.12), side(BOAT - 0.1, 0.12), side(BOAT - 0.24, HULL - 0.1), side(-BOAT + 0.24, HULL - 0.1)], { z: 0.62, deep: 0.05 }), // prettier-ignore
    box('#f0c990', 0, 0.05, BOAT * 2 + 0.16, 0.14, { r: 0.06, z: -0.8, deep: 1.52 }),
    line('#8d5a28', [-BOAT + 0.12, 0], [-BOAT + 0.12, -1.5], 0.08, { z: -0.6, deep: 0.08 }),
    shape('#ff8a4c', [[-BOAT + 0.16, -1.48], [-BOAT + 0.95, -1.2], [-BOAT + 0.16, -0.94]], { z: -0.6, deep: 0.04 }), // prettier-ignore
    ...Array.from({ length: goal }, (_, n) => {
      const y = markOf(n);
      return line('#ffffff', [-BOAT + 0.32, y], [-BOAT + (n % 5 ? 0.62 : 0.95), y], 0.045, { z: 0.68, deep: 0.02 }); // prettier-ignore
    }),
    line('#ffffff', [-BOAT + 0.32, markOf(goal)], [BOAT - 0.32, markOf(goal)], 0.13, { z: 0.67, deep: 0.02 }), // prettier-ignore
    line('#e8304a', [-BOAT + 0.32, markOf(goal)], [BOAT - 0.32, markOf(goal)], 0.075, { z: 0.7, deep: 0.02 }), // prettier-ignore
  ];
}

/** A leak: water comes up here, and nobody wants to sit in it. */
export const leakBits = (): readonly Bit[] => [
  ball('#58c4ee', 0, -0.03, 0.84, 0.14, { z: -0.3, deep: 0.6 }),
  ...pair((side) => [
    line('#8fdcf6', [side * 0.03, -0.05], [side * 0.12, -0.52], 0.09, { z: 0, deep: 0.08 }),
    line('#8fdcf6', [side * 0.12, -0.52], [side * 0.26, -0.6], 0.09, { z: 0, deep: 0.08 }),
    line('#8fdcf6', [side * 0.26, -0.6], [side * 0.34, -0.42], 0.08, { z: 0, deep: 0.08 }),
    ball('#c8f0fb', side * 0.36, -0.26, 0.11, 0.14, { z: 0.02, deep: 0.06 }),
  ]),
  ball('#c8f0fb', 0, -0.72, 0.12, 0.15, { z: 0.02, deep: 0.06 }),
];

/** A heap of salt on the bottom, and the shaker it came from. */
export const saltBits = (): readonly Bit[] => [
  shape('#ffffff', curve([[-0.95, 0], [-0.55, -0.3], [-0.1, -0.52], [0.4, -0.34], [0.95, 0]], 3), { z: -0.7, deep: 1.1 }), // prettier-ignore
  ...[[-0.5, -0.16], [-0.12, -0.3], [0.3, -0.14], [0.56, -0.1]].map(([x, y]) => box('#cfe6f5', x!, y!, 0.13, 0.13, { r: 0.02, turn: 30 + x! * 80, z: 0.4, deep: 0.05 })), // prettier-ignore
  box('#e8f3fb', 0.1, -0.86, 0.5, 0.74, { r: 0.1, z: -0.25, deep: 0.5, turn: -14 }),
  box('#3f9fe0', 0.09, -0.84, 0.51, 0.26, { r: 0.03, z: -0.24, deep: 0.52, turn: -14 }),
  box('#8493ab', 0.01, -1.26, 0.52, 0.2, { r: 0.09, z: -0.26, deep: 0.52, turn: -14 }),
  ...[-0.13, 0, 0.13].map((x) => ball('#3d495f', x, -1.27 + x * -0.25, 0.07, 0.07, { z: 0.26, deep: 0.03 })), // prettier-ignore
];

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
