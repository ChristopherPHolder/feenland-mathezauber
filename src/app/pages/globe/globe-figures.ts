import { ball, type Bit, box, type Corner, line, shape } from '../../shared/bits/bits';
import type { Subject } from './globe-places';

/**
 * Everybody and everything Ria can photograph, as lists of simple shapes: about two units high, the
 * feet at 0, 0. The photos draw them flat, the globe has them as little figures.
 */
const INK = '#2a2140';
const WHITE = '#fffaf0';

/** A ball that is really round, its middle at `z`. */
const orb = (color: string, x: number, y: number, w: number, h = w, z = 0, turn = 0): Bit =>
  ball(color, x, y, w, h, { z, deep: Math.min(w, h) * 0.46, turn });
const both = (make: (side: 1 | -1) => Bit | readonly Bit[]): readonly Bit[] =>
  [make(-1), make(1)].flat();
/** Two bright eyes; `z` is the front of the head. */
const eyes = (x: number, y: number, z: number, size = 0.15): readonly Bit[] =>
  both((side) => [
    orb(INK, side * x, y, size, size * 1.1, z),
    orb('#fff', side * x + size * 0.18, y - size * 0.24, size * 0.36, size * 0.36, z + size * 0.4),
  ]);
const smile = (y: number, z: number, wide = 0.13): readonly Bit[] => [
  line(INK, [-wide, y - 0.03], [0, y + 0.03], 0.045, { z, deep: 0.04 }),
  line(INK, [0, y + 0.03], [wide, y - 0.03], 0.045, { z, deep: 0.04 }),
];
/** Somebody furry who sits and looks at the camera. */
function sitting(fur: string, belly: string, feet = fur): readonly Bit[] {
  return [
    orb(fur, 0, -0.55, 1.06, 1.12),
    orb(belly, 0, -0.5, 0.66, 0.84, 0.2),
    ...both((side) => orb(feet, side * 0.33, -0.1, 0.36, 0.24, 0.36)),
    ...both((side) => orb(fur, side * 0.42, -0.62, 0.26, 0.6, 0.2, side * -14)),
  ];
}
const roundEars = (fur: string, inner: string, x = 0.36, y = -1.72, size = 0.3) =>
  both((side) => [
    orb(fur, side * x, y, size, size, 0.1),
    orb(inner, side * x, y + 0.02, size * 0.55, size * 0.55, 0.22),
  ]);
/** Four legs and a long back, seen from the side, looking to the right. */
function standing(
  fur: string,
  dark: string,
  { long = 1.3, tall = 0.72, legs = 0.5, thick = 0.2, hoof = dark } = {},
): readonly Bit[] {
  const y = -legs - tall / 2;
  return [
    ...[-0.38, 0.32].flatMap((x) => [
      line(dark, [x * long, y + 0.1], [x * long, -0.08], thick, { z: -0.12, deep: 0.1 }),
    ]),
    ...[-0.3, 0.4].flatMap((x) => [
      line(fur, [x * long, y + 0.1], [x * long, -0.08], thick, { z: 0.16, deep: 0.1 }),
      box(hoof, x * long, -0.05, thick * 1.1, 0.12, { r: 0.03, z: 0.14, deep: 0.16 }),
    ]),
    ball(fur, 0, y, long, tall, { deep: tall * 0.4 }),
  ];
}

