import { ball, type Bit, box, type Corner, curve, line, shape } from '../../shared/bits/bits';
import { CLOTH, INK, LAMP, type Look, MOUTH, PLATE, WALL } from './picky-looks';

// The dining room and its guests as simple shapes, for the 3D world, the flat scene and the desk.

// ---- A monster -------------------------------------------------------------------------------------------
// It stands behind the table: 0, 0 is its middle at the edge of the table, and it is two units high.

const SIDES = [-1, 1] as const;

/** Everything of a monster that is always the same: what is on its head, its body and its arms. */
export function bodyBits({ fur, deep, belly, top }: Look): readonly Bit[] {
  const above: readonly Bit[] = {
    horns: SIDES.flatMap((side) => [
      shape(
        '#fff3d6',
        curve([
          [side * 0.28, -1.62],
          [side * 0.62, -1.5],
          [side * 0.8, -2.06],
        ]),
        { z: -0.05, deep: 0.12 },
      ),
      line('#e3c48d', [side * 0.42, -1.72], [side * 0.62, -1.64], 0.05, { z: 0, deep: 0.1 }),
      line('#e3c48d', [side * 0.55, -1.86], [side * 0.7, -1.8], 0.04, { z: 0, deep: 0.1 }),
    ]),
    ears: SIDES.flatMap((side) => [
      ball(fur, side * 0.42, -1.86, 0.36, 0.8, { turn: side * 14, z: -0.1, deep: 0.14 }),
      ball(belly, side * 0.43, -1.84, 0.18, 0.52, { turn: side * 14, z: 0, deep: 0.08 }),
    ]),
    spikes: [-2, -1, 0, 1, 2].map((n) =>
      shape(
        deep,
        [
          [n * 0.3 - 0.17, -1.72 + Math.abs(n) * 0.13],
          [n * 0.3 + 0.17, -1.72 + Math.abs(n) * 0.13],
          [n * 0.36, -2.12 + n * n * 0.07],
        ],
        { z: -0.08, deep: 0.14 },
      ),
    ),
    tuft: [-2, -1, 0, 1, 2].map((n) =>
      ball(n % 2 ? deep : fur, n * 0.12, -1.94 + Math.abs(n) * 0.05, 0.16, 0.5, {
        turn: n * 20,
        z: -0.05 + (n % 2) * 0.03,
        deep: 0.1,
      }),
    ),
    stalks: SIDES.flatMap((side) => [
      line(fur, [side * 0.34, -1.5], [side * 0.44, -1.92], 0.16, { z: 0, deep: 0.12 }),
      ball(fur, side * 0.45, -2, 0.5, 0.48, { z: 0.02, deep: 0.2 }),
    ]),
  }[top];
  return [
    ...above,
    ball(fur, 0, -0.82, 1.76, 1.98, { z: -0.1, deep: 0.55 }),
    // Tufts of fur down both sides.
    ...SIDES.flatMap((side) =>
      [0, 1, 2, 3].map((n) =>
        ball(fur, side * (0.83 + (n === 1 || n === 2 ? 0.05 : 0)), -1.12 + n * 0.3, 0.26, 0.2, {
          turn: side * (30 + n * 12),
          z: -0.1,
          deep: 0.16,
        }),
      ),
    ),
    ball(belly, 0, -0.18, 1.16, 1, { z: 0.24, deep: 0.27 }),
    ...[
      [-0.56, -1.3, 0.2],
      [0.62, -1.12, 0.15],
      [0.5, -1.38, 0.11],
    ].map(([x, y, w]) => ball(deep, x!, y!, w!, w! * 0.9, { z: 0.24, deep: 0.1 })),
  ];
}
/** The arms, with the hands on the table. */
export const handBits = ({ fur, deep }: Look): readonly Bit[] =>
  SIDES.flatMap((side) => [
    ball(fur, side * 0.86, -0.18, 0.34, 0.66, { turn: side * -16, z: 0.24, deep: 0.17 }),
    ball(fur, side * 0.76, 0.08, 0.42, 0.28, { z: 0.36, deep: 0.16 }),
    ...[-1, 0, 1].map((n) =>
      ball(deep, side * 0.76 + n * 0.12, 0.17, 0.11, 0.12, { z: 0.44, deep: 0.08 }),
    ),
  ]);

