import { Component, input } from '@angular/core';

/**
 * The one loading picture of the app: a twinkling star with an orbiting dot, three hopping dots
 * and a pill with the word for it. Plain CSS, so it paints on the first frame with nothing to
 * fetch, and it moves with transforms only, so it keeps moving while a 3D scene is being built.
 *
 * Its colours are `--loader-orb`, `--loader-star`, `--loader-dot`, `--loader-ink` and
 * `--loader-pill`; its size is `--loader-size` (the orb, 120px). In a small size container it
 * shows only the star.
 *
 * It is a picture: the caller says "loading" to screen readers in the way that fits the place.
 */
@Component({
  selector: 'ui-loader',
  template: `<span class="art" [class.is-gone]="bare()">
      <span class="orb"
        ><span class="star"></span><span class="orbit"><span></span></span
      ></span>
      <span class="dots"><span></span><span></span><span></span></span>
    </span>
    @if (label(); as label) {
      <span class="label">{{ label }}</span>
    }`,
  styles: `
    :host {
      display: grid;
      place-content: center;
      justify-items: center;
      gap: 18px;
      color: var(--loader-ink, var(--ink));
    }
    .art {
      display: grid;
      justify-items: center;
      gap: calc(var(--loader-size, 120px) * 0.18);
      transition: opacity 400ms ease;
    }
    .art.is-gone {
      opacity: 0;
    }
    .orb {
      position: relative;
      display: grid;
      place-items: center;
      width: var(--loader-size, 120px);
      height: var(--loader-size, 120px);
      border-radius: 50%;
      background: var(--loader-orb, var(--paper));
      box-shadow: 0 12px 30px #17255522;
      animation: loader-float 2.4s ease-in-out infinite;
    }
    .star {
      width: 53%;
      height: 53%;
      background: var(--loader-star, var(--sun));
      clip-path: polygon(
        50% 0%,
        61% 35%,
        98% 35%,
        68% 57%,
        79% 91%,
        50% 70%,
        21% 91%,
        32% 57%,
        2% 35%,
        39% 35%
      );
      animation: loader-twinkle 1.6s ease-in-out infinite;
    }
    .orbit {
      position: absolute;
      inset: -8%;
      animation: loader-spin 2.4s linear infinite;
    }
    .orbit span {
      position: absolute;
      top: 0;
      left: 44%;
      width: 12%;
      height: 12%;
      border-radius: 50%;
      background: var(--loader-dot, var(--pink));
    }
    .dots {
      display: flex;
      gap: calc(var(--loader-size, 120px) * 0.085);
    }
    .dots span {
      width: calc(var(--loader-size, 120px) * 0.1);
      height: calc(var(--loader-size, 120px) * 0.1);
      border-radius: 50%;
      background: var(--loader-dot, var(--pink));
      animation: loader-hop 1.2s ease-in-out infinite;
    }
    .dots span:nth-child(2) {
      animation-delay: 150ms;
    }
    .dots span:nth-child(3) {
      animation-delay: 300ms;
    }
    .label {
      min-height: 1.4em;
      padding: 8px 20px;
      border-radius: 999px;
      background: var(--loader-pill, var(--paper-veil));
      font-size: 20px;
      font-weight: 600;
      line-height: 1.4;
      text-align: center;
    }
    @container (max-height: 239px) {
      .label,
      .dots {
        display: none;
      }
    }
    @keyframes loader-float {
      50% {
        translate: 0 -8px;
      }
    }
    @keyframes loader-twinkle {
      50% {
        scale: 0.86;
        rotate: 18deg;
      }
    }
    @keyframes loader-spin {
      to {
        rotate: 1turn;
      }
    }
    @keyframes loader-hop {
      30% {
        translate: 0 -80%;
      }
      60% {
        translate: 0;
      }
    }
    @media (forced-colors: active) {
      .star,
      .orbit span,
      .dots span {
        forced-color-adjust: none;
        background: CanvasText;
      }
    }
  `,
  host: { 'aria-hidden': 'true' },
})
export class Loader {
  /** The word on the pill, already translated; empty shows the star alone. */
  readonly label = input('');
  /** Fades the star out and keeps the pill, for a loader with a picture of its own behind it. */
  readonly bare = input(false);
}
