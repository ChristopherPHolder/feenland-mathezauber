import { ball, type Bit, box, type Corner, curve, line, shape } from '../../shared/bits/bits';
import { LOOK, OWN } from './farm-look';
import type { Beast, Good, Ware } from './farm-rules';

/*
 * The animals, the two farmers, the truck and what the animals give. Figures stand on y = 0 and are about
 * four units high. Drawn flat, and as toys in the 3D farm.
 */

const [INK, WHITE, PINK, ORANGE] = ['#2a2140', '#ffffff', '#ff9db0', '#ff9a2e'] as const;
const pair = (one: (side: 1 | -1) => readonly Bit[]): readonly Bit[] => [...one(-1), ...one(1)];
const smile = (wide: number, y: number, z: number, x = 0): readonly Bit[] => {
  const at = (t: number): Corner => [x + wide * t, y - wide * 0.5 * t * t];
  return [-1, -0.5, 0, 0.5].map((t) => line(INK, at(t), at(t + 0.5), 0.1, { z, deep: 0.08 }));
};
const eyes = (apart: number, y: number, z: number, size = 0.34): readonly Bit[] =>
  pair((side) => [
    ball(INK, side * apart, y, size, size * 1.2, { z, deep: 0.1 }),
    ball(WHITE, side * apart + size * 0.2, y - size * 0.28, size * 0.36, size * 0.36, { z: z + 0.08, deep: 0.05 }), // prettier-ignore
  ]);