const eyesAt = ({ eyes, top }: Look): readonly (readonly [x: number, y: number, w: number])[] =>
  top === 'stalks'
    ? [
        [-0.45, -2, 0.36],
        [0.45, -2, 0.36],
      ]
    : eyes === 1
      ? [[0, -1.28, 0.56]]
      : eyes === 2
        ? [
            [-0.27, -1.28, 0.4],
            [0.27, -1.28, 0.4],
          ]
        : [
            [-0.42, -1.22, 0.31],
            [0, -1.38, 0.38],
            [0.42, -1.22, 0.31],
          ];
export type Gaze = 'open' | 'shut' | 'glad';
const EYE = 0.44;
/** The white of the eyes, or the eyes when they are shut. */
export const eyeBits = (look: Look, gaze: Gaze): readonly Bit[] =>
  eyesAt(look).flatMap(([x, y, w]): readonly Bit[] => {
    const z = look.top === 'stalks' ? 0.14 : 0.3;
    if (gaze === 'open')
      return [
        ball('#ffffff', x, y, w, w, { z, deep: 0.17 }),
        ball('#ffffff', x, y, w * 0.94, w * 0.94, { z: z + 0.02, deep: 0.17 }),
      ];
    const bow = gaze === 'glad' ? -1 : 1;
    const half = w * 0.4;
    return [
      line(INK, [x - half, y - bow * 0.02], [x, y + bow * w * 0.22], 0.06, {
        z: z + 0.1,
        deep: 0.1,
      }),
      line(INK, [x, y + bow * w * 0.22], [x + half, y - bow * 0.02], 0.06, {
        z: z + 0.1,
        deep: 0.1,
      }),
    ];
  });
/** The pupils: they follow what is going on. */
export const pupilBits = (look: Look): readonly Bit[] =>
  eyesAt(look).flatMap(([x, y, w]) => {
    const z = (look.top === 'stalks' ? 0.14 : 0.3) + 0.15;
    return [
      ball(INK, x, y + 0.02, w * EYE, w * EYE * 1.12, { z, deep: 0.05 }),
      ball('#ffffff', x + w * 0.08, y - w * 0.08, w * 0.15, w * 0.15, { z: z + 0.045, deep: 0.02 }),
    ];
  });

/** smile: waits. open: here it comes. chew: that was good. bah: that was not. */
export type Mouth = 'smile' | 'open' | 'chew' | 'bah';
const M = { y: -0.76, z: 0.4 } as const;
const tooth = (x: number, y: number, down: boolean, w = 0.12): Bit =>
  shape(
    MOUTH.tooth,
    [
      [x - w / 2, y],
      [x + w / 2, y],
      [x, y + (down ? 0.13 : -0.12)],
    ],
    { z: M.z + 0.08, deep: 0.03 },
  );
