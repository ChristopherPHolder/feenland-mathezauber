import { seeded } from '../../core/random';
import { ball, type Bit, box, type Corner, curve, line, shape } from '../../shared/bits/bits';
import {
  BODY,
  CLOUD,
  DOT,
  FLOWER,
  HAT,
  HEDGE,
  INK,
  LAMP,
  MOONLIGHT,
  NOX,
  WING,
} from './ball-looks';
import type { Value, Wing } from './ball-wings';

// Everything at the ball as simple shapes, one unit a cell, for the 3D world and the flat scene.

/** The right half of a pair of wings: the upper one and the lower one. */
const OUTLINE: Readonly<
  Record<Value, { readonly upper: readonly Corner[]; readonly lower: readonly Corner[] }>
> = {
  // Round as a leaf.
  0: {
    upper: curve([
      [0.02, 0.02],
      [0.08, -0.26],
      [0.27, -0.4],
      [0.44, -0.3],
      [0.43, -0.09],
      [0.24, 0.04],
    ]),
    lower: curve([
      [0.02, 0],
      [0.24, 0],
      [0.37, 0.12],
      [0.33, 0.3],
      [0.17, 0.36],
      [0.05, 0.22],
    ]),
  },
  // Sharp corners.
  1: {
    upper: [
      [0.02, 0.03],
      [0.06, -0.2],
      [0.48, -0.42],
      [0.36, -0.02],
    ],
    lower: [
      [0.02, 0],
      [0.35, 0.03],
      [0.4, 0.3],
      [0.13, 0.27],
    ],
  },
  // With long tails.
  2: {
    upper: curve([
      [0.02, 0.02],
      [0.07, -0.22],
      [0.3, -0.39],
      [0.46, -0.36],
      [0.38, -0.14],
      [0.26, 0.02],
    ]),
    lower: [
      [0.02, 0],
      [0.26, -0.02],
      [0.32, 0.12],
      [0.28, 0.24],
      [0.34, 0.47],
      [0.25, 0.48],
      [0.16, 0.29],
      [0.05, 0.22],
    ],
  },
};
/** Only what the wings look like, without their colour and dots. */
export const outlineBits = (wings: Value): readonly Bit[] =>
  [-1, 1].flatMap((side) => {
    const flip = (points: readonly Corner[]) => points.map(([x, y]): Corner => [x * side, y]);
    return [
      shape(BODY.back, flip(OUTLINE[wings].lower), { deep: 0.02 }),
      shape(BODY.light, flip(OUTLINE[wings].upper), { z: 0.01, deep: 0.02 }),
    ];
  });
/** Where the dots are on a wing. */
const DOTS: readonly (readonly Corner[])[] = [
  [[0.25, -0.18]],
  [
    [0.17, -0.14],
    [0.32, -0.24],
  ],
  [
    [0.15, -0.12],
    [0.32, -0.26],
    [0.22, 0.14],
  ],
];
/** One pair of wings on one side: `side` 1 is the right, -1 the left. */
export function wingBits([color, wings, dots]: Wing, side: 1 | -1 = 1): readonly Bit[] {
  const { upper, lower } = OUTLINE[wings];
  const { main, deep } = WING[color];
  const flip = (points: readonly Corner[]) => points.map(([x, y]): Corner => [x * side, y]);
  return [
    shape(deep, flip(lower), { z: 0.01, deep: 0.03 }),
    shape(main, flip(upper), { z: 0.03, deep: 0.03 }),
    ...DOTS[dots]!.map(([x, y]) => ball(DOT, x * side, y, 0.105, 0.105, { z: 0.05, deep: 0.03 })),
  ];
}
export const bodyBits: readonly Bit[] = [
  ball(BODY.back, 0, 0.03, 0.1, 0.44, { deep: 0.08 }),
  ball(BODY.light, 0, -0.2, 0.12, 0.13, { z: 0.02, deep: 0.08 }),
  ...[-1, 1].flatMap((side) => [
    line(BODY.back, [side * 0.02, -0.25], [side * 0.12, -0.42], 0.022, { deep: 0.05 }),
    ball(BODY.back, side * 0.12, -0.42, 0.05, 0.05, { deep: 0.05 }),
    ball(INK, side * 0.03, -0.215, 0.028, 0.034, { z: 0.08, deep: 0.03 }),
  ]),
];
/** What they wear to the ball: nothing, a hat or a crown. */
export const hatBits = ([, , , hat]: Wing): readonly Bit[] => {
  if (hat === 1)
    return [
      box(HAT.felt, 0, -0.29, 0.34, 0.055, { r: 0.027, z: 0.03, deep: 0.12 }),
      box(HAT.felt, 0, -0.4, 0.21, 0.21, { r: 0.03, z: 0.04, deep: 0.1 }),
      box(HAT.band, 0, -0.335, 0.215, 0.05, { r: 0.01, z: 0.06, deep: 0.1 }),
    ];
  if (hat === 2)
    return [
      shape(
        HAT.gold,
        [
          [-0.14, -0.26],
          [-0.18, -0.47],
          [-0.08, -0.37],
          [0, -0.5],
          [0.08, -0.37],
          [0.18, -0.47],
          [0.14, -0.26],
        ],
        { z: 0.04, deep: 0.1 },
      ),
      ball(HAT.gem, 0, -0.32, 0.065, 0.065, { z: 0.13, deep: 0.03 }),
    ];
  return [];
};
export const wholeBits = (wing: Wing): readonly Bit[] => [
  ...wingBits(wing, -1),
  ...wingBits(wing, 1),
  ...bodyBits,
  ...hatBits(wing),
];