const hen = (): readonly Bit[] => [
  ...pair((side) => [
    line(ORANGE, [side * 0.42, -0.6], [side * 0.45, -0.08], 0.16, { z: 0.1, deep: 0.16 }),
    ball(ORANGE, side * 0.5, -0.08, 0.56, 0.2, { z: 0.25, deep: 0.34 }),
  ]),
  shape('#e9dccb', curve([[-0.5, -1.4], [-0.75, -2.7], [0, -3.1], [0.75, -2.7], [0.5, -1.4]]), { z: -0.75, deep: 0.3 }), // prettier-ignore
  ball('#fffaf0', 0, -1.4, 2.35, 1.95, { deep: 1 }),
  ...pair((side) => [ball('#efe3d3', side * 1.05, -1.42, 0.62, 1.25, { z: 0.05, deep: 0.68, turn: side * -10 })]), // prettier-ignore
  ball('#fffaf0', 0, -2.55, 1.35, 1.45, { z: 0.25, deep: 0.66 }),
  ...[[-0.3, 0.46], [0, 0.6], [0.3, 0.46]].map(([x, h]) => ball('#e2383f', x!, -3.3, 0.42, h!, { z: 0.35, deep: 0.2 })), // prettier-ignore
  shape(
    ORANGE,
    [
      [-0.28, -2.62],
      [0.28, -2.62],
      [0, -2.18],
    ],
    { z: 0.8, deep: 0.28 },
  ),
  ball('#e2383f', 0, -2.06, 0.32, 0.42, { z: 0.78, deep: 0.16 }),
  ...eyes(0.36, -2.78, 0.82, 0.24),
];
const goose = (): readonly Bit[] => [
  ...pair((side) => [
    line(ORANGE, [side * 0.42, -0.6], [side * 0.46, -0.08], 0.2, { z: 0.1, deep: 0.18 }),
    ball(ORANGE, side * 0.52, -0.08, 0.72, 0.22, { z: 0.3, deep: 0.42 }),
  ]),
  ball('#f4f8fb', 0, -1.35, 2.5, 1.8, { deep: 1.05 }),
  ...pair((side) => [ball('#dbe6ee', side * 1.12, -1.4, 0.66, 1.3, { z: 0, deep: 0.8, turn: side * -14 })]), // prettier-ignore
  line('#f4f8fb', [0, -1.7], [0, -3.4], 0.74, { z: 0.1, deep: 0.78 }),
  ball('#f4f8fb', 0, -3.62, 1.1, 0.98, { z: 0.24, deep: 0.58 }),
  box(ORANGE, 0, -3.4, 0.68, 0.36, { r: 0.17, z: 0.62, deep: 0.5 }),
  line('#c8641a', [-0.24, -3.38], [0.24, -3.38], 0.05, { z: 1.06, deep: 0.08 }),
  box('#4c8fd6', 0, -2.42, 0.96, 0.32, { r: 0.15, z: 0.1, deep: 0.82 }),
  ball('#ffd23e', 0, -2.16, 0.3, 0.32, { z: 0.82, deep: 0.2 }),
  ...eyes(0.34, -3.84, 0.68, 0.24),
];
const cow = (): readonly Bit[] => [
  ...pair((side) => [
    box('#fffaf0', side * 0.72, -0.5, 0.62, 1.1, { r: 0.2, z: 0.1, deep: 0.62 }),
    box('#5a4338', side * 0.72, -0.14, 0.66, 0.3, { r: 0.1, z: 0.08, deep: 0.68 }),
  ]),
  ball('#fffaf0', 0, -1.55, 2.9, 2.1, { deep: 1.2 }),
  ball('#8a5a40', -0.95, -1.8, 1.05, 1.25, { z: 0.3, deep: 0.76, turn: 12 }),
  ball('#8a5a40', 1.1, -1.25, 0.8, 0.9, { z: 0.3, deep: 0.7, turn: -10 }),
  ...pair((side) => [
    ball('#8a5a40', side * 1.2, -3.2, 0.95, 0.5, { z: 0.35, deep: 0.24, turn: side * -14 }),
    ball(PINK, side * 1.22, -3.18, 0.56, 0.26, { z: 0.55, deep: 0.1, turn: side * -14 }),
    shape('#e8d7b4', [[side * 0.42, -3.72], [side * 0.8, -3.72], [side * 0.84, -4.3]], { z: 0.45, deep: 0.24 }), // prettier-ignore
  ]),
  ball('#fffaf0', 0, -2.95, 1.95, 1.75, { z: 0.35, deep: 0.8 }),
  ball('#8a5a40', 0.52, -3.32, 0.86, 0.95, { z: 0.62, deep: 0.56 }),
  ball(PINK, 0, -2.4, 1.6, 1, { z: 0.72, deep: 0.62 }),
  ...pair((side) => [ball('#c86a80', side * 0.36, -2.5, 0.2, 0.26, { z: 1.27, deep: 0.08 })]),
  ...smile(0.3, -2.1, 1.28),
  ...eyes(0.5, -3.2, 1.14, 0.32),
  box('#e2383f', 0, -1.86, 1.5, 0.26, { r: 0.12, z: 0.5, deep: 0.72 }),
  ball('#ffd23e', 0, -1.6, 0.5, 0.5, { z: 1.12, deep: 0.24 }),
];
const FLEECE: readonly Corner[] = [[-1, -1.2], [-0.95, -2], [-0.4, -2.35], [0.4, -2.35], [0.95, -2], [1, -1.2], [0.5, -0.85], [-0.5, -0.85], [0, -1.6]]; // prettier-ignore
const sheep = (): readonly Bit[] => [
  ...pair((side) => [box('#4a4058', side * 0.6, -0.4, 0.42, 0.85, { r: 0.14, z: 0.1, deep: 0.5 })]),
  ...FLEECE.map(([x, y]) => ball('#fdf8ee', x, y, 1.15, 1.1, { z: 0, deep: x ? 0.72 : 1.02 })),
  ...pair((side) => [ball('#4a4058', side * 0.92, -2.62, 0.78, 0.4, { z: 0.55, deep: 0.2, turn: side * 18 })]), // prettier-ignore
  ball('#5a4f6b', 0, -2.4, 1.25, 1.5, { z: 0.6, deep: 0.62 }),
  ...[[-0.42, -3.1], [0, -3.28], [0.42, -3.1]].map(([x, y]) => ball('#fdf8ee', x!, y!, 0.72, 0.62, { z: 0.6, deep: 0.5 })), // prettier-ignore
  ...pair((side) => [
    ball(WHITE, side * 0.3, -2.58, 0.36, 0.42, { z: 1.12, deep: 0.1 }),
    ball(INK, side * 0.28, -2.55, 0.2, 0.26, { z: 1.2, deep: 0.08 }),
  ]),
  ball(PINK, 0, -2.12, 0.34, 0.22, { z: 1.16, deep: 0.1 }),
];
/** Small and all yellow. */
const chick = (): readonly Bit[] => [
  ...pair((side) => [
    line(ORANGE, [side * 0.36, -0.5], [side * 0.38, -0.08], 0.14, { z: 0.1, deep: 0.14 }),
    ball(ORANGE, side * 0.42, -0.08, 0.46, 0.18, { z: 0.22, deep: 0.3 }),
  ]),
  ball('#ffd84a', 0, -1.1, 1.95, 1.6, { deep: 0.84 }),
  ...pair((side) => [ball('#f2bd2a', side * 0.92, -1.15, 0.46, 0.85, { z: 0.05, deep: 0.5, turn: side * -24 })]), // prettier-ignore
  ball('#ffd84a', 0, -2.15, 1.55, 1.45, { z: 0.2, deep: 0.68 }),
  line('#f2bd2a', [0, -2.8], [0.16, -3.12], 0.1, { z: 0.3, deep: 0.1 }),
  line('#f2bd2a', [0, -2.8], [-0.14, -3.06], 0.1, { z: 0.3, deep: 0.1 }),
  shape(ORANGE, [[-0.24, -2.16], [0.24, -2.16], [0, -1.82]], { z: 0.78, deep: 0.24 }), // prettier-ignore
  ...eyes(0.36, -2.32, 0.78, 0.28),
];
/** Almost a hen: the first white feathers, and the very start of a comb. */
const pullet = (): readonly Bit[] => [
  ...pair((side) => [
    line(ORANGE, [side * 0.38, -0.62], [side * 0.4, -0.08], 0.15, { z: 0.1, deep: 0.15 }),
    ball(ORANGE, side * 0.45, -0.08, 0.5, 0.2, { z: 0.25, deep: 0.32 }),
  ]),
  ball('#fff1c0', 0, -1.3, 2.05, 1.75, { deep: 0.9 }),
  ...pair((side) => [ball('#ffd84a', side * 0.96, -1.32, 0.52, 1.02, { z: 0.05, deep: 0.58, turn: side * -14 })]), // prettier-ignore
  ball('#ffe07a', 0, -2.4, 1.4, 1.4, { z: 0.22, deep: 0.66 }),
  ...[-0.16, 0.16].map((x) => ball('#e2383f', x, -3.08, 0.28, 0.32, { z: 0.35, deep: 0.16 })),
  shape(ORANGE, [[-0.26, -2.44], [0.26, -2.44], [0, -2.05]], { z: 0.78, deep: 0.26 }), // prettier-ignore
  ...eyes(0.36, -2.6, 0.8, 0.26),
];
/** A piece of the fence round the yard. */
const fence = (): readonly Bit[] => [
  ball(LOOK.straw, 0, -0.12, 4.1, 0.72, { z: -0.5, deep: 0.3 }),
  ...[-1.35, 1.35].flatMap((x) => [
    box(LOOK.fence, x, -1.25, 0.46, 2.4, { r: 0.1, z: 0, deep: 0.4 }),
    ball(OWN[0], x, -2.55, 0.62, 0.5, { z: 0, deep: 0.5 }),
  ]),
  ...[-0.85, -1.7].map((y) => box(LOOK.fence2, 0, y, 3.9, 0.4, { r: 0.12, z: 0.2, deep: 0.24 })),
];
const WARES: Readonly<Record<Ware | Beast, () => readonly Bit[]>> = { hen, goose, cow, sheep, chick, pullet, fence }; // prettier-ignore
export const wareBits = (ware: Ware | Beast): readonly Bit[] => WARES[ware]();
export const beastBits = (beast: Beast): readonly Bit[] => WARES[beast]();
/** How big each animal is beside the others. */
export const BEAST_SIZE: Readonly<Record<Beast, number>> = { hen: 0.19, goose: 0.2, cow: 0.27, sheep: 0.25, chick: 0.15, pullet: 0.17 }; // prettier-ignore

