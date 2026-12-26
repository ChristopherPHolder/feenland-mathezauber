import { ball, type Bit, box, type Corner, curve, line, shape } from '../../shared/bits/bits';

/**
 * The things in the museum, drawn once for the flat pictures and for the 3D hall. Each one stands on
 * (0, 0), is up to four units high and wide, and `y` goes down. This file: up to the year 1500.
 */
export const INK = '#33294a';
export const WHITE = '#fffaf0';
export const STEEL = '#b9c6d8';
export const DARK_STEEL = '#8593ad';
export const GOLD = '#f3bd3c';
export const DARK_GOLD = '#c98a1d';
export const WOOD = '#b9783f';
export const DARK_WOOD = '#8a5429';
export const STONE = '#cfc4ae';
export const DARK_STONE = '#a99c84';
const SAND = '#ecc977';
const DARK_SAND = '#cfa251';
const BONE = '#fbeecb';
/** Mirrored to the other side as well. */
export const both = (draw: (side: 1 | -1) => readonly Bit[]): readonly Bit[] => [
  ...draw(-1),
  ...draw(1),
];
const mirrored = (points: readonly Corner[], side: number) =>
  points.map(([x, y]): Corner => [x * side, y]);

const dino: readonly Bit[] = [
  // Tail, body, head
  shape('#5fae5b', curve([[-2, -1.5], [-1.2, -2], [-0.4, -2.3], [0.5, -2.5], [0.9, -1.7], [0.4, -0.9], [-0.4, -0.9], [-1.1, -1.25]]), { deep: 0.8 }), // prettier-ignore
  shape('#5fae5b', curve([[0.1, -2.2], [0.3, -3.2], [0.8, -3.85], [1.9, -3.7], [2, -3.1], [1.2, -2.85], [1, -2]]), { z: 0.05, deep: 0.8 }), // prettier-ignore
  shape('#d9ecb0', curve([[0.35, -2], [0.8, -2.1], [0.75, -1.5], [0.35, -1.05], [0, -1.1]]), { z: 0.85, deep: 0.05 }), // prettier-ignore
  line('#33294a', [1.25, -3.12], [1.9, -3.2], 0.08, { z: 0.85, deep: 0.08 }),
  ...[1.35, 1.6, 1.82].map((x) => shape(WHITE, [[x - 0.09, -3.14], [x + 0.09, -3.16], [x, -2.96]], { z: 0.86, deep: 0.08 })), // prettier-ignore
  ball(WHITE, 1.08, -3.5, 0.34, 0.36, { z: 0.8, deep: 0.12 }),
  ball(INK, 1.14, -3.48, 0.17, 0.2, { z: 0.9, deep: 0.08 }),
  // Legs, small arms, the stripes on the back
  ...[-0.35, 0.45].flatMap((x, n) => [
    box(n ? '#4f9a4e' : '#438743', x, -0.85, 0.62, 1.2, { r: 0.25, z: n ? 0.45 : 0, deep: 0.5 }),
    box(n ? '#4f9a4e' : '#438743', x + 0.17, -0.18, 0.95, 0.36, { r: 0.16, z: n ? 0.45 : 0, deep: 0.55 }), // prettier-ignore
  ]),
  line('#4f9a4e', [0.95, -2.15], [1.35, -1.95], 0.17, { z: 0.6, deep: 0.3 }),
  ...[[-1.15, -1.75], [-0.6, -2], [-0.05, -2.15]].map(([x, y]) => shape('#438743', [[x!, y! - 0.18], [x! + 0.24, y! - 0.22], [x! + 0.14, y! + 0.35]], { z: 0.8, deep: 0.04 })), // prettier-ignore
];

const flute: readonly Bit[] = [
  box(DARK_STONE, 0, -0.35, 2.6, 0.7, { r: 0.16, deep: 1 }),
  line(BONE, [-1.55, -1.1], [1.55, -3.1], 0.55, { z: 0.35, deep: 0.5 }),
  ball(BONE, -1.65, -1.05, 0.68, 0.6, { z: 0.3, deep: 0.35 }),
  ball(BONE, 1.7, -3.2, 0.6, 0.55, { z: 0.3, deep: 0.35 }),
  ...[-0.9, -0.3, 0.3, 0.9].map((x) =>
    ball(INK, x, -2.1 - x * 0.645, 0.24, 0.24, { z: 0.8, deep: 0.08 }),
  ),
];

