import { Component } from '@angular/core';

/** The Dragon Valley as a small drawing for a card: hills, an apple tree and a bunny. Decorative. */
@Component({
  selector: 'app-valley-emblem',
  template: `<svg viewBox="0 0 84 72" aria-hidden="true">
    <circle cx="62" cy="15" r="8" fill="#ffc83d" />
    <path d="M0 47q22-17 44-6t40-5v28q0 8-8 8H8q-8 0-8-8z" fill="#a9d98f" />
    <path d="M0 57q28-12 52-4t32-2v13q0 8-8 8H8q-8 0-8-8z" fill="#79bf6c" />
    <path d="M23 34h6l2 24H21z" fill="#8a5a3a" />
    <circle cx="26" cy="23" r="17" fill="#4d9b52" />
    <g fill="#e8455a">
      <circle cx="19" cy="19" r="3" />
      <circle cx="31" cy="15" r="3" />
      <circle cx="33" cy="28" r="3" />
    </g>
    <g fill="#f6efe4">
      <ellipse cx="54" cy="35" rx="2.8" ry="8" transform="rotate(-8 54 35)" />
      <ellipse cx="62" cy="35" rx="2.8" ry="8" transform="rotate(8 62 35)" />
      <circle cx="58" cy="46" r="8" />
      <ellipse cx="58" cy="59" rx="7.5" ry="8" />
    </g>
    <g fill="#13204b">
      <circle cx="55" cy="45" r="1.3" />
      <circle cx="61" cy="45" r="1.3" />
    </g>
    <circle cx="58" cy="48.500" r="1.100" fill="#e58aa8" />
  </svg>`,
  styles: `
    :host,
    svg {
      display: block;
    }
  `,
})
export class ValleyEmblem {}
