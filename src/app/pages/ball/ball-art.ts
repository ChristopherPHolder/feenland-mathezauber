import { Component, computed, input } from '@angular/core';
import { ball, type Bit, box, type Corner, curve, line, shape } from '../../shared/bits/bits';
import { Bits } from '../../shared/bits/bits-art';
import { LIGHT, MOONLIGHT, WING } from './ball-looks';
import { hatBits, noxBody, noxWing, outlineBits } from './ball-things';
import type { Wish } from './ball-stages';
import { type Feature, type Match, type Value, valueOf, type Wing } from './ball-wings';

// ---- The butterfly book ----------------------------------------------------------------------------------

type Side = (x: number, y: number, w: number, h: number, color: string, turn?: number) => Bit;
interface Kind {
  /** The right half: an upper and a lower wing. */
  readonly upper: readonly Corner[];
  readonly lower: readonly Corner[];
  readonly colors: readonly [upper: string, lower: string];
  /** A rim of this colour round both wings. */
  readonly rim?: string;
  readonly body?: string;
  /** What is on one wing; `spot` draws it, on the right and then on the left. */
  readonly marks?: (spot: Side) => readonly Bit[];
  /** 0.6 for wings one can look through. */
  readonly thick?: number;
}
const ROUND = {
  upper: curve([
    [0.03, 0.05],
    [0.12, -0.42],
    [0.56, -0.78],
    [0.92, -0.66],
    [0.84, -0.24],
    [0.5, 0.06],
  ]),
  lower: curve([
    [0.03, 0],
    [0.5, 0],
    [0.76, 0.24],
    [0.66, 0.6],
    [0.34, 0.74],
    [0.1, 0.46],
  ]),
};
const EDGED = {
  upper: [
    [0.03, 0.05],
    [0.12, -0.4],
    [0.5, -0.78],
    [0.95, -0.72],
    [0.82, -0.44],
    [0.86, -0.16],
    [0.5, 0.06],
  ] as readonly Corner[],
  lower: [
    [0.03, 0],
    [0.5, 0],
    [0.78, 0.18],
    [0.72, 0.42],
    [0.6, 0.6],
    [0.36, 0.7],
    [0.1, 0.46],
  ] as readonly Corner[],
};
/** Smaller by this share, towards the middle of the points. */
const inside = (points: readonly Corner[], by: number): readonly Corner[] => {
  const cx = points.reduce((sum, [x]) => sum + x, 0) / points.length;
  const cy = points.reduce((sum, [, y]) => sum + y, 0) / points.length;
  return points.map(([x, y]): Corner => [cx + (x - cx) * by, cy + (y - cy) * by]);
};
function butterfly({ upper, lower, colors, rim, marks, body = '#33241a' }: Kind): readonly Bit[] {
  const half = (side: 1 | -1): readonly Bit[] => {
    const flip = (points: readonly Corner[]) => points.map(([x, y]): Corner => [x * side, y]);
    const spot: Side = (x, y, w, h, color, turn = 0) =>
      ball(color, x * side, y, w, h, { turn: turn * side });
    return [
      ...(rim ? [shape(rim, flip(lower)), shape(rim, flip(upper))] : []),
      shape(colors[1], flip(rim ? inside(lower, 0.82) : lower)),
      shape(colors[0], flip(rim ? inside(upper, 0.82) : upper)),
      ...(marks?.(spot) ?? []),
    ];
  };
  return [
    ...half(1),
    ...half(-1),
    ...[-1, 1].flatMap((side) => [
      line(body, [side * 0.02, -0.4], [side * 0.22, -0.82], 0.035),
      ball(body, side * 0.22, -0.82, 0.08, 0.08),
    ]),
    ball(body, 0, 0.1, 0.16, 0.92),
    ball(body, 0, -0.34, 0.2, 0.22),
  ];
}
const BOOK: readonly (readonly Bit[])[] = [
  // Brimstone: a leaf with a corner on every wing.
  butterfly({
    ...EDGED,
    colors: ['#f2e24a', '#e6d236'],
    marks: (spot) => [
      spot(0.5, -0.34, 0.12, 0.12, '#e8872b'),
      spot(0.42, 0.32, 0.12, 0.12, '#e8872b'),
    ],
  }),
  // Small tortoiseshell: orange with black bars and blue moons along the rim.
  butterfly({
    ...EDGED,
    colors: ['#ee7a28', '#e06a1e'],
    rim: '#3a2a22',
    marks: (spot) => [
      spot(0.4, -0.5, 0.14, 0.2, '#3a2a22', 30),
      spot(0.6, -0.56, 0.12, 0.2, '#ffd25a', 30),
      spot(0.74, -0.58, 0.12, 0.18, '#3a2a22', 30),
      spot(0.5, -0.18, 0.13, 0.13, '#3a2a22'),
      ...[0.2, 0.36, 0.5].map((y, n) => spot(0.68 - n * 0.06, y, 0.09, 0.09, '#69b6ff')),
    ],
  }),
  // Peacock: four big eyes.
  butterfly({
    ...EDGED,
    colors: ['#b13a24', '#a3341f'],
    rim: '#4a3a34',
    marks: (spot) => [
      spot(0.66, -0.48, 0.34, 0.34, '#f7d774'),
      spot(0.67, -0.48, 0.24, 0.24, '#33241a'),
      spot(0.7, -0.5, 0.13, 0.13, '#7fb7ff'),
      spot(0.5, 0.34, 0.34, 0.34, '#d9cdb8'),
      spot(0.51, 0.34, 0.25, 0.25, '#33241a'),
      spot(0.53, 0.33, 0.14, 0.14, '#69a6ff'),
    ],
  }),
  // Red admiral: a red ribbon on black.
  butterfly({
    ...ROUND,
    colors: ['#2d2523', '#2d2523'],
    marks: (spot) => [
      spot(0.45, -0.34, 0.16, 0.62, '#e6432b', 42),
      spot(0.68, -0.62, 0.14, 0.09, '#ffffff', 20),
      spot(0.8, -0.5, 0.08, 0.08, '#ffffff'),
      spot(0.5, 0.58, 0.44, 0.14, '#e6432b', -30),
    ],
  }),
  // Swallowtail: yellow and black, with tails and a red eye.
  butterfly({
    upper: ROUND.upper,
    lower: [
      [0.03, 0],
      [0.5, 0],
      [0.68, 0.22],
      [0.62, 0.5],
      [0.7, 0.92],
      [0.56, 0.92],
      [0.42, 0.62],
      [0.1, 0.46],
    ],
    colors: ['#f7dc5c', '#f7dc5c'],
    rim: '#2d2523',
    marks: (spot) => [
      spot(0.36, -0.42, 0.1, 0.32, '#2d2523', 24),
      spot(0.56, -0.5, 0.1, 0.3, '#2d2523', 30),
      spot(0.72, -0.44, 0.07, 0.38, '#2d2523', 22),
      spot(0.5, 0.38, 0.22, 0.14, '#5a86d6'),
      spot(0.3, 0.5, 0.15, 0.15, '#e6432b'),
    ],
  }),
  // Common blue, with a fine white rim.
  butterfly({
    ...ROUND,
    colors: ['#6d9cf0', '#5c8ae4'],
    rim: '#f4f7ff',
    marks: (spot) => [spot(0.42, -0.36, 0.34, 0.2, '#92b8fb', -40)],
    body: '#5b6b8c',
  }),
  // Orange tip.
  butterfly({
    ...ROUND,
    colors: ['#fdfcf4', '#f3f1e2'],
    rim: '#b9b39c',
    marks: (spot) => [
      spot(0.7, -0.52, 0.34, 0.42, '#ff9a2e', 30),
      spot(0.84, -0.62, 0.12, 0.16, '#5b5246', 30),
      spot(0.46, -0.44, 0.08, 0.08, '#33241a'),
    ],
  }),
  // Marbled white: a chessboard.
  butterfly({
    ...ROUND,
    colors: ['#fbf8ea', '#fbf8ea'],
    rim: '#2d2523',
    marks: (spot) => [
      spot(0.3, -0.28, 0.2, 0.18, '#2d2523', -30),
      spot(0.5, -0.52, 0.2, 0.17, '#2d2523', -30),
      spot(0.72, -0.4, 0.2, 0.17, '#2d2523', 20),
      spot(0.54, -0.14, 0.2, 0.15, '#2d2523'),
      spot(0.3, 0.2, 0.18, 0.16, '#2d2523'),
      spot(0.56, 0.24, 0.18, 0.16, '#2d2523'),
      spot(0.42, 0.48, 0.2, 0.16, '#2d2523'),
    ],
  }),
  // Painted lady.
  butterfly({
    ...EDGED,
    colors: ['#f0a26a', '#ec965a'],
    marks: (spot) => [
      spot(0.76, -0.56, 0.36, 0.34, '#33241a', 20),
      spot(0.72, -0.62, 0.12, 0.08, '#ffffff'),
      spot(0.84, -0.48, 0.09, 0.08, '#ffffff'),
      spot(0.42, -0.4, 0.13, 0.18, '#33241a', 30),
      spot(0.56, -0.18, 0.14, 0.12, '#33241a'),
      ...[0.18, 0.34, 0.5].map((y, n) => spot(0.62 - n * 0.09, y, 0.1, 0.1, '#33241a')),
    ],
  }),
  // Monarch: orange panes in black.
  butterfly({
    ...ROUND,
    colors: ['#f27a1a', '#f58a2c'],
    rim: '#2d2020',
    marks: (spot) => [
      spot(0.46, -0.34, 0.05, 0.62, '#2d2020', 34),
      spot(0.6, -0.26, 0.05, 0.42, '#2d2020', 70),
      spot(0.42, 0.28, 0.05, 0.5, '#2d2020', -20),
      spot(0.54, 0.24, 0.05, 0.42, '#2d2020', -52),
      ...[-0.7, -0.52, -0.32].map((y, n) => spot(0.72 + n * 0.08, y, 0.06, 0.06, '#ffffff')),
      ...[0.28, 0.46, 0.6].map((y, n) => spot(0.7 - n * 0.1, y, 0.06, 0.06, '#ffffff')),
    ],
  }),
  // Blue morpho.
  butterfly({
    ...ROUND,
    colors: ['#1f8df0', '#1878dc'],
    rim: '#14203f',
    marks: (spot) => [
      spot(0.46, -0.42, 0.42, 0.2, '#6cc4ff', -44),
      spot(0.42, 0.24, 0.32, 0.18, '#58b2fb', 40),
      spot(0.82, -0.6, 0.06, 0.06, '#ffffff'),
    ],
  }),
  // Glasswing: only the rims can be seen.
  butterfly({
    ...ROUND,
    colors: ['#e4f4f6', '#e4f4f6'],
    rim: '#6b3d26',
    marks: (spot) => [
      spot(0.44, -0.32, 0.035, 0.6, '#a5795f', 38),
      spot(0.56, -0.24, 0.03, 0.44, '#a5795f', 66),
      spot(0.42, 0.28, 0.03, 0.5, '#a5795f', -30),
      spot(0.66, -0.6, 0.3, 0.1, '#ffffff', 30),
    ],
  }),
  // Hummingbird hawk-moth, in front of a flower with its long trunk.
  [
    ball('#e46aa8', 0.74, -0.5, 0.42, 0.42),
    ball('#ffe08a', 0.74, -0.5, 0.16, 0.16),
    line('#4d8a4a', [0.78, -0.32], [0.86, 0.9], 0.06),
    line('#4d4038', [0.18, -0.34], [0.46, -0.36], 0.03),
    line('#4d4038', [0.46, -0.36], [0.7, -0.5], 0.03),
    shape('#8b7a6a', [
      [-0.02, -0.2],
      [-0.44, -0.92],
      [-0.72, -0.78],
      [-0.3, -0.06],
    ]),
    shape('#e58a34', [
      [-0.16, -0.1],
      [-0.68, -0.36],
      [-0.66, -0.12],
      [-0.26, 0.08],
    ]),
    ball('#8b7a6a', -0.14, 0.02, 0.44, 0.92, { turn: 38 }),
    ball('#b9a892', -0.02, 0.02, 0.18, 0.62, { turn: 38 }),
    ball('#3a3028', -0.5, 0.46, 0.42, 0.22, { turn: -40 }),
    ball('#ffffff', -0.36, 0.3, 0.1, 0.16, { turn: 38 }),
    ball('#8b7a6a', 0.12, -0.32, 0.34, 0.32),
    ball('#33241a', 0.18, -0.36, 0.11, 0.12),
    ball('#ffffff', 0.2, -0.39, 0.04, 0.04),
    line('#4d4038', [0.12, -0.44], [0.3, -0.74], 0.045),
  ],
  // Luna moth: pale green with long tails.
  butterfly({
    upper: curve([
      [0.03, -0.12],
      [0.12, -0.46],
      [0.58, -0.76],
      [0.95, -0.62],
      [0.76, -0.3],
      [0.42, -0.02],
    ]),
    lower: curve([
      [0.03, -0.1],
      [0.42, -0.06],
      [0.56, 0.14],
      [0.4, 0.42],
      [0.44, 0.7],
      [0.58, 0.94],
      [0.38, 0.92],
      [0.22, 0.56],
      [0.1, 0.24],
    ]),
    colors: ['#a9e0a0', '#97d690'],
    body: '#f3f0dc',
    marks: (spot) => [
      spot(0.48, -0.56, 0.62, 0.06, '#8a4f7c', -30),
      spot(0.56, -0.38, 0.15, 0.13, '#f7e59a'),
      spot(0.57, -0.38, 0.07, 0.07, '#5b3a4e'),
      spot(0.34, 0.12, 0.13, 0.12, '#f7e59a'),
      spot(0.34, 0.12, 0.06, 0.06, '#5b3a4e'),
    ],
  }),
  // Map butterfly, as it looks in spring: orange with black patches and fine lines.
  butterfly({
    ...EDGED,
    colors: ['#e8802f', '#dd7226'],
    rim: '#4a2f22',
    marks: (spot) => [
      spot(0.36, -0.5, 0.12, 0.26, '#33241a', 32),
      spot(0.54, -0.34, 0.15, 0.2, '#33241a', 40),
      spot(0.68, -0.58, 0.18, 0.15, '#33241a', 10),
      spot(0.76, -0.44, 0.07, 0.07, '#ffffff'),
      spot(0.3, -0.16, 0.05, 0.32, '#f7dca8', 62),
      spot(0.3, 0.2, 0.05, 0.4, '#f7dca8', -52),
      ...[0.2, 0.34, 0.48].map((y, n) => spot(0.62 - n * 0.09, y, 0.12, 0.09, '#33241a')),
    ],
  }),
  // Camberwell beauty: dark velvet with blue dots and a cream-coloured hem.
  butterfly({
    ...EDGED,
    colors: ['#5a2230', '#51202c'],
    rim: '#f6e7a9',
    marks: (spot) => [
      ...[
        [0.44, -0.6],
        [0.6, -0.57],
        [0.72, -0.44],
        [0.7, -0.26],
        [0.64, 0.2],
        [0.58, 0.36],
        [0.45, 0.5],
      ].map(([x, y]) => spot(x!, y!, 0.09, 0.09, '#6fb2ff')),
      spot(0.52, -0.64, 0.16, 0.05, '#f6e7a9', 10),
    ],
  }),
  // Atlas moth: red-brown, with little windows and tips like the head of a snake.
  butterfly({
    upper: curve([
      [0.03, 0],
      [0.14, -0.4],
      [0.62, -0.72],
      [1, -0.78],
      [0.9, -0.5],
      [0.66, -0.12],
      [0.4, 0.04],
    ]),
    lower: curve([
      [0.03, 0],
      [0.44, 0],
      [0.7, 0.3],
      [0.56, 0.66],
      [0.28, 0.6],
      [0.08, 0.36],
    ]),
    colors: ['#b4532a', '#a94a25'],
    rim: '#e9b765',
    body: '#8a3a1e',
    marks: (spot) => [
      spot(0.5, -0.36, 0.2, 0.17, '#33241a', -30),
      spot(0.5, -0.36, 0.13, 0.11, '#fdf3dc', -30),
      spot(0.4, 0.28, 0.2, 0.17, '#33241a', 20),
      spot(0.4, 0.28, 0.13, 0.11, '#fdf3dc', 20),
      spot(0.86, -0.66, 0.17, 0.12, '#f3cf7a', -20),
      spot(0.88, -0.67, 0.06, 0.06, '#33241a'),
      spot(0.22, -0.2, 0.05, 0.34, '#f1d7a0', 40),
    ],
  }),
  // Silver-washed fritillary: golden orange with black stripes and rows of dots.
  butterfly({
    ...ROUND,
    colors: ['#f0a030', '#ea942a'],
    marks: (spot) => [
      ...[0, 1, 2, 3].map((n) => spot(0.3 + n * 0.11, -0.2 - n * 0.07, 0.045, 0.3, '#33241a', 62)),
      ...[
        [0.66, -0.66],
        [0.77, -0.54],
        [0.79, -0.38],
        [0.72, -0.24],
      ].map(([x, y]) => spot(x!, y!, 0.085, 0.085, '#33241a')),
      ...[0.16, 0.32, 0.48].map((y, n) => spot(0.63 - n * 0.06, y, 0.085, 0.085, '#33241a')),
      ...[0.14, 0.28, 0.42].map((y, n) => spot(0.44 - n * 0.05, y, 0.085, 0.085, '#33241a')),
      spot(0.24, 0.12, 0.05, 0.24, '#33241a', -60),
    ],
  }),
  // Owl butterfly: brown and blue, with one big eye on every lower wing.
  butterfly({
    ...ROUND,
    colors: ['#8a6a4c', '#6b4f3a'],
    rim: '#4b382b',
    marks: (spot) => [
      spot(0.42, -0.34, 0.5, 0.16, '#7f8fc0', -40),
      spot(0.62, -0.52, 0.3, 0.09, '#e6c98d', -30),
      spot(0.42, 0.32, 0.4, 0.4, '#f0cf6a'),
      spot(0.42, 0.32, 0.3, 0.3, '#2a1f1a'),
      spot(0.46, 0.27, 0.09, 0.12, '#ffffff'),
    ],
  }),
  // Apollo: white with black patches and red eyes.
  butterfly({
    ...ROUND,
    colors: ['#fbfaf3', '#f7f5ea'],
    rim: '#c3c0b2',
    marks: (spot) => [
      spot(0.3, -0.4, 0.14, 0.13, '#3a3633'),
      spot(0.46, -0.54, 0.14, 0.13, '#3a3633'),
      spot(0.5, -0.26, 0.15, 0.12, '#3a3633'),
      spot(0.7, -0.46, 0.13, 0.12, '#3a3633'),
      ...[
        [0.46, 0.18],
        [0.4, 0.46],
      ].flatMap(([x, y]) => [
        spot(x!, y!, 0.24, 0.24, '#33241a'),
        spot(x!, y!, 0.18, 0.18, '#e0372b'),
        spot(x!, y!, 0.07, 0.07, '#ffffff'),
      ]),
    ],
    body: '#5a554e',
  }),
];