const cave: readonly Bit[] = [
  shape(DARK_STONE, curve([[-2, 0], [-2, -2.1], [-1.3, -3.4], [0.1, -3.95], [1.4, -3.4], [2, -2], [1.95, 0]], 4), { deep: 0.6 }), // prettier-ignore
  shape('#dfc39a', curve([[-1.6, -0.4], [-1.6, -2], [-1, -3], [0.1, -3.45], [1.1, -3], [1.6, -1.9], [1.5, -0.4]], 4), { z: 0.6, deep: 0.05 }), // prettier-ignore
  // A bison and a hand
  shape('#a8492b', curve([[-1.1, -1.5], [-0.95, -2.2], [-0.3, -2.45], [0.35, -1.95], [0.55, -1.4], [0, -1.15], [-0.7, -1.2]], 4), { z: 0.65, deep: 0.05 }), // prettier-ignore
  ...[-0.85, -0.5, 0.05, 0.35].map((x) => line('#a8492b', [x, -1.3], [x - 0.03, -0.75], 0.14, { z: 0.66, deep: 0.05 })), // prettier-ignore
  line(INK, [-1, -2.1], [-1.22, -2.45], 0.1, { z: 0.68, deep: 0.05 }),
  line(INK, [-0.72, -2.32], [-0.8, -2.65], 0.1, { z: 0.68, deep: 0.05 }),
  line('#a8492b', [0.5, -1.6], [0.72, -1.25], 0.08, { z: 0.66, deep: 0.05 }),
  ball('#c4622f', 1.05, -2.3, 0.42, 0.46, { z: 0.64, deep: 0.06 }),
  ...[[-0.26, -0.35], [-0.1, -0.5], [0.08, -0.5], [0.24, -0.36]].map(([x, y]) => line('#c4622f', [1.05 + x! * 0.5, -2.35], [1.05 + x!, -2.3 + y!], 0.12, { z: 0.64, deep: 0.05 })), // prettier-ignore
];

const spear: readonly Bit[] = [
  box(DARK_STONE, 0, -0.3, 2.2, 0.6, { r: 0.16, deep: 1 }),
  line(WOOD, [-1.1, -0.5], [0.85, -3], 0.24, { z: 0.4, deep: 0.3 }),
  shape('#7f8798', [[0.55, -2.95], [1.6, -3.95], [1.15, -2.55], [0.85, -2.6]], { z: 0.35, deep: 0.25 }), // prettier-ignore
  shape(
    '#a6aebd',
    [
      [0.85, -2.95],
      [1.6, -3.95],
      [1.1, -2.85],
    ],
    { z: 0.58, deep: 0.05 },
  ),
  line('#e8d3a2', [0.55, -2.85], [0.95, -2.62], 0.16, { z: 0.6, deep: 0.1 }),
  line('#e8d3a2', [0.42, -2.68], [0.8, -2.42], 0.16, { z: 0.6, deep: 0.1 }),
];

const knife: readonly Bit[] = [
  box(DARK_STONE, 0, -0.3, 2.4, 0.6, { r: 0.16, deep: 1 }),
  shape('#6f7789', curve([[-0.55, -1.55], [-0.75, -2.6], [0.1, -3.9], [0.75, -2.7], [0.6, -1.55]], 4), { z: 0.3, deep: 0.35 }), // prettier-ignore
  shape('#98a1b3', [[-0.35, -1.9], [-0.45, -2.6], [0.1, -3.6], [0.1, -2.1]], { z: 0.62, deep: 0.05 }), // prettier-ignore
  shape(
    '#b4bccb',
    [
      [0.1, -2.1],
      [0.1, -3.6],
      [0.5, -2.7],
      [0.4, -1.9],
    ],
    { z: 0.62, deep: 0.05 },
  ),
  box(WOOD, 0, -1.15, 0.85, 1.2, { r: 0.24, z: 0.25, deep: 0.5 }),
  ...[-1.62, -1.42].map((y) => box('#e8d3a2', 0, y, 0.95, 0.14, { z: 0.22, deep: 0.58 })),
];

const wheel = (color: string, x: number, y: number, size: number, z: number, hub = DARK_WOOD) => [
  ball(color, x, y, size, size, { z, deep: 0.22 }),
  ball(hub, x, y, size * 0.26, size * 0.26, { z: z + 0.16, deep: 0.14 }),
];
const cart: readonly Bit[] = [
  box('#c98f55', 0.1, -1.75, 3, 0.4, { r: 0.08, deep: 1.1 }),
  ...[-1.2, -0.4, 0.4, 1.2].map((x) => box(WOOD, x + 0.1, -2.4, 0.2, 1, { r: 0.06, z: 0.9, deep: 0.15 })), // prettier-ignore
  box('#c98f55', 0.1, -2.85, 3, 0.25, { r: 0.08, z: 0.9, deep: 0.2 }),
  // Sacks of grain
  ball('#efdcae', -0.5, -2.6, 1.3, 1.1, { z: 0.35, deep: 0.45 }),
  ball('#e3c98f', 0.75, -2.6, 1.3, 1.2, { z: 0.35, deep: 0.45 }),
  line(WOOD, [-1.4, -1.7], [-2, -0.9], 0.2, { z: 0.4, deep: 0.3 }),
  // A wheel of planks, without spokes
  ...wheel('#a5682f', 0.15, -0.95, 1.9, 1.1),
  ...[-0.35, 0.65].map((x) => line(DARK_WOOD, [x, -0.3], [x, -1.6], 0.07, { z: 1.32, deep: 0.05 })),
];

