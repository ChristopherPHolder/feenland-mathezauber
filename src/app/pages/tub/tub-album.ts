import { ball, type Bit, box, type Corner, curve, line, shape } from '../../shared/bits/bits';
import { stuffBits } from './tub-pictures';

/*
 * The collection: things from the real world that float or sink, one for every level. About four
 * units high, with the water at y = -1. Drawn flat, and in the same way wherever they are shown.
 */

const [INK, WHITE, DARK, WOOD, WOOD2, RED, SKY, SEA, SEA2] = ['#2b2140', '#ffffff', '#6f7f99', '#c98d4c', '#8d5a28', '#e8504a', '#cdeffb', '#4db4e2', '#2583bd']; // prettier-ignore
const pair = (one: (side: 1 | -1) => readonly Bit[]): readonly Bit[] => [...one(-1), ...one(1)];
const sky = () => box(SKY!, 0, -2.1, 4.4, 4.6, { r: 0.3, z: -0.6 });
/** The sea, in front of whatever lies in it. */
const sea = (y = -1, z = 0.6): readonly Bit[] => [
  box(SEA!, 0, y / 2 + 0.1, 4.4, -y + 0.2, { r: 0.1, z }),
  ...[-1.5, 0, 1.5].map((x) => ball('#9bdcf5', x, y + 0.02, 1.1, 0.14, { z: z + 0.05 })),
];
/** Under water, everywhere. */
const below = (): readonly Bit[] => [
  box(SEA!, 0, -2.1, 4.4, 4.6, { r: 0.3, z: -0.6 }),
  box('#e7cf9a', 0, 0, 4.4, 0.5, { r: 0.2, z: -0.4 }),
  ...[[-1.6, -3.4, 0.2], [-1.4, -3.9, 0.14], [1.7, -2.6, 0.16]].map(([x, y, r]) => ball('#b9e8fa', x!, y!, r!, r!, { z: -0.4 })), // prettier-ignore
];
/** Bigger, and somewhere else. */
const placed = (bits: readonly Bit[], k: number, dx: number, dy: number): readonly Bit[] =>
  bits.map((bit) => ({
    ...bit,
    x: bit.x * k + dx,
    y: bit.y * k + dy,
    w: bit.kind === 'line' ? bit.w * k + dx : bit.w * k,
    h: bit.kind === 'line' ? bit.h * k + dy : bit.h * k,
    r: bit.r * k,
    ...(bit.points ? { points: bit.points.map(([x, y]): Corner => [x * k + dx, y * k + dy]) } : {}), // prettier-ignore
  }));
const ring = (color: string, x: number, y: number, r: number, thick: number, z = 0) =>
  Array.from({ length: 20 }, (_, n) => {
    const at = (k: number): Corner => [x + Math.cos((k / 20) * Math.PI * 2) * r, y + Math.sin((k / 20) * Math.PI * 2) * r]; // prettier-ignore
    return line(color, at(n), at(n + 1), thick, { z });
  });

