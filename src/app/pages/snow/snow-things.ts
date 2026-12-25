import { ball, type Bit, box, line, shape } from '../../shared/bits/bits';
import type { ThingId } from './snow-field';
import { DARK_WOOD, WOOD } from './snow-looks';

/**
 * What lies under the snow, seen from above, as lists of simple shapes: from 0, 0 one square down
 * and as many to the right as the thing is long. Nothing sticks out of the snow (`z` and `deep`).
 */
const flat = { z: 0.02, deep: 0.1 };
const on = { z: 0.1, deep: 0.08 };
const THINGS: Readonly<Record<ThingId, readonly Bit[]>> = {
  mitten: [
    ball('#e03e52', 0.5, 0.4, 0.46, 0.54, flat),
    ball('#e03e52', 0.76, 0.52, 0.2, 0.34, { ...flat, turn: 34 }),
    box('#ffffff', 0.48, 0.76, 0.46, 0.2, { ...on, r: 0.09 }),
    ball('#ffd84a', 0.48, 0.4, 0.16, 0.16, on),
  ],
  hat: [
    ball('#2f8fd0', 0.5, 0.5, 0.66, 0.58, flat),
    box('#ffffff', 0.5, 0.74, 0.74, 0.2, { ...on, r: 0.1 }),
    ball('#ffd84a', 0.5, 0.2, 0.26, 0.26, on),
    line('#ffffff', [0.26, 0.5], [0.74, 0.5], 0.07, on),
  ],
  ball: [
    ball('#ff7f3f', 0.5, 0.5, 0.68, 0.68, { z: 0, deep: 0.16 }),
    line('#ffffff', [0.24, 0.36], [0.76, 0.36], 0.08, on),
    line('#ffffff', [0.24, 0.64], [0.76, 0.64], 0.08, on),
    ball('#ffd84a', 0.5, 0.5, 0.2, 0.2, on),
  ],
  boot: [
    box('#8a4a24', 0.44, 0.4, 0.34, 0.54, { ...flat, r: 0.1 }),
    box('#8a4a24', 0.56, 0.7, 0.58, 0.26, { ...flat, r: 0.13 }),
    box('#f1d9b8', 0.44, 0.18, 0.42, 0.14, { ...on, r: 0.07 }),
    box('#4f2a14', 0.56, 0.83, 0.6, 0.08, { ...on, r: 0.03 }),
    line('#ffd84a', [0.34, 0.42], [0.54, 0.48], 0.05, on),
    line('#ffd84a', [0.34, 0.54], [0.54, 0.6], 0.05, on),
  ],
  lantern: [
    line('#7a4a12', [0.36, 0.26], [0.5, 0.12], 0.06, flat),
    line('#7a4a12', [0.64, 0.26], [0.5, 0.12], 0.06, flat),
    box('#d9902a', 0.5, 0.56, 0.54, 0.6, { ...flat, r: 0.12 }),
    box('#fff2a8', 0.5, 0.56, 0.36, 0.38, { ...on, r: 0.08 }),
    ball('#ff9a3c', 0.5, 0.6, 0.14, 0.24, { z: 0.14, deep: 0.05 }),
  ],
  key: [
    ball('#f0b429', 0.32, 0.36, 0.42, 0.42, flat),
    ball('#9db6d8', 0.32, 0.36, 0.17, 0.17, { z: 0.09, deep: 0.05 }),
    line('#f0b429', [0.44, 0.48], [0.8, 0.8], 0.12, flat),
    line('#f0b429', [0.72, 0.72], [0.82, 0.6], 0.1, flat),
    line('#f0b429', [0.6, 0.62], [0.69, 0.52], 0.1, flat),
  ],
  teddy: [
    ball('#b9773c', 0.5, 0.66, 0.5, 0.48, flat),
    ball('#b9773c', 0.5, 0.32, 0.46, 0.4, on),
    ball('#b9773c', 0.3, 0.16, 0.18, 0.18, flat),
    ball('#b9773c', 0.7, 0.16, 0.18, 0.18, flat),
    ball('#f1d3a8', 0.5, 0.39, 0.22, 0.17, { z: 0.15, deep: 0.05 }),
    ball('#2a3350', 0.41, 0.28, 0.06, 0.06, { z: 0.17, deep: 0.03 }),
    ball('#2a3350', 0.59, 0.28, 0.06, 0.06, { z: 0.17, deep: 0.03 }),
    ball('#f1d3a8', 0.5, 0.68, 0.26, 0.28, on),
  ],
  flask: [
    box('#3f9676', 0.5, 0.56, 0.4, 0.66, { ...flat, r: 0.1 }),
    box('#d8dee8', 0.5, 0.2, 0.32, 0.18, { ...on, r: 0.05 }),
    box('#ffd84a', 0.5, 0.56, 0.42, 0.14, { ...on, r: 0.02 }),
  ],
  bell: [
    ball('#f0b429', 0.5, 0.46, 0.5, 0.6, flat),
    box('#f0b429', 0.5, 0.7, 0.7, 0.17, { ...on, r: 0.08 }),
    ball('#a86f10', 0.5, 0.83, 0.17, 0.16, flat),
    ball('#e03e52', 0.38, 0.17, 0.22, 0.14, { ...on, turn: 20 }),
    ball('#e03e52', 0.62, 0.17, 0.22, 0.14, { ...on, turn: -20 }),
  ],
  drum: [
    ball('#e03e52', 0.5, 0.54, 0.72, 0.62, flat),
    ball('#fff6e4', 0.5, 0.5, 0.58, 0.46, on),
    line(DARK_WOOD, [0.2, 0.2], [0.56, 0.5], 0.06, { z: 0.14, deep: 0.05 }),
    line(DARK_WOOD, [0.82, 0.22], [0.5, 0.58], 0.06, { z: 0.14, deep: 0.05 }),
  ],
  shovel: [
    line(WOOD, [0.62, 0.5], [1.78, 0.5], 0.12, flat),
    box('#4a86c9', 0.42, 0.5, 0.52, 0.56, { ...flat, r: 0.12 }),
    line('#ffffff', [0.24, 0.38], [0.24, 0.62], 0.06, on),
    line('#e03e52', [1.78, 0.34], [1.78, 0.66], 0.12, on),
  ],
  scarf: [
    box('#e03e52', 1, 0.5, 1.6, 0.42, { ...flat, r: 0.06 }),
    ...[0.42, 0.8, 1.2, 1.58].map((x) => box('#ffffff', x, 0.5, 0.13, 0.42, { ...on, r: 0.01 })),
    ...[0.34, 0.5, 0.66].flatMap((y) => [
      line('#e03e52', [0.12, y], [0.22, y], 0.06, flat),
      line('#e03e52', [1.78, y], [1.88, y], 0.06, flat),
    ]),
  ],
  sledge: [
    line('#7d4f2b', [0.2, 0.26], [2.72, 0.26], 0.09, { z: 0, deep: 0.08 }),
    line('#7d4f2b', [0.2, 0.74], [2.72, 0.74], 0.09, { z: 0, deep: 0.08 }),
    ...[0.36, 0.5, 0.64].map((y) => box(WOOD, 1.36, y, 2.06, 0.11, { ...on, r: 0.04 })),
    ...[0.5, 1.4, 2.2].map((x) => box('#e03e52', x, 0.5, 0.14, 0.58, { ...on, r: 0.03 })),
    line('#ffd84a', [2.72, 0.26], [2.86, 0.5], 0.05, on),
    line('#ffd84a', [2.72, 0.74], [2.86, 0.5], 0.05, on),
  ],
  skis: [
    ...[0.32, 0.68].flatMap((y) => [
      box('#2f8fd0', 1.44, y, 2.5, 0.2, { ...flat, r: 0.09 }),
      ball('#ffd84a', 2.72, y, 0.22, 0.2, on),
      box('#2a3350', 1.3, y, 0.42, 0.24, { ...on, r: 0.05 }),
      line('#ffffff', [0.4, y], [0.9, y], 0.05, on),
      line('#ffffff', [1.7, y], [2.4, y], 0.05, on),
    ]),
  ],
  ladder: [
    line(WOOD, [0.14, 0.26], [3.86, 0.26], 0.13, flat),
    line(WOOD, [0.14, 0.74], [3.86, 0.74], 0.13, flat),
    ...Array.from({ length: 8 }, (_, n) =>
      line('#c98a4c', [0.36 + n * 0.47, 0.26], [0.36 + n * 0.47, 0.74], 0.1, flat),
    ),
  ],
};
export const thingBits = (id: ThingId): readonly Bit[] => THINGS[id];

/** An arrow to the right, one square big: the way a dog's nose points. */
export const arrowBits = (color: string): readonly Bit[] => [
  line(color, [0.2, 0.5], [0.62, 0.5], 0.16, flat),
  shape(
    color,
    [
      [0.52, 0.22],
      [0.86, 0.5],
      [0.52, 0.78],
    ],
    flat,
  ),
];