const wedge = (x: number, y: number, turn: number) => box('#8f5a33', x, y, 0.36, 0.13, { r: 0.05, z: 0.7, deep: 0.05, turn }); // prettier-ignore
const clay: readonly Bit[] = [
  box(DARK_STONE, 0, -0.25, 2.8, 0.5, { r: 0.16, deep: 1 }),
  box('#d59a63', 0, -2.1, 2.7, 3.1, { r: 0.5, z: 0.15, deep: 0.55 }),
  ...[-3.2, -2.6, -2, -1.4, -0.95].flatMap((y, row) =>
    [-0.85, -0.3, 0.3, 0.85].map((x, n) => wedge(x, y, [0, 90, 35, -35][(row * 3 + n) % 4]!)),
  ),
  ...[-2.9, -2.3, -1.7].map((y) => line('#b97c48', [-1.1, y], [1.1, y], 0.05, { z: 0.68, deep: 0.03 })), // prettier-ignore
];

const pyramid: readonly Bit[] = [
  shape(SAND, [[-2, 0], [0.35, -3.6], [0.95, 0]], { deep: 0.7 }), // prettier-ignore
  shape(DARK_SAND, [[0.95, 0], [0.35, -3.6], [2, -0.35]], { deep: 0.6 }), // prettier-ignore
  ...[-0.7, -1.4, -2.1, -2.8].map((y) => {
    const share = -y / 3.6;
    return line(DARK_SAND, [-2 + 2.35 * share + 0.12, y], [0.95 - 0.6 * share - 0.06, y], 0.06, { z: 0.7, deep: 0.03 }); // prettier-ignore
  }),
  box(DARK_WOOD, -0.45, -0.32, 0.42, 0.62, { r: 0.05, z: 0.7, deep: 0.05 }),
];

const sphinx: readonly Bit[] = [
  box(DARK_SAND, 0, -0.2, 4, 0.4, { r: 0.08, deep: 1.1 }),
  shape(SAND, curve([[-1.9, -0.4], [-1.8, -1.6], [-0.8, -1.8], [0.4, -1.7], [0.6, -0.4]], 4), { z: 0.1, deep: 0.8 }), // prettier-ignore
  box(SAND, 1.1, -0.65, 1.7, 0.5, { r: 0.22, z: 0.4, deep: 0.6 }),
  shape('#3f87c9', [[0, -1.3], [0.2, -3.2], [0.65, -3.75], [1.15, -3.75], [1.6, -3.2], [1.75, -1.3]], { z: 0.2, deep: 0.5 }), // prettier-ignore
  ...[-1.6, -2.1, -2.6].map((y, n) => both((side) => [line(GOLD, [0.88 + side * (0.5), y], [0.88 + side * (0.78 - n * 0.06), y], 0.13, { z: 0.7, deep: 0.05 })])).flat(), // prettier-ignore
  box('#f0cf8c', 0.88, -2.55, 0.95, 1.4, { r: 0.42, z: 0.55, deep: 0.35 }),
  line(GOLD, [0.35, -3.3], [1.4, -3.3], 0.2, { z: 0.75, deep: 0.1 }),
  ...both((side) => [ball(INK, 0.88 + side * 0.22, -2.7, 0.13, 0.15, { z: 0.88, deep: 0.05 })]),
  line('#a9762f', [0.72, -2.16], [1.04, -2.16], 0.07, { z: 0.9, deep: 0.04 }),
  line(DARK_SAND, [-1.75, -0.7], [-1.95, -1.9], 0.16, { z: 0.2, deep: 0.2 }),
];

const papyrus: readonly Bit[] = [
  box('#f3deaa', 0, -2, 2.7, 3, { r: 0.05, z: 0.25, deep: 0.14 }),
  ...both((side) => [
    line(WOOD, [side * 1.4, -0.2], [side * 1.4, -3.8], 0.22, { z: 0.35, deep: 0.3 }),
    line('#e6c888', [side * 1.4, -0.5], [side * 1.4, -3.5], 0.5, { z: 0.25, deep: 0.45 }),
  ]),
  // Picture signs: an eye, a bird, water, the sun
  ball(INK, -0.62, -2.95, 0.72, 0.36, { z: 0.39, deep: 0.04 }),
  ball('#f3deaa', -0.62, -2.95, 0.54, 0.22, { z: 0.42, deep: 0.03 }),
  ball(INK, -0.62, -2.95, 0.2, 0.22, { z: 0.44, deep: 0.03 }),
  ball('#c4482f', 0.6, -2.95, 0.55, 0.55, { z: 0.39, deep: 0.04 }),
  ball('#3f7f6d', -0.62, -1.85, 0.7, 0.36, { z: 0.39, deep: 0.04, turn: -18 }),
  ball('#3f7f6d', -0.32, -2.15, 0.28, 0.28, { z: 0.39, deep: 0.05 }),
  line('#3f7f6d', [-0.62, -1.7], [-0.62, -1.4], 0.08, { z: 0.39, deep: 0.04 }),
  ...[0, 0.24, 0.48].map((x) => line('#2f6fb0', [0.2 + x, -1.75], [0.32 + x, -1.95], 0.08, { z: 0.39, deep: 0.04 })), // prettier-ignore
  ...[0, 0.24, 0.48].map((x) => line('#2f6fb0', [0.32 + x, -1.95], [0.44 + x, -1.75], 0.08, { z: 0.39, deep: 0.04 })), // prettier-ignore
  ...[-0.95, -0.7].map((y) => line(INK, [-0.85, y], [0.85, y], 0.08, { z: 0.39, deep: 0.04 })),
];

