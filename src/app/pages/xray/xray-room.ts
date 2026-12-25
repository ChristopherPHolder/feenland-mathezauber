import { ball, type Bit, box, curve, line, shape } from '../../shared/bits/bits';
import { ROOM } from './xray-looks';

/** What stands and hangs in the clinic, and the pictures of its loading scene. `y` goes down. */
const WHITE = '#fffdf6';

/** A window to a sunny garden. */
export const windowBits: readonly Bit[] = [
  box(WHITE, 0, 0, 4.6, 4.8, { r: 0.3, deep: 0.24 }),
  box('#9ed8f2', 0, 0, 3.9, 4.1, { r: 0.12, z: 0.2, deep: 0.05 }),
  ball('#ffe36b', 1, -1.1, 0.9, 0.9, { z: 0.24, deep: 0.05 }),
  shape(
    '#8fd08a',
    [
      [-1.95, 0.9],
      [-1.2, 0.5],
      [-0.4, 0.75],
      [0.5, 1.1],
      [1.3, 0.8],
      [1.95, 0.95],
      [1.95, 2.05],
      [-1.95, 2.05],
    ],
    { z: 0.24, deep: 0.08 },
  ),
  box(WHITE, 0, 0, 0.2, 4.2, { z: 0.3, deep: 0.16 }),
  box(WHITE, 0, 0.1, 4, 0.2, { z: 0.3, deep: 0.16 }),
  box(ROOM.wood, 0, 2.55, 5, 0.34, { z: 0.05, deep: 0.7 }),
];
export const cloudBits: readonly Bit[] = [
  ball('#ffffff', -0.4, 0, 0.8, 0.45, { z: 0.16, deep: 0.05 }),
  ball('#ffffff', 0.15, -0.12, 0.85, 0.6, { z: 0.16, deep: 0.05 }),
  ball('#ffffff', 0.6, 0.04, 0.6, 0.36, { z: 0.16, deep: 0.05 }),
];
/** Two boards with jars, plasters and a small bear. */
export const shelfBits: readonly Bit[] = [
  box(ROOM.wood, 0, 1.9, 4.6, 0.3, { deep: 1.2 }),
  box(ROOM.wood, 0, -0.5, 4.6, 0.3, { deep: 1.2 }),
  // Above: a jar of cotton wool, a red bottle and a roll of plaster.
  box('#d8f1f6', -1.4, -1.35, 1, 1.35, { r: 0.24, z: 0.2, deep: 0.8 }),
  box('#58a9a6', -1.4, -2.1, 1.05, 0.28, { r: 0.1, z: 0.2, deep: 0.84 }),
  box('#e2574c', 0, -1.3, 0.8, 1.2, { r: 0.24, z: 0.2, deep: 0.7 }),
  box(WHITE, 0, -1.2, 0.56, 0.4, { z: 0.9, deep: 0.04 }),
  box(WHITE, 0, -2.05, 0.4, 0.36, { z: 0.3, deep: 0.5 }),
  ball('#ffe2b8', 1.4, -1.2, 1.1, 1.1, { z: 0.5, deep: 0.4 }),
  ball('#c98f55', 1.4, -1.2, 0.5, 0.5, { z: 0.72, deep: 0.25 }),
  // Below: the bear with a bandage, and two books.
  ball('#b5793f', -1.2, 1.15, 1.05, 1.15, { z: 0.6, deep: 0.42 }),
  ball('#b5793f', -1.2, 0.35, 0.95, 0.85, { z: 0.65, deep: 0.42 }),
  ball('#b5793f', -1.56, 0, 0.36, 0.36, { z: 0.6, deep: 0.16 }),
  ball('#b5793f', -0.84, 0, 0.36, 0.36, { z: 0.6, deep: 0.16 }),
  ball('#f0cf9c', -1.2, 0.48, 0.4, 0.32, { z: 0.98, deep: 0.14 }),
  ball('#3a2a55', -1.38, 0.26, 0.1, 0.12, { z: 1.03, deep: 0.05 }),
  ball('#3a2a55', -1.02, 0.26, 0.1, 0.12, { z: 1.03, deep: 0.05 }),
  box(WHITE, -1.2, 0.02, 0.9, 0.2, { r: 0.08, z: 0.6, deep: 0.5 }),
  box('#8b5cd6', 0.6, 0.95, 0.42, 1.6, { z: 0.2, deep: 0.9 }),
  box('#ffc93d', 1.08, 1.05, 0.42, 1.4, { z: 0.2, deep: 0.9 }),
  box('#5fc6e8', 1.62, 1.02, 0.42, 1.5, { z: 0.2, deep: 0.9, turn: 9 }),
];
/** A chart for testing eyes, with signs that everybody can read. */
export const chartBits: readonly Bit[] = [
  box(ROOM.wood, 0, 0, 3.1, 4.5, { r: 0.16, deep: 0.16 }),
  box(WHITE, 0, 0, 2.7, 4.1, { r: 0.1, z: 0.12, deep: 0.06 }),
  ball('#e7609c', 0, -1.25, 0.95, 0.95, { z: 0.18, deep: 0.05 }),
  box('#3f8fc4', -0.62, -0.15, 0.6, 0.6, { z: 0.18, deep: 0.05 }),
  shape('#ffc21a', [[0.3, 0.15], [0.62, -0.47], [0.94, 0.15]], { z: 0.18, deep: 0.05 }), // prettier-ignore
  ...[-0.8, 0, 0.8].map((x) => ball('#8b5cd6', x, 0.72, 0.36, 0.36, { z: 0.18, deep: 0.05 })),
  ...[-0.9, -0.3, 0.3, 0.9].map((x) => box('#58a9a6', x, 1.42, 0.24, 0.24, { z: 0.18, deep: 0.05 })), // prettier-ignore
];
export const lampBits: readonly Bit[] = [
  box('#8fcfcb', 0, -2, 0.16, 4, { deep: 0.16 }),
  shape(ROOM.ring, [[-0.5, 0], [0.5, 0], [1.5, 0.9], [-1.5, 0.9]], { deep: 0.5 }), // prettier-ignore
  ball('#fff3b8', 0, 0.95, 1.3, 0.6, { z: 0.25, deep: 0.3 }),
];
export const plantBits: readonly Bit[] = [
  shape(ROOM.trim, [[-0.8, -1.3], [0.8, -1.3], [0.6, 0], [-0.6, 0]], { deep: 1 }), // prettier-ignore
  box('#e09a3c', 0, -1.3, 1.8, 0.3, { z: -0.1, deep: 1.2 }),
  ...[
    [-1.5, -3.4],
    [-0.75, -4.2],
    [0.1, -4.6],
    [0.95, -4.1],
    [1.55, -3.2],
  ].flatMap(([x, y], n) => [
    line('#4c9a52', [0, -1.4], [x!, y!], 0.12, { z: 0.3 }),
    ball(n % 2 ? '#6cb85f' : '#57a558', x!, y!, 0.95, 1.7, { z: 0.35, deep: 0.14 }),
  ]),
];

