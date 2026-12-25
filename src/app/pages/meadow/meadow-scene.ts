import { Component, computed, input } from '@angular/core';
import { MeadowCritter } from './meadow-critter';
import { framedProgress, MeadowFrame, pathPoint } from './meadow-frame';

/** Points along the path for the flat picture's path line. */
const PATH = Array.from({ length: 73 }, (_, i) => {
  const point = pathPoint(i / 24 - 1);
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
  template: `<div class="stage">
    <svg class="meadow" viewBox="0 0 400 260" preserveAspectRatio="none">
      <rect x="-400" y="-600" width="1200" height="860" class="sky" />
      <path
        d="M-400 130q200-60 400-10q80-40 170-10t230-20q200-30 400 30v170H-400z"
        class="hill-back"
      />
      <path d="M-400 140h400q120-30 220 0t180-6h400v900H-400z" class="grass" />
      <polyline [attr.points]="path" class="path-edge" />
      <polyline [attr.points]="path" class="path" />
      @for (flower of flowers; track $index) {
        <path
          [attr.d]="'M' + flower[0] + ' ' + flower[1] + 'h.01'"
          [attr.class]="'flower ' + flower[2]"
        />
      }
      @if (frame().fireflies) {
        @for (fly of fireflies; track $index) {
          <circle [attr.cx]="fly[0]" [attr.cy]="fly[1]" r="2.6" class="firefly" />
        }
      }
    </svg>
    <span class="sun"></span>
    <svg class="fern" viewBox="-28 -28 56 72">
      <ellipse cx="-14" cy="6" rx="12" ry="18" class="wing" />
      <ellipse cx="14" cy="6" rx="12" ry="18" class="wing" />
      <path d="M-11 42 0 4l11 38z" class="dress" />
      <circle cy="-4" r="10" class="face" />
      <path d="M-10-6q0-12 10-12t10 12q-4-6-10-6t-10 6z" class="hair" />
      <path d="M-15-12h30l-5-4h-20z" class="hat" />
      <path d="M-9-16q9-14 18 0z" class="hat" />
      <rect x="8" y="12" width="13" height="17" rx="2" class="board" />
      <path d="M11 17h7M11 21h7M11 25h5" class="lines" />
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
    }
  </div>`,
  styles: `
    :host {
      position: relative;
      display: block;
      height: 100%;
      overflow: hidden;
      font-size: 40px;
    }
    /* The picture fills what the page leaves free; sky and grass go on behind the bars. */
    .stage {
      position: absolute;
      inset: var(--top, 0px) var(--right, 0px) var(--bottom, 0px) var(--left, 0px);
      font-size: clamp(24px, 8vmin, 44px);
    }
    .meadow {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      overflow: visible;
    }
    .sky {
      fill: #cfeaff;
    }
    .sun {
      position: absolute;
      top: 16%;
      right: 14%;
      width: 2em;
      aspect-ratio: 1;
      border-radius: 50%;
      background: #ffe27a;
    }
    .fern {
      position: absolute;
      left: 80%;
      top: 62%;
      height: 2.8em;
      translate: -50% -100%;
    }
    .flower {
      stroke-width: 9;
      stroke-linecap: round;
      vector-effect: non-scaling-stroke;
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
      stroke: #f4a0c0;
    }
    .yellow {
      stroke: #ffd23f;
    }
    .white {
      stroke: #fffaf0;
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
