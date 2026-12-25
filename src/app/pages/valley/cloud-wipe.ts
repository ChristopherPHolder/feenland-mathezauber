import { Component, input } from '@angular/core';

/** How long the clouds take to close, in milliseconds. */
export const CLOUDS_CLOSE = 650;

/** Clouds that draw together over the whole page while the land behind them changes. Decorative. */
@Component({
  selector: 'app-cloud-wipe',
  template: '',
  host: { 'aria-hidden': 'true', '[class.is-closed]': 'closed()' },
  styles: `
    :host {
      --puff: 26vmax;
      position: fixed;
      inset: 0;
      z-index: 5;
      overflow: hidden;
      pointer-events: none;
      visibility: hidden;
      transition: visibility 0s 0.65s;
    }
    :host(.is-closed) {
      pointer-events: auto;
      visibility: visible;
      transition: none;
    }
    :host::before,
    :host::after {
      content: '';
      position: absolute;
      inset-block: -8%;
      inline-size: calc(50% + var(--puff));
      background:
        radial-gradient(circle closest-side, #fff 97%, #fff0) right 0 top 0 / var(--puff)
          var(--puff) repeat-y,
        radial-gradient(circle closest-side, #f3f1ff 97%, #fff0) right calc(var(--puff) * 0.28) top
          calc(var(--puff) * 0.5) / calc(var(--puff) * 1.1) var(--puff) repeat-y,
        linear-gradient(#fff, #fff) left / calc(100% - var(--puff) / 2) 100% no-repeat;
      transition: translate 0.62s ease-in-out;
    }
    :host::before {
      left: 0;
      translate: -102%;
    }
    :host::after {
      right: 0;
      rotate: 180deg;
      translate: 102%;
    }
    :host(.is-closed)::before,
    :host(.is-closed)::after {
      translate: 0;
    }
    @media (prefers-reduced-motion: reduce) {
      :host::before,
      :host::after {
        translate: 0;
        opacity: 0;
        transition: opacity 0.4s;
      }
      :host(.is-closed)::before,
      :host(.is-closed)::after {
        opacity: 1;
      }
    }
  `,
})
export class CloudWipe {
  readonly closed = input(false);
}
