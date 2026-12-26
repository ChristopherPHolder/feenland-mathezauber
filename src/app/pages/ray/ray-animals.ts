import { ball, type Bit, box, type Corner, curve, line, shape } from '../../shared/bits/bits';

/*
 * The stone animals of the palace, one for every level: four units high, standing on y = 0 and
 * looking at the child. Asleep they are grey stone with closed eyes; in the light they get their
 * colours and open them.
 */

const [INK, WHITE] = ['#231f33', '#ffffff'];
/** Two eyes: closed while it sleeps. */
function eyes(apart: number, y: number, size: number, awake: boolean, z = 1): readonly Bit[] {
  return [-1, 1].flatMap((side) => {
    const x = side * apart;
    if (!awake)
      return [
        line(INK!, [x - size * 0.5, y], [x, y + size * 0.28], size * 0.22, { z, deep: 0.1 }),
        line(INK!, [x, y + size * 0.28], [x + size * 0.5, y], size * 0.22, { z, deep: 0.1 }),
      ];
    return [
      ball(WHITE!, x, y, size * 1.25, size * 1.35, { z, deep: 0.12 }),
      ball(INK!, x + side * -0.03, y + size * 0.06, size * 0.8, size * 0.92, { z: z + 0.08, deep: 0.1 }), // prettier-ignore
      ball(WHITE!, x + size * 0.14, y - size * 0.16, size * 0.3, size * 0.3, { z: z + 0.16, deep: 0.05 }), // prettier-ignore
    ];
  });
}
const pair = (one: (side: 1 | -1) => readonly Bit[]): readonly Bit[] => [...one(-1), ...one(1)];
/** A round smile: the corners of the mouth go up. */
const smile = (wide: number, y: number, z: number): readonly Bit[] => {
  const at = (t: number): Corner => [wide * t, y - wide * 0.55 * t * t];
  return [-1, -0.5, 0, 0.5].map((t) => line(INK!, at(t), at(t + 0.5), 0.1, { z, deep: 0.08 }));
};
const feet = (color: string, apart: number, w = 0.85, z = 0.5) =>
  pair((side) => [ball(color, side * apart, -0.22, w, 0.5, { z, deep: 0.45 })]);

type Build = (awake: boolean) => readonly Bit[];
const frog: Build = (awake) => [
  ...pair((side) => [
    ball('#3f9a3a', side * 1.25, -0.75, 1.1, 1.4, { z: -0.1, deep: 0.5, turn: side * -18 }),
  ]),
  ball('#5cc44a', 0, -1.15, 2.4, 2.1, { deep: 0.85 }),
  ball('#dff3a8', 0, -0.95, 1.6, 1.5, { z: 0.3, deep: 0.68 }),
  ...feet('#3f9a3a', 0.75, 0.95),
  ball('#5cc44a', 0, -2.35, 2.8, 1.7, { z: 0.15, deep: 0.95 }),
  ...pair((side) => [ball('#5cc44a', side * 0.8, -3.15, 1.05, 1.05, { z: 0.35, deep: 0.5 })]),
  ...eyes(0.8, -3.15, 0.62, awake, 0.82),
  ...pair((side) => [ball('#ff9c7a', side * 1.05, -2.2, 0.4, 0.26, { z: 0.82, deep: 0.08 })]),
  ...smile(0.6, -1.95, 1.08),
];
const macaw: Build = (awake) => [
  shape('#2f7fe0', [[-0.45, -0.7], [0.45, -0.7], [0.25, 0], [-0.25, 0]], { z: -0.5, deep: 0.3 }), // prettier-ignore
  ...pair((side) => [
    ball('#f9b233', side * 1.1, -1.75, 0.75, 1.9, { z: -0.05, deep: 0.4, turn: side * 14 }),
    ball('#2f7fe0', side * 1.2, -1.35, 0.6, 1.6, { z: 0.02, deep: 0.38, turn: side * 14 }),
  ]),
  ball('#e23b3b', 0, -1.6, 2.1, 2.5, { deep: 0.8 }),
  ...feet('#5b5470', 0.45, 0.55),
  ball('#e23b3b', 0, -2.95, 2, 1.9, { z: 0.12, deep: 0.85 }),
  ...pair((side) => [ball('#fff4e6', side * 0.52, -2.95, 0.95, 1.1, { z: 0.6, deep: 0.3 })]),
  ...eyes(0.52, -3.05, 0.42, awake, 0.92),
  shape('#3a3450', curve([[-0.36, -2.95], [0, -3.12], [0.36, -2.95], [0.24, -2.4], [0, -2.1], [-0.24, -2.4]]), { z: 0.75, deep: 0.5 }), // prettier-ignore
  ball('#e23b3b', 0, -3.85, 0.35, 0.6, { deep: 0.25 }),
];
const tortoise: Build = (awake) => [
  ball('#7a5a34', 0, -1.55, 3.5, 2.7, { z: -0.35, deep: 0.8 }),
  ...([[0, -2.35, 0.95], [-1, -2, 0.75], [1, -2, 0.75], [-1.2, -1.2, 0.6], [1.2, -1.2, 0.6]] as const).map(([x, y, size]) => ball('#c79a4e', x, y, size, size * 0.85, { z: 0.08, deep: 0.35 })), // prettier-ignore
  ...feet('#8fb75a', 1.1, 0.95, 0.35),
  ball('#a9cc6e', 0, -0.75, 1.3, 1.1, { z: 0.35, deep: 0.5 }),
  ball('#a9cc6e', 0, -1.55, 1.75, 1.6, { z: 0.65, deep: 0.65 }),
  ...eyes(0.4, -1.72, 0.42, awake, 1.2),
  ...smile(0.35, -1.18, 1.26),
];
/** A bent line, thick all along. */
const curl = (points: readonly Corner[], color: string, width: number) =>
  points.slice(1).map((to, n) => line(color, points[n]!, to, width, { z: -0.4, deep: 0.2 }));

