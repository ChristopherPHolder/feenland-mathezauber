import { Component, computed, input } from '@angular/core';
import { Bits } from '../../shared/bits/bits-art';
import { SHEET_COLUMNS, SHEET_ROWS, SHEET_URL, sheetPlace } from '../../shared/toys/toy-list';
import { type AgentFrame, COLOUR, TONGUE } from './agent-frame';
import { layoutFor, type Shape, STEP } from './agent-layout';
import { COLOURS, GREEN, LOOK } from './agent-look';
import { chameleonBits, eyeBits, gearBits, machineBits, MOUTH } from './agent-pictures';
import { goneOf } from '../../shared/three/time-gone';
import { torchPool } from './agent-torch-pool';

const GEAR = gearBits(LOOK.brass, LOOK.brass2, 0.5);

/** The hide-out without WebGL: the same things in the same places, drawn flat. */
@Component({
  selector: 'app-agent-scene',
  imports: [Bits],
  template: `
    @let at = layout();
    <svg [attr.viewBox]="'0 0 ' + at.width + ' ' + at.height" aria-hidden="true">
      <rect [attr.width]="at.width" [attr.height]="at.height" [attr.fill]="look.wall" />
      <path [attr.d]="boards()" [attr.fill]="look.wall2" />
      <path
        [attr.d]="roof()"
        fill="none"
        [attr.stroke]="look.beam"
        [attr.stroke-width]="at.width * 0.035"
      />
      <g [attr.transform]="'translate(' + at.pop.x + ' ' + at.pop.y + ')'">
        <circle [attr.r]="at.pop.size * 0.66" [attr.fill]="look.beam" />
        <circle [attr.r]="at.pop.size * 0.57" [attr.fill]="look.night" />
        <circle
          [attr.cx]="at.pop.size * 0.2"
          [attr.cy]="-at.pop.size * 0.16"
          [attr.r]="at.pop.size * 0.19"
          [attr.fill]="look.moon"
        />
        @for (star of stars; track $index) {
          <circle
            [attr.cx]="star[0]! * at.pop.size"
            [attr.cy]="star[1]! * at.pop.size"
            r="1.6"
            fill="#fff"
          />
        }
      </g>
      <rect
        [attr.y]="at.cy"
        [attr.width]="at.width"
        [attr.height]="at.height - at.cy"
        [attr.fill]="look.front"
      />
      <rect
        [attr.y]="at.cy - 4"
        [attr.width]="at.width"
        [attr.height]="at.scale * 0.24"
        [attr.fill]="look.table"
      />
      @for (x of gears(); track $index) {
        <g [attr.transform]="x">
          <g class="gear" [style.rotate.deg]="($index ? -40 : 40) * frame().turns">
            <g [appBits]="gear"></g>
          </g>
        </g>
      }
      <g [attr.transform]="'translate(' + at.cx + ' ' + at.cy + ') scale(' + at.scale + ')'">
        <g [appBits]="machine()"></g>
        @for (lamp of lamps(); track $index) {
          <circle
            [attr.cx]="lamp.x"
            [attr.cy]="lamp.y"
            r=".095"
            [attr.fill]="lamp.on ? look.lit : look.bulb"
          />
        }
      </g>
      @if (frame().mood === 'open') {
        <g class="pops" [style.--dx.px]="reach().x" [style.--dy.px]="reach().y">
          <svg
            [attr.x]="at.pop.x - at.pop.size / 2"
            [attr.y]="at.pop.y - at.pop.size / 2"
            [attr.width]="at.pop.size"
            [attr.height]="at.pop.size"
            [attr.viewBox]="cell()"
          >
            <image
              [attr.href]="sheet"
              [attr.width]="columns * 100"
              [attr.height]="rows * 100"
              preserveAspectRatio="none"
            />
          </svg>
        </g>
        <path class="tongue" pathLength="1" [attr.d]="tongue()" />
      }
      <g [attr.transform]="perch()" class="hides" [style.opacity]="1 - gone() * 0.9">
        <g [class.glad]="frame().mood === 'party'">
          @if (frame().mood === 'open') {
            <g class="before"><g [appBits]="old()"></g></g>
            <g class="after"><g [appBits]="now()"></g></g>
          } @else {
            <g [appBits]="old()"></g>
          }
        </g>
      </g>
      @if (gone()) {
        <radialGradient
          id="agent-torch"
          gradientUnits="userSpaceOnUse"
          [attr.cx]="pool().x"
          [attr.cy]="pool().y"
          [attr.r]="pool().r"
        >
          <stop offset="0" stop-color="#ffd08a" stop-opacity="0.3" />
          <stop offset="0.66" stop-color="#ffd08a" stop-opacity="0.08" />
          <stop offset="1" stop-color="#080a22" stop-opacity="0.8" />
        </radialGradient>
        <rect
          class="dark"
          [style.opacity]="frame().late ? 1 : gone() * 3.5"
          [attr.fill]="frame().late ? '#080a22cc' : 'url(#agent-torch)'"
          [attr.width]="at.width"
          [attr.height]="at.height"
        />
        <g [attr.transform]="perch()"><g [appBits]="eye"></g></g>
      }
    </svg>
  `,
  styles: `
    :host,
    svg {
      display: block;
      width: 100%;
      height: 100%;
    }
    .gear {
      transition: rotate 0.3s ease-out;
    }
    .hides {
      transition: opacity 0.3s;
    }
    .tongue {
      fill: none;
      stroke: #ff7f9f;
      stroke-width: 9;
      stroke-linecap: round;
      stroke-dasharray: 1 2;
      stroke-dashoffset: 1;
      animation: tongue 0.4s ${TONGUE}s linear both;
    }
    .pops {
      transform-box: fill-box;
      transform-origin: 50% 50%;
      animation:
        pops 0.5s 0.4s cubic-bezier(0.3, 1.6, 0.5, 1) backwards,
        eaten 0.25s ${TONGUE + 0.15}s ease-in forwards;
    }
    .before {
      animation: gone 0.4s ${COLOUR}s both;
    }
    .after {
      animation: comes 0.4s ${COLOUR}s both;
    }
    .glad {
      animation: glad 0.4s ease-in-out infinite alternate;
    }
    @keyframes tongue {
      0%,
      100% {
        stroke-dashoffset: 1;
        opacity: 1;
      }
      40% {
        stroke-dashoffset: 0;
      }
    }
    @keyframes pops {
      from {
        transform: translateY(70px) scale(0.2);
        opacity: 0;
      }
    }
    @keyframes eaten {
      to {
        transform: translate(var(--dx), var(--dy)) scale(0.1);
        opacity: 0;
      }
    }
    @keyframes gone {
      to {
        opacity: 0;
      }
    }
    @keyframes comes {
      from {
        opacity: 0;
      }
    }
    @keyframes glad {
      to {
        transform: translateY(-0.5px);
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .gear {
        transition: none;
      }
      .tongue,
      .before {
        opacity: 0;
        animation: none;
      }
      .pops,
      .after,
      .glad {
        animation: none;
      }
    }
    :host-context(.calm-motion) .gear {
      transition: none;
    }
    :host-context(.calm-motion) .tongue,
    :host-context(.calm-motion) .before {
      opacity: 0;
      animation: none;
    }
    :host-context(.calm-motion) .pops,
    :host-context(.calm-motion) .after,
    :host-context(.calm-motion) .glad {
      animation: none;
    }
  `,
})
export class AgentScene {
  readonly frame = input.required<AgentFrame>();
  readonly shape = input.required<Shape>();
  readonly timed = input(false);
  readonly width = input(0);
  readonly height = input(0);