export function mouthBits(mouth: Mouth): readonly Bit[] {
  const { y, z } = M;
  switch (mouth) {
    case 'smile':
      return [
        ...[-2, -1, 0, 1].map((n) =>
          line(
            INK,
            [n * 0.15, y + 0.08 - n * n * 0.028],
            [(n + 1) * 0.15, y + 0.08 - (n + 1) ** 2 * 0.028],
            0.055,
            { z, deep: 0.1 },
          ),
        ),
        tooth(-0.14, y + 0.06, true, 0.1),
      ];
    case 'open':
      return [
        ball(INK, 0, y + 0.05, 0.94, 0.76, { z, deep: 0.06 }),
        ball(MOUTH.dark, 0, y + 0.05, 0.84, 0.66, { z: z + 0.02, deep: 0.06 }),
        ball(MOUTH.tongue, 0, y + 0.22, 0.5, 0.26, { z: z + 0.04, deep: 0.06 }),
        ...[-0.24, -0.08, 0.08, 0.24].map((x) => tooth(x, y - 0.25 + x * x * 0.8, true)),
        ...[-0.2, 0.2].map((x) => tooth(x, y + 0.34 - x * x * 1.4, false)),
      ];
    case 'chew':
      return [
        ...[-2, -1, 0, 1].map((n) =>
          line(
            INK,
            [n * 0.13, y + (n % 2 ? 0.05 : -0.01)],
            [(n + 1) * 0.13, y + (n % 2 ? -0.01 : 0.05)],
            0.055,
            {
              z,
              deep: 0.1,
            },
          ),
        ),
        ...SIDES.map((side) =>
          ball('#ff9fae', side * 0.45, y - 0.06, 0.24, 0.17, { z: z - 0.04, deep: 0.06 }),
        ),
      ];
    case 'bah':
      return [
        ball(INK, 0, y + 0.04, 0.72, 0.4, { z, deep: 0.06 }),
        ball(MOUTH.dark, 0, y + 0.04, 0.63, 0.31, { z: z + 0.02, deep: 0.06 }),
        ball(MOUTH.tongue, 0.02, y + 0.24, 0.32, 0.46, { z: z + 0.05, deep: 0.08 }),
        line('#d95a70', [0.02, y + 0.12], [0.02, y + 0.34], 0.03, { z: z + 0.11, deep: 0.04 }),
        tooth(-0.2, y - 0.09, true, 0.1),
        tooth(0.2, y - 0.09, true, 0.1),
      ];
  }
}
/** Only the face, for a plate in the desk. */
export const faceBits = (look: Look, mouth: Mouth = 'smile'): readonly Bit[] => [
  ...bodyBits(look),
  ...eyeBits(look, mouth === 'chew' ? 'glad' : mouth === 'bah' ? 'shut' : 'open'),
  ...(mouth === 'chew' || mouth === 'bah' ? [] : pupilBits(look)),
  ...mouthBits(mouth),
];

// ---- The room --------------------------------------------------------------------------------------------

/** A plate, seen from a little above. */
export const plateBits: readonly Bit[] = [
  ball(PLATE.shade, 0, 0.02, 0.96, 0.4, { deep: 0.03 }),
  ball(PLATE.rim, 0, 0, 0.94, 0.37, { z: 0.02, deep: 0.03 }),
  ball(PLATE.well, 0, 0.01, 0.66, 0.24, { z: 0.045, deep: 0.02 }),
];
/** A pattern of the table cloth, two units wide and high. */
export const clothBits: readonly Bit[] = [
  box(CLOTH.check, 0.5, 1, 0.5, 2, { r: 0, deep: 0.01 }),
  box(CLOTH.check, 1.5, 1, 0.5, 2, { r: 0, deep: 0.01 }),
  box(CLOTH.check, 1, 0.5, 2, 0.5, { r: 0, deep: 0.01 }),
  box(CLOTH.check, 1, 1.5, 2, 0.5, { r: 0, deep: 0.01 }),
  ...[0.5, 1.5].flatMap((x) =>
    [0.5, 1.5].map((y) => box(CLOTH.cross, x, y, 0.5, 0.5, { r: 0, z: 0.01, deep: 0.01 })),
  ),
];
/** The far edge of the table, two units wide. */
export const edgeBits: readonly Bit[] = [
  box(CLOTH.hemDark, 1, 0.03, 2.02, 0.2, { r: 0, deep: 0.1 }),
  box(CLOTH.hem, 1, -0.01, 2.02, 0.14, { r: 0, z: 0.05, deep: 0.08 }),
  ...[0.25, 0.75, 1.25, 1.75].map((x) =>
    ball(CLOTH.hem, x, 0.1, 0.42, 0.18, { z: 0.02, deep: 0.05 }),
  ),
];
/** Wallpaper, two units wide and six high, with the rail at its foot. */
export const wallBits: readonly Bit[] = [
  box(WALL.stripe, 0.5, -3, 0.5, 6, { r: 0, deep: 0.01 }),
  box(WALL.stripe, 1.5, -3, 0.5, 6, { r: 0, deep: 0.01 }),
  ...[0, 1, 2, 3, 4].flatMap((n) => [
    ball(WALL.high, n % 2 ? 0 : 1, -0.9 - n * 1.1, 0.16, 0.16, { z: 0.02, deep: 0.01 }),
  ]),
];
const jar = (x: number, fill: string, lid: string, h: number): readonly Bit[] => [
  box('#eef6f8', x, -h / 2 - 0.05, 0.42, h, { r: 0.09, deep: 0.14 }),
  box(fill, x, -h * 0.4 - 0.04, 0.36, h * 0.72, { r: 0.07, z: 0.06, deep: 0.11 }),
  box(lid, x, -h - 0.07, 0.36, 0.11, { r: 0.04, z: 0.02, deep: 0.13 }),
  box('#fffdf4', x, -h * 0.42, 0.22, 0.16, { r: 0.03, z: 0.13, deep: 0.05 }),
];
/** A shelf with jars; 0, 0 is the middle of the board. */
export const shelfBits: readonly Bit[] = [
  box(WALL.shelfDark, 0, 0.08, 2.5, 0.1, { r: 0.03, deep: 0.3 }),
  box(WALL.shelf, 0, 0, 2.6, 0.12, { r: 0.04, z: 0.02, deep: 0.34 }),
  ...[-1, 1].map((side) =>
    shape(
      WALL.shelfDark,
      [
        [side * 0.9, 0.1],
        [side * 0.74, 0.1],
        [side * 0.9, 0.42],
      ],
      { deep: 0.12 },
    ),
  ),
  ...jar(-0.92, '#f2a35c', '#e0605f', 0.66),
  ...jar(-0.4, '#b58be0', '#5f7fa8', 0.5),
  ...jar(0.44, '#9bcf7a', '#e0605f', 0.58),
  ...jar(0.95, '#f5c84f', '#7a5a9c', 0.44),
];
/** A lamp over the table; 0, 0 is where its light comes from. */
export const lampBits: readonly Bit[] = [
  line(LAMP.cord, [0, -8], [0, -0.42], 0.035, { deep: 0.03 }),
  shape(
    LAMP.shade,
    [
      [-0.12, -0.46],
      [0.12, -0.46],
      [0.5, 0],
      [-0.5, 0],
    ] satisfies readonly Corner[],
    { deep: 0.2 },
  ),
  box('#ffd9a0', 0, 0, 1.04, 0.07, { r: 0.03, z: 0.02, deep: 0.2 }),
  ball(LAMP.light, 0, 0.05, 0.26, 0.22, { z: 0.02, deep: 0.12 }),
];

