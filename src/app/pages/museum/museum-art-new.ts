import { ball, type Bit, box, curve, line, shape } from '../../shared/bits/bits';
import { both, DARK_GOLD, DARK_STEEL, DARK_WOOD, GOLD, INK, STEEL, WHITE, WOOD } from './museum-art-old'; // prettier-ignore

/** The things in the museum from about 1500 until today; see `museum-art-old.ts` for the rules. */

const RED = '#e2574c';
const GREEN = '#4f9f6a';

const caravel: readonly Bit[] = [
  ...[-1.15, 0.1, 1.15].map((x, n) => line(DARK_WOOD, [x, -1], [x, [-3.1, -3.9, -3.2][n]!], 0.13, { z: 0.35, deep: 0.15 })), // prettier-ignore
  shape(WHITE, curve([[-0.6, -3.5], [0.85, -3.5], [1, -2.5], [0.75, -1.7], [-0.5, -1.7], [-0.35, -2.5]], 4), { z: 0.45, deep: 0.16 }), // prettier-ignore
  line(RED, [0.18, -3.15], [0.18, -2.05], 0.2, { z: 0.6, deep: 0.05 }),
  line(RED, [-0.22, -2.6], [0.6, -2.6], 0.2, { z: 0.6, deep: 0.05 }),
  shape(WHITE, [[-1.75, -2.85], [-0.75, -2.95], [-0.7, -1.7], [-1.65, -1.7]], { z: 0.45, deep: 0.12 }), // prettier-ignore
  shape(
    WHITE,
    [
      [1.05, -3.05],
      [1.85, -1.75],
      [1.05, -1.7],
    ],
    { z: 0.45, deep: 0.12 },
  ),
  shape(
    GOLD,
    [
      [0.1, -3.95],
      [0.75, -3.8],
      [0.1, -3.62],
    ],
    { z: 0.42, deep: 0.05 },
  ),
  shape(WOOD, curve([[-1.95, -1.9], [-1.2, -1.75], [-1, -1.15], [0.9, -1.1], [1.1, -1.55], [1.95, -1.6], [1.4, -0.3], [0.8, 0], [-1, 0], [-1.6, -0.5]], 4), { z: 0.1, deep: 0.8 }), // prettier-ignore
  line(GOLD, [-1.45, -0.85], [1.35, -0.75], 0.12, { z: 0.88, deep: 0.05 }),
  ...[-0.8, -0.1, 0.6].map((x) => box(INK, x, -0.45, 0.2, 0.2, { r: 0.04, z: 0.88, deep: 0.04 })),
];

const potato: readonly Bit[] = [
  shape(
    DARK_WOOD,
    [
      [-1.75, -1.35],
      [1.75, -1.35],
      [1.4, 0],
      [-1.4, 0],
    ],
    { z: 0.3, deep: 0.9 },
  ),
  ...[-0.95, -0.45].map((y) => line(WOOD, [-1.5, y], [1.5, y], 0.12, { z: 1.2, deep: 0.05 })),
  ball('#d9a75f', -0.95, -1.75, 1.5, 1.2, { z: 0.35, deep: 0.5, turn: -12 }),
  ball('#e6b873', 0.85, -1.8, 1.7, 1.3, { z: 0.35, deep: 0.5, turn: 14 }),
  ball('#dfae66', -0.1, -2.7, 1.7, 1.3, { z: 0.3, deep: 0.5, turn: -6 }),
  ...[[-1.2, -1.85], [-0.7, -1.6], [0.6, -1.95], [1.15, -1.6], [-0.45, -2.85], [0.25, -2.55]].map(([x, y]) => ball('#a87436', x!, y!, 0.16, 0.11, { z: 0.82, deep: 0.05 })), // prettier-ignore
  line(GREEN, [0.05, -3.25], [0.15, -3.75], 0.12, { z: 0.4, deep: 0.1 }),
  ball(GREEN, 0.5, -3.75, 0.7, 0.36, { z: 0.4, deep: 0.1, turn: -20 }),
  ball(GREEN, -0.2, -3.8, 0.6, 0.32, { z: 0.4, deep: 0.1, turn: 20 }),
];

const telescope: readonly Bit[] = [
  ...[-0.95, 0, 0.95].map((x) => line(WOOD, [0, -1.9], [x, -0.1], 0.17, { z: x ? 0.3 : 0.05, deep: 0.25 })), // prettier-ignore
  ball(DARK_GOLD, 0, -1.95, 0.5, 0.5, { z: 0.3, deep: 0.3 }),
  line('#7a3b2a', [-1, -1.75], [0.5, -2.75], 0.5, { z: 0.35, deep: 0.55 }),
  line(GOLD, [0.5, -2.75], [1.45, -3.38], 0.68, { z: 0.35, deep: 0.65 }),
  line(GOLD, [-1.15, -1.65], [-0.95, -1.78], 0.34, { z: 0.35, deep: 0.45 }),
  line('#a8dcf5', [1.55, -3.47], [1.62, -3.52], 0.62, { z: 0.35, deep: 0.62 }),
  line(DARK_GOLD, [-0.3, -2.52], [-0.05, -2.08], 0.12, { z: 0.8, deep: 0.1 }),
];

