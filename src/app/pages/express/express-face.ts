import { Component, input } from '@angular/core';
import type { Thing } from './express-things';

/**
 * A passenger's face or a piece of luggage inside an SVG, 40 units wide with its middle at 0, 0:
 * the same on a clue card, in the flat scene and under the finger that drags it. Each one has an
 * outline and something it wears that no other has, so nobody has to go by the colour.
 */
@Component({
  selector: 'g[appExpressFace]',
  template: `@switch (who()) {
    @case ('fox') {
      <svg:path d="M-17 -14L-9 -6L-15 4z M17 -14L9 -6L15 4z" fill="#e8722a" />
      <svg:path d="M-15 -11L-11 -6L-14 -1z M15 -11L11 -6L14 -1z" fill="#4a2a1c" />
      <svg:path d="M0 17C-9 14-16 6-15-3C-12-10 12-10 15-3C16 6 9 14 0 17z" fill="#f08a3c" />
      <svg:path
        d="M0 17C-9 14-14 9-14 3C-8 2-4 6 0 6C4 6 8 2 14 3C14 9 9 14 0 17z"
        fill="#fff5e8"
      />
      <svg:path d="M-13-6C-12-15 12-15 13-6z" fill="#2f6fc4" />
      <svg:path d="M-14-6.5h28" stroke="#1d4a8c" stroke-width="3.4" stroke-linecap="round" />
      <svg:path d="M-3 11h6L0 14.4z" fill="#2a1b14" />
      <svg:circle class="eye" cx="-6.5" cy="2" r="2.1" />
      <svg:circle class="eye" cx="6.5" cy="2" r="2.1" />
    }
    @case ('bear') {
      <svg:circle cx="-11" cy="-11" r="5.6" fill="#8a5530" />
      <svg:circle cx="11" cy="-11" r="5.6" fill="#8a5530" />
      <svg:circle cx="-11" cy="-11" r="2.8" fill="#e8c39c" />
      <svg:circle cx="11" cy="-11" r="2.8" fill="#e8c39c" />
      <svg:ellipse cy="-1" rx="15.5" ry="14" fill="#9a6238" />
      <svg:ellipse cy="5" rx="8" ry="6" fill="#f0d2ae" />
      <svg:ellipse cy="2.4" rx="3" ry="2.2" fill="#2a1b14" />
      <svg:path class="line" d="M0 4.6v2.4M-3 8q3 2 6 0" />
      <svg:circle class="eye" cx="-6.5" cy="-4" r="2" />
      <svg:circle class="eye" cx="6.5" cy="-4" r="2" />
      <svg:path d="M-13.5 11Q0 18 13.5 11L13 16.5Q0 22 -13 16.5z" fill="#d3283a" />
      <svg:path d="M6 15l5 1l-1 5h-5z" fill="#a81a2a" />
    }
    @case ('owl') {
      <svg:path d="M-14-17L-5-12L-14-4z M14-17L5-12L14-4z" fill="#7c59ad" />
      <svg:path d="M0-13C12-13 16-6 16 2S9 18 0 18S-16 10-16 2S-12-13 0-13z" fill="#9a77c9" />
      <svg:path d="M0 8C7 8 9 12 8 16Q0 19-8 16C-9 12-7 8 0 8z" fill="#e7dbf7" />
      <svg:circle cx="-6.7" cy="-1" r="6.4" fill="#fffbea" stroke="#d99a00" stroke-width="2.6" />
      <svg:circle cx="6.7" cy="-1" r="6.4" fill="#fffbea" stroke="#d99a00" stroke-width="2.6" />
      <svg:circle class="eye" cx="-6" cy="-1" r="2.8" />
      <svg:circle class="eye" cx="6" cy="-1" r="2.8" />
      <svg:path d="M-2.6 4h5.2L0 9.4z" fill="#ff9d2e" />
    }
    @case ('mouse') {
      <svg:circle cx="-12" cy="-9" r="8" fill="#b9b1c2" />
      <svg:circle cx="12" cy="-9" r="8" fill="#b9b1c2" />
      <svg:circle cx="-12" cy="-9" r="4.8" fill="#ffc3d2" />
      <svg:circle cx="12" cy="-9" r="4.8" fill="#ffc3d2" />
      <svg:path d="M0 17C-8 14-13 7-12 0C-10-8 10-8 12 0C13 7 8 14 0 17z" fill="#cbc4d3" />
      <svg:path class="line" d="M-5 11L-16 9M-5 13L-15 15M5 11L16 9M5 13L15 15" />
      <svg:circle cy="13.6" r="3" fill="#ef6f93" />
      <svg:circle class="eye" cx="-5" cy="3" r="2.1" />
      <svg:circle class="eye" cx="5" cy="3" r="2.1" />
      <svg:path d="M0-10L-9-15V-5z M0-10L9-15V-5z" fill="#e0368a" />
      <svg:circle cy="-10" r="2.6" fill="#a81a60" />
    }
    @case ('frog') {
      <svg:circle cx="-8.5" cy="-11" r="6.6" fill="#5cae3c" />
      <svg:circle cx="8.5" cy="-11" r="6.6" fill="#5cae3c" />
      <svg:path d="M0-10C13-10 18-2 17 4S9 14 0 14S-16 10-17 4S-13-10 0-10z" fill="#6cc04a" />
      <svg:path d="M-13 5Q0 15 13 5Q9 14 0 14T-13 5z" fill="#dff2b4" />
      <svg:circle cx="-8.5" cy="-12" r="4.2" fill="#fff" />
      <svg:circle cx="8.5" cy="-12" r="4.2" fill="#fff" />
      <svg:circle class="eye" cx="-8.5" cy="-11.6" r="2.3" />
      <svg:circle class="eye" cx="8.5" cy="-11.6" r="2.3" />
      <svg:path class="line" d="M-11 3Q0 10 11 3" />
      <svg:path d="M0 15.5L-9 11.5V20z M0 15.5L9 11.5V20z" fill="#ff8a1f" />
      <svg:circle cy="15.6" r="2.4" fill="#b75500" />
    }
    @case ('rabbit') {
      <svg:ellipse cx="-6.5" cy="-12.5" rx="4" ry="9" fill="#f3ece2" stroke="#cbbfae" />
      <svg:ellipse cx="6.5" cy="-12.5" rx="4" ry="9" fill="#f3ece2" stroke="#cbbfae" />
      <svg:ellipse cx="-6.5" cy="-12.5" rx="1.8" ry="6.4" fill="#f5a9bd" />
      <svg:ellipse cx="6.5" cy="-12.5" rx="1.8" ry="6.4" fill="#f5a9bd" />
      <svg:ellipse cy="5" rx="13" ry="12" fill="#fbf6ee" stroke="#cbbfae" />
      <svg:path d="M-12-1Q0-9 12-1L11 2.4Q0-4.6-11 2.4z" fill="#12a08e" />
      <svg:circle cx="-6" cy="5" r="2.1" class="eye" />
      <svg:circle cx="6" cy="5" r="2.1" class="eye" />
      <svg:path d="M-2.4 8.6h4.8L0 11z" fill="#f0789a" />
      <svg:path class="line" d="M0 11v2.4M-3 14q3 1.6 6 0" />
    }
    @case ('penguin') {
      <svg:ellipse cy="3" rx="14.5" ry="15" fill="#2c3a5e" />
      <svg:path d="M0-3C5-9 11-4 10 4S5 17 0 17S-9 12-10 4S-5-9 0-3z" fill="#ffffff" />
      <svg:circle class="eye" cx="-5" cy="2" r="2.1" />
      <svg:circle class="eye" cx="5" cy="2" r="2.1" />
      <svg:path d="M-4 6h8L0 11z" fill="#ff9d2e" />
      <svg:path d="M-13-4C-12-16 12-16 13-4z" fill="#d3283a" />
      <svg:rect x="-14.5" y="-7" width="29" height="5" rx="2.5" fill="#fff0e0" stroke="#c9b299" />
      <svg:circle cy="-15.4" r="3.8" fill="#fff0e0" stroke="#c9b299" />
    }
    @case ('pig') {
      <svg:path d="M-15-9L-4-9L-12 1z M15-9L4-9L12 1z" fill="#e77d9b" />
      <svg:ellipse cy="4" rx="15.5" ry="13.5" fill="#f7a8bd" />
      <svg:ellipse cy="7.6" rx="6.6" ry="5" fill="#e77d9b" />
      <svg:ellipse cx="-2.4" cy="7.6" rx="1.2" ry="2" fill="#7a2f45" />
      <svg:ellipse cx="2.4" cy="7.6" rx="1.2" ry="2" fill="#7a2f45" />
      <svg:circle class="eye" cx="-7" cy="1.4" r="2" />
      <svg:circle class="eye" cx="7" cy="1.4" r="2" />
      <svg:path d="M-8-9C-8-18 8-18 8-9z" fill="#3c8a4a" />
      <svg:path d="M-13-8Q0-12 13-8Q0-3.6-13-8z" fill="#2c6b38" />
      <svg:path d="M6-10Q9-19 14-18Q12-12 8-9z" fill="#ffd84a" />
    }
    @case ('you') {
      <svg:circle cy="2" r="14.5" fill="#ffd9b8" stroke="#c98a5a" />
      <svg:path d="M-14 0C-15 -8 15 -8 14 0L12-4H-12z" fill="#7a4a2a" />
      <svg:circle class="eye" cx="-5.4" cy="4" r="2" />
      <svg:circle class="eye" cx="5.4" cy="4" r="2" />
      <svg:path class="line" d="M-4.6 9q4.6 4 9.2 0" />
      <svg:path d="M-14-6C-13-18 13-18 14-6z" fill="#6a3fc0" />
      <svg:path d="M-15-5.6Q0-10 15-5.6L14-2.8Q0-7-14-2.8z" fill="#43217f" />
      <svg:path
        d="M0-16.6l1.8 3.6l4 .6l-2.9 2.8l.7 4L0-7.4l-3.6 1.8l.7-4l-2.9-2.8l4-.6z"
        fill="#ffd84a"
      />
    }
    @case ('ball') {
      <svg:circle r="14" fill="#fff" />
      <svg:path d="M-3-4Q-4-12 2-13.8A14 14 0 0 1 12-7Q4-8-3-4z" fill="#e0394a" />
      <svg:path d="M-3-4Q5-2 9 10.6A14 14 0 0 1-3 13.6Q1 5-3-4z" fill="#2f7fc0" />
      <svg:path d="M-3-4Q-7 3-6 12.6A14 14 0 0 1-14-1Q-10-5-3-4z" fill="#ffd84a" />
      <svg:circle r="14" fill="none" stroke="#7d2230" stroke-width="1.6" />
      <svg:circle cx="-3" cy="-4" r="2.4" fill="#fff" stroke="#7d2230" />
    }
    @case ('umbrella') {
      <svg:path class="handle" d="M0-13V11Q0 16 5 16Q9 16 9 12" />
      <svg:path
        d="M-17 1C-16-18 16-18 17 1Q13-3 8.5 1Q4-3 0 1Q-4-3-8.5 1Q-13-3-17 1z"
        fill="#2f7fc0"
        stroke="#174a78"
        stroke-width="1.6"
        stroke-linejoin="round"
      />
      <svg:path d="M-8.5 1Q-8-9 0-13Q8-9 8.5 1Q4-3 0 1Q-4-3-8.5 1z" fill="#8fd0f5" />
    }
    @case ('cake') {
      <svg:rect x="-15" y="0" width="30" height="13" rx="3" fill="#c98448" />
      <svg:path
        d="M-15 3V-1Q-15-5-11-5H11Q15-5 15-1V3Q12 8 9.4 3Q6 9 3 3Q0 9-3.4 3Q-6 8-9.4 3Q-12 8-15 3z"
        fill="#ffd0e0"
        stroke="#d98aa6"
      />
      <svg:path d="M-6-5v-6M0-5v-7M6-5v-6" stroke="#5a7fd0" stroke-width="2.6" />
      <svg:path d="M-6-16l2 4h-4z M0-17l2 4h-4z M6-16l2 4h-4z" fill="#ff9d2e" />
    }
    @case ('drum') {
      <svg:path d="M-14-5V9Q0 17 14 9V-5z" fill="#7a4fc4" />
      <svg:path d="M-14-3L-7 11L0-1L7 11L14-3" fill="none" stroke="#ffd84a" stroke-width="2" />
      <svg:ellipse cy="-5" rx="14" ry="5.4" fill="#fff6e0" stroke="#4d2a8c" stroke-width="2" />
      <svg:path
        d="M-13-17L-3-7M13-17L3-7"
        stroke="#8a5530"
        stroke-width="2.6"
        stroke-linecap="round"
      />
    }
    @case ('guitar') {
      <svg:path d="M2-3L12-16" stroke="#6b3d1e" stroke-width="5" stroke-linecap="round" />
      <svg:path d="M10-18l5 4" stroke="#2a1b14" stroke-width="4" stroke-linecap="round" />
      <svg:path
        d="M3-7C9-3 6 1 8 5S5 16-3 16S-15 10-14 4S-8-1-5-4S-1-9 3-7z"
        fill="#e0952e"
        stroke="#8a5210"
        stroke-width="1.6"
      />
      <svg:circle cx="-2.6" cy="4.6" r="4" fill="#4a2a10" />
      <svg:path d="M-8 10L8-12" stroke="#fff6e0" stroke-width="1.2" />
    }
  }`,
  styles: `
    .eye {
      fill: #26180f;
    }
    .line {
      fill: none;
      stroke: #4a2f22;
      stroke-width: 1.4;
      stroke-linecap: round;
    }
    .handle {
      fill: none;
      stroke: #6b3d1e;
      stroke-width: 2.6;
      stroke-linecap: round;
    }
  `,
})
export class ExpressFace {
  readonly who = input.required<Thing>({ alias: 'appExpressFace' });
}

/** A face on its own, in a box of any size. */
@Component({
  selector: 'app-express-face',
  imports: [ExpressFace],
  template: `<svg viewBox="-20 -22 40 44" aria-hidden="true"><g [appExpressFace]="who()" /></svg>`,
  styles: `
    :host,
    svg {
      display: block;
    }
  `,
})
export class ExpressFaceIcon {
  readonly who = input.required<Thing>();
}
