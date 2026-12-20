import { Component, computed, input, output } from '@angular/core';
import { GLASS, PIECE_GLASS, RAINBOW } from './glass-frame';
import {
  coverOf,
  edgePath,
  outlineBox,
  parseOutline,
  Placement,
  placedQuarters,
  quarterPoints,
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
 *
 * A piece in hand and a piece set in must never look alike, or a child takes the next piece
 * while this one still hovers: in hand it is pale, see-through glass with a dashed edge, lifted
 * on a shadow; set in, it is deep, shiny glass with solid lead. The difference is in colour and
 * line, so it holds with calm or reduced motion too. The look in hand never says whether it fits.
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
        [class.is-settling]="settle()?.index === piece.index"
        [attr.d]="piece.d"
        [attr.fill]="piece.fill"
        [attr.stroke]="piece.fill"
        (pointerdown)="grab.emit({ index: piece.index, event: $event })"
      />
    }
    <path class="edge" [attr.d]="edge()" />
    @for (piece of placed(); track piece.index) {
      <path class="piece-shine" [attr.d]="piece.d" />
      <path class="piece-lead" [attr.d]="piece.lead" />
    }
    <!-- The cells a piece just snapped into flash in its colour, a ring of light runs round its
         edge and a tick pops up on it; keyed so each snap plays. -->
    @if (flash(); as flash) {
      @for (snap of [flash]; track snap.n) {
        <path class="settle-flash" [attr.d]="snap.d" [attr.fill]="snap.fill" />
        <path class="settle-ring" [attr.d]="snap.lead" />
        <g class="settle-tick" [attr.transform]="'translate(' + snap.cx + ' ' + snap.cy + ')'">
          <g class="tick-pop">
            <circle r="13" />
            <path d="m-6 0.5 4 4 8-8.5" />
          </g>
        </g>
      }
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
          <path class="hand-halo" [attr.d]="hand.lead" />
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
    /* Set glass is shiny; glass in hand has no shine yet. */
    .piece-shine {
      fill: url(#glass-shine);
      pointer-events: none;
    }
    .piece.glow {
      filter: drop-shadow(0 0 6px #fff59a) drop-shadow(0 0 3px #ffcf3a);
    }
    /* The piece in hand is pale, see-through glass with a dashed edge, lifted off the window
       on a shadow: clearly not set in yet. */
    .hand {
      pointer-events: none;
      transform-box: fill-box;
      transform-origin: center;
      filter: drop-shadow(0 9px 6px #3a315073);
    }
    .hand .piece {
      fill-opacity: 0.42;
      stroke-opacity: 0.42;
    }
    .hand-halo {
      fill: none;
      stroke: #fff;
      stroke-width: 6;
      stroke-linejoin: round;
      stroke-opacity: 0.9;
    }
    .hand-edge {
      stroke-width: 2.8;
      stroke-dasharray: 7 5;
      stroke-linecap: round;
    }
    .hand.dragging {
      opacity: 0;
    }
    .settle-flash,
    .settle-ring,
    .settle-tick {
      pointer-events: none;
      opacity: 0;
    }
    .settle-flash,
    .tick-pop {
      transform-box: fill-box;
      transform-origin: center;
    }
    .settle-ring {
      fill: none;
      stroke: #fff7c2;
      stroke-width: 7;
      stroke-linejoin: round;
      filter: drop-shadow(0 0 4px #ffcf3a);
    }
    .settle-tick circle {
      fill: #23794a;
      stroke: #fff;
      stroke-width: 3;
    }
    .settle-tick path {
      fill: none;
      stroke: #fff;
      stroke-width: 3.6;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    @media (prefers-reduced-motion: no-preference) {
      /* The colour pours in from the pale glass in hand to deep set glass, with a bounce. */
      .piece.is-settling {
        transform-box: fill-box;
        transform-origin: center;
        animation:
          settle 0.42s cubic-bezier(0.3, 1.6, 0.5, 1),
          fill-in 0.6s ease-out;
      }
      .settle-flash {
        animation: cell-flash 0.7s ease-out;
      }
      .settle-ring {
        animation: ring-glow 1s ease-out;
      }
      .settle-tick {
        animation: tick-show 1.5s ease-out;
      }
      .tick-pop {
        animation: tick-pop 0.45s cubic-bezier(0.3, 1.7, 0.5, 1);
      }
      .hand.is-turning {
        animation: swing 0.32s cubic-bezier(0.3, 1.5, 0.6, 1);
      }
      .hand.is-flipping {
        animation: flip-over 0.36s ease-in-out;
      }
    }
    :host-context(.calm-motion) .hand,
    :host-context(.calm-motion) .piece,
    :host-context(.calm-motion) .settle-flash,
    :host-context(.calm-motion) .settle-ring,
    :host-context(.calm-motion) .settle-tick,
    :host-context(.calm-motion) .tick-pop {
      animation: none;
    }
    @keyframes settle {
      from {
        transform: translateY(-7%) scale(1.08);
      }
      55% {
        transform: translateY(2%) scale(0.97);
      }
    }
    @keyframes cell-flash {
      from {
        opacity: 0.95;
        filter: brightness(1.6) drop-shadow(0 0 6px #fff7c2);
      }
      40% {
        opacity: 0.7;
        transform: scale(1.12);
      }
      to {
        opacity: 0;
        transform: scale(1.2);
      }
    }
    @keyframes fill-in {
      from {
        fill-opacity: 0.42;
        stroke-opacity: 0.42;
      }
    }
    @keyframes ring-glow {
      from {
        opacity: 1;
        stroke-width: 3;
      }
      30% {
        opacity: 1;
        stroke-width: 8;
      }
      to {
        opacity: 0;
        stroke-width: 12;
      }
    }
    @keyframes tick-show {
      from,
      75% {
        opacity: 1;
      }
      to {
        opacity: 0;
      }
    }
    @keyframes tick-pop {
      from {
        transform: scale(0.2);
      }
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
  /** The piece that just snapped in; a new `n` flashes its cells and settles it with a bounce. */
  readonly settle = input<{ readonly index: number; readonly n: number } | null>(null);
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
  protected readonly flash = computed(() => {
    const settle = this.settle();
    const piece = settle && this.placed().find((placed) => placed.index === settle.index);
    return piece ? { ...piece, n: settle.n } : null;
  });
  protected readonly heldDraw = computed(() => {
    const piece = this.held();
    return piece ? this.draw(piece) : null;
  });

  private draw(piece: BoardPiece) {
    const quarters = placedQuarters(piece.placement);
    // Every quarter has the same area, so the mean of their corners is the piece's middle.
    const points = quarters.flatMap(quarterPoints);
    const mean = (axis: 0 | 1) =>
      (points.reduce((sum, p) => sum + p[axis], 0) / points.length) * this.S;
    return {
      index: piece.index,
      cx: mean(0),
      cy: mean(1),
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
