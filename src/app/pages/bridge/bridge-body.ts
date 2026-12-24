import { Component, computed, input } from '@angular/core';
import { BODY_MM, type BodyMeasure, type BodyPart, type Ruler } from './bridge-levels';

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
      <span class="unit" [class.odd]="$index % 2" [style.width.px]="unit.width">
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
    this.parts().flatMap(({ measure, count }) => {
      const width = (BODY_MM[measure] / this.ruler().step) * this.step();
      return Array.from({ length: count }, () => ({ width, picture: picture(measure, width) }));
    }),
  );
}

function picture(measure: BodyMeasure, width: number) {
  if (measure !== 'hand') return measure;
  return width < OPEN_HAND ? 'closed' : 'open';
}