const mummy: readonly Bit[] = [
  shape(GOLD, curve([[-0.55, 0], [-0.8, -1.2], [-1.15, -2.4], [-0.85, -3.5], [0, -3.95], [0.85, -3.5], [1.15, -2.4], [0.8, -1.2], [0.55, 0]], 4), { deep: 0.7 }), // prettier-ignore
  ...[-2.35, -1.95, -1.55, -1.15, -0.75, -0.35].map((y, n) => line(n % 2 ? '#c4482f' : '#2f6fb0', [-0.68 + (n > 2 ? 0.08 * (n - 1) : 0), y], [0.68 - (n > 2 ? 0.08 * (n - 1) : 0), y], 0.17, { z: 0.7, deep: 0.06 })), // prettier-ignore
  both((side) => [shape('#2f6fb0', mirrored([[0.35, -3.6], [0.78, -3.4], [0.92, -2.55], [0.5, -2.5]], side), { z: 0.68, deep: 0.06 })]), // prettier-ignore
  ball('#f7d79a', 0, -3.1, 0.86, 1, { z: 0.62, deep: 0.25 }),
  both((side) => [ball(INK, side * 0.2, -3.18, 0.17, 0.12, { z: 0.85, deep: 0.05 })]),
  line('#a9762f', [-0.13, -2.86], [0.13, -2.86], 0.06, { z: 0.86, deep: 0.04 }),
  box('#2f6fb0', 0, -2.52, 0.18, 0.3, { r: 0.08, z: 0.78, deep: 0.15 }),
].flat();

const coin: readonly Bit[] = [
  box(DARK_STONE, 0, -0.3, 2.6, 0.6, { r: 0.16, deep: 1 }),
  ball(DARK_GOLD, 0, -2.2, 3.1, 3.1, { z: 0.3, deep: 0.22 }),
  ball(GOLD, 0, -2.2, 2.6, 2.6, { z: 0.42, deep: 0.16 }),
  // An owl, as on old Greek coins
  ball(DARK_GOLD, 0, -2, 1.1, 1.5, { z: 0.55, deep: 0.1 }),
  ball(DARK_GOLD, 0, -2.75, 1.05, 0.85, { z: 0.55, deep: 0.12 }),
  ...both((side) => [
    ball(WHITE, side * 0.24, -2.8, 0.38, 0.38, { z: 0.64, deep: 0.06 }),
    ball(INK, side * 0.24, -2.8, 0.18, 0.18, { z: 0.69, deep: 0.04 }),
    line(DARK_GOLD, [side * 0.2, -1.35], [side * 0.2, -1.12], 0.1, { z: 0.55, deep: 0.08 }),
  ]),
  shape(
    WHITE,
    [
      [-0.09, -2.68],
      [0.09, -2.68],
      [0, -2.48],
    ],
    { z: 0.68, deep: 0.05 },
  ),
];

const arch = (x: number, y: number, w: number, h: number): readonly Bit[] => [
  box('#8d6f52', x, y, w, h, { r: w / 2, z: 0.8, deep: 0.05 }),
  box('#8d6f52', x, y + h / 4, w, h / 2, { r: 0.02, z: 0.8, deep: 0.05 }),
];
const arena: readonly Bit[] = [
  box('#e6cfa0', 0, -1.05, 4, 2.1, { r: 0.1, deep: 0.8 }),
  // The outer wall is still there on one side only.
  shape('#e6cfa0', [[-2, -2], [-2, -3.7], [-0.2, -3.7], [0.3, -3], [0.9, -2.9], [1.1, -2]], { deep: 0.8 }), // prettier-ignore
  ...[-1.5, -0.75, 0, 0.75, 1.5].flatMap((x) => [...arch(x, -0.5, 0.46, 0.8), ...arch(x, -1.55, 0.42, 0.7)]), // prettier-ignore
  ...[-1.5, -0.75, 0].flatMap((x) => arch(x, -2.6, 0.38, 0.62)),
  ...[-1, -2.05].map((y) => line('#c9ab74', [-1.95, y], [1.95, y], 0.12, { z: 0.8, deep: 0.08 })),
  line('#c9ab74', [-1.95, -3.05], [0.2, -3.05], 0.1, { z: 0.8, deep: 0.08 }),
  ...[-1.6, -1.1, -0.6].map((x) => box('#8d6f52', x, -3.35, 0.18, 0.22, { r: 0.03, z: 0.8, deep: 0.04 })), // prettier-ignore
];