const lion: readonly Bit[] = [
  line('#e0a24a', [0.4, -0.25], [0.78, -0.62], 0.1, { z: -0.1 }),
  orb('#8a4a1f', 0.8, -0.68, 0.22),
  ...sitting('#eab157', '#f8dca0'),
  ...Array.from({ length: 11 }, (_, n) => {
    const a = (n / 11) * Math.PI * 2;
    return orb('#a85a24', Math.sin(a) * 0.46, -1.36 - Math.cos(a) * 0.44, 0.42, 0.42, 0.06);
  }),
  ...roundEars('#eab157', '#c9803a', 0.32, -1.68, 0.24),
  orb('#eab157', 0, -1.34, 0.86, 0.8, 0.22),
  orb('#fbe8c4', 0, -1.16, 0.42, 0.3, 0.52),
  orb(INK, 0, -1.25, 0.16, 0.11, 0.66),
  ...eyes(0.2, -1.42, 0.58),
  ...smile(-1.1, 0.68),
];
const tigerStripes: readonly Bit[] = [
  ...both((side) => [
    line(INK, [side * 0.38, -1.4], [side * 0.24, -1.36], 0.06, { z: 0.5, deep: 0.06 }),
    line(INK, [side * 0.36, -1.24], [side * 0.24, -1.24], 0.06, { z: 0.5, deep: 0.06 }),
    line(INK, [side * 0.48, -0.66], [side * 0.36, -0.7], 0.07, { z: 0.34, deep: 0.06 }),
    line(INK, [side * 0.5, -0.46], [side * 0.38, -0.5], 0.07, { z: 0.34, deep: 0.06 }),
  ]),
  line(INK, [0, -1.72], [0, -1.56], 0.06, { z: 0.5, deep: 0.06 }),
  ...both((side) =>
    line(INK, [side * 0.12, -1.69], [side * 0.1, -1.56], 0.05, { z: 0.5, deep: 0.06 }),
  ),
];
const tiger: readonly Bit[] = [
  line('#f08a33', [0.4, -0.25], [0.82, -0.7], 0.14, { z: -0.1 }),
  orb(INK, 0.82, -0.72, 0.18),
  ...sitting('#f08a33', WHITE),
  ...roundEars('#f08a33', INK, 0.34, -1.68, 0.28),
  orb('#f08a33', 0, -1.34, 0.96, 0.84, 0.16),
  orb(WHITE, 0, -1.14, 0.48, 0.34, 0.46),
  orb('#d9566a', 0, -1.24, 0.16, 0.11, 0.62),
  ...eyes(0.21, -1.4, 0.54),
  ...smile(-1.08, 0.66),
  ...tigerStripes,
];
const panda: readonly Bit[] = [
  ...sitting(WHITE, '#fff', INK),
  ...both((side) => orb(INK, side * 0.44, -0.66, 0.28, 0.62, 0.24, side * -14)),
  ...roundEars(INK, '#4a4260'),
  orb(WHITE, 0, -1.34, 1, 0.86, 0.16),
  ...both((side) => orb(INK, side * 0.24, -1.36, 0.27, 0.32, 0.44, side * 24)),
  ...both((side) => [
    orb('#fff', side * 0.22, -1.37, 0.13, 0.14, 0.58),
    orb(INK, side * 0.21, -1.36, 0.07, 0.08, 0.64),
  ]),
  orb(INK, 0, -1.2, 0.17, 0.11, 0.62),
  ...smile(-1.09, 0.6),
  line('#5cae4a', [0.32, -0.42], [0.62, -1.02], 0.09, { z: 0.52 }),
  line('#7ccf5f', [0.55, -0.88], [0.78, -0.9], 0.08, { z: 0.52 }),
];
const koala: readonly Bit[] = [
  ...sitting('#9aa7ba', '#e8eef5'),
  ...both((side) => [
    orb('#9aa7ba', side * 0.54, -1.52, 0.5, 0.48, 0.06),
    orb('#f3c3cf', side * 0.55, -1.5, 0.28, 0.27, 0.2),
  ]),
  orb('#9aa7ba', 0, -1.32, 0.96, 0.82, 0.16),
  box(INK, 0, -1.26, 0.2, 0.34, { r: 0.1, z: 0.48, deep: 0.16 }),
  ...eyes(0.25, -1.38, 0.52, 0.13),
  ...smile(-1.04, 0.58, 0.1),
];
const kangaroo: readonly Bit[] = [
  line('#c98148', [0.2, -0.2], [0.95, -0.08], 0.2, { z: -0.14 }),
  orb('#c98148', 0, -0.62, 0.86, 1.1),
  orb('#f1d2a6', 0, -0.56, 0.54, 0.84, 0.18),
  // The little one looks out of the pouch.
  orb('#e3b27c', 0, -0.4, 0.5, 0.36, 0.3),
  ...both((side) => orb('#c98148', side * 0.09, -0.8, 0.1, 0.24, 0.42, side * 12)),
  orb('#c98148', 0, -0.62, 0.32, 0.3, 0.42),
  ...eyes(0.07, -0.65, 0.56, 0.07),
  orb(INK, 0, -0.57, 0.07, 0.05, 0.58),
  box('#e3b27c', 0, -0.36, 0.52, 0.24, { r: 0.12, z: 0.42, deep: 0.1 }),
  ...both((side) => [
    orb('#a9662f', side * 0.36, -0.09, 0.32, 0.18, 0.3),
    line('#c98148', [side * 0.34, -0.98], [side * 0.26, -0.72], 0.14, { z: 0.3 }),
    orb('#c98148', side * 0.22, -1.86, 0.22, 0.5, 0.06, side * 14),
    orb('#f1d2a6', side * 0.22, -1.84, 0.1, 0.34, 0.18, side * 14),
  ]),
  orb('#c98148', 0, -1.4, 0.64, 0.66, 0.16),
  orb('#f1d2a6', 0, -1.24, 0.36, 0.3, 0.38),
  orb(INK, 0, -1.31, 0.15, 0.1, 0.52),
  ...eyes(0.16, -1.47, 0.44, 0.13),
  ...smile(-1.18, 0.54, 0.09),
];
const penguin: readonly Bit[] = [
  ...both((side) => orb('#f39a2b', side * 0.22, -0.06, 0.32, 0.14, 0.24)),
  orb('#2f3550', 0, -0.84, 0.98, 1.5),
  orb(WHITE, 0, -0.7, 0.72, 1.12, 0.2),
  ...both((side) => orb('#2f3550', side * 0.5, -0.82, 0.2, 0.8, 0.1, side * -12)),
  orb('#2f3550', 0, -1.62, 0.68, 0.62, 0.1),
  ...both((side) => orb('#ffc93d', side * 0.27, -1.42, 0.18, 0.3, 0.2, side * -18)),
  ...eyes(0.15, -1.68, 0.36, 0.12),
  shape(
    '#f39a2b',
    [
      [-0.1, -1.6],
      [0.1, -1.6],
      [0, -1.46],
    ],
    { z: 0.36, deep: 0.12 },
  ),
  // The egg, warm on his feet.
  orb('#fdf3dd', 0, -0.2, 0.32, 0.4, 0.42),
];
const polarbear: readonly Bit[] = [
  ...sitting('#f4f1e6', '#fffdf6'),
  ...roundEars('#f4f1e6', '#cfc8b8', 0.34, -1.68, 0.26),
  orb('#f4f1e6', 0, -1.34, 0.94, 0.8, 0.16),
  orb('#fffdf6', 0, -1.18, 0.46, 0.36, 0.44),
  orb(INK, 0, -1.28, 0.2, 0.13, 0.6),
  ...eyes(0.21, -1.42, 0.52, 0.12),
  ...smile(-1.1, 0.64),
];
const walrus: readonly Bit[] = [
  ball('#a2664a', 0.62, -0.18, 0.7, 0.26, { z: -0.1, deep: 0.16, turn: -16 }),
  orb('#b97a5a', 0, -0.62, 1.36, 1.24),
  orb('#dda384', 0, -0.5, 0.9, 0.86, 0.24),
  ...both((side) => ball('#a2664a', side * 0.6, -0.14, 0.6, 0.22, { z: 0.4, deep: 0.1 })),
  orb('#b97a5a', 0, -1.32, 0.94, 0.82, 0.18),
  ...both((side) => [
    line(WHITE, [side * 0.16, -1.02], [side * 0.18, -0.6], 0.12, { z: 0.62, deep: 0.1 }),
    orb('#e8bd9e', side * 0.17, -1.14, 0.4, 0.34, 0.48),
  ]),
  orb(INK, 0, -1.27, 0.19, 0.12, 0.66),
  ...eyes(0.23, -1.46, 0.5, 0.12),
];
const whale: readonly Bit[] = [
  ...both((side) =>
    ball('#8fd6f5', side * 0.13, -1.66, 0.12, 0.42, { deep: 0.05, turn: side * 24 }),
  ),
  line('#8fd6f5', [0, -1.24], [0, -1.56], 0.09, {}),
  shape(
    '#3a6fb8',
    [
      [0.72, -0.7],
      [1.02, -1.32],
      [1.22, -1.06],
      [1.5, -1.12],
      [1.12, -0.52],
    ],
    { z: -0.08, deep: 0.16 },
  ),
  ball('#4b86d3', 0, -0.62, 2, 1.2, { deep: 0.5 }),
  ball('#dcecf9', -0.2, -0.34, 1.5, 0.6, { z: 0.14, deep: 0.36 }),
  ...[-0.58, -0.34, -0.1, 0.14].map((x) =>
    line('#a9c8e6', [x, -0.36], [x + 0.03, -0.14], 0.035, { z: 0.46, deep: 0.05 }),
  ),
  ball('#3a6fb8', 0.34, -0.3, 0.56, 0.22, { z: 0.44, deep: 0.08, turn: 26 }),
  orb(INK, -0.62, -0.72, 0.13, 0.14, 0.42),
  orb('#fff', -0.6, -0.75, 0.05, 0.05, 0.5),
  line(INK, [-0.92, -0.52], [-0.64, -0.5], 0.045, { z: 0.38, deep: 0.05 }),
  // The waves it swims in.
  ...[-0.9, -0.3, 0.3, 0.9].map((x) =>
    ball('#7cc4ee', x, -0.02, 0.66, 0.22, { z: 0.5, deep: 0.12 }),
  ),
];
const giraffe: readonly Bit[] = [
  ...standing('#f3c55b', '#d8a43c', {
    long: 1,
    tall: 0.5,
    legs: 0.62,
    thick: 0.14,
    hoof: '#6b4224',
  }),
  line('#f3c55b', [0.36, -0.92], [0.58, -1.72], 0.24, { deep: 0.2 }),
  ...(
    [
      [-0.24, -0.92, 0.2],
      [0.08, -0.8, 0.18],
      [-0.06, -1.0, 0.14],
      [0.28, -0.96, 0.15],
      [0.44, -1.24, 0.14],
      [0.52, -1.52, 0.12],
    ] as const
  ).map(([x, y, s]) => orb('#a8622b', x, y, s, s, 0.2)),
  ...[0.54, 0.7].map((x) => line('#a8622b', [x, -1.86], [x - 0.02, -2.06], 0.06, {})),
  ...[0.54, 0.7].map((x) => orb('#5b3820', x - 0.02, -2.08, 0.1)),
  orb('#f3c55b', 0.42, -1.86, 0.22, 0.12, 0, 20),
  ball('#f3c55b', 0.7, -1.78, 0.46, 0.32, { deep: 0.17, turn: 14 }),
  ball('#f7dfa0', 0.86, -1.7, 0.24, 0.22, { z: 0.04, deep: 0.15 }),
  orb(INK, 0.66, -1.84, 0.1, 0.11, 0.16),
  orb(INK, 0.92, -1.74, 0.05, 0.05, 0.18),
];
const zebra: readonly Bit[] = [
  line(INK, [-0.62, -0.98], [-0.78, -0.55], 0.09, {}),
  ...standing(WHITE, '#d9d3cc', { long: 1.24, tall: 0.62, legs: 0.5, thick: 0.17, hoof: INK }),
  line(WHITE, [0.42, -1.0], [0.68, -1.46], 0.34, { deep: 0.2 }),
  ...[-0.42, -0.2, 0.02, 0.24].map((x) =>
    line(INK, [x, -1.06 + Math.abs(x) * 0.12], [x + 0.03, -0.66], 0.08, { z: 0.16, deep: 0.12 }),
  ),
  line(INK, [0.44, -1.24], [0.64, -1.14], 0.08, { z: 0.12, deep: 0.1 }),
  line(INK, [0.52, -1.42], [0.74, -1.3], 0.08, { z: 0.12, deep: 0.1 }),
  line(INK, [0.36, -1.22], [0.56, -1.72], 0.14, { z: -0.02, deep: 0.12 }),
  shape(
    WHITE,
    [
      [0.52, -1.64],
      [0.56, -1.92],
      [0.7, -1.68],
    ],
    { deep: 0.1 },
  ),
  ball(WHITE, 0.82, -1.52, 0.62, 0.36, { deep: 0.18, turn: 22 }),
  ball(INK, 1.02, -1.42, 0.24, 0.24, { z: 0.02, deep: 0.16 }),
  orb(INK, 0.74, -1.58, 0.11, 0.12, 0.17),
];
const gorilla: readonly Bit[] = [
  orb('#43485a', 0, -0.68, 1.3, 1.24),
  orb('#6b7084', 0, -0.66, 0.74, 0.8, 0.26),
  ...both((side) => [
    line('#43485a', [side * 0.62, -0.96], [side * 0.72, -0.24], 0.36, { z: 0.24, deep: 0.16 }),
    orb('#2c3040', side * 0.72, -0.14, 0.34, 0.26, 0.34),
  ]),
  orb('#43485a', 0, -1.44, 0.86, 0.86, 0.12),
  ball('#8a8fa3', 0, -1.34, 0.6, 0.62, { z: 0.34, deep: 0.18 }),
  ...both((side) => orb('#8a8fa3', side * 0.45, -1.4, 0.18, 0.2, 0.14)),
  ...eyes(0.14, -1.46, 0.5, 0.11),
  ...both((side) => orb(INK, side * 0.06, -1.28, 0.07, 0.05, 0.52)),
  ...smile(-1.14, 0.5, 0.12),
];
const lemur: readonly Bit[] = [
  ...Array.from({ length: 8 }, (_, n) =>
    orb(n % 2 ? INK : WHITE, 0.52 + Math.sin(n * 0.42) * 0.26, -0.2 - n * 0.23, 0.26, 0.27, -0.16),
  ),
  orb('#a9a4a6', -0.08, -0.56, 0.78, 1.02),
  orb(WHITE, -0.08, -0.5, 0.46, 0.76, 0.18),
  ...both((side) => orb('#8b8689', -0.08 + side * 0.28, -0.08, 0.26, 0.18, 0.26)),
  ...both((side) => orb(WHITE, -0.08 + side * 0.33, -1.66, 0.26, 0.34, 0.04, side * 24)),
  orb('#a9a4a6', -0.08, -1.34, 0.78, 0.72, 0.12),
  orb(WHITE, -0.08, -1.28, 0.62, 0.54, 0.3),
  ...both((side) => [
    orb(INK, -0.08 + side * 0.17, -1.36, 0.25, 0.27, 0.42),
    orb('#ffb52e', -0.08 + side * 0.17, -1.36, 0.15, 0.16, 0.52),
    orb(INK, -0.08 + side * 0.17, -1.36, 0.07, 0.08, 0.6),
  ]),
  orb(INK, -0.08, -1.18, 0.2, 0.15, 0.52),
];
const orangutan: readonly Bit[] = [
  ...sitting('#cf6a2c', '#e58c4a'),
  ...both((side) => line('#cf6a2c', [side * 0.5, -0.86], [side * 0.86, -1.7], 0.2, { z: 0.1 })),
  ...both((side) => orb('#7a4a35', side * 0.88, -1.78, 0.22, 0.24, 0.1)),
  orb('#cf6a2c', 0, -1.4, 0.92, 0.9, 0.12),
  ...[-0.16, 0, 0.16].map((x) =>
    line('#cf6a2c', [x * 0.7, -1.8], [x * 1.4, -1.98], 0.11, { z: 0.1 }),
  ),
  ball('#8f5b42', 0, -1.34, 0.68, 0.64, { z: 0.32, deep: 0.2 }),
  ball('#b07a5c', 0, -1.16, 0.46, 0.34, { z: 0.44, deep: 0.16 }),
  ...eyes(0.14, -1.46, 0.5, 0.12),
  ...both((side) => orb(INK, side * 0.05, -1.26, 0.05, 0.05, 0.58)),
  ...smile(-1.12, 0.58, 0.14),
];
const ibex: readonly Bit[] = [
  ...standing('#a8815c', '#8a6846', { long: 1.16, tall: 0.62, legs: 0.48, thick: 0.17, hoof: INK }),
  line('#a8815c', [0.4, -0.98], [0.62, -1.34], 0.34, { deep: 0.2 }),
  // Horns in a big bow over the back.
  ...[0, 1].flatMap((n) => {
    const at = (a: number): Corner => [
      0.3 - n * 0.09 + Math.cos(a) * 0.42,
      -1.5 + Math.sin(a) * 0.5,
    ];
    return Array.from({ length: 5 }, (_, i) =>
      line(n ? '#5c4a3a' : '#7a6450', at(-0.4 - i * 0.42), at(-0.82 - i * 0.42), 0.13 - i * 0.012, {
        z: n ? -0.12 : 0.08,
        deep: 0.08,
      }),
    );
  }),
  ball('#a8815c', 0.8, -1.42, 0.52, 0.34, { z: 0.04, deep: 0.18, turn: 20 }),
  ball('#e6d3b8', 0.96, -1.34, 0.24, 0.22, { z: 0.08, deep: 0.15 }),
  orb('#a8815c', 0.5, -1.5, 0.24, 0.12, 0.12, -14),
  line('#7a6450', [0.86, -1.26], [0.84, -1.06], 0.1, { z: 0.08 }),
  orb(INK, 0.76, -1.48, 0.1, 0.11, 0.2),
  orb(INK, 1.04, -1.37, 0.06, 0.05, 0.22),
];
const bison: readonly Bit[] = [
  line('#5a3a26', [-0.78, -1.0], [-0.92, -0.56], 0.08, {}),
  ...standing('#7a4f33', '#5a3a26', { long: 1.5, tall: 0.86, legs: 0.36, thick: 0.2, hoof: INK }),
  orb('#5a3a26', 0.4, -1.04, 1, 1.12, 0.06),
  ...both((side) => [
    line('#efe3c8', [0.86 + side * 0.24, -1.16], [0.86 + side * 0.42, -1.4], 0.11, { z: 0.32 }),
  ]),
  orb('#6b4429', 0.86, -0.86, 0.66, 0.78, 0.36),
  orb('#5a3a26', 0.86, -1.16, 0.6, 0.36, 0.46),
  orb('#4a2e1d', 0.86, -0.42, 0.34, 0.4, 0.44),
  orb('#8a6246', 0.86, -0.62, 0.36, 0.26, 0.6),
  ...both((side) => orb(INK, 0.86 + side * 0.07, -0.64, 0.06, 0.05, 0.72)),
  ...both((side) => orb(INK, 0.86 + side * 0.18, -0.92, 0.1, 0.11, 0.66)),
];
const prairiedog: readonly Bit[] = [
  ball('#b98a56', 0, -0.04, 1.5, 0.4, { z: 0, deep: 0.5 }),
  orb('#d8a96c', 0, -0.76, 0.72, 1.24),
  orb('#f4dcb2', 0, -0.72, 0.44, 0.92, 0.18),
  ...both((side) => [
    orb('#d8a96c', side * 0.2, -0.86, 0.16, 0.36, 0.34, side * 34),
    orb('#d8a96c', side * 0.26, -1.76, 0.16, 0.16, 0.04),
  ]),
  orb('#d8a96c', 0, -1.52, 0.66, 0.62, 0.1),
  ...both((side) => orb('#f4dcb2', side * 0.13, -1.38, 0.26, 0.22, 0.34)),
  orb(INK, 0, -1.46, 0.12, 0.08, 0.44),
  box(WHITE, 0, -1.3, 0.12, 0.11, { r: 0.02, z: 0.44, deep: 0.04 }),
  ...eyes(0.19, -1.58, 0.36, 0.13),
];
const llama: readonly Bit[] = [
  ...standing(WHITE, '#ddd2c0', {
    long: 1.1,
    tall: 0.66,
    legs: 0.46,
    thick: 0.18,
    hoof: '#8a7a68',
  }),
  line(WHITE, [0.38, -1.0], [0.48, -1.66], 0.32, { deep: 0.2 }),
  // A woven blanket from the Andes.
  box('#e0454f', -0.08, -0.94, 0.56, 0.42, { r: 0.08, z: -0.36, deep: 0.74 }),
  box('#ffce3a', -0.08, -0.92, 0.57, 0.09, { r: 0.02, z: -0.37, deep: 0.77 }),
  box('#2f8fd0', -0.08, -0.78, 0.57, 0.07, { r: 0.02, z: -0.37, deep: 0.77 }),
  ...[0.36, 0.54].map((x) => orb(WHITE, x, -2, 0.12, 0.34, 0, 6)),
  orb(WHITE, 0.52, -1.76, 0.46, 0.42, 0.04),
  ball('#efe0c8', 0.74, -1.68, 0.36, 0.24, { z: 0.06, deep: 0.14 }),
  orb(INK, 0.58, -1.8, 0.1, 0.11, 0.22),
  orb(INK, 0.88, -1.72, 0.06, 0.05, 0.16),
  line('#e0454f', [0.3, -1.3], [0.6, -1.28], 0.09, { z: 0.14, deep: 0.1 }),
];
const capybara: readonly Bit[] = [
  ...standing('#b37a48', '#8f5f36', {
    long: 1.5,
    tall: 0.86,
    legs: 0.2,
    thick: 0.22,
    hoof: '#5a3a26',
  }),
  orb('#b37a48', 0.56, -1.0, 0.76, 0.72, 0.06),
  box('#a06a3c', 0.92, -0.9, 0.46, 0.46, { r: 0.18, z: -0.12, deep: 0.38 }),
  ...both((side) => orb('#8f5f36', 0.42 + side * 0.13, -1.36, 0.17, 0.17, 0.06)),
  orb(INK, 0.66, -1.08, 0.12, 0.13, 0.34),
  orb('#fff', 0.68, -1.11, 0.04, 0.04, 0.42),
  orb(INK, 1.1, -0.98, 0.09, 0.09, 0.2),
  line(INK, [0.94, -0.76], [1.12, -0.78], 0.045, { z: 0.24, deep: 0.05 }),
  // A little bird likes to ride along.
  orb('#ffce3a', -0.34, -1.2, 0.26, 0.22, 0),
  orb('#ffce3a', -0.22, -1.34, 0.18, 0.18, 0),
  orb(INK, -0.18, -1.36, 0.045, 0.05, 0.08),
  orb('#f08a33', -0.1, -1.33, 0.1, 0.06, 0),
];
const fox: readonly Bit[] = [
  orb('#e5793b', 0.6, -0.4, 0.4, 0.76, -0.1, 26),
  orb(WHITE, 0.74, -0.74, 0.26, 0.28, -0.06),
  ...sitting('#e5793b', WHITE, INK),
  ...both((side) => [
    shape(
      '#e5793b',
      [
        [side * 0.12, -1.6],
        [side * 0.36, -2.02],
        [side * 0.48, -1.48],
      ],
      { z: 0.06, deep: 0.14 },
    ),
    shape(
      INK,
      [
        [side * 0.25, -1.68],
        [side * 0.35, -1.88],
        [side * 0.4, -1.64],
      ],
      { z: 0.18, deep: 0.06 },
    ),
  ]),
  orb('#e5793b', 0, -1.32, 0.94, 0.76, 0.16),
  ...both((side) => orb(WHITE, side * 0.24, -1.2, 0.42, 0.36, 0.4)),
  orb(INK, 0, -1.18, 0.15, 0.11, 0.62),
  ...eyes(0.21, -1.4, 0.54, 0.13),
  ...smile(-1.06, 0.56, 0.1),
];
const camel: readonly Bit[] = [
  line('#b98548', [-0.58, -0.96], [-0.68, -0.6], 0.07, {}),
  ...standing('#d8a560', '#b98548', {
    long: 1.24,
    tall: 0.6,
    legs: 0.6,
    thick: 0.15,
    hoof: '#8a6238',
  }),
  ball('#d8a560', -0.1, -1.22, 0.62, 0.62, { deep: 0.24 }),
  line('#d8a560', [0.5, -0.94], [0.72, -1.0], 0.26, { deep: 0.18 }),
  line('#d8a560', [0.72, -1.0], [0.76, -1.56], 0.24, { deep: 0.18 }),
  box('#8e5fd0', -0.1, -1.16, 0.7, 0.2, { r: 0.05, z: -0.28, deep: 0.58 }),
  box('#ffce3a', -0.1, -1.05, 0.72, 0.06, { r: 0.02, z: -0.29, deep: 0.6 }),
  ball('#d8a560', 0.88, -1.62, 0.48, 0.3, { deep: 0.16, turn: 12 }),
  ball('#ecc88e', 1.02, -1.54, 0.26, 0.22, { z: 0.03, deep: 0.14 }),
  orb('#b98548', 0.68, -1.76, 0.14, 0.14, 0.04),
  orb(INK, 0.84, -1.67, 0.1, 0.11, 0.15),
  line(INK, [0.98, -1.48], [1.12, -1.5], 0.035, { z: 0.16, deep: 0.04 }),
];
const boat: readonly Bit[] = [
  line('#8a5c34', [0, -0.4], [0, -2], 0.09, {}),
  shape(
    WHITE,
    [
      [0.08, -1.94],
      [0.92, -0.62],
      [0.08, -0.62],
    ],
    { deep: 0.08 },
  ),
  shape(
    '#ff7a59',
    [
      [-0.08, -1.74],
      [-0.08, -0.62],
      [-0.68, -0.62],
    ],
    { deep: 0.08 },
  ),
  shape(
    '#c9743c',
    [
      [-0.98, -0.52],
      [1, -0.52],
      [0.66, -0.06],
      [-0.7, -0.06],
    ],
    { z: -0.22, deep: 0.5 },
  ),
  box('#fff1cf', 0, -0.48, 2, 0.12, { r: 0.04, z: -0.26, deep: 0.58 }),
  ...[-0.9, -0.3, 0.3, 0.9].map((x) => ball('#7cc4ee', x, 0, 0.66, 0.24, { z: 0.3, deep: 0.14 })),
];

