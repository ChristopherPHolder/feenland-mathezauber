import { ball, type Bit, box, curve, line, shape } from '../../shared/bits/bits';

/**
 * What stands in the doll's house, drawn once for the flat scene and for the 3D house. The unit is
 * the one of the room (four of the front); (0, 0) is the middle of the floor and `y` goes down.
 */
export const LOOK = {
  night: '#2a2760',
  low: '#3a3578',
  table: '#8d5c3c',
  frame: '#fff1d6',
  frameEdge: '#d9a566',
  roof: '#d9534f',
  tile: '#b93f42',
  cellar: '#8783a8',
  stone: '#76729a',
  cellarFloor: '#5c5880',
  veil: '#120f36',
  glow: '#ffdf87',
} as const;
const INK = '#3a2a55';
const WHITE = '#fffdf6';

export interface RoomLook {
  readonly wall: string;
  readonly stripe: string;
  readonly floor: string;
  /** Against the wall on the left and on the right. */
  readonly left: readonly Bit[];
  readonly right: readonly Bit[];
}
const pot = (color: string, x: number, y: number): readonly Bit[] => [
  box(color, x, y, 1.1, 0.62, { r: 0.16, z: 0.5, deep: 0.8 }),
  box(INK, x, y - 0.36, 1.2, 0.14, { z: 0.5, deep: 0.8 }),
  ball(INK, x, y - 0.52, 0.22, 0.22, { z: 0.9, deep: 0.1 }),
];
/** A room for every lamp: kitchen, living room, bedroom, bathroom. */
export const ROOMS: readonly RoomLook[] = [
  {
    wall: '#ffe0a8',
    stripe: '#ffd48c',
    floor: '#c98a55',
    left: [
      // The stove with a pot on it.
      box('#f7fbff', -3.7, -1.35, 2.3, 2.7, { r: 0.14, deep: 1.6 }),
      box('#454a6e', -3.7, -0.95, 1.6, 1.1, { r: 0.14, z: 1.6, deep: 0.06 }),
      ...[-0.6, 0, 0.6].map((x) => ball('#e2574c', -3.7 + x, -2.2, 0.3, 0.3, { z: 1.6, deep: 0.12 })), // prettier-ignore
      ...pot('#4aa7d8', -3.7, -3.02),
    ],
    right: [
      // A cupboard with a clock over it.
      box('#5fb7a5', 3.75, -1.5, 2.2, 3, { r: 0.14, deep: 1.4 }),
      box('#479a89', 3.75, -1.5, 0.08, 2.6, { z: 1.4, deep: 0.05 }),
      ball(WHITE, 3.5, -1.5, 0.2, 0.2, { z: 1.45, deep: 0.1 }),
      ball(WHITE, 4, -1.5, 0.2, 0.2, { z: 1.45, deep: 0.1 }),
      ball('#e2574c', 3.75, -5, 1.6, 1.6, { deep: 0.1 }),
      ball(WHITE, 3.75, -5, 1.25, 1.25, { z: 0.1, deep: 0.06 }),
      line(INK, [3.75, -5], [3.75, -5.42], 0.1, { z: 0.16 }),
      line(INK, [3.75, -5], [4.05, -4.9], 0.1, { z: 0.16 }),
    ],
  },
  {
    wall: '#cbe8b8',
    stripe: '#b8dda2',
    floor: '#a9784d',
    left: [
      // An armchair.
      box('#e7609c', -3.6, -1.9, 2.6, 2.7, { r: 0.6, deep: 0.8 }),
      box('#f58cbc', -3.6, -1, 2.2, 0.8, { r: 0.3, z: 0.6, deep: 1.2 }),
      box('#d04a86', -4.75, -1.15, 0.6, 1.5, { r: 0.28, z: 0.4, deep: 1.4 }),
      box('#d04a86', -2.45, -1.15, 0.6, 1.5, { r: 0.28, z: 0.4, deep: 1.4 }),
    ],
    right: [
      // Books, and a picture of the sea.
      box('#a8713f', 3.8, -1.6, 2.2, 3.2, { r: 0.1, deep: 1.1 }),
      box('#7c4f29', 3.8, -2.4, 1.8, 1.1, { r: 0.05, z: 1.1, deep: 0.04 }),
      box('#7c4f29', 3.8, -0.95, 1.8, 1.1, { r: 0.05, z: 1.1, deep: 0.04 }),
      ...['#e2574c', '#ffc93d', '#4aa7d8', '#8b5cd6', '#5fb77a'].map((color, n) => box(color, 3.12 + n * 0.33, -2.33 + (n % 2) * 0.06, 0.27, 0.94 - (n % 2) * 0.12, { r: 0.04, z: 1.1, deep: 0.16 })), // prettier-ignore
      ...['#5fb77a', '#8b5cd6', '#e2574c', '#ffc93d'].map((color, n) => box(color, 3.12 + n * 0.33, -0.88, 0.27, 0.94, { r: 0.04, z: 1.1, deep: 0.16 })), // prettier-ignore
      box('#f2b35a', 3.8, -5, 2, 1.5, { r: 0.08, deep: 0.1 }),
      box('#9ed8f2', 3.8, -5, 1.7, 1.2, { r: 0.04, z: 0.1, deep: 0.04 }),
      box('#3f8fc4', 3.8, -4.65, 1.7, 0.5, { r: 0.04, z: 0.14, deep: 0.03 }),
      shape(WHITE, [[3.6, -4.9], [3.85, -5.45], [4.1, -4.9]], { z: 0.17, deep: 0.03 }), // prettier-ignore
    ],
  },
  {
    wall: '#dccdf6',
    stripe: '#cfbcef',
    floor: '#b98a5c',
    left: [
      // A bed.
      box('#a8713f', -4.9, -1.35, 0.4, 2.7, { r: 0.14, deep: 1.9 }),
      box(WHITE, -3.3, -0.95, 3.2, 0.7, { r: 0.24, z: 0.1, deep: 1.7 }),
      box('#5f8ee0', -2.9, -0.98, 2.4, 0.86, { r: 0.26, z: 0.05, deep: 1.85 }),
      box(WHITE, -4.3, -1.45, 0.9, 0.5, { r: 0.22, z: 0.4, deep: 1.2 }),
      box('#a8713f', -3.3, -0.45, 3.4, 0.4, { r: 0.1, deep: 1.8 }),
    ],
    right: [
      // A chest with a small star on it.
      box('#f58c5a', 3.8, -0.95, 2, 1.9, { r: 0.14, deep: 1.3 }),
      ...[-1.4, -0.75].map((y) => box('#d86d3c', 3.8, y - 0.1, 1.6, 0.06, { r: 0.02, z: 1.3, deep: 0.04 })), // prettier-ignore
      ball('#ffc93d', 3.8, -2.75, 1.5, 1.5, { z: 0.4, deep: 0.5 }),
      ball(INK, 3.5, -2.85, 0.16, 0.2, { z: 0.85, deep: 0.06 }),
      ball(INK, 4.1, -2.85, 0.16, 0.2, { z: 0.85, deep: 0.06 }),
      line(INK, [3.6, -2.5], [4, -2.5], 0.09, { z: 0.88 }),
    ],
  },
  {
    wall: '#bfe4f5',
    stripe: '#a8d7ed',
    floor: '#dfe8ee',
    left: [
      // A bathtub full of foam.
      box(WHITE, -3.5, -1.25, 3, 1.5, { r: 0.7, z: 0.2, deep: 1.6 }),
      box('#d5e6ee', -3.5, -1.95, 3.3, 0.3, { r: 0.14, z: 0.1, deep: 1.8 }),
      ...[[-4.4, -2.3, 0.9], [-3.6, -2.45, 1.1], [-2.8, -2.25, 0.8]].map(([x, y, r]) => ball('#e9fbff', x!, y!, r!, r! * 0.8, { z: 0.8, deep: 0.5 })), // prettier-ignore
      ball('#f2b35a', -4.4, -0.35, 0.5, 0.5, { z: 1, deep: 0.3 }),
      ball('#f2b35a', -2.6, -0.35, 0.5, 0.5, { z: 1, deep: 0.3 }),
    ],
    right: [
      // A basin with a mirror.
      ball('#f2b35a', 3.8, -4.9, 1.9, 2.1, { deep: 0.08 }),
      ball('#e6f7ff', 3.8, -4.9, 1.55, 1.75, { z: 0.08, deep: 0.05 }),
      box(WHITE, 3.8, -2.55, 2, 0.8, { r: 0.34, z: 0.2, deep: 1.1 }),
      box('#d5e6ee', 3.8, -1.1, 0.7, 2.2, { r: 0.2, z: 0.3, deep: 0.6 }),
      line('#9fb4c4', [3.8, -2.95], [3.8, -3.4], 0.18, { z: 0.5 }),
      line('#9fb4c4', [3.8, -3.4], [3.8, -3.3], 0.18, { z: 0.9 }),
    ],
  },
];

