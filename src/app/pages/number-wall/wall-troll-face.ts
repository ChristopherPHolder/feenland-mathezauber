import { Component, input } from '@angular/core';

/**
 * The troll's head on its own, drawn from the marching troll's look (green, pointy ears, a tuft
 * of hair, a big nose and one tooth), for the small places a whole troll does not fit: the troll
 * track over the castle, the pace cards, the troll rule and the status line. It is one em wide,
 * so its size follows the font size, and stays hidden from screen readers like the emoji it
 * replaces. Asleep, it shuts its eyes.
 */
@Component({
  selector: 'app-wall-troll-face',
  host: { 'aria-hidden': 'true', '[class.is-asleep]': 'asleep()' },
  template: `
    <svg viewBox="10 4 98 70" focusable="false">
      <path d="M33 38 13 25l13 24z" fill="#5c9d46" />
      <path d="M83 38l21-13-12 24z" fill="#5c9d46" />
      <ellipse cx="58" cy="44" rx="28" ry="27" fill="#74b85b" />
      <path
        d="M48 20q4-14 10-2 3-12 10 1 6-9 7 4"
        stroke="#6b3f1d"
        stroke-width="5"
        fill="none"
        stroke-linecap="round"
      />
      @if (asleep()) {
        <g stroke="#1f2a44" stroke-width="3.5" fill="none" stroke-linecap="round">
          <path d="M44 42q6 5 12 0" />
          <path d="M64 42q6 5 12 0" />
        </g>
      } @else {
        <circle cx="50" cy="40" r="8" fill="#fff" />
        <circle cx="70" cy="40" r="8" fill="#fff" />
        <circle cx="53" cy="41" r="4.2" fill="#1f2a44" />
        <circle cx="73" cy="41" r="4.2" fill="#1f2a44" />
        <g stroke="#3b5f2b" stroke-width="4" stroke-linecap="round">
          <path d="M43 29l13 4" />
          <path d="M77 29l-13 4" />
        </g>
      }
      <ellipse cx="70" cy="54" rx="12" ry="9" fill="#5f9c48" />
      <path
        d="M44 63q14 9 28 0"
        stroke="#2f4f24"
        stroke-width="3.5"
        fill="none"
        stroke-linecap="round"
      />
      <path d="M50 66v-6l6 1.5z" fill="#fffbea" />
    </svg>
  `,
  styles: `
    :host {
      display: inline-block;
      width: 1.4em;
      height: 1em;
      vertical-align: -0.15em;
      flex: none;
    }
    svg {
      display: block;
      width: 100%;
      height: 100%;
    }
  `,
})
export class WallTrollFace {
  readonly asleep = input(false);
}
