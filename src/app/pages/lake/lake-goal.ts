import { Component, computed, input } from '@angular/core';
import type { LakeShape } from './lake-stages';

/** The lamps of the small picture: where each stands, and whether it is lit. */
type Lamp = readonly [x: number, y: number, lit: boolean];

const row = (count: number): readonly Lamp[] =>
  Array.from({ length: count }, (_, n) => [n, 0.5, true] as const);
const block = (from: number, missing: number): readonly Lamp[] =>
  [0, 1, 2, 3].map((n) => [from + (n % 2), n >> 1, n !== missing] as const);

/** What wins on this lake, as a picture of lit lamps: a row, a corner, or a row and a square. */
@Component({
  selector: 'app-lake-goal',
  template: `
    <svg [attr.viewBox]="'-1 -1 ' + (wide() + 2) + ' 42'" aria-hidden="true">
      @for (lamp of lamps(); track $index) {
        <circle
          [class.is-lit]="lamp[2]"
          [attr.cx]="10 + lamp[0] * 20"
          [attr.cy]="10 + lamp[1] * 20"
          r="8"
        />
      }
    </svg>
  `,
  styles: `
    :host {
      display: inline-block;
      flex: none;
      block-size: 1.5em;
    }
    svg {
      display: block;
      block-size: 100%;
    }
    circle {
      fill: none;
      stroke: #8b98c4;
      stroke-width: 2;
      stroke-dasharray: 3 3;
    }
    .is-lit {
      fill: #ffc93d;
      stroke: #b4600a;
      stroke-dasharray: none;
    }
  `,
})
export class LakeGoal {
  readonly shape = input.required<LakeShape>();
  readonly need = input.required<number>();
  protected readonly lamps = computed<readonly Lamp[]>(() => {
    if (this.shape() === 'corner') return block(0, 1);
    return this.shape() === 'row' ? row(this.need()) : [...row(this.need()), ...block(4.8, 4)];
  });
  protected readonly wide = computed(() => 20 + 20 * Math.max(...this.lamps().map(([x]) => x)));
}