const legion: readonly Bit[] = [
  // The red crest
  shape('#d8402f', curve([[-1.5, -2.2], [-1.45, -3.3], [-0.5, -3.95], [0.6, -3.95], [1.4, -3.3], [1.2, -2.9], [0, -3.2], [-0.9, -2.7]], 4), { z: 0.3, deep: 0.35 }), // prettier-ignore
  shape(GOLD, curve([[-1.15, -1.6], [-1.15, -2.6], [-0.4, -3.35], [0.6, -3.3], [1.2, -2.6], [1.25, -1.7]], 4), { deep: 0.95 }), // prettier-ignore
  box(DARK_GOLD, 0.1, -1.85, 2.9, 0.34, { r: 0.14, z: 0.05, deep: 1.05 }),
  shape(
    GOLD,
    [
      [-1.35, -1.7],
      [-0.95, -0.6],
      [-1.7, -0.35],
    ],
    { deep: 0.8 },
  ),
  shape(
    GOLD,
    [
      [0.1, -1.7],
      [1.05, -1.7],
      [0.95, -0.7],
      [0.55, -0.35],
    ],
    { z: 0.3, deep: 0.65 },
  ),
  ball(DARK_GOLD, 0.62, -1.25, 0.24, 0.24, { z: 0.95, deep: 0.06 }),
  ball(DARK_GOLD, -0.1, -2.6, 0.24, 0.24, { z: 0.9, deep: 0.08 }),
  box(WOOD, 0, -0.13, 1.9, 0.26, { r: 0.1, deep: 0.9 }),
  box(WOOD, 0, -0.75, 0.35, 1.2, { r: 0.08, z: 0.2, deep: 0.3 }),
];

const amphora: readonly Bit[] = [
  box(DARK_WOOD, 0, -0.18, 1.7, 0.36, { r: 0.12, deep: 1 }),
  shape('#d9773f', curve([[-0.22, -0.3], [-0.95, -1.7], [-0.95, -2.5], [-0.35, -3.1], [0.35, -3.1], [0.95, -2.5], [0.95, -1.7], [0.22, -0.3]], 4), { z: 0.1, deep: 0.8 }), // prettier-ignore
  box('#d9773f', 0, -3.35, 0.6, 0.7, { r: 0.08, z: 0.2, deep: 0.55 }),
  box('#b95d2a', 0, -3.78, 0.95, 0.28, { r: 0.12, z: 0.1, deep: 0.75 }),
  ...both((side) => [
    line('#b95d2a', [side * 0.35, -3.5], [side * 1.05, -3.3], 0.18, { z: 0.4, deep: 0.25 }),
    line('#b95d2a', [side * 1.05, -3.3], [side * 0.9, -2.5], 0.18, { z: 0.4, deep: 0.25 }),
  ]),
  line(INK, [-0.85, -2.45], [0.85, -2.45], 0.12, { z: 0.88, deep: 0.05 }),
  line(INK, [-0.85, -1.75], [0.85, -1.75], 0.12, { z: 0.88, deep: 0.05 }),
  ...[-0.55, -0.1, 0.35].flatMap((x) => [
    line(INK, [x, -1.98], [x + 0.2, -2.22], 0.08, { z: 0.88, deep: 0.05 }),
    line(INK, [x + 0.2, -2.22], [x + 0.4, -1.98], 0.08, { z: 0.88, deep: 0.05 }),
  ]),
];

const wax: readonly Bit[] = [
  box(DARK_STONE, 0, -0.25, 3.2, 0.5, { r: 0.16, deep: 1 }),
  ...both((side) => [
    box(WOOD, side * 0.9, -1.9, 1.7, 2.7, { r: 0.12, z: 0.2, deep: 0.35 }),
    box('#4a3a35', side * 0.9, -1.9, 1.3, 2.25, { r: 0.05, z: 0.55, deep: 0.04 }),
  ]),
  ...[-1.6, -2.35].map((y) => line('#e8d3a2', [-0.16, y], [0.16, y], 0.12, { z: 0.6, deep: 0.08 })),
  // Scratched letters
  ...[-2.7, -2.2, -1.7, -1.2].map((y, n) => line('#e6d5bd', [-1.4, y], [-0.45 - (n % 2) * 0.25, y], 0.08, { z: 0.6, deep: 0.03 })), // prettier-ignore
  ...[-2.7, -2.2].map((y) => line('#e6d5bd', [0.4, y], [1.25, y], 0.08, { z: 0.6, deep: 0.03 })),
  // The stylus
  line(GOLD, [0.7, -1.1], [1.75, -3.4], 0.16, { z: 0.75, deep: 0.16 }),
];

