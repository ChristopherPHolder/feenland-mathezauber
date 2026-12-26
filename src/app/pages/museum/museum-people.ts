import { ball, type Bit, box, curve, line, shape } from '../../shared/bits/bits';
import { both, DARK_GOLD, DARK_WOOD, GOLD, INK, STEEL, WHITE } from './museum-art-old';
import type { KidYear, PersonId } from './museum-things';

/** The people of the museum and its guard, in the same box as the things: four units high. */

interface Look {
  readonly skin: string;
  readonly hair: string;
  /** The clothes: a tunic or a dress with this colour, legs and shoes. */
  readonly cloth: string;
  readonly legs: string;
  readonly shoes: string;
  readonly long?: boolean;
  /** Hair down to the shoulders. */
  readonly longHair?: boolean;
  readonly more: readonly Bit[];
}
function figure({ skin, hair, cloth, legs, shoes, long, longHair, more }: Look): readonly Bit[] {
  return [
    ...both((side) => [
      box(legs, side * 0.32, -0.5, 0.42, 0.8, { r: 0.12, z: 0.2, deep: 0.4 }),
      box(shoes, side * 0.36, -0.13, 0.58, 0.26, { r: 0.12, z: 0.2, deep: 0.6 }),
      line(skin, [side * 0.62, -1.95], [side * 0.92, -1.15], 0.3, { z: 0.25, deep: 0.3 }),
      line(cloth, [side * 0.55, -2], [side * 0.78, -1.55], 0.42, { z: 0.22, deep: 0.38 }),
    ]),
    ...(longHair ? [box(hair, 0, -2.55, 1.7, 1.3, { r: 0.5, z: 0, deep: 0.4 })] : []),
    shape(cloth, [[-0.55, -2.15], [0.55, -2.15], [long ? 0.95 : 0.78, long ? -0.4 : -0.75], [long ? -0.95 : -0.78, long ? -0.4 : -0.75]], { z: 0.1, deep: 0.6 }), // prettier-ignore
    ball(hair, 0, -3.05, 1.72, 1.6, { z: 0.05, deep: 0.5 }),
    ball(skin, 0, -2.88, 1.45, 1.4, { z: 0.2, deep: 0.6 }),
    // A fringe of hair over the forehead
    shape(hair, curve([[-0.74, -3], [-0.55, -3.6], [0, -3.8], [0.55, -3.6], [0.74, -3], [0.4, -3.32], [-0.2, -3.3]], 4), { z: 0.62, deep: 0.16 }), // prettier-ignore
    ...both((side) => [
      ball(INK, side * 0.28, -2.86, 0.17, 0.23, { z: 0.78, deep: 0.08 }),
      ball('#f0907a', side * 0.48, -2.6, 0.24, 0.15, { z: 0.7, deep: 0.08 }),
    ]),
    line(INK, [-0.16, -2.5], [0, -2.44], 0.07, { z: 0.8, deep: 0.04 }),
    line(INK, [0, -2.44], [0.16, -2.5], 0.07, { z: 0.8, deep: 0.04 }),
    ...more,
  ];
}
const [PEACH, TAN, BROWN, OLIVE] = ['#f6c9a0', '#c98a5a', '#8d5a3a', '#e0ab7a'];