const monkey: Build = (awake) => [
  // A tail like a question mark
  ...curl([[0.8, -0.35], [1.3, -0.45], [1.62, -0.85], [1.62, -1.35], [1.3, -1.7], [0.95, -1.62], [0.88, -1.3]], '#7a4a2a', 0.26), // prettier-ignore
  ball('#8a5530', 0, -1.1, 1.9, 1.9, { deep: 0.7 }),
  ball('#f0c79a', 0, -1, 1.2, 1.35, { z: 0.25, deep: 0.55 }),
  ...pair((side) => [line('#8a5530', [side * 0.85, -1.55], [side * 1.05, -0.6], 0.42, { z: 0.1, deep: 0.3 })]), // prettier-ignore
  ...feet('#f0c79a', 0.6, 0.75),
  ...pair((side) => [
    ball('#8a5530', side * 1.25, -2.75, 0.95, 0.95, { z: -0.05, deep: 0.25 }),
    ball('#f0c79a', side * 1.25, -2.75, 0.55, 0.55, { z: 0.1, deep: 0.2 }),
  ]),
  ball('#8a5530', 0, -2.75, 2.3, 2.1, { z: 0.1, deep: 0.85 }),
  ...pair((side) => [ball('#f0c79a', side * 0.42, -2.9, 0.95, 1.05, { z: 0.5, deep: 0.42 })]),
  ball('#f0c79a', 0, -2.3, 1.5, 0.95, { z: 0.55, deep: 0.55 }),
  ...eyes(0.42, -2.9, 0.42, awake, 0.92),
  ball('#5a3218', 0, -2.48, 0.3, 0.18, { z: 1.06, deep: 0.08 }),
  ...smile(0.42, -2.08, 1.08),
  ball('#8a5530', 0, -3.8, 0.5, 0.55, { z: 0.1, deep: 0.3 }),
];
const toucan: Build = (awake) => [
  ...pair((side) => [ball('#1c1b2e', side * 1.02, -1.45, 0.7, 1.9, { z: -0.05, deep: 0.42, turn: side * 12 })]), // prettier-ignore
  ball('#26243d', 0, -1.45, 2.1, 2.4, { deep: 0.8 }),
  ...feet('#5fa8d8', 0.45, 0.55),
  ball('#26243d', 0, -2.8, 2, 1.9, { z: 0.12, deep: 0.82 }),
  ball('#fff4d8', 0, -2.15, 1.55, 1.45, { z: 0.4, deep: 0.58 }),
  ...pair((side) => [ball('#5fc2e8', side * 0.55, -3.1, 0.75, 0.75, { z: 0.68, deep: 0.16 })]),
  ...eyes(0.55, -3.1, 0.38, awake, 0.84),
  ball('#ff9a1f', 0, -2.5, 1.05, 1.2, { z: 0.95, deep: 0.75 }),
  ball('#ffd23e', 0, -2.75, 0.75, 0.6, { z: 1.25, deep: 0.5 }),
  ball('#2a2540', 0, -2.12, 0.5, 0.35, { z: 1.45, deep: 0.28 }),
];
const snake: Build = (awake) => [
  ball('#3aa88c', 0, -0.5, 3.4, 1, { deep: 1 }),
  ...[-1.2, -0.4, 0.4, 1.2].map((x) => ball('#ffd23e', x, -0.45, 0.45, 0.6, { z: 0.72, deep: 0.3 })), // prettier-ignore
  ball('#3aa88c', 0, -1.15, 2.6, 0.95, { deep: 0.85 }),
  ...[-0.8, 0, 0.8].map((x) => ball('#ffd23e', x, -1.1, 0.42, 0.55, { z: 0.6, deep: 0.3 })),
  ball('#3aa88c', 0, -1.7, 1.7, 0.85, { deep: 0.68 }),
  line('#3aa88c', [0, -1.7], [0, -2.7], 0.85, { z: -0.1, deep: 0.55 }),
  ball('#3aa88c', 0, -3, 2, 1.5, { z: 0.2, deep: 0.82 }),
  ball('#bfeed8', 0, -2.65, 1.4, 0.75, { z: 0.5, deep: 0.58 }),
  ...eyes(0.55, -3.2, 0.46, awake, 0.9),
  ...smile(0.45, -2.55, 1.06),
  line('#e0406a', [0, -2.52], [0, -2.2], 0.12, { z: 1.05, deep: 0.1 }),
  line('#e0406a', [0, -2.2], [-0.14, -2.05], 0.1, { z: 1.05, deep: 0.1 }),
  line('#e0406a', [0, -2.2], [0.14, -2.05], 0.1, { z: 1.05, deep: 0.1 }),
];
const sloth: Build = (awake) => [
  ball('#a58a6c', 0, -1.25, 2.5, 2.4, { deep: 0.85 }),
  ball('#c9b394', 0, -1.1, 1.6, 1.7, { z: 0.25, deep: 0.7 }),
  ...pair((side) => [
    line('#a58a6c', [side * 1, -1.75], [side * 0.55, -1.05], 0.5, { z: 0.55, deep: 0.4 }),
    ...[-0.12, 0.04, 0.2].map((d) => line('#fff4e6', [side * (0.42 + d), -1], [side * (0.38 + d), -0.72], 0.1, { z: 0.9, deep: 0.12 })), // prettier-ignore
  ]),
  ...feet('#a58a6c', 0.75, 0.9),
  ball('#a58a6c', 0, -2.75, 2.4, 2.1, { z: 0.1, deep: 0.85 }),
  ball('#f3e3c6', 0, -2.65, 1.85, 1.55, { z: 0.4, deep: 0.62 }),
  ...pair((side) => [ball('#7a5a3e', side * 0.56, -2.72, 0.8, 0.5, { z: 0.82, deep: 0.16, turn: side * 24 })]), // prettier-ignore
  ...eyes(0.48, -2.78, 0.34, awake, 0.94),
  ball('#3a2a24', 0, -2.45, 0.42, 0.3, { z: 0.98, deep: 0.12 }),
  ...smile(0.4, -2.05, 0.98),
];
const armadillo: Build = (awake) => [
  ball('#8c93a8', 0, -1.6, 3, 3, { z: -0.35, deep: 0.85 }),
  ...[-2.75, -2.25, -1.7].map((y, n) => box('#b7bdd0', 0, y, 1.8 + n * 0.45, 0.22, { r: 0.1, z: 0.12 + n * 0.12, deep: 0.3 })), // prettier-ignore
  ...feet('#e8b9a0', 0.85, 0.85),
  ball('#e8b9a0', 0, -0.85, 1.5, 1.2, { z: 0.25, deep: 0.55 }),
  ...pair((side) => [
    ball('#8c93a8', side * 0.62, -2.35, 0.55, 1.15, { z: 0.5, deep: 0.2, turn: side * 14 }),
    ball('#f6cbb6', side * 0.62, -2.3, 0.3, 0.8, { z: 0.62, deep: 0.16, turn: side * 14 }),
  ]),
  ball('#e8b9a0', 0, -1.45, 1.6, 1.4, { z: 0.6, deep: 0.65 }),
  ball('#8c93a8', 0, -1.85, 1.15, 0.65, { z: 0.78, deep: 0.45 }),
  ...eyes(0.42, -1.5, 0.4, awake, 1.14),
  ball('#6b4a4a', 0, -1.15, 0.38, 0.28, { z: 1.26, deep: 0.12 }),
];
const capybara: Build = (awake) => [
  ball('#b07a45', 0, -1.25, 2.7, 2.4, { deep: 0.9 }),
  ...feet('#7a5230', 0.8, 0.8),
  ...pair((side) => [ball('#7a5230', side * 0.85, -3.6, 0.55, 0.6, { z: 0.05, deep: 0.25 })]),
  ball('#c08a52', 0, -2.65, 2.2, 2.1, { z: 0.2, deep: 0.9 }),
  ball('#a56e3c', 0, -2.15, 1.7, 1.25, { z: 0.6, deep: 0.65 }),
  ...eyes(0.68, -3, 0.38, awake, 0.98),
  ...pair((side) => [ball('#4a2f1c', side * 0.25, -2.4, 0.2, 0.26, { z: 1.2, deep: 0.08 })]),
  ...smile(0.4, -1.8, 1.2),
  // An orange on its head, as capybaras like it
  ball('#ff9a1f', 0, -3.95, 0.7, 0.62, { z: 0.25, deep: 0.32 }),
  ball('#4fae58', 0.14, -4.25, 0.3, 0.16, { z: 0.3, deep: 0.1, turn: -20 }),
];
const butterfly: Build = (awake) => [
  ...pair((side) => [
    shape('#231f4a', curve([[side * 0.1, -2], [side * 1, -3.7], [side * 1.95, -3.5], [side * 1.85, -2.4], [side * 1, -1.8]]), { z: -0.1, deep: 0.22 }), // prettier-ignore
    shape('#2f9be8', curve([[side * 0.25, -2.1], [side * 1.05, -3.4], [side * 1.7, -3.25], [side * 1.6, -2.5], [side * 0.95, -2]]), { z: 0.06, deep: 0.12 }), // prettier-ignore
    shape('#231f4a', curve([[side * 0.1, -1.9], [side * 1.2, -1.95], [side * 1.6, -1.1], [side * 1, -0.4], [side * 0.3, -0.9]]), { z: -0.12, deep: 0.22 }), // prettier-ignore
    shape('#5fc6f2', curve([[side * 0.25, -1.75], [side * 1.1, -1.75], [side * 1.35, -1.1], [side * 0.95, -0.65], [side * 0.4, -1]]), { z: 0.04, deep: 0.12 }), // prettier-ignore
    ball('#ffffff', side * 1.55, -3.3, 0.18, 0.18, { z: 0.2, deep: 0.05 }),
    ball('#ffd23e', side * 1.1, -1.15, 0.32, 0.32, { z: 0.18, deep: 0.05 }),
    line('#231f4a', [side * 0.15, -3], [side * 0.5, -3.75], 0.1, { z: 0.2, deep: 0.1 }),
    ball('#ffd23e', side * 0.5, -3.8, 0.24, 0.24, { z: 0.15, deep: 0.12 }),
  ]),
  ball('#5a4a86', 0, -1.35, 0.75, 2.3, { z: 0.15, deep: 0.35 }),
  ball('#7a68b0', 0, -2.55, 1.35, 1.25, { z: 0.35, deep: 0.55 }),
  ...eyes(0.32, -2.6, 0.38, awake, 0.84),
  ...smile(0.24, -2.2, 0.88),
];
const caiman: Build = (awake) => [
  shape(
    '#3d7a44',
    [
      [-0.35, -3.6],
      [0, -3.95],
      [0.35, -3.6],
    ],
    { z: -0.2, deep: 0.3 },
  ),
  ball('#4f9a54', 0, -1.3, 2.4, 2.5, { deep: 0.8 }),
  ball('#e6e6a6', 0, -1.15, 1.5, 1.9, { z: 0.25, deep: 0.65 }),
  ...[-0.55, -0.95, -1.35].map((y) => box('#c9c986', 0, y, 1.1, 0.09, { r: 0.04, z: 0.8, deep: 0.1 })), // prettier-ignore
  ...feet('#3d7a44', 0.8, 0.95),
  ball('#4f9a54', 0, -2.9, 2.2, 1.6, { z: 0.05, deep: 0.8 }),
  ...pair((side) => [ball('#4f9a54', side * 0.62, -3.5, 0.8, 0.8, { z: 0.3, deep: 0.4 })]),
  ...eyes(0.62, -3.5, 0.44, awake, 0.68),
  ball('#5fae62', 0, -2.5, 2, 1.05, { z: 0.75, deep: 0.8 }),
  ...pair((side) => [ball('#2b5a31', side * 0.28, -2.75, 0.18, 0.14, { z: 1.45, deep: 0.08 })]),
  ...smile(0.7, -2.2, 1.35),
  ...[-0.45, 0.45].map((x) => shape('#ffffff', [[x - 0.13, -2.32], [x + 0.13, -2.32], [x, -2.05]], { z: 1.38, deep: 0.12 })), // prettier-ignore
];
const tapir: Build = (awake) => [
  ball('#4a4560', 0, -1.25, 2.6, 2.4, { deep: 0.88 }),
  ball('#e9e6f2', 0, -1.15, 1.75, 1.7, { z: 0.25, deep: 0.72 }),
  ...feet('#4a4560', 0.8, 0.85),
  ...pair((side) => [
    ball('#4a4560', side * 0.95, -3.55, 0.7, 0.8, { z: -0.05, deep: 0.22, turn: side * 16 }),
    ball('#f3b9c4', side * 0.95, -3.5, 0.36, 0.45, { z: 0.12, deep: 0.12, turn: side * 16 }),
  ]),
  ball('#4a4560', 0, -2.75, 2.2, 2, { z: 0.12, deep: 0.85 }),
  ...eyes(0.58, -2.95, 0.4, awake, 0.86),
  ball('#5d5778', 0, -2.4, 0.95, 1.05, { z: 0.8, deep: 0.62 }),
  ball('#5d5778', 0, -2, 0.7, 0.75, { z: 1.2, deep: 0.45 }),
  ...pair((side) => [ball('#2a2540', side * 0.14, -1.9, 0.13, 0.17, { z: 1.62, deep: 0.05 })]),
];
const jaguar: Build = (awake) => [
  ball('#f0a832', 0, -1.2, 2.4, 2.3, { deep: 0.85 }),
  ball('#fff1d0', 0, -1.05, 1.4, 1.6, { z: 0.3, deep: 0.65 }),
  ...pair((side) => [ball('#5a3218', side * 0.98, -1.5, 0.3, 0.4, { z: 0.42, deep: 0.2 }), ball('#5a3218', side * 0.95, -0.95, 0.28, 0.32, { z: 0.42, deep: 0.2 })]), // prettier-ignore
  ...feet('#f0a832', 0.7, 0.85),
  ...pair((side) => [
    ball('#f0a832', side * 0.92, -3.5, 0.85, 0.85, { z: 0, deep: 0.28 }),
    ball('#5a3218', side * 0.92, -3.5, 0.45, 0.45, { z: 0.16, deep: 0.16 }),
  ]),
  ball('#f0a832', 0, -2.7, 2.5, 2, { z: 0.15, deep: 0.88 }),
  ...([[0, -3.45], [-0.42, -3.35], [0.42, -3.35], [-1, -2.65], [1, -2.65]] as const).map(([x, y]) => ball('#5a3218', x, y, 0.26, 0.24, { z: Math.abs(x) > 0.9 ? 0.55 : 0.72, deep: 0.12 })), // prettier-ignore
  ...eyes(0.55, -2.85, 0.46, awake, 0.94),
  ball('#fff1d0', 0, -2.25, 1.2, 0.8, { z: 0.7, deep: 0.5 }),
  ball('#c2504a', 0, -2.45, 0.38, 0.26, { z: 1.16, deep: 0.1 }),
  ...smile(0.35, -2.05, 1.18),
];
const quetzal: Build = (awake) => [
  ...pair((side) => [
    shape('#1fa88a', curve([[side * 0.1, -1], [side * 0.6, -0.9], [side * 1.7, -0.25], [side * 1.6, 0], [side * 0.7, -0.15], [side * 0.1, -0.4]]), { z: -0.4, deep: 0.2 }), // prettier-ignore
    ball('#1fa88a', side * 1.02, -1.7, 0.75, 1.9, { z: -0.05, deep: 0.42, turn: side * 14 }),
    ball('#ffd23e', side * 1.08, -1.35, 0.5, 1.1, { z: 0.1, deep: 0.36, turn: side * 14 }),
  ]),
  ball('#27c49a', 0, -1.6, 2.05, 2.3, { deep: 0.8 }),
  ball('#e8433f', 0, -1.2, 1.45, 1.5, { z: 0.28, deep: 0.62 }),
  ...feet('#b77a00', 0.45, 0.5),
  ball('#27c49a', 0, -2.85, 2, 1.8, { z: 0.12, deep: 0.85 }),
  // The crown of the palace
  box('#ffc21a', 0, -3.62, 1.3, 0.42, { r: 0.08, z: 0.1, deep: 0.6 }),
  ...[-0.5, 0, 0.5].map((x) => shape('#ffc21a', [[x - 0.24, -3.75], [x + 0.24, -3.75], [x, -4.3]], { z: 0.3, deep: 0.3 })), // prettier-ignore
  ball('#e8433f', 0, -3.62, 0.26, 0.26, { z: 0.68, deep: 0.1 }),
  ...eyes(0.5, -2.95, 0.44, awake, 0.92),
  shape('#ffb21a', curve([[-0.32, -2.72], [0, -2.85], [0.32, -2.72], [0, -2.2]]), { z: 0.85, deep: 0.45 }), // prettier-ignore
];
const owl: Build = (awake) => [
  ...pair((side) => [ball('#5a3d26', side * 1.08, -1.35, 0.8, 2, { z: -0.05, deep: 0.42, turn: side * 10 })]), // prettier-ignore
  ball('#7a5433', 0, -1.4, 2.2, 2.5, { deep: 0.85 }),
  ball('#f2dcb0', 0, -1.15, 1.5, 1.8, { z: 0.3, deep: 0.65 }),
  ...([[-0.36, -1.5], [0.36, -1.5], [0, -1.15], [-0.36, -0.8], [0.36, -0.8]] as const).map(([x, y]) => ball('#b98a55', x, y, 0.24, 0.3, { z: 0.92, deep: 0.08 })), // prettier-ignore
  ...feet('#f2a93b', 0.45, 0.55),
  ball('#5a3d26', 0, -2.85, 2.5, 2.05, { z: 0.12, deep: 0.85 }),
  ...pair((side) => [
    ball('#fff4dc', side * 0.56, -2.85, 1.15, 1.25, { z: 0.6, deep: 0.34 }),
    ball('#5a3d26', side * 0.85, -3.75, 0.45, 0.75, { z: 0.1, deep: 0.25, turn: side * 24 }),
  ]),
  ...eyes(0.54, -2.88, 0.56, awake, 0.98),
  shape('#f2a93b', curve([[-0.2, -2.68], [0, -2.78], [0.2, -2.68], [0, -2.2]]), { z: 0.98, deep: 0.3 }), // prettier-ignore
];
const anteater: Build = (awake) => [
  // A bushy tail behind it
  ball('#5f564e', 1.35, -1.45, 1.1, 2.4, { z: -0.45, deep: 0.45, turn: 20 }),
  ball('#8a7f73', 0, -1.35, 2.4, 2.4, { deep: 0.85 }),
  ...pair((side) => [shape('#2f2a2e', [[side * 0.25, -2.35], [side * 1.12, -1.75], [side * 1.05, -0.9], [side * 0.5, -1.5]], { z: 0.62, deep: 0.3 })]), // prettier-ignore
  ...feet('#efe6da', 0.75, 0.85),
  ...pair((side) => [ball('#8a7f73', side * 0.75, -3.55, 0.5, 0.55, { z: 0, deep: 0.2 })]),
  ball('#a3978a', 0, -2.95, 1.75, 1.6, { z: 0.15, deep: 0.8 }),
  ...eyes(0.5, -3.05, 0.4, awake, 0.84),
  // The long nose
  ball('#b8ad9f', 0, -2.45, 0.95, 1.2, { z: 0.75, deep: 0.55 }),
  ball('#b8ad9f', 0, -1.8, 0.7, 1.3, { z: 1.05, deep: 0.45 }),
  ball('#2f2a2e', 0, -1.25, 0.36, 0.26, { z: 1.4, deep: 0.14 }),
  ...(awake ? [line('#e0406a', [0, -1.15], [0.12, -0.55], 0.12, { z: 1.4, deep: 0.1 })] : []),
];
const otter: Build = (awake) => [
  line('#6d4428', [0.7, -0.35], [1.75, -0.3], 0.5, { z: -0.35, deep: 0.35 }),
  ball('#7d5030', 0, -1.45, 1.95, 2.7, { deep: 0.75 }),
  ball('#f0d9b4', 0, -1.75, 1.2, 1.5, { z: 0.32, deep: 0.55 }),
  ...pair((side) => [line('#7d5030', [side * 0.85, -1.8], [side * 0.3, -1.35], 0.42, { z: 0.6, deep: 0.32 })]), // prettier-ignore
  ...feet('#6d4428', 0.6, 0.9),
  // A shell it holds in its paws
  ball('#ff9c7a', 0, -1.3, 0.62, 0.52, { z: 0.95, deep: 0.25 }),
  ...pair((side) => [ball('#6d4428', side * 0.95, -3.4, 0.48, 0.48, { z: 0, deep: 0.2 })]),
  ball('#7d5030', 0, -2.9, 2.2, 1.75, { z: 0.12, deep: 0.85 }),
  ball('#f0d9b4', 0, -2.55, 1.4, 0.95, { z: 0.55, deep: 0.5 }),
  ...eyes(0.55, -3.05, 0.42, awake, 0.9),
  ball('#2f2430', 0, -2.78, 0.44, 0.3, { z: 1.04, deep: 0.12 }),
  ...pair((side) => [line('#fff8ee', [side * 0.4, -2.55], [side * 1.05, -2.62], 0.05, { z: 1.02, deep: 0.05 }), line('#fff8ee', [side * 0.4, -2.45], [side * 1, -2.36], 0.05, { z: 1.02, deep: 0.05 })]), // prettier-ignore
  ...smile(0.36, -2.36, 1.04),
];
const iguana: Build = (awake) => [
  // A striped tail that curls round
  ...curl([[0.6, -0.3], [1.25, -0.35], [1.7, -0.75], [1.72, -1.3], [1.4, -1.65]], '#4d9a3c', 0.36), // prettier-ignore
  ...([[1.25, -0.35], [1.7, -0.8], [1.68, -1.35]] as const).map(([x, y]) => ball('#2c5f2a', x, y, 0.4, 0.4, { z: -0.36, deep: 0.24 })), // prettier-ignore
  // The comb on its back
  ...([[0, -4.2, 0], [-0.62, -3.95, -24], [0.62, -3.95, 24]] as const).map(([x, y, turn]) => ball('#ffb02e', x, y, 0.36, 0.85, { z: 0.05, deep: 0.2, turn })), // prettier-ignore
  ball('#6cbf4a', 0, -1.3, 2.05, 2.3, { deep: 0.78 }),
  ...[-1.75, -1.3, -0.85].map((y) => box('#d8efa0', 0, y, 1.15, 0.24, { r: 0.12, z: 0.72, deep: 0.16 })), // prettier-ignore
  ...feet('#4d9a3c', 0.72, 0.95),
  ball('#ffd98a', 0, -2.05, 1.25, 0.95, { z: 0.55, deep: 0.42 }),
  ball('#6cbf4a', 0, -2.95, 2.3, 1.75, { z: 0.15, deep: 0.88 }),
  ...pair((side) => [ball('#a8dc7a', side * 0.98, -2.55, 0.5, 0.5, { z: 0.6, deep: 0.18 })]),
  ...eyes(0.62, -3.15, 0.46, awake, 0.9),
  ...pair((side) => [ball('#2c5f2a', side * 0.18, -2.75, 0.12, 0.12, { z: 1.08, deep: 0.05 })]),
  ...smile(0.6, -2.4, 1.02),
];
const hummingbird: Build = (awake) => [
  ...pair((side) => [
    // Two fast wings, held up
    shape('#8fe3ee', curve([[side * 0.5, -1.9], [side * 1.2, -3.1], [side * 2.05, -3.45], [side * 1.75, -2.2], [side * 0.9, -1.45]]), { z: -0.25, deep: 0.2 }), // prettier-ignore
    shape('#4bb8d8', curve([[side * 0.6, -1.85], [side * 1.2, -2.7], [side * 1.7, -2.95], [side * 1.45, -2.15], [side * 0.9, -1.6]]), { z: -0.12, deep: 0.14 }), // prettier-ignore
  ]),
  shape('#2a6fd8', [[-0.35, -0.8], [0.35, -0.8], [0.6, 0], [0, -0.25], [-0.6, 0]], { z: -0.3, deep: 0.25 }), // prettier-ignore
  ball('#23b26d', 0, -1.45, 1.6, 2, { deep: 0.68 }),
  ball('#f6f2e6', 0, -1.15, 1.05, 1.25, { z: 0.3, deep: 0.5 }),
  ...feet('#5b5470', 0.32, 0.4),
  ball('#23b26d', 0, -2.75, 1.85, 1.7, { z: 0.12, deep: 0.8 }),
  ball('#e0357a', 0, -2.12, 1.4, 0.85, { z: 0.4, deep: 0.52 }),
  ...eyes(0.5, -2.9, 0.42, awake, 0.84),
  // A long thin beak for flowers
  line('#2f2a3e', [0, -2.55], [0, -1.75], 0.2, { z: 1.15, deep: 0.22 }),
  ball('#2f2a3e', 0, -2.55, 0.34, 0.3, { z: 0.95, deep: 0.3 }),
];
const flamingo: Build = (awake) => [
  // Long legs, one of them pulled up
  line('#e8587a', [0.12, -1.35], [0.12, -0.1], 0.2, { z: 0, deep: 0.16 }),
  ball('#e8587a', 0.12, -0.08, 0.75, 0.26, { z: 0.2, deep: 0.34 }),
  line('#e8587a', [-0.3, -1.3], [-0.75, -0.75], 0.2, { z: 0.15, deep: 0.16 }),
  line('#e8587a', [-0.75, -0.75], [-0.15, -0.65], 0.18, { z: 0.15, deep: 0.16 }),
  ball('#ff8fae', 0, -1.85, 2.5, 1.55, { deep: 0.75 }),
  ...pair((side) => [ball('#f26a92', side * 0.95, -1.95, 1.05, 1.15, { z: 0.15, deep: 0.55, turn: side * -22 })]), // prettier-ignore
  ...curl([[0, -2.2], [0.42, -2.7], [0.3, -3.2], [0, -3.4]], '#ff8fae', 0.55).map((bit) => ({ ...bit, z: 0.35, deep: 0.3 })), // prettier-ignore
  ball('#ff9fba', 0, -3.45, 1.6, 1.4, { z: 0.45, deep: 0.65 }),
  ...eyes(0.42, -3.6, 0.38, awake, 1.02),
  ball('#fff1e6', 0, -3.1, 0.75, 0.6, { z: 1, deep: 0.45 }),
  ball('#2f2a3e', 0, -2.85, 0.5, 0.5, { z: 1.22, deep: 0.35 }),
];
const ANIMALS: readonly Build[] = [frog, macaw, tortoise, monkey, toucan, snake, sloth, armadillo, capybara, butterfly, caiman, tapir, jaguar, quetzal, owl, anteater, otter, iguana, hummingbird, flamingo]; // prettier-ignore
export const ANIMAL_COUNT = ANIMALS.length;

