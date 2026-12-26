import { Component, computed, input } from '@angular/core';
import { PARK_ART } from './fair-art';
import { FairPieces } from './fair-art-view';
import type { FairPart } from './fair-things';

/** Where the parts stand in the picture, 600 wide and 270 high, back to front, and their size. */
const SPOTS: Readonly<Record<FairPart, readonly [number, number, number]>> = {
  fireworks: [214, 58, 1],
  ferris: [470, 104, 1.75],
  slide: [66, 116, 1.45],
  tent: [152, 146, 1.25],
  theatre: [356, 160, 0.9],
  lanterns: [560, 152, 1.15],
  carousel: [270, 172, 1.25],
  candy: [100, 212, 0.75],
  balloons: [404, 206, 0.8],
  icecream: [482, 214, 0.78],
  train: [560, 226, 0.78],
  gate: [184, 220, 0.85],
  pirate: [312, 128, 0.9],
  swings: [22, 176, 0.95],
  crystal: [214, 176, 0.68],
  teacups: [330, 214, 0.72],
  popcorn: [254, 224, 0.6],
  cans: [36, 230, 0.66],
  pretzels: [448, 196, 0.62],
  swans: [430, 240, 0.62],
};
const ORDER = Object.keys(SPOTS) as FairPart[];

/** The whole fair by night in one flat picture: what is lit shines, the rest waits in the dark. */
@Component({
  selector: 'app-fair-panorama',
  imports: [FairPieces],
  template: `<svg viewBox="0 0 600 270" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <defs>
      <linearGradient id="fair-park-night" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#1c1746" />
        <stop offset="0.7" stop-color="#4f3a8c" />
        <stop offset="1" stop-color="#a65f9a" />
      </linearGradient>
    </defs>
    <rect y="-400" width="600" height="670" fill="url(#fair-park-night)" />
    @for (star of stars; track $index) {
      <circle [attr.cx]="star.x" [attr.cy]="star.y" [attr.r]="star.r" fill="#fff6cf" />
    }
    <path d="M0 196Q150 168 300 190T600 186V270H0Z" fill="#33485a" />
    <path d="M0 238Q200 220 380 238T600 232V270H0Z" fill="#40596a" />
    @for (part of parts(); track part.id) {
      <g [attr.transform]="'translate(' + part.x + ' ' + part.y + ') scale(' + part.scale + ')'">
        <g [class]="part.look" [appFairPieces]="part.art" />
      </g>
    }
  </svg>`,
  styles: `
    :host {
      display: block;
      overflow: hidden;
    }
    svg {
      display: block;
      width: 100%;
      height: 100%;
    }
    .dark {
      filter: brightness(0.4) saturate(0.4);
      opacity: 0.85;
    }
    .lit,
    .new {
      filter: drop-shadow(0 0 5px #ffd76aa0);
    }
    @media (prefers-reduced-motion: no-preference) {
      .new {
        animation: switch-on 1.4s 0.5s ease-out both;
      }
    }
    @keyframes switch-on {
      0% {
        filter: brightness(0.4) saturate(0.4);
      }
      30% {
        filter: brightness(1.5) drop-shadow(0 0 14px #ffe9a0);
      }
      40% {
        filter: brightness(0.5) saturate(0.6);
      }
      55% {
        filter: brightness(1.6) drop-shadow(0 0 18px #ffe9a0);
      }
      100% {
        filter: brightness(1) drop-shadow(0 0 5px #ffd76aa0);
      }
    }
    :host-context(.calm-motion) .new {
      animation: none;
    }
  `,
})
export class FairPanorama {
  readonly lit = input.required<readonly FairPart[]>();
  /** The part this round has just switched on. */
  readonly fresh = input<FairPart | null>(null);
  protected readonly parts = computed(() =>
    ORDER.map((id) => {
      const [x, y, scale] = SPOTS[id];
      const look = !this.lit().includes(id) ? 'dark' : id === this.fresh() ? 'new' : 'lit';
      return { id, x, y, scale, look, art: PARK_ART[id] };
    }),
  );
  protected readonly stars = Array.from({ length: 34 }, (_, n) => ({
    x: (n * 173) % 600,
    y: ((n * 67) % 130) + 4,
    r: 0.7 + (n % 3) * 0.4,
  }));
}