const hat = (y: number, z = 0.1): readonly Bit[] => [
  ball('#f2cf6b', 0, y, 2.7, 0.5, { z, deep: 1.1 }),
  ball('#f2cf6b', 0, y - 0.38, 1.4, 0.95, { z, deep: 0.62 }),
  box('#c2513e', 0, y - 0.2, 1.36, 0.22, { r: 0.1, z: z + 0.02, deep: 0.66 }),
];
/** The farmer on the child's side: round, rosy and never without a straw hat. */
/** A pole with a hook for the lamp, on the ground at 0. */
export const lanternBits: readonly Bit[] = [
  box(LOOK.wood2, 0, -0.26, 0.06, 0.52, { r: 0.02, z: -0.03, deep: 0.06 }),
  box(LOOK.wood, 0, -0.52, 0.16, 0.04, { r: 0.02, z: -0.08, deep: 0.16 }),
  box(LOOK.wood, 0, -0.73, 0.13, 0.04, { r: 0.02, z: -0.065, deep: 0.13 }),
];
export const pigBits = (): readonly Bit[] => [
  ...pair((side) => [box('#3d7a4a', side * 0.55, -0.3, 0.8, 0.65, { r: 0.18, z: 0.15, deep: 0.62 })]), // prettier-ignore
  ball('#f7a8b8', 0, -1.35, 2.35, 2.1, { deep: 0.86 }),
  box('#4a7fc4', 0, -0.95, 2.1, 1.15, { r: 0.4, z: 0.1, deep: 0.8 }),
  ...pair((side) => [
    line('#4a7fc4', [side * 0.55, -1.4], [side * 0.62, -2.05], 0.24, { z: 0.6, deep: 0.3 }),
    ball(OWN[0], side * 0.55, -1.38, 0.24, 0.24, { z: 0.86, deep: 0.1 }),
    ball('#f7a8b8', side * 1.2, -1.45, 0.62, 0.95, { z: 0.3, deep: 0.34, turn: side * -24 }),
    shape('#ef8ba0', [[side * 0.5, -3.5], [side * 1.12, -3.75], [side * 0.98, -3.05]], { z: 0.3, deep: 0.26 }), // prettier-ignore
  ]),
  ball('#f7a8b8', 0, -2.8, 2.15, 1.85, { z: 0.12, deep: 0.82 }),
  ball('#ef8ba0', 0, -2.58, 0.95, 0.68, { z: 0.78, deep: 0.3 }),
  ...pair((side) => [ball('#b9536a', side * 0.2, -2.58, 0.17, 0.26, { z: 1.03, deep: 0.08 })]),
  ...eyes(0.55, -3, 0.84, 0.3),
  ...smile(0.32, -2.05, 0.86),
  ...hat(-3.62),
];
/** The neighbour: quick, clever and proud of its own farm. */
export const foxBits = (): readonly Bit[] => [
  ...pair((side) => [box('#5a3a2a', side * 0.48, -0.28, 0.7, 0.6, { r: 0.18, z: 0.15, deep: 0.6 })]), // prettier-ignore
  ball('#f08a3c', 1.25, -1.1, 0.85, 1.75, { z: -0.5, deep: 0.4, turn: 28 }),
  ball('#fff3e2', 1.62, -1.78, 0.52, 0.72, { z: -0.42, deep: 0.36, turn: 28 }),
  ball('#f08a3c', 0, -1.3, 2, 2.15, { deep: 0.78 }),
  ball('#fff3e2', 0, -1.25, 1.2, 1.6, { z: 0.28, deep: 0.58 }),
  ...pair((side) => [
    ball('#f08a3c', side * 1, -1.45, 0.5, 0.95, { z: 0.25, deep: 0.3, turn: side * -22 }),
    shape('#f08a3c', [[side * 0.28, -3.2], [side * 1.18, -3.2], [side * 0.92, -4.35]], { z: 0.1, deep: 0.3 }), // prettier-ignore
    shape('#5a3a2a', [[side * 0.72, -3.85], [side * 1.05, -3.85], [side * 0.92, -4.35]], { z: 0.36, deep: 0.08 }), // prettier-ignore
  ]),
  ball('#f08a3c', 0, -2.75, 2.05, 1.75, { z: 0.12, deep: 0.8 }),
  ...pair((side) => [ball('#fff3e2', side * 0.52, -2.45, 0.95, 0.85, { z: 0.52, deep: 0.4 })]),
  ball('#fff3e2', 0, -2.35, 0.8, 0.62, { z: 0.72, deep: 0.42 }),
  ball(INK, 0, -2.58, 0.36, 0.28, { z: 1.08, deep: 0.12 }),
  ...eyes(0.5, -2.95, 0.84, 0.3),
  ...smile(0.26, -2.12, 1.05),
  box(OWN[1], 0, -1.92, 1.75, 0.4, { r: 0.2, z: 0.2, deep: 0.72 }),
  box(OWN[1], -0.55, -1.5, 0.38, 0.8, { r: 0.12, z: 0.78, deep: 0.14, turn: 12 }),
];