const lamp: readonly Bit[] = [
  box(DARK_STONE, 0, -0.3, 2.6, 0.6, { r: 0.18, deep: 1 }),
  // A flat pot with a handle at the back and a spout in front
  line('#a9522a', [-1.35, -1.5], [-1.75, -1.9], 0.26, { z: 0.35, deep: 0.25 }),
  line('#a9522a', [-1.75, -1.9], [-1.3, -2.15], 0.26, { z: 0.35, deep: 0.25 }),
  shape('#cf7440', curve([[-1.45, -1.55], [-1.1, -2.1], [0.3, -2.1], [1.75, -2.15], [1.8, -1.8], [1, -1.2], [0.2, -0.65], [-0.8, -0.65]], 4), { z: 0.1, deep: 0.8 }), // prettier-ignore
  ball('#a9522a', -0.35, -1.95, 1.4, 0.42, { z: 0.6, deep: 0.35 }),
  ball(INK, -0.35, -1.95, 0.7, 0.2, { z: 0.8, deep: 0.2 }),
  line('#e79a63', [-0.85, -1.2], [0.6, -1.2], 0.12, { z: 0.88, deep: 0.05 }),
  // The wick and its flame
  line(INK, [1.58, -2.05], [1.62, -2.4], 0.14, { z: 0.45, deep: 0.14 }),
  shape('#ff9a2e', curve([[1.62, -3.85], [2, -3], [1.95, -2.5], [1.62, -2.3], [1.28, -2.5], [1.25, -3]], 4), { z: 0.35, deep: 0.3 }), // prettier-ignore
  shape('#ffe27a', curve([[1.62, -3.3], [1.8, -2.85], [1.76, -2.55], [1.62, -2.42], [1.46, -2.55], [1.44, -2.85]], 4), { z: 0.66, deep: 0.05 }), // prettier-ignore
];

const codex: readonly Bit[] = [
  box(DARK_WOOD, 0, -0.22, 3, 0.44, { r: 0.14, deep: 1 }),
  // Two pages, open
  box('#7a3b2a', 0, -2, 3.9, 3, { r: 0.12, z: 0.1, deep: 0.25 }),
  ...both((side) => [box('#f6e7bf', side * 0.93, -2.02, 1.76, 2.72, { r: 0.08, z: 0.35, deep: 0.16 })]), // prettier-ignore
  line('#d9c08a', [0, -0.7], [0, -3.34], 0.12, { z: 0.44, deep: 0.08 }),
  // A big painted letter and leaves in gold on the left
  box('#2f6fb0', -0.93, -2.45, 1.25, 1.4, { r: 0.08, z: 0.52, deep: 0.03 }),
  box(GOLD, -0.93, -2.45, 1.02, 1.17, { r: 0.05, z: 0.55, deep: 0.03 }),
  line('#c4482f', [-0.93, -2.9], [-1.25, -2.02], 0.17, { z: 0.6, deep: 0.05 }),
  line('#c4482f', [-0.93, -2.9], [-0.61, -2.02], 0.17, { z: 0.6, deep: 0.05 }),
  line('#c4482f', [-1.12, -2.35], [-0.74, -2.35], 0.14, { z: 0.6, deep: 0.05 }),
  ...[-1.45, -1.18, -0.92].map((y) => line(INK, [-1.55, y], [-0.32, y], 0.07, { z: 0.52, deep: 0.03 })), // prettier-ignore
  // Lines of writing on the right, and the feather over them
  ...[-3.05, -2.74, -2.43, -2.12, -1.81, -1.5, -1.19, -0.92].map((y, n) => line(n % 4 ? INK : '#c4482f', [0.3, y], [1.58 - (n % 3) * 0.2, y], 0.07, { z: 0.52, deep: 0.03 })), // prettier-ignore
  line(DARK_STEEL, [0.75, -1.05], [1.6, -3.1], 0.09, { z: 0.72, deep: 0.08 }),
  shape(WHITE, curve([[1.02, -1.75], [1.15, -2.6], [1.75, -3.75], [2, -3.55], [1.75, -2.4]], 4), { z: 0.68, deep: 0.08 }), // prettier-ignore
  line(DARK_STEEL, [1.1, -1.9], [1.8, -3.45], 0.06, { z: 0.76, deep: 0.04 }),
];

