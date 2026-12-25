import { Component, computed, input } from '@angular/core';
import { DigKat, DigNumbers, type KatMood } from './dig-art';
import type { DigFrame } from './dig-frame';
import { digLayout, RIM, squareSpot } from './dig-layout';
import { squaresOf } from './dig-lines';
import { DUNES, FLAG, SAND, SKY, STORM, SUN, WALL } from './dig-looks';
import { GLAZES } from './dig-pictures';

/** The dig without WebGL: the same wall at the same place, drawn flat. */
@Component({
  selector: 'app-dig-scene',
  imports: [DigKat, DigNumbers],
  template: `
    @let f = frame();
    @let at = layout();
    <svg [attr.viewBox]="'0 0 ' + at.width + ' ' + at.height" aria-hidden="true">
      <defs>
        <linearGradient id="dig-sky" x2="0" y2="1">
          <stop offset="0" [attr.stop-color]="sky.high" />
          <stop offset="1" [attr.stop-color]="sky.low" />
        </linearGradient>
      </defs>
      <rect [attr.width]="at.width" [attr.height]="at.height" fill="url(#dig-sky)" />
      <circle
        [attr.cx]="at.width * 0.86"
        [attr.cy]="at.height * 0.16"
        [attr.r]="at.height * 0.07"
        [attr.fill]="sun"
      />
      <path [attr.d]="pyramids()" [attr.fill]="dunes.near" />
      <path [attr.d]="dune()" [attr.fill]="dunes.far" />
      <rect
        [attr.y]="at.ground - 6"
        [attr.width]="at.width"
        [attr.height]="at.height"
        [attr.fill]="dunes.ground"
      />
      @if (storm(); as storm) {
        <g class="cloud" [style.transform]="'translateX(' + storm.x + 'px)'" [attr.fill]="brown">
          <circle cx="0" [attr.cy]="at.ground - 20" [attr.r]="storm.r" />
          <circle [attr.cx]="storm.r * 0.7" [attr.cy]="at.ground - storm.r" [attr.r]="storm.r" />
          <circle
            [attr.cx]="storm.r * 0.3"
            [attr.cy]="at.ground - storm.r * 1.9"
            [attr.r]="storm.r * 0.8"
          />
        </g>
      }
      <rect
        [attr.x]="block().x"
        [attr.y]="block().y"
        [attr.width]="block().w"
        [attr.height]="block().h"
        [attr.rx]="at.cell * 0.22"
        [attr.fill]="wall.stone"
        [attr.stroke]="wall.dark"
        stroke-width="3"
      />
      <rect
        [attr.x]="at.left"
        [attr.y]="at.top"
        [attr.width]="f.task.picture.width * at.cell"
        [attr.height]="f.task.picture.height * at.cell"
        [attr.fill]="wall.dark"
      />
      @for (game of [f.game]; track game) {
        @for (one of squares(); track one.n) {
          <g [attr.transform]="one.at">
            <rect
              x=".04"
              y=".04"
              width=".92"
              height=".92"
              rx=".14"
              [attr.fill]="one.stone ?? wall.bare"
            />
            @if (one.stone) {
              <path
                d="M.2.18h.4"
                stroke="#fff"
                stroke-width=".07"
                stroke-linecap="round"
                opacity=".6"
              />
            }
            <g class="sand" [class.gone]="!one.sand">
              <rect x=".02" y=".02" width=".96" height=".96" rx=".2" [attr.fill]="sand.base" />
              <path
                d="M.24.3h.02M.66.22h.02M.44.54h.02M.76.66h.02M.26.76h.02"
                [attr.stroke]="sand.dark"
                stroke-width=".09"
                stroke-linecap="round"
              />
            </g>
            @if (one.flag) {
              <g [class.wrong]="one.wrong">
                <path d="M.34.84V.18" stroke="#6b4420" stroke-width=".08" stroke-linecap="round" />
                <path d="M.36.18l.44.17-.44.19z" [attr.fill]="flag" />
              </g>
            }
            @if (one.glow; as glow) {
              <rect
                class="glows"
                x=".06"
                y=".06"
                width=".88"
                height=".88"
                rx=".18"
                fill="none"
                [attr.stroke]="glow"
                stroke-width=".12"
              />
            }
          </g>
        }
      }
      @for (kat of kats(); track $index) {
        <g [attr.transform]="kat.at">
          <g [appKat]="$index" [mood]="mood()" [moves]="true" />
        </g>
      }
    </svg>
    @if (numbers()) {
      <app-dig-numbers [at]="at" [clues]="f.task.clues" [read]="f.read" [line]="f.line" />
    }
  `,
  styles: `
    :host {
      position: relative;
      display: block;
      width: 100%;
      height: 100%;
    }
    svg {
      display: block;
      width: 100%;
      height: 100%;
    }
    app-dig-numbers {
      position: absolute;
      inset: 0;
    }
    .sand.gone {
      opacity: 0;
    }
    .glows {
      opacity: 0.9;
    }
    @media (prefers-reduced-motion: no-preference) {
      .sand {
        transition:
          opacity 0.35s ease-in,
          transform 0.35s ease-in;
      }
      .sand.gone {
        transform: translateY(0.5px);
      }
      .cloud {
        transition: transform 1s linear;
      }
      .glows {
        animation: glows 0.7s ease-in-out infinite alternate;
      }
      .wrong {
        animation: wobbles 0.3s ease-in-out infinite alternate;
        transform-origin: 0.34px 0.84px;
      }
    }
    @keyframes glows {
      from {
        opacity: 0.3;
      }
      to {
        opacity: 1;
      }
    }
    @keyframes wobbles {
      from {
        transform: rotate(-14deg);
      }
      to {
        transform: rotate(14deg);
      }
    }
    :host-context(.calm-motion) .sand,
    :host-context(.calm-motion) .cloud,
    :host-context(.calm-motion) .glows,
    :host-context(.calm-motion) .wrong {
      transition: none;
      animation: none;
    }
  `,
})
export class DigScene {
  readonly frame = input.required<DigFrame>();
  readonly timed = input(false);
  readonly width = input(0);
  readonly height = input(0);
  /** The game lays the numbers over the 3D world and this scene alike; the film needs its own. */
  readonly numbers = input(false);
  protected readonly sky = SKY;
  protected readonly sun = SUN;
  protected readonly dunes = DUNES;
  protected readonly wall = WALL;
  protected readonly sand = SAND;
  protected readonly flag = FLAG;
  protected readonly brown = STORM;

