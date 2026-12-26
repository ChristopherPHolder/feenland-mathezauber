import { ball, type Bit, box, type Corner, curve, line, shape } from '../../shared/bits/bits';
import { OWN } from './maze-look';

/*
 * The mole, the hare and the twenty books: about four units high, standing on y = 0. Drawn flat, and
 * as toys in the 3D library.
 */

const [INK, WHITE, PINK, GOLD, PAGE] = ['#2a2140', '#ffffff', '#ff9db0', '#e2b04a', '#fff6e2'] as const; // prettier-ignore
const pair = (one: (side: 1 | -1) => readonly Bit[]): readonly Bit[] => [...one(-1), ...one(1)];
const smile = (wide: number, y: number, z: number, x = 0): readonly Bit[] => {
  const at = (t: number): Corner => [x + wide * t, y - wide * 0.5 * t * t];
  return [-1, -0.5, 0, 0.5].map((t) => line(INK, at(t), at(t + 0.5), 0.1, { z, deep: 0.08 }));
};
const loop = (color: string, x: number, y: number, r: number, thick: number, z: number) =>
  Array.from({ length: 12 }, (_, n) => {
    const at = (k: number): Corner => [x + Math.cos((k / 12) * Math.PI * 2) * r, y + Math.sin((k / 12) * Math.PI * 2) * r]; // prettier-ignore
    return line(color, at(n), at(n + 1), thick, { z, deep: 0.08 });
  });

/** The librarian: velvety, short-sighted and never without a scarf. */
export const moleBits = (): readonly Bit[] => [
  ball('#5b5a7a', 0, -1.2, 2.5, 2.4, { deep: 0.85 }),
  ball('#8b8aa8', 0, -1.05, 1.6, 1.7, { z: 0.3, deep: 0.68 }),
  ...pair((side) => [
    ball(PINK, side * 0.62, -0.18, 0.9, 0.4, { z: 0.5, deep: 0.5 }),
    ball(PINK, side * 1.12, -1.25, 0.72, 0.66, { z: 0.6, deep: 0.36 }),
    ...[-0.16, 0.02, 0.2].map((d) => line(WHITE, [side * (1.12 + d), -1.05], [side * (1.14 + d), -0.86], 0.1, { z: 0.9, deep: 0.1 })), // prettier-ignore
  ]),
  ball('#5b5a7a', 0, -2.75, 2.4, 2.1, { z: 0.1, deep: 0.88 }),
  box(OWN[0], 0, -1.95, 2.2, 0.46, { r: 0.22, z: 0.2, deep: 0.8 }),
  box(OWN[0], 0.7, -1.45, 0.42, 0.95, { r: 0.12, z: 0.9, deep: 0.14, turn: -10 }),
  ball('#a5a3c0', 0, -2.45, 1.35, 1, { z: 0.55, deep: 0.58 }),
  ball(PINK, 0, -2.75, 0.52, 0.42, { z: 1.08, deep: 0.16 }),
  ...pair((side) => [
    ball(WHITE, side * 0.52, -3.1, 0.6, 0.6, { z: 0.8, deep: 0.1 }),
    ball(INK, side * 0.48, -3.08, 0.32, 0.36, { z: 0.88, deep: 0.08 }),
    ball(WHITE, side * 0.48 + 0.07, -3.16, 0.12, 0.12, { z: 0.96, deep: 0.05 }),
    ...loop(GOLD, side * 0.52, -3.1, 0.42, 0.11, 0.94),
  ]),
  line(GOLD, [-0.12, -3.14], [0.12, -3.14], 0.11, { z: 0.94, deep: 0.08 }),
  ...smile(0.34, -2.18, 1.1),
];
/** The other visitor: always in a hurry. */
export const hareBits = (): readonly Bit[] => [
  ball('#c98f5a', 0, -1.15, 2, 2.3, { deep: 0.78 }),
  ball('#f6e2c4', 0, -1, 1.25, 1.65, { z: 0.28, deep: 0.62 }),
  ...pair((side) => [
    ball('#c98f5a', side * 0.6, -0.2, 0.95, 0.42, { z: 0.45, deep: 0.55 }),
    line('#c98f5a', [side * 0.85, -1.6], [side * 0.95, -0.95], 0.36, { z: 0.35, deep: 0.3 }),
    ball('#c98f5a', side * 0.5, -4.05, 0.62, 1.9, { z: -0.05, deep: 0.26, turn: side * 10 }),
    ball(PINK, side * 0.5, -4.02, 0.3, 1.45, { z: 0.16, deep: 0.12, turn: side * 10 }),
  ]),
  ball('#c98f5a', 0, -2.55, 2, 1.8, { z: 0.1, deep: 0.82 }),
  box(OWN[1], 0, -1.82, 1.85, 0.42, { r: 0.2, z: 0.2, deep: 0.74 }),
  box(OWN[1], -0.6, -1.35, 0.4, 0.9, { r: 0.12, z: 0.8, deep: 0.14, turn: 12 }),
  ball('#f6e2c4', 0, -2.2, 1.15, 0.85, { z: 0.5, deep: 0.52 }),
  ball(PINK, 0, -2.42, 0.32, 0.24, { z: 1, deep: 0.1 }),
  ...pair((side) => [
    ball(WHITE, side * 0.45, -2.82, 0.5, 0.58, { z: 0.8, deep: 0.1 }),
    ball(INK, side * 0.42, -2.8, 0.32, 0.4, { z: 0.88, deep: 0.08 }),
    ball(WHITE, side * 0.42 + 0.07, -2.9, 0.12, 0.12, { z: 0.96, deep: 0.05 }),
  ]),
  box(WHITE, 0, -1.92, 0.3, 0.26, { r: 0.05, z: 1, deep: 0.06 }),
  ...smile(0.3, -2.04, 1.02),
];

