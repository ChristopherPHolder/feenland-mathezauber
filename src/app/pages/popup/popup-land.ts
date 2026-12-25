import { Component, computed, input } from '@angular/core';
import { Bits } from '../../shared/bits/bits-art';
import { SHEET_COLUMNS, SHEET_ROWS, SHEET_URL, type ToyId } from '../../shared/toys/toy-list';
import { landOf } from './popup-lands';
import { cropOf } from './popup-scene';

/** A finished page of the book, for the album and the finish card. */
@Component({
  selector: 'app-popup-land',
  imports: [Bits],
  template: `<svg viewBox="-5 -4.500 10 4.700" aria-hidden="true">
    <rect x="-5" y="-4.500" width="10" height="4.700" [attr.fill]="one().sky" />
    @for (layer of one().layers; track $index) {
      <g class="layer" [style.--n]="$index"><g [appBits]="layer" /></g>
    }
    @for (toy of standing(); track toy.id) {
      <svg
        class="toy"
        [attr.x]="toy.x"
        [attr.y]="-toy.size"
        [attr.width]="toy.size"
        [attr.height]="toy.size"
        [attr.viewBox]="toy.crop"
      >
        <image [attr.href]="sheet" [attr.width]="columns" [attr.height]="rows" />
      </svg>
    }
  </svg>`,
  styles: `
    :host,
    svg {
      display: block;
      width: 100%;
    }
    .layer {
      transform-box: fill-box;
      transform-origin: 50% 100%;
    }
    @media (prefers-reduced-motion: no-preference) {
      :host(.jumps) .layer {
        animation: rises 0.6s cubic-bezier(0.3, 1.7, 0.5, 1) calc(var(--n) * 0.12s) both;
      }
    }
    @keyframes rises {
      from {
        transform: scaleY(0.4);
      }
    }
    :host-context(.calm-motion) .layer {
      animation: none;
    }
  `,
})
export class PopupLand {
  readonly land = input.required<number>();
  /** What stands in it: the pictures of the last page. */
  readonly toys = input<readonly ToyId[]>([]);
  protected readonly one = computed(() => landOf(this.land()));
  protected readonly sheet = SHEET_URL;
  protected readonly columns = SHEET_COLUMNS;
  protected readonly rows = SHEET_ROWS;
  protected readonly standing = computed(() => {
    const toys = this.toys();
    const size = Math.min(2.6, 9 / Math.max(1, toys.length));
    return toys.map((id, n) => ({
      id,
      size,
      crop: cropOf(id),
      x: (n - (toys.length - 1) / 2) * Math.min(3.2, 9.4 / toys.length) - size / 2,
    }));
  });
}
