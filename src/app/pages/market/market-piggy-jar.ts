import { Component, input } from '@angular/core';

/**
 * The hero's piggy bank: a glass jar with a pink piggy lid that fills with gold coins as they
 * saves. `fill` runs from 0 (empty) to 1 (enough for the wish). Decorative: whoever shows it
 * says the amounts in words.
 */
@Component({
  selector: 'app-market-piggy-jar',
  host: { 'aria-hidden': 'true', '[style.--fill]': 'fill()' },
  template: `<svg viewBox="0 0 120 140">
    <defs>
      <clipPath [attr.id]="clip">
        <path d="M26 40q-3-6 9-6h50q12 0 9 6l4 76q0 18-18 18H40q-18 0-18-18z" />
      </clipPath>
    </defs>
    <path class="glass" d="M26 40q-3-6 9-6h50q12 0 9 6l4 76q0 18-18 18H40q-18 0-18-18z" />
    <g [attr.clip-path]="'url(#' + clip + ')'">
      <g class="coins">
        <rect x="18" y="34" width="84" height="100" class="gold" />
        @for (row of rows; track row) {
          <path class="coin-edge" [attr.d]="'M18 ' + row + 'q10 4 21 0t21 0 21 0 21 0'" />
        }
        <path class="shine-top" d="M18 36q10 -4 21 0t21 0 21 0 21 0" />
      </g>
    </g>
    <path class="glass-rim" d="M26 40q-3-6 9-6h50q12 0 9 6l4 76q0 18-18 18H40q-18 0-18-18z" />
    <path class="gleam" d="M33 50q-3 30 0 62" />
    <rect class="neck" x="36" y="22" width="48" height="14" rx="5" />
    <ellipse class="lid" cx="60" cy="20" rx="30" ry="12" />
    <path class="ear" d="M38 13l-6-11 13 6z" />
    <path class="ear" d="M82 13l6-11-13 6z" />
    <rect class="slot" x="50" y="10" width="20" height="3.5" rx="1.75" />
    <circle class="eye" cx="48" cy="20" r="2.2" />
    <circle class="eye" cx="72" cy="20" r="2.2" />
    <ellipse class="snout" cx="60" cy="24" rx="7" ry="5" />
    <circle class="nostril" cx="57.5" cy="24" r="1.3" />
    <circle class="nostril" cx="62.5" cy="24" r="1.3" />
    <circle class="cheek" cx="42" cy="25" r="3" />
    <circle class="cheek" cx="78" cy="25" r="3" />
  </svg>`,
  styles: `
    :host {
      display: block;
      aspect-ratio: 6 / 7;
    }
    svg {
      display: block;
      width: 100%;
      height: 100%;
      overflow: visible;
    }
    .glass {
      fill: #eef8ff;
    }
    .glass-rim {
      fill: none;
      stroke: #8fb6cf;
      stroke-width: 3;
    }
    .gleam {
      fill: none;
      stroke: #fff;
      stroke-width: 4;
      stroke-linecap: round;
      opacity: 0.8;
    }
    .coins {
      transform-box: view-box;
      transform-origin: 60px 134px;
      transform: translateY(calc((1 - var(--fill, 0)) * 100px));
      transition: transform 900ms cubic-bezier(0.3, 1.4, 0.5, 1);
    }
    .gold {
      fill: #ffd25e;
    }
    .coin-edge {
      fill: none;
      stroke: #e8a92c;
      stroke-width: 2;
    }
    .shine-top {
      fill: none;
      stroke: #fff2b8;
      stroke-width: 3;
    }
    .neck {
      fill: #dbeef9;
      stroke: #8fb6cf;
      stroke-width: 2;
    }
    .lid,
    .ear {
      fill: #ff9cc4;
      stroke: #d95a90;
      stroke-width: 2;
      stroke-linejoin: round;
    }
    .slot {
      fill: #8a2f58;
    }
    .eye,
    .nostril {
      fill: #5a2340;
    }
    .snout {
      fill: #ffc2db;
      stroke: #d95a90;
      stroke-width: 1.5;
    }
    .cheek {
      fill: #ff6fa5;
      opacity: 0.45;
    }
    @media (prefers-reduced-motion: reduce) {
      .coins {
        transition: none;
      }
    }
  `,
})
export class MarketPiggyJar {
  /** How full the jar is, 0 to 1. */
  readonly fill = input(0);
  protected readonly clip = `piggy-jar-${nextJar++}`;
  protected readonly rows = [48, 60, 72, 84, 96, 108, 120, 132];
}

let nextJar = 0;