/** The cake of the feast; 0, 0 is the middle of its plate, and it is two units high. */
export const cakeBits: readonly Bit[] = [
  ball(PLATE.shade, 0, 0.04, 2.5, 0.42, { z: -0.1, deep: 0.05 }),
  ball(PLATE.rim, 0, 0, 2.46, 0.4, { z: -0.08, deep: 0.05 }),
  box('#ffc2dc', 0, -0.36, 1.9, 0.72, { r: 0.12, deep: 0.5 }),
  box('#fffaf0', 0, -0.68, 1.96, 0.2, { r: 0.1, z: 0.02, deep: 0.5 }),
  ...[-0.8, -0.4, 0, 0.4, 0.8].map((x, n) =>
    ball('#fffaf0', x, -0.56 + (n % 2) * 0.05, 0.3, 0.34, { z: 0.44, deep: 0.1 }),
  ),
  box('#c9b0f2', 0, -1, 1.24, 0.6, { r: 0.1, deep: 0.4 }),
  box('#fffaf0', 0, -1.27, 1.3, 0.18, { r: 0.09, z: 0.02, deep: 0.4 }),
  ...[-0.45, -0.15, 0.15, 0.45].map((x, n) =>
    ball('#fffaf0', x, -1.17 + (n % 2) * 0.05, 0.24, 0.28, { z: 0.36, deep: 0.08 }),
  ),
  ...[-0.7, -0.25, 0.25, 0.7].map((x) =>
    ball('#e0605f', x, -0.2, 0.17, 0.17, { z: 0.46, deep: 0.09 }),
  ),
  ...[-0.4, 0, 0.4].flatMap((x, n) => [
    box(['#ffc21a', '#e7609c', '#5fa8d6'][n]!, x, -1.53, 0.1, 0.36, {
      r: 0.03,
      z: 0.16,
      deep: 0.08,
    }),
    ball('#ff9b2e', x, -1.8, 0.13, 0.22, { z: 0.2, deep: 0.05 }),
    ball('#fff2a8', x, -1.77, 0.07, 0.12, { z: 0.24, deep: 0.04 }),
  ]),
];