// ---- Famous places ------------------------------------------------------------------------------------

const IRON = '#a9744a';
const IRON_DARK = '#7f5232';
const eiffel: readonly Bit[] = [
  ...both((side) => [
    shape(
      IRON,
      [
        [side * 0.66, 0],
        [side * 0.36, 0],
        [side * 0.1, -0.92],
        [side * 0.3, -0.92],
      ],
      { z: -0.1, deep: 0.3 },
    ),
    shape(
      IRON,
      [
        [side * 0.24, -0.9],
        [side * 0.03, -0.9],
        [0, -1.94],
        [side * 0.07, -1.94],
      ],
      { z: -0.06, deep: 0.2 },
    ),
  ]),
  box(IRON_DARK, 0, -0.52, 1.02, 0.12, { r: 0.03, z: -0.2, deep: 0.46 }),
  box(IRON_DARK, 0, -0.98, 0.66, 0.1, { r: 0.03, z: -0.16, deep: 0.38 }),
  box(IRON_DARK, 0, -1.92, 0.22, 0.12, { r: 0.03, z: -0.08, deep: 0.24 }),
  line(IRON_DARK, [0, -1.96], [0, -2.24], 0.05, { deep: 0.05 }),
  ...[-1.16, -1.36, -1.56].map((y) =>
    line(IRON_DARK, [-0.14 + (y + 1.16) * -0.12, y], [0.14 + (y + 1.16) * 0.12, y], 0.05, {
      z: 0.14,
      deep: 0.04,
    }),
  ),
];
const bigben: readonly Bit[] = [
  box('#c9a25f', 0, -0.72, 0.62, 1.44, { r: 0.04, z: -0.3, deep: 0.6 }),
  ...[-0.18, 0, 0.18].map((x) =>
    box('#a57f42', x, -0.62, 0.07, 1, { r: 0.02, z: 0.28, deep: 0.05 }),
  ),
  box('#e3c386', 0, -1.4, 0.76, 0.62, { r: 0.05, z: -0.37, deep: 0.74 }),
  orb('#fff', 0, -1.4, 0.5, 0.5, 0.18),
  line(INK, [0, -1.4], [0, -1.58], 0.045, { z: 0.42, deep: 0.04 }),
  line(INK, [0, -1.4], [0.12, -1.34], 0.045, { z: 0.42, deep: 0.04 }),
  shape(
    '#4d6474',
    [
      [-0.4, -1.7],
      [0.4, -1.7],
      [0, -2.24],
    ],
    { z: -0.2, deep: 0.4 },
  ),
  box('#a57f42', 0, -0.05, 0.86, 0.14, { r: 0.03, z: -0.42, deep: 0.84 }),
];
const colosseum: readonly Bit[] = [
  ball('#c49a68', 0, -1.08, 2.02, 0.44, { z: -0.1, deep: 0.5 }),
  box('#dfb985', 0, -0.62, 2, 1.1, { r: 0.12, z: -0.3, deep: 0.7 }),
  box('#c49a68', 0, -0.62, 2.06, 0.08, { r: 0.02, z: -0.32, deep: 0.76 }),
  box('#c49a68', 0, -1.14, 2.06, 0.1, { r: 0.02, z: -0.32, deep: 0.76 }),
  ...[-0.75, -0.45, -0.15, 0.15, 0.45, 0.75].flatMap((x) => [
    box('#6f4e34', x, -0.86, 0.18, 0.32, { r: 0.09, z: 0.38, deep: 0.05 }),
    box('#6f4e34', x, -0.26, 0.19, 0.4, { r: 0.09, z: 0.38, deep: 0.05 }),
  ]),
  // One side has crumbled away.
  shape(
    '#c49a68',
    [
      [-1.0, -1.12],
      [-1.0, -1.42],
      [-0.1, -1.42],
      [0.22, -1.12],
    ],
    { z: -0.34, deep: 0.2 },
  ),
];
const gate: readonly Bit[] = [
  box('#d9c49c', 0, -0.04, 2.1, 0.12, { r: 0.02, z: -0.3, deep: 0.6 }),
  ...[-0.9, -0.54, -0.18, 0.18, 0.54, 0.9].flatMap((x) => [
    box('#ecdcb8', x, -0.6, 0.18, 1.06, { r: 0.08, z: -0.06, deep: 0.22 }),
    box('#cdb588', x, -0.6, 0.12, 1.06, { r: 0.02, z: -0.28, deep: 0.16 }),
  ]),
  box('#ecdcb8', 0, -1.24, 2.1, 0.26, { r: 0.03, z: -0.3, deep: 0.62 }),
  box('#cdb588', 0, -1.4, 2.2, 0.08, { r: 0.02, z: -0.34, deep: 0.7 }),
  box('#ecdcb8', 0, -1.54, 1, 0.22, { r: 0.03, z: -0.24, deep: 0.5 }),
  ...[-0.33, -0.11, 0.11, 0.33].flatMap((x) => [
    line('#4f8f7a', [x, -1.68], [x + 0.01, -1.88], 0.12, { z: 0.06 }),
    orb('#4f8f7a', x, -1.98, 0.13, 0.19, 0.12),
  ]),
  box('#3d7463', 0, -1.78, 0.3, 0.2, { r: 0.05, z: -0.16, deep: 0.18 }),
  line('#3d7463', [0, -1.84], [0, -2.18], 0.12, { z: -0.12 }),
];
const pyramid = (x: number, size: number, z: number): readonly Bit[] => [
  shape(
    '#eec878',
    [
      [x - size * 0.72, 0],
      [x + size * 0.16, 0],
      [x, -size],
    ],
    { z, deep: 0.2 },
  ),
  shape(
    '#c99845',
    [
      [x + size * 0.16, 0],
      [x + size * 0.72, 0],
      [x, -size],
    ],
    { z, deep: 0.2 },
  ),
];
const pyramids: readonly Bit[] = [
  ...pyramid(0.5, 1.2, -0.3),
  ...pyramid(-0.28, 1.72, 0),
  ...pyramid(0.92, 0.66, 0.26),
];
const kili: readonly Bit[] = [
  shape(
    '#8fa06a',
    [
      [-1.3, 0],
      [1.3, 0],
      [0.78, -0.74],
      [-0.8, -0.7],
    ],
    { z: -0.2, deep: 0.6 },
  ),
  shape(
    '#7a7f9a',
    [
      [-0.94, -0.6],
      [0.96, -0.6],
      [0.34, -1.6],
      [-0.4, -1.6],
    ],
    { z: -0.1, deep: 0.4 },
  ),
  shape(
    WHITE,
    [
      [-0.64, -1.18],
      [-0.42, -1.04],
      [-0.22, -1.22],
      [0.02, -1.02],
      [0.24, -1.2],
      [0.44, -1.06],
      [0.6, -1.2],
      [0.36, -1.64],
      [-0.42, -1.64],
    ],
    { z: 0, deep: 0.38 },
  ),
  ...(
    [
      [-0.8, 0.24],
      [0.72, 0.2],
      [0.2, 0.17],
    ] as const
  ).flatMap(([x, size]) => [
    line('#7a5230', [x, -0.02], [x, -0.24], 0.07, { z: 0.44 }),
    ball('#5fa04a', x, -0.34, size * 2.4, size, { z: 0.46, deep: 0.16 }),
  ]),
];
const taj: readonly Bit[] = [
  box('#e9e2f0', 0, -0.1, 2.1, 0.2, { r: 0.03, z: -0.4, deep: 0.8 }),
  ...both((side) => [
    box('#f6f1fa', side * 0.94, -0.76, 0.13, 1.26, { r: 0.05, z: 0.1, deep: 0.13 }),
    orb('#e3d9ee', side * 0.94, -1.46, 0.22, 0.26, 0.16),
    orb('#fff', side * 0.4, -1.26, 0.32, 0.36, 0.02),
  ]),
  box('#fff', 0, -0.66, 1.34, 0.96, { r: 0.05, z: -0.3, deep: 0.6 }),
  box('#cfc2e2', 0, -0.52, 0.42, 0.66, { r: 0.2, z: 0.28, deep: 0.05 }),
  ...both((side) => [
    box('#d9cdea', side * 0.46, -0.44, 0.2, 0.32, { r: 0.1, z: 0.28, deep: 0.05 }),
    box('#d9cdea', side * 0.46, -0.88, 0.2, 0.3, { r: 0.1, z: 0.28, deep: 0.05 }),
  ]),
  box('#f1eaf7', 0, -1.2, 0.6, 0.2, { r: 0.04, z: -0.24, deep: 0.5 }),
  orb('#fff', 0, -1.5, 0.72, 0.72, 0),
  shape(
    '#fff',
    [
      [-0.24, -1.74],
      [0.24, -1.74],
      [0, -2.04],
    ],
    { z: -0.08, deep: 0.16 },
  ),
  line('#ffce3a', [0, -1.98], [0, -2.22], 0.05, {}),
];
const wall: readonly Bit[] = [
  ball('#6fb05a', -0.6, -0.1, 1.7, 0.9, { z: -0.3, deep: 0.4 }),
  ball('#5b9c4c', 0.66, -0.06, 1.7, 1.2, { z: -0.36, deep: 0.4 }),
  shape(
    '#d3b98f',
    [
      [-1.3, -0.1],
      [-1.3, -0.56],
      [-0.42, -0.72],
      [0.4, -0.9],
      [1.34, -0.42],
      [1.34, 0],
      [0.4, -0.42],
      [-0.42, -0.24],
    ],
    { z: 0, deep: 0.34 },
  ),
  ...[-1.18, -0.94, -0.7, 0.72, 0.94, 1.16].map((x) =>
    box('#e6d2ae', x, x < 0 ? -0.68 - (x + 1.18) * 0.2 : -0.84 + (x - 0.5) * 0.54, 0.13, 0.17, {
      r: 0.02,
      z: 0.06,
      deep: 0.24,
    }),
  ),
  box('#c7a877', 0, -0.88, 0.74, 1.16, { r: 0.04, z: -0.1, deep: 0.56 }),
  box('#6f4e34', 0, -0.62, 0.22, 0.38, { r: 0.1, z: 0.44, deep: 0.05 }),
  ...both((side) =>
    box('#6f4e34', side * 0.2, -1.12, 0.12, 0.18, { r: 0.05, z: 0.44, deep: 0.05 }),
  ),
  box('#e6d2ae', 0, -1.48, 0.88, 0.12, { r: 0.02, z: -0.16, deep: 0.68 }),
  ...[-0.36, -0.12, 0.12, 0.36].map((x) =>
    box('#e6d2ae', x, -1.6, 0.13, 0.17, { r: 0.02, z: 0.3, deep: 0.2 }),
  ),
];
const COPPER = '#7cc7ae';
const COPPER_DARK = '#57a68d';
const liberty: readonly Bit[] = [
  box('#d9c49c', 0, -0.16, 0.92, 0.34, { r: 0.03, z: -0.4, deep: 0.8 }),
  box('#c7ad7c', 0, -0.44, 0.62, 0.3, { r: 0.03, z: -0.28, deep: 0.56 }),
  shape(
    COPPER,
    [
      [-0.32, -0.56],
      [0.32, -0.56],
      [0.19, -1.5],
      [-0.19, -1.5],
    ],
    { z: -0.16, deep: 0.34 },
  ),
  ...[-0.13, 0.02, 0.15].map((x) =>
    line(COPPER_DARK, [x * 0.7, -1.36], [x * 1.4, -0.64], 0.045, { z: 0.18, deep: 0.04 }),
  ),
  line(COPPER, [0.16, -1.42], [0.36, -1.98], 0.14, {}),
  line(COPPER, [-0.17, -1.36], [-0.3, -1.1], 0.14, { z: 0.08 }),
  box(COPPER_DARK, -0.3, -1.06, 0.2, 0.28, { r: 0.03, z: 0.16, deep: 0.08, turn: 12 }),
  orb('#ffb52e', 0.38, -2.2, 0.2, 0.28),
  box('#e8b54a', 0.38, -2.04, 0.2, 0.08, { r: 0.02, z: -0.08, deep: 0.18 }),
  orb(COPPER, 0, -1.68, 0.34, 0.38, 0.02),
  ...[-60, -30, 0, 30, 60].map((turn) => {
    const a = (turn * Math.PI) / 180;
    return line(
      COPPER_DARK,
      [Math.sin(a) * 0.17, -1.76 - Math.cos(a) * 0.1],
      [Math.sin(a) * 0.34, -1.78 - Math.cos(a) * 0.27],
      0.05,
      { z: 0.02 },
    );
  }),
  ...eyes(0.07, -1.68, 0.18, 0.05),
];
const machu: readonly Bit[] = [
  shape(
    '#4f8a4a',
    [
      [0.02, -0.3],
      [0.62, -2],
      [0.84, -1.9],
      [1.3, -0.2],
    ],
    { z: -0.3, deep: 0.3 },
  ),
  shape(
    '#64a258',
    [
      [-1.3, -0.3],
      [-0.86, -1.3],
      [-0.6, -1.24],
      [0.1, -0.3],
    ],
    { z: -0.3, deep: 0.3 },
  ),
  ...[0, 1, 2, 3].map((n) =>
    box(n % 2 ? '#8fca6a' : '#79b85a', -0.04, -0.12 - n * 0.2, 2.4 - n * 0.42, 0.24, {
      r: 0.05,
      z: 0.2 - n * 0.14,
      deep: 0.3,
    }),
  ),
  ...(
    [
      [-0.62, -0.62],
      [0.1, -0.84],
      [0.6, -0.56],
    ] as const
  ).flatMap(([x, y], n) => [
    box('#c9c0b0', x, y, 0.42, 0.34, { r: 0.02, z: n === 1 ? -0.1 : 0.24, deep: 0.26 }),
    shape(
      '#b3a894',
      [
        [x - 0.23, y - 0.16],
        [x + 0.23, y - 0.16],
        [x, y - 0.42],
      ],
      { z: n === 1 ? -0.08 : 0.26, deep: 0.22 },
    ),
    box('#6a5a48', x, y + 0.05, 0.12, 0.2, { r: 0.02, z: n === 1 ? 0.15 : 0.49, deep: 0.03 }),
  ]),
];