  protected readonly layout = computed(() =>
    digLayout(this.width(), this.height(), this.frame().task.clues, { timed: this.timed() }),
  );
  protected readonly block = computed(() => {
    const { left, top, cell, beside, above, ground } = this.layout();
    const y = top - (above + RIM) * cell;
    return {
      x: left - (beside + RIM) * cell,
      y,
      w: (this.frame().task.picture.width + beside + RIM * 2) * cell,
      h: ground - y,
    };
  });
  protected readonly squares = computed(() => {
    const { task, squares, mood, line, hint, wrong, cursor } = this.frame();
    const { picture, clues } = task;
    const at = this.layout();
    const looks = new Set(line ? squaresOf(clues, line) : []);
    return squares.map((square, n) => {
      const { x, y } = squareSpot(at, picture.width, n);
      const glaze = picture.squares[n];
      const stone = square === 'stone' ? glaze : mood === 'dig' ? null : (glaze ?? picture.ground);
      const covered = mood === 'dig' && (square === 'sand' || square === 'flag');
      const pointed = cursor === n && covered ? '#ffffff' : null;
      return {
        n,
        at: `translate(${x} ${y}) scale(${at.cell})`,
        stone: stone ? GLAZES[stone] : null,
        sand: covered,
        flag: square === 'flag' && mood === 'dig',
        wrong: wrong === n,
        glow:
          hint?.square === n
            ? hint.is === 'stone'
              ? '#2f7a3c'
              : FLAG
            : looks.has(n) && covered
              ? '#ffb300'
              : pointed,
      };
    });
  });
  protected readonly mood = computed<KatMood>(() => {
    const { mood, near } = this.frame();
    return mood !== 'dig' ? 'cheer' : (near ?? 0) > 0.86 ? 'duck' : 'watch';
  });
  protected readonly kats = computed(() => {
    const { stands, tall } = this.layout();
    return stands.map(({ x, y }) => ({ at: `translate(${x} ${y}) scale(${tall / 2.05})` }));
  });
  protected readonly storm = computed(() => {
    const { near, mood } = this.frame();
    if (near === null || mood !== 'dig') return null;
    const { width, height } = this.layout();
    const r = height * 0.24;
    return { r, x: width + r * 1.2 - near * (r * 1.2 + width * 0.6) };
  });
  protected readonly pyramids = computed(() => {
    const { width, ground, height } = this.layout();
    const big = height * 0.42;
    return `M${width * 0.02} ${ground}l${big * 0.72} ${-big * 0.8}l${big * 0.72} ${big * 0.8}zM${
      width * 0.74
    } ${ground}l${big * 0.42} ${-big * 0.5}l${big * 0.42} ${big * 0.5}z`;
  });
  protected readonly dune = computed(() => {
    const { width, ground, height } = this.layout();
    const up = height * 0.12;
    return `M0 ${ground}V${ground - up}Q${width * 0.25} ${ground - up * 2} ${width * 0.5} ${
      ground - up * 0.8
    }T${width} ${ground - up * 1.1}V${ground}z`;
  });
}
