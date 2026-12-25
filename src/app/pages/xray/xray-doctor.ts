import { Component, input } from '@angular/core';

/** Doctor Glim, about 24 units big, looking to the left and down at the light that it carries. */
@Component({
  selector: 'g[appXrayDoctor]',
  template: `
    <svg:g class="flies">
      <svg:circle class="glow" cx="10" cy="4" r="8" />
      <svg:g class="wings">
        <svg:ellipse cx="5" cy="-9" rx="3.4" ry="7" transform="rotate(24 5 -9)" />
        <svg:ellipse cx="10" cy="-7" rx="3" ry="6.4" transform="rotate(48 10 -7)" />
      </svg:g>
      <svg:ellipse class="tail" cx="10" cy="3.4" rx="5.6" ry="4.4" transform="rotate(24 10 3.4)" />
      <svg:path class="arm" d="M1 3.500L-5 7.500M4 5.500L-1 10" />
      <svg:path class="coat" d="M-1 -1Q6 -4 9 1Q9 7 4 8Q-2 7 -1 -1z" />
      <svg:path class="scope" d="M0 2Q2 6 5 3" />
      <svg:path class="feeler" d="M-5 -13Q-6 -17 -9 -17M-1 -13.500Q0 -17 3 -18" />
      <svg:circle class="head" cx="-3" cy="-6" r="7.4" />
      <svg:path class="cap" d="M-9.500 -9.500Q-8 -15 -2 -14.500Q3 -14 4 -9Q-3 -12 -9.500 -9.500z" />
      <svg:circle class="mirror" cx="-4.500" cy="-11.500" r="2.300" />
      @if (tired()) {
        <svg:path class="lid" d="M-8.500 -5.500q1.500 1.400 3 0M-3 -5.500q1.500 1.400 3 0" />
        <svg:circle class="yawn" cx="-4.500" cy="-1.600" r="1.500" />
      } @else {
        <svg:circle class="white" cx="-7" cy="-5.800" r="2.400" />
        <svg:circle class="white" cx="-1.300" cy="-5.800" r="2.400" />
        <svg:circle class="eye" cx="-7.500" cy="-5.200" r="1.150" />
        <svg:circle class="eye" cx="-1.800" cy="-5.200" r="1.150" />
        <svg:path class="smile" d="M-6.500 -2q2 1.700 4 0" />
      }
    </svg:g>
  `,
  styles: `
    .glow {
      fill: #ffe36b;
      opacity: 0.35;
    }
    .wings {
      fill: #e4f8ff;
      stroke: #7fb0c4;
      stroke-width: 0.5;
      opacity: 0.92;
    }
    .tail {
      fill: #ffd23e;
      stroke: #3a2a55;
      stroke-width: 0.9;
    }
    .coat {
      fill: #fff;
      stroke: #3a2a55;
      stroke-width: 0.9;
    }
    .head {
      fill: #8b78c0;
      stroke: #3a2a55;
      stroke-width: 0.9;
    }
    .cap {
      fill: #2f8f8c;
      stroke: #3a2a55;
      stroke-width: 0.7;
    }
    .mirror {
      fill: #f2fbff;
      stroke: #3a2a55;
      stroke-width: 0.7;
    }
    .white {
      fill: #fff;
    }
    .eye,
    .yawn {
      fill: #2b2140;
    }
    .arm,
    .scope,
    .feeler,
    .smile,
    .lid {
      fill: none;
      stroke: #3a2a55;
      stroke-width: 0.9;
      stroke-linecap: round;
    }
    .arm {
      stroke-width: 1.9;
    }
    .scope {
      stroke: #2f8f8c;
    }
    @media (prefers-reduced-motion: no-preference) {
      .flies {
        animation: flies 1.8s ease-in-out infinite;
      }
      .wings {
        animation: beats 0.16s linear infinite alternate;
        transform-box: fill-box;
        transform-origin: 20% 100%;
      }
      .glow {
        animation: glows 1.4s ease-in-out infinite alternate;
      }
    }
    @keyframes flies {
      50% {
        transform: translateY(-1.4px) rotate(3deg);
      }
    }
    @keyframes beats {
      to {
        transform: rotate(10deg) scaleX(0.8);
      }
    }
    @keyframes glows {
      to {
        opacity: 0.65;
      }
    }
    :host-context(.calm-motion) .flies,
    :host-context(.calm-motion) .wings,
    :host-context(.calm-motion) .glow {
      animation: none;
    }
  `,
})
export class XrayDoctor {
  readonly tired = input(false);
}
