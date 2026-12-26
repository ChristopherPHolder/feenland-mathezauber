import { ball, type Bit, box, type Corner, curve, line, shape } from '../../shared/bits/bits';
import { LOOK } from './hotel-look';
import type { Color, Kind, Size, Thing } from './hotel-things';

/**
 * The things in a box four units wide and high, standing on 0, with `y` going down. What comes in
 * colours is one colour nearly all over, so that nobody has to ask which of its colours counts.
 */
const { ink: INK, white: WHITE, brass: BRASS, deep: DEEP } = LOOK;
interface Paint {
  readonly main: string;
  readonly dark: string;
  readonly pale: string;
}
export const PAINTS: Readonly<Record<Color, Paint>> = {
  red: { main: '#e2473f', dark: '#a82a2a', pale: '#ff9d8f' },
  blue: { main: '#3f7be0', dark: '#2a53a6', pale: '#a5c8ff' },
  green: { main: '#3fa95a', dark: '#27773c', pale: '#a4e3ab' },
  yellow: { main: '#ffcf2e', dark: '#c98d0c', pale: '#fff0a6' },
};
/** For a thing whose colour does not matter: one that is none of the four. */
const PLAIN: Readonly<Partial<Record<Kind, Paint>>> = {
  cushion: { main: '#b57fdb', dark: '#8450ae', pale: '#e6cdf7' },
  blanket: { main: '#f29ab4', dark: '#c4607f', pale: '#ffd9e3' },
  book: { main: '#a5694a', dark: '#74432b', pale: '#e8c3a5' },
  candle: { main: '#f7e9cf', dark: '#d3bb8e', pale: '#ffffff' },
  cup: { main: '#f4f1ea', dark: '#c9c1b2', pale: '#f0a6b8' },
  ball: { main: '#f08ab0', dark: '#b9517c', pale: '#fff3f7' },
  hat: { main: '#4b4560', dark: '#2f2a42', pale: '#c98fe0' },
  umbrella: { main: '#b57fdb', dark: '#8450ae', pale: '#e6cdf7' },
};
const both = (make: (side: -1 | 1) => readonly Bit[]): readonly Bit[] => [...make(-1), ...make(1)];

