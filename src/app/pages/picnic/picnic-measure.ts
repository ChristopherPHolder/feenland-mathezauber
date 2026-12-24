import { Component, computed, input } from '@angular/core';
import { equalSizes, type Fraction } from './fractions';
import { PicnicFood } from './picnic-food';
import type { Measure } from './picnic-levels';

/** The inside of the jug, from its floor to the 1-litre line, in drawing units. */
const JUG = { floor: 88, full: 22 } as const;
const DIAL = { c: 50, r: 40 } as const;

const onDial = (turn: number, radius: number) => {
  const angle = turn * Math.PI * 2 - Math.PI / 2;
  return { x: DIAL.c + Math.cos(angle) * radius, y: DIAL.c + Math.sin(angle) * radius };
};

/**
 * One litre, one hour or one metre in equal parts, with a fraction of it filled: a lemonade jug
 * with a line at every part, a clock face from the top round, or a ribbon. It shows the whole
 * ("1 l") and the parts, never the smaller unit, which is what the child works out.
 */
@Component({
  selector: 'app-picnic-measure',
  imports: [PicnicFood],
  host: { '[attr.data-unit]': 'unit()' },
  template: `@switch (unit()) {
    @case ('litre') {
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <path class="handle" d="M74 34h8a8 8 0 0 1 8 8v20a8 8 0 0 1-8 8h-8" />
        <path class="glass" d="M22 8h48l6 5-3 5v70a5 5 0 0 1-5 5H27a5 5 0 0 1-5-5z" />
        <path class="juice" [attr.d]="juice()" />
        @for (line of lines(); track $index) {
          <path class="line" [attr.d]="'M24 ' + line + 'h20'" />
        }
        <text x="48" y="26">1 l</text>
      </svg>
    }
    @case ('hour') {
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <circle class="rim" cx="50" cy="50" r="46" />
        <path class="time" [attr.d]="sector()" />
        @for (spoke of spokes(); track $index) {
          <path class="line" [attr.d]="'M50 50L' + spoke.x + ' ' + spoke.y" />
        }
        @for (hour of hours; track hour.n) {
          <text [attr.x]="hour.x" [attr.y]="hour.y + 3" text-anchor="middle">{{ hour.n }}</text>
        }
        <circle class="pin" cx="50" cy="50" r="3" />
      </svg>
    }
    @case ('metre') {
      <div class="ends" aria-hidden="true"><span>0</span><span>1 m</span></div>
      <app-picnic-food food="ribbon" [sizes]="parts()" [shaded]="filled()" [apart]="false" />
    }
  }`,
  styles: `
    :host {
      display: block;
    }
    svg {
      display: block;
      width: 100%;
      height: auto;
    }
    text {
      fill: var(--ink);
      font: 600 11px var(--font-sans);
    }
    .glass {
      fill: #eef8ff;
      stroke: #5f8fb0;
      stroke-width: 2.4;
      stroke-linejoin: round;
    }
    .handle {
      fill: none;
      stroke: #5f8fb0;
      stroke-width: 5;
    }
    .juice {
      fill: #ffd54a;
      stroke: #c98a00;
      stroke-width: 1.2;
    }
    .line {
      stroke: #5b4a2c;
      stroke-width: 1.6;
      stroke-linecap: round;
    }
    .rim {
      fill: #fffdf6;
      stroke: #8a5a34;
      stroke-width: 4;
    }
    .time {
      fill: #ffb3c4;
      stroke: #b3395b;
      stroke-width: 1.2;
    }
    .pin {
      fill: #5b4a2c;
    }
    .ends {
      display: flex;
      justify-content: space-between;
      padding: 0 2%;
      font-size: 16px;
      font-weight: 600;
    }
  `,
})
export class PicnicMeasure {
  readonly unit = input.required<Measure>();
  readonly share = input.required<Fraction>();

  protected readonly parts = computed(() => equalSizes(this.share().d));
  protected readonly filled = computed(() => this.parts().map((_, i) => i < this.share().n));
  private level(share: number) {
    return JUG.floor - (JUG.floor - JUG.full) * share;
  }
  protected readonly lines = computed(() =>
    this.parts().map((_, index) => this.level((index + 1) / this.share().d)),
  );
  protected readonly juice = computed(() => {
    const top = this.level(this.share().n / this.share().d);
    return `M24.5 ${top}h46.5V86a4 4 0 0 1-4 4H28.5a4 4 0 0 1-4-4z`;
  });
  protected readonly spokes = computed(() =>
    this.parts().map((_, index) => onDial(index / this.share().d, DIAL.r + 3)),
  );
  protected readonly sector = computed(() => {
    const share = this.share().n / this.share().d;
    const end = onDial(share, DIAL.r + 3);
    return `M50 50V7A43 43 0 ${share > 0.5 ? 1 : 0} 1 ${end.x} ${end.y}z`;
  });
  /** The hours at the four quarters, where a real clock has them. */
  protected readonly hours = [12, 3, 6, 9].map((n) => ({ n, ...onDial(n / 12, 33) }));
}
