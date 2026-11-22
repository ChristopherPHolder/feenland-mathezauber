import { Component, computed, input } from '@angular/core';
import { DragonFace } from '@feenland/ui';
import { DuelSpriteFace } from './duel-sprite-face';
import type { ArenaFrame } from './duel-frame';
import { ATTACK_COLORS } from './duel-looks';

/**
 * The flat duel arena, for devices without WebGL and for the tests: the dragon's portrait on
 * the left, the sprite drawn in its colours on the right. Each hit sends a ball of the dragon's
 * element across, each zap flashes a bolt back, a beaten sprite pops away and a lost duel
 * shows the dragon asleep. Decorative only: the game's text says the same.
 */
@Component({
  selector: 'app-duel-arena',
  imports: [DragonFace, DuelSpriteFace],
  host: { 'aria-hidden': 'true', '[attr.data-sky]': 'frame().sky' },
  template: `
    <svg class="ground" viewBox="0 0 400 240" preserveAspectRatio="xMidYMax slice">
      <ellipse cx="200" cy="232" rx="260" ry="70" class="grass" />
      <ellipse cx="200" cy="214" rx="150" ry="22" class="path" />
      <circle cx="40" cy="150" r="38" class="tree" />
      <circle cx="360" cy="146" r="42" class="tree" />
      <circle cx="94" cy="140" r="30" class="tree far" />
      <circle cx="304" cy="138" r="30" class="tree far" />
    </svg>
    <div class="dragon" [class.is-napping]="frame().phase === 'napping'">
      @if (picture(); as src) {
        <img [src]="src" width="256" height="256" alt="" />
      } @else {
        <ui-dragon-face [colors]="frame().dragon" [form]="frame().form" />
      }
      @if (frame().phase === 'napping') {
        <span class="zees"><span>Z</span><span>Z</span><span>Z</span></span>
      }
    </div>
    <div
      class="sprite"
      [class.is-gone]="frame().phase === 'won'"
      [class.is-boss]="frame().sprite === 'grumble'"
      [style.--glow]="frame().phase === 'fighting' ? frame().charge : 0"
    >
      @if (frame().phase === 'fighting' && frame().charge > 0) {
        <span class="ring" [class.is-high]="frame().charge > 0.72"></span>
      }
      @for (hit of [frame().hits]; track hit) {
        <app-duel-sprite-face [sprite]="frame().sprite" [class.is-hit]="hit > 0" />
      }
    </div>
    @for (hit of [frame().hits]; track hit) {
      @if (hit > 0) {
        <span class="shot" [class.is-big]="frame().big" [style.--shot]="shotColor()"></span>
        @if (frame().hit; as hit) {
          <span class="damage" [class.is-big]="frame().big">−{{ hit.damage }}</span>
        }
      }
    }
    @for (zap of [frame().zaps]; track zap) {
      @if (zap > 0) {
        <svg class="bolt" viewBox="0 0 200 40" preserveAspectRatio="none">
          <path d="M196 12 150 26 110 8 70 30 30 10 4 24" />
        </svg>
      }
    }
  `,
  styles: `
    :host {
      position: relative;
      display: block;
      height: 100%;
      min-height: 160px;
      overflow: hidden;
      border-radius: inherit;
      --sky-top: #cfeaff;
      --sky-low: #fdf6ff;
      background: linear-gradient(var(--sky-top), var(--sky-low));
    }
    :host([data-sky='dusk']) {
      --sky-top: #ffb9a3;
      --sky-low: #ffe6c9;
    }
    :host([data-sky='night']) {
      --sky-top: #1d2557;
      --sky-low: #5b4f9a;
    }
    .ground {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
    }
    .grass {
      fill: #8fd28a;
    }
    .path {
      fill: #e9dcb8;
    }
    .tree {
      fill: #5bb860;
    }
    .tree.far {
      fill: #79c46f;
    }
    .dragon,
    .sprite {
      position: absolute;
      bottom: 8%;
      width: 34%;
      aspect-ratio: 1;
      display: grid;
      place-items: end center;
    }
    .dragon {
      left: 8%;
    }
    .dragon img {
      width: 100%;
      height: auto;
      transform: scaleX(-1);
    }
    .dragon ui-dragon-face {
      width: 78%;
      height: 78%;
    }
    /* Asleep: it sinks down low and leans over, as curled up as a picture can be. */
    .dragon.is-napping {
      transform: translateY(8%) rotate(-10deg) scale(1.04, 0.84);
      transform-origin: 50% 100%;
      filter: saturate(0.7) brightness(0.92);
    }
    .zees {
      position: absolute;
      top: -18%;
      right: -6%;
      display: flex;
      align-items: flex-end;
      gap: 2px;
      color: #4a3a8a;
      font-weight: 600;
      line-height: 1;
    }
    .zees span {
      display: grid;
      place-items: center;
      width: 1.6em;
      height: 1.6em;
      border: 2px solid #b79bff;
      border-radius: 50%;
      background: #fffefc;
      font-size: 18px;
    }
    .zees span:nth-child(2) {
      font-size: 22px;
      transform: translateY(-40%);
    }
    .zees span:nth-child(3) {
      font-size: 27px;
      transform: translateY(-80%);
    }
    .sprite {
      right: 8%;
      width: 28%;
    }
    .sprite.is-boss {
      width: 34%;
    }
    .sprite app-duel-sprite-face {
      width: 100%;
      height: 100%;
      filter: drop-shadow(0 0 calc(var(--glow) * 18px) #ffd43f);
    }
    .sprite.is-gone {
      opacity: 0;
      transform: scale(0.2) rotate(90deg);
      transition:
        opacity 0.6s 0.4s,
        transform 0.6s 0.4s;
    }
    /* The charge as a ring round the sprite that fills like a clock. */
    .ring {
      position: absolute;
      inset: -14%;
      border-radius: 50%;
      background: conic-gradient(#ffb347 calc(var(--glow) * 1turn), #2a214833 0);
      mask: radial-gradient(circle, transparent 58%, #000 59% 70%, transparent 71%);
    }
    .ring.is-high {
      background: conic-gradient(#ff3b6b calc(var(--glow) * 1turn), #2a214833 0);
    }
    .damage {
      position: absolute;
      right: 14%;
      bottom: 52%;
      color: var(--paper, #fffefc);
      font-size: 34px;
      font-weight: 600;
      -webkit-text-stroke: 2px #2a2148;
      paint-order: stroke;
      opacity: 0;
    }
    .damage.is-big {
      color: #ffd43f;
      font-size: 46px;
    }
    .shot {
      position: absolute;
      left: 34%;
      bottom: 34%;
      width: 26px;
      height: 26px;
      border-radius: 50%;
      background: radial-gradient(circle, #fffefc, var(--shot) 55%);
      box-shadow: 0 0 14px var(--shot);
      opacity: 0;
    }
    .shot.is-big {
      width: 38px;
      height: 38px;
    }
    .bolt {
      position: absolute;
      left: 32%;
      bottom: 34%;
      width: 40%;
      height: 16%;
      opacity: 0;
    }
    .bolt path {
      fill: none;
      stroke: #ffd43f;
      stroke-width: 5;
      stroke-linejoin: round;
    }
    @media (prefers-reduced-motion: no-preference) {
      .shot {
        animation: fly 0.55s ease-in both;
      }
      .sprite app-duel-sprite-face.is-hit {
        animation: reel 0.5s 0.5s ease-out;
      }
      .bolt {
        animation: flash 0.5s ease-out both;
      }
      .damage {
        animation: rise 1.1s 0.5s ease-out both;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .damage {
        opacity: 1;
      }
    }
    @keyframes rise {
      0% {
        opacity: 1;
        transform: translateY(10px) scale(0.5);
      }
      20% {
        transform: translateY(0) scale(1.15);
      }
      75% {
        opacity: 1;
      }
      100% {
        opacity: 0;
        transform: translateY(-36px) scale(1);
      }
    }
    @keyframes fly {
      0% {
        opacity: 1;
        transform: translate(0, 0);
      }
      50% {
        transform: translate(70%, -60%);
      }
      95% {
        opacity: 1;
      }
      100% {
        opacity: 0;
        transform: translate(min(36vw, 420px), 0);
      }
    }
    @keyframes reel {
      30% {
        transform: translateX(10%) rotate(10deg);
      }
      60% {
        transform: translateX(-4%) rotate(-6deg);
      }
    }
    @keyframes flash {
      0%,
      60% {
        opacity: 1;
      }
      100% {
        opacity: 0;
      }
    }
    :host-context(.calm-motion) .shot,
    :host-context(.calm-motion) .sprite app-duel-sprite-face,
    :host-context(.calm-motion) .bolt {
      animation: none;
    }
    :host-context(.calm-motion) .damage {
      animation: none;
      opacity: 1;
    }
  `,
})
export class DuelArena {
  readonly frame = input.required<ArenaFrame>();
  /** The dragon's portrait, when the hatchery has drawn one. */
  readonly picture = input<string | undefined>(undefined);
  protected readonly shotColor = computed(() => ATTACK_COLORS[this.frame().dragon.element][0]);
}