/** A butterfly of the book, by the number in its level's id, for the album and the finish card. */
@Component({
  selector: 'app-book-butterfly',
  imports: [Bits],
  template: ` <svg viewBox="-1.1 -1.1 2.2 2.2" aria-hidden="true"><g [appBits]="bits()" /></svg> `,
  styles: `
    :host,
    svg {
      display: block;
      width: 100%;
    }
  `,
})
export class BookButterfly {
  readonly butterfly = input.required<number>();
  protected readonly bits = computed(() => BOOK[this.butterfly() - 1]!);
}

// ---- The dance card --------------------------------------------------------------------------------------

/** One value of one feature, without everything else the butterfly has. */
export function valueBits(feature: Feature, value: Value): readonly Bit[] {
  switch (feature) {
    case 'color':
      return [
        ball(WING[value].deep, 0, 0.02, 0.86, 0.86),
        ball(WING[value].main, 0, -0.02, 0.8, 0.8),
      ];
    case 'wings':
      return outlineBits(value);
    case 'dots':
      return [
        [[0, 0]],
        [
          [-0.2, 0],
          [0.2, 0],
        ],
        [
          [-0.21, 0.17],
          [0.21, 0.17],
          [0, -0.2],
        ],
      ][value]!.map(([x, y]) => ball('#33284f', x!, y!, 0.3, 0.3));
    case 'hat':
      return value
        ? hatBits([0, 0, 0, value]).map((bit) => ({
            ...bit,
            x: bit.x * 2.1,
            y: (bit.y + 0.38) * 2.1,
            w: bit.w * 2.1,
            h: bit.h * 2.1,
            r: bit.r * 2.1,
            ...(bit.points
              ? { points: bit.points.map(([x, y]): Corner => [x * 2.1, (y + 0.38) * 2.1]) }
              : {}),
          }))
        : [box('#8d86b0', 0, 0, 0.5, 0.11, { r: 0.05 })];
  }
}

