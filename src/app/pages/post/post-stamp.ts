import { Component, computed, input } from '@angular/core';
import { faceArt, HOUSE_LOOKS } from './post-art';
import type { Stamp } from './post-scores';

/** The grounds of a series' five stamps, and what is printed behind the face. */
const GROUNDS = ['#ffe7a8', '#c9ebf5', '#d8f0c2', '#f9d2df', '#dcd2fa'] as const;
const PRINTS = [
  // A sun, a rainbow, flowers, hearts, and a golden crown on the last one.
  'M8 8l5 9M22 4l1 10M38 4l-1 10M52 8l-5 9M4 22l9 3M56 22l-9 3',
  'M4 40Q4 10 30 10T56 40M10 40Q10 16 30 16T50 40',
  'M10 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0M44 10a3 3 0 1 0 6 0a3 3 0 1 0-6 0M6 58a3 3 0 1 0 6 0a3 3 0 1 0-6 0M48 60a3 3 0 1 0 6 0a3 3 0 1 0-6 0',
  'M12 18q-7-6-4-10q3-2 4 2q1-4 4-2q3 4-4 10M48 18q-7-6-4-10q3-2 4 2q1-4 4-2q3 4-4 10M10 64q-6-5-3-9q2-2 3 2q1-4 3-2q3 4-3 9',
  'M16 16l3-11l6 6l5-9l5 9l6-6l3 11z',
] as const;

/** Little half circles cut out of the edge, like on a real stamp. */
const EDGE = (() => {
  const w = 60;
  const h = 74;
  const across = 7;
  const down = 9;
  const tooth = w / across;
  const side = h / down;
  const bite = (dx: number, dy: number, n: number) =>
    Array.from({ length: n }, () => {
      const [x, y] = [dx * 0.25, dy * 0.25];
      return `l${x} ${y}a${Math.hypot(dx, dy) / 4} ${Math.hypot(dx, dy) / 4} 0 0 0 ${dx / 2} ${dy / 2}l${x} ${y}`;
    }).join('');
  return `M0 0${bite(tooth, 0, across)}${bite(0, side, down)}${bite(-tooth, 0, across)}${bite(0, -side, down)}z`;
})();

/** One stamp of the album, or its empty place. */
@Component({
  selector: 'app-post-stamp',
  template: `<svg viewBox="-2 -2 64 78" aria-hidden="true">
    @if (empty()) {
      <rect class="empty" x="3" y="3" width="54" height="68" rx="3" />
    } @else {
      <path [attr.d]="edge" fill="#fffdf6" stroke="#b39a80" stroke-width="1" />
      <rect x="5" y="5" width="50" height="64" [attr.fill]="ground()" />
      <path class="print" [attr.d]="print()" [attr.stroke]="tint()" />
      <g transform="translate(30 40) scale(0.86)">
        @for (part of face(); track $index) {
          <path
            [attr.d]="part.d"
            [attr.fill]="part.fill ?? 'none'"
            [attr.stroke]="part.line"
            [attr.stroke-width]="part.width"
          />
        }
      </g>
      <g [attr.fill]="tint()">
        @for (dot of dots(); track dot) {
          <circle [attr.cx]="dot" cy="66" r="1.9" />
        }
      </g>
    }
  </svg>`,
  styles: `
    :host {
      display: block;
      width: 44px;
    }
    svg {
      display: block;
      width: 100%;
      height: auto;
      stroke-linejoin: round;
      stroke-linecap: round;
    }
    .print {
      fill: none;
      stroke-width: 2.4;
      opacity: 0.75;
    }
    .empty {
      fill: #ffffff70;
      stroke: #b9a27c;
      stroke-width: 1.8;
      stroke-dasharray: 4 4;
    }
  `,
})
export class PostStamp {
  readonly stamp = input.required<Stamp>();
  readonly empty = input(false);
  protected readonly edge = EDGE;
  protected readonly face = computed(() => faceArt(this.stamp().who));
  protected readonly ground = computed(() => GROUNDS[this.stamp().nr % GROUNDS.length]);
  protected readonly print = computed(() => PRINTS[this.stamp().nr % PRINTS.length]);
  protected readonly tint = computed(() => HOUSE_LOOKS[this.stamp().who].shade);
  /** Its number in the series, as dots. */
  protected readonly dots = computed(() => {
    const count = this.stamp().nr + 1;
    return Array.from({ length: count }, (_, index) => 30 + (index - (count - 1) / 2) * 6);
  });
}
