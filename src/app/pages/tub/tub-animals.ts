import { ball, type Bit, box, type Corner, line, shape } from '../../shared/bits/bits';
import type { CrewId } from './tub-stuff';

/*
 * Who wants something in the bath: the sailor mouse, the crab, the ducks, the animals for the raft
 * and the wind-up shark. They stand on y = 0 with their middle at x = 0, in the units of the bath,
 * and look at the child, or to the right.
 */
export type Feels = 'waits' | 'glad' | 'oh';

const [INK, WHITE, BLUSH] = ['#2b2140', '#ffffff', '#ff9c9c'];
const pair = (one: (side: 1 | -1) => readonly Bit[]): readonly Bit[] => [...one(-1), ...one(1)];
const eye = (x: number, y: number, size: number, z: number): readonly Bit[] => [
  ball(INK!, x, y, size, size * 1.15, { z, deep: 0.04 }),
  ball(WHITE!, x + size * 0.16, y - size * 0.24, size * 0.38, size * 0.38, { z: z + 0.035, deep: 0.02 }), // prettier-ignore
];
const eyes = (x: number, y: number, apart: number, size: number, z: number) =>
  pair((side) => eye(x + side * apart, y, size, z));
/** A mouth: up at the corners, or a little o. */
function mouth(feels: Feels, x: number, y: number, wide: number, z: number): readonly Bit[] {
  if (feels === 'oh') return [ball(INK!, x, y + 0.02, wide * 0.8, wide, { z, deep: 0.03 })];
  const bend = feels === 'glad' ? 0.75 : 0.35;
  const at = (t: number): Corner => [x + wide * t, y - wide * bend * t * t];
  return [-1, -0.5, 0, 0.5].map((t) => line(INK!, at(t), at(t + 0.5), 0.035, { z, deep: 0.02 }));
}
/** A sailor's cap: white with a blue band. */
const cap = (x: number, y: number, wide: number, z = 0): readonly Bit[] => [
  ball(WHITE!, x, y - wide * 0.28, wide, wide * 0.42, { z, deep: wide * 0.42 }),
  box('#2f6fc4', x, y - wide * 0.1, wide * 0.72, wide * 0.18, { r: 0.04, z: z - wide * 0.3, deep: wide * 0.62 }), // prettier-ignore
  ball('#ffd23e', x, y - wide * 0.12, wide * 0.13, wide * 0.13, { z: z + wide * 0.32, deep: 0.02 }), // prettier-ignore
];
const feet = (color: string, apart: number, z = 0.1) =>
  pair((side) => [ball(color, side * apart, -0.06, 0.24, 0.14, { z, deep: 0.16 })]);
const arms = (color: string, feels: Feels, x: number, y: number) =>
  pair((side) => [
    feels === 'waits'
      ? line(color, [side * x, y], [side * (x + 0.12), y + 0.24], 0.13, { z: 0.08, deep: 0.1 })
      : line(color, [side * x, y], [side * (x + 0.2), y - (feels === 'glad' ? 0.32 : 0.1)], 0.13, { z: 0.08, deep: 0.1 }), // prettier-ignore
  ]);

