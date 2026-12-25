import { cellsOf, type Part } from './robots-parts';
import { INK, type RobotLook } from './robots-looks';

/**
 * Robots and their parts as lists of simple shapes, one unit a square of the belly and `y` going
 * down. The flat scene draws the list as SVG, and the 3D world makes a solid of every shape, so both
 * show the same robot.
 */
export interface Bit {
  readonly kind: 'box' | 'ball' | 'line';
  readonly color: string;
  /** The middle; a line goes from here … */
  readonly x: number;
  readonly y: number;
  /** … to there. For the others the width and the height. */
  readonly w: number;
  readonly h: number;
  /** How round a box is, and how thick a line. */
  readonly r: number;
  /** In degrees, to the right. */
  readonly turn: number;
  /** How far it stands out in front of what is behind it, and how thick it is. */
  readonly z: number;
  readonly deep: number;
}
interface More {
  readonly z?: number;
  readonly deep?: number;
  readonly r?: number;
  readonly turn?: number;
}
const box = (color: string, x: number, y: number, w: number, h: number, more: More = {}): Bit => ({
  kind: 'box',
  color,
  x,
  y,
  w,
  h,
  r: Math.min(more.r ?? 0.12, w / 2, h / 2),
  turn: more.turn ?? 0,
  z: more.z ?? 0,
  deep: more.deep ?? 0.12,
});
const ball = (color: string, x: number, y: number, w: number, h = w, more: More = {}): Bit => ({
  ...box(color, x, y, w, h, more),
  kind: 'ball',
});
const line = (
  color: string,
  [x, y]: readonly [number, number],
  [toX, toY]: readonly [number, number],
  thick: number,
  more: More = {},
): Bit => ({ ...box(color, x, y, toX, toY, more), kind: 'line', w: toX, h: toY, r: thick });

// ---- The gadgets on the parts ------------------------------------------------------------------------

const METAL = '#e9e4f5';
const BRASS = '#ffd257';
type Gadget = (x: number, y: number) => readonly Bit[];
const gear =
  (size: number, color: string = BRASS): Gadget =>
  (x, y) => [
    ...[0, 45, 90, 135].map((turn) => box(color, x, y, size, size * 0.24, { turn, r: 0.03 })),
    ball(color, x, y, size * 0.76),
    ball(INK, x, y, size * 0.26, size * 0.26, { z: 0.05 }),
  ];
const screw: Gadget = (x, y) => [
  ball(METAL, x, y, 0.26),
  box(INK, x, y, 0.2, 0.05, { turn: 35, r: 0.02, z: 0.05 }),
];
const light =
  (color: string): Gadget =>
  (x, y) => [
    ball(METAL, x, y, 0.56),
    ball(color, x, y, 0.42, 0.42, { z: 0.06 }),
    ball('#ffffff', x - 0.08, y - 0.09, 0.12, 0.12, { z: 0.14 }),
  ];
const dial: Gadget = (x, y) => [
  ball(INK, x, y, 0.68),
  ball('#ffffff', x, y, 0.56, 0.56, { z: 0.03 }),
  line('#e0405a', [x, y], [x + 0.13, y - 0.15], 0.05, { z: 0.08 }),
  ball(INK, x, y, 0.1, 0.1, { z: 0.08 }),
];
const flash =
  (size: number): Gadget =>
  (x, y) => [
    line(BRASS, [x + size * 0.18, y - size * 0.5], [x - size * 0.2, y + size * 0.05], size * 0.17),
    line(BRASS, [x - size * 0.2, y + size * 0.05], [x + size * 0.2, y - size * 0.05], size * 0.17),
    line(BRASS, [x + size * 0.2, y - size * 0.05], [x - size * 0.18, y + size * 0.5], size * 0.17),
  ];
