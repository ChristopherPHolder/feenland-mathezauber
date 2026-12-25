import { Component, computed, input } from '@angular/core';

/** One frost flower: stems from the corner of its box, each with side twigs, as one path. */
function frostFern(size: number, seed: number): string {
  let path = '';
  for (let stem = 0; stem < 6; stem++) {
    const angle = ((4 + stem * 16.5 + ((seed * (stem + 3) * 7) % 9)) * Math.PI) / 180;
    const long = size * (0.98 - Math.abs(stem - 2.5) * 0.02 - ((stem * seed) % 3) * 0.16);
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    path += `M0 0L${(cos * long).toFixed(1)} ${(sin * long).toFixed(1)}`;
    for (let at = 0.3; at < 0.95; at += 0.13)
      for (const side of [-1, 1]) {
        const twig = long * 0.24 * (1.15 - at);
        const [x, y] = [cos * long * at, sin * long * at];
        const turn = angle + side * 0.95;
        path += `M${x.toFixed(1)} ${y.toFixed(1)}l${(Math.cos(turn) * twig).toFixed(1)} ${(Math.sin(turn) * twig).toFixed(1)}`;
      }
  }
  return path;
}

const FERNS = [frostFern(100, 1), frostFern(100, 2), frostFern(100, 4), frostFern(100, 5)] as const;

/**
 * The cold that comes in as the kiln burns down, over the edges of any picture of the workshop,
 * flat or in 3D: the fire's warm light sinks, frost flowers grow out of the corners, and when the
 * fire is out smoke rolls through and snow falls. It lies under the glass the child works on.
 */
