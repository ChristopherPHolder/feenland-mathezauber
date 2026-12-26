import { ball, type Bit, box, type Corner, curve, line, shape } from '../../shared/bits/bits';
import { GREEN, LOOK } from './agent-look';

/*
 * The chameleon, the cipher machine and the gadgets as lists of simple shapes: drawn flat, and as toys in
 * the 3D hide-out. The chameleon stands on y = 0, looks to the left and is about four units high.
 */

const [INK, WHITE, GOLD, GOLD2] = ['#2a2140', '#ffffff', '#ffcf33', '#c98a1a'] as const;

// ---- The chameleon -----------------------------------------------------------------------------------

/** The mouth, where the tongue comes out. */
export const MOUTH: Corner = [-2.5, -2.2];
/** Its tail is a snail shell of thick lines, thinner and thinner. */
const tail = (color: string): readonly Bit[] => {
  const at = (t: number): Corner => {
    const turn = -Math.PI / 2 - t * Math.PI * 3.4;
    const far = 1.04 * (1 - t) + 0.12;
    return [2.55 - Math.cos(turn) * far * 0.96, -1.42 + Math.sin(turn) * far];
  };
  const steps = 40;
  return [
    line(color, [1.3, -1.9], [2.5, -2.6], 0.46, { z: -0.05, deep: 0.3 }),
    ...Array.from(
      { length: steps },
      (_, n) =>
      line(color, at(n / steps), at((n + 1) / steps), 0.3 * (1 - n / steps) + 0.14, { z: -0.02, deep: 0.26 }), // prettier-ignore
    ),
  ];
};
/** Everything that changes its colour; `dark` is for the stripes. */
export const skinBits = (color: string, dark: string): readonly Bit[] => [
  ...tail(color),
  // The legs behind
  line(dark, [-0.55, -1], [-0.95, -0.2], 0.42, { z: -0.5, deep: 0.3 }),
  line(dark, [1.05, -1], [1.3, -0.2], 0.42, { z: -0.5, deep: 0.3 }),
  shape(color, curve([[-1.5, -1.5], [-0.9, -2.75], [0.4, -3.05], [1.65, -2.2], [1.7, -1.35], [0.6, -0.72], [-0.9, -0.82]]), { z: -0.45, deep: 0.9 }), // prettier-ignore
  ball(color, 0.1, -1.7, 3.1, 1.85, { deep: 0.72 }),
  ...[-0.55, 0.2, 0.95].map((x, n) => ball(dark, x, -1.95 + n * 0.06, 0.3, 1.15 - n * 0.12, { z: 0.42, deep: 0.32 - n * 0.04, turn: 14 })), // prettier-ignore
  // The head with its helmet
  shape(color, curve([[-2.55, -2.05], [-2.2, -2.75], [-1.45, -3.25], [-0.35, -3.6], [-0.55, -2.4], [-1.2, -1.6], [-2.1, -1.6]]), { z: -0.35, deep: 0.8 }), // prettier-ignore
  ball(color, -1.62, -2.35, 1.75, 1.4, { deep: 0.66 }),
  // The legs in front
  line(color, [-0.7, -1], [-0.55, -0.16], 0.46, { z: 0.3, deep: 0.34 }),
  line(color, [0.85, -1], [0.75, -0.16], 0.46, { z: 0.3, deep: 0.34 }),
  ball(color, -0.68, -0.14, 0.78, 0.34, { z: 0.42, deep: 0.3 }),
  ball(color, 0.62, -0.14, 0.78, 0.34, { z: 0.42, deep: 0.3 }),
  ball(dark, -1.78, -2.56, 1.02, 1.02, { z: 0.4, deep: 0.36 }),
];
/** The eye: all that is left of it when it hides. */
export const eyeBits = (): readonly Bit[] => [
  ball(WHITE, -1.86, -2.58, 0.66, 0.66, { z: 0.6, deep: 0.26 }),
  ball(INK, -1.94, -2.57, 0.36, 0.4, { z: 0.82, deep: 0.08 }),
  ball(WHITE, -2.02, -2.67, 0.13, 0.13, { z: 0.89, deep: 0.04 }),
];
/** What always stays the same: the smile, a hat and a bow tie. */
export const dressBits = (): readonly Bit[] => [
  ball('#fff4cf', -0.05, -1.05, 1.9, 0.62, { z: 0.42, deep: 0.3 }),
  ...[[-2.5, -2.12, -2.1, -1.94], [-2.1, -1.94, -1.62, -1.95], [-1.62, -1.95, -1.3, -2.12]].map(([x, y, w, h]) => line(INK, [x!, y!], [w!, h!], 0.1, { z: 0.6, deep: 0.08 })), // prettier-ignore
  // The hat of an agent
  ball('#2d3360', -1.12, -3.18, 2.5, 0.5, { z: 0.02, deep: 0.92, turn: 12 }),
  box('#3a427a', -1.02, -3.66, 1.3, 0.9, { r: 0.3, z: -0.45, deep: 0.95, turn: 12 }),
  box(GOLD, -1.08, -3.4, 1.36, 0.24, { r: 0.08, z: -0.48, deep: 1.02, turn: 12 }),
  // The bow tie
  shape('#2d3360', [[-1.02, -1.42], [-1.5, -1.72], [-1.5, -1.12]], { z: 0.6, deep: 0.18 }), // prettier-ignore
  shape('#2d3360', [[-1.02, -1.42], [-0.54, -1.72], [-0.54, -1.12]], { z: 0.6, deep: 0.18 }), // prettier-ignore
  ball(WHITE, -1.02, -1.42, 0.26, 0.28, { z: 0.72, deep: 0.12 }),
];
/** A darker shade for its stripes. */
export function darker(color: string, by = 0.76): string {
  const n = parseInt(color.slice(1), 16);
  const one = (shift: number) => Math.round(((n >> shift) & 255) * by);
  return `#${[16, 8, 0].map((shift) => one(shift).toString(16).padStart(2, '0')).join('')}`;
}
export const chameleonBits = (color: string = GREEN): readonly Bit[] => [
  ...skinBits(color, darker(color)),
  ...dressBits(),
  ...eyeBits(),
];

