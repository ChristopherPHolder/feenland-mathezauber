import { ball, type Bit, box, type Corner, curve, line, shape } from '../../shared/bits/bits';

/*
 * The collection: things from the real world with cogs inside, one for every level. About four
 * units high, standing on y = 0. Drawn flat, and in the same way wherever they are shown.
 */

const [GOLD, AMBER, SKY, NAVY, INK] = ['#ffc93c', '#b8780f', '#5ab8e8', '#1f6c99', '#2b2140'];
const [STEEL, DARK, WOOD, WOOD2, CREAM, RED] = ['#c9d3e0', '#7d8ca6', '#b5733a', '#7d4a20', '#fff3dc', '#e8504a']; // prettier-ignore

/** A small cog: teeth, and a hub in the middle. */
function gear(
  x: number,
  y: number,
  r: number,
  teeth = 10,
  color = GOLD!,
  dark = AMBER!,
): readonly Bit[] {
  // prettier-ignore
  const wide = Math.PI / teeth;
  const at = (turn: number, far: number): Corner => [x + Math.cos(turn) * far, y + Math.sin(turn) * far]; // prettier-ignore
  const corners = Array.from({ length: teeth }, (_, n) => (n / teeth) * Math.PI * 2).flatMap(
    (turn) => [at(turn - wide * 0.65, r * 0.8), at(turn - wide * 0.35, r), at(turn + wide * 0.35, r), at(turn + wide * 0.65, r * 0.8)], // prettier-ignore
  );
  return [
    shape(color, corners, { z: 0.3, deep: 0.16 }),
    ball(dark, x, y, r * 0.55, r * 0.55, { z: 0.4, deep: 0.1 }),
  ];
}
const pair = (one: (side: 1 | -1) => readonly Bit[]): readonly Bit[] => [...one(-1), ...one(1)];
/** A ring of short lines. */
const ring = (
  color: string,
  x: number,
  y: number,
  r: number,
  thick: number,
  steps = 18,
  z = 0.1,
  squash = 1,
) =>
  // prettier-ignore
  Array.from({ length: steps }, (_, n) => {
    const at = (k: number): Corner => [x + Math.cos((k / steps) * Math.PI * 2) * r, y + Math.sin((k / steps) * Math.PI * 2) * r * squash]; // prettier-ignore
    return line(color, at(n), at(n + 1), thick, { z, deep: 0.1 });
  });
const way = (color: string, thick: number, points: readonly Corner[], z = 0.1) =>
  points.slice(1).map((to, n) => line(color, points[n]!, to, thick, { z, deep: 0.12 }));