const note: Gadget = (x, y) => [
  ball('#ffffff', x - 0.09, y + 0.16, 0.24, 0.19),
  line('#ffffff', [x + 0.01, y + 0.14], [x + 0.01, y - 0.22], 0.06),
  line('#ffffff', [x + 0.01, y - 0.22], [x + 0.18, y - 0.1], 0.07),
];
const link: Gadget = (x, y) => [
  ball(METAL, x, y, 0.5, 0.36),
  ball('#4aa7ab', x, y, 0.28, 0.15, { z: 0.05 }),
];

const wire = (
  color: string,
  thick: number,
  ...points: readonly (readonly [number, number])[]
): readonly Bit[] =>
  points.slice(1).map((to, n) => line(color, points[n]!, to, thick, { deep: thick }));

/** What sits on each part, drawn the way the part lies before anybody turns it. */
export const GADGETS: Readonly<Record<Part, readonly Bit[]>> = {
  fuse: [...light('#ff7a5c')(0.5, 0.5), ...screw(1.5, 0.5)],
  spring: wire(
    METAL,
    0.11,
    [0.3, 0.5],
    ...Array.from({ length: 9 }, (_, n) => [0.5 + n * 0.25, n % 2 ? 0.76 : 0.24] as const),
    [2.7, 0.5],
  ),
  horn: [...dial(0.5, 0.5), ...screw(1.5, 0.5), ...screw(0.5, 1.5)],
  pipe: [
    ...wire(METAL, 0.32, [0.5, 0.5], [3.5, 0.5]),
    ...[0.5, 1.5, 2.5, 3.5].map((x) => box('#4f9a2c', x, 0.5, 0.18, 0.5, { z: 0.1 })),
  ],
  crank: [
    ...gear(0.72)(0.5, 0.5),
    ...gear(0.5, METAL)(1.5, 0.5),
    ...screw(2.5, 0.5),
    ...screw(0.5, 1.5),
  ],
  propeller: [
    ball(METAL, 0.92, 0.5, 1, 0.3, { turn: -8 }),
    ball(METAL, 2.08, 0.5, 1, 0.3, { turn: -8 }),
    ball('#ff5f5f', 1.5, 0.5, 0.36, 0.36, { z: 0.06 }),
    ...screw(1.5, 1.5),
  ],
  battery: [
    ...flash(1.15)(1, 1.08),
    box(METAL, 0.45, 0.32, 0.32, 0.09),
    box(METAL, 0.45, 0.32, 0.09, 0.32),
    box(METAL, 1.55, 0.32, 0.32, 0.09),
  ],
  cable: [
    ...wire('#c93a7c', 0.2, [0.5, 0.5], [1.5, 0.5], [1.5, 1.5], [2.5, 1.5]),
    box(METAL, 0.45, 0.5, 0.3, 0.42, { z: 0.05 }),
    box(METAL, 2.55, 1.5, 0.3, 0.42, { z: 0.05 }),
  ],
  motor: [...gear(1.3)(1, 1), ...light('#7ff08a')(0.5, 2.5)],
  lever: [
    ...wire(METAL, 0.18, [0.5, 0.5], [3.3, 0.5]),
    ball('#ff5f5f', 3.45, 0.5, 0.52, 0.52, { z: 0.04 }),
    ...gear(0.5)(0.5, 0.5),
    ...screw(0.5, 1.5),
  ],
  magnet: [
    box('#ffffff', 0.5, 0.36, 0.74, 0.44, { r: 0.08 }),
    box('#ffffff', 2.5, 0.36, 0.74, 0.44, { r: 0.08 }),
    ...flash(0.66)(1.5, 1.5),
    ...screw(0.5, 1.5),
    ...screw(2.5, 1.5),
  ],
  bracket: [
    ...note(0.5, 0.5),
    ...note(0.5, 1.5),
    ...dial(0.5, 2.5),
    ...note(1.5, 2.5),
    ...note(2.5, 2.5),
  ],
  hammer: [
    ...dial(1.5, 0.5),
    ...light('#ff7a5c')(0.5, 0.5),
    ...light('#7ff08a')(2.5, 0.5),
    ...screw(1.5, 1.5),
    ...screw(1.5, 2.5),
  ],
  chain: cellsOf('##../.###').flatMap(([x, y]) => link(x + 0.5, y + 0.5)),
  key: [
    ball(METAL, 0.55, 0.5, 0.66),
    ball('#c9ae22', 0.55, 0.5, 0.3, 0.3, { z: 0.05 }),
    ...wire(METAL, 0.18, [0.8, 0.5], [3.6, 0.5]),
    ...wire(METAL, 0.18, [1.5, 0.5], [1.5, 1.55]),
    box(METAL, 3.35, 0.68, 0.18, 0.36, { r: 0.04 }),
  ],
  stairs: [
    ...light('#ff7a5c')(0.5, 0.5),
    ...screw(0.5, 1.5),
    ...light('#ffd257')(1.5, 1.5),
    ...screw(1.5, 2.5),
    ...light('#7fd0ff')(2.5, 2.5),
  ],
};

