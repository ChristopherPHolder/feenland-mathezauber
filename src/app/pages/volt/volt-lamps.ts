import { Component, computed, input } from '@angular/core';
import { ball, type Bit, box, curve, line, shape } from '../../shared/bits/bits';
import { Bits } from '../../shared/bits/bits-art';

const [GLOW, HOT, STEEL, INK, WOOD] = ['#ffe27a', '#fff8d8', '#b9c6d8', '#3a2a55', '#c98f55'];
const bulb = (x: number, y: number, size: number, color = GLOW!): readonly Bit[] => [
  ball(color, x, y, size, size),
  ball(HOT!, x - size * 0.16, y - size * 0.16, size * 0.36, size * 0.36),
];
/** The lamps of the collection, one for every level, in a picture of 40 by 40 with its middle at 0. */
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