const balloon: readonly Bit[] = [
  ball('#3f73c4', 0, -2.65, 2.7, 2.7, { deep: 0.75 }),
  shape(
    '#3f73c4',
    [
      [-1.15, -2],
      [1.15, -2],
      [0.45, -1.1],
      [-0.45, -1.1],
    ],
    { deep: 0.6 },
  ),
  ...both((side) => [ball(GOLD, side * 0.6, -2.65, 0.4, 2.25, { z: 0.5, deep: 0.2 })]),
  ball(GOLD, 0, -2.65, 0.42, 2.5, { z: 0.6, deep: 0.2 }),
  line(RED, [-1.2, -2.35], [1.2, -2.35], 0.26, { z: 0.65, deep: 0.15 }),
  ...both((side) => [line(WHITE, [side * 0.42, -1.1], [side * 0.36, -0.7], 0.06, { z: 0.3, deep: 0.1 })]), // prettier-ignore
  box(WOOD, 0, -0.38, 0.95, 0.72, { r: 0.12, z: 0.1, deep: 0.6 }),
  line(DARK_WOOD, [-0.42, -0.5], [0.42, -0.5], 0.08, { z: 0.7, deep: 0.05 }),
];

const spokes = (x: number, y: number, size: number, z: number, color: string, count = 4) => [
  ball(INK, x, y, size, size, { z, deep: 0.12 }),
  ball('#e9e3f2', x, y, size * 0.82, size * 0.82, { z: z + 0.04, deep: 0.12 }),
  ...Array.from({ length: count }, (_, n) => {
    const a = (n / count) * Math.PI;
    const [dx, dy] = [Math.cos(a) * size * 0.4, Math.sin(a) * size * 0.4];
    return line(color, [x - dx, y - dy], [x + dx, y + dy], size * 0.05, {
      z: z + 0.16,
      deep: 0.05,
    });
  }),
  ball(color, x, y, size * 0.2, size * 0.2, { z: z + 0.16, deep: 0.1 }),
];
const wheel = (x: number, size: number, color = RED, z = 0.75) => [
  ball(INK, x, -size / 2, size, size, { z, deep: 0.16 }),
  ball(color, x, -size / 2, size * 0.66, size * 0.66, { z: z + 0.1, deep: 0.12 }),
  ball(WHITE, x, -size / 2, size * 0.22, size * 0.22, { z: z + 0.18, deep: 0.08 }),
];
const train: readonly Bit[] = [
  // Boiler, chimney, driver's place
  box(GREEN, 0.3, -1.6, 2.4, 1.05, { r: 0.4, z: 0.05, deep: 0.8 }),
  ...[-0.4, 0.4, 1.1].map((x) => box(GOLD, x, -1.6, 0.13, 1.08, { r: 0.03, z: 0.05, deep: 0.84 })),
  box(INK, 1.05, -2.6, 0.4, 1.15, { r: 0.05, z: 0.25, deep: 0.45 }),
  box(INK, 1.05, -3.2, 0.66, 0.28, { r: 0.06, z: 0.15, deep: 0.65 }),
  ball('#eef0f6', 0.55, -3.6, 0.7, 0.55, { z: 0.3, deep: 0.25 }),
  ball('#eef0f6', -0.05, -3.75, 0.5, 0.42, { z: 0.3, deep: 0.2 }),
  box('#3b7f53', -1.35, -1.75, 1.05, 1.7, { r: 0.08, deep: 0.85 }),
  box('#bfe4f5', -1.35, -2.15, 0.62, 0.62, { r: 0.06, z: 0.85, deep: 0.04 }),
  box(RED, -1.35, -2.75, 1.4, 0.24, { r: 0.1, deep: 1 }),
  ball(GOLD, 0.1, -2.2, 0.5, 0.45, { z: 0.25, deep: 0.3 }),
  box(RED, 0, -0.95, 3.8, 0.24, { r: 0.08, z: 0.05, deep: 0.85 }),
  ...wheel(-1.25, 1.2),
  ...wheel(0.2, 1),
  ...wheel(1.3, 1),
  line(STEEL, [-1.25, -0.42], [1.3, -0.42], 0.12, { z: 1, deep: 0.1 }),
];

const camera: readonly Bit[] = [
  ...[-0.9, 0, 0.9].map((x) => line(DARK_WOOD, [0, -1.7], [x, -0.1], 0.16, { z: x ? 0.35 : 0.05, deep: 0.2 })), // prettier-ignore
  box(WOOD, -0.35, -2.6, 1.5, 1.75, { r: 0.08, z: 0.1, deep: 0.9 }),
  box(DARK_WOOD, -0.35, -1.75, 2.5, 0.2, { r: 0.05, deep: 1.05 }),
  ...[0.5, 0.72, 0.94].map((x, n) => box(n % 2 ? '#5a3230' : '#7a4643', x, -2.6, 0.24, 1.4 - n * 0.14, { r: 0.04, z: 0.2, deep: 0.75 })), // prettier-ignore
  box(GOLD, 1.3, -2.6, 0.55, 0.85, { r: 0.1, z: 0.25, deep: 0.65 }),
  box('#a8dcf5', 1.62, -2.6, 0.14, 0.65, { r: 0.05, z: 0.3, deep: 0.55 }),
  ball(GOLD, -0.35, -2.6, 0.4, 0.4, { z: 1, deep: 0.1 }),
  box(DARK_WOOD, -0.35, -3.55, 0.7, 0.18, { r: 0.08, z: 0.4, deep: 0.3 }),
];

