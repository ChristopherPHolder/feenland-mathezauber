import { Component, computed, input } from '@angular/core';
import type { Bit } from '../../shared/bits/bits';
import { Bits } from '../../shared/bits/bits-art';
import { cloudFront, lightLeft, lightSpots } from './ball-cloud-way';
import type { BallFrame } from './ball-frame';
import { ballLayout, DANCING, MOON, SITTING, type Spot } from './ball-layout';
import { GLOW_WORM, HEDGE, LAMP, LIGHT, MOONLIGHT, SKY } from './ball-looks';
import {
  bodyBits,
  cloudBits,
  flowerBits,
  hatBits,
  hedgeBits,
  lampBits,
  leavesBits,
  moonBits,
  noxBody,
  noxWing,
  spotBits,
  wingBits,
} from './ball-things';
import { keyOf, type Wing } from './ball-wings';

/** The night of the ball without WebGL: the same garden at the same places, drawn flat. */
@Component({
  selector: 'app-ball-scene',
  imports: [Bits],
  template: `
    @let f = frame();
    @let at = layout();
    <svg [attr.viewBox]="'0 0 ' + at.width + ' ' + at.height" aria-hidden="true">
      <defs>
        <linearGradient id="ball-sky" x2="0" y2="1">
          <stop offset="0" [attr.stop-color]="sky.high" />
          <stop offset="1" [attr.stop-color]="sky.low" />
        </linearGradient>
      </defs>
      <rect [attr.width]="at.width" [attr.height]="at.height" fill="url(#ball-sky)" />
      <g [attr.transform]="world()">
        <g [attr.opacity]="1 - (f.near ?? 0) * 0.8">
          @for (star of stars(); track $index) {
            <circle [attr.cx]="star.x" [attr.cy]="star.y" [attr.r]="star.r" fill="#dfe0ff" />
          }
        </g>
        <circle
          [attr.r]="moonSize * 1.14"
          [attr.fill]="moonGlow"
          [attr.opacity]="0.35 * (1 - (f.near ?? 0))"
        />
        <g [attr.transform]="'scale(' + moonSize + ')'"><g [appBits]="moon" /></g>
        <g class="cloud" [class.away]="f.near === null" [style.transform]="cloud()">
          <g [appBits]="clouds" />
        </g>
        @for (x of hedges(); track x) {
          <g [attr.transform]="'translate(' + x + ' ' + at.hedge + ')'"><g [appBits]="hedge" /></g>
        }
        <rect x="-30" [attr.y]="at.hedge + 0.1" width="60" height="30" [attr.fill]="hedgeColor" />
        @for (x of hedges(); track x) {
          <g [attr.transform]="'translate(' + x + ' ' + at.hedge + ')'"><g [appBits]="leaves" /></g>
        }
        @for (light of lights(); track $index) {
          <g [attr.opacity]="light.left" [attr.fill]="worm">
            <circle [attr.cx]="light.x" [attr.cy]="light.y" r=".1" opacity=".3" />
            <circle [attr.cx]="light.x" [attr.cy]="light.y" r=".04" />
          </g>
        }
        @for (one of at.floor; track $index) {
          @if ($index >= taken()) {
            <g [attr.transform]="'translate(' + one.x + ' ' + one.y + ')'">
              <g [appBits]="spot" />
            </g>
          }
        }
        @if (at.lamps.length) {
          <polyline [attr.points]="string()" class="string" />
        }
        @for (one of lamps(); track $index) {
          <g [attr.transform]="'translate(' + one.x + ' ' + one.y + ')'">
            <g [appBits]="one.bits" />
          </g>
        }
        @for (one of flowers(); track one.n) {
          <g [attr.transform]="'translate(' + one.x + ' ' + one.y + ')'">
            @if (one.glow; as glow) {
              <circle r=".5" class="glows" [attr.fill]="glow" />
            }
            <g [appBits]="flower" />
          </g>
        }
        @if (f.nox; as mood) {
          <g [attr.transform]="'translate(' + at.nox.x + ' ' + at.nox.y + ') scale(.82)'">
            <g [class.hops]="mood === 'calls' || mood === 'looks'">
              <g [appBits]="nox[0]" />
              <g [appBits]="nox[1]" />
              <g [appBits]="noxFace()" />
            </g>
          </g>
        }
        @for (one of butterflies(); track one.key) {
          <g class="flies" [style.transform]="one.at">
            <g
              [class.dances]="one.dances && f.mood !== 'party'"
              [class.sways]="f.mood === 'party'"
              [style.--n]="one.k"
            >
              @for (bits of one.bits; track $index) {
                <g [appBits]="bits" />
              }
            </g>
          </g>
        }
      </g>
    </svg>
  `,
  styles: `
    :host,
    svg {
      display: block;
      width: 100%;
      height: 100%;
    }
    .string {
      fill: none;
      stroke: ${LAMP.string};
      stroke-width: 0.02;
    }
    .flies {
      transition: transform 0.5s ease-in-out;
    }
    .cloud {
      transition: transform 0.26s linear;
    }
    .cloud.away {
      transition: transform 0.8s ease-in;
    }
    .glows {
      opacity: 0.85;
    }
    @media (prefers-reduced-motion: no-preference) {
      .dances {
        animation: dances 1.6s ease-in both;
        animation-delay: calc(var(--n) * 0.08s);
      }
      .sways {
        animation: sways 0.7s ease-in-out infinite alternate;
        animation-delay: calc(var(--n) * 0.17s);
      }
      .glows {
        animation: glows 0.7s ease-in-out infinite alternate;
      }
      .hops {
        animation: hops 0.35s ease-out infinite alternate;
      }
    }
    @keyframes dances {
      20% {
        transform: rotate(-22deg);
      }
      45% {
        transform: rotate(22deg) scale(1.1);
      }
      70% {
        transform: rotate(-14deg);
      }
      100% {
        transform: translateY(-4px) scale(0.8);
      }
    }
    @keyframes sways {
      from {
        transform: rotate(-9deg);
      }
      to {
        transform: rotate(9deg) translateY(-0.08px);
      }
    }
    @keyframes glows {
      to {
        opacity: 0.45;
      }
    }
    @keyframes hops {
      to {
        transform: translateY(-0.12px);
      }
    }
    :host-context(.calm-motion) .dances,
    :host-context(.calm-motion) .sways,
    :host-context(.calm-motion) .glows,
    :host-context(.calm-motion) .hops {
      animation: none;
    }
    :host-context(.calm-motion) .flies,
    :host-context(.calm-motion) .cloud,
    :host-context(.calm-motion) .cloud.away {
      transition: none;
    }
  `,
})
export class BallScene {
  readonly frame = input.required<BallFrame>();
  readonly timed = input(false);
  readonly width = input(0);
  readonly height = input(0);
  protected readonly sky = SKY;
  protected readonly hedgeColor = HEDGE.back;
  protected readonly moonGlow = MOONLIGHT.glow;
  protected readonly moonSize = MOON;
  protected readonly moon = moonBits;
  protected readonly clouds = cloudBits;
  protected readonly worm = GLOW_WORM;
  protected readonly hedge = hedgeBits;
  protected readonly leaves = leavesBits;
  protected readonly flower = flowerBits;
  protected readonly spot = spotBits;
  protected readonly nox = [noxWing(-1), noxWing(1)] as const;
  protected readonly noxFace = computed(() => noxBody(this.frame().nox === 'dozes'));

