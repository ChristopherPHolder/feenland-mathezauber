import { ball, type Bit, type Corner, curve, line, shape } from '../../shared/bits/bits';
import { DANCERS } from './cog-boards';

/*
 * Who lives in the music box: six dancers in tutus, four units high, standing on y = 0 and looking
 * at the child; the hamster, seen from the side and running to the right; and the hare and the
 * snail that say how fast somebody wants to be.
 */

const [INK, WHITE, BLUSH] = ['#2b2140', '#ffffff', '#ff9c9c'];
/** How somebody feels: waits for the music, dances, or something is wrong. */
export type Feels = 'waits' | 'dances' | 'cross';

const pair = (one: (side: 1 | -1) => readonly Bit[]): readonly Bit[] => [...one(-1), ...one(1)];
const eyes = (apart: number, y: number, size: number, z: number): readonly Bit[] =>
  pair((side) => [
    ball(INK!, side * apart, y, size, size * 1.15, { z, deep: 0.12 }),
    ball(WHITE!, side * apart + size * 0.16, y - size * 0.22, size * 0.36, size * 0.36, { z: z + 0.1, deep: 0.05 }), // prettier-ignore
  ]);
/** A mouth: up at the corners, flat, or down. */
function mouth(feels: Feels, wide: number, y: number, z: number): readonly Bit[] {
  const bend = { dances: 0.6, waits: 0.12, cross: -0.5 }[feels];
  const at = (t: number): Corner => [wide * t, y - wide * bend * t * t];
  return [-1, -0.5, 0, 0.5].map((t) => line(INK!, at(t), at(t + 0.5), 0.1, { z, deep: 0.08 }));
}

interface Doll {
  readonly fur: string;
  readonly light: string;
  readonly skirt: string;
  readonly skirt2: string;
  /** Ears, a beak, a tail. */
  readonly more: readonly Bit[];
  readonly face: readonly Bit[];
}
const earsUp = (color: string, inner: string) =>
  pair((side) => [
    shape(color, [[side * 0.25, -3.5], [side * 1.02, -4.3], [side * 1, -3.05]], { z: -0.1, deep: 0.4 }), // prettier-ignore
    shape(inner, [[side * 0.5, -3.55], [side * 0.88, -3.98], [side * 0.88, -3.25]], { z: 0.2, deep: 0.16 }), // prettier-ignore
  ]);
const earsRound = (color: string, inner: string) =>
  pair((side) => [
    ball(color, side * 0.82, -3.68, 0.78, 0.78, { z: -0.1, deep: 0.28 }),
    ball(inner, side * 0.82, -3.66, 0.42, 0.42, { z: 0.1, deep: 0.18 }),
  ]);

