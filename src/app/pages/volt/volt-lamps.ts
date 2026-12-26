import { Component, computed, input } from '@angular/core';
import { ball, type Bit, box, curve, line, shape } from '../../shared/bits/bits';
import { Bits } from '../../shared/bits/bits-art';

const [GLOW, HOT, STEEL, INK, WOOD, WHITE] = ['#ffe27a', '#fff8d8', '#b9c6d8', '#3a2a55', '#c98f55', '#fffdf6']; // prettier-ignore
const bulb = (x: number, y: number, size: number, color = GLOW!): readonly Bit[] => [
  ball(color, x, y, size, size),
  ball(HOT!, x - size * 0.16, y - size * 0.16, size * 0.36, size * 0.36),
];
/** The lamps of the collection, one for every level by the number in its id, in a picture of 40 by 40 with its middle at 0. */
export const LAMPS: readonly (readonly Bit[])[] = [
  // Light bulb
  [
    ball(GLOW!, 0, -4, 20, 20),
    shape(GLOW!, [
      [-6, 3],
      [6, 3],
      [4, 9],
      [-4, 9],
    ]),
    line('#d98a1c', [-3, 6], [-3, -3], 1),
    line('#d98a1c', [3, 6], [3, -3], 1),
    ...[[-3, -3, -1, -6], [-1, -6, 1, -3], [1, -3, 3, -6], [3, -6, 3, -3]].map(([a, b, c, d]) => line('#d98a1c', [a!, b!], [c!, d!], 1)), // prettier-ignore
    ball(HOT!, -5, -9, 4, 5, { turn: 30 }),
    ...[10, 12.6, 15.2].map((y) => box(STEEL!, 0, y, 9, 2, { r: 1 })),
    ball(INK!, 0, 17.4, 5, 2.4),
  ],
  // Torch
  [
    shape('#fff3b8', [
      [4, -7],
      [17, -14],
      [17, 14],
      [4, 7],
    ]),
    box('#e2574c', -8, 0, 18, 8, { r: 2 }),
    shape('#b93f36', [
      [-1, -4],
      [5, -7.5],
      [5, 7.5],
      [-1, 4],
    ]),
    box(STEEL!, 5.4, 0, 2.6, 16, { r: 1 }),
    box(GLOW!, -9, -4, 5, 2, { r: 1 }),
    box('#b93f36', -16.6, 0, 1.6, 8, { r: 0.6 }),
  ],
  // Bedside lamp
  [
    shape('#8b5cd6', [
      [-7, -15],
      [7, -15],
      [12, 1],
      [-12, 1],
    ]),
    shape('#a57fe6', [
      [-3, -15],
      [2, -15],
      [4, 1],
      [-5, 1],
    ]),
    shape('#fff3b8', [
      [-12, 1],
      [12, 1],
      [15, 7],
      [-15, 7],
    ]),
    line(STEEL!, [0, 2], [0, 13], 2.4),
    ball(WOOD!, 0, 14.6, 16, 5),
    line(INK!, [8, 3], [8, 9], 0.7),
    ball('#e7609c', 8, 10, 2.6, 2.6),
  ],
  // Fairy lights
  [
    ...[[-18, -8, -9, -2], [-9, -2, 0, 0], [0, 0, 9, -2], [9, -2, 18, -8]].map(([a, b, c, d]) => line('#3f7a4c', [a!, b!], [c!, d!], 1.4)), // prettier-ignore
    ...(['#ff5d5d', '#ffc93d', '#4fa8ff', '#5fd17a', '#c98bff'] as const).flatMap((color, n) => {
      const [x, y] = [
        [-16, -3],
        [-8, 2.6],
        [0, 5],
        [8, 2.6],
        [16, -3],
      ][n]! as [number, number];
      return [box('#3f7a4c', x, y - 1.6, 2.6, 2.4, { r: 0.6 }), ball(color, x, y + 2.4, 5, 7), ball(HOT!, x - 0.9, y + 1, 1.4, 2)]; // prettier-ignore
    }),
  ],
  // Traffic light
  [
    box('#4a4f6a', 0, 14, 3, 12, { r: 1 }),
    box(INK!, 0, -4, 14, 30, { r: 4 }),
    ...bulb(0, -13, 8, '#7d2a2a').slice(0, 1),
    ...bulb(0, -4, 8, '#7d6a2a').slice(0, 1),
    ...bulb(0, 5, 8, '#5fe07a'),
  ],
  // Lava lamp
  [
    shape(STEEL!, [
      [-8, 17],
      [8, 17],
      [5.6, 9],
      [-5.6, 9],
    ]),
    shape(
      '#ffb3d6',
      curve([
        [-5, 9.6],
        [-7, 0],
        [-3.6, -13],
        [3.6, -13],
        [7, 0],
        [5, 9.6],
      ]),
    ),
    ball('#e0417f', 0.6, 5.6, 9, 6),
    ball('#e0417f', -1.6, -2, 5.4, 6.4),
    ball('#e0417f', 1.6, -8.6, 3.4, 4),
    shape(STEEL!, [
      [-3.8, -13],
      [3.8, -13],
      [2.6, -17],
      [-2.6, -17],
    ]),
  ],
  // Lighthouse
  [
    shape('#fff3b8', [
      [2, -10],
      [19, -17],
      [19, -4],
    ]),
    shape('#fff3b8', [
      [-2, -10],
      [-19, -17],
      [-19, -4],
    ]),
    shape('#fffdf6', [
      [-4, -5],
      [4, -5],
      [7, 17],
      [-7, 17],
    ]),
    shape('#e2574c', [
      [-4.8, 0.6],
      [4.8, 0.6],
      [5.6, 6],
      [-5.6, 6],
    ]),
    shape('#e2574c', [
      [-6.2, 11],
      [6.2, 11],
      [7, 17],
      [-7, 17],
    ]),
    box(GLOW!, 0, -9.6, 7, 7, { r: 1 }),
    box(INK!, 0, -5.4, 11, 1.6, { r: 0.6 }),
    shape('#e2574c', [
      [-5, -13],
      [5, -13],
      [0, -18],
    ]),
  ],
  // Bicycle lamp
  [
    shape('#fff3b8', [
      [-2, -9],
      [-19, -15],
      [-19, 15],
      [-2, 9],
    ]),
    ball(STEEL!, 0, 0, 10, 20),
    ball(GLOW!, -2, 0, 6, 16),
    shape(
      '#5b6784',
      curve([
        [0, -9.6],
        [10, -6],
        [14, 0],
        [10, 6],
        [0, 9.6],
      ]),
    ),
    line(INK!, [7, 6], [7, 16], 2),
    line(INK!, [1, 16], [13, 16], 2.4),
  ],
  // Street lamp
  [
    shape('#fff3b8', [
      [3, -10],
      [15, -10],
      [19, 16],
      [-3, 16],
    ]),
    line('#4a4f6a', [-10, 16], [-10, -12], 2.2),
    line('#4a4f6a', [-10, -12], [-5, -16], 2.2),
    line('#4a4f6a', [-5, -16], [8, -15], 2.2),
    shape('#4a4f6a', [
      [4, -15.4],
      [14, -13.6],
      [15, -10],
      [3, -10],
    ]),
    ball(GLOW!, 9, -9.6, 9, 4),
    box('#4a4f6a', -10, 16.4, 8, 2.4, { r: 1 }),
  ],
  // Desk lamp
  [
    shape('#fff3b8', [
      [2, -6],
      [14, -2],
      [17, 15],
      [-5, 15],
    ]),
    ball('#2f8f7f', -9, 15.4, 15, 4),
    line('#2f8f7f', [-9, 14], [-13, 1], 2),
    line('#2f8f7f', [-13, 1], [0, -12], 2),
    ball(INK!, -13, 1, 3.4, 3.4),
    shape('#3fb39f', [
      [-2, -13.6],
      [4, -16],
      [16, -4],
      [2, -4],
    ]),
    ball(GLOW!, 9, -3.6, 8, 4),
  ],
  // Chandelier
  [
    line('#d8a13a', [0, -18], [0, 6], 1.8),
    ball('#d8a13a', 0, 7, 6, 6),
    ...[-14, -7, 7, 14].flatMap((x) => [
      line('#d8a13a', [0, 6], [x, 3 - Math.abs(x) * 0.2], 1.6),
      box('#fffdf6', x, -2.6 - Math.abs(x) * 0.2, 2.4, 6, { r: 0.6 }),
      ball(GLOW!, x, -8 - Math.abs(x) * 0.2, 4, 5.4),
    ]),
    ...[-7, 0, 7].map((x) => ball('#8fe3ff', x, 13 - Math.abs(x) * 0.3, 2.4, 4)),
  ],
  // Solar lamp
  [
    line(STEEL!, [0, 4], [0, 18], 1.8),
    ball('#5fb83c', -5, 17, 8, 4),
    ball('#5fb83c', 5, 17.6, 9, 4),
    box(GLOW!, 0, -2, 11, 11, { r: 2 }),
    ...[-3.6, 0, 3.6].map((x) => line('#b98a2c', [x, -7], [x, 3], 0.7)),
    box('#263a8a', 0, -10, 18, 5, { r: 1 }),
    ...[-4.5, 0, 4.5].map((x) => line('#6f8fe8', [x, -12], [x, -8], 0.6)),
  ],
  // Plasma ball
  [
    ball('#2b1a66', 0, -3, 26, 26),
    ball('#4a2fa0', 0, -3, 19, 19),
    ...[[0, -3, -5, -9], [-5, -9, -6, -14], [0, -3, 6, -6], [6, -6, 11, -7], [0, -3, 3, -10], [3, -10, 6, -13], [0, -3, -7, -1], [-7, -1, -11, 1], [0, -3, 5, 3], [5, 3, 9, 5]].map(([a, b, c, d]) => line('#ff9df0', [a!, b!], [c!, d!], 0.8)), // prettier-ignore
    ball('#ffe6ff', 0, -3, 5, 5),
    shape(INK!, [
      [-6, 9],
      [6, 9],
      [9, 17],
      [-9, 17],
    ]),
  ],
  // Aquarium lamp
  [
    box(INK!, 0, -13, 34, 4, { r: 1.4 }),
    box(GLOW!, 0, -10.4, 28, 1.6, { r: 0.8 }),
    box('#6fc7ea', 0, 2.4, 32, 24, { r: 1.6 }),
    box('#e9cf9a', 0, 13, 32, 3, { r: 1 }),
    line('#3f9a5f', [-11, 12], [-12, 2], 1.6),
    line('#3f9a5f', [12, 12], [11, 5], 1.6),
    ...[[-10, 4, -4, 1], [-4, 1, 2, 5], [2, 5, 8, 2]].map(([a, b, c, d]) => line('#5a5f3a', [a!, b!], [c!, d!], 4)), // prettier-ignore
    ball('#fff', 8.4, 1.2, 1.4, 1.4),
    ...[[-5, -4, -3, -7], [-3, -7, -2, -4], [-2, -4, 0, -7]].map(([a, b, c, d]) => line('#fff48a', [a!, b!], [c!, d!], 1)), // prettier-ignore
  ],
  // Head torch
  [
    shape('#fff3b8', [
      [-3, 2],
      [3, 2],
      [13, 18],
      [-13, 18],
    ]),
    ...Array.from({ length: 8 }, (_, n) => line('#4aa7d8', [-16 + n * 4, -4 - Math.sin((n / 8) * Math.PI) * 5], [-12 + n * 4, -4 - Math.sin(((n + 1) / 8) * Math.PI) * 5], 3.4)), // prettier-ignore
    box('#e2574c', 0, -6, 15, 12, { r: 3 }),
    ball(INK!, 0, -5, 10, 10),
    ...bulb(0, -5, 7.4),
  ],
  // Fridge light
  [
    box('#e9f1f6', -3, 0, 24, 36, { r: 2.4 }),
    box('#bfe4f5', -3, 0, 20, 32, { r: 1.2 }),
    ball(GLOW!, -3, -12.6, 9, 5),
    ball(HOT!, -3, -13, 4, 2),
    ...[-4, 5].map((y) => box('#f7fbff', -3, y, 20, 1.2, { r: 0.4 })),
    box('#ffc93d', -8, -6.6, 7, 4, { r: 0.6 }),
    ball('#e2574c', 3, -6.6, 4.4, 4.4),
    box('#5fb77a', -7, 1.4, 4, 6, { r: 1 }),
    ball('#ff9d4d', 1, 2.2, 5, 5),
    box('#8b5cd6', -3, 11.6, 15, 6, { r: 1.2 }),
    shape('#c9d8e2', [
      [9, -18],
      [17, -14],
      [17, 14],
      [9, 18],
    ]),
    line(INK!, [14.6, -4], [14.6, 4], 1.2),
  ],
  // Firefly
  [
    ball('#5f7d3a', 3, 12, 34, 5, { turn: -8 }),
    ball('#ffe27a66', -7, 4, 21, 19),
    ball(GLOW!, -6.6, 3.4, 13, 9.6, { turn: -24 }),
    ball(HOT!, -8.4, 3, 5, 4),
    ball('#6b4a2a', 2.4, -0.6, 12, 8, { turn: -24 }),
    ball('#9bd0ee', -1, -8, 7, 13, { turn: -38 }),
    ball('#c8e8f8', 4.6, -9, 6, 12, { turn: 8 }),
    ball('#4a3322', 10.4, -4.4, 7.4, 7.4),
    ball(WHITE!, 12, -5.4, 2.4, 2.8),
    ball(INK!, 12.4, -5.2, 1.2, 1.5),
    line('#4a3322', [11, -8], [13.6, -13], 0.9),
    line('#4a3322', [12.4, -7.6], [16.4, -11], 0.9),
  ],
  // Stair light
  [
    ...[0, 1, 2, 3].map((n) => box(n % 2 ? '#c98f55' : '#d9a566', -12 + n * 8, 15 - n * 3, 8, 6 + n * 6, { r: 0.4 })), // prettier-ignore
    line(STEEL!, [-4, -19], [-4, -12], 1.2),
    shape('#e2574c', [
      [-8, -12],
      [0, -12],
      [3, -6.6],
      [-11, -6.6],
    ]),
    ...bulb(-4, -4.4, 6.4),
    box(WHITE!, -14.4, 4, 4, 5.4, { r: 0.8 }),
    box('#8493ab', -14.4, 3, 2, 2.2, { r: 0.4 }),
    box(WHITE!, 13, -13, 4, 5.4, { r: 0.8 }),
    box('#8493ab', 13, -12, 2, 2.2, { r: 0.4 }),
  ],
  // Night light
  [
    ball('#fff1b8', 0, 0, 27, 27),
    ball('#3d3884', 6.4, -4.6, 22, 22),
    ball(INK!, -8.6, 1, 1.7, 2.3),
    line(INK!, [-9.4, 5.8], [-6, 6.8], 0.9),
    ball('#ffb3a0', -9.6, 4, 2.6, 1.7),
    ...[[8, -9, 3.4], [12.6, -1, 2.2], [3.4, -3.4, 2]].map(([x, y, r]) => ball(GLOW!, x!, y!, r!, r!)), // prettier-ignore
    box(WHITE!, 1, 16, 14, 4, { r: 1.6 }),
  ],
  // Disco ball
  [
    line(STEEL!, [0, -19], [0, -13], 1.2),
    ball('#8493ab', 0, 1, 27, 27),
    ...[-9, -4.5, 0, 4.5, 9].flatMap((y, row) => [-9, -4.5, 0, 4.5, 9].filter((x) => x * x + y * y < 130).map((x, n) => box(['#e4ebf4', '#8fe3ff', '#ff9df0', '#ffe27a', '#b9c6d8'][(row * 2 + n) % 5]!, x, y + 1, 3.7, 3.7, { r: 0.5 }))), // prettier-ignore
    ...[[-15, -12], [15, -10], [-15, 13], [14.6, 14]].map(([x, y]) => ball(GLOW!, x!, y!, 3, 3)), // prettier-ignore
  ],
];

/** A lamp of the collection: a small picture on a dark ground, so that it shines. */
@Component({
  selector: 'app-volt-lamp',
  imports: [Bits],
  template: `
    <svg viewBox="-20 -20 40 40" aria-hidden="true">
      <rect x="-20" y="-20" width="40" height="40" fill="#2a2760" />
      <circle r="17" fill="#3d3884" />
      <g transform="scale(.88)" [appBits]="bits()"></g>
    </svg>
  `,
  styles: `
    :host {
      position: relative;
      display: block;
      aspect-ratio: 1;
    }
    svg {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
    }
  `,
})
export class VoltLamp {
  /** The number of its level. */
  readonly lamp = input.required<number>();
  protected readonly bits = computed(() => LAMPS[this.lamp() - 1]!);
}
