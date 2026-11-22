import { Component, computed, input } from '@angular/core';
import type { SpriteId } from './duel';
import { SPRITE_LOOKS } from './duel-looks';

/** A sprite's flat face in its colours, for the flat arena and the sprite book. Decorative. */
@Component({
  selector: 'app-duel-sprite-face',
  host: { 'aria-hidden': 'true' },
  template: `
    <svg viewBox="0 0 100 110">
      <g [attr.fill]="look().trim">
        <circle cx="30" cy="22" r="12" />
        <circle cx="50" cy="14" r="14" />
        <circle cx="70" cy="22" r="12" />
      </g>
      <ellipse cx="50" cy="62" rx="40" ry="38" [attr.fill]="look().body" />
      <ellipse cx="50" cy="74" rx="24" ry="18" [attr.fill]="look().belly" />
      <circle cx="37" cy="54" r="9" fill="#fffefc" />
      <circle cx="63" cy="54" r="9" fill="#fffefc" />
      <circle cx="38" cy="56" r="5" fill="#2a2148" />
      <circle cx="62" cy="56" r="5" fill="#2a2148" />
      <path d="M28 40l16 5M72 40l-16 5" stroke="#2a2148" stroke-width="4" />
      <path d="M40 72q10 8 20 0" stroke="#2a2148" stroke-width="4" fill="none" />
    </svg>
  `,
  styles: `
    :host {
      display: block;
    }
    svg {
      display: block;
      width: 100%;
      height: 100%;
      overflow: visible;
    }
  `,
})
export class DuelSpriteFace {
  readonly sprite = input.required<SpriteId>();
  protected readonly look = computed(() => SPRITE_LOOKS[this.sprite()]);
}