// ---- The machine ------------------------------------------------------------------------------------------

/** The size of the machine's front, in units: it stands on y = 0, and x = 0 is its middle. */
export interface MachineSize {
  readonly w: number;
  readonly h: number;
}
/** The case; the strip and the flaps for the letters lie over its plate as buttons. */
export function machineBits({ w, h }: MachineSize): readonly Bit[] {
  const half = w / 2;
  return [
    ...([-1, 1] as const).map((side) => box('#3a2c4c', side * (half - 0.5), -0.06, 0.6, 0.2, { r: 0.08, z: -1, deep: 1.1 })), // prettier-ignore
    box(LOOK.body2, 0, -h / 2 - 0.05, w, h - 0.1, { r: 0.24, z: -1.2, deep: 1.1 }),
    box(LOOK.body, 0, -h / 2 - 0.05, w - 0.1, h - 0.2, { r: 0.22, z: -0.2, deep: 0.2 }),
    box(LOOK.brass, 0, -h / 2 - 0.05, w - 0.26, h - 0.36, { r: 0.2, z: -0.06, deep: 0.1 }),
    box(LOOK.plate, 0, -h / 2 - 0.05, w - 0.38, h - 0.48, { r: 0.16, z: 0, deep: 0.07 }),
    ...([-1, 1] as const).flatMap((x) => ([0, 1] as const).map((y) => ball(LOOK.brass2, x * (half - 0.2), -0.24 - y * (h - 0.4), 0.13, 0.13, { z: 0.02, deep: 0.05 }))), // prettier-ignore
  ];
}
/** A cogwheel round (0, 0). */
export const gearBits = (color: string, dark: string, r: number, teeth = 9): readonly Bit[] => [
  ...Array.from({ length: teeth }, (_, n) => {
    const turn = (n / teeth) * Math.PI * 2;
    return box(color, Math.cos(turn) * r, Math.sin(turn) * r, r * 0.34, r * 0.34, { r: 0.04, deep: 0.2, turn: (turn * 180) / Math.PI }); // prettier-ignore
  }),
  ball(color, 0, 0, r * 2, r * 2, { deep: 0.2 }),
  ball(dark, 0, 0, r * 0.9, r * 0.9, { z: 0.1, deep: 0.14 }),
];