/** A sign for the feature itself, whatever its value. */
const featureBits = (feature: Feature): readonly Bit[] =>
  feature === 'color'
    ? [
        ball(WING[0].main, 0, -0.2, 0.5, 0.5),
        ball(WING[1].main, -0.22, 0.17, 0.5, 0.5),
        ball(WING[2].main, 0.22, 0.17, 0.5, 0.5),
      ]
    : valueBits(feature, feature === 'dots' ? 2 : 0);

/**
 * The dance card: for every feature what the three on the floor have. With two it says whether they
 * are the same or different, with three whether that goes together.
 */
@Component({
  selector: 'app-ball-card',
  imports: [Bits],
  template: `
    @for (row of rows(); track row.feature) {
      <span
        class="row"
        [attr.data-feature]="row.feature"
        [attr.data-match]="row.match"
        [class.odd]="odd() === row.feature"
        [class.lit]="lit() === row.feature"
        [class.wish]="row.wish"
      >
        <span class="slots">
          @for (value of row.values; track $index) {
            <svg viewBox="-.52 -.52 1.04 1.04">
              @if (value === null) {
                <circle r=".4" class="free" />
              } @else {
                <g [appBits]="art(row.feature, value)" />
              }
            </svg>
          }
        </span>
        <span class="signs">
          @if (row.wish) {
            <svg class="moon" viewBox="-.62 -.62 1.24 1.24">
              <g [appBits]="what(row.feature)" />
            </svg>
          }
          <svg class="mark" viewBox="0 0 24 24">
            @switch (row.mark) {
              @case ('same') {
                <path d="M6 9.500h12M6 14.500h12" />
              }
              @case ('different') {
                <path d="M6 9.500h12M6 14.500h12M15.500 5l-7 14" />
              }
              @case ('good') {
                <path d="M6 12.500l4 4 8-9" />
              }
              @case ('bad') {
                <path d="M7 7l10 10M17 7L7 17" />
              }
            }
          </svg>
        </span>
      </span>
    }
  `,
  styles: `
    :host {
      display: flex;
      gap: 6px;
      min-width: 0;
      min-height: 0;
    }
    .row {
      display: flex;
      flex: 1 1 0;
      flex-direction: column;
      align-items: center;
      justify-content: space-evenly;
      box-sizing: border-box;
      min-width: 0;
      min-height: 0;
      padding: 4px;
      border-radius: 14px;
      background: #f1eefc;
      box-shadow: inset 0 0 0 2px #a9a1d6;
    }
    .slots {
      display: flex;
      justify-content: center;
      gap: 2px;
      width: 100%;
      min-height: 0;
    }
    .slots svg {
      flex: 0 1 38px;
      min-width: 0;
      aspect-ratio: 1;
    }
    .free {
      fill: none;
      stroke: #8d86b0;
      stroke-width: 0.06;
      stroke-dasharray: 0.16 0.1;
    }
    .mark {
      flex: none;
      width: 28px;
      height: 28px;
      border-radius: 50%;
      fill: none;
      stroke: #fff;
      stroke-width: 3;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    .signs {
      display: flex;
      flex: none;
      gap: 3px;
    }
    /* What the moon would like to see. */
    .moon {
      width: 28px;
      height: 28px;
      border-radius: 50%;
      background: #fff;
    }
    .row.wish {
      background: ${MOONLIGHT.face};
      box-shadow: inset 0 0 0 3px #c99a1e;
    }
    .row[data-match] .mark {
      background: #5a5490;
    }
    .row[data-match='good'] {
      background: #dff3e2;
      box-shadow: inset 0 0 0 2px ${LIGHT.good};
    }
    .row[data-match='good'] .mark {
      background: #2b7a45;
    }
    .row[data-match='bad'] {
      background: #fde3df;
      box-shadow: inset 0 0 0 2px ${LIGHT.bad};
    }
    .row[data-match='bad'] .mark {
      background: #b8321f;
    }
    .row.lit {
      background: #fff3c4;
      box-shadow: inset 0 0 0 4px #e0a400;
    }
    @media (orientation: landscape) {
      :host(:not(.flat)) {
        flex-direction: column;
      }
      :host(:not(.flat)) .row {
        flex-direction: row;
        justify-content: center;
        gap: 10px;
        padding: 2px 10px;
      }
      :host(:not(.flat)) .slots {
        flex: 1 1 auto;
        width: auto;
        height: 100%;
        align-items: center;
        gap: 8px;
      }
      :host(:not(.flat)) .slots svg {
        flex: 0 1 62px;
        max-height: 92%;
      }
    }
    @media (prefers-reduced-motion: no-preference) {
      .row.odd {
        animation: shakes 0.5s ease-in-out 2;
      }
      .row[data-match='good'] .mark {
        animation: pops 0.4s cubic-bezier(0.3, 1.8, 0.5, 1) both;
      }
    }
    @keyframes shakes {
      25% {
        translate: -4px 0;
      }
      75% {
        translate: 4px 0;
      }
    }
    @keyframes pops {
      from {
        scale: 0.3;
      }
    }
    :host-context(.calm-motion) .row,
    :host-context(.calm-motion) .mark {
      animation: none !important;
    }
  `,
  host: { 'aria-hidden': 'true', '[class.flat]': 'flat()' },
})
export class DanceCard {
  readonly features = input.required<readonly Feature[]>();
  /** Up to three. */
  readonly wings = input.required<readonly Wing[]>();
  /** Only once it is judged: what every feature does in the three. */
  readonly matches = input<Readonly<Partial<Record<Feature, Match>>> | null>(null);
  /** The feature that is wrong, and the one the lantern lights. */
  readonly odd = input<Feature | null>(null);
  readonly lit = input<Feature | null>(null);
  /** One beside the other on a wide screen too. */
  readonly flat = input(false);
  /** How the moon would like the three to be. */
  readonly wish = input<Wish | null>(null);
  protected readonly art = valueBits;
  protected readonly what = featureBits;