const viking: readonly Bit[] = [
  line(DARK_WOOD, [0, -1.1], [0, -3.85], 0.16, { z: 0.35, deep: 0.2 }),
  shape(WHITE, [[-1.2, -3.6], [1.2, -3.6], [1.35, -1.6], [-1.35, -1.6]], { z: 0.45, deep: 0.1 }), // prettier-ignore
  ...[-0.95, -0.2, 0.55].map((x) => shape('#d8402f', [[x, -3.6], [x + 0.4, -3.6], [x + 0.44, -1.6], [x - 0.02, -1.6]], { z: 0.55, deep: 0.04 })), // prettier-ignore
  shape(WOOD, curve([[-1.95, -1.7], [-1.5, -1.15], [0, -1], [1.5, -1.15], [1.95, -1.7], [1.55, -0.3], [0.9, -0.05], [-0.9, -0.05], [-1.55, -0.3]], 4), { z: 0.1, deep: 0.8 }), // prettier-ignore
  line(DARK_WOOD, [-1.45, -0.55], [1.45, -0.55], 0.09, { z: 0.88, deep: 0.05 }),
  // The dragon's head at the front
  line(WOOD, [1.75, -1.3], [1.72, -2.35], 0.28, { z: 0.35, deep: 0.35 }),
  ball(WOOD, 1.72, -2.5, 0.62, 0.44, { z: 0.35, deep: 0.25 }),
  ball(INK, 1.76, -2.55, 0.11, 0.11, { z: 0.6, deep: 0.05 }),
  line(WOOD, [-1.75, -1.35], [-1.85, -2.15], 0.2, { z: 0.35, deep: 0.3 }),
  ...[-1.05, -0.35, 0.35, 1.05].flatMap((x, n) => [
    ball(['#f3bd3c', '#2f6fb0', '#d8402f', '#3f9a5f'][n]!, x, -0.95, 0.6, 0.6, { z: 0.85, deep: 0.12 }), // prettier-ignore
    ball(WHITE, x, -0.95, 0.18, 0.18, { z: 0.95, deep: 0.05 }),
  ]),
];

const crenels = (x: number, y: number, w: number, z: number, color: string): readonly Bit[] =>
  [-1, 0, 1].map((n) => box(color, x + n * w * 0.38, y, w * 0.24, 0.3, { r: 0.03, z, deep: 0.6 }));
const castle: readonly Bit[] = [
  box(STONE, 0, -1, 2.6, 2, { r: 0.05, z: 0.1, deep: 0.6 }),
  ...crenels(0, -2.12, 2.2, 0.1, STONE),
  ...both((side) => [
    box('#bdb199', side * 1.4, -1.35, 1.1, 2.7, { r: 0.06, z: 0.15, deep: 0.8 }),
    shape('#c4482f', [[side * 1.4 - 0.65, -2.7], [side * 1.4, -3.9], [side * 1.4 + 0.65, -2.7]], { z: 0.25, deep: 0.6 }), // prettier-ignore
    box(INK, side * 1.4, -1.9, 0.18, 0.5, { r: 0.08, z: 0.95, deep: 0.04 }),
  ]),
  line(DARK_WOOD, [0, -2.2], [0, -3.7], 0.09, { z: 0.35, deep: 0.1 }),
  shape(
    GOLD,
    [
      [0.03, -3.7],
      [0.85, -3.45],
      [0.03, -3.2],
    ],
    { z: 0.35, deep: 0.08 },
  ),
  box(DARK_WOOD, 0, -0.55, 0.95, 1.1, { r: 0.4, z: 0.7, deep: 0.05 }),
  box(DARK_WOOD, 0, -0.25, 0.95, 0.5, { r: 0.02, z: 0.7, deep: 0.05 }),
  ...[-0.22, 0.02, 0.26].map((x) => line(DARK_STEEL, [x, -0.05], [x, -0.95], 0.06, { z: 0.75, deep: 0.03 })), // prettier-ignore
  ...[[-0.85, -1.5], [0.75, -1.7], [0.8, -0.8]].map(([x, y]) => box('#bdb199', x!, y!, 0.36, 0.17, { r: 0.04, z: 0.7, deep: 0.04 })), // prettier-ignore
];

const shield: readonly Bit[] = [
  box(DARK_WOOD, 0, -0.18, 1.8, 0.36, { r: 0.12, deep: 1 }),
  shape(DARK_STEEL, curve([[-1.5, -3.8], [0, -3.95], [1.5, -3.8], [1.5, -2.2], [0, -0.2], [-1.5, -2.2]], 4), { z: 0.15, deep: 0.4 }), // prettier-ignore
  shape('#2f6fb0', curve([[-1.25, -3.6], [0, -3.72], [1.25, -3.6], [1.25, -2.25], [0, -0.55], [-1.25, -2.25]], 4), { z: 0.55, deep: 0.06 }), // prettier-ignore
  // A golden lion's head
  ball(DARK_GOLD, 0, -2.45, 1.75, 1.7, { z: 0.6, deep: 0.1 }),
  ball(GOLD, 0, -2.4, 1.2, 1.2, { z: 0.68, deep: 0.1 }),
  ...both((side) => [
    ball(GOLD, side * 0.58, -3, 0.4, 0.4, { z: 0.66, deep: 0.1 }),
    ball(INK, side * 0.24, -2.55, 0.16, 0.2, { z: 0.78, deep: 0.05 }),
    line(INK, [0, -2.15], [side * 0.18, -2.05], 0.06, { z: 0.78, deep: 0.04 }),
  ]),
  ball(INK, 0, -2.26, 0.24, 0.17, { z: 0.77, deep: 0.05 }),
];

