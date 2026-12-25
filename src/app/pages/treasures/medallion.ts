import { Component, computed, input } from '@angular/core';
import { Emblem } from '@feenland/ui';

const RADIUS = 46;
/** The way once round the ring. */
export const RING = 2 * Math.PI * RADIUS;

/** A game's picture in a round frame whose golden ring fills up with its collection. */
@Component({
  selector: 'app-medallion',
  imports: [Emblem],
  template: `
    @if (full()) {
      <svg class="rays" viewBox="0 0 120 120">
        @for (turn of turns; track turn) {
          <path d="M60 2l4 14h-8z" [attr.transform]="'rotate(' + turn + ' 60 60)'" />
        }
      </svg>
    }
    <svg class="ring" viewBox="0 0 100 100">
      <circle class="plate" cx="50" cy="50" r="46" />
      <circle class="track" cx="50" cy="50" [attr.r]="radius" />
      @if (share() > 0) {
        <circle
          class="fill"
          cx="50"
          cy="50"
          [attr.r]="radius"
          [style.stroke-dasharray]="ring"
          [style.--rest]="rest()"
        />
      }
    </svg>
    <ui-emblem [id]="game()" [fallback]="fallback()" />
  `,
  styles: `
    :host {
      position: relative;
      display: grid;
      place-items: center;
      width: var(--size, 96px);
      aspect-ratio: 1;
    }
    svg,
    ui-emblem {
      grid-area: 1 / 1;
    }
    .ring {
      width: 100%;
      height: 100%;
      overflow: visible;
      filter: drop-shadow(0 4px 5px #2c140766);
    }
    .plate {
      fill: #fff8e6;
    }
    .track,
    .fill {
      fill: none;
      stroke: #d9c3a0;
      stroke-width: 7;
    }
    .fill {
      stroke: #f5a800;
      stroke-linecap: round;
      stroke-dashoffset: var(--rest);
      transform: rotate(-90deg);
      transform-origin: center;
    }
    :host(.is-full) .plate {
      fill: #fff0b8;
    }
    .rays {
      position: absolute;
      inset: -13%;
      fill: #ffd34d;
    }
    ui-emblem {
      position: relative;
      width: 58%;
      font-size: calc(var(--size, 96px) * 0.58);
    }
    @media (prefers-reduced-motion: no-preference) {
      .fill {
        animation: treasure-ring 0.9s cubic-bezier(0.3, 0.8, 0.4, 1) backwards;
      }
      .rays {
        animation: treasure-rays 24s linear infinite;
      }
    }
    @keyframes treasure-ring {
      from {
        stroke-dashoffset: 289px;
      }
    }
    @keyframes treasure-rays {
      to {
        rotate: 360deg;
      }
    }
  `,
  host: { 'aria-hidden': 'true', '[class.is-full]': 'full()' },
})
export class Medallion {
  readonly game = input.required<string>();
  readonly fallback = input('');
  /** How full the collection is, 0 to 1. */
  readonly share = input(0);
  protected readonly radius = RADIUS;
  protected readonly ring = `${RING}px`;
  protected readonly turns = Array.from({ length: 12 }, (_, n) => n * 30);
  protected readonly full = computed(() => this.share() >= 1);
  protected readonly rest = computed(() => `${RING * (1 - Math.min(1, this.share()))}px`);
}