const DOLLS: readonly Doll[] = [
  {
    fur: '#a8703c',
    light: '#f0cfa0',
    skirt: '#ff7fb2',
    skirt2: '#ffd0e2',
    more: earsRound('#a8703c', '#f0cfa0'),
    face: [ball('#f0cfa0', 0, -2.5, 0.95, 0.72, { z: 0.55, deep: 0.45 }), ball(INK!, 0, -2.68, 0.36, 0.25, { z: 0.96, deep: 0.1 })], // prettier-ignore
  },
  {
    fur: '#f07f2e',
    light: '#fff1dc',
    skirt: '#4fb7e6',
    skirt2: '#c9eefc',
    more: [...earsUp('#f07f2e', '#5a3420'), ball('#f07f2e', 0.75, -1.05, 0.75, 1.5, { z: -0.75, deep: 0.35, turn: 32 }), ball('#fff1dc', 1.08, -1.6, 0.5, 0.6, { z: -0.75, deep: 0.3 })], // prettier-ignore
    face: [...pair((side) => [ball('#fff1dc', side * 0.42, -2.5, 0.85, 0.75, { z: 0.5, deep: 0.38 })]), ball(INK!, 0, -2.58, 0.3, 0.24, { z: 0.92, deep: 0.1 })], // prettier-ignore
  },
  {
    fur: '#8f93a8',
    light: '#f5f3ff',
    skirt: '#ffcf4a',
    skirt2: '#fff0bd',
    more: [...earsUp('#8f93a8', '#ffb3c4'), ...[[0.6, 0.95, -0.7], [0.95, 1.15, -1.25]].map(([x, to, y]) => line('#8f93a8', [x!, y!], [to!, y! - 0.55], 0.3, { z: -0.75, deep: 0.3 }))], // prettier-ignore
    face: [ball('#f5f3ff', 0, -2.48, 0.8, 0.55, { z: 0.58, deep: 0.36 }), ball('#ff8fa8', 0, -2.62, 0.24, 0.18, { z: 0.92, deep: 0.08 }), ...pair((side) => [line(WHITE!, [side * 0.5, -2.5], [side * 1.2, -2.6], 0.06, { z: 0.85, deep: 0.05 }), line(WHITE!, [side * 0.5, -2.38], [side * 1.18, -2.3], 0.06, { z: 0.85, deep: 0.05 })])], // prettier-ignore
  },
  {
    fur: '#33427a',
    light: '#ffffff',
    skirt: '#b48cf0',
    skirt2: '#e8dcff',
    more: [],
    face: [...pair((side) => [ball('#ffffff', side * 0.38, -2.85, 0.82, 0.95, { z: 0.5, deep: 0.38 })]), ball('#ffffff', 0, -2.5, 1.1, 0.7, { z: 0.5, deep: 0.38 }), ball('#ffa630', 0, -2.55, 0.5, 0.32, { z: 0.9, deep: 0.3 })], // prettier-ignore
  },
  {
    fur: '#ff9fb6',
    light: '#ffd3dd',
    skirt: '#5fcf9a',
    skirt2: '#cdf5e0',
    more: pair((side) => [shape('#f27f9c', [[side * 0.3, -3.5], [side * 1.05, -3.95], [side * 1, -3.1]], { z: 0.1, deep: 0.32 })]), // prettier-ignore
    face: [ball('#f27f9c', 0, -2.58, 0.75, 0.56, { z: 0.6, deep: 0.42 }), ...pair((side) => [ball('#a83c5c', side * 0.16, -2.58, 0.14, 0.22, { z: 0.98, deep: 0.08 })])], // prettier-ignore
  },
  {
    fur: '#5fc94a',
    light: '#d8f5a8',
    skirt: '#ff8a5c',
    skirt2: '#ffd9c6',
    more: pair((side) => [ball('#5fc94a', side * 0.6, -3.55, 0.75, 0.75, { z: 0.15, deep: 0.4 })]), // prettier-ignore
    face: pair((side) => [ball(WHITE!, side * 0.6, -3.55, 0.58, 0.6, { z: 0.42, deep: 0.18 })]),
  },
];
if (DOLLS.length !== DANCERS) throw new Error('A dancer without a picture');