export const PEOPLE_ART: Readonly<Record<PersonId, readonly Bit[]>> = {
  stone: figure({
    skin: TAN!,
    hair: '#5a3420',
    cloth: '#b5793f',
    legs: TAN!,
    shoes: '#7a4c28',
    longHair: true,
    more: [
      // Fur, and a necklace of teeth
      ...[[-0.35, -1.7], [0.3, -1.45], [-0.1, -1.05], [0.5, -0.95], [-0.55, -1.15]].map(([x, y]) => ball('#8f5a2a', x!, y!, 0.26, 0.2, { z: 0.68, deep: 0.06 })), // prettier-ignore
      ...[-0.6, -0.3, 0, 0.3, 0.6].map((x) => shape('#a56a34', [[x - 0.2, -0.85], [x + 0.2, -0.85], [x, -0.5]], { z: 0.3, deep: 0.4 })), // prettier-ignore
      ...[-0.36, -0.12, 0.12, 0.36].map((x) => shape(WHITE, [[x - 0.09, -2.13], [x + 0.09, -2.13], [x, -1.88]], { z: 0.75, deep: 0.08 })), // prettier-ignore
      line(WHITE, [-0.3, -3.75], [0.35, -3.95], 0.17, { z: 0.35, deep: 0.17 }),
    ],
  }),
  egypt: figure({
    skin: BROWN!,
    hair: '#231a33',
    cloth: WHITE,
    legs: BROWN!,
    shoes: '#c98f55',
    long: true,
    longHair: true,
    more: [
      line(GOLD, [-0.7, -3.3], [0.7, -3.3], 0.16, { z: 0.75, deep: 0.1 }),
      ball('#2f8f9a', 0, -3.32, 0.22, 0.26, { z: 0.85, deep: 0.08 }),
      // A wide collar of beads
      line('#2f8f9a', [-0.5, -2.02], [0.5, -2.02], 0.2, { z: 0.72, deep: 0.08 }),
      line(GOLD, [-0.56, -1.84], [0.56, -1.84], 0.15, { z: 0.72, deep: 0.08 }),
      line('#c4482f', [-0.58, -1.7], [0.58, -1.7], 0.12, { z: 0.72, deep: 0.08 }),
      line(GOLD, [-0.66, -1.25], [0.66, -1.25], 0.14, { z: 0.72, deep: 0.08 }),
      ...both((side) => [line(INK, [side * 0.38, -2.88], [side * 0.56, -2.94], 0.06, { z: 0.78, deep: 0.05 })]), // prettier-ignore
    ],
  }),
  rome: figure({
    skin: OLIVE!,
    hair: '#4a2f22',
    cloth: WHITE,
    legs: OLIVE!,
    shoes: '#8a5429',
    long: true,
    more: [
      // The toga over one shoulder, and a wreath of laurel
      shape('#b8344a', [[-0.55, -2.15], [-0.15, -2.15], [0.9, -0.75], [0.95, -0.4], [0.3, -0.4]], { z: 0.68, deep: 0.1 }), // prettier-ignore
      ...both((side) => [0.22, 0.45, 0.64].map((x, n) => ball('#6fae4a', side * x, -3.62 + n * 0.16, 0.3, 0.16, { z: 0.72, deep: 0.08, turn: side * (20 + n * 18) }))), // prettier-ignore
    ],
  }),
  knight: figure({
    skin: PEACH!,
    hair: '#c98a3a',
    cloth: '#3f73c4',
    legs: STEEL,
    shoes: '#8593ad',
    more: [
      // A hood of mail, a crown on the tunic, a belt
      shape(STEEL, curve([[-0.85, -2.2], [-0.9, -3.2], [-0.4, -3.85], [0.4, -3.85], [0.9, -3.2], [0.85, -2.2], [0.62, -2.6], [0.6, -3.25], [0, -3.5], [-0.6, -3.25], [-0.62, -2.6]], 4), { z: 0.72, deep: 0.12 }), // prettier-ignore
      line(STEEL, [-0.6, -2.14], [0.6, -2.14], 0.24, { z: 0.65, deep: 0.16 }),
      shape(GOLD, [[-0.32, -1.72], [-0.16, -1.52], [0, -1.78], [0.16, -1.52], [0.32, -1.72], [0.26, -1.3], [-0.26, -1.3]], { z: 0.7, deep: 0.08 }), // prettier-ignore
      line(DARK_WOOD, [-0.7, -1.08], [0.7, -1.08], 0.18, { z: 0.7, deep: 0.08 }),
      box(GOLD, 0, -1.08, 0.26, 0.26, { r: 0.05, z: 0.76, deep: 0.06 }),
    ],
  }),
  granny: figure({
    skin: PEACH!,
    hair: '#8a4b2a',
    cloth: '#33518f',
    legs: WHITE,
    shoes: INK,
    longHair: true,
    more: [
      // A sailor's dress, a straw hat with a ribbon, buttoned boots
      shape(WHITE, [[-0.6, -2.18], [0.6, -2.18], [0.45, -1.8], [0, -1.55], [-0.45, -1.8]], { z: 0.68, deep: 0.08 }), // prettier-ignore
      shape('#c4482f', [[0, -1.72], [0.3, -1.88], [0.24, -1.3], [0, -1.55], [-0.24, -1.3], [-0.3, -1.88]], { z: 0.75, deep: 0.08 }), // prettier-ignore
      line(WHITE, [-0.72, -0.92], [0.72, -0.92], 0.09, { z: 0.7, deep: 0.05 }),
      ball('#ecc977', 0, -3.52, 2.1, 0.5, { z: 0.3, deep: 0.7 }),
      box('#ecc977', 0, -3.78, 1.15, 0.45, { r: 0.18, z: 0.25, deep: 0.7 }),
      line('#c4482f', [-0.55, -3.62], [0.55, -3.62], 0.15, { z: 0.92, deep: 0.06 }),
    ],
  }),
  today: figure({
    skin: TAN!,
    hair: '#2b1d1a',
    cloth: '#f58c3a',
    legs: '#3f5fa8',
    shoes: WHITE,
    more: [
      // A hooded jumper with a star, and a cap the wrong way round
      ball('#ffe27a', 0, -1.5, 0.52, 0.52, { z: 0.68, deep: 0.08 }),
      shape(
        '#f58c3a',
        [
          [-0.14, -1.6],
          [0.2, -1.5],
          [-0.14, -1.38],
        ],
        { z: 0.76, deep: 0.05 },
      ),
      ...both((side) => [line(WHITE, [side * 0.17, -2.1], [side * 0.2, -1.82], 0.07, { z: 0.72, deep: 0.05 })]), // prettier-ignore
      shape('#5fb77a', curve([[-0.86, -3.2], [-0.6, -3.8], [0, -4], [0.6, -3.8], [0.86, -3.2], [0, -3.42]], 4), { z: 0.6, deep: 0.25 }), // prettier-ignore
      line('#3f8f5a', [-0.8, -3.24], [0.8, -3.24], 0.15, { z: 0.84, deep: 0.06 }),
    ],
  }),
};

