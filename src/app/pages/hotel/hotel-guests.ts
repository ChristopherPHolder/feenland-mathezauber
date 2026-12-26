import { ball, type Bit, box, curve, line, shape } from '../../shared/bits/bits';
import { LOOK } from './hotel-look';

/**
 * The twenty guests, one per level, by its number. They are called the same in every language; what they tell is in
 * the messages (`tells1` …). Drawn in a box four units high, floating a little above 0.
 */
export const GUESTS = [
  'Bibi',
  'Otto',
  'Lola',
  'Kuno',
  'Mimi',
  'Rufus',
  'Zita',
  'Bruno',
  'Frida',
  'Pip',
  'Olga',
  'Momo',
  'Edgar',
  'Regina',
  'Nino',
  'Wanda',
  'Emil',
  'Paula',
  'Gustav',
  'Selma',
] as const;
export const guestName = (n: number): string => GUESTS[n - 1]!;

/** A face for every mood; asleep is for whoever has to wait. */
export type GhostFace = 'calm' | 'glad' | 'puzzled' | 'sleepy' | 'yawns';
const { ink: INK, white: WHITE, brass: BRASS, deep: DEEP } = LOOK;
const both = (make: (side: -1 | 1) => readonly Bit[]): readonly Bit[] => [...make(-1), ...make(1)];

