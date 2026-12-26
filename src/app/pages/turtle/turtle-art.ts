import { Component, computed, input } from '@angular/core';
import type { Field, Land, Shell, Tile, Turn } from './turtle-land';
import { isField } from './turtle-land';

/** The ground of every landscape: its colour, a lighter one on top and a dark one for edges. */
export const GROUND: Readonly<
  Record<Land, { readonly base: string; readonly light: string; readonly dark: string }>
> = {
  meadow: { base: '#9ad95c', light: '#b9ea7e', dark: '#4f9a2c' },
  forest: { base: '#2f9a62', light: '#46b277', dark: '#14603b' },
  lake: { base: '#3fb0e8', light: '#7fd3f6', dark: '#1a6ca8' },
  sand: { base: '#f7d98a', light: '#fdecb8', dark: '#c08f33' },
  mountain: { base: '#a99fc4', light: '#c6bedb', dark: '#655a87' },
};
export const STONE = '#8a8f9c';

/** Where so many houses stand on a field of 100 by 100, one beside the other. */
const HOUSES: readonly (readonly number[])[] = [[], [50], [29, 71], [20, 50, 80]];

/** One field from above, 100 by 100: a landscape everybody knows at a glance, and its houses. */
@Component({
  selector: 'g[appTurtleField]',
  template: `
    <svg:rect
      width="100"
      height="100"
      [attr.rx]="round()"
      [attr.fill]="ground().base"
      [attr.stroke]="outlined() ? ground().dark : 'none'"
      stroke-width="4"
    />
    <svg:g [attr.transform]="field().houses ? 'translate(9 -8) scale(.82)' : null">
      @switch (field().land) {
        @case ('meadow') {
          <svg:path
            d="M12 34q3-10 6 0M44 22q3-10 6 0M80 40q3-10 6 0M22 82q3-10 6 0M66 78q3-10 6 0"
            fill="none"
            stroke="#4f9a2c"
            stroke-width="4"
            stroke-linecap="round"
          />
          @for (flower of flowers; track flower.x) {
            <svg:g [attr.transform]="'translate(' + flower.x + ' ' + flower.y + ')'">
              <svg:path
                d="M0-9a5 5 0 0 1 7 6 5 5 0 0 1-3 9 5 5 0 0 1-8 0 5 5 0 0 1-3-9 5 5 0 0 1 7-6z"
                [attr.fill]="flower.color"
              />
              <svg:circle r="3.500" fill="#ffd257" />
            </svg:g>
          }
        }
        @case ('forest') {
          @for (tree of trees; track tree.x) {
            <svg:g [attr.transform]="'translate(' + tree.x + ' ' + tree.y + ')'">
              <svg:path d="M-3 0h6v11h-6z" fill="#7a5230" />
              <svg:path d="M0-34 16-10H8L20 4h-40L-8-10h-8z" fill="#14603b" />
              <svg:path d="M0-34 8-22-6-14zM-8-10l12-2-18 12z" fill="#6fd08f" opacity="0.7" />
            </svg:g>
          }
        }
        @case ('lake') {
          <svg:path
            d="M10 26q8-9 16 0t16 0 16 0M44 52q8-9 16 0t16 0 16 0M8 76q8-9 16 0t16 0 16 0"
            fill="none"
            stroke="#d8f4ff"
            stroke-width="5"
            stroke-linecap="round"
          />
          <svg:path d="M70 24a11 7 0 1 0 14-6l-7 7z" fill="#57b96a" />
          <svg:circle cx="80" cy="20" r="4" fill="#ff9cc4" />
        }
        @case ('sand') {
          <svg:path
            d="M8 78q18-14 36 0t44 0M12 24q10-7 20 0"
            fill="none"
            stroke="#dcb35a"
            stroke-width="5"
            stroke-linecap="round"
          />
          <svg:path d="M54 68q2-22-4-36" fill="none" stroke="#9c6234" stroke-width="6" />
          <svg:path
            d="M50 32q-20-12-30 6 16-6 30-6zM50 32q-8-20-26-16 16 4 26 16zM50 32q6-20 26-18-18 6-26 18zM50 32q20-10 30 8-14-8-30-8z"
            fill="#3f9a4a"
          />
        }
        @case ('mountain') {
          <svg:path d="M4 80 36 20 66 80z" fill="#655a87" />
          <svg:path d="M36 20 66 80H44L30 52z" fill="#83789f" />
          <svg:path d="M44 80 70 34 96 80z" fill="#776c96" />
          <svg:path d="M36 20 25 41l8-3 5 6 5-6 5 3zM70 34l-9 16 7-2 4 5 5-5 3 2z" fill="#fff" />
        }
      }
    </svg:g>
    @for (x of houses(); track x) {
      <svg:g [attr.transform]="'translate(' + x + ' 92)'">
        <svg:path d="M-11-18h22V0h-22z" fill="#fff6e2" stroke="#5b2a1c" stroke-width="2.500" />
        <svg:path
          d="M-15-17 0-33l15 16z"
          fill="#e8573f"
          stroke="#5b2a1c"
          stroke-width="2.500"
          stroke-linejoin="round"
        />
        <svg:path d="M-4-12h8v12h-8z" fill="#ffc22e" stroke="#5b2a1c" stroke-width="2" />
      </svg:g>
    }
  `,
})
export class TurtleField {
  readonly field = input.required<Field>();
  /** How round the corners are: 0 where it grows together with its neighbours. */
  readonly round = input(12);
  readonly outlined = input(true);
  protected readonly ground = computed(() => GROUND[this.field().land]);
  protected readonly houses = computed(() => HOUSES[this.field().houses]!);
  protected readonly flowers = [
    { x: 28, y: 52, color: '#ff7fa8' },
    { x: 58, y: 46, color: '#ffffff' },
    { x: 82, y: 66, color: '#b07cf0' },
    { x: 42, y: 78, color: '#ffffff' },
    { x: 70, y: 20, color: '#ff7fa8' },
  ];
  protected readonly trees = [
    { x: 26, y: 40 },
    { x: 74, y: 44 },
    { x: 50, y: 78 },
  ];
}

