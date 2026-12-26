import { Component, computed, input } from '@angular/core';
import { WashSock, WashWilma } from './wash-art';
import type { WashFrame } from './wash-frame';
import {
  barePegs,
  boardAt,
  layoutFor,
  lineAt,
  partyAt,
  placesOf,
  project,
  sagAt,
  signAt,
  spiderAt,
} from './wash-layout';
import { BANG, CHECK, CLASH, GOOD, INK, POST, ROPE, SOCK_BOX, SOCK_PATH } from './wash-looks';
import { cloudColor, stormAt, sunAt } from './wash-storm';

/** The garden without WebGL: the same socks at the same places, drawn flat. */
@Component({
  selector: 'app-wash-scene',
  imports: [WashSock, WashWilma],
  host: { '[style.--blow]': 'frame().cloud ?? 0' },
  template: `
    <svg class="back" [attr.viewBox]="'0 0 ' + at().width + ' ' + at().height" aria-hidden="true">
      <circle
        class="sun"
        [attr.cx]="sun().x"
        [attr.cy]="sun().y"
        [attr.r]="at().scale * 0.8"
        fill="#ffe680"
      />
      <path [attr.d]="land().far" fill="#a9dca0" />
      <path [attr.d]="land().near" fill="#8ccb7a" />
      <path [attr.d]="land().grass" fill="#6fb85c" />
      @for (post of posts(); track $index) {
        <path
          [attr.d]="post"
          fill="none"
          [attr.stroke]="wood"
          stroke-linecap="round"
          [attr.stroke-width]="at().scale * 0.17"
        />
      }
      <g class="storm">
        @for (puff of storm(); track $index) {
          <g [style.transform]="puff.place" [attr.fill]="puff.fill">
            <circle cx="-52" cy="0" r="32" />
            <circle cx="-12" cy="-16" r="44" />
            <circle cx="36" cy="-6" r="36" />
            <circle cx="70" cy="4" r="24" />
            <rect x="-77" y="0" width="164" height="32" rx="16" />
          </g>
        }
      </g>
      @if (frame().wet) {
        <path class="rain" [attr.d]="rain()" stroke="#2f86cc" stroke-linecap="round" />
      }
      @for (rope of ropes(); track $index) {
        <g [class.calls]="rope.calls" [class.bump]="rope.bump">
          @if (rope.glow) {
            <path
              [attr.d]="rope.path"
              fill="none"
              stroke="#fff27a"
              stroke-linecap="round"
              [attr.stroke-width]="at().scale * (rope.over ? 0.3 : 0.17)"
            />
          }
          <path
            [attr.d]="rope.path"
            fill="none"
            stroke="#7a6248"
            [attr.stroke-width]="at().scale * 0.07"
          />
          <path
            [attr.d]="rope.path"
            fill="none"
            [attr.stroke]="line"
            [attr.stroke-width]="at().scale * 0.045"
          />
          @if (rope.badge; as badge) {
            <g [attr.transform]="badge.place">
              <circle r="21" [attr.fill]="badge.fill" stroke="#fff" stroke-width="4" />
              <path
                [attr.d]="badge.mark"
                fill="none"
                stroke="#fff"
                stroke-width="6"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </g>
          }
        </g>
      }
      @for (peg of bare(); track $index) {
        <g [attr.transform]="peg">
          <path [attr.d]="outline" class="wanted" />
          <rect x="-9" y="-13" width="11" height="30" rx="3" fill="#d9a566" stroke="#7a4d2c" />
        </g>
      }
      @for (board of boards(); track $index) {
        <g [attr.transform]="board.place">
          <rect
            x="-34"
            y="-21"
            width="68"
            height="42"
            rx="9"
            fill="#fff3d6"
            stroke="#8a5a36"
            stroke-width="5"
          />
          <text text-anchor="middle" dominant-baseline="central" font-size="32" [attr.fill]="ink">
            +{{ board.step }}
          </text>
        </g>
      }
      @if (frame().step > 1) {
        <g [attr.transform]="sign()">
          <path d="M-20 26v40M20 26v40" [attr.stroke]="wood" stroke-width="8" />
          <rect
            x="-56"
            y="-30"
            width="112"
            height="60"
            rx="12"
            fill="#fff3d6"
            stroke="#8a5a36"
            stroke-width="6"
          />
          <text text-anchor="middle" dominant-baseline="central" font-size="40" [attr.fill]="ink">
            +{{ frame().step }}
          </text>
        </g>
      }
    </svg>
    @if (frame().mood !== 'party') {
      @for (one of socks(); track one.sock.id) {
        <div
          class="sock"
          [class.held]="one.held"
          [class.blown]="frame().mood === 'play' && !one.held && !one.sock.ice"
          [class.dry]="frame().mood === 'dry'"
          [style.--n]="$index"
          [style.width.px]="one.width"
          [style.translate]="one.place"
        >
          @if (one.lit) {
            <span class="glow"></span>
          }
          <app-wash-sock [sock]="one.sock" />
          <span class="peg" [class.good]="one.good"></span>
          @if (frame().wet) {
            <span class="drip"></span>
          }
        </div>
      }
    }
    @if (frame().wet) {
      <svg
        class="umbrella"
        viewBox="0 0 100 60"
        [style.width.px]="wilma().size * 0.95"
        [style.left.px]="wilma().x"
        [style.top.px]="wilma().y - wilma().size * 0.42"
        aria-hidden="true"
      >
        <path d="M50 26V60" stroke="#8a5a36" stroke-width="5" />
        <path
          d="M2 36Q8 4 50 4T98 36Q90 28 82 36 74 28 66 36 58 28 50 36 42 28 34 36 26 28 18 36 10 28 2 36z"
          fill="#ffd23f"
          stroke="#c98a10"
          stroke-width="2"
        />
        <path d="M34 36Q36 10 50 4 64 10 66 36 58 28 50 36 42 28 34 36z" fill="#e5486d" />
      </svg>
    }
    <app-wash-wilma
      class="wilma"
      [class.party]="frame().mood === 'party'"
      [pattern]="frame().mood === 'party' ? frame().pattern : undefined"
      [style.width.px]="wilma().size"
      [style.left.px]="wilma().x"
      [style.top.px]="wilma().y"
    />
  `,
  styles: `
    :host {
      position: relative;
      display: block;
      height: 100%;
      overflow: hidden;
      background: linear-gradient(#8fd3ff, #d8f2ff 60%, #eafbe0);
      color: var(--ink);
    }
    .back {
      display: block;
      width: 100%;
      height: 100%;
    }
    text {
      font-weight: 700;
    }
    .wanted {
      fill: #ffffff80;
      stroke: #35536b;
      stroke-dasharray: 9 7;
      stroke-width: 3;
    }
    .sock {
      position: absolute;
      top: 0;
      left: 0;
    }
    .held {
      z-index: 2;
      scale: 1.12;
      filter: drop-shadow(0 6px 5px #0005);
    }
    .glow {
      position: absolute;
      inset: -8% -10%;
      border-radius: 30%;
      background: #fff27a;
      box-shadow: 0 0 10px 6px #fff27a;
    }
    .sock app-wash-sock {
      position: relative;
      transform-origin: 45% 0;
    }
    .umbrella {
      position: absolute;
      translate: -50% -50%;
    }
    .rain {
      fill: none;
      stroke-width: 3;
    }
    .peg {
      position: absolute;
      top: -6%;
      left: 41%;
      width: 10%;
      height: 24%;
      border-radius: 3px;
      background: #d9a566;
      box-shadow: inset 0 0 0 1.5px #7a4d2c;
    }
    .peg.good {
      background: #3fbf6a;
      box-shadow: inset 0 0 0 1.5px #14602c;
    }
    .drip {
      position: absolute;
      top: 102%;
      left: 40%;
      width: 9%;
      height: 9%;
      border-radius: 50%;
      background: #4aa3e8;
    }
    .wilma {
      position: absolute;
      translate: -50% -50%;
    }
    @media (prefers-reduced-motion: no-preference) {
      .sock:not(.held) {
        transition: translate 0.3s ease-out;
      }
      .storm > g {
        transition: transform 1s linear;
      }
      .blown app-wash-sock {
        animation: flutter 0.9s calc(var(--n) * -0.23s) ease-in-out infinite alternate;
      }
      .calls {
        animation: call 1.4s ease-in-out infinite;
      }
      .bump {
        animation: shake 0.4s ease-in-out;
      }
      .dry app-wash-sock,
      .dry .peg {
        animation: dance 0.55s calc(var(--n) * 0.05s) ease-in-out 3;
      }
      .rain,
      .drip {
        animation: fall 0.7s linear infinite;
      }
      .party {
        animation: hop 0.7s ease-in-out infinite alternate;
      }
    }
    @keyframes call {
      50% {
        transform: translateY(3px);
      }
    }
    @keyframes flutter {
      from {
        transform: rotate(calc(var(--blow) * -3deg));
      }
      to {
        transform: rotate(calc(var(--blow) * -15deg));
      }
    }
    @keyframes shake {
      25% {
        transform: translateX(-5px);
      }
      75% {
        transform: translateX(5px);
      }
    }
    @keyframes dance {
      50% {
        transform: translateY(-14%) rotate(6deg);
      }
    }
    @keyframes fall {
      to {
        transform: translateY(12px);
        opacity: 0;
      }
    }
    @keyframes hop {
      from {
        transform: translateY(5%) rotate(-3deg);
      }
      to {
        transform: translateY(-5%) rotate(3deg);
      }
    }
    :host-context(.calm-motion) .sock,
    :host-context(.calm-motion) .storm > g {
      transition: none;
    }
    :host-context(.calm-motion) .calls,
    :host-context(.calm-motion) .bump,
    :host-context(.calm-motion) .blown app-wash-sock,
    :host-context(.calm-motion) .rain,
    :host-context(.calm-motion) .drip,
    :host-context(.calm-motion) .party,
    :host-context(.calm-motion) .dry app-wash-sock,
    :host-context(.calm-motion) .dry .peg {
      animation: none;
    }
  `,
})
export class WashScene {
  readonly frame = input.required<WashFrame>();
  readonly timed = input(false);
  readonly width = input(0);
  readonly height = input(0);