/** Children who were ten in these years, by their clothes. */
export const KID_ART: Readonly<Record<KidYear, readonly Bit[]>> = {
  1900: figure({
    skin: PEACH!,
    hair: '#8a5a2f',
    cloth: '#6f5a4a',
    legs: '#4a3f3a',
    shoes: INK,
    more: [
      // A flat cap and braces
      ball('#5a4a3f', 0, -3.6, 1.8, 0.7, { z: 0.3, deep: 0.6 }),
      box('#4a3c33', 0.1, -3.36, 1.3, 0.18, { r: 0.08, z: 0.8, deep: 0.25 }),
      box(WHITE, 0, -1.8, 0.6, 0.7, { r: 0.05, z: 0.68, deep: 0.05 }),
      ...both((side) => [line('#33294a', [side * 0.36, -2.1], [side * 0.36, -0.85], 0.12, { z: 0.72, deep: 0.05 })]), // prettier-ignore
    ],
  }),
  1930: figure({
    skin: PEACH!,
    hair: '#d9a441',
    cloth: '#c4607a',
    legs: PEACH!,
    shoes: '#7a3b2a',
    long: true,
    more: [
      // Plaits and an apron
      ...both((side) => [
        line('#d9a441', [side * 0.82, -2.9], [side * 0.95, -1.9], 0.26, { z: 0.35, deep: 0.26 }),
        ball('#c4482f', side * 0.95, -1.95, 0.28, 0.2, { z: 0.4, deep: 0.2 }),
      ]),
      shape(WHITE, [[-0.38, -1.95], [0.38, -1.95], [0.66, -0.55], [-0.66, -0.55]], { z: 0.68, deep: 0.06 }), // prettier-ignore
      box('#f0dfe4', 0, -1, 0.55, 0.36, { r: 0.05, z: 0.74, deep: 0.04 }),
    ],
  }),
  1960: figure({
    skin: PEACH!,
    hair: '#3a2a22',
    cloth: '#d8402f',
    legs: '#54708f',
    shoes: '#5a3420',
    more: [
      // A checked shirt and a parting
      ...[-0.36, 0, 0.36].map((x) => line(WHITE, [x, -2.05], [x * 1.25, -0.85], 0.07, { z: 0.7, deep: 0.04 })), // prettier-ignore
      ...[-1.75, -1.4, -1.05].map((y) => line(WHITE, [-0.62, y], [0.62, y], 0.07, { z: 0.71, deep: 0.04 })), // prettier-ignore
      line('#6a4f40', [-0.3, -3.62], [0.4, -3.42], 0.1, { z: 0.78, deep: 0.05 }),
    ],
  }),
  1990: figure({
    skin: BROWN!,
    hair: '#241a22',
    cloth: '#8b5cd6',
    legs: '#3fb39f',
    shoes: '#ff8fc4',
    more: [
      // Bright zigzags and a tuft of hair on top
      ball('#241a22', 0, -3.92, 0.62, 0.5, { z: 0.25, deep: 0.3 }),
      line('#ffc93d', [-0.24, -3.72], [0.24, -3.72], 0.16, { z: 0.4, deep: 0.2 }),
      ...[-0.6, -0.2, 0.2].flatMap((x) => [
        line('#ffc93d', [x, -1.35], [x + 0.2, -1.65], 0.11, { z: 0.7, deep: 0.05 }),
        line('#ffc93d', [x + 0.2, -1.65], [x + 0.4, -1.35], 0.11, { z: 0.7, deep: 0.05 }),
      ]),
    ],
  }),
  2020: figure({
    skin: TAN!,
    hair: '#5a2f1f',
    cloth: '#4fb7a5',
    legs: '#2f3a5f',
    shoes: '#f3bd3c',
    longHair: true,
    more: [
      // A rainbow on the jumper, glasses
      ...(['#e2574c', '#ffc93d', '#5f8ee0'] as const).map((color, n) => line(color, [-0.42 + n * 0.1, -1.35 - n * 0.02], [0.42 - n * 0.1, -1.35 - n * 0.02], 0.12, { z: 0.7 + n * 0.02, deep: 0.05 })), // prettier-ignore
      ball('#ffc93d', 0, -1.62, 0.4, 0.34, { z: 0.7, deep: 0.05 }),
      ...both((side) => [
        ball('#d8402f', side * 0.29, -2.86, 0.52, 0.5, { z: 0.72, deep: 0.05 }),
        ball(TAN!, side * 0.29, -2.86, 0.38, 0.36, { z: 0.75, deep: 0.05 }),
        ball(INK, side * 0.28, -2.86, 0.16, 0.22, { z: 0.79, deep: 0.05 }),
      ]),
      line('#d8402f', [-0.06, -2.88], [0.06, -2.88], 0.07, { z: 0.78, deep: 0.05 }),
    ],
  }),
};