const bigwheel: readonly Bit[] = [
  ...spokes(0.35, -1.45, 2.9, 0.2, DARK_STEEL, 6),
  ...spokes(-1.6, -0.4, 0.8, 0.2, DARK_STEEL, 3),
  line(RED, [0.35, -1.45], [0.25, -3.2], 0.16, { z: 0.5, deep: 0.16 }),
  line(RED, [0.25, -3.15], [-0.9, -2.5], 0.16, { z: 0.5, deep: 0.16 }),
  line(RED, [-0.9, -2.5], [-1.6, -0.45], 0.16, { z: 0.5, deep: 0.16 }),
  line(INK, [0.25, -3.35], [0.7, -3.6], 0.13, { z: 0.55, deep: 0.16 }),
  line(INK, [0.25, -3.35], [-0.05, -3.65], 0.13, { z: 0.55, deep: 0.16 }),
  box(DARK_WOOD, -0.35, -3.1, 0.75, 0.22, { r: 0.1, z: 0.4, deep: 0.36 }),
  line(INK, [0.35, -1.45], [0.65, -1.15], 0.12, { z: 0.55, deep: 0.12 }),
];

const phone: readonly Bit[] = [
  box(WOOD, 0, -2, 1.7, 3.6, { r: 0.12, z: 0.05, deep: 0.55 }),
  box(DARK_WOOD, 0, -0.55, 2, 0.24, { r: 0.08, z: 0.05, deep: 0.85 }),
  ...both((side) => [ball(GOLD, side * 0.42, -3.35, 0.62, 0.62, { z: 0.55, deep: 0.25 })]),
  ball(INK, 0, -2.95, 0.16, 0.3, { z: 0.6, deep: 0.1 }),
  // The part to talk into, the one for the ear, the crank
  line(INK, [0, -1.95], [0, -1.85], 0.3, { z: 0.6, deep: 0.5 }),
  ball(INK, 0, -1.9, 0.72, 0.72, { z: 0.95, deep: 0.16 }),
  ball(STEEL, 0, -1.9, 0.4, 0.4, { z: 1.05, deep: 0.1 }),
  line(INK, [-1.25, -2.75], [-1.25, -1.8], 0.34, { z: 0.45, deep: 0.4 }),
  line(INK, [-1.25, -1.75], [-1.25, -1.6], 0.55, { z: 0.35, deep: 0.55 }),
  line(DARK_STEEL, [-0.85, -2.4], [-1.25, -2.4], 0.12, { z: 0.4, deep: 0.2 }),
  line(INK, [-1.25, -1.5], [-0.8, -0.95], 0.08, { z: 0.5, deep: 0.1 }),
  line(DARK_STEEL, [0.85, -2.2], [1.4, -2.2], 0.14, { z: 0.35, deep: 0.2 }),
  line(DARK_STEEL, [1.4, -2.2], [1.4, -1.6], 0.14, { z: 0.35, deep: 0.2 }),
  ball(DARK_WOOD, 1.4, -1.5, 0.34, 0.34, { z: 0.35, deep: 0.2 }),
];

const bulb: readonly Bit[] = [
  box(DARK_WOOD, 0, -0.25, 1.9, 0.5, { r: 0.14, deep: 1 }),
  ball('#ffe27a', 0, -2.6, 2.5, 2.6, { z: 0.05, deep: 0.65 }),
  shape('#ffe27a', [[-0.8, -1.9], [0.8, -1.9], [0.45, -1.05], [-0.45, -1.05]], { z: 0.1, deep: 0.6 }), // prettier-ignore
  ...both((side) => [line(DARK_GOLD, [side * 0.18, -1.2], [side * 0.36, -2.4], 0.08, { z: 0.72, deep: 0.05 })]), // prettier-ignore
  ...[[-0.36, -2.4, -0.18, -3], [-0.18, -3, 0, -2.45], [0, -2.45, 0.18, -3], [0.18, -3, 0.36, -2.4]].map(([a, b, c, d]) => line('#d9641c', [a!, b!], [c!, d!], 0.1, { z: 0.74, deep: 0.05 })), // prettier-ignore
  ball(WHITE, -0.7, -3.15, 0.45, 0.62, { z: 0.6, deep: 0.1, turn: 30 }),
  ...[-0.95, -0.7].map((y) => box(STEEL, 0, y, 1, 0.24, { r: 0.1, z: 0.1, deep: 0.7 })),
];