// ---- The robot ------------------------------------------------------------------------------------------

/** A group of shapes round a point of its own: the neck, a shoulder, the hips. */
export interface Limb {
  readonly x: number;
  readonly y: number;
  readonly bits: readonly Bit[];
}
export interface Figure {
  readonly body: Limb;
  readonly head: Limb;
  readonly arms: readonly [Limb, Limb];
  readonly feet: Limb;
  /** The eyes, seen from the neck. */
  readonly eyes: readonly { readonly x: number; readonly y: number; readonly r: number }[];
  readonly mouth: { readonly x: number; readonly y: number; readonly w: number };
  /** The lamp on top, seen from the neck: it glows once somebody is awake. */
  readonly tip: { readonly x: number; readonly y: number };
}
/** How far the body reaches round the belly, in squares. */
export const RIM = 0.42;
/** The head and the feet at their full size. */
export const HEAD_HIGH = 2.05;
export const FEET_HIGH = 0.72;

function headBits(look: RobotLook, k: number): readonly Bit[] {
  const { color, dark, light: pale, accent } = look;
  const mid = -0.82 * k;
  switch (look.head) {
    case 'dome':
      return [
        ball(color, 0, mid, 2.1 * k, 1.75 * k, { deep: 0.8 }),
        box(dark, 0, -0.16 * k, 1.8 * k, 0.24 * k, { z: 0.1, deep: 0.5 }),
        ball(pale, -0.5 * k, -1.32 * k, 0.5 * k, 0.24 * k, { z: 0.42, turn: -28 }),
      ];
    case 'screen':
      return [
        box(color, 0, mid, 2.35 * k, 1.5 * k, { r: 0.26 * k, deep: 0.6 }),
        box('#23305a', 0, mid, 1.95 * k, 1.12 * k, { r: 0.18 * k, z: 0.58, deep: 0.06 }),
        box(accent, 1.24 * k, mid, 0.2 * k, 0.6 * k, { z: -0.1 }),
        box(accent, -1.24 * k, mid, 0.2 * k, 0.6 * k, { z: -0.1 }),
      ];
    case 'pot':
      return [
        box(color, 0, mid + 0.08 * k, 2 * k, 1.35 * k, { r: 0.46 * k, deep: 0.65 }),
        box(dark, 0, -1.44 * k, 2.2 * k, 0.22 * k, { r: 0.1 * k, z: 0.12, deep: 0.6 }),
        ball(accent, 1.06 * k, mid, 0.3 * k, 0.5 * k, { z: -0.05 }),
        ball(accent, -1.06 * k, mid, 0.3 * k, 0.5 * k, { z: -0.05 }),
      ];
    case 'cat':
      return [
        box(color, -0.66 * k, -1.52 * k, 0.56 * k, 0.56 * k, { turn: 45, r: 0.08, deep: 0.3 }),
        box(color, 0.66 * k, -1.52 * k, 0.56 * k, 0.56 * k, { turn: 45, r: 0.08, deep: 0.3 }),
        box(accent, -0.66 * k, -1.54 * k, 0.26 * k, 0.26 * k, { turn: 45, r: 0.04, z: 0.26 }),
        box(accent, 0.66 * k, -1.54 * k, 0.26 * k, 0.26 * k, { turn: 45, r: 0.04, z: 0.26 }),
        box(color, 0, mid + 0.04 * k, 2.1 * k, 1.36 * k, { r: 0.4 * k, deep: 0.65 }),
        ...[-1, 1].flatMap((side) =>
          [-0.08, 0.1].map((y) =>
            line(
              dark,
              [side * 0.78 * k, mid + (0.22 + y) * k],
              [side * 1.24 * k, mid + (0.16 + y * 2.2) * k],
              0.05 * k,
              { z: 0.36 },
            ),
          ),
        ),
      ];
    case 'box':
      return [
        box(color, 0, mid, 2.1 * k, 1.42 * k, { r: 0.2 * k, deep: 0.65 }),
        box(pale, 0, -1.37 * k, 1.7 * k, 0.12 * k, { r: 0.05, z: 0.62, deep: 0.05 }),
        ball(dark, 1.1 * k, mid, 0.34 * k, 0.34 * k, { z: -0.05 }),
        ball(dark, -1.1 * k, mid, 0.34 * k, 0.34 * k, { z: -0.05 }),
      ];
  }
}
function topBits({ top, dark, accent }: RobotLook, k: number) {
  const y = -1.56 * k;
  const tip = { x: 0, y: y - 0.36 * k };
  switch (top) {
    case 'ball':
      return { tip, bits: [line(dark, [0, y + 0.12 * k], [0, y - 0.3 * k], 0.08 * k)] };
    case 'spring':
      return {
        tip,
        bits: wire(
          dark,
          0.06 * k,
          ...[0.12, 0.02, -0.08, -0.18, -0.3].map(
            (up, n) => [(n % 2 ? 0.12 : -0.12) * k, y + up * k] as const,
          ),
        ),
      };
    case 'twin':
      return {
        tip: { x: 0.42 * k, y: y - 0.3 * k },
        bits: [
          line(dark, [0.18 * k, y + 0.14 * k], [0.42 * k, y - 0.24 * k], 0.07 * k),
          line(dark, [-0.18 * k, y + 0.14 * k], [-0.42 * k, y - 0.24 * k], 0.07 * k),
          ball(accent, -0.42 * k, y - 0.3 * k, 0.26 * k, 0.26 * k),
        ],
      };
    case 'propeller':
      return {
        tip,
        bits: [
          line(dark, [0, y + 0.12 * k], [0, y - 0.2 * k], 0.1 * k),
          ball(accent, -0.42 * k, y - 0.2 * k, 0.8 * k, 0.2 * k, { turn: 6 }),
          ball(accent, 0.42 * k, y - 0.2 * k, 0.8 * k, 0.2 * k, { turn: 6 }),
        ],
      };
    case 'funnel':
      return {
        tip: { x: 0, y: y - 0.32 * k },
        bits: [
          box(dark, 0, y - 0.02 * k, 0.34 * k, 0.4 * k, { r: 0.05 }),
          box(accent, 0, y - 0.22 * k, 0.6 * k, 0.16 * k, { r: 0.06, z: 0.06 }),
        ],
      };
    case 'crown':
      return {
        tip,
        bits: [
          box(accent, 0, y + 0.02 * k, 1.1 * k, 0.26 * k, { r: 0.05, z: 0.05 }),
          ...[-0.42, 0, 0.42].flatMap((x) => [
            box(accent, x * k, y - 0.14 * k, 0.26 * k, 0.26 * k, { turn: 45, r: 0.03 }),
          ]),
        ],
      };
  }
}
function feetBits({ feet, dark, accent }: RobotLook, wide: number): readonly Bit[] {
  const apart = Math.min(wide * 0.27, 1.1);
  switch (feet) {
    case 'shoes':
      return [-1, 1].flatMap((side) => [
        box(dark, side * apart, 0.16, 0.34, 0.5),
        box(accent, side * (apart + 0.07), 0.52, 0.86, 0.34, { r: 0.16, deep: 0.6, z: 0.05 }),
      ]);
    case 'wheels':
      return [-1, 1].flatMap((side) => [
        box(dark, side * apart, 0.12, 0.3, 0.4),
        ball(INK, side * apart, 0.42, 0.62, 0.62, { deep: 0.24, z: 0.05 }),
        ball(accent, side * apart, 0.42, 0.3, 0.3, { z: 0.2 }),
      ]);
    case 'track':
      return [
        box(dark, 0, 0.1, wide * 0.4, 0.4),
        box(INK, 0, 0.42, Math.min(wide * 0.86, 3.4), 0.58, { r: 0.28, deep: 0.5 }),
        ...[-1, 0, 1].map((side) =>
          ball(accent, side * Math.min(wide * 0.28, 1.1), 0.42, 0.34, 0.34, { z: 0.28 }),
        ),
      ];
    case 'spring':
      return [-1, 1].flatMap((side) => [
        ...wire(
          dark,
          0.09,
          ...[0, 0.12, 0.24, 0.36, 0.46].map(
            (y, n) => [side * apart + (n % 2 ? 0.17 : -0.17), y] as const,
          ),
        ),
        box(accent, side * apart, 0.56, 0.74, 0.22, { r: 0.1, deep: 0.4 }),
      ]);
  }
}

