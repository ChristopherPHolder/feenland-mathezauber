import { Component, computed, input } from '@angular/core';
import { AnimalFace } from '../../shared/animals/animal-face';
import type { LakeFrame } from './lake-frame';
import { LANTERN, layoutFor, PAD, padSpot, PITCH, project, rivalSize } from './lake-layout';

/** The lake as a flat picture: the film, and the game wherever 3D is missing. */
@Component({
  selector: 'app-lake-scene',
  imports: [AnimalFace],
  template: `
    <svg [attr.viewBox]="'0 0 ' + at().width + ' ' + at().height" aria-hidden="true">
      <rect class="water" width="100%" height="100%" />
      <rect class="shore" width="100%" [attr.height]="shore()" />
      <ellipse
        class="jetty"
        [attr.cx]="rival().x"
        [attr.cy]="rival().y + rival().size * 0.34"
        [attr.rx]="rival().size * 0.9"
        [attr.ry]="rival().size * 0.2"
      />
      @for (pad of pads(); track pad.index) {
        <g [class.is-slip]="pad.slip" [class.is-line]="pad.line">
          <ellipse
            class="under"
            [attr.cx]="pad.x"
            [attr.cy]="pad.y + 3"
            [attr.rx]="pad.rx"
            [attr.ry]="pad.ry"
          />
          <path class="leaf" [attr.d]="pad.leaf" />
          @if (pad.owner === 0) {
            <circle
              class="glow sun"
              [attr.cx]="pad.x"
              [attr.cy]="pad.up"
              [attr.r]="pad.rx * 0.98"
            />
            <path class="rays" [attr.d]="pad.rays" />
            <circle
              class="sun-paper"
              [attr.cx]="pad.x"
              [attr.cy]="pad.up"
              [attr.r]="pad.rx * 0.56"
            />
          } @else if (pad.owner === 1) {
            <circle
              class="glow moon"
              [attr.cx]="pad.x"
              [attr.cy]="pad.up"
              [attr.r]="pad.rx * 0.98"
            />
            <path class="crescent" [attr.d]="pad.crescent" />
            <rect
              class="moon-paper"
              [attr.x]="pad.x - pad.rx * 0.54"
              [attr.y]="pad.up - pad.rx * 0.5"
              [attr.width]="pad.rx * 1.08"
              [attr.height]="pad.rx"
              [attr.rx]="pad.rx * 0.24"
            />
          }
        </g>
      }
    </svg>
    <app-animal-face
      [kind]="frame().guest"
      [style.left.px]="rival().x - rival().size / 2"
      [style.top.px]="rival().y - rival().size / 2"
      [style.width.px]="rival().size"
      [style.height.px]="rival().size"
    />
  `,
  styles: `
    :host {
      position: relative;
      display: block;
      height: 100%;
      overflow: hidden;
      background: #2a4486;
    }
    svg {
      display: block;
      width: 100%;
      height: 100%;
    }
    app-animal-face {
      position: absolute;
    }
    .water {
      fill: #2a4486;
    }
    .shore {
      fill: #2a5c66;
    }
    .jetty {
      fill: #a87b52;
      stroke: #7d5636;
      stroke-width: 2;
    }
    .under {
      fill: #1c3069;
    }
    .leaf {
      fill: #96d880;
      stroke: #4f9a5a;
      stroke-width: 2;
      stroke-linejoin: round;
    }
    .is-slip .leaf {
      fill: #7fb78a;
    }
    .glow {
      opacity: 0.3;
    }
    .glow.sun {
      fill: #ffb03a;
    }
    .glow.moon {
      fill: #9cc8ff;
    }
    .is-line .glow {
      opacity: 0.75;
    }
    .rays {
      stroke: #f08a24;
      stroke-width: 5;
      stroke-linecap: round;
    }
    .sun-paper {
      fill: #ffd668;
      stroke: #f08a24;
      stroke-width: 2.5;
    }
    .crescent {
      fill: none;
      stroke: #f4f0c8;
      stroke-width: 6;
      stroke-linecap: round;
    }
    .moon-paper {
      fill: #cfe4ff;
      stroke: #5f7fe0;
      stroke-width: 2.5;
    }
  `,
})
export class LakeScene {
  readonly frame = input.required<LakeFrame>();
  readonly width = input(0);
  readonly height = input(0);

  protected readonly at = computed(() => {
    const { cols, rows } = this.frame();
    return layoutFor(this.width(), this.height(), { cols, rows });
  });
  protected readonly rival = computed(() => {
    const at = this.at();
    const size = rivalSize(at.grid);
    const { x, y } = project(at, at.rival.x, 0.62 * size, at.rival.z);
    return { x, y, size: size * at.scale * 0.92 };
  });
  /** The far shore ends under the rival, or right above the pads. */
  protected readonly shore = computed(() => {
    const { rival, grid } = this.at();
    const { y, size } = this.rival();
    if (!rival.aside) return y + size * 0.3;
    return Math.max(0, project(this.at(), 0, 0, -grid.rows / 2 - 0.1).y);
  });
  protected readonly pads = computed(() => {
    const at = this.at();
    const { owners, line, slipPad } = this.frame();
    return owners.map((owner, index) => {
      const spot = padSpot(at.grid, index);
      const { x, y, near } = project(at, spot.x, 0, spot.z);
      const rx = PAD * at.scale * near;
      const ry = rx * Math.sin(PITCH);
      const up = project(at, spot.x, LANTERN, spot.z).y;
      const turn = ((index * 5) % 8) * (Math.PI / 4) + 0.4;
      const rim = (angle: number, r = 1, cy = y, flat = ry) =>
        `${(x + Math.cos(angle) * rx * r).toFixed(1)} ${(cy + Math.sin(angle) * flat * r).toFixed(1)}`;
      return {
        index,
        owner,
        x,
        y,
        rx,
        ry,
        up,
        slip: slipPad === index && owner === null,
        line: !!line?.includes(index),
        leaf: `M${rim(turn, 0.55)}L${rim(turn + 0.16)}A${rx} ${ry} 0 1 1 ${rim(turn - 0.16)}Z`,
        rays: Array.from({ length: 10 }, (_, n) => {
          const angle = (n / 10) * Math.PI * 2;
          return `M${rim(angle, 0.66, up, rx)}L${rim(angle, 0.78, up, rx)}`;
        }).join(''),
        crescent: `M${rim(Math.PI * 0.62, 0.74, up, rx)}A${rx * 0.74} ${rx * 0.74} 0 0 1 ${rim(Math.PI * 1.38, 0.74, up, rx)}`,
      };
    });
  });
}