// ---- The garden ------------------------------------------------------------------------------------------

/** A moonflower: pale, so that every butterfly on it is easy to see. */
export const flowerBits: readonly Bit[] = [
  ...Array.from({ length: 8 }, (_, n) => {
    const a = (n * Math.PI) / 4;
    return ball(
      n % 2 ? FLOWER.shade : FLOWER.petal,
      Math.cos(a) * 0.28,
      Math.sin(a) * 0.26,
      0.4,
      0.38,
      {
        z: n % 2 ? 0 : 0.01,
        deep: 0.05,
      },
    );
  }),
  ball(FLOWER.petal, 0, 0, 0.56, 0.54, { z: 0.02, deep: 0.06 }),
];
/** The hedge behind the flowers: heaps of dark leaves along its upper edge, four units wide. */
export const hedgeBits: readonly Bit[] = [
  ...Array.from({ length: 11 }, (_, n) =>
    ball(n % 3 ? HEDGE.back : HEDGE.dark, -2.2 + n * 0.44, 0.1 - ((n * 7) % 4) * 0.07, 0.86, 0.72, {
      z: -0.1,
      deep: 0.12,
    }),
  ),
  // And in front of them more leaves, down to where the garden begins.
  ...Array.from({ length: 9 }, (_, n) =>
    ball(n % 2 ? HEDGE.back : HEDGE.front, -2 + n * 0.5, 0.42 + ((n * 5) % 3) * 0.08, 0.8, 0.62, {
      z: 0.05,
      deep: 0.08,
    }),
  ),
];
export const leavesBits: readonly Bit[] = Array.from({ length: 26 }, (_, n) => {
  const x = -2 + ((n * 17) % 26) * 0.16;
  const y = 0.3 + ((n * 11) % 26) * 0.14;
  return ball(n % 2 ? HEDGE.front : HEDGE.leaf, x, y, 0.24, 0.12, {
    deep: 0.02,
    turn: (n * 47) % 180,
  });
});
/** The moon, one unit wide from the middle to the rim. */
export const moonBits: readonly Bit[] = [
  ball(MOONLIGHT.rim, 0, 0, 2, 2, { deep: 0.02 }),
  ball(MOONLIGHT.face, 0, 0, 1.9, 1.9, { z: 0.01, deep: 0.02 }),
  ball(MOONLIGHT.rim, -0.5, 0.58, 0.3, 0.26, { z: 0.02, deep: 0.02 }),
  ball(MOONLIGHT.rim, 0.42, -0.62, 0.36, 0.3, { z: 0.02, deep: 0.02 }),
  ball(MOONLIGHT.rim, 0.12, 0.72, 0.18, 0.15, { z: 0.02, deep: 0.02 }),
];
/** A free place on the dance floor. */
export const spotBits: readonly Bit[] = Array.from({ length: 12 }, (_, n) => {
  const a = (n * Math.PI) / 6;
  return ball('#c9a94f', Math.cos(a) * 0.4, Math.sin(a) * 0.4, 0.07, 0.07, { deep: 0.02 });
});
/** So big that the whole moon fits behind it. Its front is at 0, the rest lies to the left. */
export const cloudBits: readonly Bit[] = [
  ...(
    [
      [CLOUD.rim, 0.12, 0],
      [CLOUD.body, 0, 0.02],
    ] as const
  ).flatMap(([color, more, z]) => [
    box(color, -2.3, 0, 3.1 + more, 3 + more, { r: 1, z, deep: 0.02 }),
    ...(
      [
        [-0.62, -1.05, 1.5],
        [-0.5, 0, 1.6],
        [-0.62, 1.05, 1.5],
        [-1.5, -1.45, 1.5],
        [-1.5, 1.45, 1.5],
        [-2.6, -1.6, 1.6],
        [-2.6, 1.6, 1.6],
        [-3.8, -1, 1.7],
        [-4, 0.3, 1.8],
        [-3.7, 1.2, 1.6],
      ] as const
    ).map(([x, y, size]) => ball(color, x, y, size + more, size + more, { z, deep: 0.02 })),
  ]),
  // Lighter where the moon shines on it.
  ...(
    [
      [-0.72, -1.12, 1.05],
      [-0.58, 0.02, 1.15],
      [-1.75, -0.5, 1.4],
      [-1.6, 1.15, 1.1],
      [-3, -0.9, 1.3],
      [-3.1, 0.7, 1.5],
    ] as const
  ).map(([x, y, size]) => ball(CLOUD.puff, x, y, size, size * 0.86, { z: 0.04, deep: 0.02 })),
];
/** A paper lantern on the string: for me, for Nox, or not lit yet. */
export const lampBits = (color: string): readonly Bit[] => [
  line(LAMP.string, [0, -0.2], [0, -0.1], 0.02, { deep: 0.03 }),
  ball(color, 0, 0.02, 0.22, 0.25, { deep: 0.09 }),
  box(INK, 0, -0.1, 0.1, 0.04, { r: 0.015, z: 0.05, deep: 0.05 }),
  box(INK, 0, 0.14, 0.08, 0.035, { r: 0.015, z: 0.05, deep: 0.05 }),
];

