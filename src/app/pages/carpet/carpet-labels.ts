import { Component, computed, input } from '@angular/core';
import type { CarpetFrame } from './carpet-frame';
import { layoutFor, pieceBox, rollBox } from './carpet-layout';

/** Pieces narrower than this write their sum downwards. */
const NARROW = 66;

/**
 * The numbers over the frame: the sum on the sign, what each piece of carpet is worth, and what
 * is left on the roll. The same over the 3D world and the flat scene.
 */
@Component({
  selector: 'app-carpet-labels',
  template: `
    <span class="sign" [style.left.px]="at().sign.x" [style.top.px]="at().sign.y">{{
      sign()
    }}</span>
    @for (one of pieces(); track one.key) {
      <span
        class="piece"
        [class.second]="one.second"
        [class.down]="one.down"
        [class.known]="one.known"
        [class.active]="one.active"
        [class.spare]="one.spare"
        [style.left.px]="one.x"
        [style.top.px]="one.y"
        [style.font-size.px]="one.size"
      >
        @for (word of one.words; track $index) {
          <span>{{ word }}</span>
        }
      </span>
    }
    @if (roll(); as roll) {
      <span class="roll" [style.left.px]="roll.x" [style.top.px]="roll.y">{{ roll.text }}</span>
    }
  `,
  styles: `
    :host {
      position: absolute;
      inset: 0;
      pointer-events: none;
      font-family: var(--font-sans);
      font-variant-numeric: tabular-nums;
    }
    .sign,
    .piece,
    .roll {
      position: absolute;
      translate: -50% -50%;
      color: var(--ink);
      font-weight: 800;
      line-height: 1;
      white-space: nowrap;
    }
    .sign {
      padding: 0.2em 0.5em 0.24em;
      border: 3px solid #8a5a34;
      border-radius: 10px;
      background: #fff3d6;
      box-shadow: 0 3px 0 #5d3a1f;
      font-size: clamp(20px, 6.4cqmin, 36px);
    }
    .piece {
      display: flex;
      gap: 0.25em;
      padding: 0.2em 0.45em 0.24em;
      border-radius: 0.5em;
      background: #ffe39af5;
      box-shadow: 0 0 0 2px #c98a16;
    }
    .piece.second {
      background: #cfe6fff5;
      box-shadow: 0 0 0 2px #3f7fc4;
    }
    .piece.down {
      flex-direction: column;
      align-items: center;
      gap: 0;
      padding: 0.24em 0.3em;
      line-height: 0.95;
    }
    .piece.known {
      background: var(--paper);
    }
    .piece.spare {
      background: #ffe1e6f5;
      box-shadow: 0 0 0 2px #c2486a;
    }
    .piece.active {
      box-shadow:
        0 0 0 3px var(--paper),
        0 0 0 6px var(--pink);
    }
    .roll {
      padding: 0.2em 0.4em;
      border-radius: 0.5em;
      background: var(--paper);
      box-shadow: 0 0 0 2px #8a5a34;
      font-size: clamp(18px, 5cqmin, 28px);
    }
    @media (prefers-reduced-motion: no-preference) {
      .piece.active {
        animation: asked 1.1s ease-in-out infinite alternate;
      }
      .piece.known {
        animation: known 0.45s cubic-bezier(0.3, 1.6, 0.5, 1);
      }
    }
    @keyframes asked {
      to {
        scale: 1.09;
      }
    }
    @keyframes known {
      from {
        scale: 1.6;
      }
    }
    :host-context(.calm-motion) .piece {
      animation: none;
    }
  `,
})
export class CarpetLabels {
  readonly frame = input.required<CarpetFrame>();
  readonly sign = input.required<string>();
  /** The time track lies across the top. */
  readonly timed = input(false);
  readonly width = input(0);
  readonly height = input(0);

  protected readonly at = computed(() =>
    layoutFor(this.width(), this.height(), this.frame().loom, this.timed()),
  );

  protected readonly pieces = computed(() => {
    const frame = this.frame();
    const at = this.at();
    const single = frame.pieces.length < 2;
    return frame.pieces.flatMap((piece, n) => {
      // One carpet in one piece: the sign says it all.
      if (!piece.text || (single && frame.loom.kind !== 'share')) return [];
      const box = pieceBox(at, piece, frame);
      const down = !piece.known && box.width < NARROW && piece.text.includes(' ');
      const words = piece.text.split(' ');
      const size = down
        ? Math.min(19, box.height / 4)
        : Math.min(
            30,
            Math.max(14, Math.min(box.width / (piece.text.length * 0.62), box.height / 2.4)),
          );
      return [
        {
          key: `${n}${piece.known}`,
          words: down ? words : [piece.text],
          down,
          known: piece.known,
          active: piece.active,
          spare: piece.spare,
          second: (piece.column + piece.row) % 2 === 1,
          size: Math.max(12, size),
          x: box.x + box.width / 2,
          y: box.y + box.height / 2,
        },
      ];
    });
  });

  protected readonly roll = computed(() => {
    const frame = this.frame();
    if (!frame.roll) return null;
    const { x, y, width, height } = rollBox(this.at(), frame);
    return { x: x + width / 2, y: y + height / 2, text: frame.roll.text };
  });
}
