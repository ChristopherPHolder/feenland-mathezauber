import { Component, computed, input } from '@angular/core';
import { hullOf } from './ferry-frame';

/** A ferry from the side, in the paint of its size, with the number of its seats on the hull. */
@Component({
  selector: 'app-ferry-icon',
  template: `<svg viewBox="0 0 64 44" aria-hidden="true">
    <rect
      x="12"
      y="6"
      width="8"
      height="16"
      rx="2"
      fill="#ffffff"
      stroke="#54657f"
      stroke-width="1.5"
    />
    <rect x="12" y="9" width="8" height="5" [attr.fill]="paint().hull" />
    <path d="M7 20H49V24H7Z" fill="#f3d7a8" />
    <path
      [attr.fill]="paint().hull"
      stroke="#26304d"
      stroke-opacity="0.35"
      stroke-width="1.5"
      stroke-linejoin="round"
      d="M4 23H61C59 34 54 40 46 40H14C8 40 5 34 4 23Z"
    />
    @if (seats()) {
      <text x="31" y="37" text-anchor="middle">{{ seats() }}</text>
    }
  </svg>`,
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
    text {
      fill: var(--ink);
      stroke: #ffffff;
      stroke-width: 5;
      paint-order: stroke;
      stroke-linejoin: round;
      font: 800 17px var(--font-sans);
    }
  `,
})
export class FerryIcon {
  readonly seats = input(0);
  protected readonly paint = computed(() => hullOf(this.seats()));
}
