import { Component, computed, input } from '@angular/core';
import { SPRITE_LOOKS, type SpriteId } from './three/sprites/sprite-looks';

/** What shows behind the head: wings, a shell, claws, a tail of light. */
const BEHIND: Readonly<Partial<Record<SpriteId, string>>> = {
  moth: 'M30 40Q-10 0-4 44Q0 70 22 66ZM70 40Q110 0 104 44Q100 70 78 66Z',
  buzzy:
    'M34 30 24 6l4-2 13 24ZM66 30 76 6l-4-2-13 24ZM19 4a6 6 0 1 0 12 0a6 6 0 1 0-12 0ZM69 4a6 6 0 1 0 12 0a6 6 0 1 0-12 0Z',
  shelly: 'M34 36a36 36 0 1 0 72 0a36 36 0 1 0-72 0Z',
  pinch:
    'M14 46A18 18 0 0 1 0 16L11 25 14 8A20 20 0 0 1 26 40ZM86 46A18 18 0 0 0 100 16L89 25 86 8A20 20 0 0 0 74 40Z',
  inky: 'M14 80Q-8 96 6 110 18 108 22 94ZM32 90Q22 110 36 114 46 108 44 96ZM86 80Q108 96 94 110 82 108 78 94ZM68 90Q78 110 64 114 54 108 56 96Z',
  dash: 'M56 26Q86 14 102-8 106 28 86 46Z',
  umbra:
    'M50 2L62 19L80 10L82 30L102 32L93 50L110 62L93 74L102 92L82 94L80 114L62 105L50 122L38 105L20 114L18 94L-2 92L7 74L-10 62L7 50L-2 32L18 30L20 10L38 19Z',
};

/** What each sprite wears on its head. */
const CROWNS: Readonly<Partial<Record<SpriteId, string>>> = {
  pebble: 'M13 46Q14 20 50 20 86 20 87 46 78 32 66 40 56 28 46 38 34 28 13 46Z',
  puddle: 'M36 32Q42 14 50-6 58 14 64 32Z',
  bramble:
    'M19 24a11 11 0 1 0 22 0a11 11 0 1 0-22 0ZM37 17a13 13 0 1 0 26 0a13 13 0 1 0-26 0ZM59 24a11 11 0 1 0 22 0a11 11 0 1 0-22 0Z',
  gusty: 'M22 34Q8 12 34 11 40-3 56 6 82 0 78 34 50 18 22 34Z',
  cinder: 'M26 34Q20 14 34 4 36 14 44 18 44 2 54-8 56 8 62 16 68 12 68 4 82 18 74 34 50 22 26 34Z',
  frost: 'M28 32 24 6 40 26 50-6 60 26 76 6 72 32Z',
  grumble: 'M22 36 24 8 38 22 50 2 62 22 76 8 78 36Q50 22 22 36Z',
  acorn: 'M7 50Q10 12 50 11 90 12 93 50 50 26 7 50ZM46 13 49-3h7l-2 16Z',
  buzzy: 'M27 32Q50 17 73 32L80 39Q50 24 20 39Z',
  prickle:
    'M26 22a10 10 0 1 0 20 0a10 10 0 1 0-20 0ZM39 14a11 11 0 1 0 22 0a11 11 0 1 0-22 0ZM54 22a10 10 0 1 0 20 0a10 10 0 1 0-20 0ZM41 26a9 9 0 1 0 18 0a9 9 0 1 0-18 0Z',
  clank: 'M46 26V10h8v16ZM41 5a9 9 0 1 0 18 0a9 9 0 1 0-18 0ZM22 34Q50 18 78 34L82 40Q50 24 18 40Z',
  flicker: 'M12 38 36 14H64L88 38Q50 26 12 38ZM40 14Q50-6 60 14L55 14Q50 4 45 14ZM12 98H88V108H12Z',
  gumdrop:
    'M26 32Q26 16 50 16 74 16 74 32 50 22 26 32ZM37 16Q37 5 50 5 63 5 63 16ZM43 0a7 7 0 1 0 14 0a7 7 0 1 0-14 0Z',
  dash: 'M50 7L54 18L66 19L57 26L60 38L50 32L40 38L43 26L34 19L46 18Z',
  jack: 'M20 38Q24 10 2 14 14-8 50 22 86-8 98 14 76 10 80 38 50 20 20 38Z',
};

/** A sprite's flat face in its colours, for flat scenes and the duels' sprite book. Decorative. */
@Component({
  selector: 'app-sprite-face',
  host: { 'aria-hidden': 'true' },
  template: `
    <svg viewBox="0 0 100 110">
      @if (behind(); as path) {
        <path [attr.d]="path" [attr.fill]="look().trim" />
      }
      <ellipse cx="50" cy="62" rx="40" ry="38" [attr.fill]="look().body" />
      <ellipse cx="50" cy="74" rx="24" ry="18" [attr.fill]="look().belly" />
      @if (crown(); as path) {
        <path [attr.d]="path" [attr.fill]="look().trim" />
      }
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
export class SpriteFace {
  readonly sprite = input.required<SpriteId>();
  protected readonly look = computed(() => SPRITE_LOOKS[this.sprite()]);
  protected readonly behind = computed(() => BEHIND[this.sprite()]);
  protected readonly crown = computed(() => CROWNS[this.sprite()]);
}