/** `behind`: seen from the back, without a face. */
export function dancerBits(who: number, feels: Feels, behind = false): readonly Bit[] {
  const { fur, light, skirt, skirt2, more, face } = DOLLS[who]!;
  const up = feels === 'dances';
  const frog = who === 5;
  return [
    ...more,
    // Slippers with ribbons
    ...pair((side) => [
      line(fur, [side * 0.28, -0.75], [side * 0.28, -0.2], 0.3, { z: -0.05, deep: 0.2 }),
      ball(skirt, side * 0.3, -0.15, 0.46, 0.32, { z: 0.08, deep: 0.38 }),
    ]),
    ball(fur, 0, -1.45, 1.3, 1.6, { deep: 0.6 }),
    ball(skirt, 0, -1.65, 1.25, 1, { deep: 0.62 }),
    // The tutu, round on all sides
    ball(skirt2, 0, -0.98, 2.7, 0.42, { deep: 1.35 }),
    ball(skirt, 0, -1.12, 2.15, 0.4, { deep: 1.08 }),
    ...pair((side) => [
      up
        ? line(fur, [side * 0.55, -1.85], [side * 1.25, -2.55], 0.34, { z: -0.1, deep: 0.25 })
        : line(fur, [side * 0.6, -1.85], [side * 1.15, -1.45], 0.34, { z: 0.05, deep: 0.3 }),
      ball(light, side * (up ? 1.32 : 1.2), up ? -2.66 : -1.4, 0.36, 0.36, { z: up ? 0 : 0.15, deep: 0.2 }), // prettier-ignore
    ]),
    ball(fur, 0, -2.85, 1.95, 1.75, { deep: 0.86 }),
    ...(behind
      ? []
      : [
          ...face,
          ...eyes(frog ? 0.6 : 0.42, frog ? -3.55 : -2.95, 0.3, frog ? 0.6 : 0.84),
          ...pair((side) => [ball(BLUSH!, side * 0.72, -2.55, 0.32, 0.2, { z: 0.72, deep: 0.08 })]),
          ...mouth(
            feels,
            frog ? 0.5 : 0.24,
            frog ? -2.5 : who === 3 ? -2.28 : -2.3,
            frog ? 0.88 : 0.96,
          ),
        ]),
  ];
}

export type Runs = 'sits' | 'a' | 'b' | 'dizzy';
/** The hamster from the side, looking to the right; three and a half units long. */
export function hamsterBits(look: Runs): readonly Bit[] {
  const [FUR, DARK, CREAM, PINK] = ['#e8a35a', '#c47f38', '#fff1d8', '#ff9fb6'];
  const leg = (x: number, to: number, y: number, z: number) => [
    line(z > 0 ? FUR! : DARK!, [x, -0.7], [to, y], 0.3, { z, deep: 0.2 }),
    ball(PINK!, to + 0.1, y, 0.38, 0.2, { z: z + 0.02, deep: 0.2 }),
  ];
  const legs = {
    a: [leg(0.7, 1.25, -0.3, 0.35), leg(-0.75, -1.35, -0.35, 0.35), leg(0.55, 0.2, -0.12, -0.45), leg(-0.6, -0.2, -0.12, -0.45)], // prettier-ignore
    b: [leg(0.7, 0.35, -0.12, 0.35), leg(-0.75, -0.35, -0.12, 0.35), leg(0.55, 1.15, -0.32, -0.45), leg(-0.6, -1.3, -0.35, -0.45)], // prettier-ignore
  };
  const still = look === 'sits' || look === 'dizzy';
  const up = look === 'b' ? -0.12 : 0;
  return [
    ...(still ? [leg(0.6, 0.65, -0.1, 0.35), leg(-0.7, -0.6, -0.1, 0.35)] : legs[look]).flat(),
    ball(PINK!, -1.62, -0.85 + up, 0.4, 0.26, { deep: 0.13 }),
    ball(FUR!, -0.25, -1.15 + up, 2.7, 1.75, { deep: 0.8 }),
    ball(DARK!, -0.45, -1.72 + up, 1.7, 0.5, { z: 0.02, deep: 0.62 }),
    ball(CREAM!, 0, -0.78 + up, 1.9, 0.9, { z: 0.22, deep: 0.62 }),
    ball(PINK!, 0.55, -2.35 + up, 0.6, 0.68, { z: 0.38, deep: 0.16 }),
    ball(DARK!, 0.8, -2.4 + up, 0.6, 0.66, { z: -0.5, deep: 0.16 }),
    ball(FUR!, 0.98, -1.65 + up, 1.6, 1.4, { z: 0.05, deep: 0.72 }),
    ball(CREAM!, 1.32, -1.35 + up, 1, 0.78, { z: 0.22, deep: 0.62 }),
    ball(PINK!, 1.78, -1.55 + up, 0.24, 0.2, { z: 0.2, deep: 0.2 }),
    ...(look === 'dizzy'
      ? [line(INK!, [0.92, -2 + up], [1.22, -1.7 + up], 0.1, { z: 0.72, deep: 0.1 }), line(INK!, [1.22, -2 + up], [0.92, -1.7 + up], 0.1, { z: 0.72, deep: 0.1 })] // prettier-ignore
      : [ball(INK!, 1.08, -1.85 + up, 0.3, 0.36, { z: 0.7, deep: 0.1 }), ball(WHITE!, 1.14, -1.93 + up, 0.11, 0.11, { z: 0.79, deep: 0.05 })]), // prettier-ignore
    line(INK!, [1.3, -1.22 + up], [1.55, -1.24 + up], 0.08, { z: 0.8, deep: 0.05 }),
  ];
}