export type GuardFace = 'glad' | 'worried';
/** The night guard: a dodo with a cap and a lantern. */
export const guardBits = (face: GuardFace): readonly Bit[] => [
  ...both((side) => [
    line(DARK_GOLD, [side * 0.38, -0.7], [side * 0.38, -0.15], 0.2, { z: 0.3, deep: 0.25 }),
    box(DARK_GOLD, side * 0.44, -0.1, 0.62, 0.2, { r: 0.1, z: 0.25, deep: 0.6 }),
  ]),
  // Body, belly, tail, wings
  ball('#7f93b8', 0, -1.45, 2.3, 2, { deep: 0.7 }),
  ball('#e6ecf6', 0.05, -1.3, 1.45, 1.5, { z: 0.45, deep: 0.35 }),
  ...[[-1.15, -2.1], [-1.35, -1.8], [-1.2, -1.5]].map(([x, y]) => ball('#eef3fb', x!, y!, 0.6, 0.4, { z: 0.1, deep: 0.2, turn: 30 })), // prettier-ignore
  ball('#66799e', -0.85, -1.4, 0.55, 1.15, { z: 0.45, deep: 0.28, turn: 12 }),
  ball('#66799e', 1, -1.6, 0.5, 1, { z: 0.4, deep: 0.28, turn: -42 }),
  // Neck and head with the big beak
  box('#7f93b8', 0, -2.4, 0.95, 1.1, { r: 0.4, z: 0.1, deep: 0.6 }),
  ball('#7f93b8', 0.05, -2.95, 1.35, 1.2, { z: 0.15, deep: 0.65 }),
  shape('#f2c15a', curve([[0.35, -3.15], [1.15, -3.1], [1.65, -2.6], [1.45, -2.25], [1.25, -2.55], [0.4, -2.6]], 4), { z: 0.45, deep: 0.4 }), // prettier-ignore
  line(DARK_GOLD, [0.55, -2.78], [1.35, -2.68], 0.07, { z: 0.86, deep: 0.05 }),
  ball(WHITE, 0.2, -3.05, 0.44, 0.48, { z: 0.72, deep: 0.14 }),
  ball(INK, 0.26, -3.03, 0.22, 0.26, { z: 0.84, deep: 0.08 }),
  ...(face === 'worried'
    ? [line(INK, [-0.05, -3.34], [0.36, -3.46], 0.09, { z: 0.86, deep: 0.05 })]
    : []),
  // The cap
  shape('#33518f', curve([[-0.72, -3.3], [-0.75, -3.8], [0, -4.05], [0.8, -3.8], [0.72, -3.35]], 4), { z: 0.15, deep: 0.65 }), // prettier-ignore
  box(INK, 0.35, -3.36, 1.25, 0.16, { r: 0.08, z: 0.4, deep: 0.55 }),
  ball(GOLD, 0.05, -3.65, 0.34, 0.34, { z: 0.8, deep: 0.1 }),
  // The lantern
  line(INK, [1.45, -1.95], [1.45, -1.7], 0.08, { z: 0.6, deep: 0.1 }),
  box(INK, 1.45, -1.62, 0.55, 0.14, { r: 0.05, z: 0.4, deep: 0.45 }),
  box('#ffe27a', 1.45, -1.25, 0.46, 0.62, { r: 0.08, z: 0.42, deep: 0.4 }),
  box(INK, 1.45, -0.9, 0.55, 0.14, { r: 0.05, z: 0.4, deep: 0.45 }),
];

