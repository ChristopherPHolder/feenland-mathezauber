import { Component, computed, input } from '@angular/core';
import type { Tower, TowerPicture as Picture } from './glass-shapes';

/**
 * A tower drawn flat: its numbered plan from above (how many cubes stand on each square, the
 * front at the bottom), or a picture of it from above, the front or the side as squares. The
 * game says in words what it is; numbers on a plan are text in the picture.
 */
@Component({
  selector: 'app-tower-picture',
  host: { 'aria-hidden': 'true' },
  template: `<svg [attr.viewBox]="viewBox()">
    @if (plan(); as plan) {
      @for (cell of planCells(); track $index) {
        <rect class="plate" [attr.x]="cell.x" [attr.y]="cell.y" width="36" height="36" rx="5" />
        @if (cell.n) {
          <text [attr.x]="cell.x + 18" [attr.y]="cell.y + 26">{{ cell.n }}</text>
        }
      }
      <path class="front" [attr.d]="frontMark()" />
    } @else if (picture(); as picture) {
      @if (picture.side !== 'top') {
        <line
          class="ground"
          x1="-2"
          [attr.y1]="picture.h * 36 + 1"
          [attr.x2]="picture.w * 36 + 2"
          [attr.y2]="picture.h * 36 + 1"
        />
      }
      @for (cell of pictureCells(); track $index) {
        <rect
          [class.cube]="cell.on"
          [class.empty]="!cell.on"
          [class.top]="picture.side === 'top'"
          [attr.x]="cell.x + 1"
          [attr.y]="cell.y + 1"
          width="34"
          height="34"
          rx="3"
        />
      }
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
    .plate {
      fill: #eef4ff;
      stroke: #5d6fa8;
      stroke-width: 2;
    }
    text {
      font: 600 22px var(--font-sans);
      fill: #2d3566;
      text-anchor: middle;
    }
    .front {
      fill: var(--gold-deep, #c58a00);
    }
    .cube {
      fill: #9fd3ff;
      stroke: #3b5aa3;
      stroke-width: 2.5;
    }
    .cube.top {
      fill: #c6b5ff;
      stroke: #5a3fa8;
    }
    .empty {
      fill: none;
      stroke: none;
    }
    .empty.top {
      fill: #f3f0fa;
      stroke: #d3cbe6;
      stroke-width: 1.5;
      stroke-dasharray: 4 3;
    }
    .ground {
      stroke: #6f5a3a;
      stroke-width: 3;
      stroke-linecap: round;
    }
  `,
})
export class TowerPicture {
  /** A plan: the tower's heights as numbers from above, with a marker at the front. */
  readonly plan = input<Tower | null>(null);
  /** A picture from one side. */
  readonly picture = input<Picture | null>(null);

  protected readonly viewBox = computed(() => {
    const plan = this.plan();
    if (plan) return `-4 -4 ${plan.w * 40 + 4} ${plan.d * 40 + 18}`;
    const picture = this.picture();
    return picture ? `-4 -4 ${picture.w * 36 + 8} ${picture.h * 36 + 8}` : '0 0 1 1';
  });
  protected readonly planCells = computed(() => {
    const plan = this.plan();
    if (!plan) return [];
    return plan.heights.map((n, index) => ({
      x: (index % plan.w) * 40,
      y: Math.floor(index / plan.w) * 40,
      n,
    }));
  });
  /** A small gold arrow under the middle of the front row. */
  protected readonly frontMark = computed(() => {
    const plan = this.plan();
    if (!plan) return '';
    const x = (plan.w * 40 - 4) / 2;
    const y = plan.d * 40 + 2;
    return `M${x} ${y}l-7 10h14z`;
  });
  protected readonly pictureCells = computed(() => {
    const picture = this.picture();
    if (!picture) return [];
    return picture.cells.map((on, index) => ({
      x: (index % picture.w) * 36,
      y: Math.floor(index / picture.w) * 36,
      on: on > 0,
    }));
  });
}