const car: readonly Bit[] = [
  // Three wheels, a bench and no roof: a coach without horses
  ...spokes(-0.75, -1.05, 2.1, 0.75, DARK_WOOD, 6),
  ...spokes(1.35, -0.7, 1.4, 0.75, DARK_WOOD, 5),
  line(INK, [-0.9, -1.3], [1.35, -1.15], 0.2, { z: 0.45, deep: 0.3 }),
  box('#9c2f35', -0.5, -2.35, 1.6, 0.4, { r: 0.16, z: 0.1, deep: 0.95 }),
  box('#9c2f35', -1.2, -2.85, 0.36, 1.1, { r: 0.16, z: 0.1, deep: 0.95 }),
  box(DARK_WOOD, -0.5, -2.05, 1.6, 0.24, { r: 0.05, z: 0.1, deep: 0.9 }),
  box(GOLD, -1.55, -1.75, 0.7, 0.62, { r: 0.1, z: 0.15, deep: 0.55 }),
  line(INK, [0.95, -1.3], [0.8, -2.85], 0.12, { z: 0.5, deep: 0.15 }),
  line(DARK_WOOD, [0.45, -2.95], [0.95, -2.85], 0.16, { z: 0.5, deep: 0.2 }),
  line(INK, [0.95, -1.3], [1.35, -0.75], 0.12, { z: 0.6, deep: 0.15 }),
];

const gramophone: readonly Bit[] = [
  box(WOOD, -0.1, -0.5, 2.6, 1, { r: 0.1, deep: 1 }),
  box(DARK_WOOD, -0.1, -0.95, 2.9, 0.18, { r: 0.05, deep: 1.1 }),
  ball(INK, -0.1, -1.15, 2.2, 0.3, { z: 0.2, deep: 0.8 }),
  ball(RED, -0.1, -1.18, 0.7, 0.14, { z: 0.95, deep: 0.1 }),
  // The horn like a big flower
  line(DARK_GOLD, [0.95, -1.2], [1.15, -2.1], 0.2, { z: 0.45, deep: 0.2 }),
  shape(GOLD, curve([[1.3, -2.05], [0.3, -2.4], [-1.3, -3.95], [-1.85, -2.7], [-1.5, -1.7], [0.2, -1.85], [1.1, -1.8]], 4), { z: 0.3, deep: 0.45 }), // prettier-ignore
  ball(DARK_GOLD, -1.5, -2.8, 0.75, 2.3, { z: 0.55, deep: 0.25, turn: 14 }),
  ball('#8a5a12', -1.45, -2.75, 0.42, 1.6, { z: 0.72, deep: 0.12, turn: 14 }),
  line(DARK_STEEL, [1.2, -0.5], [1.75, -0.5], 0.13, { z: 0.5, deep: 0.15 }),
  line(DARK_STEEL, [1.75, -0.5], [1.75, -0.95], 0.13, { z: 0.5, deep: 0.15 }),
];

const teddy: readonly Bit[] = [
  ball('#b9783f', 0, -1.4, 2, 2.1, { z: 0.05, deep: 0.6 }),
  ball('#e0ac70', 0, -1.35, 1.2, 1.35, { z: 0.5, deep: 0.2 }),
  ...both((side) => [
    ball('#b9783f', side * 0.72, -3.6, 0.72, 0.7, { z: 0.15, deep: 0.25 }),
    ball('#e0ac70', side * 0.72, -3.6, 0.38, 0.38, { z: 0.32, deep: 0.12 }),
    ball('#a5682f', side * 1.15, -1.75, 0.62, 1.2, { z: 0.35, deep: 0.35, turn: side * -28 }),
    ball('#b9783f', side * 0.85, -0.42, 0.95, 0.85, { z: 0.6, deep: 0.45 }),
    ball('#e0ac70', side * 0.85, -0.42, 0.52, 0.48, { z: 0.98, deep: 0.12 }),
    ball(INK, side * 0.36, -3.05, 0.2, 0.22, { z: 0.78, deep: 0.08 }),
  ]),
  ball('#b9783f', 0, -2.9, 1.85, 1.6, { z: 0.15, deep: 0.65 }),
  ball('#e0ac70', 0, -2.62, 0.85, 0.65, { z: 0.65, deep: 0.25 }),
  ball(INK, 0, -2.78, 0.3, 0.22, { z: 0.86, deep: 0.08 }),
  line(INK, [0, -2.65], [0, -2.48], 0.06, { z: 0.9, deep: 0.04 }),
  ...both((side) => [shape(RED, [[0, -2.1], [side * 0.55, -2.32], [side * 0.55, -1.86]], { z: 0.72, deep: 0.12 })]), // prettier-ignore
];

