import { Component, input } from '@angular/core';

export type SlipKind =
  | 'wrong'
  | 'time'
  | 'heart'
  | 'cheer'
  | 'lightning'
  | 'shield'
  | 'wave'
  | 'practice'
  | 'encore'
  | 'boss';

/**
 * A big speech bubble over the battlefield: who is coming at the start of a wave, a cheer for a
 * right spell, or what went wrong after a slip (a wrong spell, the ring running out, a lost heart), never the answer. Screen readers already hear the full
 * message from the live region, so the bubble itself is hidden from them.
 */
@Component({
  selector: 'app-slip-callout',
  template: `<span class="bubble">
    @if (kind() === 'lightning') {
      <svg class="bolt" viewBox="0 0 24 24"><path d="M13.5 2 4 13.5h6.5L9 22l11-12.5h-6.8Z" /></svg>
    }
    {{ text() }}</span
  >`,
  host: {
    'aria-hidden': 'true',
    '[class.is-heart]': "kind() === 'heart'",
    '[class.is-time]': "kind() === 'time'",
    '[class.is-cheer]': "kind() === 'cheer' || kind() === 'shield'",
    '[class.is-lightning]': "kind() === 'lightning'",
    '[class.is-go]': "kind() === 'wave' || kind() === 'practice' || kind() === 'encore'",
    '[class.is-boss]': "kind() === 'boss'",
  },
  styles: `
    :host {
      position: absolute;
      z-index: 6;
      inset-inline: 12px calc(12px + var(--deck-side, 0px));
      bottom: calc(var(--deck, 0px) + clamp(8px, 2vmin, 20px));
      display: flex;
      justify-content: center;
      pointer-events: none;
    }
    .bubble {
      max-width: 100%;
      padding: 0.45em 1.1em;
      border: 3px solid #fffaf0;
      border-radius: 999px;
      background: #7a2350;
      color: #fff;
      font-size: clamp(1.15rem, 0.8rem + 2.2vmin, 1.9rem);
      font-weight: 700;
      line-height: 1.2;
      text-align: center;
      box-shadow: 0 6px 18px #2a0d1f66;
      animation: slip-pop 380ms cubic-bezier(0.3, 1.6, 0.5, 1) both;
    }
    :host(.is-time) .bubble {
      background: #8a4300;
    }
    :host(.is-cheer) .bubble {
      background: #146b4a;
      animation-name: slip-pop, cheer-bounce;
      animation-duration: 380ms, 600ms;
      animation-delay: 0s, 380ms;
    }
    /* A lightning spell: a night-blue bubble with a crackling gold bolt. */
    :host(.is-lightning) .bubble {
      display: inline-flex;
      align-items: center;
      gap: 0.3em;
      border-color: #ffe27a;
      background: #1f2f7a;
      box-shadow:
        0 6px 18px #0d143866,
        0 0 22px 4px #ffd34d88;
      animation-name: slip-pop, zap-flicker;
      animation-duration: 380ms, 520ms;
      animation-delay: 0s, 380ms;
    }
    .bolt {
      width: 1.2em;
      height: 1.2em;
      flex: none;
      fill: #ffd34d;
      stroke: #fff6c8;
      stroke-width: 1.2;
      stroke-linejoin: round;
    }
    @keyframes zap-flicker {
      20%,
      60% {
        filter: brightness(1.35);
      }
      40% {
        filter: brightness(0.95);
      }
    }
    :host(.is-go) .bubble {
      background: #ffd95e;
      color: #152f4a;
    }
    :host(.is-boss) .bubble {
      background: #4b2a8a;
      animation-name: slip-pop, slip-shake;
      animation-duration: 380ms, 420ms;
      animation-delay: 0s, 380ms;
    }
    :host(.is-heart) .bubble {
      background: #a3122f;
      animation-name: slip-pop, slip-shake;
      animation-duration: 380ms, 420ms;
      animation-delay: 0s, 380ms;
    }
    @keyframes slip-pop {
      from {
        transform: scale(0.4) translateY(30%);
        opacity: 0;
      }
    }
    @keyframes cheer-bounce {
      40% {
        transform: translateY(-10px) scale(1.06);
      }
    }
    @keyframes slip-shake {
      25% {
        transform: translateX(-6px) rotate(-2deg);
      }
      75% {
        transform: translateX(6px) rotate(2deg);
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .bubble {
        animation: none;
      }
    }
  `,
})
export class SlipCallout {
  readonly kind = input.required<SlipKind>();
  readonly text = input.required<string>();
}