/** The mouse with its cap, 1.35 high. */
function mouse(feels: Feels, sailor: boolean): readonly Bit[] {
  const fur = '#a9afc4';
  return [
    line('#e59aa8', [-0.24, -0.12], [-0.52, -0.3], 0.06, { z: -0.2, deep: 0.06 }),
    line('#e59aa8', [-0.52, -0.3], [-0.6, -0.55], 0.05, { z: -0.2, deep: 0.05 }),
    ...feet('#e59aa8', 0.15),
    ball(fur, 0, -0.36, 0.58, 0.62, { deep: 0.27 }),
    ...(sailor
      ? [box('#2f6fc4', 0, -0.42, 0.52, 0.12, { r: 0.05, z: -0.2, deep: 0.47 }), box('#2f6fc4', 0, -0.24, 0.52, 0.1, { r: 0.05, z: -0.2, deep: 0.47 })] // prettier-ignore
      : [ball('#e3e6f0', 0, -0.32, 0.34, 0.42, { z: 0.14, deep: 0.15 })]),
    ...arms(fur, feels, 0.24, -0.46),
    ...pair((side) => [
      ball(fur, side * 0.34, -1.12, 0.42, 0.42, { z: -0.08, deep: 0.1 }),
      ball('#ffc0cb', side * 0.34, -1.11, 0.27, 0.27, { z: 0, deep: 0.05 }),
    ]),
    ball(fur, 0, -0.85, 0.68, 0.58, { z: 0.02, deep: 0.3 }),
    ball('#e3e6f0', 0, -0.72, 0.34, 0.24, { z: 0.2, deep: 0.16 }),
    ball('#ff7d95', 0, -0.79, 0.11, 0.08, { z: 0.35, deep: 0.03 }),
    ...eyes(0, -0.92, 0.15, 0.1, 0.29),
    ...mouth(feels, 0, -0.68, 0.08, 0.35),
    ...pair((side) => [ball(BLUSH!, side * 0.24, -0.78, 0.1, 0.07, { z: 0.24, deep: 0.03 })]),
    ...(sailor ? cap(0, -1.08, 0.5, 0.02) : []),
  ];
}
export const mouseBits = (feels: Feels): readonly Bit[] => mouse(feels, true);

function hedgehog(feels: Feels): readonly Bit[] {
  const spikes = Array.from({ length: 15 }, (_, n) => {
    const turn = Math.PI * (0.02 + (n / 14) * 0.96);
    const at = (r: number, d = 0): Corner => [Math.cos(turn + d) * r * 0.86, -0.5 - Math.sin(turn + d) * r]; // prettier-ignore
    return shape(n % 2 ? '#7b5236' : '#946646', [at(0.45, -0.14), at(0.75), at(0.45, 0.14)], { z: -0.18, deep: 0.26 }); // prettier-ignore
  });
  return [
    ...feet('#d9a777', 0.2),
    ...spikes,
    ball('#7b5236', 0, -0.52, 1.02, 1.02, { z: -0.12, deep: 0.3 }),
    ball('#f0d0a4', 0, -0.42, 0.76, 0.74, { z: 0.04, deep: 0.28 }),
    ...arms('#d9a777', feels, 0.32, -0.36),
    ...eyes(0, -0.58, 0.17, 0.11, 0.27),
    ball(INK!, 0, -0.45, 0.14, 0.11, { z: 0.31, deep: 0.05 }),
    ...mouth(feels, 0, -0.32, 0.09, 0.3),
    ...pair((side) => [ball(BLUSH!, side * 0.27, -0.45, 0.12, 0.08, { z: 0.24, deep: 0.03 })]),
  ];
}
function cat(feels: Feels): readonly Bit[] {
  const [fur, dark] = ['#f2a24a', '#d07a22'];
  return [
    line(fur, [0.3, -0.12], [0.58, -0.3], 0.13, { z: -0.2, deep: 0.1 }),
    line(dark, [0.58, -0.3], [0.56, -0.62], 0.12, { z: -0.2, deep: 0.1 }),
    ...feet('#fff1dc', 0.2),
    ball(fur, 0, -0.42, 0.78, 0.78, { deep: 0.33 }),
    ball('#fff1dc', 0, -0.36, 0.44, 0.52, { z: 0.16, deep: 0.19 }),
    ...arms(fur, feels, 0.32, -0.52),
    ...pair((side) => [
      shape(fur, [[side * 0.08, -1.24], [side * 0.42, -1.54], [side * 0.44, -1.04]], { z: -0.06, deep: 0.16 }), // prettier-ignore
      shape('#ffc0cb', [[side * 0.2, -1.26], [side * 0.37, -1.42], [side * 0.38, -1.14]], { z: 0.08, deep: 0.05 }), // prettier-ignore
    ]),
    ball(fur, 0, -1, 0.88, 0.7, { z: 0.02, deep: 0.36 }),
    ...[-0.12, 0, 0.12].map((x) => line(dark, [x, -1.32], [x, -1.2], 0.05, { z: 0.24, deep: 0.05 })), // prettier-ignore
    ball('#fff1dc', 0, -0.86, 0.42, 0.26, { z: 0.24, deep: 0.17 }),
    ball('#ff7d95', 0, -0.93, 0.11, 0.08, { z: 0.4, deep: 0.03 }),
    ...eyes(0, -1.05, 0.2, 0.12, 0.33),
    ...mouth(feels, 0, -0.81, 0.09, 0.4),
  ];
}
function pig(feels: Feels): readonly Bit[] {
  const [fur, dark] = ['#ffa9bd', '#ef7f9b'];
  return [
    ...feet('#c65a78', 0.26),
    ball(fur, 0, -0.52, 1.1, 0.98, { deep: 0.46 }),
    ball('#ffd0da', 0, -0.44, 0.66, 0.6, { z: 0.2, deep: 0.28 }),
    ...arms(fur, feels, 0.46, -0.6),
    ...pair((side) => [shape(dark, [[side * 0.12, -1.42], [side * 0.48, -1.62], [side * 0.5, -1.22]], { z: 0.06, deep: 0.14 })]), // prettier-ignore
    ball(fur, 0, -1.12, 0.98, 0.8, { z: 0.04, deep: 0.42 }),
    ball(dark, 0, -1.02, 0.4, 0.28, { z: 0.4, deep: 0.12 }),
    ...pair((side) => [ball('#a83c5c', side * 0.08, -1.02, 0.07, 0.11, { z: 0.51, deep: 0.02 })]),
    ...eyes(0, -1.22, 0.23, 0.12, 0.4),
    ...mouth(feels, 0, -0.82, 0.1, 0.4),
  ];
}
export function crewBits(who: CrewId, feels: Feels): readonly Bit[] {
  return who === 'mouse' ? mouse(feels, false) : who === 'hedgehog' ? hedgehog(feels) : who === 'cat' ? cat(feels) : pig(feels); // prettier-ignore
}

