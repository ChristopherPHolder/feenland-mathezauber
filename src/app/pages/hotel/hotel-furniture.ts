import { ball, type Bit, box, curve, line, shape } from '../../shared/bits/bits';
import { LOOK } from './hotel-look';
import type { Piece } from './hotel-room';

const { wood: WOOD, dark: DARK, brass: BRASS, deep: DEEP, ink: INK, white: WHITE } = LOOK;
/** The sofa has a colour that nothing on the trolley has. */
const [SOFA, SOFA_DARK, SOFA_PALE] = ['#c98a7a', '#9c6254', '#e3b0a0'];
const both = (make: (side: -1 | 1) => readonly Bit[]): readonly Bit[] => [...make(-1), ...make(1)];

/**
 * The furniture in units, with the floor at 0 and `y` going down, as wide as `SHAPES` says. `back` is
 * behind the things that lie in or under it, `front` before them.
 */
export interface Furniture {
  readonly back: readonly Bit[];
  readonly front: readonly Bit[];
}
/** How far in front of the wall things lie in a piece. */
export const THING_Z = 0.55;
/** … and the front boards of chest and bathtub. */
const FRONT_Z = 0.95;

export const FURNITURE: Readonly<Record<Piece, Furniture>> = {
  // A high bed with room under it
  bed: {
    back: [
      box(DARK, -0.8, -0.95, 0.13, 1.9, { r: 0.06, z: 0.1, deep: 1 }),
      box(DARK, 0.8, -0.66, 0.13, 1.32, { r: 0.06, z: 0.1, deep: 1 }),
      ball(BRASS, -0.8, -1.95, 0.2, 0.2, { z: 0.6, deep: 0.1 }),
      ball(BRASS, 0.8, -1.37, 0.2, 0.2, { z: 0.6, deep: 0.1 }),
      box(WOOD, -0.74, -1.5, 0.06, 0.7, { r: 0.03, z: 0.15, deep: 0.9 }),
      box(WOOD, 0, -0.92, 1.6, 0.14, { r: 0.05, z: 0.1, deep: 1 }),
      box(WHITE, 0.02, -1.02, 1.5, 0.14, { r: 0.07, z: 0.12, deep: 0.96 }),
      box('#6fb6d8', 0.22, -1.03, 1.1, 0.13, { r: 0.06, z: 0.12, deep: 1 }),
      ball(WHITE, -0.52, -1.14, 0.42, 0.18, { z: 0.35, deep: 0.35 }),
    ],
    front: [],
  },
  table: {
    back: [
      ...both((side) => [
        line(DARK, [side * 0.52, -1.1], [side * 0.58, -0.04], 0.1, { z: 0.3, deep: 0.12 }),
        line(DARK, [side * 0.5, -1.1], [side * 0.52, -0.1], 0.09, { z: 0.05, deep: 0.1 }),
      ]),
      box(DARK, 0, -1.08, 1.16, 0.12, { r: 0.03, z: 0.1, deep: 0.6 }),
      box(WOOD, 0, -1.16, 1.4, 0.12, { r: 0.05, z: 0, deep: 1.05 }),
    ],
    front: [],
  },
  chair: {
    back: [
      ...both((side) => [
        line(DARK, [side * 0.34, -0.95], [side * 0.36, -0.04], 0.09, { z: 0.65, deep: 0.1 }),
        line(DARK, [side * 0.33, -2.05], [side * 0.33, -0.1], 0.09, { z: 0.02, deep: 0.1 }),
      ]),
      box('#d8596f', 0, -1.72, 0.62, 0.56, { r: 0.2, z: 0.05, deep: 0.1 }),
      box(WOOD, 0, -2.06, 0.82, 0.14, { r: 0.07, z: 0.02, deep: 0.14 }),
      box(WOOD, 0, -0.92, 0.88, 0.11, { r: 0.05, z: 0.02, deep: 0.9 }),
      box('#d8596f', 0, -0.98, 0.8, 0.1, { r: 0.05, z: 0.06, deep: 0.84 }),
    ],
    front: [],
  },
  // An open trunk: what lies in it looks out over its front
  chest: {
    back: [
      shape(DARK, curve([[-0.56, -0.7], [-0.5, -1.2], [0, -1.32], [0.5, -1.2], [0.56, -0.7]], 4), { z: 0, deep: 0.1 }), // prettier-ignore
      box(INK, 0, -0.42, 1.04, 0.72, { r: 0.04, z: 0.1, deep: 0.05 }),
      ...both((side) => [box(DARK, side * 0.54, -0.36, 0.08, 0.72, { r: 0.02, z: 0.1, deep: 0.9 })]), // prettier-ignore
      box(DARK, 0, -0.04, 1.1, 0.08, { r: 0.02, z: 0.1, deep: 0.9 }),
    ],
    front: [
      box(WOOD, 0, -0.3, 1.15, 0.6, { r: 0.05, z: FRONT_Z, deep: 0.1 }),
      ...both((side) => [box(BRASS, side * 0.42, -0.3, 0.1, 0.61, { r: 0.02, z: FRONT_Z + 0.02, deep: 0.1 })]), // prettier-ignore
      box(BRASS, 0, -0.44, 0.2, 0.22, { r: 0.04, z: FRONT_Z + 0.02, deep: 0.11 }),
      ball(INK, 0, -0.43, 0.06, 0.08, { z: FRONT_Z + 0.12, deep: 0.03 }),
    ],
  },
  tub: {
    back: [
      box('#c6d3e4', 0, -0.52, 1.34, 0.44, { r: 0.12, z: 0.1, deep: 0.08 }),
      line(BRASS, [0.6, -0.5], [0.6, -1.22], 0.09, { z: 0.15, deep: 0.1 }),
      line(BRASS, [0.6, -1.22], [0.34, -1.22], 0.09, { z: 0.15, deep: 0.1 }),
      line(BRASS, [0.34, -1.22], [0.34, -1.1], 0.09, { z: 0.15, deep: 0.1 }),
      ball('#d8596f', 0.6, -1.3, 0.16, 0.12, { z: 0.15, deep: 0.1 }),
    ],
    front: [
      ...both((side) => [ball(BRASS, side * 0.46, -0.08, 0.2, 0.2, { z: FRONT_Z - 0.1, deep: 0.12 })]), // prettier-ignore
      shape(WHITE, curve([[-0.74, -0.68], [0.74, -0.68], [0.66, -0.28], [0.42, -0.1], [-0.42, -0.1], [-0.66, -0.28]], 4), { z: FRONT_Z - 0.25, deep: 0.3 }), // prettier-ignore
      line('#dfe7f1', [-0.7, -0.68], [0.7, -0.68], 0.12, { z: FRONT_Z - 0.2, deep: 0.3 }),
      // Bubbles
      ...[[-0.5, -0.76, 0.2], [-0.32, -0.8, 0.26], [0.44, -0.78, 0.24], [0.6, -0.74, 0.16]].map(([x, y, r]) => ball('#ffffff', x!, y!, r!, r!, { z: FRONT_Z - 0.15, deep: 0.1 })), // prettier-ignore
    ],
  },
  // A wardrobe without doors: one compartment, and room on top
  wardrobe: {
    back: [
      box(INK, 0, -1.25, 1.04, 2.1, { r: 0.04, z: 0, deep: 0.05 }),
      box('#4b2f1c', 0, -1.25, 0.98, 2.04, { r: 0.03, z: 0.04, deep: 0.03 }),
      ...both((side) => [box(WOOD, side * 0.55, -1.2, 0.1, 2.36, { r: 0.03, z: 0, deep: 0.95 })]),
      box(WOOD, 0, -2.32, 1.24, 0.18, { r: 0.05, z: 0, deep: 1.02 }),
      box(WOOD, 0, -0.17, 1.2, 0.26, { r: 0.03, z: 0, deep: 0.95 }),
      line(BRASS, [-0.48, -1.95], [0.48, -1.95], 0.05, { z: 0.35, deep: 0.05 }),
      // Two hangers
      ...[-0.22, 0.18].flatMap((x) => [
        line(DEEP, [x, -1.94], [x, -1.82], 0.03, { z: 0.38, deep: 0.05 }),
        line(DEEP, [x - 0.18, -1.7], [x, -1.82], 0.045, { z: 0.38, deep: 0.05 }),
        line(DEEP, [x + 0.18, -1.7], [x, -1.82], 0.045, { z: 0.38, deep: 0.05 }),
      ]),
    ],
    front: [],
  },
  // What is behind it looks out over its back
  sofa: {
    back: [],
    front: [
      ...both((side) => [
        box(DARK, side * 0.78, -0.07, 0.12, 0.16, { r: 0.04, z: 1.1, deep: 0.14 }),
      ]),
      box(SOFA_DARK, 0, -0.82, 1.66, 1.24, { r: 0.24, z: 0.72, deep: 0.16 }),
      ...both((side) => [
        box(SOFA, side * 0.39, -0.98, 0.74, 0.8, { r: 0.18, z: 0.8, deep: 0.14 }),
      ]),
      box(SOFA_DARK, 0, -0.3, 1.66, 0.36, { r: 0.08, z: 0.76, deep: 0.56 }),
      ...both((side) => [
        box(SOFA_PALE, side * 0.39, -0.53, 0.76, 0.22, { r: 0.09, z: 0.8, deep: 0.56 }),
      ]),
      ...both((side) => [
        box(SOFA, side * 0.83, -0.5, 0.24, 0.8, { r: 0.12, z: 0.74, deep: 0.62 }),
        ball(SOFA_PALE, side * 0.83, -0.8, 0.16, 0.16, { z: 1.36, deep: 0.04 }),
      ]),
    ],
  },
  // Its upper side is at 0
  shelf: {
    back: [
      box(WOOD, 0, 0.06, 1.6, 0.12, { r: 0.04, z: 0, deep: 0.9 }),
      ...both((side) => [line(BRASS, [side * 0.55, 0.16], [side * 0.55, 0.42], 0.07, { z: 0.05, deep: 0.08 }), line(BRASS, [side * 0.55, 0.42], [side * 0.55, 0.14], 0.06, { z: 0.45, deep: 0.08 })]), // prettier-ignore
    ],
    front: [],
  },
};

