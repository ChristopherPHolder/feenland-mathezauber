import { Component, computed, input } from '@angular/core';
import { PILE_COLORS } from './mine-frame';
import type { Place } from './mine-math';

const TINTS = [PILE_COLORS.gem, PILE_COLORS.bar, PILE_COLORS.block, PILE_COLORS.crystal] as const;

/**
 * A small picture of one piece: a gem, a bar of ten, a block of a hundred or the giant crystal.
 * Drawn like the pieces in the flat mine, with a white edge so it shows on a coloured button.
 */
@Component({
  selector: 'app-mine-piece',
  host: { 'aria-hidden': 'true' },
  styles: `
    :host {
      display: inline-grid;
      flex: none;
    }
    svg {
      height: 21px;
      width: auto;
      overflow: visible;
    }
  `,
  template: `<svg
    [attr.viewBox]="'0 0 ' + width() + ' 26'"
    [attr.fill]="tint()"
    stroke="#fff"
    stroke-width="1.6"
    stroke-linejoin="round"
  >
    @switch (place()) {
      @case (0) {
        <path d="M8 5 14 11 8 21 2 11zM2 11h12" />
      }
      @case (1) {
        <rect x="1.5" y="1" width="8" height="24" rx="3" />
        <path d="M1.5 7h8M1.5 13h8M1.5 19h8" stroke-width="1.2" />
      }
      @case (2) {
        <rect x="1" y="2" width="22" height="22" rx="3" />
        <path d="M8.3 2v22M15.6 2v22M1 9.3h22M1 16.6h22" stroke-width="1.2" />
      }
      @default {
        <path d="M13 1 24 8v11l-11 6L2 19V8zM2 8l11 6 11-6M13 14v11" />
      }
    }
  </svg>`,
})
export class MinePiece {
  readonly place = input.required<Place>();
  protected readonly tint = computed(() => TINTS[this.place()]);
  protected readonly width = computed(() => [16, 11, 24, 26][this.place()]);
}
