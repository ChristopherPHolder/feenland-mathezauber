import { Component, computed, input } from '@angular/core';
import { amountText, type BodyMeasure, type BodyPart, partMm, type Ruler } from './bridge-levels';

/** Under this width in pixels an open hand is only a blot: a closed one is drawn instead. */
const OPEN_HAND = 60;

/**
 * Hands, fingers and big steps laid in a row across a gap, each exactly as wide as it is long
 * on the bridge. They stand on bands of two shades, so they can be counted.
 */
@Component({
  selector: 'app-bridge-body',
  template: `
    @for (unit of units(); track $index) {
      <span
        class="unit"
        [class.odd]="$index % 2"
        [class.big]="unit.big"
        [style.width.px]="unit.width"
      >
        @if (unit.label) {
          <b class="tag">{{ unit.label }}</b>
        }
        @switch (unit.picture) {
          @case ('open') {
            <svg viewBox="0 0 100 56" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
              <g class="edge">
                <path [attr.d]="fingers" />
                <ellipse cx="52" cy="55" rx="27" ry="21" />
              </g>
              <g class="skin">
                <path [attr.d]="fingers" />
                <ellipse cx="52" cy="55" rx="25" ry="19" />
              </g>
            </svg>
          }
          @case ('closed') {
            <svg viewBox="0 0 20 30" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
              <path
                class="mitten"
                d="M5 30V9.5a1.8 1.8 0 0 1 3.3-1V4a1.8 1.8 0 0 1 3.5 0v4a1.8 1.8 0 0 1 3.4 1V16l1.2-1.5a1.8 1.8 0 0 1 2.7 2.3L15.5 25v5z"
              />
            </svg>
          }
          @case ('finger') {
            <svg viewBox="0 0 10 46" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
              <rect class="tip" x="0.9" y="1" width="8.2" height="50" rx="4.1" />
              <rect class="nail" x="2.9" y="3.5" width="4.2" height="7" rx="2.1" />
            </svg>
          }
          @case ('fish') {
            <svg
              viewBox="0 0 60 34"
              preserveAspectRatio="none"
              aria-hidden="true"
              [style.height.px]="unit.tall"
            >
              <path class="fin" d="M27 8Q34-1 41 7M28 28q6 7 11 1" />
              <path
                class="fish"
                d="M15 17 2 6Q6 17 2 28zM12 17Q24 4 42 6q14 3 17 11-3 9-17 11-18 2-30-11z"
              />
              <path class="stripe" d="M27 9q5 8 0 16M35 7q5 10 0 20" />
              <circle class="eye" cx="49" cy="14" r="2.4" />
            </svg>
          }
          @case ('step') {
            <svg viewBox="0 0 100 40" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
              <path class="hop" d="M13 22Q50-12 85 20" />
              <path class="boot" [attr.d]="boot" />
              <path class="boot" [attr.d]="boot" transform="translate(73 0)" />
            </svg>
          }
        }
      </span>
    }
  `,
  styles: `
    :host {
      display: flex;
      align-items: stretch;
    }
    .unit {
      display: grid;
      flex: none;
      min-width: 0;
      padding-bottom: 7px;
      border-bottom: 0;
      background: linear-gradient(#ffd166, #ffd166) bottom / 100% 9px no-repeat;
      box-shadow: inset 1.5px 0 0 -0.5px #7a4a1e66;
    }
    .unit.odd {
      background-image: linear-gradient(#ff9f68, #ff9f68);
    }
    /* How long a fish of this kind is, over the first one. */
    .tag {
      position: absolute;
      top: 0;
      left: 50%;
      z-index: 1;
      translate: -50% 0;
      padding: 0 6px;
      border-radius: var(--radius-pill);
      background: var(--parchment);
      box-shadow:
        inset 0 0 0 2px var(--parchment-deep),
        0 2px 4px #4a342433;
      color: var(--ink);
      font-size: clamp(13px, 2.4vw, 17px);
      font-weight: 700;
      line-height: 1.35;
      white-space: nowrap;
    }
    .unit:has(.fish) {
      position: relative;
      grid-template-rows: 1fr;
    }
    .unit:has(.fish) svg {
      align-self: end;
      padding-inline: 1px;
      box-sizing: border-box;
    }
    .fish {
      fill: #4fb3d9;
      stroke: #1b4f6b;
      stroke-width: 2;
      vector-effect: non-scaling-stroke;
    }
    .big .fish {
      fill: #f0843c;
      stroke: #7a3410;
    }
    .fin {
      fill: #2f8fb8;
    }
    .big .fin {
      fill: #cf5f1d;
    }
    .stripe {
      stroke: #ffffffb0;
      stroke-width: 2.4;
      vector-effect: non-scaling-stroke;
    }
    .eye {
      fill: #14222b;
    }
    svg {
      width: 100%;
      height: 100%;
      min-height: 0;
    }
    path,
    .edge,
    .skin {
      fill: none;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    .edge {
      fill: #7a4a2e;
      stroke: #7a4a2e;
      stroke-width: 14;
    }
    .skin {
      fill: #f6c9a0;
      stroke: #f6c9a0;
      stroke-width: 11;
    }
    ellipse {
      stroke: none;
    }
    .mitten,
    .tip {
      fill: #f6c9a0;
      stroke: #7a4a2e;
      stroke-width: 1;
    }
    .nail {
      fill: #ffe7d6;
    }
    .boot {
      fill: #d9543f;
      stroke: #6b2418;
      stroke-width: 1.5;
    }
    .hop {
      stroke: #fff;
      stroke-width: 3;
      stroke-dasharray: 1 7;
    }
  `,
})
export class BridgeBody {
  readonly parts = input.required<readonly BodyPart[]>();
  readonly ruler = input.required<Ruler>();
  /** Pixels for one step of the ruler. */
  readonly step = input.required<number>();

  protected readonly fingers = 'M36 50 10 36M40 42 27 14M49 38 47 8M58 40 67 11M67 46 88 24';
  protected readonly boot = 'M3 39V16h11v11q9 1 11 7v5z';

  protected readonly units = computed(() =>
    this.parts().flatMap((part) => {
      const width = (partMm(part) / this.ruler().step) * this.step();
      const label = part.each ? amountText([{ value: part.each / 10, unit: 'cm' }]) : '';
      return Array.from({ length: part.count }, (_, index) => ({
        width,
        picture: picture(part.measure, width),
        label: index === 0 ? label : '',
        // A short fish stays a fish: never taller than it is long.
        tall: Math.min(34, width * 0.75),
        // Big fish are orange and small ones blue, so two kinds in a row are told apart.
        big: partMm(part) >= 40,
      }));
    }),
  );
}

function picture(measure: BodyMeasure, width: number) {
  if (measure !== 'hand') return measure;
  return width < OPEN_HAND ? 'closed' : 'open';
}