const visor: readonly Bit[] = [
  shape('#d8402f', curve([[-0.1, -3.4], [-0.5, -4], [-1.6, -3.7], [-1.9, -2.6], [-1.3, -3.1]], 4), { z: 0.3, deep: 0.3 }), // prettier-ignore
  shape(STEEL, curve([[-1.1, -0.9], [-1.25, -2.4], [-0.5, -3.45], [0.6, -3.4], [1.25, -2.5], [1.1, -0.9]], 4), { deep: 0.95 }), // prettier-ignore
  shape('#d5deea', [[-0.75, -2.6], [1.2, -2.6], [1.75, -1.7], [1, -1], [-0.75, -1.2]], { z: 0.2, deep: 0.9 }), // prettier-ignore
  line(INK, [-0.25, -2.25], [1.3, -2.25], 0.2, { z: 1.1, deep: 0.06 }),
  ...[0.1, 0.5, 0.9].map((x) => line(INK, [x, -1.75], [x, -1.35], 0.09, { z: 1.1, deep: 0.04 })),
  ball(DARK_STEEL, -0.65, -2.2, 0.32, 0.32, { z: 1.05, deep: 0.1 }),
  box(DARK_STEEL, 0, -0.65, 2.4, 0.5, { r: 0.2, deep: 1.05 }),
  box(DARK_WOOD, 0, -0.18, 1.9, 0.36, { r: 0.12, deep: 1 }),
];

const lance: readonly Bit[] = [
  box(DARK_WOOD, 0, -0.25, 2.2, 0.5, { r: 0.12, deep: 1 }),
  ...Array.from({ length: 7 }, (_, n) => {
    const [a, b] = [n / 7, (n + 1) / 7];
    const at = (s: number): [number, number] => [-1.3 + s * 2.7, -0.5 - s * 3.1];
    return line(n % 2 ? WHITE : '#d8402f', at(a), at(b), 0.42 - n * 0.03, { z: 0.35, deep: 0.45 });
  }),
  shape(
    STEEL,
    [
      [1.2, -3.45],
      [1.85, -4],
      [1.5, -3.25],
    ],
    { z: 0.4, deep: 0.3 },
  ),
  shape(
    DARK_STEEL,
    [
      [-1.15, -1.15],
      [-0.6, -0.65],
      [-0.35, -1.6],
    ],
    { z: 0.3, deep: 0.7 },
  ),
  shape(GOLD, [[0.5, -2.55], [1.8, -2.1], [0.95, -1.9], [1.5, -1.45], [0.12, -2.1]], { z: 0.4, deep: 0.08 }), // prettier-ignore
];

const press: readonly Bit[] = [
  ...both((side) => [
    box(WOOD, side * 1.4, -2, 0.42, 4, { r: 0.08, z: 0.2, deep: 0.5 }),
    box(DARK_WOOD, side * 1.4, -0.12, 0.8, 0.24, { r: 0.08, deep: 0.9 }),
  ]),
  box(DARK_WOOD, 0, -3.65, 3.3, 0.5, { r: 0.1, z: 0.15, deep: 0.6 }),
  // The screw with its long handle
  box(DARK_STEEL, 0, -2.85, 0.36, 1.4, { r: 0.1, z: 0.3, deep: 0.35 }),
  ...[-3.2, -2.95, -2.7].map((y) => line(INK, [-0.18, y + 0.05], [0.18, y - 0.05], 0.06, { z: 0.66, deep: 0.04 })), // prettier-ignore
  line(WOOD, [-0.1, -2.35], [1.85, -2.75], 0.17, { z: 0.7, deep: 0.2 }),
  box(DARK_WOOD, 0, -2, 1.9, 0.36, { r: 0.06, z: 0.15, deep: 0.8 }),
  box(WOOD, 0, -0.85, 2.7, 0.3, { r: 0.06, z: 0.1, deep: 1 }),
  // The page with its letters
  box(WHITE, 0, -1.35, 1.7, 0.75, { r: 0.04, z: 0.55, deep: 0.12 }),
  ...[-1.55, -1.38, -1.21].map((y, n) => line(INK, [-0.62, y], [0.62 - (n === 2 ? 0.4 : 0), y], 0.07, { z: 0.67, deep: 0.03 })), // prettier-ignore
];

export const OLD_ART = {
  dino,
  flute,
  cave,
  spear,
  knife,
  cart,
  clay,
  pyramid,
  sphinx,
  papyrus,
  mummy,
  coin,
  arena,
  legion,
  amphora,
  wax,
  lamp,
  codex,
  viking,
  castle,
  shield,
  visor,
  lance,
  press,
} as const;
