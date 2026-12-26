import { ball, type Bit, box, curve, line, shape } from '../../shared/bits/bits';

/**
 * What can be laid into the gap. Only things whose answer is beyond doubt: everything that leads is
 * metal all through, and everything that stops is dry. (Pencil lead, fruit and water do lead a
 * little, so they are not here.)
 */
export const LEADS = ['spoon', 'key', 'coin', 'nail', 'foil', 'clip', 'ring', 'fork'] as const;
export const STOPS = ['woodspoon', 'marble', 'eraser', 'brick', 'wool', 'paper', 'cork', 'button', 'feather'] as const; // prettier-ignore
export type ThingId = (typeof LEADS)[number] | (typeof STOPS)[number];
export const THINGS: readonly ThingId[] = [...LEADS, ...STOPS];
export const leads = (thing: ThingId): boolean => (LEADS as readonly ThingId[]).includes(thing);

const STEEL = '#b9c6d8';
const LIGHT = '#e4ebf4';
const DARK = '#8493ab';
const GOLD = '#f2b632';
const WOOD = '#c98f55';
const ringOf = (color: string, x: number, y: number, r: number, thick: number): readonly Bit[] =>
  Array.from({ length: 12 }, (_, n) => {
    const at = (k: number) => [x + Math.cos((k * Math.PI) / 6) * r, y + Math.sin((k * Math.PI) / 6) * r] as const; // prettier-ignore
    return line(color, at(n), at(n + 1), thick);
  });
/** Every thing lies on its side, about 12 wide and at most 9 high, with its middle at 0. */
export const THING_BITS: Readonly<Record<ThingId, readonly Bit[]>> = {
  spoon: [line(STEEL, [-6, 0], [2, 0], 1.3), ball(STEEL, 3.6, 0, 6, 4.2), ball(LIGHT, 3.8, -0.1, 4, 2.6)], // prettier-ignore
  key: [
    line(GOLD, [-1.5, 0], [6, 0], 1.4),
    line(GOLD, [5.4, 0], [5.4, 2.4], 1.3),
    line(GOLD, [3.2, 0], [3.2, 2], 1.3),
    ...ringOf(GOLD, -3.6, 0, 2.2, 1.4),
  ],
  coin: [ball('#c98a1c', 0, 0, 8.6, 8.6), ball(GOLD, 0, 0, 7, 7), shape('#ffe08a', [[0, -2.4], [0.8, -0.8], [2.4, -0.6], [1.2, 0.6], [1.5, 2.2], [0, 1.4], [-1.5, 2.2], [-1.2, 0.6], [-2.4, -0.6], [-0.8, -0.8]])], // prettier-ignore
  nail: [shape(STEEL, [[-5, -0.8], [4, -0.8], [6.4, 0], [4, 0.8], [-5, 0.8]]), box(DARK, -5.4, 0, 1.4, 4.4, { r: 0.5 })], // prettier-ignore
  foil: [
    shape(STEEL, [[-4.2, -1], [-2.8, -3.6], [0.4, -4], [3.4, -3], [4.4, 0.2], [3, 3.2], [-0.4, 4], [-3.4, 2.8]]), // prettier-ignore
    shape(LIGHT, [
      [-2.8, -3.2],
      [0.2, -3.6],
      [-0.4, -0.6],
      [-3.6, -0.6],
    ]),
    shape('#f6faff', [
      [0.6, -0.4],
      [3.2, -2.6],
      [3.8, 0.2],
      [1.6, 1.6],
    ]),
    shape(DARK, [
      [-1.6, 1],
      [0.8, 1.6],
      [-0.4, 3.6],
      [-2.8, 2.4],
    ]),
  ],
  clip: [
    line(STEEL, [-5, -2.2], [3.6, -2.2], 0.9),
    line(STEEL, [3.6, -2.2], [5.2, -0.4], 0.9),
    line(STEEL, [5.2, -0.4], [3.6, 1.6], 0.9),
    line(STEEL, [3.6, 1.6], [-3.4, 1.6], 0.9),
    line(STEEL, [-3.4, 1.6], [-4.6, 0.3], 0.9),
    line(STEEL, [-4.6, 0.3], [-3.4, -0.9], 0.9),
    line(STEEL, [-3.4, -0.9], [2.4, -0.9], 0.9),
  ],
  ring: [...ringOf(GOLD, 0, 1, 3.4, 1.5), shape('#8fe3ff', [[-1.7, -3.6], [0, -4.6], [1.7, -3.6], [0, -1.6]])], // prettier-ignore
  fork: [
    line(STEEL, [-6, 0], [1.4, 0], 1.3),
    box(STEEL, 2.2, 0, 2, 4, { r: 0.9 }),
    ...[-1.5, 0, 1.5].map((y) => line(STEEL, [2.4, y], [6, y], 0.8)),
  ],
  woodspoon: [line(WOOD, [-6, 0], [2, 0], 1.6), ball(WOOD, 3.6, 0, 6, 4.4), ball('#a87038', 3.8, 0, 3.8, 2.6)], // prettier-ignore
  marble: [ball('#4fb3e8', 0, 0, 8, 8), shape('#ffd23e', curve([[-2.8, 0.8], [0, -1.8], [2.8, 0.2], [0, 1.4]])), ball('#e9f8ff', -1.7, -2.2, 1.9, 1.3, { turn: -30 })], // prettier-ignore
  eraser: [box('#ff8fb0', 0, 0, 11, 5, { r: 1.2 }), box('#4a7fd6', 1.6, 0, 5.6, 5.4, { r: 0.4 }), box('#fff', 1.6, 0, 5.6, 1.4, { r: 0 })], // prettier-ignore
  brick: [
    ...[-3.4, 0, 3.4].map((x) => box('#c92f2f', x, -2.8, 2.2, 2, { r: 0.4 })),
    box('#e2423f', 0, 0.8, 11, 5.6, { r: 0.6 }),
    box('#f46b62', 0, -1.2, 9.6, 0.8, { r: 0.4 }),
  ],
  wool: [
    ball('#e7609c', 0, 0, 8.4, 8.4),
    line('#b83a78', [-3, -1.8], [2.2, 2.8], 0.7),
    line('#b83a78', [-1.4, -3.2], [3.4, 0.8], 0.7),
    line('#ffa3cb', [-3.4, 1.4], [1.4, -3.4], 0.7),
    line('#e7609c', [2.6, 3], [6, 3.6], 0.9),
  ],
  paper: [
    shape('#fffdf6', [
      [-5.6, 0.4],
      [6, -3.6],
      [1.4, 3.6],
      [-1, 1.6],
    ]),
    shape('#cdd8ea', [
      [-1, 1.6],
      [6, -3.6],
      [-0.8, 4],
    ]),
  ],
  cork: [box('#d9a566', 0, 0, 9, 5.6, { r: 1 }), ...[[-2.6, -1.2], [0.4, 1.2], [2.6, -0.8], [-1, 0.6]].map(([x, y]) => ball('#a8753a', x!, y!, 1, 0.8))], // prettier-ignore
  button: [
    ball('#3f9a5f', 0, 0, 8.4, 8.4),
    ball('#6cc487', 0, 0, 6.2, 6.2),
    ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, y]) => ball('#1f5f38', x!, y!, 1, 1)), // prettier-ignore
  ],
  feather: [
    shape('#8b6fe0', curve([[-4, 0.6], [-1, -2.4], [3.4, -2.6], [6, -0.8], [3.4, 1.4], [-1, 2.4]])), // prettier-ignore
    line('#f1ecff', [-6.2, 0.9], [4.6, -0.7], 0.6),
  ],
};
