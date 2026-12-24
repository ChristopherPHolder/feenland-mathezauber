import { Component, computed, input } from '@angular/core';
import type { Month } from './calendar-dates';

const KNUCKLES = [15, 35, 55, 75] as const;

/** Where a month lies when the months are counted along both fists, in the picture's 196 × 72. */
export function knuckleOf(month: Month): { x: number; y: number; long: boolean } {
  // July is the last bump of the first fist and August the first one of the second.
  const [side, step] = month <= 7 ? [0, month - 1] : [104, month - 8];
  const long = step % 2 === 0;
  return { x: side + 15 + step * 10, y: long ? 16 : 25, long };
}

/**
 * Two fists side by side, the bumps and the dips between them: where the months are counted on.
 * It shows where to count, not which month is which.
 */
@Component({
  selector: 'app-calendar-fists',
  template: `<svg viewBox="0 0 196 72" aria-hidden="true">
    @for (side of [0, 104]; track side) {
      <g [attr.transform]="'translate(' + side + ' 0)'">
        <path
          class="hand"
          d="M5 66V30a10 10 0 0 1 20-3a10 10 0 0 1 20-2a10 10 0 0 1 20 2a10 10 0 0 1 20 3v24a12 12 0 0 1-12 12z"
        />
        <path class="fold" d="M25 34v20M45 32v22M65 34v20" />
        @for (x of knuckles; track x) {
          <circle class="bump" [attr.cx]="x" cy="16" r="5" />
        }
        @for (x of knuckles.slice(1); track x) {
          <circle class="dip" [attr.cx]="x - 10" cy="25" r="4" />
        }
      </g>
    }
    @if (spot(); as spot) {
      <circle class="spot" [attr.cx]="spot.x" [attr.cy]="spot.y" r="9" />
    }
  </svg>`,
  styles: `
    :host {
      display: block;
      aspect-ratio: 196 / 72;
    }
    svg {
      display: block;
      width: 100%;
      height: 100%;
    }
    .hand {
      fill: #f3c8a0;
      stroke: #7a4a2a;
      stroke-width: 2.5;
      stroke-linejoin: round;
    }
    .fold {
      fill: none;
      stroke: #7a4a2a;
      stroke-width: 2;
      stroke-linecap: round;
      opacity: 0.55;
    }
    .bump {
      fill: #c8303f;
      stroke: #fff;
      stroke-width: 1.5;
    }
    .spot {
      fill: none;
      stroke: #26315c;
      stroke-width: 3.5;
    }
    .dip {
      fill: #2a6ca8;
      stroke: #fff;
      stroke-width: 1.5;
    }
  `,
})
export class CalendarFists {
  /** The month the film's finger is on. */
  readonly at = input<Month | null>(null);
  protected readonly knuckles = KNUCKLES;
  protected readonly spot = computed(() => {
    const month = this.at();
    return month ? knuckleOf(month) : null;
  });
}