/** Every colour as grey, slightly mossy stone of the same brightness. */
export function stone(color: string): string {
  const [r, g, b] = [1, 3, 5].map((n) => parseInt(color.slice(n, n + 2), 16)) as [number, number, number]; // prettier-ignore
  const light = 92 + (0.3 * r + 0.59 * g + 0.11 * b) * 0.42;
  return `#${[light * 0.97, light, light * 0.98].map((one) => Math.round(one).toString(16).padStart(2, '0')).join('')}`; // prettier-ignore
}
const cache = new Map<string, readonly Bit[]>();
/** The animal of this level, awake or as it has slept for a hundred years. */
export function animalBits(animal: number, awake = true): readonly Bit[] {
  const key = `${animal} ${awake}`;
  let bits = cache.get(key);
  if (!bits) {
    const all = (ANIMALS[animal - 1] ?? frog)(awake);
    bits = awake
      ? all
      : all.map((bit) => ({ ...bit, color: bit.color === INK ? '#4a5358' : stone(bit.color) }));
    cache.set(key, bits);
  }
  return bits;
}

/** The bat: rolled up in its wings while it sleeps, and quite cross when it does not. */
export function batBits(awake: boolean): readonly Bit[] {
  const wings: readonly Bit[] = awake
    ? pair((side) => [
        shape('#5a4a86', [[side * 0.6, -2.2], [side * 1.3, -3.1], [side * 2.1, -2.5], [side * 1.85, -1.5], [side * 1.5, -1.9], [side * 1.2, -1.2], [side * 0.9, -1.6], [side * 0.6, -1]], { z: -0.1, deep: 0.22 }), // prettier-ignore
      ])
    : pair((side) => [ball('#5a4a86', side * 0.5, -1.3, 1.25, 2.2, { z: 0.3, deep: 0.55, turn: side * -8 })]); // prettier-ignore
  return [
    ...wings,
    ball('#7a68b0', 0, -1.35, 1.6, 2, { deep: 0.65 }),
    ...feet('#453a6a', 0.35, 0.45),
    ...pair((side) => [
      shape('#7a68b0', [[side * 0.3, -3.1], [side * 1.15, -3.95], [side * 1.05, -2.7]], { z: 0, deep: 0.3 }), // prettier-ignore
      shape('#f3b9c4', [[side * 0.5, -3.1], [side * 1, -3.65], [side * 0.95, -2.85]], { z: 0.2, deep: 0.15 }), // prettier-ignore
    ]),
    ball('#7a68b0', 0, -2.6, 2.1, 1.75, { z: 0.15, deep: 0.8 }),
    ...eyes(0.5, -2.7, awake ? 0.58 : 0.42, awake, 0.9),
    ball('#453a6a', 0, -2.32, 0.28, 0.2, { z: 1, deep: 0.08 }),
    ...(awake
      ? [
          ...pair((side) => [line('#453a6a', [side * 0.22, -3.1], [side * 0.8, -3.32], 0.14, { z: 1, deep: 0.1 })]), // prettier-ignore
          ball('#453a6a', 0, -2, 0.42, 0.34, { z: 0.95, deep: 0.1 }),
        ]
      : smile(0.25, -2, 1)),
  ];
}