const plane: readonly Bit[] = [
  // Two wings one over the other, and a propeller
  box('#efe0ba', 0, -3.3, 4, 0.28, { r: 0.1, deep: 1 }),
  box('#efe0ba', 0, -1.35, 4, 0.28, { r: 0.1, deep: 1 }),
  ...[-1.7, -0.75, 0.75, 1.7].map((x) => line(WOOD, [x, -3.2], [x, -1.4], 0.1, { z: 0.8, deep: 0.1 })), // prettier-ignore
  ...both((side) => [
    line(DARK_STEEL, [side * 1.65, -3.15], [side * 0.8, -1.5], 0.04, { z: 0.8, deep: 0.05 }),
    line(DARK_STEEL, [side * 0.8, -3.15], [side * 1.65, -1.5], 0.04, { z: 0.8, deep: 0.05 }),
    box(WOOD, side * 1.05, -2.35, 0.16, 1.35, { r: 0.08, z: 1, deep: 0.08, turn: side * 24 }),
    ball(DARK_STEEL, side * 1.05, -2.35, 0.22, 0.22, { z: 1.06, deep: 0.08 }),
    line(DARK_WOOD, [side * 0.5, -1.25], [side * 0.62, -0.25], 0.12, { z: 0.4, deep: 0.12 }),
  ]),
  line(DARK_WOOD, [-1.1, -0.15], [1.1, -0.15], 0.2, { z: 0.4, deep: 0.25 }),
  box(DARK_STEEL, 0.28, -1.75, 0.5, 0.5, { r: 0.08, z: 0.5, deep: 0.35 }),
  // The pilot with a cap
  ball('#f3c69a', -0.28, -1.95, 0.42, 0.42, { z: 0.7, deep: 0.2 }),
  ball(INK, -0.28, -2.14, 0.5, 0.2, { z: 0.72, deep: 0.22 }),
];

const slate: readonly Bit[] = [
  box(DARK_WOOD, 0, -0.18, 2.6, 0.36, { r: 0.12, deep: 1 }),
  box('#d9a05f', 0, -2, 3.3, 3.2, { r: 0.12, z: 0.2, deep: 0.3 }),
  box('#3c4a55', 0, -2, 2.75, 2.65, { r: 0.05, z: 0.5, deep: 0.04 }),
  // "a b" in chalk
  ball(WHITE, -0.72, -2.25, 0.6, 0.62, { z: 0.54, deep: 0.03 }),
  ball('#3c4a55', -0.72, -2.25, 0.36, 0.38, { z: 0.56, deep: 0.03 }),
  line(WHITE, [-0.42, -2.58], [-0.42, -1.95], 0.11, { z: 0.56, deep: 0.03 }),
  ball(WHITE, 0.62, -2.25, 0.6, 0.62, { z: 0.54, deep: 0.03 }),
  ball('#3c4a55', 0.62, -2.25, 0.36, 0.38, { z: 0.56, deep: 0.03 }),
  line(WHITE, [0.33, -3], [0.33, -1.95], 0.11, { z: 0.56, deep: 0.03 }),
  line('#aeb9c2', [-1.15, -1.75], [1.15, -1.75], 0.05, { z: 0.54, deep: 0.03 }),
  line('#aeb9c2', [-1.15, -1.15], [1.15, -1.15], 0.05, { z: 0.54, deep: 0.03 }),
  line('#e8d3a2', [1.4, -0.55], [1.65, -1.2], 0.06, { z: 0.6, deep: 0.05 }),
  ball('#f0cf6a', 1.35, -0.42, 0.62, 0.48, { z: 0.5, deep: 0.3 }),
];

const radio: readonly Bit[] = [
  box(WOOD, 0, -1.65, 3.2, 3.2, { r: 1, z: 0.05, deep: 0.8 }),
  box(WOOD, 0, -0.8, 3.2, 1.5, { r: 0.1, z: 0.05, deep: 0.8 }),
  box(DARK_WOOD, 0, -0.1, 3.5, 0.2, { r: 0.06, deep: 0.95 }),
  ball('#ecd9ae', 0, -2.15, 1.9, 1.7, { z: 0.8, deep: 0.05 }),
  ...[-0.5, 0, 0.5].map((x) => box(DARK_WOOD, x, -2.15, 0.17, 1.72 - Math.abs(x) * 0.5, { r: 0.06, z: 0.84, deep: 0.06 })), // prettier-ignore
  box('#ffe9a8', 0, -0.95, 1.3, 0.5, { r: 0.12, z: 0.85, deep: 0.05 }),
  line(RED, [0.15, -1.12], [0.15, -0.8], 0.06, { z: 0.9, deep: 0.03 }),
  ...both((side) => [ball(INK, side * 1.1, -0.85, 0.5, 0.5, { z: 0.85, deep: 0.16 })]),
];

