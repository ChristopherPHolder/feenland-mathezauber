import { Component, computed, input } from '@angular/core';
import { GLASS, RAINBOW } from './glass-frame';
import type { GlassGrid, MirrorLine } from './glass-shapes';

/**
 * A small stained-glass window drawn from a grid, with lead between the panes and, if asked,
 * its mirror line. Used for the windows to compare, the gallery and the films. Decorative: the
 * game says in words what it shows.
 */
@Component({
  selector: 'app-glass-pane',
  host: { 'aria-hidden': 'true' },
  template: `<svg [attr.viewBox]="'-2 -2 ' + (grid().w * S + 4) + ' ' + (grid().h * S + 4)">
    <rect
      class="frame"
      x="-2"
      y="-2"
      [attr.width]="grid().w * S + 4"
      [attr.height]="grid().h * S + 4"
      rx="4"
    />
    @for (cell of cells(); track $index) {
      <rect
        [attr.x]="cell.x"
        [attr.y]="cell.y"
        [attr.width]="S"
        [attr.height]="S"
        [attr.fill]="cell.fill"
        [class.clear]="!cell.on"
      />
    }
    <path class="lead" [attr.d]="lead()" />
    @if (lineSegment(); as seg) {
      <line
        class="mirror"
        [attr.x1]="seg[0]"
        [attr.y1]="seg[1]"
        [attr.x2]="seg[2]"
        [attr.y2]="seg[3]"
      />
    }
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
    .frame {
      fill: #3a3150;
    }
    .clear {
      opacity: 0.92;
    }
    .lead {
      fill: none;
      stroke: #3a3150;
      stroke-width: 1.6;
    }
    .mirror {
      stroke: var(--gold-deep, #c58a00);
      stroke-width: 1.6;
      stroke-dasharray: 4 3;
      stroke-linecap: round;
    }
  `,
})
export class GlassPane {
  readonly grid = input.required<GlassGrid>();
  /** Draws the mirror line, for the "where is the line?" choices. */
  readonly line = input<MirrorLine | null>(null);
  readonly rainbow = input(false);
  protected readonly S = 10;

  protected readonly cells = computed(() => {
    const { w, cells } = this.grid();
    return cells.map((cell, index) => ({
      x: (index % w) * this.S,
      y: Math.floor(index / w) * this.S,
      on: cell > 0,
      fill: this.rainbow() && cell ? RAINBOW[(index + cell) % RAINBOW.length] : GLASS[cell],
    }));
  });

  protected readonly lead = computed(() => {
    const { w, h } = this.grid();
    const S = this.S;
    let d = '';
    for (let col = 1; col < w; col++) d += `M${col * S} 0V${h * S}`;
    for (let row = 1; row < h; row++) d += `M0 ${row * S}H${w * S}`;
    return d;
  });

  protected readonly lineSegment = computed(() => {
    const line = this.line();
    const { w, h } = this.grid();
    const S = this.S;
    if (line === 'vertical') return [(w * S) / 2, -2, (w * S) / 2, h * S + 2];
    if (line === 'horizontal') return [-2, (h * S) / 2, w * S + 2, (h * S) / 2];
    if (line === 'diagonal') return [-2, -2, w * S + 2, h * S + 2];
    return null;
  });
}
