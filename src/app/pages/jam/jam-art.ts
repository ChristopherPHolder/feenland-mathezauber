import { Component, computed, input } from '@angular/core';
import { BUTTERFLIES, inner, marksOf, wingLine } from './jam-butterflies';

const line = (points: readonly (readonly [number, number])[]) =>
  points.map(([x, y]) => `${(x * 44).toFixed(1)},${(-y * 44).toFixed(1)}`).join(' ');

/** A butterfly with open wings, for the album and the finish card. Decoration: the words name it. */
@Component({
  selector: 'app-jam-butterfly',
  template: `<svg viewBox="-50 -46 100 92" aria-hidden="true">
    @for (side of ['1', '-1']; track side) {
      <g class="wing" [attr.transform]="'scale(' + side + ' 1)'">
        @for (part of wings(); track $index) {
          <polygon [attr.points]="part.outer" [attr.fill]="look().edge" />
          <polygon [attr.points]="part.inner" [attr.fill]="look().wing" />
        }
        @for (mark of marks(); track $index) {
          <circle
            [attr.cx]="mark.x * 44"
            [attr.cy]="-mark.y * 44"
            [attr.r]="mark.r * 44"
            [attr.fill]="look().mark"
          />
          @if (mark.ring) {
            <circle
              [attr.cx]="mark.x * 44"
              [attr.cy]="-mark.y * 44"
              [attr.r]="mark.r * 23"
              [attr.fill]="look().edge"
            />
          }
        }
      </g>
    }
    <g fill="none" stroke="#3a2a3a" stroke-width="2" stroke-linecap="round">
      <path d="M-1-13q-4-12-11-16M1-13q4-12 11-16" />
    </g>
    <ellipse cy="3" rx="4" ry="18" fill="#3a2a3a" />
    <circle cy="-14" r="5.500" fill="#4a3648" />
  </svg>`,
  styles: `
    :host {
      display: block;
    }
    svg {
      display: block;
      width: 100%;
    }
  `,
})
export class JamButterfly {
  /** The number of its level. */
  readonly kind = input.required<number>();
  protected readonly look = computed(() => BUTTERFLIES[this.kind() - 1]!);
  protected readonly marks = computed(() => marksOf(this.look()));
  protected readonly wings = computed(() =>
    (['lower', 'upper'] as const).map((part) => {
      const outer = wingLine(this.look().shape, part);
      return { outer: line(outer), inner: line(inner(outer, part)) };
    }),
  );
}