const tv: readonly Bit[] = [
  ...both((side) => [
    line(DARK_WOOD, [side * 1.1, -0.9], [side * 1.4, -0.1], 0.2, { z: 0.4, deep: 0.25 }),
    line(DARK_STEEL, [0, -3.2], [side * 0.8, -3.95], 0.08, { z: 0.4, deep: 0.1 }),
    ball(DARK_STEEL, side * 0.8, -3.95, 0.16, 0.16, { z: 0.4, deep: 0.1 }),
  ]),
  box(WOOD, 0, -1.95, 3.7, 2.5, { r: 0.22, deep: 0.95 }),
  box('#5e6770', -0.42, -1.95, 2.4, 1.95, { r: 0.5, z: 0.95, deep: 0.06 }),
  box('#aebbc4', -0.42, -1.95, 2.1, 1.65, { r: 0.42, z: 1, deep: 0.05 }),
  // A grey picture: a house under the moon
  ball('#e8eef2', 0.15, -2.4, 0.32, 0.32, { z: 1.04, deep: 0.03 }),
  box('#6d7881', -0.7, -1.6, 0.7, 0.55, { r: 0.02, z: 1.04, deep: 0.03 }),
  shape(
    '#4a535b',
    [
      [-1.15, -1.87],
      [-0.7, -2.25],
      [-0.25, -1.87],
    ],
    { z: 1.05, deep: 0.03 },
  ),
  ...[-2.6, -2.05].map((y) => ball(GOLD, 1.35, y, 0.38, 0.38, { z: 0.95, deep: 0.14 })),
  ...[-1.55, -1.35, -1.15].map((y) => line(DARK_WOOD, [1.15, y], [1.55, y], 0.07, { z: 0.95, deep: 0.04 })), // prettier-ignore
];

const rocket: readonly Bit[] = [
  ...both((side) => [shape(RED, [[side * 0.55, -1.3], [side * 1.3, -0.2], [side * 0.55, -0.35]], { z: 0.3, deep: 0.2 })]), // prettier-ignore
  box(WHITE, 0, -1.65, 1.25, 2.5, { r: 0.1, z: 0.05, deep: 0.75 }),
  shape(WHITE, curve([[-0.62, -2.8], [-0.4, -3.45], [0, -3.95], [0.4, -3.45], [0.62, -2.8]], 4), { z: 0.05, deep: 0.7 }), // prettier-ignore
  shape(
    RED,
    curve(
      [
        [-0.38, -3.45],
        [0, -3.98],
        [0.38, -3.45],
      ],
      4,
    ),
    { z: 0.1, deep: 0.72 },
  ),
  ...[-0.85, -1.35].map((y) => box(INK, 0, y, 1.27, 0.2, { r: 0.03, z: 0.06, deep: 0.78 })),
  ball(DARK_STEEL, 0, -2.5, 0.66, 0.66, { z: 0.78, deep: 0.08 }),
  ball('#8fd6f5', 0, -2.5, 0.44, 0.44, { z: 0.84, deep: 0.06 }),
  shape(DARK_STEEL, [[-0.35, -0.42], [0.35, -0.42], [0.5, -0.12], [-0.5, -0.12]], { z: 0.2, deep: 0.5 }), // prettier-ignore
  ball('#cfd3dd', 0, 0, 3.4, 0.34, { deep: 0.6 }),
  box(RED, 0, -1.85, 0.16, 0.7, { r: 0.03, z: 0.82, deep: 0.04 }),
];

const cassette: readonly Bit[] = [
  // Headphones over the player
  ...both((side) => [
    line(INK, [side * 1.55, -2.6], [side * 1.1, -3.6], 0.14, { z: 0.3, deep: 0.16 }),
    ball('#f58c3a', side * 1.55, -2.35, 0.62, 0.8, { z: 0.25, deep: 0.35 }),
  ]),
  line(INK, [-1.1, -3.6], [0, -3.9], 0.14, { z: 0.3, deep: 0.16 }),
  line(INK, [0, -3.9], [1.1, -3.6], 0.14, { z: 0.3, deep: 0.16 }),
  line(INK, [1.55, -2], [1.15, -0.5], 0.07, { z: 0.4, deep: 0.1 }),
  box('#3f73c4', 0, -1.55, 2.1, 2.9, { r: 0.16, z: 0.1, deep: 0.65 }),
  box(STEEL, 0, -2.75, 2.1, 0.5, { r: 0.12, z: 0.1, deep: 0.7 }),
  box('#e8edf4', 0, -1.4, 1.6, 1.15, { r: 0.08, z: 0.75, deep: 0.05 }),
  box('#f3bd3c', 0, -1.7, 1.3, 0.24, { r: 0.04, z: 0.8, deep: 0.03 }),
  ...both((side) => [
    ball(INK, side * 0.36, -1.2, 0.42, 0.42, { z: 0.79, deep: 0.05 }),
    ball(WHITE, side * 0.36, -1.2, 0.18, 0.18, { z: 0.84, deep: 0.03 }),
  ]),
  ...[-0.6, -0.2, 0.2, 0.6].map((x, n) => box(n === 1 ? RED : INK, x, -2.75, 0.26, 0.2, { r: 0.05, z: 0.8, deep: 0.06 })), // prettier-ignore
];