/** Ria's suitcase, with an aerial and a lamp that blinks. */
const suitcase: readonly Bit[] = [
  line('#5b3b22', [-0.34, -1.24], [-0.24, -1.44], 0.12, { deep: 0.08 }),
  line('#5b3b22', [-0.24, -1.44], [0.24, -1.44], 0.12, { deep: 0.08 }),
  line('#5b3b22', [0.24, -1.44], [0.34, -1.24], 0.12, { deep: 0.08 }),
  line('#46607f', [0.66, -1.2], [0.78, -1.86], 0.06, { deep: 0.05 }),
  orb('#ff4f4f', 0.79, -1.94, 0.26, 0.26, 0.04),
  box('#c9713f', 0, -0.66, 1.9, 1.2, { r: 0.18, z: -0.2, deep: 0.5 }),
  ...both((side) => [
    box('#8a4a26', side * 0.56, -0.66, 0.17, 1.22, { r: 0.04, z: -0.18, deep: 0.52 }),
    box('#ffd05a', side * 0.56, -0.92, 0.25, 0.18, { r: 0.04, z: 0.3, deep: 0.08 }),
    box('#5b3b22', side * 0.66, -0.04, 0.24, 0.1, { r: 0.04, z: -0.1, deep: 0.3 }),
  ]),
  ball('#6fc3e8', 0, -0.6, 0.52, 0.52, { z: 0.3, deep: 0.05 }),
  ball('#8fd06f', -0.05, -0.62, 0.26, 0.3, { z: 0.34, deep: 0.05 }),
];
/** A parcel with a ribbon. */
const parcel: readonly Bit[] = [
  box('#d9a566', 0, -0.62, 1.4, 1.2, { r: 0.08, z: -0.4, deep: 0.9 }),
  box('#e2526e', 0, -0.62, 0.24, 1.22, { r: 0.03, z: -0.41, deep: 0.93 }),
  box('#e2526e', 0, -0.62, 1.42, 0.22, { r: 0.03, z: -0.41, deep: 0.93 }),
  ...both((side) =>
    ball('#ff7f97', side * 0.27, -1.38, 0.5, 0.32, { deep: 0.14, turn: side * -24 }),
  ),
  orb('#e2526e', 0, -1.3, 0.22, 0.2, 0.06),
];

