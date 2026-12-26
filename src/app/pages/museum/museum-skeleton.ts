import { Component, computed, input } from '@angular/core';
import { Bits } from '../../shared/bits/bits-art';
import { BONES } from './museum-bones';

/** The far legs lie behind the ribs, so everything is drawn from the back to the front. */
const PIECES = BONES.map((bits, n) => ({
  id: `museum-${n + 1}`,
  bits: [...bits].sort((one, other) => one.z - other.z),
  z: Math.min(...bits.map(({ z }) => z)),
})).sort((one, other) => one.z - other.z);

/** The skeleton in the hall, with the bones that have been found. The others show as a shadow. */
@Component({
  selector: 'app-museum-skeleton',
  imports: [Bits],
  template: `<svg viewBox="-5.5 -7.5 10.700 7.800" aria-hidden="true">
    @for (piece of pieces(); track piece.id) {
      <g
        [class.shadow]="!piece.mine"
        [class.fresh]="piece.id === fresh()"
        [appBits]="piece.bits"
      ></g>
    }
  </svg>`,
  styles: `
    :host {
      display: block;
      min-width: 0;
      min-height: 0;
    }
    svg {
      display: block;
      width: 100%;
      height: 100%;
    }
    .shadow {
      filter: grayscale(1);
      opacity: 0.26;
    }
    .fresh {
      filter: sepia(1) saturate(4) brightness(1.05);
    }
    @media (prefers-reduced-motion: no-preference) {
      .fresh {
        animation: found 1.1s cubic-bezier(0.3, 1.6, 0.5, 1) 0.3s both;
      }
    }
    @keyframes found {
      from {
        opacity: 0;
        translate: 0 -2.5px;
      }
    }
    :host-context(.calm-motion) .fresh {
      animation: none;
    }
  `,
})
export class MuseumSkeleton {
  /** By the ids of their levels. */
  readonly found = input.required<readonly string[]>();
  /** This one stands out: it is new, or it is telling something. */
  readonly fresh = input<string | null>(null);
  protected readonly pieces = computed(() =>
    PIECES.map(({ id, bits }) => ({ id, bits, mine: this.found().includes(id) })),
  );
}