const computer: readonly Bit[] = [
  box('#e6dcc3', 0.15, -2.55, 2.9, 2.5, { r: 0.18, z: 0, deep: 0.8 }),
  box('#4a4f55', 0.15, -2.6, 2.3, 1.85, { r: 0.2, z: 0.8, deep: 0.05 }),
  box('#17382a', 0.15, -2.6, 2.05, 1.6, { r: 0.16, z: 0.84, deep: 0.04 }),
  ...[-3.1, -2.8, -2.5].map((y, n) => line('#6fe08a', [-0.65, y], [0.5 - n * 0.35, y], 0.1, { z: 0.88, deep: 0.03 })), // prettier-ignore
  box('#6fe08a', -0.55, -2.15, 0.2, 0.2, { r: 0.02, z: 0.88, deep: 0.03 }),
  shape(
    '#d8ccaf',
    [
      [-1.85, 0],
      [-1.6, -1],
      [1.7, -1],
      [1.95, 0],
    ],
    { z: 0.3, deep: 0.85 },
  ),
  ...[-0.72, -0.46, -0.2].flatMap(
    (y, row) =>
    Array.from({ length: 7 }, (_, n) => box(row === 1 && n === 6 ? RED : '#6a5f4c', -1.2 + n * 0.42, y, 0.3, 0.18, { r: 0.04, z: 1.15, deep: 0.08 })), // prettier-ignore
  ),
];

const mobile: readonly Bit[] = [
  line(INK, [0.55, -3], [0.55, -3.95], 0.2, { z: 0.3, deep: 0.3 }),
  box('#d9d2c3', 0, -1.55, 1.7, 3.1, { r: 0.22, z: 0.05, deep: 0.95 }),
  ...[-2.85, -2.72, -2.59].map((y) => line('#8b8475', [-0.4, y], [0.4, y], 0.06, { z: 1, deep: 0.03 })), // prettier-ignore
  box('#8fbf6a', 0, -2.2, 1.2, 0.42, { r: 0.05, z: 1, deep: 0.04 }),
  ...[-1.7, -1.35, -1, -0.65].flatMap((y) =>
    [-0.42, 0, 0.42].map((x) => box(INK, x, y, 0.3, 0.22, { r: 0.06, z: 1, deep: 0.08 })),
  ),
  line('#8b8475', [-0.3, -0.28], [0.3, -0.28], 0.07, { z: 1, deep: 0.03 }),
];

const handheld: readonly Bit[] = [
  box('#4fae9f', 0, -1.95, 2.5, 3.8, { r: 0.4, z: 0.1, deep: 0.55 }),
  box('#2f6f72', 0, -2.8, 2.1, 1.55, { r: 0.2, z: 0.65, deep: 0.05 }),
  box('#cfd9a8', 0, -2.8, 1.6, 1.15, { r: 0.04, z: 0.7, deep: 0.04 }),
  // A little frog hops over a stone
  box('#4b5a35', 0, -2.36, 1.5, 0.14, { r: 0.02, z: 0.74, deep: 0.03 }),
  box('#4b5a35', 0.4, -2.52, 0.3, 0.26, { r: 0.04, z: 0.74, deep: 0.03 }),
  ball('#4b5a35', -0.25, -2.9, 0.5, 0.34, { z: 0.74, deep: 0.03 }),
  ...[-0.4, -0.12].map((x) => ball('#4b5a35', x, -3.08, 0.16, 0.18, { z: 0.74, deep: 0.03 })),
  line('#4b5a35', [-0.45, -2.8], [-0.6, -2.66], 0.09, { z: 0.74, deep: 0.03 }),
  box(INK, -0.6, -1.3, 0.72, 0.24, { r: 0.05, z: 0.65, deep: 0.1 }),
  box(INK, -0.6, -1.3, 0.24, 0.72, { r: 0.05, z: 0.65, deep: 0.1 }),
  ball('#ffd23e', 0.82, -1.5, 0.42, 0.42, { z: 0.65, deep: 0.12 }),
  ball('#ff8f4a', 0.35, -1.2, 0.42, 0.42, { z: 0.65, deep: 0.12 }),
  ...[-0.25, 0.2].map((x) => line('#2f6f72', [x, -0.65], [x + 0.25, -0.65], 0.12, { z: 0.65, deep: 0.06 })), // prettier-ignore
];

const robot: readonly Bit[] = [
  // A round vacuum cleaner that finds its way by itself
  ball('#4a5168', 0, -0.75, 3.7, 1.35, { deep: 1.1 }),
  ball('#2f3548', 0, -1.05, 3.3, 0.95, { z: 0.3, deep: 0.9 }),
  ball('#6b748f', 0, -1.15, 1.1, 0.36, { z: 0.9, deep: 0.35 }),
  ball('#6fe08a', 0, -1.18, 0.44, 0.17, { z: 1.15, deep: 0.12 }),
  line(STEEL, [-1.3, -0.42], [1.3, -0.42], 0.2, { z: 1, deep: 0.14 }),
  ...[-1.75, -1.5, -1.25].map((x) => line('#f58c3a', [-1.35, -0.18], [x - 0.12, 0], 0.07, { z: 1, deep: 0.08 })), // prettier-ignore
  // Radio waves, and the dust it is after
  ...[0.55, 0.95, 1.35].map((w, n) => line('#8fd6f5', [-w / 2, -2.1 - n * 0.42], [0, -2.3 - n * 0.46], 0.13, { z: 0.5, deep: 0.1 })), // prettier-ignore
  ...[0.55, 0.95, 1.35].map((w, n) => line('#8fd6f5', [0, -2.3 - n * 0.46], [w / 2, -2.1 - n * 0.42], 0.13, { z: 0.5, deep: 0.1 })), // prettier-ignore
  ball('#cbb9a0', 1.75, -0.12, 0.36, 0.24, { z: 1, deep: 0.15 }),
];