// ---- Who lives there ---------------------------------------------------------------------------------------

export type Face = 'glad' | 'shut' | 'cross';
/** Where the eyes are, for the ones that blink in the dark. */
export const EYES = { x: 0.42, y: -2.5 } as const;
const face = (which: Face, beak = false): readonly Bit[] => {
  const eyes = [-EYES.x, EYES.x].flatMap((x) =>
    which === 'glad'
      ? [
          ball(INK, x, EYES.y, 0.28, 0.36, { z: 1.12, deep: 0.08 }),
          ball(WHITE, x + 0.05, EYES.y - 0.09, 0.1, 0.12, { z: 1.2, deep: 0.04 }),
        ]
      : [line(INK, [x - 0.17, EYES.y], [x + 0.17, EYES.y], 0.1, { z: 1.12 })],
  );
  const brows =
    which === 'cross'
      ? [
          line(INK, [-0.68, -2.95], [-0.24, -2.76], 0.12, { z: 1.12 }),
          line(INK, [0.68, -2.95], [0.24, -2.76], 0.12, { z: 1.12 }),
        ]
      : [];
  const mouth =
    which === 'glad'
      ? shape('#a53a4a', curve([[-0.3, -1.99], [0, -1.94], [0.3, -1.99], [0, -1.66]]), { z: 1.13, deep: 0.05 }) // prettier-ignore
      : line(INK, [-0.18, -1.84], [0.18, -1.84], 0.08, { z: 1.12 });
  return beak ? [...eyes, ...brows] : [...eyes, ...brows, mouth];
};
interface Look {
  readonly fur: string;
  readonly light: string;
  readonly coat: string;
  /** Behind the head, and on it. */
  readonly ears: readonly Bit[];
  readonly nose: readonly Bit[];
}
const muzzle = (light: string, nose: string): readonly Bit[] => [
  ball(light, 0, -1.98, 0.95, 0.66, { z: 0.86, deep: 0.3 }),
  ball(nose, 0, -2.14, 0.32, 0.22, { z: 1.14, deep: 0.08 }),
];
const LOOKS: readonly Look[] = [
  {
    fur: '#f59a3f',
    light: '#ffe6c4',
    coat: '#4aa7d8',
    ears: [
      ...[-1, 1].flatMap((by) => [
        shape('#f59a3f', [[by * 1.05, -2.7], [by * 1.02, -4.1], [by * 0.12, -3.3]], { z: 0.2, deep: 0.3 }), // prettier-ignore
        shape('#ffc3a0', [[by * 0.9, -3], [by * 0.9, -3.75], [by * 0.42, -3.35]], { z: 0.5, deep: 0.04 }), // prettier-ignore
      ]),
    ],
    nose: [
      ...muzzle('#ffe6c4', '#e7609c'),
      ...[-1, 1].flatMap((by) => [-2.12, -1.9].map((y) => line(WHITE, [by * 0.6, y], [by * 1.35, y + (y + 2) * 0.6], 0.05, { z: 1.06 }))), // prettier-ignore
    ],
  },
  {
    fur: '#a96b3c',
    light: '#e9c094',
    coat: '#e2574c',
    ears: [-0.82, 0.82].flatMap((x) => [
      ball('#a96b3c', x, -3.36, 0.8, 0.8, { z: 0.3, deep: 0.2 }),
      ball('#e9c094', x, -3.34, 0.42, 0.42, { z: 0.48, deep: 0.06 }),
    ]),
    nose: muzzle('#e9c094', INK),
  },
  {
    fur: '#f6eef8',
    light: WHITE,
    coat: '#5fb77a',
    ears: [-0.5, 0.5].flatMap((x) => [
      ball('#f6eef8', x, -4, 0.62, 1.9, { z: 0.3, deep: 0.2, turn: x * 16 }),
      ball('#f7b3cd', x, -3.95, 0.3, 1.35, { z: 0.48, deep: 0.05, turn: x * 16 }),
    ]),
    nose: [
      ...muzzle(WHITE, '#e7609c'),
      box(WHITE, 0, -1.7, 0.26, 0.24, { r: 0.05, z: 1.1, deep: 0.05 }),
    ],
  },
  {
    fur: '#ffd23e',
    light: '#ffe98f',
    coat: '#8b5cd6',
    ears: [
      ball('#ffd23e', 0, -3.6, 0.3, 0.7, { z: 0.4, deep: 0.12, turn: -18 }),
      ball('#ffd23e', 0.2, -3.55, 0.26, 0.6, { z: 0.4, deep: 0.12, turn: 24 }),
    ],
    nose: [
      ball('#f58c2a', 0, -2.02, 1.05, 0.42, { z: 1, deep: 0.36 }),
      line('#c96a14', [-0.42, -2.02], [0.42, -2.02], 0.06, { z: 1.32 }),
    ],
  },
];
/** Somebody small in a nightgown: the one who lives in room `n`. */
export function residentBits(n: number, which: Face): readonly Bit[] {
  const { fur, coat, ears, nose } = LOOKS[(n - 1) % LOOKS.length]!;
  return [
    ...ears,
    ball(fur, -0.5, -0.12, 0.66, 0.34, { z: 0.6, deep: 0.3 }),
    ball(fur, 0.5, -0.12, 0.66, 0.34, { z: 0.6, deep: 0.3 }),
    ball(fur, -1.02, -1.05, 0.5, 0.7, { z: 0.6, deep: 0.26, turn: 28 }),
    ball(fur, 1.02, -1.05, 0.5, 0.7, { z: 0.6, deep: 0.26, turn: -28 }),
    shape(coat, curve([[-0.6, -1.7], [0.6, -1.7], [1.05, -0.3], [0, -0.12], [-1.05, -0.3]]), { z: 0.2, deep: 0.7 }), // prettier-ignore
    ball(WHITE, 0, -1.02, 0.2, 0.2, { z: 0.88, deep: 0.08 }),
    ball(WHITE, 0, -0.6, 0.2, 0.2, { z: 0.88, deep: 0.08 }),
    ball(fur, 0, -2.45, 2.2, 2, { z: 0.5, deep: 0.62 }),
    ...nose,
    ...face(which, nose.length === 2),
  ];
}
/** Watti, the mouse with the hard hat, looks out of the round window in the roof. */
export const wattiBits = (which: Face): readonly Bit[] => [
  ...[-1.05, 1.05].flatMap((x) => [
    ball('#a9a7c8', x, -3.3, 1.15, 1.15, { z: 0.2, deep: 0.16 }),
    ball('#f7b3cd', x, -3.28, 0.7, 0.7, { z: 0.34, deep: 0.05 }),
  ]),
  ball('#a9a7c8', 0, -2.45, 2.1, 1.9, { z: 0.5, deep: 0.5 }),
  ball('#f3effc', 0, -1.95, 1, 0.66, { z: 0.86, deep: 0.22 }),
  ball('#e7609c', 0, -2.1, 0.34, 0.26, { z: 1.08, deep: 0.1 }),
  ball('#ffc93d', 0, -3.2, 1.9, 0.95, { z: 0.6, deep: 0.55 }),
  box('#f2b01c', 0, -2.98, 2.3, 0.24, { r: 0.12, z: 0.7, deep: 0.7 }),
  ball('#fff3b8', 0, -3.32, 0.5, 0.5, { z: 1.12, deep: 0.12 }),
  ...face(which),
];
/** Behind the round window it is light when everything is right. */
export const ATTIC = { r: 1.62, y: -6 / 4 } as const;
