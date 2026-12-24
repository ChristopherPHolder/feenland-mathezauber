import { Component, computed, input } from '@angular/core';
import { beadLook, DISC, type BeadId } from './weaver-beads';

/** One bead as a flat picture: its shape, a dark edge, a gleam and the hole for the thread. */
@Component({
  selector: 'app-weaver-bead',
  template: `<svg viewBox="-56 -56 112 112" aria-hidden="true">
    <path
      [attr.d]="look().path"
      [attr.fill]="look().color"
      [attr.stroke]="look().shade"
      stroke-width="8"
      stroke-linejoin="round"
    />
    @if (number() === null) {
      <ellipse cx="-14" cy="-17" rx="11" ry="6" transform="rotate(-32 -14 -17)" class="gleam" />
      <circle r="6.5" cy="5" [attr.fill]="look().shade" />
    } @else {
      <text y="4" text-anchor="middle" dominant-baseline="central" [attr.font-size]="fontSize()">
        {{ number() }}
      </text>
    }
  </svg>`,
  styles: `
    :host {
      display: block;
      aspect-ratio: 1;
    }
    svg {
      display: block;
      width: 100%;
      height: auto;
      overflow: visible;
    }
    .gleam {
      fill: #ffffffb0;
    }
    text {
      font-family: inherit;
      font-weight: 600;
      fill: var(--ink);
    }
  `,
})
export class WeaverBead {
  readonly bead = input<BeadId | null>(null);
  /** A number bead instead: a wooden disc with this number. */
  readonly number = input<number | null>(null);
  protected readonly look = computed(() => {
    const bead = this.bead();
    return bead ? beadLook(bead) : DISC;
  });
  protected readonly fontSize = computed(() => (`${this.number()}`.length > 2 ? 40 : 50));
}