/** The luggage trolley: its platform is at 0 and `wide` units long. */
export const trolleyBits = (wide: number): readonly Bit[] => [
  box('#8d2f49', 0, 0.03, wide - 0.1, 0.1, { r: 0.04, z: 0.02, deep: 1.05 }),
  box(BRASS, 0, 0.12, wide, 0.12, { r: 0.05, deep: 1.1 }),
  ...both((side) => [
    ball(INK, side * (wide / 2 - 0.4), 0.27, 0.24, 0.24, { z: 0.8, deep: 0.1 }),
    ball(BRASS, side * (wide / 2 - 0.4), 0.27, 0.1, 0.1, { z: 0.88, deep: 0.05 }),
  ]),
];
/** The window with the moon in it: its lower edge is at 0, two units high. */
export const WINDOW: readonly Bit[] = [
  box(LOOK.rail, 0, -1, 1.72, 2.1, { r: 0.1, deep: 0.08 }),
  box(LOOK.night, 0, -1, 1.5, 1.88, { r: 0.05, z: 0.07, deep: 0.02 }),
];
export const WINDOW_BARS: readonly Bit[] = [
  box(LOOK.rail, 0, -1, 0.07, 1.88, { r: 0.02, z: 0.14, deep: 0.05 }),
  box(LOOK.rail, 0, -1, 1.5, 0.07, { r: 0.02, z: 0.14, deep: 0.05 }),
  box(LOOK.rail, 0, 0.05, 1.96, 0.13, { r: 0.05, z: 0, deep: 0.35 }),
  ...both((side) => [
    shape('#d8596f', curve([[side * 1.02, -2.1], [side * 0.5, -2.1], [side * 0.66, -1.2], [side * 0.8, -0.85], [side * 0.78, 0], [side * 1.08, 0]], 4), { z: 0.16, deep: 0.1 }), // prettier-ignore
    line(BRASS, [side * 0.74, -0.86], [side * 1.04, -0.86], 0.07, { z: 0.2, deep: 0.1 }),
  ]),
  line(BRASS, [-1.12, -2.12], [1.12, -2.12], 0.08, { z: 0.2, deep: 0.1 }),
];
