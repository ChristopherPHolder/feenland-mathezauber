import { Component } from '@angular/core';

/** A small drawing of a treasure chest, for the meter, the shelf and a nest without WebGL. */
@Component({
  selector: 'app-chest-icon',
  template: `<svg viewBox="0 0 48 40" aria-hidden="true">
    <path d="M4 18C4 8 10 3 18 3h12c8 0 14 5 14 15z" fill="#b06a3f" />
    <path d="M4 18h40v16a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z" fill="#985634" />
    <path d="M10 5h6v32h-6zM32 5h6v32h-6z" fill="#ffcf57" />
    <path d="M4 16h40v5H4z" fill="#ffcf57" />
    <rect x="19" y="14" width="10" height="12" rx="2.5" fill="#ffe08a" />
    <path d="M24 17a2 2 0 0 1 1 3.700l.6 2.800h-3.200l.6-2.800a2 2 0 0 1 1-3.700z" fill="#5f3421" />
  </svg>`,
  styles: `
    :host {
      display: inline-block;
      width: 1.2em;
      height: 1em;
    }
    svg {
      display: block;
      width: 100%;
      height: 100%;
    }
  `,
})
export class ChestIcon {}
