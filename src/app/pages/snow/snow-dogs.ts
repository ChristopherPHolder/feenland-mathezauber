import { ball, type Bit, box, line, shape } from '../../shared/bits/bits';
import type { Breed } from './snow-breeds';
import { INK } from './snow-looks';

const NOSE = '#2b2430';

/**
 * A dog's face from the front, for the cards: its middle at 0, 0 and about two units wide.
 */
export function faceBits(breed: Breed): readonly Bit[] {
  const { coat, dark, light, ears, pattern, fur, eyes, brows } = breed;
  const both = (one: (side: 1 | -1) => readonly Bit[]): readonly Bit[] => [...one(-1), ...one(1)];
  const earColor = pattern === 'plain' ? coat : dark;
  const ear = both((side) => {
    if (ears === 'up' || ears === 'half')
      return [
        shape(earColor, [
          [side * 0.74, -0.2],
          [side * (ears === 'half' ? 0.84 : 0.7), -1.04],
          [side * 0.16, -0.62],
        ]),
        ears === 'half'
          ? shape(dark, [
              [side * 0.84, -1.04],
              [side * 0.98, -0.62],
              [side * 0.6, -0.78],
            ])
          : shape('#f7b9b4', [
              [side * 0.62, -0.38],
              [side * 0.62, -0.82],
              [side * 0.32, -0.6],
            ]),
      ];
    const long = ears === 'long' ? 1.12 : 0.76;
    return [
      ball(earColor, side * 0.76, -0.38 + long / 2, 0.4, long, { turn: side * -12 }),
      ...(fur === 'curly'
        ? [0, 1, 2].map((n) =>
            ball(earColor, side * (0.78 + (n % 2) * 0.06), -0.1 + n * 0.32, 0.46, 0.42),
          )
        : []),
    ];
  });
  const cheeks =
    fur === 'fluffy'
      ? both((side) => [
          ball(coat, side * 0.6, 0.3, 0.56, 0.62),
          ball(coat, side * 0.5, 0.56, 0.44, 0.4),
        ])
      : [];
  const curls =
    fur === 'curly'
      ? [
          [-0.34, -0.66],
          [0, -0.78],
          [0.34, -0.66],
          [-0.16, -0.94],
          [0.18, -0.94],
        ].map(([x, y]) => ball(coat, x!, y!, 0.48, 0.44))
      : [];
  return [
    ...(ears === 'up' || ears === 'half' ? ear : []),
    ...cheeks,
    ball(coat, 0, 0, 1.44, 1.36),
    ...curls,
    // A mask leaves a white blaze between the eyes.
    ...(pattern === 'mask'
      ? [
          ball(light, 0, 0.36, 1.14, 0.82),
          ...both((side) => [ball(light, side * 0.3, 0.02, 0.44, 0.44)]),
          shape(light, [
            [-0.1, -0.64],
            [0.1, -0.64],
            [0.2, 0.3],
            [-0.2, 0.3],
          ]),
        ]
      : []),
    ...(pattern === 'saddle' ? [ball(dark, 0, -0.42, 1.06, 0.52)] : []),
    ...(pattern === 'spots'
      ? [
          ball(dark, -0.42, -0.34, 0.2, 0.18),
          ball(dark, 0.14, -0.5, 0.15, 0.14),
          ball(dark, 0.5, 0.06, 0.16, 0.18),
          ball(dark, -0.56, 0.18, 0.13, 0.14),
          ball(dark, 0.36, -0.28, 0.11, 0.1),
        ]
      : []),
    ...(ears === 'flop' || ears === 'long' ? ear : []),
    ball(light, 0, 0.36, 0.76, 0.6),
    ...both((side) => [
      ball('#ffffff', side * 0.32, -0.06, 0.28, 0.3),
      ball(eyes ?? INK, side * 0.3, -0.05, 0.2, 0.22),
      ...(eyes ? [ball(INK, side * 0.3, -0.05, 0.1, 0.12)] : []),
      ball('#ffffff', side * 0.27, -0.1, 0.07, 0.07),
      ...(brows ? [ball(brows, side * 0.34, -0.31, 0.17, 0.12, { turn: side * 14 })] : []),
    ]),
    ball(NOSE, 0, 0.22, 0.3, 0.21),
    ball('#ffffff', -0.05, 0.17, 0.08, 0.05),
    line(NOSE, [0, 0.3], [0, 0.42], 0.045),
    line(NOSE, [0, 0.42], [-0.17, 0.49], 0.045),
    line(NOSE, [0, 0.42], [0.17, 0.49], 0.045),
    ball('#f2788c', 0, 0.58, 0.2, 0.24),
  ];
}