/** The trolley on which the things roll in: its top is at 0, and it is four units wide. */
export const TROLLEY_HIGH = 1.1;
export const TROLLEY: readonly Bit[] = [
  box(GOLD, 0, 0.17, 4.2, 0.34, { r: 0.12, deep: 1.6 }),
  box('#a8344a', 0, 0.03, 3.9, 0.16, { r: 0.06, z: 0.05, deep: 1.5 }),
  line(DARK_GOLD, [-2.05, 0.1], [-2.5, -1.5], 0.16, { z: 0.6, deep: 0.2 }),
  line(DARK_GOLD, [-2.7, -1.5], [-2.3, -1.5], 0.2, { z: 0.6, deep: 0.3 }),
  ...both((side) => [
    line(DARK_GOLD, [side * 1.4, 0.3], [side * 1.4, 0.7], 0.2, { z: 0.8, deep: 0.2 }),
    ball(INK, side * 1.4, 0.78, 0.62, 0.62, { z: 0.9, deep: 0.2 }),
    ball(STEEL, side * 1.4, 0.78, 0.26, 0.26, { z: 1.05, deep: 0.1 }),
  ]),
];

/** A thing that nobody may see yet: wrapped up, with a bow. */
export const PARCEL: readonly Bit[] = [
  box('#7a5ab8', 0, -1.45, 2.9, 2.9, { r: 0.14, deep: 0.95 }),
  box('#ffc93d', 0, -1.45, 0.42, 2.92, { r: 0.04, z: 0, deep: 1.02 }),
  box('#ffc93d', 0, -1.45, 2.92, 0.42, { r: 0.04, z: 0, deep: 1.02 }),
  ...both((side) => [
    ball('#ffc93d', side * 0.5, -3.2, 0.95, 0.6, { z: 0.35, deep: 0.25, turn: side * -24 }),
    ball('#c98a1d', side * 0.5, -3.2, 0.45, 0.24, { z: 0.55, deep: 0.12, turn: side * -24 }),
  ]),
  ball('#ffc93d', 0, -3.02, 0.42, 0.4, { z: 0.45, deep: 0.25 }),
];