export const FIGURES: Readonly<Record<Subject, readonly Bit[]>> = {
  case: suitcase,
  parcel,
  lion,
  giraffe,
  zebra,
  gorilla,
  lemur,
  panda,
  tiger,
  orangutan,
  ibex,
  bison,
  prairiedog,
  llama,
  capybara,
  kangaroo,
  koala,
  penguin,
  polarbear,
  walrus,
  whale,
  boat,
  fox,
  camel,
  eiffel,
  bigben,
  colosseum,
  gate,
  pyramids,
  kili,
  taj,
  wall,
  liberty,
  machu,
};

// ---- Ria and her balloon ----------------------------------------------------------------------------------

const FUR = '#a3a8b0';
/** Ria, a raccoon, from the waist up: the edge of her basket at 0, 0. */
export const RIA: readonly Bit[] = [
  orb('#e2526e', 0, -0.22, 0.86, 0.72),
  ...roundEars(FUR, '#4a4f5a', 0.34, -1.22, 0.28),
  orb(FUR, 0, -0.86, 0.94, 0.78, 0.12),
  ball('#33363d', 0, -0.88, 0.86, 0.32, { z: 0.4, deep: 0.12 }),
  ...both((side) => [
    orb('#fff', side * 0.21, -0.88, 0.21, 0.23, 0.48),
    orb(INK, side * 0.2, -0.87, 0.12, 0.13, 0.58),
  ]),
  orb('#f2f4f6', 0, -0.66, 0.44, 0.3, 0.44),
  orb(INK, 0, -0.74, 0.16, 0.11, 0.6),
  ...smile(-0.6, 0.64, 0.1),
];
export const CAMERA: readonly Bit[] = [
  box('#3b3350', 0, -0.2, 0.56, 0.4, { r: 0.08, z: 0, deep: 0.2 }),
  box('#5b5276', -0.12, -0.43, 0.2, 0.1, { r: 0.03, z: 0.04, deep: 0.12 }),
  orb('#fff6d8', 0.2, -0.32, 0.1, 0.1, 0.2),
  orb('#8d86b8', 0, -0.18, 0.32, 0.32, 0.12),
  orb('#7cc7ff', 0, -0.18, 0.18, 0.18, 0.24),
];
/** The four ropes, and the ring they hang from; the middle of the basket's edge is at 0, 0. */
export const ROPES: readonly Bit[] = [
  ...both((side) => [
    line('#8a5c34', [side * 0.52, -0.02], [side * 0.56, -1.86], 0.05, { deep: 0.05, z: 0.3 }),
    line('#8a5c34', [side * 0.52, -0.02], [side * 0.56, -1.86], 0.05, { deep: 0.05, z: -0.35 }),
  ]),
  box('#e2526e', 0, -1.66, 1.14, 0.22, { r: 0.1, z: -0.45, deep: 0.9 }),
];
/** The balloon drawn flat. */
export const BALLOON: readonly Bit[] = [
  ...ROPES,
  ball('#ff7a59', 0, -3.05, 3, 3.2),
  ball('#ffe08a', 0, -3.05, 2.1, 3.2),
  ball('#4bb7d8', 0, -3.05, 0.96, 3.2),
];
/** The basket in front of Ria. */
export const BASKET: readonly Bit[] = [
  box('#b57a3c', 0, 0.36, 1.24, 0.78, { r: 0.16, z: -0.44, deep: 0.9 }),
  ...[0.22, 0.42, 0.62].map((y) =>
    line('#8f5c2a', [-0.54, y], [0.54, y], 0.05, { z: 0.44, deep: 0.05 }),
  ),
  box('#d99a58', 0, 0.02, 1.36, 0.18, { r: 0.08, z: -0.5, deep: 1.02 }),
];