/** What waits at the gate, four units high: the sun, fast asleep until the shutter opens, or the moon. */
export function sunBits(look: 'sleeps' | 'shines' | 'moon'): readonly Bit[] {
  const [face, edge] = { sleeps: ['#e0b04a', '#b98526'], shines: ['#ffd23e', '#ff9d2e'], moon: ['#dfe9ff', '#a9c0f0'] }[look] as [string, string]; // prettier-ignore
  const awake = look !== 'sleeps';
  return [
    ...(look === 'moon'
      ? []
      : Array.from({ length: 10 }, (_, n) => {
          const turn = (n / 10) * Math.PI * 2;
          const at = (r: number, by: number): Corner => [Math.cos(turn + by) * r, -2 + Math.sin(turn + by) * r]; // prettier-ignore
          return shape(edge, [at(1.35, -0.24), at(awake ? 2.3 : 1.85, 0), at(1.35, 0.24)], { z: -0.1, deep: 0.25 }); // prettier-ignore
        })),
    ball(face, 0, -2, 3, 3, { deep: 0.4 }),
    ...eyes(0.55, -2.2, 0.55, awake, 0.38),
    ...pair((side) => [ball('#ff9c7a', side * 0.95, -1.65, 0.45, 0.3, { z: 0.36, deep: 0.05 })]),
    ...smile(awake ? 0.5 : 0.25, -1.35, 0.4),
  ];
}