// ---- What the animals give: about one unit big, in the middle of it ----------------------------------

const GOODS: Readonly<Record<Good, () => readonly Bit[]>> = {
  egg: () => [
    ball('#f2b983', 0, 0, 0.78, 0.98, { z: -0.39, deep: 0.39 }),
    ball('#ffe6cb', -0.13, -0.2, 0.2, 0.26, { z: -0.1, deep: 0.12 }),
  ],
  milk: () => [
    box('#a9d3ef', 0, 0.12, 0.62, 0.76, { r: 0.12, z: -0.3, deep: 0.6 }),
    box('#a9d3ef', 0, -0.3, 0.36, 0.3, { r: 0.08, z: -0.18, deep: 0.36 }),
    box('#2f6fc0', 0, -0.44, 0.42, 0.16, { r: 0.06, z: -0.21, deep: 0.42 }),
    box('#ffffff', 0, 0.18, 0.64, 0.3, { r: 0.04, z: -0.31, deep: 0.62 }),
  ],
  wool: () => [
    ball('#c06ad0', 0, 0, 0.92, 0.92, { z: -0.44, deep: 0.44 }),
    ...[[[-0.3, -0.24], [0.26, 0.3]], [[-0.1, -0.38], [0.38, 0.1]], [[-0.38, 0], [0.06, 0.4]]].map(([a, b]) => line('#e7b3f0', a as unknown as Corner, b as unknown as Corner, 0.07, { z: 0, deep: 0.05 })), // prettier-ignore
  ],
};
/** A place in the yard, with straw on it. */
export const placeBits = (): readonly Bit[] => [
  ball(LOOK.straw2, 0, 0.1, 1.06, 0.72),
  ball(LOOK.straw, 0, 0.05, 0.94, 0.58),
  ...[[-0.3, 0.02, 0.02, 0.18], [0, -0.1, 0.32, 0.04], [-0.12, 0.2, 0.2, 0.14]].map(([x1, y1, x2, y2]) => line(LOOK.straw2, [x1!, y1!], [x2!, y2!], 0.06)), // prettier-ignore
];
export const goodBits = (good: Good): readonly Bit[] => GOODS[good]();

