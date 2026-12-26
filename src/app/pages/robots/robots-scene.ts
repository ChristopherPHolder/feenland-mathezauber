import { Component, computed, input } from '@angular/core';
import { RobotFigure, RobotHole, RobotPart } from './robots-art';
import type { Lying, RobotsFrame } from './robots-frame';
import { centerOf, robotLayout } from './robots-layout';
import { LAMP, MORNING, PART_COLORS, SKY, WALL, WOOD } from './robots-looks';
import { dayOf, shakesOf, stripeOf, sunOf, TALL, windowOf } from './robots-morning';
import { extentOf, outlineOf, poseCells } from './robots-parts';

/** The workshop without WebGL: the same robot at the same place, drawn flat. */
@Component({
  selector: 'app-robots-scene',
  imports: [RobotFigure, RobotHole, RobotPart],
  template: `
    @let f = frame();
    @let at = layout();
    <svg [attr.viewBox]="'0 0 ' + at.width + ' ' + at.height" aria-hidden="true">
      <rect [attr.width]="at.width" [attr.height]="at.height" [attr.fill]="wall.base" />
      @let sun = morning();
      <rect
        [attr.width]="at.width"
        [attr.height]="at.height"
        [attr.fill]="light"
        [attr.opacity]="sun.day * 0.8"
      />
      <path [attr.d]="beam()" fill="#fff3c0" [attr.opacity]="0.13 * (1 - sun.day * 0.85)" />
      <svg
        [attr.x]="sun.pane.x - sun.pane.size / 2"
        [attr.y]="sun.pane.y - (sun.pane.size * tall) / 2"
        [attr.width]="sun.pane.size"
        [attr.height]="sun.pane.size * tall"
        viewBox="0 0 100 114"
      >
        <rect width="100" height="114" [attr.fill]="sky.nightHigh" />
        <circle cx="70" cy="28" r="11" fill="#fff2bf" />
        <circle cx="75" cy="24" r="10" [attr.fill]="sky.nightHigh" />
        <path
          d="M22 19h.1M40 42h.1M52 14h.1M14 52h.1"
          stroke="#fff2bf"
          stroke-width="3.4"
          stroke-linecap="round"
        />
        <rect width="100" height="114" [attr.fill]="sky.dawnLow" [attr.opacity]="sun.up * 2.4" />
        <rect width="100" height="114" [attr.fill]="sky.dayHigh" [attr.opacity]="sun.up * 2 - 1" />
        <circle cx="52" [attr.cy]="124 - sun.up * 84" r="20" [attr.fill]="sky.sun" />
        <path d="M0 98L23 84L46 101L56 104L80 90L100 104V114H0z" [attr.fill]="sky.roof" />
        <path
          d="M3 3H97V111H3zM50 3V111M3 48H97"
          fill="none"
          [attr.stroke]="wood.light"
          stroke-width="6"
        />
      </svg>
      <rect
        [attr.y]="at.floor"
        [attr.width]="at.width"
        [attr.height]="at.height"
        [attr.fill]="wood.base"
      />
      <rect [attr.y]="at.floor" [attr.width]="at.width" height="7" [attr.fill]="wood.light" />
      <g [attr.transform]="stand()">
        @for (game of [f.game]; track game) {
          <g class="robot" [class.awake]="f.mood !== 'sleep'" [class.hic]="f.hiccups > 0">
            <g
              [appRobotFigure]="f.robot"
              [belly]="f.belly"
              [head]="at.head"
              [awake]="f.mood !== 'sleep'"
              [moves]="true"
            />
            <g [attr.transform]="corner()">
              <g [appRobotHole]="f.belly" />
              @if (f.corner; as cell) {
                <rect
                  class="glows"
                  [attr.x]="cell[0] + 0.06"
                  [attr.y]="cell[1] + 0.06"
                  width=".88"
                  height=".88"
                  rx=".18"
                  [attr.fill]="lamp"
                />
              }
              @for (one of f.lying; track one.piece) {
                <g [attr.transform]="middle(one)">
                  <g class="lies" [class.wrong]="f.wrong === one.piece">
                    <g [appRobotPart]="one.part" [pose]="one.pose" [rusty]="one.rusty" />
                  </g>
                </g>
              }
              @if (ghost(); as one) {
                <path
                  class="glows"
                  [attr.transform]="'translate(' + one.x + ' ' + one.y + ')'"
                  [attr.d]="one.path"
                  [attr.fill]="one.color"
                  stroke="#fff"
                  stroke-width=".06"
                />
              }
              @if (f.mood !== 'sleep') {
                <path class="lid" [attr.d]="lid()" fill="#dff6ff" fill-opacity=".16" />
                <path
                  class="lid"
                  [attr.d]="lid()"
                  fill="none"
                  stroke="#ffd257"
                  stroke-width=".14"
                />
              }
            </g>
            @if (f.mood === 'sleep') {
              <g class="snore" [attr.transform]="snore()">
                <path class="z one" d="M0 0h.36l-.36.44h.36" />
                <path class="z two" d="M.42-.6h.46l-.46.56h.46" />
                <path class="z three" d="M.9-1.400h.6l-.6.72h.6" />
              </g>
            }
          </g>
        }
      </g>
      <path [attr.d]="sun.stripe" [attr.fill]="sky.light" [attr.opacity]="sun.strength" />
      @if (clock(); as clock) {
        <g [attr.transform]="clock.at">
          <g [class.trembles]="clock.trembles" [class.rings]="clock.rings">
            <circle cx="0" cy="0" r=".95" fill="#f0506a" />
            <circle cx="0" cy="0" r=".74" fill="#fff8e8" />
            <path
              d="M-.62-.72l-.3-.1a.4.4 0 0 1 .5-.4z M.62-.72l.3-.1a.4.4 0 0 0-.5-.4z"
              fill="#ffd257"
            />
            <path
              d="M0 0v-.52"
              stroke="#e0405a"
              stroke-width=".12"
              stroke-linecap="round"
              [attr.transform]="'rotate(' + clock.angle + ')'"
            />
          </g>
        </g>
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
    .z {
      fill: none;
      stroke: #fff;
      stroke-width: 0.11;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    .glows {
      opacity: 0.62;
    }
    @media (prefers-reduced-motion: no-preference) {
      .robot {
        animation: rolls 0.7s ease-out both;
      }
      .robot.awake {
        animation: dances 0.55s ease-in-out 0.8s infinite alternate;
      }
      .lies {
        animation: lands 0.22s ease-out both;
      }
      .lies.wrong {
        animation: wobbles 0.4s ease-in-out infinite alternate;
      }
      .glows {
        animation: glows 0.8s ease-in-out infinite alternate;
      }
      .trembles {
        animation: trembles 0.09s linear infinite alternate;
      }
      .rings {
        animation: trembles 0.07s linear 26 alternate;
      }
      .lid {
        animation: lands 0.5s ease-out both;
      }
      .z {
        animation: snores 2.6s ease-in-out infinite;
      }
      .z.two {
        animation-delay: 0.4s;
      }
      .z.three {
        animation-delay: 0.8s;
      }
    }
    @keyframes rolls {
      from {
        transform: translateX(8px);
      }
    }
    @keyframes dances {
      from {
        transform: rotate(-3deg);
      }
      to {
        transform: rotate(3deg) translateY(-0.2px);
      }
    }
    @keyframes lands {
      from {
        transform: scale(1.3);
        opacity: 0;
      }
    }
    @keyframes wobbles {
      from {
        transform: rotate(-5deg);
      }
      to {
        transform: rotate(5deg);
      }
    }
    @keyframes trembles {
      from {
        transform: rotate(-5deg);
      }
      to {
        transform: rotate(5deg);
      }
    }
    @keyframes glows {
      from {
        opacity: 0.35;
      }
      to {
        opacity: 0.9;
      }
    }
    @keyframes snores {
      0%,
      100% {
        opacity: 0;
      }
      30%,
      70% {
        opacity: 1;
      }
    }
    :host-context(.calm-motion) .robot,
    :host-context(.calm-motion) .lies,
    :host-context(.calm-motion) .glows,
    :host-context(.calm-motion) .trembles,
    :host-context(.calm-motion) .rings,
    :host-context(.calm-motion) .lid,
    :host-context(.calm-motion) .z {
      animation: none;
    }
  `,
})
export class RobotsScene {
  readonly frame = input.required<RobotsFrame>();
  readonly timed = input(false);
  readonly width = input(0);
  readonly height = input(0);
  protected readonly wall = WALL;
  protected readonly wood = WOOD;
  protected readonly lamp = LAMP;
  protected readonly light = MORNING;
  protected readonly sky = SKY;
  protected readonly tall = TALL;