/** The bands of the rainbow, from the outside in. */
export const BANDS = ['#f0503f', '#ff9d2e', '#ffd93b', '#4cb85c', '#3f9ff0', '#9a6be0'] as const;

/** The field that belongs to every landscape, 100 by 100. */
@Component({
  selector: 'g[appTurtleRainbow]',
  template: `
    <svg:rect width="100" height="100" rx="12" fill="#fff4fb" stroke="#b98ad0" stroke-width="4" />
    @for (band of bands; track band; let n = $index) {
      <svg:path
        [attr.d]="
          'M' +
          (12 + n * 5.5) +
          ' 74a' +
          (38 - n * 5.5) +
          ' ' +
          (44 - n * 5.5) +
          ' 0 0 1 ' +
          (76 - n * 11) +
          ' 0'
        "
        fill="none"
        [attr.stroke]="band"
        stroke-width="6.500"
      />
    }
    <svg:g fill="#ffffff" stroke="#b9c6e6" stroke-width="2.500">
      <svg:path d="M8 86a9 9 0 0 1 3-17 11 11 0 0 1 20-2 10 10 0 0 1 9 19z" />
      <svg:path d="M60 86a9 9 0 0 1 3-17 11 11 0 0 1 20-2 10 10 0 0 1 9 19z" />
    </svg:g>
  `,
})
export class TurtleRainbow {
  protected readonly bands = BANDS;
}

/** Where the second half lies beside the first, in fields. */
const STEP = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
] as const;

/** A double tile as it lies in the child's hand. */
@Component({
  selector: 'app-turtle-tile',
  imports: [TurtleField],
  template: `<svg [attr.viewBox]="box()" aria-hidden="true">
    @for (half of halves(); track $index) {
      <g
        appTurtleField
        [field]="half.field"
        [attr.transform]="'translate(' + half.x + ' ' + half.y + ')'"
      />
    }
  </svg>`,
  styles: `
    :host {
      display: block;
    }
    svg {
      display: block;
      width: 100%;
      height: 100%;
      overflow: visible;
    }
  `,
})
export class TurtleTile {
  readonly tile = input.required<Tile>();
  readonly turn = input<Turn>(0);
  protected readonly halves = computed(() => {
    const [x, y] = STEP[this.turn()];
    return this.tile().halves.map((field, half) => ({
      field,
      x: (half ? x : 0) * 100 + (x < 0 ? 100 : 0),
      y: (half ? y : 0) * 100 + (y < 0 ? 100 : 0),
    }));
  });
  protected readonly box = computed(() => (this.turn() % 2 ? '-4 -4 108 208' : '-4 -4 208 108'));
}