/** The colour of the sheet, and what makes this one different. */
interface Look {
  readonly sheet: string;
  readonly shade: string;
  readonly more: readonly Bit[];
}
const glasses = (color: string): readonly Bit[] => [
  ...both((side) => [
    ball(color, side * 0.48, -2.55, 0.86, 0.86, { z: 0.78, deep: 0.06 }),
    ball('#e8f6ff', side * 0.48, -2.55, 0.64, 0.64, { z: 0.82, deep: 0.05 }),
  ]),
  line(color, [-0.08, -2.6], [0.08, -2.6], 0.1, { z: 0.84, deep: 0.05 }),
];
const bow = (color: string, dark: string, x: number, y: number): readonly Bit[] => [
  ball(color, x - 0.36, y, 0.7, 0.56, { z: 0.5, deep: 0.18, turn: 20 }),
  ball(color, x + 0.36, y, 0.7, 0.56, { z: 0.5, deep: 0.18, turn: -20 }),
  ball(dark, x, y, 0.3, 0.32, { z: 0.6, deep: 0.18 }),
];
const LOOKS: readonly Look[] = [
  // Bibi, the smallest, with a bow
  { sheet: '#fff5fa', shade: '#f3cfe0', more: bow('#ec5f92', '#b93a69', 0.5, -3.6) },
  // Otto with a bowler hat and a moustache
  {
    sheet: '#eef3ff',
    shade: '#c5d3f3',
    more: [
      ball('#3b3550', 0, -3.5, 2.3, 0.36, { z: 0.1, deep: 0.8 }),
      ball('#3b3550', 0, -3.75, 1.5, 0.95, { z: 0.15, deep: 0.6 }),
      ...both((side) => [ball('#6b4a2c', side * 0.32, -2.05, 0.7, 0.26, { z: 0.82, deep: 0.1, turn: side * 16 })]), // prettier-ignore
    ],
  },
  // Lola with a flower and a feather boa
  {
    sheet: '#fff3dc',
    shade: '#f1d5a0',
    more: [
      ...Array.from({ length: 7 }, (_, n) => ball(n % 2 ? '#e2473f' : '#f07a6a', -1.05 + n * 0.35, -1.55 + Math.abs(n - 3) * -0.09, 0.5, 0.46, { z: 0.65, deep: 0.25 })), // prettier-ignore
      ball('#ffcf2e', -0.75, -3.45, 0.62, 0.62, { z: 0.5, deep: 0.15 }),
      ball('#e2473f', -0.75, -3.45, 0.3, 0.3, { z: 0.63, deep: 0.1 }),
    ],
  },
  // Kuno, a knight's ghost
  {
    sheet: '#e8eef2',
    shade: '#b9c8d2',
    more: [
      shape('#9fb0bd', curve([[-1.05, -2.95], [-0.85, -3.75], [0, -4], [0.85, -3.75], [1.05, -2.95]], 4), { z: 0.1, deep: 0.85 }), // prettier-ignore
      line('#6f8290', [-1, -3.05], [1, -3.05], 0.2, { z: 0.85, deep: 0.12 }),
      shape('#e2473f', curve([[0, -3.9], [0.35, -4.3], [1.1, -4.1], [0.7, -3.75]], 4), { z: 0.3, deep: 0.2 }), // prettier-ignore
    ],
  },
  // Mimi with a sleeping cap
  {
    sheet: '#f3ecff',
    shade: '#d5c1f2',
    more: [
      shape('#7a62c9', curve([[-0.95, -3.1], [-0.4, -3.9], [0.8, -4.1], [1.6, -3.1], [1, -3.45], [0.95, -3.1]], 4), { z: 0.2, deep: 0.55 }), // prettier-ignore
      box(WHITE, 0, -3.1, 2.05, 0.34, { r: 0.16, z: 0.2, deep: 0.65 }),
      ball(WHITE, 1.6, -3, 0.42, 0.42, { z: 0.35, deep: 0.2 }),
    ],
  },
  // Rufus, a pirate
  {
    sheet: '#eafaf0',
    shade: '#bfe3cb',
    more: [
      shape('#a82a2a', curve([[-1.1, -2.95], [-0.8, -3.7], [0, -3.95], [0.8, -3.7], [1.1, -2.95]], 4), { z: 0.1, deep: 0.8 }), // prettier-ignore
      ...[[-0.5, -3.3], [0.1, -3.5], [0.6, -3.2]].map(([x, y]) => ball(WHITE, x!, y!, 0.2, 0.2, { z: 0.85, deep: 0.06 })), // prettier-ignore
      ball(INK, 0.45, -2.55, 0.64, 0.6, { z: 0.8, deep: 0.08 }),
      line(INK, [-1, -3], [0.9, -2.4], 0.08, { z: 0.8, deep: 0.05 }),
    ],
  },
  // Zita with big glasses
  { sheet: '#eafcff', shade: '#b7dfe9', more: glasses('#c4508c') },
  // Bruno, a cook
  {
    sheet: '#fff9ec',
    shade: '#ecdcb8',
    more: [
      box(WHITE, 0, -3.35, 1.5, 0.5, { r: 0.1, z: 0.15, deep: 0.7 }),
      ...[-0.6, 0, 0.6].map((x, n) => ball(WHITE, x, n === 1 ? -3.9 : -3.75, 1, 0.85, { z: 0.2, deep: 0.5 })), // prettier-ignore
      shape('#e2473f', [[-0.5, -1.7], [0.5, -1.7], [0, -1.2]], { z: 0.75, deep: 0.1 }), // prettier-ignore
    ],
  },
  // Frida with plaits
  {
    sheet: '#fff0ea',
    shade: '#f0c6b4',
    more: both((side) => [
      ...[0, 1, 2].map((n) => ball('#c9772e', side * (1.08 + n * 0.07), -2.6 + n * 0.42, 0.46, 0.5, { z: 0.4, deep: 0.22 })), // prettier-ignore
      ball('#3f7be0', side * 1.24, -1.4, 0.32, 0.26, { z: 0.45, deep: 0.2 }),
      ball('#c9772e', side * 0.45, -3.45, 1.1, 0.5, { z: 0.3, deep: 0.4, turn: side * 18 }),
    ]),
  },
  // Pip, a piper with a feather
  {
    sheet: '#f2ffe6',
    shade: '#cbe6a9',
    more: [
      shape('#3fa95a', curve([[-1.15, -3.05], [-0.4, -3.75], [0.6, -3.85], [1.35, -3.2], [0.4, -3.1]], 4), { z: 0.2, deep: 0.6 }), // prettier-ignore
      line('#e2473f', [0.35, -3.4], [1.15, -4.15], 0.2, { z: 0.8, deep: 0.1 }),
    ],
  },
  // Olga with a pearl necklace and a bun
  {
    sheet: '#f6f0f0',
    shade: '#d9c6c6',
    more: [
      ball('#8f8a99', 0, -3.75, 0.95, 0.75, { z: 0.2, deep: 0.35 }),
      ball('#8f8a99', 0, -3.35, 1.7, 0.6, { z: 0.15, deep: 0.55 }),
      ...Array.from({ length: 7 }, (_, n) => ball(WHITE, -0.72 + n * 0.24, -1.72 + 0.28 * Math.sin((n / 6) * Math.PI), 0.24, 0.24, { z: 0.78, deep: 0.1 })), // prettier-ignore
    ],
  },
  // Momo with headphones
  {
    sheet: '#e9ecff',
    shade: '#bcc5f2',
    more: [
      ...both((side) => [ball('#f08a24', side * 1.08, -2.6, 0.42, 0.8, { z: 0.25, deep: 0.35 })]),
      line('#3b3550', [-1.05, -2.95], [-0.55, -3.55], 0.18, { z: 0.3, deep: 0.2 }),
      line('#3b3550', [-0.55, -3.55], [0.55, -3.55], 0.18, { z: 0.3, deep: 0.2 }),
      line('#3b3550', [0.55, -3.55], [1.05, -2.95], 0.18, { z: 0.3, deep: 0.2 }),
    ],
  },
  // Edgar with a top hat and a bow tie
  {
    sheet: '#e6e4f2',
    shade: '#bab5d6',
    more: [
      box('#2f2a42', 0, -3.3, 2.1, 0.2, { r: 0.1, z: 0.05, deep: 0.95 }),
      box('#2f2a42', 0, -3.75, 1.3, 0.9, { r: 0.08, z: 0.15, deep: 0.7 }),
      box('#c4508c', 0, -3.5, 1.34, 0.22, { r: 0.04, z: 0.17, deep: 0.72 }),
      ...bow('#c4508c', '#8d2f60', 0, -1.6),
    ],
  },
  // Regina, the queen
  {
    sheet: '#fff8d8',
    shade: '#efd894',
    more: [
      shape(BRASS, [[-0.85, -3.2], [-1, -4], [-0.45, -3.6], [0, -4.15], [0.45, -3.6], [1, -4], [0.85, -3.2]], { z: 0.25, deep: 0.5 }), // prettier-ignore
      line(DEEP, [-0.82, -3.24], [0.82, -3.24], 0.16, { z: 0.7, deep: 0.12 }),
      ...[-0.5, 0, 0.5].map((x, n) => ball(['#e2473f', '#3f7be0', '#3fa95a'][n]!, x, -3.4, 0.2, 0.2, { z: 0.76, deep: 0.08 })), // prettier-ignore
    ],
  },
  // Nino with a long striped scarf
  {
    sheet: '#eef9ff',
    shade: '#bddcec',
    more: [
      ...Array.from({ length: 6 }, (_, n) => ball(n % 2 ? '#ffcf2e' : '#3fa95a', -0.95 + n * 0.38, -1.62 + 0.16 * Math.sin((n / 5) * Math.PI), 0.52, 0.44, { z: 0.66, deep: 0.22 })), // prettier-ignore
      ...[0, 1, 2, 3].map((n) => box(n % 2 ? '#ffcf2e' : '#3fa95a', 0.62, -1.3 + n * 0.26, 0.46, 0.27, { r: 0.05, z: 0.78, deep: 0.14 })), // prettier-ignore
    ],
  },
  // Wanda with a big straw hat
  {
    sheet: '#fff4f0',
    shade: '#eec9bd',
    more: [
      ball('#e9c46a', 0, -3.28, 3.1, 0.52, { z: 0.05, deep: 0.95 }),
      ball('#f2d58a', 0, -3.6, 1.5, 1, { z: 0.15, deep: 0.65 }),
      line('#c4508c', [-0.7, -3.42], [0.7, -3.42], 0.2, { z: 0.72, deep: 0.1 }),
      ball('#c4508c', 0.62, -3.5, 0.46, 0.4, { z: 0.8, deep: 0.1 }),
    ],
  },
  // Emil with a beret and a monocle
  {
    sheet: '#f1f4e4',
    shade: '#cfd6b0',
    more: [
      ball('#4a5aa8', 0.12, -3.5, 2.2, 0.72, { z: 0.15, deep: 0.65, turn: 8 }),
      line('#4a5aa8', [0.2, -3.75], [0.26, -4.05], 0.14, { z: 0.3, deep: 0.12 }),
      ball(BRASS, 0.48, -2.55, 0.9, 0.9, { z: 0.78, deep: 0.06 }),
      ball('#e8f6ff', 0.48, -2.55, 0.68, 0.68, { z: 0.82, deep: 0.05 }),
      line(BRASS, [0.86, -2.3], [1.02, -1.6], 0.07, { z: 0.74, deep: 0.05 }),
    ],
  },
  // Paula with a quill and ink all over her sheet
  {
    sheet: '#f7f5ff',
    shade: '#cfcaea',
    more: [
      shape('#8fd3e8', curve([[0.75, -3], [0.95, -3.7], [1.65, -4.3], [1.5, -3.55], [0.95, -2.95]], 4), { z: 0.5, deep: 0.12 }), // prettier-ignore
      line(WHITE, [0.7, -2.85], [1.5, -4.1], 0.07, { z: 0.64, deep: 0.05 }),
      ...[[-0.72, -1.35, 0.44], [-0.38, -1.12, 0.2], [0.55, -0.95, 0.34], [-0.7, -3.15, 0.3]].map(([x, y, r]) => ball('#2d3a8c', x!, y!, r!, r! * 0.86, { z: 0.72, deep: 0.06 })), // prettier-ignore
    ],
  },
  // Gustav, a removal man with a helmet
  {
    sheet: '#fff6e6',
    shade: '#ecd3a4',
    more: [
      shape('#f5a623', curve([[-1.08, -3], [-0.9, -3.7], [0, -4.02], [0.9, -3.7], [1.08, -3]], 4), { z: 0.1, deep: 0.8 }), // prettier-ignore
      box('#d98a0e', 0, -3.02, 2.5, 0.2, { r: 0.1, z: 0.15, deep: 0.95 }),
      box('#ffcf7a', 0, -3.6, 0.34, 0.8, { r: 0.12, z: 0.72, deep: 0.24 }),
    ],
  },
  // Selma with curlers in her hair
  {
    sheet: '#fdeeff',
    shade: '#e3bfe9',
    more: [
      ball('#7b4a2e', 0, -3.4, 1.9, 0.7, { z: 0.15, deep: 0.55 }),
      ...[
        [-0.72, -3.42],
        [0, -3.72],
        [0.72, -3.42],
      ].flatMap(([x, y]) => [
        ball('#ec5f92', x!, y!, 0.62, 0.5, { z: 0.6, deep: 0.26, turn: x! * -24 }),
        ball('#ffb3cd', x!, y!, 0.26, 0.2, { z: 0.84, deep: 0.05 }),
      ]),
    ],
  },
];