const PAINTED: Readonly<Partial<Record<Kind, (paint: Paint) => readonly Bit[]>>> = {
  cushion: ({ main, dark, pale }) => [
    shape(dark, curve([[-1.9, -2.6], [-1.1, -2.35], [1.1, -2.35], [1.9, -2.6], [1.65, -1.3], [1.9, 0], [1.1, -0.2], [-1.1, -0.2], [-1.9, 0], [-1.65, -1.3]], 4), { z: 0.1, deep: 0.5 }), // prettier-ignore
    ball(main, 0, -1.3, 3.3, 2.3, { z: 0.3, deep: 0.75 }),
    ball(pale, 0, -1.3, 0.42, 0.36, { z: 1, deep: 0.12 }),
    ...both((side) => [line(dark, [side * 0.35, -1.3], [side * 0.95, -1.55], 0.1, { z: 0.98, deep: 0.05 })]), // prettier-ignore
  ],
  blanket: ({ main, dark, pale }) => [
    // Folded three times
    box(dark, 0, -0.4, 3.7, 0.8, { r: 0.38, deep: 1.4 }),
    box(main, 0, -1.1, 3.6, 0.85, { r: 0.4, deep: 1.4 }),
    box(main, 0, -1.85, 3.5, 0.85, { r: 0.4, deep: 1.4 }),
    box(pale, 0.95, -1.12, 0.35, 2.3, { r: 0.05, z: 0.05, deep: 1.4 }),
    ...[-1.5, -1, -0.5, 0, 0.5].map((x) => line(dark, [x, -1.5], [x + 0.18, -1.5], 0.07, { z: 1.4, deep: 0.05 })), // prettier-ignore
  ],
  book: ({ main, dark, pale }) => [
    box(dark, -1.2, -1.7, 0.6, 3.4, { r: 0.12, deep: 1 }),
    box(WHITE, 0.15, -1.68, 2.5, 3.1, { r: 0.06, z: 0.1, deep: 0.75 }),
    box(main, 0.1, -1.7, 2.8, 3.4, { r: 0.14, z: 0.75, deep: 0.25 }),
    box(pale, 0.2, -2.35, 1.6, 0.7, { r: 0.08, z: 1, deep: 0.05 }),
    line(dark, [-0.3, -2.35], [0.7, -2.35], 0.14, { z: 1.05, deep: 0.05 }),
    ball(pale, 0.2, -1, 0.9, 0.9, { z: 0.98, deep: 0.05 }),
  ],
  candle: ({ main, dark, pale }) => [
    box(BRASS, 0, -0.16, 2.3, 0.32, { r: 0.14, deep: 1.2 }),
    box(DEEP, 0, -0.42, 1.3, 0.3, { r: 0.1, z: 0.2, deep: 0.8 }),
    box(main, 0, -1.6, 0.95, 2.3, { r: 0.14, z: 0.2, deep: 0.8 }),
    line(pale, [-0.22, -2.3], [-0.22, -1.1], 0.14, { z: 0.98, deep: 0.05 }),
    ball(dark, 0.32, -2.5, 0.3, 0.6, { z: 0.9, deep: 0.12 }),
    line(INK, [0, -2.75], [0, -3.05], 0.1, { z: 0.6, deep: 0.1 }),
    shape('#ffb52e', curve([[0, -3.98], [0.36, -3.3], [0.25, -2.95], [-0.25, -2.95], [-0.36, -3.3]], 4), { z: 0.5, deep: 0.25 }), // prettier-ignore
    ball('#fff3a8', 0, -3.2, 0.3, 0.46, { z: 0.75, deep: 0.05 }),
  ],
  cup: ({ main, dark, pale }) => [
    line(main, [1, -1.9], [1.7, -1.75], 0.3, { z: 0.4, deep: 0.3 }),
    line(main, [1.7, -1.75], [1.65, -1.1], 0.3, { z: 0.4, deep: 0.3 }),
    line(main, [1.65, -1.1], [0.9, -0.75], 0.3, { z: 0.4, deep: 0.3 }),
    shape(main, curve([[-1.3, -2.5], [1.2, -2.5], [1.05, -1], [0.6, -0.1], [-0.7, -0.1], [-1.15, -1]], 4), { z: 0.1, deep: 1.1 }), // prettier-ignore
    ball(dark, -0.05, -2.5, 2.5, 0.46, { z: 0.3, deep: 0.8 }),
    ball(pale, -0.05, -1.35, 0.8, 0.7, { z: 1.18, deep: 0.08 }),
    ...[-0.4, 0.3].map((x) => line('#ffffff', [x, -2.95], [x + 0.15, -3.5], 0.13, { z: 0.6, deep: 0.1 })), // prettier-ignore
  ],
  ball: ({ main, dark, pale }) => [
    ball(main, 0, -1.6, 3.2, 3.2, { deep: 1.3 }),
    ball(pale, 0, -1.6, 0.95, 3.1, { z: 0.1, deep: 1.26 }),
    ball(main, 0, -1.6, 0.6, 2.9, { z: 0.15, deep: 1.26 }),
    ball(dark, 0, -3.1, 0.5, 0.2, { z: 0.4, deep: 0.5 }),
    ball(pale, -0.75, -2.35, 0.5, 0.36, { z: 1, deep: 0.12, turn: -30 }),
  ],
  hat: ({ main, dark, pale }) => [
    ball(dark, 0, -0.32, 3.9, 0.7, { deep: 1.5 }),
    shape(main, curve([[-1.15, -0.4], [-1.05, -2.9], [-0.5, -3.1], [0.5, -3.1], [1.05, -2.9], [1.15, -0.4]], 4), { z: 0.25, deep: 1 }), // prettier-ignore
    box(pale, 0, -0.85, 2.36, 0.5, { r: 0.08, z: 0.3, deep: 1.02 }),
    ball(main, 0, -0.28, 3.7, 0.5, { z: 0.15, deep: 1.45 }),
  ],
  umbrella: ({ main, dark, pale }) => [
    line(INK, [0, -3.7], [0, -0.45], 0.16, { z: 0.35, deep: 0.16 }),
    line(DEEP, [0, -0.45], [0.35, -0.12], 0.22, { z: 0.35, deep: 0.22 }),
    line(DEEP, [0.35, -0.12], [0.72, -0.4], 0.22, { z: 0.35, deep: 0.22 }),
    shape(main, curve([[-1.95, -1.9], [-1.55, -3], [0, -3.75], [1.55, -3], [1.95, -1.9], [1.3, -2.15], [0.65, -1.9], [0, -2.15], [-0.65, -1.9], [-1.3, -2.15]], 4), { z: 0.3, deep: 0.7 }), // prettier-ignore
    line(dark, [0, -3.6], [-0.65, -2.05], 0.1, { z: 1, deep: 0.05 }),
    line(dark, [0, -3.6], [0.65, -2.05], 0.1, { z: 1, deep: 0.05 }),
    ball(pale, 0, -3.75, 0.26, 0.4, { z: 0.6, deep: 0.13 }),
  ],
};