/** A dog from the side, looking to the right, its feet at 0, 0: the flat scene and the films. */
export interface SideDog {
  readonly body: readonly Bit[];
  readonly head: { readonly x: number; readonly y: number; readonly bits: readonly Bit[] };
  readonly tail: { readonly x: number; readonly y: number; readonly bits: readonly Bit[] };
  readonly legs: readonly {
    readonly x: number;
    readonly y: number;
    readonly bits: readonly Bit[];
  }[];
}
export function sideOf(breed: Breed, scarf: string): SideDog {
  const { coat, dark, light, ears, pattern, fur, tail, legs, long, eyes } = breed;
  const leg = 0.34 * legs;
  const back = -leg - 0.36;
  const half = 0.42 * long;
  const paw = (x: number, far: boolean) => ({
    x,
    y: -leg - 0.08,
    bits: [
      line(far ? dark : coat, [0, 0], [0, leg], 0.13),
      ball(pattern === 'plain' ? coat : light, 0.03, leg + 0.03, 0.17, 0.11),
    ],
  });
  const earColor = pattern === 'plain' ? coat : dark;
  return {
    legs: [
      paw(-half + 0.16, true),
      paw(half - 0.06, true),
      paw(-half + 0.06, false),
      paw(half - 0.16, false),
    ],
    tail: {
      x: -half - 0.02,
      y: back + 0.02,
      bits:
        tail === 'curl'
          ? [
              ball(coat, -0.06, -0.2, 0.26, 0.42, { turn: -14 }),
              ball(pattern === 'plain' ? coat : light, 0.06, -0.34, 0.28, 0.2),
            ]
          : tail === 'bush'
            ? [
                ball(coat, -0.18, -0.1, 0.46, 0.22, { turn: 32 }),
                ball(light, -0.34, -0.2, 0.18, 0.15, { turn: 32 }),
              ]
            : [line(coat, [0, 0], [-0.26, -0.22], 0.08)],
    },
    body: [
      ball(coat, 0, back + 0.18, half * 2 + 0.22, 0.46),
      ...(fur === 'fluffy' ? [ball(coat, 0, back + 0.26, half * 2, 0.42)] : []),
      ...(fur === 'curly'
        ? [-0.3, 0, 0.3].map((x) => ball(coat, x * long, back + 0.1, 0.36, 0.34))
        : []),
      ...(pattern === 'saddle' ? [ball(dark, -0.04, back + 0.08, half * 1.7, 0.28)] : []),
      ...(pattern === 'spots'
        ? [
            [-0.3, 0.1, 0.12],
            [-0.08, 0.24, 0.1],
            [0.12, 0.08, 0.13],
            [-0.2, 0.3, 0.08],
          ].map(([x, y, r]) => ball(dark, x!, back + y!, r!, r!))
        : []),
      ball(pattern === 'plain' ? coat : light, half - 0.04, back + 0.24, 0.3, 0.38),
      box(scarf, half - 0.02, back + 0.04, 0.2, 0.32, { r: 0.08, turn: -28 }),
    ],
    head: {
      x: half + 0.1,
      y: back - 0.08,
      bits: [
        ...(ears === 'up' || ears === 'half'
          ? [
              shape(earColor, [
                [-0.16, -0.2],
                [-0.1, -0.52],
                [0.06, -0.26],
              ]),
            ]
          : []),
        ball(coat, 0, -0.1, 0.46, 0.42),
        ...(pattern === 'mask' ? [ball(light, 0.08, -0.03, 0.34, 0.3)] : []),
        ball(light, 0.23, -0.02, 0.32, 0.2),
        ball(NOSE, 0.38, -0.07, 0.1, 0.09),
        ball('#ffffff', 0.09, -0.15, 0.12, 0.13),
        ball(eyes ?? INK, 0.11, -0.15, 0.08, 0.09),
        ...(ears === 'flop' || ears === 'long'
          ? [
              ball(
                earColor,
                -0.12,
                ears === 'long' ? 0.02 : -0.06,
                0.19,
                ears === 'long' ? 0.42 : 0.3,
              ),
            ]
          : []),
      ],
    },
  };
}