/** A finished land in small, on the back of its turtle: for the album and the finish card. */
@Component({
  selector: 'app-turtle-picture',
  imports: [TurtleField, TurtleRainbow],
  template: `<svg [attr.viewBox]="box()" aria-hidden="true">
    @let at = size();
    <g fill="#5fb36a" stroke="#2f6b45" stroke-width="8">
      <ellipse [attr.cx]="at.w / 2" [attr.cy]="at.h + 62" rx="58" ry="52" />
      @for (fin of at.fins; track $index) {
        <ellipse
          rx="66"
          ry="34"
          [attr.transform]="'translate(' + fin.x + ' ' + fin.y + ') rotate(' + fin.turn + ')'"
        />
      }
      <rect
        x="-42"
        y="-42"
        [attr.width]="at.w + 84"
        [attr.height]="at.h + 84"
        rx="90"
        fill="#c98a45"
        stroke="#6b4226"
      />
    </g>
    <rect
      x="-10"
      y="-10"
      [attr.width]="at.w + 20"
      [attr.height]="at.h + 20"
      rx="24"
      fill="#e8b06a"
    />
    @for (cell of cells(); track cell.at) {
      <g
        appTurtleField
        [field]="cell.field"
        [round]="6"
        [outlined]="false"
        [attr.transform]="'translate(' + cell.x + ' ' + cell.y + ')'"
      />
    }
    @for (cell of rainbows(); track cell.at) {
      <g appTurtleRainbow [attr.transform]="'translate(' + cell.x + ' ' + cell.y + ')'" />
    }
    <g [attr.transform]="'translate(' + at.w / 2 + ' ' + (at.h + 74) + ')'">
      <circle cx="-22" r="9" fill="#1d1a33" />
      <circle cx="22" r="9" fill="#1d1a33" />
      <path
        d="M-14 18q14 12 28 0"
        fill="none"
        stroke="#1d1a33"
        stroke-width="6"
        stroke-linecap="round"
      />
    </g>
  </svg>`,
  styles: `
    :host {
      display: block;
    }
    svg {
      display: block;
      width: 100%;
      height: 100%;
    }
  `,
})
export class TurtlePicture {
  readonly shell = input.required<Shell>();
  protected readonly size = computed(() => {
    const { cols, rows } = this.shell();
    const w = cols * 100;
    const h = rows * 100;
    return {
      w,
      h,
      fins: [
        { x: -44, y: 10, turn: 40 },
        { x: w + 44, y: 10, turn: -40 },
        { x: -44, y: h - 10, turn: -35 },
        { x: w + 44, y: h - 10, turn: 35 },
      ],
    };
  });
  protected readonly box = computed(() => {
    const { w, h } = this.size();
    return `-110 -56 ${w + 220} ${h + 182}`;
  });
  protected readonly cells = computed(() => {
    const { cols, spots } = this.shell();
    return spots.flatMap((spot, at) =>
      isField(spot)
        ? [{ at, field: spot, x: (at % cols) * 100, y: Math.floor(at / cols) * 100 }]
        : [],
    );
  });
  protected readonly rainbows = computed(() => {
    const { cols, spots } = this.shell();
    return spots.flatMap((spot, at) =>
      spot === 'rainbow' ? [{ at, x: (at % cols) * 100, y: Math.floor(at / cols) * 100 }] : [],
    );
  });
}

/** The gull from above, her beak to the right. A field is 100 wide. */
export const GULL_SHADE = 'M95 0C75-22 45-24 30-26 42-70 20-115-20-142-16-100-20-60-28-26Q-60-20-95-24V24Q-60 20-28 26C-20 60-16 100-20 142 20 115 42 70 30 26 45 24 75 22 95 0Z'; // prettier-ignore
/** The gull in flight; at the end with a tile in her feet. */
@Component({
  selector: 'g[appTurtleGull]',
  template: `
    @if (prey()) {
      <svg:g transform="translate(-6 0) scale(.62)">
        <svg:rect x="-100" y="-50" width="100" height="100" rx="12" fill="#2f9a62" />
        <svg:rect y="-50" width="100" height="100" rx="12" fill="#3fb0e8" />
      </svg:g>
    }
    <svg:path [attr.d]="shape" fill="#ffffff" stroke="#8fa3b8" stroke-width="5" />
    <svg:path
      d="M4-116Q-6-130-20-142-17-118-18-96ZM4 116Q-6 130-20 142-17 118-18 96Z"
      fill="#6f8296"
    />
    <svg:path d="M90-9 118 0 90 9Z" fill="#f2a03d" />
    <svg:circle cx="74" cy="-9" r="5" fill="#1d1a33" />
    <svg:circle cx="74" cy="9" r="5" fill="#1d1a33" />
  `,
})
export class TurtleGull {
  readonly prey = input(true, {
    alias: 'appTurtleGull',
    transform: (value: boolean | string) => value !== false,
  });
  protected readonly shape = GULL_SHADE;
}