  protected readonly look = LOOK;
  protected readonly gear = GEAR;
  protected readonly sheet = SHEET_URL;
  protected readonly columns = SHEET_COLUMNS;
  protected readonly rows = SHEET_ROWS;
  protected readonly stars = [
    [-0.3, -0.24],
    [-0.12, -0.38],
    [-0.36, 0.1],
    [0.3, 0.24],
    [-0.1, 0.32],
  ];
  protected readonly layout = computed(() =>
    layoutFor(this.width(), this.height(), this.shape(), { timed: this.timed() }),
  );
  protected readonly eye = eyeBits();
  protected readonly gone = computed(() => goneOf(this.frame().light));
  /** The light that is left on the wall. */
  protected readonly pool = computed(() => torchPool(this.layout(), this.gone()));
  protected readonly boards = computed(() => {
    const { width, height } = this.layout();
    const step = Math.max(34, width / 11);
    return Array.from({ length: Math.ceil(width / step / 2) }, (_, n) => `M${n * step * 2} 0h${step}v${height}h${-step}z`).join(''); // prettier-ignore
  });
  protected readonly roof = computed(() => {
    const { width, height } = this.layout();
    return `M0 ${height * 0.3}L${width * 0.36} -10M${width} ${height * 0.3}L${width * 0.64} -10`;
  });
  protected readonly machine = computed(() => {
    const { machine, scale } = this.layout();
    return machineBits({ w: machine.w / scale, h: machine.h / scale });
  });
  protected readonly gears = computed(() => {
    const { machine, scale } = this.layout();
    return [0.8, machine.w / scale - 0.62].map((x) => `translate(${machine.x + x * scale} ${machine.y + scale * 0.06}) scale(${scale})`); // prettier-ignore
  });
  protected readonly lamps = computed(() => {
    const { full } = this.frame();
    const { machine, scale } = this.layout();
    return full.map((on, n) => ({ on, x: (n - (full.length - 1) / 2) * STEP, y: -machine.h / scale + 0.15 })); // prettier-ignore
  });
  protected readonly cell = computed(() => {
    const [column, row] = sheetPlace(this.frame().toy);
    return `${column * 100} ${row * 100} 100 100`;
  });
  private readonly small = computed(() => this.layout().perch.size / 4.2);
  protected readonly perch = computed(() => {
    const { x, y } = this.layout().perch;
    return `translate(${x} ${y}) scale(${this.small()})`;
  });
  /** From the thing in the air to the mouth. */
  protected readonly reach = computed(() => {
    const { perch, pop } = this.layout();
    return {
      x: perch.x + MOUTH[0] * this.small() - pop.x,
      y: perch.y + MOUTH[1] * this.small() - pop.y,
    };
  });
  protected readonly tongue = computed(() => {
    const { pop } = this.layout();
    const { x, y } = this.reach();
    return `M${pop.x + x} ${pop.y + y}L${pop.x} ${pop.y}`;
  });
  protected readonly old = computed(() => {
    const last = this.frame().caught.at(-1);
    return chameleonBits(last ? COLOURS[last] : GREEN);
  });
  protected readonly now = computed(() => chameleonBits(COLOURS[this.frame().toy]));
}
