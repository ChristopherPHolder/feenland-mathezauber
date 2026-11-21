import { Component, computed, input, output } from '@angular/core';
import { GLASS, PIECE_GLASS, RAINBOW } from './glass-frame';
import {
  coverOf,
  edgePath,
  outlineBox,
  parseOutline,
  Placement,
  placedQuarters,
  shapePath,
} from './glass-shapes';

/** Margin around the outline, in cells, so a piece can hang over the edge while it moves. */
export const OUTLINE_MARGIN = 0.6;

export interface BoardPiece {
  /** The piece's place in the tray, which also gives its colour. */
  readonly index: number;
  readonly placement: Placement;
}

/**
 * The window frame for glass pieces: the outline to fill, the pieces already set in it, and the
 * piece in hand hovering where it would go. One cell is `S` units; the game converts pointer
 * positions with `OUTLINE_MARGIN` and the drawn width. Decorative for screen readers: the tray
 * and the status line carry everything in words.
 */
@Component({
  selector: 'app-glass-outline',
  host: { 'aria-hidden': 'true' },
  template: `<svg [attr.viewBox]="viewBox()">
    <defs>
      <pattern
        id="glass-hatch"
        width="8"
        height="8"
        patternUnits="userSpaceOnUse"
        patternTransform="rotate(45)"
      >
        <rect width="8" height="8" class="hatch-bg" />
        <line x1="0" y1="0" x2="0" y2="8" class="hatch" />
      </pattern>
    </defs>
    <path class="hole" [attr.d]="holePath()" fill="url(#glass-hatch)" />
    @for (piece of placed(); track piece.index) {
      <path
        class="piece"
        [class.glow]="glow() === piece.index"
        [attr.d]="piece.d"
        [attr.fill]="piece.fill"
        [attr.stroke]="piece.fill"
        (pointerdown)="grab.emit({ index: piece.index, event: $event })"
      />
    }
    <path class="edge" [attr.d]="edge()" />
    @for (piece of placed(); track piece.index) {
      <path class="piece-lead" [attr.d]="piece.lead" />
    }
    @if (heldDraw(); as hand) {
      <g class="hand" [class.dragging]="dragging()">
        <path class="piece" [attr.d]="hand.d" [attr.fill]="hand.fill" [attr.stroke]="hand.fill" />
        <path class="hand-edge" [attr.d]="hand.lead" />
      </g>
    }
  </svg>`,
  styles: `
    :host {
      display: block;
      touch-action: none;
    }
    svg {
      display: block;
      width: 100%;
      height: 100%;
      overflow: visible;
    }
    .hatch-bg {
      fill: #f7f1e3;
    }
    .hatch {
      stroke: #e2d6bd;
      stroke-width: 3;
    }
    .edge {
      fill: none;
      stroke: #3a3150;
      stroke-width: 4;
      stroke-linejoin: round;
      stroke-linecap: round;
    }
    .piece {
      stroke-width: 0.6;
      cursor: grab;
    }
    .piece-lead,
    .hand-edge {
      fill: none;
      stroke: #3a3150;
      stroke-width: 2.4;
      stroke-linejoin: round;
    }
    .piece.glow {
      filter: drop-shadow(0 0 6px #fff59a) drop-shadow(0 0 3px #ffcf3a);
    }
    .hand {
      opacity: 0.88;
      pointer-events: none;
    }
    .hand .hand-edge {
      stroke: #fff;
      stroke-dasharray: 6 4;
      stroke-width: 3;
    }
    .hand.dragging {
      opacity: 0;
    }
  `,
})
export class GlassOutline {
  readonly rows = input.required<readonly string[]>();
  readonly pieces = input<readonly BoardPiece[]>([]);
  /** The piece in hand, at the cell it would drop into. */
  readonly held = input<BoardPiece | null>(null);
  /** While dragging, the floating copy follows the finger and this one hides. */
  readonly dragging = input(false);
  /** The piece to glow, for "which shape is this?". */
  readonly glow = input<number | null>(null);
  readonly rainbow = input(false);
  readonly grab = output<{ index: number; event: PointerEvent }>();

  protected readonly S = 40;
  private readonly cover = computed(() => parseOutline(this.rows()));
  readonly box = computed(() => outlineBox(this.cover()));
  protected readonly viewBox = computed(() => {
    const { w, h } = this.box();
    const m = OUTLINE_MARGIN * this.S;
    return `${-m} ${-m} ${w * this.S + 2 * m} ${h * this.S + 2 * m}`;
  });
  protected readonly holePath = computed(() => shapePath(this.quarters(), this.S));
  private readonly quarters = computed(() =>
    [...this.cover()].map((key) => key.split(',').map(Number) as [number, number, number]),
  );
  protected readonly edge = computed(() => edgePath(this.cover(), this.S));

  protected readonly placed = computed(() => this.pieces().map((piece) => this.draw(piece)));
  protected readonly heldDraw = computed(() => {
    const piece = this.held();
    return piece ? this.draw(piece) : null;
  });

  private draw(piece: BoardPiece) {
    const quarters = placedQuarters(piece.placement);
    return {
      index: piece.index,
      d: shapePath(quarters, this.S),
      lead: edgePath(coverOf([piece.placement]), this.S),
      fill: this.fill(piece.index),
    };
  }

  private fill(index: number) {
    return this.rainbow()
      ? RAINBOW[index % RAINBOW.length]
      : GLASS[PIECE_GLASS[index % PIECE_GLASS.length]];
  }
}
