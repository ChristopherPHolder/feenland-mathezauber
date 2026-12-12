import { Component, computed, input } from '@angular/core';
import { portrait } from './avatar/portrait';
import type { AvatarSpec } from './avatar/spec';

/** Mixes two hex colours, so a 3D hero is shaded like its portrait. */
export { mix as mixColour } from './avatar/paint';

/** A happy bounce, or standing still. */
export type AvatarMood = 'idle' | 'cheer';

/**
 * A player's avatar: a flat storybook portrait of the child they made, from the shoulders up,
 * with a fairy's wings behind them or a rider's baby dragon beside them. With a `picture` (a
 * rendered image of the 3D avatar, say) it shows that instead, in the same square.
 *
 * It is as wide as the host's CSS width and square. With a `label` it is an image with that
 * name; without one it is decoration, hidden from screen readers. `cheer` gives a short happy
 * bounce with an open smile (stilled by reduced or calm motion).
 */
@Component({
  selector: 'ui-avatar',
  template: `@if (picture(); as src) {
      <img [src]="src" alt="" />
    } @else {
      <svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">
        <g [attr.transform]="frame()">
          @for (shape of drawn().figure; track $index) {
            <path
              [attr.d]="shape.d"
              [attr.fill]="shape.fill"
              [attr.stroke]="shape.stroke"
              [attr.stroke-width]="shape.width"
              [attr.opacity]="shape.opacity"
              [attr.transform]="shape.transform"
            />
          }
          @if (drawn().hat.length) {
            <g class="hat" [attr.transform]="seat()">
              @for (shape of drawn().hat; track $index) {
                <path
                  [attr.d]="shape.d"
                  [attr.fill]="shape.fill"
                  [attr.stroke]="shape.stroke"
                  [attr.stroke-width]="shape.width"
                  [attr.opacity]="shape.opacity"
                  [attr.transform]="shape.transform"
                />
              }
            </g>
          }
        </g>
      </svg>
    }`,
  styles: `
    :host {
      display: inline-block;
      width: 4em;
      aspect-ratio: 1;
      vertical-align: middle;
    }
    /* Sized by its viewBox, not by height: 100%: WebKit left the page around a percentage-high
       SVG in an aspect-ratio box with a stale height, so the footer drew over Home on iPhones. */
    svg {
      display: block;
      width: 100%;
      height: auto;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    img {
      display: block;
      width: 100%;
      height: auto;
      aspect-ratio: 1;
      object-fit: contain;
    }
    :host(.is-cheer) svg,
    :host(.is-cheer) img {
      transform-origin: 50% 100%;
      animation: ui-avatar-cheer 0.7s ease-out;
    }
    @keyframes ui-avatar-cheer {
      0%,
      100% {
        transform: none;
      }
      22% {
        transform: translateY(-9%) scale(0.96, 1.04);
      }
      48% {
        transform: translateY(0) scale(1.05, 0.95);
      }
      70% {
        transform: translateY(-3%);
      }
    }
  `,
  host: {
    '[class.is-cheer]': 'mood() === "cheer"',
    '[attr.role]': 'label() ? "img" : null',
    '[attr.aria-label]': 'label() || null',
    '[attr.aria-hidden]': 'label() ? null : "true"',
  },
})
export class Avatar {
  readonly spec = input.required<AvatarSpec>();
  /** What a screen reader hears; leave empty when the avatar only decorates a named control. */
  readonly label = input('');
  readonly mood = input<AvatarMood>('idle');
  /** An image to show instead of the drawing, such as a render of the 3D avatar. */
  readonly picture = input<string | null>(null);

  protected readonly drawn = computed(() => portrait(this.spec(), this.mood()));
  protected readonly seat = computed(() => {
    const lift = this.drawn().hatLift;
    return lift ? `translate(0 ${lift})` : null;
  });
  /** Zooms out around the bottom middle when the hair or hat would reach past the top edge. */
  protected readonly frame = computed(() => {
    const fit = Math.min(1, 98 / (100 - this.drawn().top));
    return fit < 1 ? `translate(50 100) scale(${fit.toFixed(3)}) translate(-50 -100)` : null;
  });
}