export function crabBits(feels: Feels): readonly Bit[] {
  const [red, dark] = ['#f2603c', '#c63d20'];
  const up = feels === 'glad' ? -0.32 : feels === 'oh' ? 0.1 : -0.08;
  return [
    ...pair(
      (side) =>
      [0.2, 0.34, 0.48].map((x, n) => line(dark, [side * x, -0.26], [side * (x + 0.24), -0.02 - n * 0.02], 0.08, { z: -0.1, deep: 0.08 })), // prettier-ignore
    ),
    ...pair((side) => [
      line(dark, [side * 0.46, -0.4], [side * 0.78, -0.5 + up], 0.11, { z: 0.05, deep: 0.1 }),
      ball(red, side * 0.86, -0.64 + up, 0.36, 0.4, { z: 0.06, deep: 0.14 }),
      shape(dark, [[side * 0.86, -0.64 + up], [side * 0.8, -0.9 + up], [side * 0.96, -0.9 + up]], { z: 0.16, deep: 0.06 }), // prettier-ignore
      line(red, [side * 0.18, -0.6], [side * 0.2, -0.84], 0.07, { z: 0.02, deep: 0.08 }),
      ball(WHITE!, side * 0.2, -0.92, 0.24, 0.24, { z: 0.02, deep: 0.13 }),
      ...eye(side * 0.2, -0.92, 0.12, 0.14),
    ]),
    ball(red, 0, -0.42, 1.06, 0.64, { deep: 0.36 }),
    ball('#ff8a68', 0, -0.52, 0.66, 0.24, { z: 0.16, deep: 0.16 }),
    ...mouth(feels, 0, -0.3, 0.13, 0.33),
  ];
}