const smartphone: readonly Bit[] = [
  box(INK, 0, -2, 2, 3.9, { r: 0.32, z: 0.2, deep: 0.32 }),
  box('#5fb7ea', 0, -2, 1.75, 3.5, { r: 0.2, z: 0.52, deep: 0.04 }),
  ...[-3.2, -2.6, -2].flatMap(
    (y, row) =>
    [-0.5, 0, 0.5].map((x, n) => box(['#ffc93d', RED, '#5fd17a', WHITE, '#c98bff', '#ff9d4d', '#3f73c4', '#ff8fc4', '#ffc93d'][row * 3 + n]!, x, y, 0.38, 0.38, { r: 0.1, z: 0.56, deep: 0.05 })), // prettier-ignore
  ),
  shape(GREEN, curve([[-0.87, -0.3], [-0.87, -0.95], [-0.2, -1.35], [0.5, -0.95], [0.87, -1.1], [0.87, -0.3]], 4), { z: 0.55, deep: 0.03 }), // prettier-ignore
  line(WHITE, [-0.3, -0.42], [0.3, -0.42], 0.08, { z: 0.58, deep: 0.03 }),
  ball(DARK_STEEL, 0, -3.66, 0.13, 0.13, { z: 0.56, deep: 0.03 }),
];

const scooter: readonly Bit[] = [
  ...[-1.45, 1.35].flatMap((x) => [
    ball(INK, x, -0.42, 0.84, 0.84, { z: 0.25, deep: 0.2 }),
    ball(STEEL, x, -0.42, 0.42, 0.42, { z: 0.4, deep: 0.12 }),
  ]),
  line('#2f3548', [-1.35, -0.55], [0.95, -0.55], 0.3, { z: 0.35, deep: 0.5 }),
  line('#5fd17a', [-0.9, -0.6], [0.6, -0.6], 0.1, { z: 0.7, deep: 0.2 }),
  line('#2f3548', [1.35, -0.45], [0.85, -3.5], 0.2, { z: 0.35, deep: 0.25 }),
  line('#2f3548', [0.95, -0.55], [1.18, -0.95], 0.2, { z: 0.35, deep: 0.3 }),
  line(INK, [0.45, -3.55], [1.25, -3.45], 0.17, { z: 0.55, deep: 0.2 }),
  ball('#5fd17a', 0.45, -3.56, 0.28, 0.24, { z: 0.6, deep: 0.14 }),
  box('#ffe27a', 1.05, -3.1, 0.34, 0.3, { r: 0.1, z: 0.45, deep: 0.2 }),
  // A flash: it runs on electricity
  shape('#ffc93d', [[-0.65, -2.6], [0, -2.6], [-0.3, -2.05], [0.1, -2.05], [-0.7, -1.1], [-0.45, -1.8], [-0.85, -1.8]], { z: 0.3, deep: 0.15 }), // prettier-ignore
];

const heli: readonly Bit[] = [
  // A small helicopter on red ground
  shape('#c96a3f', curve([[-2, 0], [-1.6, -0.4], [-0.4, -0.55], [0.9, -0.38], [2, 0]], 4), { deep: 0.9 }), // prettier-ignore
  ...both((side) => [
    line(INK, [side * 0.35, -1.5], [side * 1.35, -0.4], 0.1, { z: 0.5, deep: 0.12 }),
    line(INK, [side * 0.2, -1.4], [side * 0.55, -0.4], 0.1, { z: 0.8, deep: 0.12 }),
    box('#dfe5ee', side * 1.05, -2.85, 1.85, 0.17, { r: 0.07, z: 0.4, deep: 0.36 }),
    box('#c3ccd9', side * 1, -2.35, 1.75, 0.17, { r: 0.07, z: 0.4, deep: 0.36 }),
  ]),
  box('#d9b56a', 0, -1.55, 0.95, 0.85, { r: 0.12, z: 0.25, deep: 0.7 }),
  ball(INK, 0.15, -1.5, 0.28, 0.28, { z: 0.95, deep: 0.06 }),
  line(DARK_STEEL, [0, -1.95], [0, -3.4], 0.14, { z: 0.5, deep: 0.16 }),
  box('#2f4f9a', 0, -3.5, 1.15, 0.16, { r: 0.04, z: 0.25, deep: 0.65 }),
  line(DARK_STEEL, [0.3, -3.55], [0.3, -3.95], 0.05, { z: 0.5, deep: 0.06 }),
];

export const NEW_ART = {
  caravel,
  potato,
  telescope,
  balloon,
  train,
  camera,
  bigwheel,
  phone,
  bulb,
  car,
  gramophone,
  teddy,
  plane,
  slate,
  radio,
  tv,
  rocket,
  cassette,
  computer,
  mobile,
  handheld,
  robot,
  smartphone,
  scooter,
  heli,
} as const;
