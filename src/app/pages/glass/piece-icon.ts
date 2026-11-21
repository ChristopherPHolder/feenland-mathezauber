import { Component, computed, input } from '@angular/core';
import { GLASS, PIECE_GLASS, RAINBOW } from './glass-frame';
import { coverOf, edgePath, PieceKind, Pose, shapeOf, shapePath, shapeSize } from './glass-shapes';

/**
 * One glass piece as it lies, for the tray. It scales to fit a square of 2 cells, so the big
 * triangle looks big and the small one small, as they will in the window.
 */
@Component({
  selector: 'app-piece-icon',
  host: { 'aria-hidden': 'true' },
  template: `<svg viewBox="-4 -4 88 88">
    <g [attr.transform]="'translate(' + offset().x + ' ' + offset().y + ')'">
      <path [attr.d]="fillPath()" [attr.fill]="fill()" [attr.stroke]="fill()" stroke-width="0.6" />
      <path class="lead" [attr.d]="leadPath()" />
    </g>
  </svg>`,
  styles: `
    :host {
      display: block;
    }
    svg {
      display: block;
      width: 100%;
      height: 100%;
    }
    .lead {
      fill: none;
      stroke: #3a3150;
      stroke-width: 3;
      stroke-linejoin: round;
    }
  `,
})
export class PieceIcon {
  readonly kind = input.required<PieceKind>();
  readonly pose = input.required<Pose>();
  /** The piece's place in the tray, which gives its colour. */
  readonly index = input(0);
  readonly rainbow = input(false);
  private readonly S = 40;
  private readonly shape = computed(() => shapeOf(this.kind(), this.pose()));
  protected readonly offset = computed(() => {
    const { w, h } = shapeSize(this.shape());
    return { x: ((2 - w) * this.S) / 2, y: ((2 - h) * this.S) / 2 };
  });
  protected readonly fillPath = computed(() => shapePath(this.shape(), this.S));
  protected readonly leadPath = computed(() =>
    edgePath(coverOf([{ kind: this.kind(), pose: this.pose(), x: 0, y: 0 }]), this.S),
  );
  protected readonly fill = computed(() =>
    this.rainbow()
      ? RAINBOW[this.index() % RAINBOW.length]
      : GLASS[PIECE_GLASS[this.index() % PIECE_GLASS.length]],
  );
}