@Component({
  selector: 'app-glass-chill',
  host: {
    'aria-hidden': 'true',
    '[class.is-out]': 'out()',
    '[class.is-solid]': 'solid()',
    '[style.--cold]': 'cold()',
  },
  template: `<div class="warm"></div>
    <div class="blue"></div>
    @for (fern of ferns; track $index) {
      <svg class="frost" [class]="'corner-' + $index" viewBox="0 0 100 100">
        <path class="under" [attr.d]="fern" />
        <path [attr.d]="fern" />
      </svg>
    }
    @if (out()) {
      <div class="event">
        @for (puff of puffs(); track $index) {
          <i class="puff" [style.left.%]="puff.x" [style.animation-delay.ms]="puff.wait"></i>
        }
        @for (flake of flakes(); track $index) {
          <i class="flake" [style.left.%]="flake.x" [style.animation-delay.ms]="flake.wait"></i>
        }
      </div>
    }`,
  styles: `
    :host {
      position: absolute;
      inset: 0;
      overflow: hidden;
      border-radius: inherit;
      pointer-events: none;
      container-type: size;
    }
    /* The workshop fills the page: so does the cold. */
    :host-context(.on-stage) {
      inset: calc(-1 * var(--spread-top, 0px)) calc(-1 * var(--spread-right, 0px))
        calc(-1 * var(--spread-bottom, 0px)) calc(-1 * var(--spread-left, 0px));
      border-radius: 0;
    }
    .warm,
    .blue,
    .event {
      position: absolute;
      inset: 0;
    }
    .warm {
      background: radial-gradient(120% 60% at 50% 108%, #ff9a3c, #ff9a3c55 45%, transparent 70%);
      opacity: calc((1 - var(--cold)) * 0.55);
    }
    .blue {
      background: radial-gradient(75% 75% at 50% 50%, transparent 55%, #7fb4ea 118%);
      opacity: calc(var(--cold) * 0.95);
    }
    .frost {
      position: absolute;
      width: 44cqmin;
      height: 44cqmin;
      overflow: visible;
      fill: none;
      stroke: #fff;
      stroke-width: 1.7;
      stroke-linecap: round;
      transform-origin: 0 0;
      scale: calc(0.1 + var(--cold) * 0.9);
      opacity: calc(min(1, var(--cold) * 2.4) * 0.95);
    }
    .is-out .frost {
      scale: 1.1;
    }
    .under {
      stroke: #6fa3da;
      stroke-width: 3.4;
      opacity: 0.6;
    }
    .corner-0 {
      top: 0;
      left: 0;
    }
    .corner-1 {
      top: 0;
      left: 100%;
      transform: scaleX(-1);
    }
    .corner-2 {
      top: 100%;
      left: 0;
      transform: scaleY(-1);
    }
    .corner-3 {
      top: 100%;
      left: 100%;
      transform: scale(-1);
    }
    /* The glass itself stands in the picture there: the frost stays off it. */
    :host(.is-solid) .frost {
      width: 32cqmin;
      height: 32cqmin;
    }
    /* Iris and her customer stand down there. */
    .corner-2,
    .corner-3 {
      width: 31cqmin;
      height: 31cqmin;
    }
    :host(.is-solid) .corner-2,
    :host(.is-solid) .corner-3 {
      width: 20cqmin;
      height: 20cqmin;
    }
    .puff,
    .flake {
      position: absolute;
      border-radius: 50%;
      opacity: 0;
    }
    .puff {
      bottom: -30cqmin;
      width: 36cqmin;
      height: 36cqmin;
      margin-left: -18cqmin;
      background: radial-gradient(circle, #6f6a80cc, #6f6a8066 45%, transparent 70%);
    }
    .flake {
      top: -10px;
      width: 9px;
      height: 9px;
      background: #fff;
      box-shadow: 0 0 5px #7fb4ea;
    }
    @media (prefers-reduced-motion: no-preference) {
      .frost,
      .blue,
      .warm {
        transition:
          scale 0.6s ease-out,
          opacity 0.6s ease-out;
      }
      .warm {
        animation: flicker 0.9s ease-in-out infinite alternate;
      }
      .puff {
        animation: roll 2.4s ease-out;
      }
      .flake {
        animation: snow 3.4s linear;
      }
    }
    :host-context(.calm-motion) .warm,
    :host-context(.calm-motion) .puff,
    :host-context(.calm-motion) .flake {
      animation: none;
    }
    @keyframes flicker {
      from {
        transform: scaleY(0.92);
        transform-origin: 50% 100%;
      }
      to {
        transform: scaleY(1.06);
        transform-origin: 50% 100%;
      }
    }
    @keyframes roll {
      0% {
        opacity: 0;
        transform: scale(0.4);
      }
      25% {
        opacity: 0.85;
      }
      100% {
        opacity: 0;
        transform: translateY(-70cqh) scale(1.5);
      }
    }
    @keyframes snow {
      0% {
        opacity: 0;
      }
      12%,
      75% {
        opacity: 1;
      }
      100% {
        opacity: 0;
        transform: translate(12px, 96cqh);
      }
    }
  `,
})
export class GlassChill {
  /** 0: the fire is fresh, or there is no timer. 1: it is out. */
  readonly cold = input(0);
  readonly out = input(false);
  /** Glass solids stand in the picture itself, not in a window in front of it. */
  readonly solid = input(false);
  protected readonly ferns = FERNS;
  /** Smoke comes from where the kiln stands, along the edges only: the glass stays in view. */
  protected readonly puffs = computed(() =>
    Array.from({ length: 6 }, (_, n) => ({
      x: this.solid() && n % 2 ? 2 + n * 3 : 98 - ((n * 7) % 17),
      wait: n * 130,
    })),
  );
  /** Beside a glass solid only: white dots on it would look like its corners. */
  protected readonly flakes = computed(() =>
    Array.from({ length: 16 }, (_, n) => {
      const x = (n * 37 + 5) % 100;
      return {
        x: this.solid() ? (n % 2 ? x * 0.1 : 97 - x * 0.12) : x,
        wait: 250 + ((n * 310) % 1500),
      };
    }),
  );
}