const PICTURES: readonly (() => readonly Bit[])[] = [
  // A cork
  () => [sky(), ...placed(stuffBits('cork'), 3.6, 0, -0.7), ...sea()],
  // A rubber duck
  () => [
    sky(),
    ball('#ffd83d', -0.2, -1.45, 2.7, 1.6),
    shape('#ffd83d', [[-1.3, -1.7], [-1.9, -2.6], [-0.7, -2.1]]), // prettier-ignore
    ball('#f0b41c', -0.4, -1.5, 1.4, 0.8, { turn: 10 }),
    ball('#ffd83d', 0.75, -2.85, 1.6, 1.5),
    shape(RED!, [[1.4, -2.95], [2.1, -2.75], [1.4, -2.5]]), // prettier-ignore
    ball(INK!, 0.95, -3.1, 0.26, 0.32),
    ball(WHITE!, 1.01, -3.18, 0.1, 0.1),
    ...sea(-0.95),
  ],
  // An anchor
  () => [
    ...below(),
    ...ring(DARK!, 0, -3.55, 0.36, 0.2),
    line(DARK!, [0, -3.15], [0, -0.55], 0.34),
    line(DARK!, [-0.8, -2.75], [0.8, -2.75], 0.3),
    ...Array.from({ length: 10 }, (_, n) => {
      const at = (k: number): Corner => [Math.cos(Math.PI * (k / 10)) * 1.45, -1.75 + Math.sin(Math.PI * (k / 10)) * 1.25]; // prettier-ignore
      return line(DARK!, at(n), at(n + 1), 0.34);
    }),
    ...pair((side) => [shape(DARK!, [[side * 1.05, -1.55], [side * 1.95, -1.6], [side * 1.45, -2.4]])]), // prettier-ignore
    line('#e0a51f', [0, -3.9], [0.5, -4.4], 0.12),
  ],
  // An iceberg
  () => [
    sky(),
    box(SEA!, 0, -1.35, 4.4, 3.1, { r: 0.1 }),
    shape('#9fdcf2', [[-1.7, -2.9], [1.8, -2.9], [1.35, -1.2], [0.4, -0.15], [-0.7, -0.4], [-1.5, -1.5]]), // prettier-ignore
    shape('#bfe9f8', [
      [-0.9, -2.9],
      [0.5, -2.9],
      [0.2, -1.1],
      [-0.6, -1.4],
    ]),
    shape(WHITE!, [
      [-0.95, -2.9],
      [-0.55, -3.7],
      [0, -4.2],
      [0.5, -3.6],
      [1.05, -2.9],
    ]),
    shape('#dff4fc', [
      [0, -4.2],
      [0.5, -3.6],
      [1.05, -2.9],
      [0.15, -2.9],
    ]),
    line('#d8f4ff', [-2.1, -2.9], [2.1, -2.9], 0.1),
  ],
  // A life ring
  () => [
    sky(),
    ...ring(WHITE!, 0, -1.9, 1.15, 0.8),
    ...[0, 1, 2, 3].flatMap((k) => {
      const at = (t: number): Corner => [Math.cos(t) * 1.15, -1.9 + Math.sin(t) * 1.15];
      const from = (k * Math.PI) / 2 + 0.5;
      return [0, 0.2, 0.4].map((t) => line(RED!, at(from + t), at(from + t + 0.2), 0.8));
    }),
    ...ring('#c9a46a', 0, -1.9, 1.62, 0.08),
    ...sea(-0.85),
  ],
  // A crown
  () => [
    box('#efe0ff', 0, -2.1, 4.4, 4.6, { r: 0.3, z: -0.6 }),
    shape('#ffc93c', [[-1.5, -0.9], [-1.75, -3], [-0.8, -2.1], [0, -3.5], [0.8, -2.1], [1.75, -3], [1.5, -0.9]]), // prettier-ignore
    box('#d9971a', 0, -0.95, 3.1, 0.5, { r: 0.12 }),
    ...[[-1.75, -3.1], [0, -3.6], [1.75, -3.1]].map(([x, y]) => ball('#ffe48a', x!, y!, 0.36, 0.36)), // prettier-ignore
    ball(RED!, 0, -0.95, 0.34, 0.34),
    ...pair((side) => [ball('#3f9fe0', side * 0.95, -0.95, 0.28, 0.28)]),
    ball('#59b86a', 0, -2.1, 0.42, 0.5),
  ],
  // A hippo on the bottom of the river
  () => [
    ...below(),
    ...[-1, -0.45, 0.55, 1.05].map((x) => box('#77697f', x, -0.55, 0.44, 0.9, { r: 0.18 })),
    ball('#8f8099', 0.15, -1.5, 3, 1.75),
    ball('#8f8099', -1.15, -2.05, 1.5, 1.35),
    ball('#a596ae', -1.5, -1.7, 1.25, 0.85),
    ...[-1.75, -1.4].map((x) => ball(INK!, x, -1.92, 0.12, 0.1)),
    ball(INK!, -1.2, -2.35, 0.18, 0.22),
    ...[-1.2, -0.75].map((x) => ball('#77697f', x, -2.75, 0.32, 0.34)),
    line('#8f8099', [1.55, -1.7], [1.85, -1.3], 0.14),
  ],
  // A submarine
  () => [
    ...below(),
    box('#ffc93c', 0.1, -2.5, 1.05, 1, { r: 0.25 }),
    line('#d9971a', [0.2, -3], [0.2, -3.7], 0.16),
    line('#d9971a', [0.2, -3.7], [0.65, -3.7], 0.16),
    ball('#ffc93c', 0, -1.6, 3.5, 1.45),
    ...[-0.95, 0, 0.95].flatMap((x) => [ball('#d9971a', x, -1.6, 0.66, 0.66), ball('#dff4fc', x, -1.6, 0.46, 0.46)]), // prettier-ignore
    ...pair((side) => [ball(RED!, -1.95, -1.6 + side * 0.32, 0.24, 0.66)]),
  ],
  // A giant water lily
  () => [
    box('#7cc9e8', 0, -2.1, 4.4, 4.6, { r: 0.3, z: -0.6 }),
    ball('#3d9150', 0, -1.35, 4, 1.7),
    ball('#62b865', 0, -1.45, 3.6, 1.35),
    ...[-1.4, -0.7, 0, 0.7, 1.4].map((x) => line('#3d9150', [0, -1.35], [x, -1.95 + Math.abs(x) * 0.25], 0.06)), // prettier-ignore
    ...[-60, -30, 0, 30, 60].map((turn) => ball('#ffb3cf', Math.sin((turn * Math.PI) / 180) * 0.6, -2.3 - Math.cos((turn * Math.PI) / 180) * 0.55, 0.5, 1.3, { turn })), // prettier-ignore
    ...[-35, 0, 35].map((turn) => ball('#ffe0ec', Math.sin((turn * Math.PI) / 180) * 0.35, -2.2 - Math.cos((turn * Math.PI) / 180) * 0.3, 0.4, 0.95, { turn })), // prettier-ignore
    ball('#ffc93c', 0, -2, 0.55, 0.4),
  ],
  // A dugout canoe
  () => [
    sky(),
    shape(WOOD2!, curve([[-2.05, -1.9], [-1.6, -1.95], [0, -1.65], [1.6, -1.95], [2.05, -1.9], [1.5, -0.75], [-1.5, -0.75]], 3)), // prettier-ignore
    shape(
      '#5f3a16',
      curve(
        [
          [-1.75, -1.88],
          [0, -1.6],
          [1.75, -1.88],
          [0, -1.38],
        ],
        4,
      ),
    ),
    ...[-0.9, 0, 0.9].map((x) => line(WOOD!, [x - 0.3, -1.1], [x + 0.3, -1.06], 0.09)),
    line(WOOD!, [0.5, -3.4], [-0.3, -1.4], 0.14),
    ball(WOOD!, 0.58, -3.6, 0.42, 0.85, { turn: 22 }),
    ...sea(-0.95),
  ],
  // A fish
  () => [
    ...below(),
    shape('#ff9d3c', [
      [1, -2],
      [2, -2.85],
      [1.75, -2],
      [2, -1.15],
    ]),
    shape('#f07f1e', [
      [-0.6, -2.7],
      [0.1, -3.4],
      [0.7, -2.65],
    ]),
    ball('#ff9d3c', -0.2, -2, 2.8, 1.75),
    ball('#ffe3b8', 0.1, -1.95, 1, 0.6),
    ball(WHITE!, 0.1, -1.95, 0.8, 0.42),
    ball(WHITE!, -1, -2.25, 0.46, 0.46),
    ball(INK!, -1.05, -2.25, 0.24, 0.28),
    line(INK!, [-1.5, -1.75], [-1.25, -1.62], 0.08),
  ],
  // A container ship
  () => [
    sky(),
    ...[0, 1, 2, 3].flatMap((x) => [0, 1, 2].slice(0, x === 3 ? 2 : 3).map((y) => box(['#e8504a', '#3f9fe0', '#ffc93c', '#59b86a'][(x + y * 3) % 4]!, -0.55 + x * 0.62, -2.05 - y * 0.48, 0.58, 0.44, { r: 0.04 }))), // prettier-ignore
    box(WHITE!, -1.45, -2.6, 0.75, 1.55, { r: 0.08 }),
    ...[-2.95, -2.55].map((y) => box('#3f6f9c', -1.45, y, 0.5, 0.2, { r: 0.05 })),
    shape('#33507c', [
      [-2.05, -1.85],
      [2.1, -1.85],
      [1.7, -0.7],
      [-1.8, -0.7],
    ]),
    shape(RED!, [
      [-1.92, -1.2],
      [1.9, -1.2],
      [1.7, -0.7],
      [-1.8, -0.7],
    ]),
    ...sea(-0.95),
  ],
  // A sailing boat, and its keel
  () => [
    sky(),
    box(SEA!, 0, -0.75, 4.4, 1.9, { r: 0.1 }),
    shape('#7d4a20', [
      [-0.35, -1.5],
      [0.35, -1.5],
      [0.25, -0.35],
      [-0.25, -0.35],
    ]),
    ball(DARK!, 0, -0.35, 1.05, 0.34),
    line(WOOD2!, [0, -1.9], [0, -4.25], 0.13),
    shape(WHITE!, [
      [0.12, -4.1],
      [1.5, -2.15],
      [0.12, -2.15],
    ]),
    shape('#ff8a4c', [
      [-0.12, -3.8],
      [-1.2, -2.15],
      [-0.12, -2.15],
    ]),
    shape(RED!, [
      [-1.6, -2],
      [1.7, -2],
      [1.15, -1.3],
      [-1.15, -1.3],
    ]),
    line('#d8f4ff', [-2.1, -1.68], [2.1, -1.68], 0.08),
  ],
  // A sea otter on its back
  () => [
    box(SEA2!, 0, -2.1, 4.4, 4.6, { r: 0.3, z: -0.6 }),
    ...[
      [-1.2, -3.6],
      [0.9, -3.8],
      [0.3, -0.5],
    ].map(([x, y]) => ball('#6fc3ea', x!, y!, 1.2, 0.14)),
    ball('#7a4d2e', 0.35, -1.9, 3, 1.3, { turn: -4 }),
    ball('#8e5d3a', 0.4, -2.1, 2.3, 0.75, { turn: -4 }),
    ...[1.75, 1.5].map((x, n) => ball('#5e3820', x, -2.2 + n * 0.55, 0.62, 0.34, { turn: -30 })),
    ball('#c9a380', -1.25, -2.25, 1.35, 1.25),
    ...[-1.75, -0.8].map((x) => ball('#8e5d3a', x, -2.75, 0.3, 0.3)),
    ...[-1.5, -1].map((x) => line(INK!, [x - 0.1, -2.35], [x + 0.1, -2.35], 0.08)),
    ball(INK!, -1.25, -2.1, 0.3, 0.2),
    ...[-0.35, 0.05].map((x) => ball('#5e3820', x, -2.25, 0.34, 0.34)),
    shape('#ffc9a0', [
      [-0.35, -2.75],
      [-0.05, -3.05],
      [0.25, -2.75],
      [-0.05, -2.4],
    ]),
  ],
  // A message in a bottle
  () => [
    sky(),
    box('#7fd0a8', -0.35, -1.55, 2.5, 1.35, { r: 0.35, turn: -14 }),
    box('#7fd0a8', 1.2, -2, 0.9, 0.55, { r: 0.12, turn: -14 }),
    box('#d9a870', 1.72, -2.13, 0.44, 0.46, { r: 0.08, turn: -14 }),
    box('#fff4dc', -0.45, -1.5, 1.7, 0.75, { r: 0.1, turn: -14 }),
    ...[-0.18, 0.06, 0.28].map((y) => line('#b98a5a', [-1.05, -1.38 + y], [0.15, -1.68 + y], 0.06)),
    box('#c9f2dd', -0.5, -2.02, 1.5, 0.14, { r: 0.07, turn: -14 }),
    ...sea(-0.95),
  ],
  // Somebody reads a book on the Dead Sea
  () => [
    sky(),
    shape('#e3b98a', [[-2.2, -1.9], [-1.4, -2.7], [-0.4, -2.15], [0.6, -2.85], [2.2, -1.9]]), // prettier-ignore
    ...sea(-1.9, 0.1),
    ball('#e8504a', 0.15, -1.3, 1.6, 0.6, { z: 0.8 }),
    line('#f0b890', [0.8, -1.3], [1.85, -1.45], 0.3, { z: 0.85 }),
    ball('#f0b890', -1.1, -1.55, 0.85, 0.85, { z: 0.85 }),
    ball('#7a4a20', -1.25, -1.75, 0.85, 0.6, { z: 0.84 }),
    line('#f0b890', [-0.35, -1.45], [-0.05, -2.15], 0.2, { z: 0.9 }),
    shape('#ffffff', [[-0.55, -2.75], [0, -2.6], [0.55, -2.75], [0.55, -2.05], [0, -1.9], [-0.55, -2.05]], { z: 0.95 }), // prettier-ignore
    line('#b9c4d6', [0, -2.6], [0, -1.9], 0.05, { z: 1.1 }),
    ball(INK!, -0.95, -1.6, 0.12, 0.14, { z: 1 }),
    ...[[-1.8, -0.35], [1.7, -0.3], [1.3, -0.15]].map(([x, y]) => box(WHITE!, x!, y!, 0.3, 0.3, { r: 0.04, turn: 25, z: 1 })), // prettier-ignore
  ],
  // Tree trunks tied together
  () => [
    sky(),
    ...[-1.5, -0.9, -0.3, 0.3, 0.9, 1.5].flatMap((x) => [
      line('#9a6233', [x * 0.62, -2.9], [x, -1.05], 0.56),
      ball('#e9bb7f', x, -1, 0.58, 0.56),
      ball('#c98d4c', x, -1, 0.32, 0.3),
    ]),
    ...[-2.5, -1.6].map((y) => line('#fff4dc', [-1.1 - (y + 2.5) * 0.35, y], [1.1 + (y + 2.5) * 0.35, y], 0.12)), // prettier-ignore
    ...sea(-0.75),
  ],
  // The marks on the side of a ship
  () => [
    box('#33507c', 0, -2.9, 4.4, 3, { r: 0.1 }),
    box(RED!, 0, -1.2, 4.4, 1, { r: 0.05 }),
    ...ring(WHITE!, -0.75, -2.4, 0.62, 0.14),
    line(WHITE!, [-1.75, -2.4], [0.25, -2.4], 0.14),
    line(WHITE!, [0.85, -3.15], [0.85, -1.65], 0.12),
    ...[-3.1, -2.65, -2.2, -1.7].map((y) => line(WHITE!, [0.85, y], [1.6, y], 0.12)),
    ...sea(-0.95),
  ],
  // A canoe with a float beside it
  () => [
    sky(),
    line(WOOD2!, [-0.9, -1.75], [-1.2, -0.95], 0.13),
    line(WOOD2!, [0.9, -1.75], [0.7, -0.95], 0.13),
    shape('#e8504a', curve([[-1.95, -2.5], [-1.4, -2.1], [0, -1.95], [1.4, -2.1], [1.95, -2.5], [1.35, -1.45], [-1.35, -1.45]], 3)), // prettier-ignore
    line('#ffd83d', [-1.45, -1.85], [1.45, -1.85], 0.12),
    line(WOOD2!, [0.1, -2], [0.1, -4.2], 0.12),
    shape(WHITE!, [[0.02, -4.1], [-1.25, -2.35], [0.02, -2.45]]), // prettier-ignore
    ...sea(-1.35, 0.2),
    line(WOOD!, [-1.7, -0.85], [1.3, -0.85], 0.36, { z: 0.9 }),
  ],
  // A kayak with its paddler
  () => [
    sky(),
    line(WOOD2!, [-1.7, -3.1], [1.7, -1.9], 0.12, { z: 0.4 }),
    ...pair((side) => [ball('#3f9fe0', side * 1.78, -2.5 + side * 0.63, 0.75, 0.42, { turn: 20, z: 0.45 })]), // prettier-ignore
    box('#ffc93c', 0, -2, 1, 1.2, { r: 0.3 }),
    ball('#f0b890', 0, -3.05, 0.95, 0.95),
    ball(RED!, 0, -3.3, 1.1, 0.72),
    ...pair((side) => [
      ball(INK!, side * 0.18, -2.98, 0.12, 0.15, { z: 0.3 }),
      ball('#f0b890', side * 0.6, -2.48 + side * 0.22, 0.3, 0.3, { z: 0.6 }),
    ]),
    shape('#ff8a4c', curve([[-2.05, -1.5], [0, -1.65], [2.05, -1.5], [1.2, -0.75], [-1.2, -0.75]], 4), { z: 0.5 }), // prettier-ignore
    ...sea(-0.95),
  ],
];
export const THING_COUNT = PICTURES.length;
export const thingBits = (stage: number): readonly Bit[] => PICTURES[stage - 1]!();
const AROUND = ['#9bdcf5', '#b9e8fa'];
/** Only the thing itself, without the sky or the sea around it: for its shadow. */
export const shadowBits = (stage: number): readonly Bit[] =>
  thingBits(stage).filter(({ kind, w, color }) => !(kind === 'box' && w > 4.2) && !AROUND.includes(color)); // prettier-ignore