const THINGS: readonly (() => readonly Bit[])[] = [
  // A music box
  () => [
    box('#7b2f5e', 0, -0.75, 3.7, 1.5, { r: 0.18 }),
    box('#a24a80', 0, -2.55, 3.7, 1.9, { r: 0.18, z: -0.2 }),
    box('#5e2350', 0, -2.5, 3.2, 1.45, { r: 0.12, z: -0.1 }),
    box(GOLD!, 0, -1.52, 3.9, 0.2, { r: 0.1, z: 0.1 }),
    box(STEEL!, -0.35, -0.8, 2.1, 0.75, { r: 0.35, z: 0.1 }),
    ...[-1.1, -0.75, -0.4, -0.05, 0.3].flatMap((x, n) => [ball(AMBER!, x, -0.98 + (n % 2) * 0.32, 0.14, 0.14, { z: 0.2 })]), // prettier-ignore
    ...gear(1.15, -0.8, 0.5, 9),
    ball('#ffd9c0', 0, -3.02, 0.5, 0.5, { z: 0.1 }),
    ball('#5a3420', 0, -3.2, 0.52, 0.28, { z: 0.12 }),
    shape(
      '#ffb0cf',
      [
        [-0.2, -2.8],
        [0.2, -2.8],
        [0.75, -2.15],
        [-0.75, -2.15],
      ],
      { z: 0.1 },
    ),
    ...pair((side) => [line('#ffd9c0', [side * 0.15, -2.68], [side * 0.62, -3.05], 0.12, { z: 0.1 }), line('#ffd9c0', [side * 0.12, -2.15], [side * 0.06, -1.65], 0.12, { z: 0.05 })]), // prettier-ignore
  ],
  // A hand whisk
  () => [
    ...pair((side) => [
      line(STEEL!, [side * 0.42, -2.1], [side * 0.62, -1.4], 0.16),
      ...ring(STEEL!, side * 0.68, -0.75, 0.55, 0.11, 14, 0.1, 1.25),
      line(DARK!, [side * 0.68, -1.45], [side * 0.68, -0.06], 0.08, { z: 0.12 }),
      ...gear(side * 0.52, -2.15, 0.36, 7, SKY, NAVY),
    ]),
    line(RED!, [0, -2.4], [0, -4], 0.34),
    line(RED!, [-0.55, -4.05], [0.55, -4.05], 0.42, { z: 0.05 }),
    ...gear(0, -2.75, 0.78, 13),
    line(DARK!, [0, -2.75], [1.45, -3.1], 0.18, { z: 0.5 }),
    ball(RED!, 1.5, -3.12, 0.5, 0.5, { z: 0.55 }),
  ],
  // A cuckoo clock
  () => [
    ...way(DARK!, 0.07, [
      [-0.55, -1.3],
      [-0.55, -0.55],
    ]),
    ...way(DARK!, 0.07, [
      [0.55, -1.3],
      [0.55, -0.95],
    ]),
    ball(WOOD2!, -0.55, -0.35, 0.4, 0.75),
    ball(WOOD2!, 0.55, -0.72, 0.4, 0.75),
    line(GOLD!, [0, -1.3], [0.12, -0.6], 0.09),
    ball(GOLD!, 0.13, -0.5, 0.42, 0.42, { z: 0.1 }),
    box(WOOD!, 0, -2.3, 2.5, 2.1, { r: 0.12 }),
    shape(WOOD2!, [[-1.85, -3], [0, -4.4], [1.85, -3], [1.6, -2.75], [0, -3.95], [-1.6, -2.75]], { z: 0.1 }), // prettier-ignore
    ball(CREAM!, 0, -2.05, 1.6, 1.6, { z: 0.12 }),
    ...ring(WOOD2!, 0, -2.05, 0.8, 0.12, 20, 0.16),
    ...gear(0, -2.05, 0.42, 9),
    line(INK!, [0, -2.05], [0, -2.62], 0.1, { z: 0.5 }),
    line(INK!, [0, -2.05], [0.38, -1.88], 0.1, { z: 0.5 }),
    box(INK!, 0, -3.25, 0.62, 0.55, { r: 0.25, z: 0.14 }),
    ball(SKY!, 0.05, -3.2, 0.46, 0.42, { z: 0.2 }),
    shape(
      GOLD!,
      [
        [0.24, -3.28],
        [0.56, -3.18],
        [0.24, -3.1],
      ],
      { z: 0.24 },
    ),
    ball(INK!, 0.12, -3.27, 0.09, 0.1, { z: 0.3 }),
  ],
  // A coffee grinder
  () => [
    box(WOOD!, 0, -1.05, 2.7, 2.1, { r: 0.12 }),
    box(WOOD2!, 0, -0.14, 3, 0.28, { r: 0.08, z: 0.05 }),
    box(WOOD2!, 0, -2.12, 2.95, 0.24, { r: 0.08, z: 0.05 }),
    box('#d2935a', 0, -0.72, 1.7, 0.7, { r: 0.08, z: 0.1 }),
    ball(GOLD!, 0, -0.72, 0.28, 0.28, { z: 0.2 }),
    ...gear(0, -1.58, 0.42, 9),
    shape(
      STEEL!,
      [
        [-1.15, -3.05],
        [1.15, -3.05],
        [0.65, -2.2],
        [-0.65, -2.2],
      ],
      { z: 0.08 },
    ),
    ...[-0.65, -0.2, 0.25, 0.68].map((x, n) => ball(WOOD2!, x, -3.1 - (n % 2) * 0.08, 0.5, 0.34, { z: 0.1, turn: n * 40 })), // prettier-ignore
    line(DARK!, [0, -3], [0, -3.85], 0.17, { z: 0.15 }),
    line(DARK!, [0, -3.85], [1.45, -3.95], 0.17, { z: 0.15 }),
    ball(RED!, 1.5, -4.15, 0.48, 0.5, { z: 0.2 }),
  ],
  // A tin opener on its tin
  () => [
    box(STEEL!, -0.45, -0.95, 2.4, 1.8, { r: 0.12 }),
    box('#59b96a', -0.45, -0.92, 2.42, 1.15, { r: 0.05, z: 0.05 }),
    ball(RED!, -0.75, -0.9, 0.62, 0.62, { z: 0.12 }),
    ball(RED!, -0.25, -0.8, 0.55, 0.55, { z: 0.14 }),
    ball(STEEL!, -0.45, -1.85, 2.4, 0.42, { z: 0.06 }),
    line(RED!, [0.55, -2.25], [1.75, -3.8], 0.32, { z: 0.2 }),
    line(RED!, [0.35, -2.35], [0.75, -4.1], 0.32, { z: 0.22 }),
    ...gear(0.42, -2.1, 0.6, 11),
    line(DARK!, [0.42, -2.1], [-0.6, -2.95], 0.26, { z: 0.5 }),
    ball(DARK!, -0.68, -3.02, 0.6, 0.42, { z: 0.52, turn: 40 }),
  ],
  // A salad spinner
  () => [
    shape('#bfeadb', curve([[-1.75, -2.35], [1.75, -2.35], [1.4, -0.3], [0.9, -0.05], [-0.9, -0.05], [-1.4, -0.3]], 4), { z: 0 }), // prettier-ignore
    ...[-1, -0.5, 0, 0.5, 1].map((x) => line('#8fcdb8', [x * 1.25, -2.1], [x * 0.95, -0.35], 0.09, { z: 0.08 })), // prettier-ignore
    ...([[-0.75, -1.65, 1.1], [0.15, -1.85, 1.3], [0.85, -1.55, 1], [-0.2, -1.2, 1.1]] as const).map(([x, y, w], n) => ball(n % 2 ? '#6fbf4a' : '#94d85f', x, y, w, 0.75, { z: 0.1, turn: n * 25 })), // prettier-ignore
    ball('#ffffff', 0, -2.5, 3.7, 0.7, { z: 0.14 }),
    ball('#ffb35c', 0, -2.62, 2.9, 0.55, { z: 0.2 }),
    ...gear(-0.35, -3.05, 0.62, 11),
    ...gear(0.62, -3.05, 0.36, 7, SKY, NAVY),
    line(DARK!, [-0.35, -3.05], [-1.15, -3.75], 0.18, { z: 0.5 }),
    ball(RED!, -1.2, -3.85, 0.5, 0.5, { z: 0.55 }),
  ],
  // A hand drill
  () => [
    line(STEEL!, [0, -0.95], [0, -0.1], 0.15),
    ...[-0.75, -0.55, -0.35].map((y) => line(DARK!, [-0.1, y], [0.1, y + 0.1], 0.07, { z: 0.1 })),
    box(DARK!, 0, -1.18, 0.5, 0.55, { r: 0.12, z: 0.05 }),
    line(STEEL!, [0, -1.4], [0, -3.5], 0.24),
    box(RED!, 0, -3.85, 0.62, 1, { r: 0.28, z: 0.05 }),
    ...gear(0.35, -2.3, 0.88, 14),
    ...gear(0, -1.52, 0.34, 7, SKY, NAVY),
    line(DARK!, [0.35, -2.3], [1.55, -2.95], 0.2, { z: 0.5 }),
    ball(RED!, 1.62, -3.02, 0.52, 0.52, { z: 0.55 }),
  ],
  // A wind-up car
  () => [
    shape(RED!, curve([[-1.95, -0.75], [-1.85, -1.5], [-1.1, -1.65], [-0.65, -2.5], [0.55, -2.5], [1.05, -1.65], [1.95, -1.45], [2, -0.75]], 4), {}), // prettier-ignore
    shape(
      '#c9f1ff',
      [
        [-0.8, -1.68],
        [-0.45, -2.25],
        [-0.05, -2.25],
        [-0.05, -1.68],
      ],
      { z: 0.1 },
    ),
    shape(
      '#c9f1ff',
      [
        [0.12, -1.68],
        [0.12, -2.25],
        [0.45, -2.25],
        [0.8, -1.68],
      ],
      { z: 0.1 },
    ),
    ball(GOLD!, 1.8, -1.2, 0.32, 0.36, { z: 0.12 }),
    ...pair((side) => [
      ball(INK!, side * 1.05, -0.6, 1.15, 1.15, { z: 0.12 }),
      ball(CREAM!, side * 1.05, -0.6, 0.6, 0.6, { z: 0.2 }),
    ]),
    ...gear(0, -1.08, 0.45, 9),
    line(AMBER!, [-0.3, -2.5], [-0.3, -3.05], 0.2, { z: 0.1 }),
    ...pair((side) => ring(AMBER!, -0.3 + side * 0.42, -3.35, 0.32, 0.16, 12)),
  ],
  // A bicycle
  () => [
    ...pair((side) => [
      ...ring(INK!, side * 1.2, -0.95, 0.85, 0.15, 22, 0),
      ...[0, 1, 2, 3].map((n) => line(STEEL!, [side * 1.2 - Math.cos(n * 0.785) * 0.8, -0.95 - Math.sin(n * 0.785) * 0.8], [side * 1.2 + Math.cos(n * 0.785) * 0.8, -0.95 + Math.sin(n * 0.785) * 0.8], 0.04, { z: -0.05 })), // prettier-ignore
    ]),
    ...way(RED!, 0.17, [
      [-1.2, -0.95],
      [-0.45, -2.35],
      [0.8, -2.35],
      [-0.1, -0.95],
      [-1.2, -0.95],
    ]),
    ...way(RED!, 0.17, [
      [-0.1, -0.95],
      [-0.52, -2.75],
    ]),
    ...way(RED!, 0.17, [
      [1.2, -0.95],
      [0.72, -2.9],
    ]),
    ...way(
      INK!,
      0.15,
      [
        [0.72, -2.9],
        [1.2, -3.1],
        [1.32, -2.85],
      ],
      0.15,
    ),
    line(INK!, [-0.85, -2.85], [-0.25, -2.85], 0.28, { z: 0.15 }),
    ...way(
      DARK!,
      0.09,
      [
        [-1.2, -1.2],
        [-0.1, -1.38],
      ],
      0.2,
    ),
    ...way(
      DARK!,
      0.09,
      [
        [-1.2, -0.72],
        [-0.1, -0.52],
      ],
      0.2,
    ),
    ...gear(-0.1, -0.95, 0.46, 10),
    ...gear(-1.2, -0.95, 0.27, 7, SKY, NAVY),
    line(DARK!, [-0.1, -0.95], [0.25, -0.38], 0.12, { z: 0.5 }),
    line(INK!, [0.05, -0.32], [0.48, -0.32], 0.17, { z: 0.52 }),
  ],
  // An old sewing machine
  () => [
    ...way(INK!, 0.17, [
      [-1.55, -0.1],
      [-1.15, -1.95],
    ]),
    ...way(INK!, 0.17, [
      [1.55, -0.1],
      [1.15, -1.95],
    ]),
    ...way(INK!, 0.13, [
      [-1.4, -0.75],
      [1.4, -0.75],
    ]),
    line(DARK!, [-0.75, -0.35], [0.15, -0.3], 0.26, { z: 0.1 }),
    box(WOOD!, 0, -2.08, 4.1, 0.3, { r: 0.1, z: 0.1 }),
    ...ring('#8a5a2c', 1, -1.1, 0.55, 0.13, 16, 0.12),
    line('#8a5a2c', [0.52, -1.35], [0.98, -3.12], 0.09, { z: 0.14 }),
    line('#8a5a2c', [1.5, -1.3], [1.55, -2.95], 0.09, { z: 0.14 }),
    box(INK!, 0.9, -2.75, 0.62, 1.1, { r: 0.16, z: 0.1 }),
    box(INK!, -0.25, -3.35, 2.6, 0.62, { r: 0.28, z: 0.1 }),
    box(INK!, -1.3, -2.95, 0.55, 0.9, { r: 0.18, z: 0.1 }),
    line(STEEL!, [-1.3, -2.5], [-1.3, -2.2], 0.09, { z: 0.14 }),
    ...gear(1.28, -3.1, 0.46, 10),
    ball(RED!, -0.25, -3.85, 0.42, 0.55, { z: 0.08 }),
    line(GOLD!, [-0.95, -3.35], [0.35, -3.35], 0.1, { z: 0.24 }),
  ],
  // A windmill
  () => [
    shape(
      '#f3e3c4',
      [
        [-0.75, -2.9],
        [0.75, -2.9],
        [1.25, 0],
        [-1.25, 0],
      ],
      {},
    ),
    shape(
      '#b5553a',
      curve(
        [
          [-0.95, -2.8],
          [0, -3.75],
          [0.95, -2.8],
        ],
        4,
      ),
      { z: 0.05 },
    ),
    box(WOOD2!, 0, -0.5, 0.65, 1, { r: 0.28, z: 0.08 }),
    ...[45, 135, 225, 315].flatMap((turn) => {
      const [c, s] = [Math.cos((turn * Math.PI) / 180), Math.sin((turn * Math.PI) / 180)];
      const at = (far: number, by: number): Corner => [c * far - s * by, -2.65 + s * far + c * by];
      return [shape(CREAM!, [at(0.55, 0.05), at(1.95, 0.05), at(1.95, 0.6), at(0.55, 0.6)], { z: 0.2 }), line(WOOD2!, at(0, 0), at(2, 0), 0.13, { z: 0.26 }), ...[0.9, 1.4].map((far) => line(WOOD!, at(far, 0.05), at(far, 0.6), 0.06, { z: 0.32 }))]; // prettier-ignore
    }),
    ...gear(0, -2.65, 0.42, 9),
    ...gear(0, -1.5, 0.4, 8, SKY, NAVY),
  ],
  // A watch
  () => [
    box('#4a78c9', 0, -3.65, 1.25, 1.5, { r: 0.2 }),
    box('#4a78c9', 0, -0.72, 1.25, 1.5, { r: 0.2 }),
    ...[-0.35, -0.65].map((y) => ball(INK!, 0, y, 0.18, 0.18, { z: 0.1 })),
    box(GOLD!, 1.62, -2.2, 0.35, 0.42, { r: 0.1 }),
    ball(GOLD!, 0, -2.2, 3.1, 3.1, { z: 0.08 }),
    ball(CREAM!, 0, -2.2, 2.6, 2.6, { z: 0.14 }),
    ...[0, 90, 180, 270].map((turn) => ball(INK!, Math.cos((turn * Math.PI) / 180) * 1.08, -2.2 + Math.sin((turn * Math.PI) / 180) * 1.08, 0.2, 0.2, { z: 0.2 })), // prettier-ignore
    ...gear(-0.42, -1.85, 0.52, 10),
    ...gear(0.35, -1.62, 0.32, 7, SKY, NAVY),
    line(INK!, [0, -2.2], [-0.5, -2.75], 0.17, { z: 0.55 }),
    line(INK!, [0, -2.2], [0.75, -2.7], 0.13, { z: 0.57 }),
    ball(INK!, 0, -2.2, 0.28, 0.28, { z: 0.6 }),
  ],
  // A fishing reel
  () => [
    line(WOOD!, [-2.05, -4.1], [2.05, -3.55], 0.24),
    line(WOOD2!, [-0.75, -3.92], [0.75, -3.72], 0.36, { z: 0.05 }),
    line(DARK!, [0, -3.7], [0, -2.9], 0.3),
    ball(DARK!, 0, -1.95, 2.6, 2.6, { z: 0.05 }),
    ball('#e6f2ff', 0, -1.95, 2.05, 2.05, { z: 0.1 }),
    ...ring('#a8c8ea', 0, -1.95, 0.88, 0.09, 20, 0.14),
    ...gear(-0.25, -1.95, 0.62, 11),
    ...gear(0.62, -1.7, 0.3, 7, SKY, NAVY),
    line(STEEL!, [-0.25, -1.95], [-1.05, -0.85], 0.2, { z: 0.5 }),
    ball(RED!, -1.12, -0.72, 0.55, 0.55, { z: 0.55 }),
    ...way('#7da6cc', 0.06, [
      [1.25, -2.1],
      [1.75, -3.55],
    ]),
    ...way('#7da6cc', 0.06, [
      [2.02, -3.5],
      [2.02, -1],
    ]),
    ...way(DARK!, 0.1, [
      [2.02, -1],
      [2, -0.65],
      [1.72, -0.62],
      [1.68, -0.88],
    ]),
  ],
  // A merry-go-round
  () => [
    ball(WOOD!, 0, -0.3, 3.9, 0.55, {}),
    ball(GOLD!, 0, -0.45, 3.6, 0.42, { z: 0.04 }),
    ...[-1.3, 0, 1.3].map((x) => line(AMBER!, [x, -0.5], [x, -2.9], 0.12, { z: 0.1 })),
    ...(
      [
        [-1.3, -1.35, '#ffffff'],
        [0, -1.65, '#ffb0cf'],
        [1.3, -1.35, '#a9dcf7'],
      ] as const
    ).flatMap(([x, y, color]) => [
      // prettier-ignore
      ball(color, x, y, 0.95, 0.5, { z: 0.16 }),
      line(color, [x + 0.3, y - 0.05], [x + 0.45, y - 0.5], 0.26, { z: 0.16 }),
      ball(color, x + 0.55, y - 0.55, 0.42, 0.28, { z: 0.17 }),
      line(color, [x - 0.28, y + 0.1], [x - 0.45, y + 0.5], 0.13, { z: 0.15 }),
      line(color, [x + 0.28, y + 0.1], [x + 0.42, y + 0.46], 0.13, { z: 0.15 }),
      ball(RED!, x - 0.02, y - 0.22, 0.38, 0.18, { z: 0.24 }),
      ball(INK!, x + 0.55, y - 0.6, 0.07, 0.08, { z: 0.3 }),
    ]),
    shape(
      RED!,
      [
        [-2, -2.75],
        [0, -4.2],
        [2, -2.75],
      ],
      { z: 0.12 },
    ),
    shape(
      CREAM!,
      [
        [-0.95, -2.75],
        [0, -4.2],
        [-0.05, -2.75],
      ],
      { z: 0.16 },
    ),
    shape(
      CREAM!,
      [
        [0.95, -2.75],
        [0, -4.2],
        [1.55, -2.75],
      ],
      { z: 0.16 },
    ),
    ...[-1.65, -0.99, -0.33, 0.33, 0.99, 1.65].map((x) => ball(GOLD!, x, -2.72, 0.66, 0.4, { z: 0.2 })), // prettier-ignore
    ...gear(0, -3.2, 0.4, 9),
    ball(GOLD!, 0, -4.25, 0.32, 0.32, { z: 0.2 }),
  ],
];
export const THING_COUNT = THINGS.length;
/** The thing of a level, counted from 1. */
export const thingBits = (thing: number): readonly Bit[] => THINGS[thing - 1]!();