  protected readonly wood = POST;
  protected readonly line = ROPE;
  protected readonly ink = INK;
  protected readonly outline = SOCK_PATH;
  protected readonly at = computed(() =>
    layoutFor(this.width(), this.height(), this.frame().lines.length, { timed: this.timed() }),
  );
  private point(x: number, y: number) {
    return project(this.at(), x, y);
  }

  protected readonly land = computed(() => {
    const at = this.at();
    const { width: w, height: h, scale } = at;
    const grass = Math.min(h - 6, this.point(0, at.ground).y - scale * 0.3);
    const hill = (x: number, up: number) => `Q${w * x} ${grass - up * scale} `;
    return {
      sky: grass,
      far: `M0 ${h}V${grass - scale}${hill(0.2, 2.8)}${w * 0.45} ${grass - scale}${hill(0.75, 2.6)}${w} ${grass - scale * 1.2}V${h}z`,
      near: `M0 ${h}V${grass - scale * 0.2}${hill(0.42, 2.7)}${w * 0.65} ${grass - scale * 0.3}${hill(0.9, 1.5)}${w} ${grass - scale * 0.5}V${h}z`,
      grass: `M0 ${h}V${grass}Q${w / 2} ${grass - scale * 0.35} ${w} ${grass}V${h}z`,
    };
  });
  protected readonly posts = computed(() => {
    const at = this.at();
    return Array.from({ length: at.cols }, (_, col) => lineAt(at, col * at.rows))
      .flatMap(({ left, right }) => [left + 0.12, right - 0.08])
      .map((x) => {
        const [from, to] = [this.point(x, at.top + 0.22), this.point(x, at.ground - 0.12)];
        return `M${from.x} ${from.y}L${to.x} ${to.y}`;
      });
  });
  protected readonly ropes = computed(() => {
    const at = this.at();
    const { lines, states, held, over, calls, bump } = this.frame();
    return lines.map((_, line) => {
      const { left, right, y } = lineAt(at, line);
      const points = Array.from({ length: 13 }, (__, n) => {
        const x = left + 0.12 + ((right - left - 0.2) * n) / 12;
        const { x: px, y: py } = this.point(x, y - sagAt(at, line, x));
        return `${px.toFixed(1)} ${py.toFixed(1)}`;
      });
      const state = states[line];
      const sign = this.point(left + 0.42, y - 0.04);
      return {
        path: 'M' + points.join('L'),
        over: over === line,
        glow: !!held && (over === line || over === null),
        calls: calls.includes(line),
        bump: bump === line,
        badge:
          state === 'good' || state === 'clash'
            ? {
                place: `translate(${sign.x} ${sign.y}) scale(${at.scale * 0.0092})`,
                fill: state === 'good' ? GOOD : CLASH,
                mark: state === 'good' ? CHECK : BANG,
              }
            : null,
      };
    });
  });
  protected readonly socks = computed(() => {
    const at = this.at();
    const frame = this.frame();
    const width = (at.scale * SOCK_BOX.width) / 100;
    return placesOf(at, frame).map(({ sock, line, x, y, held, lit }) => {
      const peg = this.point(x, y);
      const left = peg.x + (at.scale * SOCK_BOX.x) / 100;
      return {
        sock,
        held,
        lit,
        good: frame.states[line] === 'good',
        width,
        place: `${left}px ${peg.y + (at.scale * SOCK_BOX.y) / 100}px`,
      };
    });
  });
  protected readonly bare = computed(() => {
    const at = this.at();
    if (this.frame().mood === 'party') return [];
    return barePegs(at, this.frame()).map(({ x, y }) => {
      const peg = this.point(x, y);
      return `translate(${peg.x} ${peg.y}) scale(${at.scale / 100})`;
    });
  });
  protected readonly boards = computed(() => {
    const at = this.at();
    return (this.frame().steps ?? []).map((step, line) => {
      const place = boardAt(at, line);
      const { x, y } = this.point(place.x, place.y);
      return { step, place: `translate(${x} ${y}) scale(${at.scale / 100})` };
    });
  });
  protected readonly sign = computed(() => {
    const at = this.at();
    const place = signAt(at);
    const { x, y } = this.point(place.x, place.y);
    return `translate(${x} ${y}) scale(${at.scale * 0.0094})`;
  });
  protected readonly sun = computed(() => {
    const { x, y } = sunAt(this.at());
    return this.point(x, y);
  });
  /** The clouds that bring the rain. */
  protected readonly storm = computed(() => {
    const at = this.at();
    const gone = this.frame().cloud ?? 0;
    return stormAt(at, gone).map((puff, n) => {
      const { x, y } = this.point(puff.x, puff.y);
      return {
        // Lighter and darker ones, so that they stay clouds and become no wall.
        fill: cloudColor(gone * (1 - (n % 3) * 0.16)),
        place: `translate(${x}px, ${y}px) scale(${(at.scale * puff.size) / 118})`,
      };
    });
  });
  protected readonly rain = computed(() => {
    const { width, height } = this.at();
    return Array.from({ length: 40 }, (_, n) => {
      const x = ((n * 0.618) % 1) * width;
      const y = (0.12 + ((n * 0.377) % 1) * 0.8) * height;
      return `M${x.toFixed(1)} ${y.toFixed(1)}l-5 14`;
    }).join('');
  });
  protected readonly wilma = computed(() => {
    const at = this.at();
    if (this.frame().mood === 'party') {
      const { x, y, size } = partyAt(at);
      return { ...this.point(x, y), size: size * at.scale };
    }
    const place = spiderAt(at);
    return { ...this.point(place.x, place.y), size: at.scale * 1.15 };
  });
}
