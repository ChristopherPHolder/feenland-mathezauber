import { Component, input } from '@angular/core';
import type { TreasureKind } from './mine-levels';

/**
 * A treasure the fairies order, drawn small in gold and gems: for the order scroll, the order
 * book and Moss's treasure room. An `empty` treasure is a dashed outline, a shelf spot still
 * waiting. Purely decorative; the text around it names the treasure.
 */
@Component({
  selector: 'app-mine-treasure',
  host: { 'aria-hidden': 'true', '[class.is-empty]': 'empty()' },
  template: `<svg viewBox="0 0 32 32">
    @switch (kind()) {
      @case ('crown') {
        <path class="gold" d="M5 24 7 10l5 7 4-10 4 10 5-7 2 14z" />
        <rect class="gold" x="5" y="23" width="22" height="4" rx="1.5" />
        <circle class="gem" cx="16" cy="19" r="2" />
        <circle class="gem blue" cx="10" cy="20" r="1.4" />
        <circle class="gem violet" cx="22" cy="20" r="1.4" />
      }
      @case ('lantern') {
        <path class="metal" d="M12 7a4 4 0 0 1 8 0" />
        <rect class="metal" x="10" y="8" width="12" height="3" rx="1" />
        <rect class="glass" x="11" y="11" width="10" height="13" rx="2" />
        <path class="flame" d="M16 21c-2 0-3-1.5-2-3.5l2-3.5 2 3.5c1 2 0 3.5-2 3.5z" />
        <rect class="metal" x="10" y="24" width="12" height="3" rx="1" />
      }
      @case ('wand') {
        <path class="stick" d="m7 27 12-12" />
        <path class="gold" d="m21 4 2.2 4.5 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5-3.6-3.5 5-.7z" />
      }
      @case ('ring') {
        <circle class="band" cx="16" cy="20" r="8" />
        <path class="gem blue" d="m16 5 4 4-4 5-4-5z" />
      }
      @case ('goblet') {
        <path class="gold" d="M8 5h16q0 11-8 12Q8 16 8 5z" />
        <path class="gold" d="M15 17h2v6h-2z" />
        <path class="gold" d="M10 27q6-5 12 0z" />
        <circle class="gem" cx="16" cy="10" r="1.8" />
      }
      @case ('necklace') {
        <path class="chain" d="M6 5q10 22 20 0" />
        <path class="gem violet" d="m16 18 4 4-4 6-4-6z" />
      }
      @case ('tiara') {
        <path class="gold" d="M4 24q12-10 24 0l-2 2q-10-7-20 0z" />
        <path class="gold" d="M10 18l2-7 3 6zM22 18l-2-7-3 6zM16 16l-3-7 3-4 3 4z" />
        <circle class="gem blue" cx="16" cy="9" r="1.6" />
      }
      @case ('mirror') {
        <ellipse class="gold" cx="16" cy="12" rx="8" ry="9" />
        <ellipse class="glass" cx="16" cy="12" rx="5.5" ry="6.5" />
        <path class="gold" d="M14.5 21h3l-.5 8h-2z" />
      }
      @case ('harp') {
        <path class="gold" d="M8 27V7q0-3 3-3 8 0 11 7t4 16z" />
        <path class="string" d="M11 8v18m4-17v17m4-14v14m4-8v8" />
      }
      @case ('key') {
        <circle class="band" cx="10" cy="10" r="5" />
        <path
          class="gold"
          d="M13 13 25 25l-1.5 1.5-2.5-2.5-2 2-1.5-1.5 2-2-2-2-2 2-1.5-1.5 2-2-3-3z"
        />
        <circle class="gem" cx="10" cy="10" r="1.6" />
      }
      @case ('compass') {
        <circle class="gold" cx="16" cy="17" r="11" />
        <circle class="glass" cx="16" cy="17" r="8" />
        <path class="needle" d="m16 10 2.5 7h-5z" />
        <path class="needle south" d="m16 24 2.5-7h-5z" />
        <rect class="gold" x="14" y="3" width="4" height="3" rx="1" />
      }
      @case ('shield') {
        <path class="gold" d="M16 4 27 8q0 14-11 20Q5 22 5 8z" />
        <path class="silver" d="M16 8 23 10.5q0 9-7 13.5-7-4.5-7-13.5z" />
        <path class="gem" d="m16 11 3 4-3 4-3-4z" />
      }
    }
  </svg>`,
  styles: `
    :host {
      display: inline-block;
      width: 32px;
      height: 32px;
      flex: none;
    }
    svg {
      display: block;
      width: 100%;
      height: 100%;
      stroke-linejoin: round;
      stroke-linecap: round;
    }
    .gold,
    .metal {
      fill: #ffcf40;
      stroke: #8a5a00;
      stroke-width: 1.4;
    }
    .metal {
      fill: #c9a24a;
    }
    .silver {
      fill: #dfe7f2;
      stroke: #7a8796;
      stroke-width: 1.2;
    }
    .gem {
      fill: #e2467c;
      stroke: #7d0e3b;
      stroke-width: 1;
    }
    .gem.blue {
      fill: #3d8fe0;
      stroke: #16467a;
    }
    .gem.violet {
      fill: #8a5cc7;
      stroke: #4b2c78;
    }
    .glass {
      fill: #fff4c2;
      stroke: #8a5a00;
      stroke-width: 1;
    }
    .flame {
      fill: #ff9a2e;
    }
    .stick {
      stroke: #6b3f1d;
      stroke-width: 3;
      fill: none;
    }
    .band,
    .chain {
      fill: none;
      stroke: #d99a14;
      stroke-width: 3;
    }
    .chain {
      stroke-width: 2;
      stroke-dasharray: 2 1.5;
    }
    .string {
      fill: none;
      stroke: #8a5a00;
      stroke-width: 1;
    }
    .needle {
      fill: #e2467c;
    }
    .needle.south {
      fill: #7a8796;
    }
    :host(.is-empty) svg * {
      fill: none;
      stroke: #b49b7a;
      stroke-width: 1.2;
      stroke-dasharray: 2.5 2;
    }
  `,
})
export class MineTreasure {
  readonly kind = input.required<TreasureKind>();
  readonly empty = input(false);
}