// ---- The loading scene: pictures on the front, X-ray photos on the back ------------------------------

const ORANGE = '#ff9d4d';
const SKIN = '#f2bd8f';
const GREY = '#9aa6c4';
export const BONE = '#ecf8ff';
const INK = '#3a2a55';
const FINGERS: readonly (readonly [number, number, number, number])[] = [
  [-0.75, 0.3, -1.05, -0.75],
  [-0.38, 0.05, -0.5, -1.35],
  [0, 0, 0, -1.55],
  [0.38, 0.05, 0.48, -1.3],
];
const between = ([a, b, c, d]: readonly [number, number, number, number], t: number) =>
  [a + (c - a) * t, b + (d - b) * t] as const;
/** For every card: what it shows, and what is inside. */
export const PHOTO_CARDS: readonly {
  readonly front: readonly Bit[];
  readonly back: readonly Bit[];
}[] = // prettier-ignore
  [
    {
      front: [
        shape(ORANGE, curve([[0.9, 0], [1.7, -0.85], [1.55, 0], [1.7, 0.85]]), { deep: 0.14 }), // prettier-ignore
        ball(ORANGE, -0.15, 0, 2.7, 1.6, { z: 0.05, deep: 0.22 }),
        ball('#ffd08a', 0.05, 0.3, 1.1, 0.55, { z: 0.16, deep: 0.16 }),
        ball(WHITE, -0.95, -0.2, 0.4, 0.4, { z: 0.24, deep: 0.08 }),
        ball(INK, -0.98, -0.2, 0.2, 0.2, { z: 0.3, deep: 0.05 }),
      ],
      back: [
        line(BONE, [-0.7, 0], [1.2, 0], 0.13),
        ball(BONE, -0.98, 0, 0.75, 0.85, { deep: 0.14 }),
        ball('#0d2347', -1.05, -0.12, 0.24, 0.24, { z: 0.1, deep: 0.08 }),
        ...[-0.4, -0.1, 0.2, 0.5].map((x, n) =>
          line(BONE, [x, -0.6 + n * 0.08], [x + 0.12, 0.6 - n * 0.08], 0.1),
        ),
        line(BONE, [1.2, 0], [1.62, -0.6], 0.11),
        line(BONE, [1.2, 0], [1.62, 0.6], 0.11),
      ],
    },
    {
      front: [
        box(SKIN, 0, 0.75, 1.3, 1.5, { r: 0.45, deep: 0.26 }),
        ...FINGERS.map(([a, b, c, d]) => line(SKIN, [a, b + 0.3], [c, d], 0.36, { deep: 0.26 })),
        line(SKIN, [0.45, 1], [1.2, 0.2], 0.4, { deep: 0.26 }),
      ],
      back: [
        ...FINGERS.flatMap((finger) =>
          [
            [0.02, 0.4],
            [0.5, 0.72],
            [0.82, 1],
          ].map(([from, to]) => line(BONE, between(finger, from!), between(finger, to!), 0.17)),
        ),
        line(BONE, [0.55, 0.9], [0.82, 0.62], 0.17),
        line(BONE, [0.95, 0.48], [1.2, 0.2], 0.17),
        ...FINGERS.map(([a, b]) => line(BONE, [a * 0.95, b + 0.3], [a * 0.45, 1], 0.15)),
        ...[-0.32, 0, 0.32].map((x) => ball(BONE, x, 1.32, 0.28, 0.26, { deep: 0.12 })),
      ],
    },
    {
      front: [
        shape(GREY, [[-1.15, -0.2], [-1.1, -1.4], [-0.2, -0.85]], { deep: 0.2 }), // prettier-ignore
        shape(GREY, [[1.15, -0.2], [1.1, -1.4], [0.2, -0.85]], { deep: 0.2 }), // prettier-ignore
        ball(GREY, 0, 0.1, 2.5, 2.1, { z: 0.08, deep: 0.26 }),
        ball(WHITE, 0, 0.55, 1.2, 0.75, { z: 0.22, deep: 0.16 }),
        ball('#8fd05a', -0.55, -0.08, 0.5, 0.56, { z: 0.28, deep: 0.08 }),
        ball('#8fd05a', 0.55, -0.08, 0.5, 0.56, { z: 0.28, deep: 0.08 }),
        ball(INK, -0.55, -0.08, 0.17, 0.44, { z: 0.34, deep: 0.05 }),
        ball(INK, 0.55, -0.08, 0.17, 0.44, { z: 0.34, deep: 0.05 }),
        ball('#e7609c', 0, 0.36, 0.26, 0.19, { z: 0.38, deep: 0.06 }),
      ],
      back: [
        ball(BONE, 0, -0.15, 2, 1.6, { deep: 0.2 }),
        box(BONE, 0, 0.65, 1.1, 0.7, { r: 0.25, deep: 0.2 }),
        ball('#0d2347', -0.5, 0.05, 0.6, 0.66, { z: 0.14, deep: 0.1 }),
        ball('#0d2347', 0.5, 0.05, 0.6, 0.66, { z: 0.14, deep: 0.1 }),
        ball('#0d2347', 0, 0.5, 0.2, 0.22, { z: 0.16, deep: 0.08 }),
        ...[-0.36, 0.36].map((x) => shape(BONE, [[x - 0.12, 0.95], [x + 0.12, 0.95], [x, 1.35]], { deep: 0.16 })), // prettier-ignore
        ...[-0.12, 0.12].map((x) => box(BONE, x, 1.06, 0.17, 0.2, { r: 0.05, deep: 0.16 })),
      ],
    },
  ];
/** Doctor Glim, the firefly. */
export const glimBits: readonly Bit[] = [
  ball('#d9f3f7', -0.5, -0.5, 0.75, 0.4, { deep: 0.04, turn: 30, z: -0.1 }),
  ball('#d9f3f7', 0.5, -0.5, 0.75, 0.4, { deep: 0.04, turn: -30, z: -0.1 }),
  ball('#6a4a9c', 0, 0, 0.62, 0.85, { deep: 0.3 }),
  ball('#ffe36b', 0, 0.45, 0.62, 0.66, { deep: 0.32 }),
  ball(SKIN, 0, -0.55, 0.72, 0.68, { deep: 0.34 }),
  ball(INK, -0.16, -0.55, 0.1, 0.14, { z: 0.3, deep: 0.05 }),
  ball(INK, 0.16, -0.55, 0.1, 0.14, { z: 0.3, deep: 0.05 }),
  box(WHITE, 0, -0.92, 0.6, 0.24, { r: 0.08, deep: 0.36 }),
  box('#e2574c', 0, -0.92, 0.18, 0.07, { z: 0.36, deep: 0.03 }),
];