  protected readonly rows = computed(() => {
    const wings = this.wings();
    const matches = this.matches();
    const wish = this.wish();
    return this.features().map((feature) => {
      const values = [0, 1, 2].map((n) => (wings[n] ? valueOf(wings[n], feature) : null));
      const judged = matches?.[feature];
      const mark = judged
        ? judged === 'odd' || this.odd() === feature
          ? 'bad'
          : 'good'
        : (wish?.[feature] ??
          (wings.length === 2 ? (values[0] === values[1] ? 'same' : 'different') : null));
      return { feature, values, mark, match: mark, wish: !!wish?.[feature] } as const;
    });
  });
}

/** Three with a line through: nobody fits. */
@Component({
  selector: 'app-nobody',
  template: `
    <svg viewBox="0 0 48 40" aria-hidden="true">
      <g class="wing">
        <path d="M24 20C20 6 6 4 5 12s9 11 19 8c10 3 20 0 19-8S28 6 24 20z" />
        <path d="M24 20c-9 0-14 4-12 10s9 5 12-3c3 8 10 9 12 3s-3-10-12-10z" />
      </g>
      <path class="line" d="M7 35L41 5" />
    </svg>
  `,
  styles: `
    :host,
    svg {
      display: block;
      width: 100%;
    }
    .wing {
      fill: #cfc8f4;
    }
    .line {
      fill: none;
      stroke: #ffd23f;
      stroke-width: 5;
      stroke-linecap: round;
    }
  `,
})
export class NobodyPicture {}

/** Nox, whose turn it is after the button. */
@Component({
  selector: 'app-nox-picture',
  imports: [Bits],
  template: `<svg viewBox="-.7 -.52 1.4 1" aria-hidden="true"><g [appBits]="nox" /></svg>`,
  styles: `
    :host,
    svg {
      display: block;
      width: 100%;
    }
  `,
})
export class NoxPicture {
  protected readonly nox = [...noxWing(-1), ...noxWing(1), ...noxBody()];
}
