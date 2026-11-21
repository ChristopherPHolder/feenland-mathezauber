import { Component, input } from '@angular/core';
import type { Visitor } from './meadow-levels';

/**
 * A meadow creature as a small flat picture: on the tally buttons, the picture chart, the field
 * guide stickers and the flat meadow. Decorative: the name is always written next to it.
 * `half` draws the left half only, for a picture that stands for half its number.
 */
@Component({
  selector: 'app-meadow-critter',
  host: { '[class.is-half]': 'half()', '[attr.data-kind]': 'kind()' },
  template: `<svg viewBox="0 0 48 48" aria-hidden="true">
    @switch (kind()) {
      @case ('frog') {
        <ellipse cx="24" cy="31" rx="17" ry="12" fill="#5fb34a" />
        <ellipse cx="24" cy="35" rx="10" ry="6" fill="#b9e08a" />
        <circle cx="15" cy="18" r="7" fill="#5fb34a" />
        <circle cx="33" cy="18" r="7" fill="#5fb34a" />
        <circle cx="15" cy="17" r="4.2" fill="#fff" />
        <circle cx="33" cy="17" r="4.2" fill="#fff" />
        <circle cx="15.8" cy="17.5" r="2.2" fill="#1d2a1a" />
        <circle cx="32.2" cy="17.5" r="2.2" fill="#1d2a1a" />
        <path
          d="M16 28q8 5 16 0"
          fill="none"
          stroke="#2e6b26"
          stroke-width="2"
          stroke-linecap="round"
        />
        <path d="M8 42q-4 1-5 4h9zM40 42q4 1 5 4h-9z" fill="#3f8f34" />
      }
      @case ('snail') {
        <path d="M4 40q0-5 6-5h28q6 0 7-9 3 0 3 4-1 10-10 10z" fill="#e8c9a0" />
        <path d="M42 26l-2-9M45 27l2-9" stroke="#8a6a4a" stroke-width="2" stroke-linecap="round" />
        <circle cx="40" cy="17" r="2" fill="#5a3e28" />
        <circle cx="47" cy="18" r="2" fill="#5a3e28" />
        <circle cx="21" cy="24" r="13" fill="#d9824a" />
        <path
          d="M21 24m-9 0a9 9 0 1 1 9 9 6 6 0 1 1 6-6 3 3 0 1 1-3-3"
          fill="none"
          stroke="#8a4a22"
          stroke-width="2.4"
          stroke-linecap="round"
        />
      }
      @case ('butterfly') {
        <ellipse cx="14" cy="17" rx="11" ry="10" fill="#f0884a" transform="rotate(-20 14 17)" />
        <ellipse cx="34" cy="17" rx="11" ry="10" fill="#f0884a" transform="rotate(20 34 17)" />
        <ellipse cx="15" cy="33" rx="8" ry="7" fill="#e8669a" />
        <ellipse cx="33" cy="33" rx="8" ry="7" fill="#e8669a" />
        <circle cx="12" cy="16" r="3" fill="#fff4c2" />
        <circle cx="36" cy="16" r="3" fill="#fff4c2" />
        <rect x="22" y="12" width="4" height="26" rx="2" fill="#3a2a3e" />
        <path
          d="M23 12l-4-7M25 12l4-7"
          stroke="#3a2a3e"
          stroke-width="1.8"
          stroke-linecap="round"
        />
      }
      @case ('hedgehog') {
        <path d="M6 38 4 30l5 1-1-8 6 3 1-8 5 5 3-8 4 7 5-6 2 8 6-3-1 8 6 1-3 8z" fill="#7a5233" />
        <ellipse cx="22" cy="36" rx="17" ry="8" fill="#8f6440" />
        <path d="M34 28q8 2 11 9-4 3-11 2z" fill="#e3c39a" />
        <circle cx="45" cy="36" r="2.2" fill="#2a1d14" />
        <circle cx="38" cy="32" r="1.8" fill="#2a1d14" />
        <path d="M14 43v3M28 43v3" stroke="#5a3e28" stroke-width="3" stroke-linecap="round" />
      }
      @case ('ladybird') {
        <circle cx="24" cy="12" r="7" fill="#2a2430" />
        <circle cx="21" cy="10" r="1.6" fill="#fff" />
        <circle cx="27" cy="10" r="1.6" fill="#fff" />
        <circle cx="24" cy="28" r="16" fill="#e0402f" />
        <path d="M24 12v32" stroke="#2a2430" stroke-width="2.4" />
        <circle cx="16" cy="22" r="3.4" fill="#2a2430" />
        <circle cx="32" cy="22" r="3.4" fill="#2a2430" />
        <circle cx="15" cy="33" r="3" fill="#2a2430" />
        <circle cx="33" cy="33" r="3" fill="#2a2430" />
        <circle cx="21" cy="25" r="1.4" fill="#ff9a8a" />
      }
      @case ('rabbit') {
        <ellipse cx="20" cy="9" rx="3.6" ry="9" fill="#c9c2bd" transform="rotate(-12 20 9)" />
        <ellipse cx="29" cy="9" rx="3.6" ry="9" fill="#c9c2bd" transform="rotate(12 29 9)" />
        <ellipse cx="20" cy="10" rx="1.6" ry="6" fill="#f4b6c6" transform="rotate(-12 20 10)" />
        <ellipse cx="29" cy="10" rx="1.6" ry="6" fill="#f4b6c6" transform="rotate(12 29 10)" />
        <ellipse cx="22" cy="35" rx="15" ry="10" fill="#c9c2bd" />
        <circle cx="25" cy="22" r="8" fill="#d6d0cb" />
        <circle cx="8" cy="33" r="4" fill="#fffaf3" />
        <circle cx="28" cy="21" r="1.6" fill="#2a1d14" />
        <circle cx="32" cy="24" r="1.4" fill="#e8669a" />
        <path d="M30 44h6M14 44h6" stroke="#a69c95" stroke-width="3" stroke-linecap="round" />
      }
      @default {
        <circle cx="24" cy="24" r="22" fill="#fff8c6" opacity=".55" />
        <path d="M24 22 6 8q-4 10 2 18l16 2z" fill="#cdeec4" />
        <path d="M24 22 42 8q4 10-2 18l-16 2z" fill="#cdeec4" />
        <path d="M24 26 10 40q8 4 14-6zM24 26l14 14q-8 4-14-6z" fill="#b6e0b0" />
        <circle cx="13" cy="16" r="3" fill="#a77fd6" />
        <circle cx="35" cy="16" r="3" fill="#a77fd6" />
        <rect x="22.4" y="14" width="3.2" height="20" rx="1.6" fill="#7a6a5a" />
        <path
          d="M23 14l-4-6M25 14l4-6"
          stroke="#7a6a5a"
          stroke-width="1.6"
          stroke-linecap="round"
        />
      }
    }
  </svg>`,
  styles: `
    :host {
      display: inline-block;
      width: 1.6em;
      height: 1.6em;
      flex: none;
    }
    svg {
      display: block;
      width: 100%;
      height: 100%;
      overflow: visible;
    }
    :host(.is-half) svg {
      clip-path: inset(0 50% 0 0);
    }
  `,
})
export class MeadowCritter {
  readonly kind = input.required<Visitor>();
  readonly half = input(false);
}
