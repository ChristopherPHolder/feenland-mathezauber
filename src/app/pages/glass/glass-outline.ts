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
      <linearGradient id="glass-shine" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#fff" stop-opacity="0.55" />
        <stop offset="0.45" stop-color="#fff" stop-opacity="0" />
      </linearGradient>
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
      <!-- Keyed on the last move, so the swing or flip plays again each time. -->
      @for (move of [motion()]; track move.n) {
        <g
          class="hand"
          [class.dragging]="dragging()"
          [class.is-turning]="move.kind === 'turn'"
          [class.is-flipping]="move.kind === 'flip'"
        >
          <path class="piece" [attr.d]="hand.d" [attr.fill]="hand.fill" [attr.stroke]="hand.fill" />
          <path class="hand-shine" [attr.d]="hand.d" />
          <path class="hand-edge" [attr.d]="hand.lead" />
        </g>
      }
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
    /* The piece in hand is solid glass, lifted off the window with a soft shadow. */
    .hand {
      pointer-events: none;
      transform-box: fill-box;
      transform-origin: center;
      filter: drop-shadow(0 7px 5px #3a315066);
    }
    .hand-shine {
      fill: url(#glass-shine);
      pointer-events: none;
    }
    .hand.dragging {
      opacity: 0;
    }
    @media (prefers-reduced-motion: no-preference) {
      .hand.is-turning {
        animation: swing 0.32s cubic-bezier(0.3, 1.5, 0.6, 1);
      }
      .hand.is-flipping {
        animation: flip-over 0.36s ease-in-out;
      }
    }
    :host-context(.calm-motion) .hand {
      animation: none;
    }
    @keyframes swing {
      from {
        transform: rotate(-90deg);
      }
    }
    @keyframes flip-over {
      from {
        transform: scaleX(-1);
      }
      50% {
        transform: scaleX(0.04) scaleY(1.06);
      }
    }
  `,
})
export class GlassOutline {
  readonly rows = input.required<readonly string[]>();
  readonly pieces = input<readonly BoardPiece[]>([]);
  /** The piece in hand, at the cell it would drop into. */
  readonly held = input<BoardPiece | null>(null);
  /** The last turn or flip of the piece in hand; a new `n` plays its motion. */
  readonly motion = input<{ readonly kind: 'turn' | 'flip' | null; readonly n: number }>({
    kind: null,
    n: 0,
  });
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