const cache = new Map<string, readonly Bit[]>();
export function guestBits(n: number, face: GhostFace): readonly Bit[] {
  const key = `${n} ${face}`;
  let bits = cache.get(key);
  if (!bits) {
    const { sheet, shade, more } = LOOKS[n - 1]!;
    const wide = face === 'glad' ? 0.36 : 0.32;
    bits = [
      // The sheet, with waves at its hem
      shape(sheet, curve([[-1.15, -2.6], [-0.75, -3.4], [0, -3.62], [0.75, -3.4], [1.15, -2.6], [1.25, -1.4], [1.45, -0.35], [1, -0.55], [0.7, -0.15], [0.3, -0.5], [-0.1, -0.12], [-0.5, -0.5], [-0.9, -0.15], [-1.1, -0.55], [-1.5, -0.4], [-1.25, -1.4]], 4), { z: 0.1, deep: 0.55 }), // prettier-ignore
      ball(sheet, 0, -2.45, 2.2, 2.2, { z: 0.15, deep: 0.62 }),
      ball(shade, 0, -0.95, 1.5, 0.5, { z: 0.55, deep: 0.12 }),
      // Little arms
      ...both((side) => [ball(sheet, side * 1.3, face === 'glad' ? -2.15 : -1.65, 0.72, 0.46, { z: 0.4, deep: 0.3, turn: side * (face === 'glad' ? -40 : 24) })]), // prettier-ignore
      ...more,
      ...both((side) => [
        ball('#ff9db5', side * 0.72, -2.15, 0.36, 0.22, { z: 0.76, deep: 0.06 }),
        // Rufus wears a patch over one of them
        ...(n === 6 && side === 1
          ? []
          : face === 'sleepy' || face === 'yawns'
            ? [line(INK, [side * 0.48 - 0.2, -2.5], [side * 0.48 + 0.2, -2.5], 0.12, { z: 0.86, deep: 0.08 })] // prettier-ignore
            : [
                ball(INK, side * 0.45, -2.55, wide, wide * 1.35, { z: 0.84, deep: 0.08 }),
                ball(WHITE, side * 0.45 + 0.05, -2.65, 0.12, 0.14, { z: 0.91, deep: 0.04 }),
              ]),
      ]),
      ...(face === 'glad'
        ? [
            ball('#8d2f49', 0, -1.98, 0.62, 0.5, { z: 0.74, deep: 0.12 }),
            ball(sheet, 0, -2.12, 0.72, 0.34, { z: 0.8, deep: 0.1 }),
          ]
        : face === 'calm'
          ? [line(INK, [-0.18, -2.04], [0, -1.96], 0.09, { z: 0.84, deep: 0.05 }), line(INK, [0, -1.96], [0.18, -2.04], 0.09, { z: 0.84, deep: 0.05 })] // prettier-ignore
          : [ball('#8d2f49', 0, face === 'yawns' ? -1.85 : -1.95, face === 'yawns' ? 0.66 : 0.32, face === 'yawns' ? 0.86 : face === 'sleepy' ? 0.42 : 0.3, { z: 0.78, deep: 0.1 })]), // prettier-ignore
      ...(face === 'puzzled'
        ? both((side) => [line(INK, [side * 0.25, -3.02 - (side > 0 ? 0.12 : 0)], [side * 0.62, -2.96 - (side > 0 ? 0.26 : -0.04)], 0.09, { z: 0.86, deep: 0.05 })]) // prettier-ignore
        : []),
    ];
    cache.set(key, bits);
  }
  return bits;
}