/** A robot round a belly of so many squares. `head` makes the head smaller where there is little room. */
export function figureOf(look: RobotLook, width: number, height: number, head = 1): Figure {
  const { color, dark, light: pale, accent } = look;
  const [w, h] = [width + RIM * 2, height + RIM * 2];
  const top = topBits(look, head);
  const k = head;
  const arm = (side: -1 | 1): Limb => ({
    x: side * (w / 2 - 0.05),
    y: -h / 2 + 0.52,
    bits: [
      line(dark, [0, 0], [side * 0.34, 0.5], 0.17),
      line(dark, [side * 0.34, 0.5], [side * 0.3, 1], 0.15),
      ball(color, 0, 0, 0.46, 0.46, { z: 0.08 }),
      ball(accent, side * 0.3, 1.08, 0.4, 0.34, { z: 0.05 }),
      line(accent, [side * 0.2, 1.16], [side * 0.1, 1.4], 0.12, { z: 0.05 }),
      line(accent, [side * 0.38, 1.16], [side * 0.48, 1.4], 0.12, { z: 0.05 }),
    ],
  });
  return {
    body: {
      x: 0,
      y: 0,
      bits: [
        box(color, 0, 0, w, h, { r: 0.36, deep: 0.9, z: -0.9 }),
        box(pale, 0, -h / 2 + 0.13, w - 0.7, 0.08, { r: 0.04, deep: 0.03 }),
        box(dark, 0, h / 2 - 0.12, w - 0.6, 0.1, { r: 0.05, deep: 0.03 }),
        ...[-1, 1].flatMap((sx) =>
          [-1, 1].map((sy) =>
            ball(pale, sx * (w / 2 - 0.2), sy * (h / 2 - 0.2), 0.15, 0.15, { deep: 0.06 }),
          ),
        ),
      ],
    },
    head: {
      x: 0,
      y: -h / 2 - 0.1,
      bits: [
        box(dark, 0, 0.02, 0.8 * k, 0.4, { z: -0.6, deep: 0.4 }),
        ...top.bits,
        ...headBits(look, k),
      ],
    },
    arms: [arm(-1), arm(1)],
    feet: { x: 0, y: h / 2, bits: feetBits(look, w) },
    eyes: [-1, 1].map((side) => ({ x: side * 0.44 * k, y: -0.92 * k, r: 0.27 * k })),
    mouth: { x: 0, y: -0.42 * k, w: 0.5 * k },
    tip: top.tip,
  };
}