/** The truck from the side, on its way to the left. */
export const truckBits = (color: string): readonly Bit[] => [
  ...[-1.75, 1.75].flatMap((x) => [
    ball('#33304a', x, -0.55, 1.1, 1.1, { z: -0.1, deep: 1.05 }),
    ball('#d8dce6', x, -0.55, 0.5, 0.5, { z: 0.2, deep: 0.86 }),
  ]),
  box('#6b5648', 0.1, -0.85, 5.8, 0.36, { r: 0.1, z: -0.8, deep: 1.6 }),
  box(color, -1.95, -1.95, 1.75, 2, { r: 0.4, z: -0.85, deep: 1.7 }),
  box('#cdeefa', -2.2, -2.3, 0.95, 0.8, { r: 0.16, z: -0.88, deep: 1.76 }),
  box('#c98f55', 1.1, -1.28, 3.5, 0.6, { r: 0.08, z: -0.86, deep: 1.72 }),
  box('#a9713f', 1.1, -1.28, 3.5, 0.12, { r: 0.05, z: -0.89, deep: 1.78 }),
  ball('#ffe9a0', -2.82, -1.32, 0.3, 0.42, { z: 0.3, deep: 0.4 }),
];
/** The barn from the front. */
export const barnBits = (color: string, dark: string): readonly Bit[] => [
  shape(color, [[-2.6, 0], [-2.6, -2.6], [-1.6, -4], [0, -4.8], [1.6, -4], [2.6, -2.6], [2.6, 0]], { z: -2, deep: 2 }), // prettier-ignore
  ...pair((side) => [
    line(dark, [side * 2.85, -2.45], [side * 1.7, -4.12], 0.36, { z: -2.1, deep: 2.3 }),
    line(dark, [side * 1.7, -4.12], [0, -5], 0.36, { z: -2.1, deep: 2.3 }),
    box(WHITE, side * 0.66, -1.1, 1.2, 2.1, { r: 0.05, z: 0, deep: 0.1 }),
    line(color, [side * 0.16, -0.15], [side * 1.16, -2.05], 0.16, { z: 0.06, deep: 0.1 }),
    line(color, [side * 1.16, -0.15], [side * 0.16, -2.05], 0.16, { z: 0.06, deep: 0.1 }),
  ]),
  box(WHITE, 0, -3.3, 1, 0.9, { r: 0.1, z: 0, deep: 0.1 }),
  box(INK, 0, -3.3, 0.7, 0.62, { r: 0.08, z: 0.05, deep: 0.1 }),
];

// ---- The rosettes of the farm show -------------------------------------------------------------------