/** The cat of the library, rolled up on a shelf. Nobody wants to wake her. */
export const catBits = (): readonly Bit[] => {
  const [fur, dark, light] = ['#ee9a4d', '#c96f2b', '#ffe3bd'] as const;
  return [
    ball(fur, 0.35, -1, 4.1, 2, { deep: 0.8 }),
    ...[0.5, 1.15, 1.75].map((x, n) => line(dark, [x, -1.92 + n * 0.14], [x + 0.16, -1.3 + n * 0.1], 0.17, { z: 0.62 - n * 0.12, deep: 0.2 })), // prettier-ignore
    ball(light, 0.3, -0.42, 2.6, 0.7, { z: 0.45, deep: 0.42 }),
    // The tail lies round her, right up to the nose.
    ...[[2.2, -0.9], [1.9, -0.32], [1.1, -0.16], [0.1, -0.2]].map(([x, y], n, all) => {
      const [toX, toY] = all[n + 1] ?? [-0.5, -0.36];
      return line(n > 1 ? dark : fur, [x!, y!], [toX!, toY!], 0.5, { z: 0.6, deep: 0.4 });
    }),
    ball(fur, -1.35, -0.98, 1.95, 1.7, { z: 0.4, deep: 0.66 }),
    ...pair((side) => [
      shape(fur, [[-1.35 + side * 0.28, -1.62], [-1.35 + side * 0.92, -1.2], [-1.35 + side * 0.86, -2.12]], { z: 0.5, deep: 0.3 }), // prettier-ignore
      shape(PINK, [[-1.35 + side * 0.48, -1.62], [-1.35 + side * 0.8, -1.38], [-1.35 + side * 0.77, -1.88]], { z: 0.78, deep: 0.06 }), // prettier-ignore
      line(INK, [-1.35 + side * 0.24, -0.98], [-1.35 + side * 0.4, -0.88], 0.1, { z: 1.0, deep: 0.1 }), // prettier-ignore
      line(INK, [-1.35 + side * 0.4, -0.88], [-1.35 + side * 0.58, -0.98], 0.1, { z: 0.96, deep: 0.1 }), // prettier-ignore
    ]),
    ball(light, -1.35, -0.62, 0.8, 0.5, { z: 0.92, deep: 0.16 }),
    ball(PINK, -1.35, -0.76, 0.24, 0.17, { z: 1.06, deep: 0.06 }),
  ]; // prettier-ignore
};

