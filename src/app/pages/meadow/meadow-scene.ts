import { Component, computed, input } from '@angular/core';
import { MeadowCritter } from './meadow-critter';
import { framedProgress, MeadowFrame, pathPoint } from './meadow-frame';

/** Points along the path for the flat picture's path line. */
const PATH = Array.from({ length: 25 }, (_, i) => {
  const point = pathPoint(i / 24);
  return `${(((point.x + 7.2) / 14.4) * 400).toFixed(1)},${(150 + point.z * 28).toFixed(1)}`;
}).join(' ');

/**
 * The flat meadow: the 3D world's fallback where WebGL is missing (and in tests). The same path,
 * the creatures crossing it from the same clock, Fern with her clipboard and the fireflies. It
 * only draws the frame; every control and all the text live in the page.
 */
@Component({
  selector: 'app-meadow-scene',
  imports: [MeadowCritter],
  host: { 'aria-hidden': 'true' },
  template: `<svg class="meadow" viewBox="0 0 400 260" preserveAspectRatio="none">
      <rect width="400" height="260" class="sky" />
      <circle cx="342" cy="40" r="22" class="sun" />
      <path d="M0 120q80-40 170-10t230-20v170H0z" class="hill-back" />
      <path d="M0 140q120-30 220 0t180-6v126H0z" class="grass" />
      <polyline [attr.points]="path" class="path-edge" />
      <polyline [attr.points]="path" class="path" />
      @for (flower of flowers; track $index) {
        <circle [attr.cx]="flower[0]" [attr.cy]="flower[1]" r="3.4" [attr.class]="flower[2]" />
      }
      <g class="fern" transform="translate(322 120)">
        <ellipse cx="-14" cy="6" rx="12" ry="18" class="wing" />
        <ellipse cx="14" cy="6" rx="12" ry="18" class="wing" />
        <path d="M-11 42 0 4l11 38z" class="dress" />
        <circle cy="-4" r="10" class="face" />
        <path d="M-10-6q0-12 10-12t10 12q-4-6-10-6t-10 6z" class="hair" />
        <path d="M-15-12h30l-5-4h-20z" class="hat" />
        <path d="M-9-16q9-14 18 0z" class="hat" />
        <rect x="8" y="12" width="13" height="17" rx="2" class="board" />
        <path d="M11 17h7M11 21h7M11 25h5" class="lines" />
      </g>
      @if (frame().fireflies) {
        @for (fly of fireflies; track $index) {
          <circle [attr.cx]="fly[0]" [attr.cy]="fly[1]" r="2.6" class="firefly" />
        }
      }
    </svg>
    @for (walker of walkers(); track walker.id) {
      <app-meadow-critter
        class="walker"
        [class.is-counted]="walker.counted"
        [class.is-moth]="walker.kind === 'moth'"
        [kind]="walker.kind"
        [style.left.%]="walker.left"
        [style.top.%]="walker.top"
      />
    }`,
  styles: `
    :host {
      position: relative;
      display: block;
      height: 100%;
      overflow: hidden;
      border-radius: inherit;
      font-size: clamp(22px, 7cqmin, 44px);
      container-type: size;
    }
    .meadow {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
    }
    .sky {
      fill: #cfeaff;
    }
    .sun {
      fill: #ffe27a;
    }
    .hill-back {
      fill: #9ed88a;
    }
    .grass {
      fill: #7cc46a;
    }
    .path-edge {
      fill: none;
      stroke: #c9a66b;
      stroke-width: 26;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    .path {
      fill: none;
      stroke: #e9d2a0;
      stroke-width: 20;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    .pink {
      fill: #f4a0c0;
    }
    .yellow {
      fill: #ffd23f;
    }
    .white {
      fill: #fffaf0;
    }
    .wing {
      fill: #e6f6ff;
      stroke: #9cc8e6;
    }
    .dress {
      fill: #4f9a3a;
    }
    .face {
      fill: #f6d2b5;
    }
    .hair {
      fill: #8a4a22;
    }
    .hat {
      fill: #6b7f2e;
    }
    .board {
      fill: #c89b62;
    }
    .lines {
      stroke: #fffaf0;
      stroke-width: 1.4;
    }
    .firefly {
      fill: #fff38a;
      filter: drop-shadow(0 0 3px #ffe600);
    }
    .walker {
      position: absolute;
      translate: -50% -80%;
      transition:
        left 0.1s linear,
        top 0.1s linear;
    }
    .walker.is-counted {
      filter: drop-shadow(0 0 4px #fff38a);
    }
    .walker.is-moth {
      filter: drop-shadow(0 0 6px #fff8c6);
    }
  `,
})
export class MeadowScene {
  readonly frame = input.required<MeadowFrame>();
  protected readonly path = PATH;
  protected readonly flowers = [
    [30, 210, 'pink'],
    [90, 236, 'yellow'],
    [150, 220, 'white'],
    [250, 238, 'pink'],
    [300, 214, 'yellow'],
    [370, 230, 'white'],
    [60, 160, 'yellow'],
    [210, 128, 'white'],
  ] as const;
  protected readonly fireflies = [
    [60, 90],
    [130, 70],
    [200, 96],
    [270, 66],
    [350, 100],
    [100, 124],
  ] as const;
  protected readonly walkers = computed(() => {
    const frame = this.frame();
    return frame.walkers
      .map((walker) => {
        const p = framedProgress(walker, frame.clock);
        const point = pathPoint(p);
        // The moth flutters above the path.
        const lift = walker.kind === 'moth' ? 22 : 0;
        return {
          id: walker.id,
          kind: walker.kind,
          counted: walker.counted,
          visible: p >= -0.05 && p <= 1.05,
          left: ((point.x + 7.2) / 14.4) * 100,
          top: ((150 + point.z * 28 - lift) / 260) * 100,
        };
      })
      .filter((walker) => walker.visible);
  });
}