/** How fast somebody wants to go: a hare on the run, or a snail. Two units high round (0, -1). */
export function paceBits(pace: 'hare' | 'snail'): readonly Bit[] {
  if (pace === 'snail')
    return [
      line('#c9a06a', [-1.1, -0.2], [0.75, -0.2], 0.42, { z: 0.02, deep: 0.2 }),
      line('#c9a06a', [0.75, -0.25], [0.95, -0.95], 0.38, { z: 0.02, deep: 0.2 }),
      ball('#c9a06a', 0.98, -1, 0.56, 0.5, { z: 0.02, deep: 0.2 }),
      ...[0.82, 1.18].map((x) => line('#8a6434', [x, -1.15], [x + (x - 1) * 0.6, -1.62], 0.1, { z: 0.1, deep: 0.1 })), // prettier-ignore
      ball('#e0567c', -0.25, -0.95, 1.4, 1.35, { z: 0.12, deep: 0.26 }),
      ball('#ffb0c6', -0.22, -0.92, 0.88, 0.86, { z: 0.26, deep: 0.2 }),
      ball('#e0567c', -0.2, -0.9, 0.42, 0.42, { z: 0.36, deep: 0.16 }),
      ball(INK!, 1.06, -1.06, 0.13, 0.15, { z: 0.24, deep: 0.05 }),
    ];
  return [
    line('#a2764a', [-0.7, -0.55], [-1.3, -0.12], 0.26, { deep: 0.2 }),
    line('#a2764a', [0.5, -0.5], [1.15, -0.16], 0.22, { deep: 0.2 }),
    ball('#a2764a', -0.2, -0.75, 1.75, 0.92, { z: 0.02, deep: 0.26, turn: -10 }),
    ball('#ffffff', -1.05, -0.92, 0.38, 0.38, { z: 0.05, deep: 0.2 }),
    ball('#f3dfc2', -0.05, -0.58, 1, 0.42, { z: 0.16, deep: 0.16, turn: -10 }),
    line('#a2764a', [0.5, -1.35], [-0.15, -1.92], 0.24, { z: 0.02, deep: 0.16 }),
    line('#ffb8a8', [0.42, -1.4], [-0.02, -1.8], 0.1, { z: 0.12, deep: 0.1 }),
    line('#8a6038', [0.68, -1.4], [0.22, -2.05], 0.22, { z: -0.12, deep: 0.16 }),
    ball('#a2764a', 0.75, -1.15, 0.82, 0.68, { z: 0.06, deep: 0.28 }),
    ball('#ffb8a8', 1.13, -1.1, 0.14, 0.13, { z: 0.2, deep: 0.1 }),
    ball(INK!, 0.86, -1.24, 0.16, 0.18, { z: 0.3, deep: 0.05 }),
  ];
}
/** A note that flies up when it plays. */
export const noteBits = (color: string): readonly Bit[] => [
  ball(color, -0.2, -0.25, 0.7, 0.5, { deep: 0.14, turn: -18 }),
  line(color, [0.08, -0.35], [0.08, -1.6], 0.14, { deep: 0.14 }),
  shape(color, curve([[0.02, -1.65], [0.35, -1.35], [0.62, -0.95], [0.4, -1.12], [0.05, -1.25]], 3), { deep: 0.12 }), // prettier-ignore
];