const points = (count: number, x: number, y: number, r: number, inner: number): readonly Corner[] =>
  Array.from({ length: count * 2 }, (_, n) => {
    const turn = (n / count) * Math.PI - Math.PI / 2;
    const far = n % 2 ? inner : r;
    return [x + Math.cos(turn) * far, y + Math.sin(turn) * far];
  });
/** The signs on the covers, round (0.12, -1.95), about two units wide. */
const [X, Y] = [0.12, -1.95];
const at = (list: readonly Corner[]): readonly Corner[] => list.map(([x, y]) => [x + X, y + Y]);
const Z = { z: 0.44, deep: 0.1 };
const SIGNS: readonly (readonly [cover: string, sign: () => readonly Bit[]])[] = [
  // Stars
  ['#2f4d9e', () => [shape('#ffd23e', points(5, X, Y, 0.95, 0.42), Z), ball(WHITE, X - 0.7, Y - 0.85, 0.2, 0.2, Z), ball(WHITE, X + 0.75, Y + 0.8, 0.16, 0.16, Z)]], // prettier-ignore
  // Kings and queens
  ['#8a2f5e', () => [shape('#ffd23e', at([[-0.8, 0.55], [-0.9, -0.5], [-0.4, 0], [0, -0.75], [0.4, 0], [0.9, -0.5], [0.8, 0.55]]), Z), ...[-0.45, 0, 0.45].map((x) => ball('#ff6b8a', X + x, Y + 0.3, 0.2, 0.2, { ...Z, z: 0.52 }))]], // prettier-ignore
  // Pirates
  ['#1f6f78', () => [shape('#7a4a28', at([[-0.95, 0.25], [0.95, 0.25], [0.6, 0.75], [-0.6, 0.75]]), Z), line('#7a4a28', [X, Y + 0.3], [X, Y - 0.95], 0.13, Z), shape(WHITE, at([[0.1, -0.85], [0.85, 0.05], [0.1, 0.05]]), Z), shape('#f2542d', at([[-0.1, -0.6], [-0.7, 0.05], [-0.1, 0.05]]), Z)]], // prettier-ignore
  // Mushrooms
  ['#3f7a3a', () => [box(PAGE, X, Y + 0.4, 0.55, 0.85, { ...Z, r: 0.2 }), shape('#e23b3b', curve(at([[-0.95, 0.1], [-0.75, -0.6], [0, -0.9], [0.75, -0.6], [0.95, 0.1]]), 4), { z: 0.5, deep: 0.1 }), ...[[-0.4, -0.35], [0.15, -0.55], [0.5, -0.2]].map(([x, y]) => ball(WHITE, X + x!, Y + y!, 0.26, 0.22, { z: 0.58, deep: 0.06 }))]], // prettier-ignore
  // Dinosaurs: a footprint
  ['#b5642a', () => [ball(PAGE, X, Y + 0.4, 0.9, 0.85, Z), ...[-0.62, 0, 0.62].map((x) => ball(PAGE, X + x, Y - 0.35 - (x ? 0 : 0.2), 0.36, 0.8, { ...Z, turn: x * 40 }))]], // prettier-ignore
  // Fish
  ['#2a86c8', () => [ball('#ff9a3c', X - 0.12, Y, 1.4, 0.9, Z), shape('#ff9a3c', at([[0.45, 0], [1, -0.5], [1, 0.5]]), Z), ball(WHITE, X - 0.5, Y - 0.12, 0.26, 0.26, { z: 0.52, deep: 0.08 }), ball(INK, X - 0.53, Y - 0.12, 0.13, 0.13, { z: 0.6, deep: 0.06 })]], // prettier-ignore
  // Rockets
  ['#3a3560', () => [shape('#ff5a4d', at([[-0.65, 0.65], [-0.25, 0], [-0.25, 0.6]]), Z), shape('#ff5a4d', at([[0.65, 0.65], [0.25, 0], [0.25, 0.6]]), Z), ball(PAGE, X, Y - 0.1, 0.75, 1.7, Z), ball('#4cc2ff', X, Y - 0.3, 0.34, 0.34, { z: 0.54, deep: 0.06 }), shape('#ffc42e', at([[-0.22, 0.7], [0.22, 0.7], [0, 1.1]]), Z)]], // prettier-ignore
  // Castles
  ['#6b7a8f', () => [shape(PAGE, at([[-0.9, 0.75], [-0.9, -0.55], [-0.6, -0.55], [-0.6, -0.25], [-0.3, -0.25], [-0.3, -0.85], [0.3, -0.85], [0.3, -0.25], [0.6, -0.25], [0.6, -0.55], [0.9, -0.55], [0.9, 0.75]]), Z), box('#7a4a28', X, Y + 0.45, 0.42, 0.62, { r: 0.2, z: 0.52, deep: 0.06 })]], // prettier-ignore
  // Ghosts
  ['#5a3f86', () => [shape(WHITE, curve(at([[-0.7, 0.8], [-0.65, -0.35], [0, -0.95], [0.65, -0.35], [0.7, 0.8], [0.35, 0.55], [0, 0.85], [-0.35, 0.55]]), 4), Z), ...[-0.24, 0.24].map((x) => ball(INK, X + x, Y - 0.2, 0.2, 0.3, { z: 0.52, deep: 0.06 }))]], // prettier-ignore
  // Snow
  ['#4aa7c9', () => [0, 60, 120].map((turn) => { const a = (turn * Math.PI) / 180; const [dx, dy] = [Math.cos(a) * 0.9, Math.sin(a) * 0.9]; return line(WHITE, [X - dx, Y - dy], [X + dx, Y + dy], 0.2, Z); })], // prettier-ignore
  // Cakes
  ['#d95f86', () => [box('#b5743a', X, Y + 0.45, 1.6, 0.6, { ...Z, r: 0.12 }), box(PAGE, X, Y + 0.05, 1.6, 0.4, { ...Z, r: 0.16 }), box('#ffb3c9', X, Y - 0.3, 1.1, 0.42, { ...Z, r: 0.14 }), ball('#e23b3b', X, Y - 0.68, 0.36, 0.36, Z)]], // prettier-ignore
  // Animals: a paw
  ['#a8752f', () => [ball(INK, X, Y + 0.35, 1, 0.8, Z), ...[[-0.68, -0.15], [-0.25, -0.55], [0.25, -0.55], [0.68, -0.15]].map(([x, y]) => ball(INK, X + x!, Y + y!, 0.36, 0.46, Z))]], // prettier-ignore
  // Riddles: a key
  ['#2f8a5f', () => [...loop('#ffd23e', X, Y - 0.5, 0.36, 0.2, 0.44), line('#ffd23e', [X, Y - 0.15], [X, Y + 0.9], 0.2, Z), line('#ffd23e', [X, Y + 0.85], [X + 0.42, Y + 0.85], 0.18, Z), line('#ffd23e', [X, Y + 0.5], [X + 0.34, Y + 0.5], 0.18, Z)]], // prettier-ignore
  // Good-night stories
  ['#24305e', () => [ball('#ffe28a', X - 0.05, Y, 1.6, 1.6, Z), ball('#24305e', X + 0.38, Y - 0.2, 1.35, 1.35, { z: 0.46, deep: 0.12 }), shape('#ffe28a', points(5, X + 0.62, Y - 0.35, 0.3, 0.13), { z: 0.56, deep: 0.06 })]], // prettier-ignore
  // Butterflies
  ['#4f9d6a', () => [...pair((side) => [ball('#ff9ad0', X + side * 0.45, Y - 0.32, 0.8, 0.78, Z), ball('#ffd23e', X + side * 0.38, Y + 0.38, 0.6, 0.6, Z), ball(WHITE, X + side * 0.5, Y - 0.34, 0.28, 0.28, { z: 0.54, deep: 0.05 })]), line(INK, [X, Y - 0.5], [X, Y + 0.55], 0.18, { z: 0.52, deep: 0.1 }), ...pair((side) => [line(INK, [X, Y - 0.5], [X + side * 0.24, Y - 0.88], 0.08, Z)])]], // prettier-ignore
  // Cats
  ['#c96f2b', () => [ball(PAGE, X, Y + 0.12, 1.6, 1.35, Z), ...pair((side) => [shape(PAGE, at([[side * 0.2, -0.45], [side * 0.76, -0.1], [side * 0.72, -0.95]]), Z), line(INK, [X + side * 0.2, Y + 0.02], [X + side * 0.55, Y + 0.02], 0.1, { z: 0.56, deep: 0.06 })]), ball(PINK, X, Y + 0.3, 0.26, 0.2, { z: 0.56, deep: 0.06 })]], // prettier-ignore
  // Secret stairs
  ['#5b3a8c', () => [0, 1, 2, 3].map((n) => box(n % 2 ? '#d9c2ff' : PAGE, X - 0.62 + n * 0.4 + 0.02, Y + 0.6 - n * 0.2, 0.42, 0.4 + n * 0.4, { ...Z, r: 0.03 }))], // prettier-ignore
  // Friends: a heart
  ['#c23a5e', () => [shape('#ffd6df', curve(at([[0, 0.9], [-0.85, 0.05], [-0.8, -0.6], [-0.35, -0.75], [0, -0.35], [0.35, -0.75], [0.8, -0.6], [0.85, 0.05]]), 4), Z)]], // prettier-ignore
  // Balloons
  ['#3f86c9', () => [ball('#ff7a4d', X, Y - 0.3, 1.35, 1.4, Z), ball('#ffd23e', X, Y - 0.3, 0.55, 1.4, { z: 0.5, deep: 0.08 }), ...pair((side) => [line(PAGE, [X + side * 0.42, Y + 0.28], [X + side * 0.2, Y + 0.68], 0.06, Z)]), box('#7a4a28', X, Y + 0.82, 0.5, 0.34, { ...Z, r: 0.08 })]], // prettier-ignore
  // The golden book
  ['#d99a1c', () => [shape(WHITE, points(8, X, Y, 0.98, 0.5), Z), ball('#ffd23e', X, Y, 0.8, 0.8, { z: 0.52, deep: 0.08 })]], // prettier-ignore
];
export const coverOf = (kind: number): string => SIGNS[(kind - 1) % SIGNS.length]![0];
/** A closed book, standing, with its sign on the cover. */
export function bookBits(kind: number): readonly Bit[] {
  const [cover, sign] = SIGNS[(kind - 1) % SIGNS.length]!;
  return [
    box(PAGE, 0.12, -1.95, 2.75, 3.6, { r: 0.1, deep: 0.36 }),
    box(cover, 0, -1.95, 2.8, 3.9, { r: 0.16, z: -0.12, deep: 0.16 }),
    box(cover, 0, -1.95, 2.8, 3.9, { r: 0.16, z: 0.3, deep: 0.14 }),
    box(GOLD, 0.12, -3.6, 2.2, 0.12, { r: 0.05, z: 0.42, deep: 0.05 }),
    box(GOLD, 0.12, -0.3, 2.2, 0.12, { r: 0.05, z: 0.42, deep: 0.05 }),
    box(INK, -1.24, -1.95, 0.14, 3.9, { r: 0.05, z: 0.4, deep: 0.05 }),
    ...sign(),
  ];
}