/** A duck, looking to the right, or with `child` the duckling. */
export function duckBits(feels: Feels, child = true): readonly Bit[] {
  const [down, dark] = child ? ['#ffd83d', '#f0b41c'] : ['#ffffff', '#dfe6f0'];
  return [
    ball(down!, -0.06, -0.3, 0.94, 0.6, { deep: 0.34 }),
    shape(
      down!,
      [
        [-0.4, -0.4],
        [-0.66, -0.66],
        [-0.24, -0.56],
      ],
      { z: -0.1, deep: 0.2 },
    ),
    ball(dark!, -0.12, -0.34, 0.52, feels === 'glad' ? 0.44 : 0.32, { z: 0.22, deep: 0.13, turn: feels === 'glad' ? 24 : 8 }), // prettier-ignore
    ball(down!, 0.24, -0.76, 0.6, 0.58, { z: 0.02, deep: 0.29 }),
    ball('#ff9426', 0.56, feels === 'oh' ? -0.78 : -0.74, 0.32, 0.12, { z: 0.02, deep: 0.13 }),
    ball('#e87a10', 0.54, feels === 'waits' ? -0.69 : -0.62, 0.26, 0.09, { z: 0.02, deep: 0.11 }),
    ...eye(0.34, -0.84, 0.11, 0.26),
    ball(BLUSH!, 0.2, -0.68, 0.12, 0.08, { z: 0.27, deep: 0.03 }),
    ...(child ? [line(dark!, [0.18, -1.02], [0.12, -1.14], 0.05, { z: 0, deep: 0.05 })] : []),
  ];
}

/** The wind-up shark, looking to the right; `fin`: only what looks out of the water. */
export function sharkBits(fin = false): readonly Bit[] {
  const [skin, dark] = ['#6d8fb8', '#4c6c94'];
  const top = shape(
    dark,
    [
      [-0.34, -0.72],
      [-0.3, -1.3],
      [0.24, -0.76],
    ],
    { z: -0.05, deep: 0.12 },
  );
  if (fin) return [top];
  return [
    shape(dark, [[-0.8, -0.44], [-1.28, -0.92], [-1.16, -0.4], [-1.3, -0.06]], { z: -0.05, deep: 0.12 }), // prettier-ignore
    top,
    ball(skin, 0, -0.46, 1.9, 0.86, { deep: 0.42 }),
    ball('#eef4fb', 0.08, -0.28, 1.5, 0.44, { z: 0.06, deep: 0.4 }),
    shape('#8c3049', [[0.36, -0.36], [0.92, -0.42], [0.7, -0.16], [0.44, -0.18]], { z: 0.42, deep: 0.05 }), // prettier-ignore
    ...[0.46, 0.58, 0.7, 0.82].map((x) => shape(WHITE!, [[x - 0.06, -0.385], [x + 0.06, -0.395], [x, -0.29]], { z: 0.46, deep: 0.03 })), // prettier-ignore
    ball(WHITE!, 0.5, -0.64, 0.24, 0.24, { z: 0.36, deep: 0.05 }),
    ball(INK!, 0.54, -0.63, 0.13, 0.13, { z: 0.4, deep: 0.03 }),
    // The key that winds it up
    line('#e0a51f', [-0.2, -0.86], [-0.2, -1.06], 0.07, { z: 0.24, deep: 0.06 }),
    ball('#e0a51f', -0.32, -1.12, 0.24, 0.18, { z: 0.24, deep: 0.05 }),
    ball('#e0a51f', -0.08, -1.12, 0.24, 0.18, { z: 0.24, deep: 0.05 }),
  ];
}
/** It has been in the foam: a hat for the shark. */
export const hatBits = (): readonly Bit[] => [
  // A darker edge: white foam in front of white foam would not be seen.
  ...HAT.map(([x, y, r]) => ball('#6fa3cf', x, -y, r * 2 + 0.13, r * 2 + 0.13, { z: 0.02, deep: 0.04 })), // prettier-ignore
  ...HAT.map(([x, y, r], n) => ball(n % 3 ? WHITE! : '#e3f3fd', x, -y, r * 2, r * 2, { z: 0.08, deep: r })), // prettier-ignore
];
const HAT = [[0.06, 0.86, 0.23], [0.62, 0.78, 0.22], [0.34, 0.88, 0.27], [0.2, 1.1, 0.23], [0.48, 1.08, 0.21], [0.34, 1.32, 0.17]] as const; // prettier-ignore