const petals = (color: string, x: number, y: number, r: number): readonly Bit[] =>
  Array.from({ length: 6 }, (_, n) => {
    const a = (n / 6) * Math.PI * 2;
    return ball(color, x + Math.cos(a) * r, y + Math.sin(a) * r, r * 1.15, r * 1.15, { z: 0.5, deep: 0.2 }); // prettier-ignore
  });
const UNPAINTED: Readonly<Partial<Record<Kind, readonly Bit[]>>> = {
  teddy: [
    ...both((side) => [
      ball('#a8693a', side * 0.8, -3.35, 0.95, 0.95, { z: 0.2, deep: 0.35 }),
      ball('#e8b98a', side * 0.8, -3.32, 0.5, 0.5, { z: 0.45, deep: 0.15 }),
      ball('#a8693a', side * 1.25, -1.35, 0.8, 1.2, { z: 0.3, deep: 0.4, turn: side * -28 }),
      ball('#a8693a', side * 0.85, -0.38, 1.15, 0.8, { z: 0.6, deep: 0.5 }),
      ball('#e8b98a', side * 0.9, -0.38, 0.6, 0.46, { z: 1, deep: 0.15 }),
    ]),
    ball('#b97a46', 0, -1.15, 2.2, 2.1, { z: 0.1, deep: 0.75 }),
    ball('#e8b98a', 0, -1.1, 1.2, 1.2, { z: 0.6, deep: 0.3 }),
    ball('#b97a46', 0, -2.6, 2.2, 1.9, { z: 0.2, deep: 0.8 }),
    ball('#e8b98a', 0, -2.3, 1.05, 0.8, { z: 0.8, deep: 0.3 }),
    ball(INK, 0, -2.5, 0.42, 0.3, { z: 1.05, deep: 0.1 }),
    ...both((side) => [ball(INK, side * 0.5, -2.85, 0.24, 0.28, { z: 0.95, deep: 0.08 })]),
  ],
  flower: [
    shape('#d9774a', [[-0.95, -1.1], [0.95, -1.1], [0.7, 0], [-0.7, 0]], { z: 0.1, deep: 1 }), // prettier-ignore
    box('#c2602f', 0, -1.2, 2.2, 0.36, { r: 0.1, z: 0.05, deep: 1.1 }),
    line('#3b8f4c', [0, -1.3], [0, -2.9], 0.16, { z: 0.4, deep: 0.16 }),
    ball('#4fb163', -0.6, -1.9, 1.1, 0.46, { z: 0.4, deep: 0.12, turn: 28 }),
    ball('#4fb163', 0.6, -2.15, 1.1, 0.46, { z: 0.4, deep: 0.12, turn: -28 }),
    ...petals('#f58ac0', 0, -3.05, 0.55),
    ball('#ffd23e', 0, -3.05, 0.62, 0.62, { z: 0.65, deep: 0.2 }),
  ],
  lamp: [
    box(DEEP, 0, -0.16, 1.9, 0.32, { r: 0.14, deep: 1.1 }),
    ball('#4fb7a5', 0, -1.05, 1.35, 1.55, { z: 0.1, deep: 0.65 }),
    line(BRASS, [0, -1.7], [0, -2.2], 0.22, { z: 0.4, deep: 0.22 }),
    shape('#ffe28a', [[-0.85, -3.8], [0.85, -3.8], [1.65, -2.05], [-1.65, -2.05]], { z: 0.1, deep: 1 }), // prettier-ignore
    line('#f2b84a', [-1.6, -2.08], [1.6, -2.08], 0.18, { z: 1, deep: 0.1 }),
    line('#f2b84a', [-0.85, -3.75], [0.85, -3.75], 0.14, { z: 1, deep: 0.1 }),
  ],
  clock: [
    ...both((side) => [
      line(DEEP, [side * 0.8, -0.55], [side * 1.15, -0.1], 0.24, { z: 0.4, deep: 0.24 }),
      ball(BRASS, side * 0.85, -3.3, 1.15, 0.85, { z: 0.3, deep: 0.4, turn: side * 30 }),
    ]),
    line(INK, [0, -3.35], [0, -3.75], 0.18, { z: 0.4, deep: 0.18 }),
    ball('#c4508c', 0, -1.75, 3, 3, { z: 0.1, deep: 0.6 }),
    ball(WHITE, 0, -1.75, 2.4, 2.4, { z: 0.55, deep: 0.2 }),
    ...[0, 90, 180, 270].map((turn) => {
      const a = (turn * Math.PI) / 180;
      return ball(INK, Math.sin(a) * 0.95, -1.75 + Math.cos(a) * 0.95, 0.16, 0.16, { z: 0.72, deep: 0.05 }); // prettier-ignore
    }),
    line(INK, [0, -1.75], [0, -2.45], 0.15, { z: 0.78, deep: 0.05 }),
    line(INK, [0, -1.75], [0.5, -1.5], 0.15, { z: 0.78, deep: 0.05 }),
  ],
  apple: [
    ball('#8fc43f', -0.55, -1.5, 2, 2.7, { deep: 1 }),
    ball('#8fc43f', 0.55, -1.5, 2, 2.7, { deep: 1 }),
    ball('#d8f0a0', -0.95, -2.05, 0.36, 0.7, { z: 0.92, deep: 0.08, turn: 18 }),
    line('#7a4a2b', [0, -2.7], [0.15, -3.5], 0.18, { z: 0.4, deep: 0.18 }),
    ball('#3b8f4c', 0.75, -3.3, 1.1, 0.5, { z: 0.4, deep: 0.12, turn: -24 }),
  ],
  cake: [
    ball(WHITE, 0, -0.18, 3.8, 0.5, { deep: 1.5 }),
    box('#8a5233', 0, -1.05, 2.9, 1.5, { r: 0.2, z: 0.1, deep: 1.3 }),
    box('#fbe3ea', 0, -1.6, 3, 0.7, { r: 0.3, z: 0.08, deep: 1.36 }),
    ...[-1.1, -0.4, 0.35, 1.05].map((x, n) => ball('#fbe3ea', x, -1.25, 0.5, n % 2 ? 0.8 : 0.6, { z: 1.3, deep: 0.14 })), // prettier-ignore
    ...[-0.8, 0, 0.8].flatMap((x) => [
      line('#a97be0', [x, -2.05], [x, -2.75], 0.2, { z: 0.7, deep: 0.2 }),
      ball('#ffb52e', x, -3.05, 0.26, 0.44, { z: 0.65, deep: 0.13 }),
    ]),
  ],
  guitar: [
    ball('#e08a3c', 0, -0.95, 2.1, 1.9, { z: 0.1, deep: 0.45 }),
    ball('#e08a3c', 0, -2, 1.55, 1.4, { z: 0.1, deep: 0.45 }),
    ball('#f7bf6a', 0, -0.95, 1.75, 1.55, { z: 0.35, deep: 0.25 }),
    ball(INK, 0, -1.55, 0.6, 0.6, { z: 0.58, deep: 0.05 }),
    box('#5a3418', 0, -2.7, 0.32, 1.7, { r: 0.05, z: 0.55, deep: 0.12 }),
    box('#5a3418', 0, -3.72, 0.55, 0.56, { r: 0.1, z: 0.5, deep: 0.14 }),
    box('#5a3418', 0, -0.62, 0.8, 0.16, { r: 0.04, z: 0.6, deep: 0.08 }),
    ...[-0.08, 0.08].map((x) => line(WHITE, [x, -0.62], [x, -3.6], 0.035, { z: 0.68, deep: 0.03 })),
  ],
  broom: [
    line('#b9783f', [-0.7, -3.85], [0.3, -1.45], 0.24, { z: 0.4, deep: 0.24 }),
    line('#d8596f', [0.2, -1.65], [0.4, -1.25], 0.56, { z: 0.4, deep: 0.5 }),
    shape('#e6b84a', [[0.1, -1.35], [0.72, -1.55], [1.75, -0.2], [-0.4, 0]], { z: 0.25, deep: 0.55 }), // prettier-ignore
    ...[[0.05, -0.1], [0.55, -0.15], [1.1, -0.2]].map(([x, y]) => line('#b98a22', [0.4, -1.2], [x!, y!], 0.08, { z: 0.8, deep: 0.05 })), // prettier-ignore
  ],
  key: [
    ball(BRASS, 0, -2.95, 1.7, 1.7, { z: 0.2, deep: 0.35 }),
    ball(INK, 0, -2.95, 0.8, 0.8, { z: 0.5, deep: 0.08 }),
    box(BRASS, 0, -1.2, 0.42, 2.4, { r: 0.1, z: 0.2, deep: 0.35 }),
    box(BRASS, 0.55, -0.3, 0.9, 0.36, { r: 0.06, z: 0.2, deep: 0.35 }),
    box(BRASS, 0.45, -0.95, 0.7, 0.36, { r: 0.06, z: 0.2, deep: 0.35 }),
  ],
  spider: [
    ...both((side) =>
      [
        [1, 0],
        [0.55, 0.35],
        [0.1, 0.75],
        [-0.4, 1],
      ].flatMap(([up, out], n) => [
        line(INK, [side * 0.6, -1.4], [side * (1.25 + out! * 0.35), -2.1 - up! * 0.55], 0.15, { z: 0.3, deep: 0.15 }), // prettier-ignore
        line(INK, [side * (1.25 + out! * 0.35), -2.1 - up! * 0.55], [side * (1.4 + out! * 0.5), -0.1 - (3 - n) * 0.08], 0.13, { z: 0.3, deep: 0.13 }), // prettier-ignore
      ]),
    ),
    ball('#6a5a8c', 0, -1.65, 2, 1.9, { z: 0.2, deep: 0.7 }),
    ball('#8a79b0', -0.4, -2.05, 0.5, 0.36, { z: 0.8, deep: 0.1, turn: -30 }),
    ...both((side) => [
      ball(WHITE, side * 0.36, -1.6, 0.58, 0.62, { z: 0.8, deep: 0.2 }),
      ball(INK, side * 0.32, -1.55, 0.26, 0.3, { z: 0.98, deep: 0.06 }),
    ]),
    line(INK, [-0.25, -1.05], [0.25, -1.05], 0.1, { z: 0.86, deep: 0.05 }),
  ],
};