// ---- The gadgets of an agent -----------------------------------------------------------------------------

type Draw = () => readonly Bit[];
const Y = -2.1;
const GADGETS: readonly Draw[] = [
  // A magnifying glass
  () => [
    line('#8a4b2a', [0.55, Y + 0.55], [1.25, Y + 1.25], 0.42, { deep: 0.24 }),
    ball(GOLD, -0.2, Y - 0.2, 2.1, 2.1, { deep: 0.2 }),
    ball('#c9ecff', -0.2, Y - 0.2, 1.6, 1.6, { z: 0.1, deep: 0.16 }),
    line(WHITE, [-0.62, Y - 0.35], [-0.35, Y - 0.68], 0.14, { z: 0.3, deep: 0.05 }),
  ],
  // The pen with invisible ink
  () => [
    line('#3a427a', [1, Y - 1], [-0.45, Y + 0.45], 0.62, { deep: 0.34 }),
    line(GOLD, [0.05, Y - 0.05], [-0.1, Y + 0.1], 0.68, { z: 0.02, deep: 0.36 }),
    shape('#d7dceb', [[-0.72, Y + 0.24], [-0.24, Y + 0.72], [-1.15, Y + 1.15]], { deep: 0.2 }), // prettier-ignore
    line(GOLD, [1.02, Y - 0.6], [0.5, Y - 0.08], 0.14, { z: 0.36, deep: 0.08 }),
  ],
  // The code wheel
  () => [
    ball(GOLD, 0, Y, 2.5, 2.5, { deep: 0.16 }),
    ...Array.from({ length: 12 }, (_, n) => ball(INK, Math.sin(n / 12 * Math.PI * 2) * 1.04, Y - Math.cos(n / 12 * Math.PI * 2) * 1.04, 0.16, 0.16, { z: 0.16, deep: 0.04 })), // prettier-ignore
    ball('#e5463f', 0, Y, 1.62, 1.62, { z: 0.1, deep: 0.16 }),
    ...Array.from({ length: 8 }, (_, n) => ball('#ffd9d6', Math.sin(n / 8 * Math.PI * 2) * 0.6, Y - Math.cos(n / 8 * Math.PI * 2) * 0.6, 0.15, 0.15, { z: 0.26, deep: 0.04 })), // prettier-ignore
    ball(GOLD, 0, Y, 0.46, 0.46, { z: 0.22, deep: 0.12 }),
  ],
  // A notebook with a lock
  () => [
    box('#6a3f8f', 0.1, Y + 0.08, 1.9, 2.4, { r: 0.14, deep: 0.3 }),
    box(WHITE, 0.16, Y + 0.06, 1.84, 2.2, { r: 0.08, z: 0.05, deep: 0.3 }),
    box('#9b6bdc', -0.02, Y, 1.86, 2.4, { r: 0.14, z: 0.14, deep: 0.3 }),
    box('#6a3f8f', -0.78, Y, 0.3, 2.4, { r: 0.08, z: 0.17, deep: 0.3 }),
    box(GOLD2, 0.6, Y, 0.86, 0.3, { r: 0.08, z: 0.3, deep: 0.2 }),
    box(GOLD, 0.34, Y + 0.06, 0.66, 0.6, { r: 0.12, z: 0.36, deep: 0.24 }),
    ball(INK, 0.34, Y, 0.2, 0.2, { z: 0.5, deep: 0.12 }),
    line(INK, [0.34, Y + 0.02], [0.34, Y + 0.2], 0.09, { z: 0.5, deep: 0.12 }),
  ],
  // A stamp
  () => [
    box('#8a4b2a', 0, Y - 0.62, 0.5, 0.9, { r: 0.2, deep: 0.3 }),
    ball('#a86a3c', 0, Y - 0.98, 0.95, 0.8, { deep: 0.42 }),
    box('#8a4b2a', 0, Y + 0.18, 1.7, 0.62, { r: 0.16, deep: 0.36 }),
    box('#e5463f', 0, Y + 0.58, 1.56, 0.22, { r: 0.06, deep: 0.34 }),
    shape('#e5463f', [[-0.9, Y + 1.12], [0.9, Y + 1.02], [0.94, Y + 1.24], [-0.88, Y + 1.32]], { deep: 0.06 }), // prettier-ignore
  ],
  // A periscope
  () => [
    line('#3f9a6a', [0.2, Y - 0.9], [0.2, Y + 1.3], 0.64, { deep: 0.4 }),
    line('#3f9a6a', [0.2, Y - 1], [-0.72, Y - 1], 0.64, { deep: 0.4 }),
    line('#3f9a6a', [0.2, Y + 1.1], [0.9, Y + 1.1], 0.5, { deep: 0.36 }),
    box(GOLD, 0.2, Y - 0.32, 0.78, 0.2, { r: 0.06, deep: 0.46 }),
    box(GOLD, 0.2, Y + 0.52, 0.78, 0.2, { r: 0.06, deep: 0.46 }),
    ball(GOLD, -0.98, Y - 1, 0.5, 0.94, { z: 0.06, deep: 0.4 }),
    ball('#c9ecff', -1.06, Y - 1, 0.32, 0.68, { z: 0.14, deep: 0.4 }),
    ball(INK, 1.16, Y + 1.1, 0.3, 0.6, { z: 0.06, deep: 0.4 }),
  ],
  // A walkie-talkie
  () => [
    line(INK, [-0.42, Y - 0.7], [-0.42, Y - 1.5], 0.18, { deep: 0.16 }),
    ball('#e5463f', -0.42, Y - 1.5, 0.3, 0.3, { deep: 0.16 }),
    box('#3f9a6a', 0, Y + 0.15, 1.3, 2.05, { r: 0.24, deep: 0.36 }),
    box('#c9ecff', 0, Y - 0.42, 0.86, 0.42, { r: 0.08, z: 0.3, deep: 0.1 }),
    ...[0, 1, 2].map((n) => box('#22603f', 0, Y + 0.12 + n * 0.22, 0.8, 0.1, { r: 0.05, z: 0.3, deep: 0.1 })), // prettier-ignore
    ball(GOLD, 0, Y + 0.88, 0.32, 0.32, { z: 0.3, deep: 0.12 }),
  ],
  // The pocket calculator that is a camera
  () => [
    box('#4a5072', 0, Y + 0.08, 2.4, 1.55, { r: 0.24, deep: 0.36 }),
    box('#4a5072', -0.1, Y - 0.78, 0.9, 0.4, { r: 0.12, deep: 0.32 }),
    box('#e5463f', 0.82, Y - 0.72, 0.42, 0.2, { r: 0.08, deep: 0.3 }),
    ball('#d7dceb', -0.1, Y + 0.1, 1.2, 1.2, { z: 0.24, deep: 0.2 }),
    ball(INK, -0.1, Y + 0.1, 0.9, 0.9, { z: 0.38, deep: 0.1 }),
    ball('#7fcdf5', -0.22, Y - 0.02, 0.4, 0.4, { z: 0.46, deep: 0.05 }),
    ball(GOLD, 0.86, Y - 0.32, 0.26, 0.26, { z: 0.34, deep: 0.08 }),
  ],
  // Jumping shoes
  () =>
    ([-1, 1] as const).flatMap((side) => [
      ...[0, 1, 2].map((n) => line('#97a3b8', [side * 0.72 - 0.3, Y + 0.62 + n * 0.24], [side * 0.72 + 0.3, Y + 0.74 + n * 0.24], 0.12, { deep: 0.14 })), // prettier-ignore
      box('#4a90e2', side * 0.72 + 0.2, Y - 0.62, 0.62, 1.05, { r: 0.18, deep: 0.34 }),
      ball('#4a90e2', side * 0.72, Y - 0.04, 1.18, 0.72, { deep: 0.4 }),
      box(WHITE, side * 0.72, Y + 0.32, 1.2, 0.24, { r: 0.1, deep: 0.42 }),
      ball(GOLD, side * 0.72 + 0.2, Y - 0.62, 0.28, 0.28, { z: 0.3, deep: 0.1 }),
    ]),
  // A paper plane
  () => [
    shape('#d7dceb', [[1.4, Y - 1.15], [-0.42, Y + 0.32], [-0.28, Y + 1.28], [0.12, Y + 0.6]], { deep: 0.1 }), // prettier-ignore
    shape(WHITE, [[1.4, Y - 1.15], [-1.45, Y - 0.12], [-0.42, Y + 0.32]], { z: 0.1, deep: 0.1 }), // prettier-ignore
    shape(WHITE, [[1.4, Y - 1.15], [0.12, Y + 0.6], [0.92, Y + 1.02]], { z: 0.1, deep: 0.1 }), // prettier-ignore
    ball('#e5463f', -0.36, Y - 0.14, 0.32, 0.3, { z: 0.18, deep: 0.05 }),
    line('#4a90e2', [-1.3, Y + 0.5], [-0.9, Y + 0.36], 0.1, { deep: 0.06 }),
    line('#4a90e2', [-1.1, Y + 1.02], [-0.66, Y + 0.8], 0.1, { deep: 0.06 }),
  ],
  // A walnut with a message in it
  () => [
    ball('#8a5a34', 0, Y + 0.42, 2.2, 1.55, { deep: 0.4 }),
    box('#fff8e4', 0.05, Y - 0.28, 1.15, 1.2, { r: 0.06, deep: 0.44, turn: -8 }),
    ...[0, 1, 2].map((n) => line('#97a3b8', [-0.36, Y - 0.6 + n * 0.2], [0.38 - n * 0.14, Y - 0.7 + n * 0.2], 0.08, { z: 0.44, deep: 0.03 })), // prettier-ignore
    shape('#b98048', curve([[-1.1, Y + 0.3], [-0.4, Y + 0.12], [0.4, Y + 0.12], [1.1, Y + 0.3], [0.7, Y + 1.02], [-0.7, Y + 1.02]]), { z: 0.42, deep: 0.16 }), // prettier-ignore
    ball('#b98048', -0.75, Y - 0.98, 1.2, 0.6, { deep: 0.3, turn: -28 }),
  ],
  // A torch
  () => [
    shape('#ffeb9c', [[0, Y - 0.8], [-0.62, Y - 1.62], [-1.32, Y - 1.36], [-1.62, Y - 0.62], [-0.8, Y]], { deep: 0.04 }), // prettier-ignore
    line('#4a5072', [0.1, Y + 0.1], [1.05, Y + 1.05], 0.72, { deep: 0.4 }),
    line('#ff9331', [-0.36, Y - 0.36], [0.02, Y + 0.02], 1.02, { z: 0.05, deep: 0.44 }),
    line(WHITE, [-0.42, Y - 0.42], [-0.4, Y - 0.4], 1.12, { deep: 0.4 }),
    ball('#e5463f', 0.5, Y + 0.44, 0.3, 0.3, { z: 0.36, deep: 0.12 }),
    line(GOLD, [1.02, Y + 1.02], [1.12, Y + 1.12], 0.78, { z: -0.02, deep: 0.38 }),
  ],
  // Glasses, a nose and a moustache
  () => [
    ...([-1, 1] as const).flatMap((side) => [
      ball(INK, side * 0.68, Y - 0.35, 1.24, 1.16, { deep: 0.16 }),
      ball('#c9ecff', side * 0.68, Y - 0.35, 0.92, 0.84, { z: 0.1, deep: 0.12 }),
      shape('#4a3026', curve([[0, Y + 0.48], [side * 0.6, Y + 0.38], [side * 1.24, Y + 0.72], [side * 0.6, Y + 0.96], [0, Y + 0.8]]), { z: 0.2, deep: 0.14 }), // prettier-ignore
    ]),
    line(INK, [-0.16, Y - 0.42], [0.16, Y - 0.42], 0.16, { deep: 0.18 }),
    ball('#ffb68a', 0, Y + 0.14, 0.72, 0.86, { z: 0.2, deep: 0.34 }),
  ],
  // The hat
  () => [
    ball('#2d3360', 0, Y + 0.5, 2.7, 0.7, { deep: 0.6 }),
    box('#3a427a', 0, Y - 0.2, 1.5, 1.3, { r: 0.4, deep: 0.5 }),
    box(GOLD, 0, Y + 0.24, 1.54, 0.3, { r: 0.06, deep: 0.54 }),
  ],
  // A watch that can do everything
  () => [
    box('#e5463f', 0, Y, 0.86, 2.9, { r: 0.26, deep: 0.16 }),
    ball(GOLD, 0, Y, 1.76, 1.76, { deep: 0.3 }),
    ball(WHITE, 0, Y, 1.36, 1.36, { z: 0.22, deep: 0.12 }),
    line(INK, [0, Y], [0, Y - 0.46], 0.12, { z: 0.34, deep: 0.05 }),
    line(INK, [0, Y], [0.32, Y + 0.14], 0.12, { z: 0.34, deep: 0.05 }),
    ball(GOLD2, 0.98, Y, 0.26, 0.3, { deep: 0.2 }),
  ],
  // Headphones to listen with
  () => [
    ...Array.from({ length: 13 }, (_, n) => ball('#3a427a', -Math.cos((n / 12) * Math.PI) * 1.08, Y + 0.1 - Math.sin((n / 12) * Math.PI) * 1.2, 0.34, 0.34, { deep: 0.24 })), // prettier-ignore
    ...([-1, 1] as const).flatMap((side) => [
      box('#e5463f', side * 1.06, Y + 0.5, 0.62, 1.16, { r: 0.24, deep: 0.5 }),
      box(INK, side * 0.74, Y + 0.5, 0.26, 0.94, { r: 0.12, z: -0.04, deep: 0.44 }),
      ball(GOLD, side * 1.1, Y + 0.5, 0.3, 0.3, { z: 0.44, deep: 0.1 }),
    ]),
    line(INK, [-1, Y + 1], [-0.5, Y + 1.4], 0.1, { deep: 0.1 }),
    line(INK, [-0.5, Y + 1.4], [0.2, Y + 1.24], 0.1, { deep: 0.1 }),
  ],
  // A key that opens everything
  () => [
    line(GOLD, [-0.2, Y + 0.2], [0.98, Y + 1.38], 0.32, { deep: 0.2 }),
    line(GOLD, [0.66, Y + 1.06], [1.06, Y + 0.7], 0.26, { deep: 0.18 }),
    line(GOLD, [0.98, Y + 1.38], [1.32, Y + 1.06], 0.26, { deep: 0.18 }),
    ball(GOLD, -0.62, Y - 0.32, 1.56, 1.56, { deep: 0.22 }),
    ball(GOLD2, -0.62, Y - 0.32, 0.8, 0.8, { z: 0.14, deep: 0.12 }),
  ],
  // A pigeon post balloon
  () => [
    ball('#9b6bdc', 0, Y - 0.62, 1.9, 1.9, { deep: 0.5 }),
    ball('#c4a4f0', -0.36, Y - 0.9, 0.42, 0.6, { z: 0.36, deep: 0.12, turn: 24 }),
    line(INK, [-0.5, Y + 0.24], [-0.34, Y + 0.84], 0.06, { deep: 0.08 }),
    line(INK, [0.5, Y + 0.24], [0.34, Y + 0.84], 0.06, { deep: 0.08 }),
    box('#fff8e4', 0, Y + 1.06, 1.06, 0.68, { r: 0.06, deep: 0.24 }),
    line(GOLD2, [-0.48, Y + 0.76], [0, Y + 1.1], 0.07, { z: 0.24, deep: 0.03 }),
    line(GOLD2, [0.48, Y + 0.76], [0, Y + 1.1], 0.07, { z: 0.24, deep: 0.03 }),
    ball('#e5463f', 0, Y + 1.1, 0.24, 0.24, { z: 0.26, deep: 0.05 }),
  ],
  // The case with everything in it
  () => [
    box(INK, 0, Y - 0.82, 0.98, 0.6, { r: 0.2, deep: 0.2 }),
    ball('#ffd9d6', 0, Y - 0.74, 0.62, 0.34, { z: 0.02, deep: 0.2 }),
    box('#7a4b2c', 0, Y + 0.3, 2.6, 1.8, { r: 0.24, deep: 0.5 }),
    box('#a86f42', 0, Y + 0.3, 2.36, 1.56, { r: 0.18, z: 0.12, deep: 0.46 }),
    box('#7a4b2c', 0, Y + 0.12, 2.6, 0.14, { r: 0.04, z: 0.16, deep: 0.46 }),
    ...([-1, 1] as const).map((side) => box(GOLD, side * 0.68, Y + 0.16, 0.36, 0.46, { r: 0.08, z: 0.4, deep: 0.26 })), // prettier-ignore
    ball('#6cc04a', 0, Y + 0.62, 0.52, 0.52, { z: 0.4, deep: 0.24 }),
    ball(WHITE, 0.04, Y + 0.6, 0.26, 0.26, { z: 0.58, deep: 0.1 }),
    ball(INK, 0.06, Y + 0.6, 0.13, 0.13, { z: 0.64, deep: 0.06 }),
  ],
  // The medal of the best agent
  () => [
    shape('#4a90e2', [[-0.95, Y - 1.5], [-0.3, Y - 1.5], [0.32, Y - 0.1], [-0.3, Y - 0.1]], { deep: 0.1 }), // prettier-ignore
    shape('#e5463f', [[0.95, Y - 1.5], [0.3, Y - 1.5], [-0.32, Y - 0.1], [0.3, Y - 0.1]], { z: 0.1, deep: 0.1 }), // prettier-ignore
    ball(GOLD, 0, Y + 0.48, 1.9, 1.9, { z: 0.1, deep: 0.24 }),
    ball(GOLD2, 0, Y + 0.48, 1.5, 1.5, { z: 0.24, deep: 0.14 }),
    ...scaled(chameleonBits(), 0.24, 0.02, Y + 1, 0.36),
  ],
];
/** A figure made smaller and put somewhere else. */
function scaled(bits: readonly Bit[], k: number, dx: number, dy: number, dz = 0): readonly Bit[] {
  return bits.map((bit) => ({
    ...bit,
    x: bit.x * k + dx,
    y: bit.y * k + dy,
    // A line keeps its other end in here.
    w: bit.kind === 'line' ? bit.w * k + dx : bit.w * k,
    h: bit.kind === 'line' ? bit.h * k + dy : bit.h * k,
    r: bit.r * k,
    z: bit.z * k + dz,
    deep: bit.deep * k,
    ...(bit.points ? { points: bit.points.map(([x, y]): Corner => [x * k + dx, y * k + dy]) } : {}),
  }));
}
const GROUNDS = ['#ffd9d6', '#d6ecff', '#e2f5d0', '#ffeab8', '#e9dcfb'];
/** The gadget of a level, on a round patch. */
export const gadgetBits = (level: number): readonly Bit[] => [
  ball(GROUNDS[(level - 1) % GROUNDS.length]!, 0, Y, 4, 4, { z: -0.2, deep: 0.1 }),
  ...GADGETS[(level - 1) % GADGETS.length]!(),
];
