import { Component, computed, input } from '@angular/core';
import { Bits } from '../../shared/bits/bits-art';
import {
  HATCH,
  HATCH_WIDE,
  LOOK,
  type Patch,
  PIECE,
  shelvesOf,
  SPINES,
  STEPS,
  waysOf,
} from './maze-look';
import { bookBits } from './maze-pictures';

/** One of the twenty books, by the number of its level. */
@Component({
  selector: 'app-maze-book',
  imports: [Bits],
  template: `<svg viewBox="-1.900 -4.100 3.800 4.400" aria-hidden="true">
    <g [appBits]="bits()"></g>
  </svg>`,
  styles: `
    :host,
    svg {
      display: block;
      width: 100%;
    }
  `,
})
export class MazeBook {
  readonly kind = input.required<number>();
  protected readonly bits = computed(() => bookBits(this.kind()));
}

const rect = ({ x, z, w, d }: Patch, grow = 0): string =>
  `M${x - w / 2 - grow} ${z - d / 2 - grow}h${w + grow * 2}v${d + grow * 2}h${-w - grow * 2}z`;

/** The loose piece of floor, seen from right above. It turns with the child's taps. */
@Component({
  selector: 'app-maze-piece',
  template: `<svg viewBox="-.560 -.560 1.120 1.120" aria-hidden="true">
    <g class="piece" [style.rotate.deg]="turn() * 90">
      <rect
        [attr.x]="-half"
        [attr.y]="-half"
        [attr.width]="half * 2"
        [attr.height]="half * 2"
        rx="0.05"
        [attr.fill]="look.wood"
      />
      <path [attr.d]="ways()" [attr.fill]="look.way" />
      @for (shelf of shelves(); track $index) {
        <path [attr.d]="shelf.d" [attr.fill]="shelf.color" />
      }
      @if (hatch()) {
        <circle [attr.r]="wide" [attr.fill]="holes.hole" />
        <path
          [attr.d]="steps"
          fill="none"
          [attr.stroke]="holes.step"
          stroke-width="0.034"
          stroke-linecap="round"
        />
        <circle [attr.r]="wide" fill="none" [attr.stroke]="holes.rim" stroke-width="0.055" />
      }
    </g>
  </svg>`,
  styles: `
    :host,
    svg {
      display: block;
      width: 100%;
    }
    @media (prefers-reduced-motion: no-preference) {
      .piece {
        transition: rotate 0.25s cubic-bezier(0.3, 1.4, 0.5, 1);
      }
    }
    :host-context(.calm-motion) .piece {
      transition: none;
    }
  `,
})
export class MazePiece {
  readonly open = input.required<number>();
  /** Quarter turns to the right; it may go on and on. */
  readonly turn = input(0);
  /** One end of the secret passage. */
  readonly hatch = input(false);
  protected readonly holes = HATCH;
  protected readonly wide = HATCH_WIDE;
  protected readonly steps = STEPS;
  protected readonly look = LOOK;
  protected readonly half = PIECE / 2;
  protected readonly ways = computed(() =>
    waysOf(this.open())
      .map((one) => rect(one))
      .join(''),
  );
  protected readonly shelves = computed(() =>
    shelvesOf(this.open()).flatMap(({ x, z, w, d }, n) => {
      const across = w >= d;
      const long = (across ? w : d) - 0.04;
      return [0, 1, 2].map((k) => {
        const off = -long / 2 + ((k + 0.5) * long) / 3;
        const patch = across
          ? { x: x + off, z, w: long / 3 - 0.02, d: d - 0.05 }
          : { x, z: z + off, w: w - 0.05, d: long / 3 - 0.02 };
        return { d: rect(patch), color: SPINES[(n * 2 + k) % SPINES.length]! };
      });
    }),
  );
}