const SMALL = 0.62;
const cache = new Map<string, readonly Bit[]>();
/** A thing as it is drawn; the same thing is always the same list. */
export function thingBits({ kind, color, size }: Thing): readonly Bit[] {
  const key = `${kind} ${color ?? ''} ${size ?? ''}`;
  let bits = cache.get(key);
  if (!bits) {
    const paint = color ? PAINTS[color] : PLAIN[kind];
    bits = scaled(PAINTED[kind]?.(paint!) ?? UNPAINTED[kind]!, size);
    cache.set(key, bits);
  }
  return bits;
}
/** A small one is clearly smaller; a big one fills the box. */
function scaled(bits: readonly Bit[], size?: Size): readonly Bit[] {
  if (size !== 'small') return bits;
  const by = (n: number) => n * SMALL;
  return bits.map((bit) => ({
    ...bit,
    x: by(bit.x),
    y: by(bit.y),
    w: by(bit.w),
    h: by(bit.h),
    r: by(bit.r),
    z: by(bit.z),
    deep: by(bit.deep),
    ...(bit.points && { points: bit.points.map(([x, y]): Corner => [by(x), by(y)]) }),
  }));
}
export const artKey = ({ kind, color, size }: Thing): string =>
  `thing ${kind} ${color ?? ''} ${size ?? ''}`;
