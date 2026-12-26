import { Component, computed, input } from '@angular/core';
import { AnimalFace } from '../../shared/animals/animal-face';
import type { LakeFrame } from './lake-frame';
import {
  besideThePads,
  LANTERN,
  layoutFor,
  PAD,
  padSpot,
  PITCH,
  project,
  rivalSize,
} from './lake-layout';

/** The lake as a flat picture: the film, and the game wherever 3D is missing. */
let nextId = 0;

@Component({
  selector: 'app-lake-scene',
  imports: [AnimalFace],
  template: `
    <svg [attr.viewBox]="'0 0 ' + at().width + ' ' + at().height" aria-hidden="true">
      <rect class="water" width="100%" height="100%" />
      @if (gone() > 0) {
        <rect width="100%" height="100%" fill="#120d38" [attr.opacity]="gone() * 0.5" />
      }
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
          @if (pad.rock) {
            <path class="rock" [attr.d]="pad.rock" />
            <path class="moss" [attr.d]="pad.moss" />
          } @else {
            <path class="leaf" [attr.d]="pad.leaf" />
          }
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
      @if (frame().timed) {
        <defs>
          <radialGradient [attr.id]="mistId">
            <stop offset="0.2" stop-color="#b9c6ee" />
            <stop offset="1" stop-color="#b9c6ee" stop-opacity="0" />
          </radialGradient>
        </defs>
        @for (bank of mist(); track $index) {
          <ellipse
            [attr.fill]="'url(#' + mistId + ')'"
            [attr.cx]="bank.x"
            [attr.cy]="bank.y"
            [attr.rx]="bank.r"
            [attr.ry]="bank.r * 0.8"
            [attr.opacity]="gone() * 0.6"
          />
        }
        <g [attr.transform]="candle().at">
          <ellipse cy="4" rx="26" ry="9" fill="#7d5636" />
          <ellipse cy="0" rx="19" ry="6" fill="#ffcf5a" />
          <path [attr.d]="candle().wax" fill="#fff0cf" stroke="#d9b98a" stroke-width="1.5" />
          @if (frame().candle !== 0) {
            <g [attr.transform]="candle().top">
              <circle cy="-10" [attr.r]="70 - gone() * 42" fill="#ffab3d" opacity=".25" />
              <path class="flame" d="M0-26q11 12 7 21-7 8-14 0-4-9 7-21z" fill="#ff9b2e" />
              <path class="flame" d="M0-14q5 6 3 11-3 4-6 0-2-5 3-11z" fill="#fff2a8" />
            </g>
          } @else {
            <g [attr.transform]="candle().top">
              <path
                class="smoke"
                d="M0-4q-8-10 0-18t0-20q-5-7 1-14"
                fill="none"
                stroke="#cbd4f2"
                stroke-width="5"
                stroke-linecap="round"
                opacity=".7"
              />
            </g>
          }
        </g>
        @if (frame().candle === 0) {
          <g class="gust">
            <path [attr.d]="gust()" />
          </g>
        }
      }
    </svg>
    <app-animal-face
      [class.is-eager]="gone() > 0.6"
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
    .rock {
      fill: #bdb9c2;
      stroke: #6d6878;
      stroke-width: 2;
      stroke-linejoin: round;
    }
    .moss {
      fill: #6fae78;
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
    .gust {
      fill: none;
      stroke: #dfe7ff;
      stroke-width: 7;
      stroke-linecap: round;
      opacity: 0;
    }
    @media (prefers-reduced-motion: no-preference) {
      .flame {
        animation: lick 0.4s ease-in-out infinite alternate;
        transform-box: fill-box;
        transform-origin: 50% 100%;
      }
      .is-eager {
        animation: eager 0.32s ease-in-out infinite alternate;
      }
      .gust {
        animation: gust 1.3s ease-in-out;
      }
    }
    :host-context(.calm-motion) .flame,
    :host-context(.calm-motion) .is-eager,
    :host-context(.calm-motion) .gust {
      animation: none;
    }
    @keyframes lick {
      to {
        transform: scale(0.85, 1.12);
      }
    }
    @keyframes eager {
      to {
        translate: 0 -9px;
      }
    }
    @keyframes gust {
      from {
        opacity: 0;
        transform: translateX(-70%);
      }
      50% {
        opacity: 0.85;
      }
      to {
        opacity: 0;
        transform: translateX(80%);
      }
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
    return layoutFor(this.width(), this.height(), { cols, rows }, this.frame().timed);
  });
  protected readonly rival = computed(() => {
    const at = this.at();
    const size = rivalSize(at.grid);
    const { x, y } = project(at, at.rival.x, 0.62 * size, at.rival.z);
    return { x, y, size: size * at.scale * 0.92 };
  });
  protected readonly mistId = `lake-mist-${nextId++}`;
  /** How far the candle has burned down, 0 without one. */
  protected readonly gone = computed(() => 1 - (this.frame().candle ?? 1));
  protected readonly candle = computed(() => {
    const at = this.at();
    const { rival, grid } = at;
    const size = rivalSize(grid);
    const { x, y } = rival.aside
      ? project(at, rival.x, 0, rival.z + 2.15 * size + 0.35)
      : project(at, -1.42 * size, 0, rival.z + 0.1);
    const tall = 12 + 66 * (1 - this.gone());
    return {
      at: `translate(${x} ${y}) scale(${(at.scale * size) / 62})`,
      wax: `M-11 0v${-tall}q11-5 22 0v${tall}q-11 5-22 0z`,
      top: `translate(0 ${-tall})`,
    };
  });
  protected readonly mist = computed(() => {
    const at = this.at();
    const { rows } = at.grid;
    const far = (1 - this.gone()) * 1.6;
    return Array.from({ length: 14 }, (_, n) => {
      const side = n % 2 ? 1 : -1;
      const { pads, wide } = besideThePads(at, side);
      const z = -rows / 2 + (Math.floor(n / 2) / 6) * rows;
      const { x, y } = project(at, side * (pads + 0.75 + far + wide * ((n >> 1) % 3) * 0.5), 0, z);
      return { x, y, r: at.scale * (1 + wide * 0.25 + (n % 3) * 0.14) };
    });
  });
  protected readonly gust = computed(() => {
    const { width, height } = this.at();
    return [0.3, 0.48, 0.66, 0.84]
      .map(
        (y, n) =>
          `M${width * (0.1 + (n % 2) * 0.16)} ${height * y}q${width * 0.17} -26 ${width * 0.34} 0t${width * 0.3} 0`,
      )
      .join('');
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
    const { owners, line, slipPad, rocks } = this.frame();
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
        rock: rocks.includes(index)
          ? `M${x - rx * 0.86} ${y + ry * 0.4}q${-rx * 0.06} ${-ry * 1.1} ${rx * 0.5} ${-ry * 1.35}q${rx * 0.44} ${-ry * 0.3} ${rx * 0.76} ${ry * 0.12}q${rx * 0.5} ${ry * 0.5} ${rx * 0.46} ${ry * 1.23}q${-rx * 0.86} ${ry * 0.6} ${-rx * 1.72} 0z`
          : null,
        moss: `M${x - rx * 0.36} ${y - ry * 0.95}q${rx * 0.44} ${-ry * 0.3} ${rx * 0.76} ${ry * 0.12}q${-rx * 0.1} ${ry * 0.6} ${-rx * 0.4} ${ry * 0.34}q${-rx * 0.3} ${ry * 0.3} ${-rx * 0.36} ${-ry * 0.46}z`,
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