  protected readonly layout = computed(() => {
    const { field, want, nox } = this.frame();
    return ballLayout(this.width(), this.height(), {
      places: field.length,
      want,
      rival: nox !== null,
      timed: this.timed(),
    });
  });
  protected readonly world = computed(() => {
    const { cx, cy, cell } = this.layout();
    return `translate(${cx} ${cy}) scale(${cell})`;
  });
  protected readonly taken = computed(() => this.frame().there.length + this.frame().picked.length);
  /** The same sky every time. */
  protected readonly stars = computed(() => {
    const { cx, cy, cell, width } = this.layout();
    return Array.from({ length: 26 }, (_, n) => ({
      x: (((n * 0.381) % 1) * width - cx) / cell,
      y: -cy / cell + ((n * 0.618) % 1) * (cy / cell + 0.7),
      r: 0.012 + (n % 3) * 0.008,
    }));
  });
  /** So many pieces of hedge that they reach from one side to the other. */
  protected readonly hedges = computed(() => {
    const { cx, cell, width } = this.layout();
    const from = Math.floor(-cx / cell / 4);
    return Array.from({ length: Math.ceil(width / cell / 4) + 2 }, (_, n) => (from + n) * 4);
  });
  protected readonly string = computed(() => {
    const { lamps } = this.layout();
    const [first, last] = [lamps[0]!, lamps.at(-1)!];
    return [{ x: first.x - 0.5, y: first.y - 0.1 }, ...lamps, { x: last.x + 0.5, y: last.y - 0.1 }]
      .map(({ x, y }) => `${x},${y - 0.2}`)
      .join(' ');
  });
  protected readonly lamps = computed(() => {
    const { found } = this.frame();
    return this.layout().lamps.map((spot, n) => ({
      ...spot,
      bits: lampBits(LAMP[found[n] ?? 'off']),
    }));
  });
  protected readonly flowers = computed(() => {
    const { help, cursor, mood, dance } = this.frame();
    const lit = new Set(mood === 'play' && dance === null ? help?.places : []);
    return this.layout().places.map((spot, n) => ({
      ...spot,
      n,
      glow: lit.has(n) ? LIGHT.help : cursor === n ? LIGHT.cursor : null,
    }));
  });
  protected readonly cloud = computed(
    () => `translateX(${cloudFront(this.frame().near, this.layout()).toFixed(3)}px)`,
  );
  protected readonly lights = computed(() =>
    lightSpots(this.layout()).map((spot, n) => ({
      ...spot,
      left: lightLeft(n, this.frame().near),
    })),
  );

  protected readonly butterflies = computed(() => {
    const { there, field, picked, dance, game } = this.frame();
    const { floor, places } = this.layout();
    const one = (key: string, wing: Wing, { x, y }: Spot, size: number, k: number) => ({
      key,
      k,
      bits: [
        wingBits(wing, -1),
        wingBits(wing, 1),
        bodyBits,
        hatBits(wing),
      ] as readonly (readonly Bit[])[],
      at: `translate(${x}px, ${y}px) scale(${size})`,
      dances: dance !== null && k >= 0,
    });
    const first = there.length;
    return [
      ...there.map((wing, n) => one(`${game} there ${n}`, wing, floor[n]!, DANCING, n)),
      ...field.flatMap((wing, n) => {
        if (!wing) return [];
        const k = picked.indexOf(n);
        const spot = k < 0 ? places[n]! : floor[first + k]!;
        return [
          one(
            `${game} ${keyOf(wing)}`,
            wing,
            spot,
            k < 0 ? SITTING : DANCING,
            k < 0 ? -1 : first + k,
          ),
        ];
      }),
    ];
  });
}
