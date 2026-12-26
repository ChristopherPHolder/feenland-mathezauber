import { Component, computed, input } from '@angular/core';
import { lidOf, lidPath, tailGlow } from './xray-sleepy';

/** Doctor Glim, about 24 units big, looking to the left and down at the light that it carries. */
@Component({
  selector: 'g[appXrayDoctor]',
  template: `
    @if (tired()) {
      <svg:path
        class="cushion"
        d="M-7 9.500Q4 6.500 17 9Q20.500 12.500 17 15.500Q4 18 -7 15.500Q-10 12.500 -7 9.500z"
      />
      <svg:path
        class="zzz"
        [attr.transform]="mirrored() ? 'translate(13 0) scale(-1 1)' : 'translate(13 0)'"
        d="M-4 -18h3.200l-3.200 3.600h3.200M0 -26h4.200l-4.200 4.600h4.200"
      />
    }
    <svg:g class="flies" [class.sits]="tired()">
      <svg:g [attr.opacity]="glow().alpha">
        <svg:circle class="glow" cx="10" cy="4" [attr.r]="glow().r" />
      </svg:g>
      <svg:g class="wings">
        <svg:ellipse cx="5" cy="-9" rx="3.4" ry="7" transform="rotate(24 5 -9)" />
        <svg:ellipse cx="10" cy="-7" rx="3" ry="6.4" transform="rotate(48 10 -7)" />
      </svg:g>
      <svg:ellipse class="tail" cx="10" cy="3.4" rx="5.6" ry="4.4" transform="rotate(24 10 3.4)" />
      <svg:ellipse
        class="dull"
        cx="10"
        cy="3.4"
        rx="5.2"
        ry="4"
        transform="rotate(24 10 3.4)"
        [attr.opacity]="1 - glow().alpha"
      />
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
        <svg:path class="droops" [attr.d]="lids()" />
        <svg:path
          class="smile"
          [attr.d]="sleepy() < 0.6 ? 'M-6.500 -2q2 1.700 4 0' : 'M-6 -1.500h3'"
        />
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
    .dull {
      fill: #8a7d6a;
    }
    .droops {
      fill: #7461ad;
      stroke: #3a2a55;
      stroke-width: 0.5;
    }
    .cushion {
      fill: #ff9db5;
      stroke: #3a2a55;
      stroke-width: 0.9;
    }
    .zzz {
      fill: none;
      stroke: #fff;
      stroke-width: 1.3;
      stroke-linecap: round;
      stroke-linejoin: round;
      paint-order: stroke;
      filter: drop-shadow(0 0 0.6px #3a2a55) drop-shadow(0 0 0.6px #3a2a55);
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
      .sits,
      .sits .wings {
        animation-duration: 4s;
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
  /** It looks to the right: what is written must not turn round with it. */
  readonly mirrored = input(false);
  /** 0: wide awake; the lids get heavier up to 1. */
  readonly sleepy = input(0);
  protected readonly glow = computed(() => tailGlow(this.sleepy()));
  protected readonly lids = computed(() => {
    const shut = lidOf(this.sleepy());
    return lidPath(-7, -5.8, 2.65, shut) + lidPath(-1.3, -5.8, 2.65, shut);
  });
}
