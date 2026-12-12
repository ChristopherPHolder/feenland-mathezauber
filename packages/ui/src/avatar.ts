import { Component, computed, input } from '@angular/core';
import { DRAGON } from './avatar/dragon';
import { FAIRY } from './avatar/fairy';
import { HATS } from './avatar/hats';
import { OTTER } from './avatar/otter';
import { type Palette, palette, type Portrait, resolve, type Shape } from './avatar/paint';
import type { AvatarCreature, AvatarSpec } from './avatar/spec';
import { UNICORN } from './avatar/unicorn';

export { AVATAR_CREATURES, AVATAR_HATS } from './avatar/spec';
export type { AvatarCreature, AvatarHat, AvatarSpec } from './avatar/spec';
/** The shades an avatar's two colours give, so a 3D hero is painted like its portrait. */
export {
  mix as mixColour,
  palette as avatarPalette,
  type Palette as AvatarPalette,
} from './avatar/paint';

/** A happy bounce, or standing still. */
export type AvatarMood = 'idle' | 'cheer';

const PORTRAITS: Readonly<Record<AvatarCreature, Portrait>> = {
  fairy: FAIRY,
  unicorn: UNICORN,
  dragon: DRAGON,
  otter: OTTER,
};

/** How far above its seat each hat reaches, so a tall hat zooms the portrait out to fit. */
const HAT_HEIGHTS = { none: 0, flower: 9, crown: 21, wizard: 39, bow: 14, cap: 21, star: 32 };

interface Drawn {
  readonly d: string;
  readonly fill: string;
  readonly stroke: string | null;
  readonly width: number | null;
  readonly opacity: number | null;
  readonly transform: string | null;
}

/** Resolves shapes to colours for one mood; `axis` is the x that `both` shapes mirror across. */
function draw(shapes: readonly Shape[], colours: Palette, mood: AvatarMood, axis: number): Drawn[] {
  return shapes
    .filter((shape) => !shape.mood || shape.mood === mood)
    .flatMap((shape) => {
      const drawn: Drawn = {
        d: shape.d,
        fill: resolve(shape.fill, colours) ?? 'none',
        stroke: resolve(shape.stroke, colours),
        width: shape.stroke ? (shape.width ?? 1.6) : null,
        opacity: shape.opacity ?? null,
        transform: null,
      };
      return shape.both
        ? [drawn, { ...drawn, transform: `matrix(-1 0 0 1 ${axis * 2} 0)` }]
        : [drawn];
    });
}

/**
 * A player's avatar: a storybook head-and-shoulders portrait of their creature in their two
 * colours, wearing their hat. It is as wide as the host's CSS width and square. With a `label`
 * it is an image with that name; without one it is decoration, hidden from screen readers.
 * `cheer` gives a short happy bounce with an open smile (stilled by reduced or calm motion).
 */
@Component({
  selector: 'ui-avatar',
  template: `<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">
    <g [attr.transform]="frame()">
      <g [attr.transform]="portrait().transform ?? null">
        @for (shape of figure(); track $index) {
          <path
            [attr.d]="shape.d"
            [attr.fill]="shape.fill"
            [style.fill]="token(shape.fill)"
            [attr.stroke]="shape.stroke"
            [style.stroke]="token(shape.stroke)"
            [attr.stroke-width]="shape.width"
            [attr.opacity]="shape.opacity"
            [attr.transform]="shape.transform"
          />
        }
      </g>
      @if (hat().length) {
        <g class="hat" [attr.transform]="seat()">
          @for (shape of hat(); track $index) {
            <path
              [attr.d]="shape.d"
              [attr.fill]="shape.fill"
              [style.fill]="token(shape.fill)"
              [attr.stroke]="shape.stroke"
              [style.stroke]="token(shape.stroke)"
              [attr.stroke-width]="shape.width"
              [attr.opacity]="shape.opacity"
              [attr.transform]="shape.transform"
            />
          }
        </g>
      }
    </g>
  </svg>`,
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
    :host(.is-cheer) svg {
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

  /** A token colour has to be set as a style: an SVG attribute does not read var(). */
  protected token(paint: string | null): string | null {
    return paint?.startsWith('var(') ? paint : null;
  }

  protected readonly portrait = computed(() => PORTRAITS[this.spec().creature] ?? FAIRY);
  private readonly colours = computed(() => palette(this.spec().body, this.spec().accent));
  protected readonly figure = computed(() =>
    draw(this.portrait().shapes, this.colours(), this.mood(), 50),
  );
  protected readonly hat = computed(() =>
    draw(HATS[this.spec().hat] ?? [], this.colours(), this.mood(), 0),
  );
  protected readonly seat = computed(() => {
    const { x, y, scale, turn } = this.portrait().hat;
    return `translate(${x} ${y}) rotate(${turn}) scale(${scale})`;
  });
  /** Zooms out around the bottom middle when the hat would reach past the top edge. */
  protected readonly frame = computed(() => {
    const { y, scale } = this.portrait().hat;
    const top = y - (HAT_HEIGHTS[this.spec().hat] ?? 0) * scale;
    const fit = Math.min(1, 98 / (100 - top));
    return fit < 1 ? `translate(50 100) scale(${fit.toFixed(3)}) translate(-50 -100)` : null;
  });
}
