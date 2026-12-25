import { Component, computed, input } from '@angular/core';
import { DragonFace } from '@feenland/ui';
import { SpriteFace } from '../../shared/sprite-face';
import { DuelBackdrop } from './duel-backdrop';
import type { ArenaFrame } from './duel-frame';
import { ATTACK_COLORS } from './duel-looks';
import { DUEL_PLACES } from './duel-places';

/**
 * The flat duel arena, for devices without WebGL and for the tests: the dragon's portrait on
 * the left, the sprite drawn in its colours on the right. Each hit sends a ball of the dragon's
 * element across, each zap flashes a bolt back, a beaten sprite pops away and a lost duel
 * shows the dragon asleep. Decorative only: the game's text says the same.
 */
@Component({
  selector: 'app-duel-arena',
  imports: [DragonFace, DuelBackdrop, SpriteFace],
  host: {
    'aria-hidden': 'true',
    '[class.is-storm]': 'frame().storm',
    '[style.background]': 'place().ground',
  },
  template: `
    <app-duel-backdrop [sprite]="frame().sprite" />
    @for (hit of [frame().hits]; track hit) {
      <svg
        class="crowd"
        viewBox="0 0 120 40"
        [class.is-cheering]="hit > 0"
        [class.is-ducking]="frame().phase === 'fighting' && frame().charge > 0.76"
      >
        @for (coat of place().crowd; track $index) {
          <g [attr.transform]="'translate(' + (24 + $index * 36) + ' 36)'">
            <g class="watcher">
              <ellipse cy="-11" rx="11" ry="12" [attr.fill]="coat" />
              <ellipse cy="-8" rx="6" ry="7" fill="#fff6e6" />
              <g fill="#fff">
                <circle cx="-4" cy="-17" r="3.4" />
                <circle cx="4" cy="-17" r="3.4" />
              </g>
              <g fill="#2a2148">
                <circle cx="-3.6" cy="-16.6" r="1.7" />
                <circle cx="3.6" cy="-16.6" r="1.7" />
              </g>
            </g>
          </g>
        }
      </svg>
    }
    <div class="fighters">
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
          <app-sprite-face [sprite]="frame().sprite" [class.is-hit]="hit > 0" />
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
    </div>
  `,
  styles: `
    :host {
      position: relative;
      display: block;
      height: 100%;
      min-height: 160px;
      overflow: hidden;
      border-radius: inherit;
    }
    /* The place and the two in it stand in what the hearts and the deck leave free. */
    app-duel-backdrop,
    .fighters {
      position: absolute;
      inset: 0 0 var(--deck, 0px);
    }
    .fighters {
      inset: var(--top, 0px) var(--deck-side, 0px) var(--deck, 0px) 0;
      max-width: 760px;
      max-height: 460px;
      margin: auto auto 0;
    }
    :host(.is-storm) app-duel-backdrop {
      filter: brightness(0.66) saturate(0.8);
    }
    .crowd {
      position: absolute;
      right: var(--deck-side, 0px);
      bottom: calc(var(--deck, 0px) + 90px);
      left: 0;
      width: clamp(84px, 22%, 190px);
      margin: auto;
      overflow: visible;
    }
    .watcher {
      transition: transform 0.2s;
    }
    .is-ducking .watcher {
      transform: scale(1.15, 0.55);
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
    .sprite app-sprite-face {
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
      .sprite app-sprite-face.is-hit {
        animation: reel 0.5s 0.5s ease-out;
      }
      .bolt {
        animation: flash 0.5s ease-out both;
      }
      .is-cheering .watcher {
        animation: cheer 0.35s 0.5s ease-out 2;
      }
      .is-cheering g:nth-child(2) .watcher {
        animation-delay: 0.6s;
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
    @keyframes cheer {
      50% {
        transform: translateY(-9px);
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
    :host-context(.calm-motion) .sprite app-sprite-face,
    :host-context(.calm-motion) .watcher,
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
  protected readonly place = computed(() => DUEL_PLACES[this.frame().sprite]);
  protected readonly shotColor = computed(() => ATTACK_COLORS[this.frame().dragon.element][0]);
}
