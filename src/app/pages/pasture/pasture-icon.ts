import { Component, computed, input } from '@angular/core';
import { askOf, type Task } from './pasture-tasks';

/** The small pictures of the game: they stand in the order, on the buttons and beside numbers. */
export type PastureIconKind =
  | 'tile'
  | 'fence'
  | 'rect'
  | 'rows'
  | 'ring'
  | 'run'
  | 'nest'
  | 'nook'
  | 'mirror'
  | 'half'
  | 'wall'
  | 'row'
  | 'cart'
  | 'touch';

const GREEN = '#5fbc50';
const DARK = '#2f7a35';
const WOOD = '#f2cf98';
const BARK = '#7a4b1e';
const picket = (x: number) => `M${x} 26V10l2.5-3.5L${x + 5} 10v16z`;
const tile = (x: number, y: number, size = 9) => `M${x} ${y}h${size}v${size}h-${size}z`;

const SHAPES: Readonly<
  Record<PastureIconKind, readonly { d: string; fill: string; line?: string; width?: number }[]>
> = {
  tile: [
    { d: 'M5 12 16 6l11 6-11 6z', fill: GREEN, line: DARK, width: 1.8 },
    { d: 'M5 12v6l11 6v-6zM27 12v6l-11 6v-6z', fill: '#a87448', line: '#6b4424', width: 1.8 },
    { d: 'M12 11l1.5 2 1.5-3M17 13l1.5 2 1.5-3', fill: 'none', line: '#c9f2b8', width: 1.6 },
  ],
  fence: [
    { d: 'M2.5 13.5h27M2.5 20.5h27', fill: 'none', line: '#b9793a', width: 3 },
    ...[4, 11, 18, 25].map((x) => ({ d: picket(x - 1), fill: WOOD, line: BARK, width: 1.6 })),
  ],
  rect: [
    { d: 'M4 8h24v16H4z', fill: GREEN, line: DARK, width: 2 },
    { d: 'M12 8v16M20 8v16M4 16h24', fill: 'none', line: DARK, width: 1.4 },
  ],
  rows: [
    { d: 'M3 8h20v7H3z', fill: GREEN, line: DARK, width: 1.8 },
    { d: 'M3 18h14v7H3z', fill: '#7ccc68', line: DARK, width: 1.8 },
    {
      d: 'M20.5 21.5a4.5 4.5 0 1 1 9 0 4.5 4.5 0 0 1-9 0zM23.4 21.5a1.7 1.7 0 1 0 3.4 0',
      fill: '#a87448',
      line: '#6b4424',
      width: 1.6,
    },
  ],
  ring: [
    { d: 'M3 3h26v26H3z', fill: GREEN, line: DARK, width: 2 },
    {
      d: 'M11 13q0-3 4-3h3q4 0 4 3v6q0 3-4 3h-4q-3 0-3-3z',
      fill: '#5cc3ec',
      line: '#1f6f9e',
      width: 1.8,
    },
    { d: 'M6 9V6h3M23 6h3v3M26 23v3h-3M9 26H6v-3', fill: 'none', line: '#ffffff', width: 2 },
  ],
  run: [
    {
      d: [0, 1, 2, 3, 4].map((n) => tile(1 + n * 6, 15, 6)).join(''),
      fill: GREEN,
      line: DARK,
      width: 1.5,
    },
    { d: 'M4 9h22M21 4l5.5 5L21 14', fill: 'none', line: '#b4386e', width: 2.6 },
  ],
  nest: [
    {
      d: tile(5, 5, 11) + tile(16, 5, 11) + tile(5, 16, 11) + tile(16, 16, 11),
      fill: GREEN,
      line: DARK,
      width: 1.8,
    },
    { d: 'M10 18a6.5 6.5 0 1 1 7 5.5q-5 .5-5-3t4-2.5', fill: 'none', line: '#fff6d6', width: 2.6 },
  ],
  nook: [
    {
      d: tile(3, 17, 12) + tile(15, 17, 12) + tile(15, 5, 12),
      fill: GREEN,
      line: DARK,
      width: 1.8,
    },
    { d: 'M15 16V4h12v12', fill: 'none', line: '#c98f4e', width: 3.4 },
    { d: 'M18.5 11.5h.1M23.5 11.5h.1', fill: 'none', line: '#fff', width: 3.4 },
  ],
  // Three tiles on this side of the brook, their partners still to come.
  mirror: [
    { d: tile(4, 5, 8) + tile(4, 13, 8) + tile(4, 21, 8), fill: GREEN, line: DARK, width: 1.6 },
    { d: 'M16 2q-2 5 0 9.500t0 9.500 0 9', fill: 'none', line: '#3aa5d8', width: 4 },
    {
      d: tile(20, 5, 8) + tile(20, 13, 8) + tile(20, 21, 8),
      fill: '#d8f0cf',
      line: DARK,
      width: 1.6,
    },
  ],
  // A tile cut from corner to corner: two halves.
  half: [
    { d: 'M4 28V7l21 21z', fill: GREEN, line: DARK, width: 1.8 },
    { d: 'M8 4h21v21z', fill: '#7ccc68', line: DARK, width: 1.8 },
  ],
  wall: [
    { d: 'M2 9h28v16H2z', fill: '#a6afba', line: '#5f6875', width: 2 },
    {
      d: 'M2 14.500h28M2 20h28M11 9v5.500M21 9v5.500M7 14.500V20M16 14.500V20M25 14.500V20M12 20v5M21 20v5',
      fill: 'none',
      line: '#5f6875',
      width: 1.6,
    },
  ],
  // One row is there, the others are only a guess.
  row: [
    {
      d: [0, 1, 2, 3].map((n) => tile(2 + n * 7, 4, 7)).join(''),
      fill: GREEN,
      line: DARK,
      width: 1.6,
    },
    { d: 'M2 14h28v6H2zM2 23h28v6H2z', fill: '#d8f0cf', line: '#7fae76', width: 1.4 },
  ],
  cart: [
    { d: 'M8 6h13v8H8z', fill: GREEN, line: DARK, width: 1.6 },
    { d: 'M3 13h22l-3 9H7zM25 13l5-4', fill: '#d99a55', line: BARK, width: 2 },
    { d: 'M8 25a3.4 3.4 0 1 0 6.8 0 3.4 3.4 0 1 0-6.8 0z', fill: '#fff4d8', line: BARK, width: 2 },
  ],
  touch: [
    {
      d: 'M12 29V14a3 3 0 0 1 6 0v6l6 1.4a3.2 3.2 0 0 1 2.4 3.8L25.5 30H14z',
      fill: '#ffe3c2',
      line: '#6b4420',
      width: 2,
    },
    {
      d: 'M15 8V4M8.5 10.5 6 7.500M21.5 10.5 24 7.5',
      fill: 'none',
      line: '#c46a00',
      width: 2.4,
    },
  ],
};

/** What the numbers to choose from count: tiles, pieces of fence or rows. */
export function answerIcon(task: Task): PastureIconKind {
  const what = askOf(task)?.what;
  if (what === 'rows') return 'row';
  return what === 'fence' || what === 'missing' ? 'fence' : 'tile';
}

@Component({
  selector: 'app-pasture-icon',
  template: `<svg viewBox="0 0 32 32" aria-hidden="true">
    @for (shape of shapes(); track $index) {
      <path
        [attr.d]="shape.d"
        [attr.fill]="shape.fill"
        [attr.stroke]="shape.line"
        [attr.stroke-width]="shape.width"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
    }
  </svg>`,
  styles: `
    :host {
      display: inline-block;
      flex: none;
      width: 1.5em;
      height: 1.5em;
    }
    svg {
      display: block;
      width: 100%;
      height: 100%;
    }
  `,
})
export class PastureIcon {
  readonly kind = input.required<PastureIconKind>();
  protected readonly shapes = computed(() => SHAPES[this.kind()]);
}