// ---- Nox --------------------------------------------------------------------------------------------------

/** Nox, an owl moth: the wings of one side. Its rings look like the eyes of an owl. */
export const noxWing = (side: 1 | -1): readonly Bit[] => {
  const flip = (points: readonly Corner[]) => points.map(([x, y]): Corner => [x * side, y]);
  return [
    shape(
      NOX.wingDark,
      flip(
        curve([
          [0.02, 0.02],
          [0.3, 0.02],
          [0.45, 0.2],
          [0.3, 0.42],
          [0.08, 0.3],
        ]),
      ),
      { deep: 0.03 },
    ),
    shape(
      NOX.wing,
      flip(
        curve([
          [0.02, 0.06],
          [0.06, -0.24],
          [0.42, -0.36],
          [0.62, -0.2],
          [0.42, 0.06],
        ]),
      ),
      { z: 0.02, deep: 0.03 },
    ),
    ball(NOX.ring, side * 0.34, -0.13, 0.2, 0.2, { z: 0.04, deep: 0.03 }),
    ball(INK, side * 0.34, -0.13, 0.12, 0.12, { z: 0.06, deep: 0.03 }),
    ball('#ffffff', side * 0.36, -0.16, 0.04, 0.04, { z: 0.08, deep: 0.02 }),
  ];
};
export const noxBody = (asleep = false): readonly Bit[] => [
  ball(NOX.body, 0, 0.08, 0.24, 0.52, { z: 0.02, deep: 0.13 }),
  ball(NOX.face, 0, -0.2, 0.3, 0.26, { z: 0.05, deep: 0.13 }),
  ...[-1, 1].flatMap((side) => [
    line(NOX.body, [side * 0.05, -0.3], [side * 0.17, -0.46], 0.035, { z: 0.04, deep: 0.05 }),
    line(NOX.body, [side * 0.1, -0.38], [side * 0.19, -0.37], 0.025, { z: 0.04, deep: 0.05 }),
    ...(asleep
      ? [line(INK, [side * 0.1, -0.2], [side * 0.035, -0.19], 0.025, { z: 0.17, deep: 0.03 })]
      : [
          ball(INK, side * 0.066, -0.21, 0.065, 0.085, { z: 0.15, deep: 0.04 }),
          ball('#ffffff', side * 0.058, -0.23, 0.024, 0.026, { z: 0.18, deep: 0.02 }),
        ]),
  ]),
  ball(NOX.wingDark, 0, -0.13, 0.07, 0.04, { z: 0.17, deep: 0.03 }),
];

/** Stars around the moon, always the same ones; `wide` and `high` in cells. */
export const starBits = (wide: number, high: number): readonly Bit[] => {
  const random = seeded(12);
  return Array.from({ length: 150 }, (_, n) => {
    const r = 0.022 + (n % 4) * 0.009;
    return ball(n % 5 ? '#c9cbff' : '#fff3c4', (random() - 0.5) * wide, -random() * high, r, r, {
      deep: 0.01,
    });
  });
};