/** The same picture, smaller and somewhere else. */
const small = (bits: readonly Bit[], size: number, x: number, y: number): readonly Bit[] =>
  bits.map((bit) => {
    const far = bit.kind === 'line';
    return {
      ...bit,
      x: bit.x * size + x,
      y: bit.y * size + y,
      w: bit.w * size + (far ? x : 0),
      h: bit.h * size + (far ? y : 0),
      r: bit.r * size,
      z: 0.4 + bit.z * size * 0.3,
      deep: bit.deep * size * 0.4,
      ...(bit.points && { points: bit.points.map(([px, py]): Corner => [px * size + x, py * size + y]) }), // prettier-ignore
    };
  });
const cup = (): readonly Bit[] => [
  ...pair((side) => [ball('#e2a92a', side * 0.95, -2.7, 0.9, 1.1), ball('#bfe3f5', side * 0.95, -2.7, 0.45, 0.62)]), // prettier-ignore
  shape(
    '#ffc42e',
    curve(
      [
        [-1.1, -3.5],
        [1.1, -3.5],
        [0.85, -2.1],
        [0, -1.5],
        [-0.85, -2.1],
      ],
      4,
    ),
  ),
  box('#e2a92a', 0, -1.2, 0.36, 0.9),
  box('#a9713f', 0, -0.55, 1.6, 0.6),
  ball('#ffffff', -0.45, -2.9, 0.26, 0.6),
];
type Sign = readonly [ribbon: string, picture: () => readonly Bit[], size: number, y: number];
const SHOW: readonly Sign[] = [
  ['#e2616b', () => goodBits('egg'), 1.2, -2.5],
  ['#e28a2e', hen, 0.42, -1.75],
  ['#d9a514', chick, 0.5, -1.8],
  ['#3f8fd8', goose, 0.37, -1.72],
  ['#4a7fc4', () => goodBits('milk'), 1.35, -2.42],
  ['#7a5ab8', cow, 0.37, -1.72],
  ['#3f9a6a', () => goodBits('wool'), 1.25, -2.5],
  ['#c2513e', () => truckBits('#3f9a6a'), 0.27, -2.05],
  ['#2f8a8a', () => barnBits('#c2513e', '#8f3426'), 0.32, -1.72],
  ['#d95f86', sheep, 0.4, -1.8],
  ['#8a6a2e', () => [...barnBits('#4a7fc4', '#2f5a94')], 0.32, -1.72],
  ['#5a8a2e', pigBits, 0.37, -1.65],
  ['#c8641a', foxBits, 0.38, -1.7],
  ['#a13a5e', cup, 0.42, -1.6],
  ['#4f9a3c', pullet, 0.42, -1.75],
  ['#2f7a9a', () => [...small(truckBits('#d9594c'), 0.8, -0.9, -1.9), ...small(truckBits('#4a7fc4'), 0.8, 0.9, 0.2)], 0.27, -1.9],
  ['#9a5a2e', fence, 0.4, -1.95],
  ['#6a7a1e', () => [...small(goose(), 0.8, -0.95, 0), ...small(hen(), 0.72, 1.25, 0)], 0.34, -1.75],
  ['#b0447a', () => [...small(foxBits(), 0.8, 0.95, 0), ...small(pigBits(), 0.8, -0.95, 0)], 0.32, -1.6],
  ['#d08a00', () => [...small(cup(), 1, 0, 0), ball('#ffffff', 0, -2.6, 1.1, 1.1), ball('#e2616b', 0, -2.6, 0.7, 0.7)], 0.42, -1.6],
]; // prettier-ignore
/** The rosette of a level, standing like the figures: about four units high. */
export function rosetteBits(kind: number): readonly Bit[] {
  const [ribbon, picture, size, y] = SHOW[(kind - 1) % SHOW.length]!;
  const petals = Array.from({ length: 14 }, (_, n) => (n / 14) * Math.PI * 2);
  return [
    shape(ribbon, [[-0.95, -1.6], [-0.1, -1.4], [-0.45, 0.1], [-0.85, -0.25], [-1.35, 0]], { z: -0.2, deep: 0.12 }), // prettier-ignore
    shape(ribbon, [[0.95, -1.6], [0.1, -1.4], [0.45, 0.1], [0.85, -0.25], [1.35, 0]], { z: -0.2, deep: 0.12 }), // prettier-ignore
    ...petals.map((turn) => ball(ribbon, Math.cos(turn) * 1.36, -2.5 + Math.sin(turn) * 1.36, 0.82, 0.82, { deep: 0.2 })), // prettier-ignore
    ball('#bfe3f5', 0, -2.5, 2.75, 2.75, { z: 0.16, deep: 0.2 }),
    ...small(picture(), size * 1.12, 0, y + 0.1),
  ];
}