  protected readonly layout = computed(() =>
    robotLayout(this.width(), this.height(), this.frame().belly, { timed: this.timed() }),
  );
  protected readonly stand = computed(() => {
    const { x, y } = centerOf(this.layout(), this.frame().belly);
    return `translate(${x} ${y}) scale(${this.layout().cell})`;
  });
  protected readonly corner = computed(() => {
    const { width, height } = this.frame().belly;
    return `translate(${-width / 2} ${-height / 2})`;
  });
  protected readonly snore = computed(() => {
    const { height } = this.frame().belly;
    return `translate(1 ${-height / 2 - 0.42 - 1.5 * this.layout().head})`;
  });
  protected readonly lid = computed(() => outlineOf(this.frame().belly.cells, -0.07, 0.24));
  protected readonly beam = computed(() => {
    const { width, height } = this.layout();
    return `M${width * 0.62} 0h${width * 0.16}L${width} ${height}H${width * 0.1}z`;
  });
  /** The sun in the window, and the stripe of its light on the wall. */
  protected readonly morning = computed(() => {
    const at = this.layout();
    const { near, belly } = this.frame();
    const gone = near ?? 0;
    const { from, to, wide, strength } = stripeOf(at, belly, gone);
    const pane = windowOf(at, belly);
    const thin = pane.size * 0.15;
    return {
      pane,
      up: sunOf(gone),
      day: dayOf(gone),
      strength,
      stripe: `M${from.x} ${from.y - thin}L${to.x} ${to.y - wide / 2}V${to.y + wide / 2}L${from.x} ${from.y + thin}z`,
    };
  });
  protected readonly ghost = computed(() => {
    const { preview, hint } = this.frame();
    const one = preview ?? hint;
    if (!one) return null;
    const [x, y] = one.at;
    const color = preview ? '#ffffff' : PART_COLORS[one.part];
    return { x, y, color, path: outlineOf(poseCells(one.part, one.pose), 0.07, 0.18) };
  });
  protected readonly clock = computed(() => {
    const { near, mood } = this.frame();
    if (!this.timed() || mood === 'party') return null;
    const { height } = this.layout();
    const size = Math.min(26, height * 0.075);
    return {
      at: `translate(${size * 1.4} ${height - size * 1.2}) scale(${size})`,
      angle: (near ?? 0) * 360,
      trembles: near !== 1 && shakesOf(near ?? 0) > 0.25,
      rings: near === 1,
    };
  });
  protected middle({ part, pose, at }: Lying) {
    const { width, height } = extentOf(poseCells(part, pose));
    return `translate(${at[0] + width / 2} ${at[1] + height / 2})`;
  }
}
