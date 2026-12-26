import { Component, computed, input } from '@angular/core';
import { JamButterfly } from './jam-art';
import { flowersOf, type JamFrame, shownAt } from './jam-frame';
import {
  alongWay,
  ballsOf,
  berryAt,
  cellAt,
  cocoonAt,
  flowerAt,
  headsOn,
  layoutFor,
  lengthOf,
  middleOf,
  project,
} from './jam-layout';
import { isBird } from './jam-leaf';
import { BERRY_RED, CHAIN, colorOf, leafLine, PINK, TEAL, veinsOf } from './jam-looks';

import { bitesOf, snailWay } from './jam-snail-way';

/** The leaf without WebGL: the same caterpillars at the same places, drawn flat. */
@Component({
  selector: 'app-jam-scene',
  imports: [JamButterfly],
  template: `
    <svg [attr.viewBox]="'0 0 ' + at().width + ' ' + at().height" aria-hidden="true">
      <g fill="none" stroke-linecap="round">
        <path [attr.d]="branch()" stroke="#5f3a20" [attr.stroke-width]="at().scale * 0.34" />
        <path [attr.d]="branch()" stroke="#9a6a40" [attr.stroke-width]="at().scale * 0.22" />
      </g>
      <polygon
        [attr.points]="leaf()"
        fill="#7cc552"
        stroke="#3f8a30"
        stroke-linejoin="round"
        [attr.stroke-width]="at().scale * 0.07"
      />
      @for (vein of veins(); track $index) {
        <line
          [attr.x1]="vein.from.x"
          [attr.y1]="vein.from.y"
          [attr.x2]="vein.to.x"
          [attr.y2]="vein.to.y"
          stroke="#5fae40"
          stroke-linecap="round"
          [attr.stroke-width]="at().scale * 0.08"
        />
      }
      @for (cell of cells(); track $index) {
        <rect
          [attr.x]="cell.x"
          [attr.y]="cell.y"
          [attr.width]="cell.w"
          [attr.height]="cell.h"
          [attr.rx]="cell.w * 0.22"
          fill="#a9e07a"
          [attr.opacity]="0.75"
        />
      }
      @if (snailAt(); as crawls) {
        <path
          [attr.d]="crawls.way"
          fill="none"
          stroke="#f2feff"
          stroke-linecap="round"
          stroke-linejoin="round"
          [attr.stroke-width]="at().scale * 0.16"
          pathLength="100"
          class="silver"
          [style.stroke-dasharray]="crawls.gone * 100 + ' 200'"
        />
      }
      @if (frame().bitten) {
        @for (bite of bites(); track $index) {
          <ellipse
            [attr.cx]="bite.x"
            [attr.cy]="bite.y"
            [attr.rx]="bite.r"
            [attr.ry]="bite.r * 0.87"
            fill="#2f7a4c"
          />
        }
      }
      @if (snailAt(); as crawls) {
        <g class="snail" [style.transform]="crawls.place">
          <path
            d="M-58 8Q-20-14 30-10L44-34Q66-44 66-24 62 8 40 12L-50 14Z"
            fill="#f4c98a"
            stroke="#8a5a36"
            stroke-width="4"
            stroke-linejoin="round"
          />
          <path
            d="M50-36l-6-22M60-36l8-22"
            fill="none"
            stroke="#8a5a36"
            stroke-width="5"
            stroke-linecap="round"
          />
          <circle cx="44" cy="-62" r="6" fill="#1d1a33" />
          <circle cx="70" cy="-62" r="6" fill="#1d1a33" />
          <circle cx="-8" cy="-34" r="34" fill="#c9708f" stroke="#8a3f60" stroke-width="4" />
          <path
            d="M-8-34q10-8 12 4 0 16-18 14-18-6-14-24 8-18 28-14"
            fill="none"
            stroke="#8a3f60"
            stroke-width="6"
            stroke-linecap="round"
          />
        </g>
      }
      @for (flower of flowers(); track flower.id) {
        <g [attr.transform]="flower.transform">
          @for (turn of [0, 72, 144, 216, 288]; track turn) {
            <ellipse
              cy="-30"
              rx="19"
              ry="25"
              [attr.fill]="flower.color"
              stroke="#fff"
              stroke-width="4"
              [attr.transform]="'rotate(' + turn + ')'"
            />
          }
          <circle r="17" fill="#ffe14d" stroke="#c98a12" stroke-width="4" />
        </g>
      }
      @for (drop of drops(); track $index) {
        <g [attr.transform]="drop.transform">
          <circle r="38" fill="#7fd4ff" stroke="#2f8fd0" stroke-width="5" />
          <path d="M-20-12q8-16 24-14" fill="none" stroke="#fff" stroke-width="8" />
        </g>
      }
      @if (berry(); as berry) {
        <g [attr.transform]="berry.transform">
          <path
            d="M0 36Q-34 14-32-10-28-26 0-24 28-26 32-10 34 14 0 36z"
            [attr.fill]="berryRed"
            stroke="#fff"
            stroke-width="4"
          />
          <path d="M-22-22l10-12 6 8 6-14 6 14 6-8 10 12-22 8z" fill="#3f8a30" />
          <path
            d="M-14-6v4M0-4v4M14-6v4M-8 8v4M8 8v4M0 20v4"
            stroke="#ffe9a0"
            stroke-width="5"
            stroke-linecap="round"
          />
        </g>
      }
      @for (cocoon of cocoons(); track $index) {
        <g [attr.transform]="cocoon.transform">
          <ellipse rx="24" ry="38" [attr.fill]="cocoon.color" stroke="#fff" stroke-width="5" />
          <path
            d="M-22-14q22 12 44 0M-24 2q24 13 48 0M-21 18q21 11 42 0"
            fill="none"
            stroke="#fff"
            stroke-width="5"
          />
        </g>
      }
      @if (bird(); as bird) {
        <g
          class="one"
          [class.held]="bird.held && frame().mood === 'play'"
          [style.transform]="bird.place"
        >
          <g [class.calls]="bird.calls">
            <g [attr.transform]="bird.size">
              @if (bird.lit) {
                <circle r="52" fill="#fff27a" />
              }
              <path
                d="M-26 26l-14 10M-34 6h-14M26 26l14 10M34 6h14"
                stroke="#1d1a33"
                stroke-width="6"
                stroke-linecap="round"
              />
              <circle cy="6" r="36" [attr.fill]="bird.color" stroke="#1d1a33" stroke-width="5" />
              <path d="M0-28v70" stroke="#1d1a33" stroke-width="4" />
              <circle cx="-17" cy="-2" r="7" fill="#1d1a33" />
              <circle cx="17" cy="-2" r="7" fill="#1d1a33" />
              <circle cx="-14" cy="22" r="7" fill="#1d1a33" />
              <circle cx="14" cy="22" r="7" fill="#1d1a33" />
              <path d="M-27-18a30 24 0 0 1 54 0 40 22 0 0 1-54 0z" fill="#1d1a33" />
              <circle cx="-11" cy="-24" r="8" fill="#fff" />
              <circle cx="11" cy="-24" r="8" fill="#fff" />
              <circle cx="-10" cy="-23" r="4" fill="#1d1a33" />
              <circle cx="10" cy="-23" r="4" fill="#1d1a33" />
            </g>
          </g>
        </g>
      }
      @for (one of crawlers(); track one.id) {
        <g
          class="one"
          [class.held]="one.held && frame().mood === 'play'"
          [style.transform]="one.place"
        >
          <g [class.calls]="one.calls">
            @if (one.lit) {
              <path
                [attr.d]="one.spine"
                fill="none"
                stroke="#fff27a"
                stroke-linecap="round"
                [attr.stroke-width]="one.r * 2.7"
              />
            }
            <path
              [attr.d]="one.spine"
              fill="none"
              stroke="#3a2a3a"
              stroke-linecap="round"
              [attr.stroke-width]="one.r * 2.18"
            />
            @for (ball of one.balls; track $index) {
              <circle
                [attr.cx]="ball.x"
                [attr.cy]="ball.y"
                [attr.r]="one.r"
                [attr.fill]="one.color"
                [attr.fill-opacity]="$odd ? 0.82 : 1"
              />
            }
            <g [attr.transform]="one.face">
              <circle r="50" [attr.fill]="one.color" stroke="#3a2a3a" stroke-width="5" />
              <path
                d="M-16-46q-6-22-22-26M16-46q6-22 22-26"
                fill="none"
                stroke="#3a2a3a"
                stroke-width="6"
                stroke-linecap="round"
              />
              <circle cx="-18" cy="-4" r="14" fill="#fff" />
              <circle cx="18" cy="-4" r="14" fill="#fff" />
              <circle cx="-16" cy="-2" r="7.500" fill="#1d1a33" />
              <circle cx="16" cy="-2" r="7.500" fill="#1d1a33" />
              <path
                d="M-14 20q14 14 28 0"
                fill="none"
                stroke="#1d1a33"
                stroke-width="5"
                stroke-linecap="round"
              />
            </g>
          </g>
        </g>
      }
      @for (daisy of chain(); track $index) {
        <g [attr.transform]="daisy">
          <circle r="11" fill="#fff" stroke="#5a8a3a" stroke-width="2.500" />
          <circle r="5" fill="#ffd23e" />
        </g>
      }
    </svg>
    @for (fly of flies(); track $index) {
      <app-jam-butterfly
        class="fly"
        [kind]="frame().fly"
        [style.left.px]="fly.x"
        [style.top.px]="fly.y"
        [style.width.px]="fly.size"
        [style.--n]="$index"
      />
    }
  `,
  styles: `
    :host {
      position: relative;
      display: block;
      height: 100%;
      overflow: hidden;
      background: linear-gradient(#5fb070, #2f7a4c 65%, #1f5f40);
    }
    svg {
      display: block;
      width: 100%;
      height: 100%;
    }
    .fly {
      position: absolute;
    }
    @media (prefers-reduced-motion: no-preference) {
      .one:not(.held) {
        transition: transform 0.35s ease-out;
      }
      /* The clock ticks four times a second. */
      .snail {
        transition: transform 0.26s linear;
      }
      .silver {
        transition: stroke-dasharray 0.26s linear;
      }
      .calls {
        animation: call 1.4s ease-in-out infinite;
      }
      .fly {
        animation: fly-off 3.2s calc(var(--n) * 0.18s) ease-in both;
      }
    }
    @keyframes call {
      70% {
        transform: none;
      }
      80% {
        transform: translate(3px, 1px);
      }
      90% {
        transform: translate(-3px, -1px);
      }
    }
    @keyframes fly-off {
      0% {
        transform: scale(0.1);
      }
      25% {
        transform: scale(1);
      }
      100% {
        transform: translate(-60px, -340px) rotate(-14deg);
      }
    }
    :host-context(.calm-motion) .one,
    :host-context(.calm-motion) .snail,
    :host-context(.calm-motion) .silver {
      transition: none;
    }
    :host-context(.calm-motion) .calls,
    :host-context(.calm-motion) .fly {
      animation: none;
    }
  `,
})
export class JamScene {
  readonly frame = input.required<JamFrame>();
  readonly timed = input(false);
  /** How much of the snail's time is gone; null while no clock runs. */
  readonly snail = input<number | null>(null);
  readonly width = input(0);
  readonly height = input(0);

  protected readonly at = computed(() => {
    const { start } = this.frame();
    return layoutFor(this.width(), this.height(), start, {
      timed: this.timed(),
      duo: flowersOf(start).length > 1,
      berry: start.berry,
    });
  });
  protected readonly berryRed = BERRY_RED;
  protected readonly berry = computed(() => {
    const { start, leaf } = this.frame();
    const rosa = flowersOf(start).find(({ id }) => id === 'A');
    if (!leaf.berry || !rosa) return null;
    const { x, z } = berryAt(start, rosa);
    const at = this.point(x, z, 0.1);
    return { transform: `translate(${at.x} ${at.y}) scale(${this.at().scale * 0.009})` };
  });
  private point(x: number, z: number, y = 0) {
    return project(this.at(), x, y, z);
  }
  protected readonly leaf = computed(() =>
    leafLine(this.frame().start)
      .map(([x, z]) => {
        const at = this.point(x, z);
        return `${at.x.toFixed(1)},${at.y.toFixed(1)}`;
      })
      .join(' '),
  );
  protected readonly veins = computed(() =>
    veinsOf(this.frame().start).map(([x, z, tx, tz]) => ({
      from: this.point(x, z),
      to: this.point(tx, tz),
    })),
  );
  protected readonly cells = computed(() => {
    const grid = this.frame().start;
    return Array.from({ length: grid.cols * grid.rows }, (_, cell) => {
      const { x, z } = cellAt(grid, cell);
      const a = this.point(x - 0.45, z - 0.45);
      const b = this.point(x + 0.45, z + 0.45);
      return { x: a.x, y: a.y, w: b.x - a.x, h: b.y - a.y };
    });
  });
  /** The snail on the edge of the leaf, and its trail so far. */
  protected readonly snailAt = computed(() => {
    const { bitten, start } = this.frame();
    const gone = bitten ? 1 : this.snail();
    if (gone === null) return null;
    const spots = snailWay(start);
    const { x, z, dx, dz } = alongWay(spots, gone * lengthOf(spots));
    const at = this.point(x - dz * 0.12, z + dx * 0.12);
    const k = this.at().scale * 0.0075;
    // Up the right side its shell is on the outside.
    const [turn, flip] = dz < -0.7 ? [-90, -1] : [0, 1];
    return {
      gone,
      way: 'M' + spots.map((one) => this.point(one.x, one.z)).map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('L'), // prettier-ignore
      place: `translate(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px) rotate(${turn}deg) scale(${k}, ${k * flip})`,
    };
  });
  protected readonly bites = computed(() =>
    bitesOf(this.frame().start).map(([x, z, r]) => ({
      ...this.point(x, z),
      r: r * this.at().scale,
    })),
  );
  /** Along the right side, and behind the leaf where Benno leaves. */
  protected readonly branch = computed(() => {
    const { start } = this.frame();
    const flowers = flowersOf(start);
    const { x } = cocoonAt(start, 0, 2);
    const back = -start.rows / 2 - 0.9;
    const points = [
      ...(flowers.length > 1 ? [this.point(-start.cols / 2 - 3, back - 0.2)] : []),
      this.point(x, flowers.length > 1 ? back : back - 4),
      this.point(x, start.rows / 2 + 4),
    ];
    return 'M' + points.map((one) => `${one.x.toFixed(1)} ${one.y.toFixed(1)}`).join('L');
  });
  protected readonly flowers = computed(() => {
    const { start, out } = this.frame();
    return flowersOf(start)
      .filter(({ id }) => !out.includes(id))
      .map((one) => {
        const spot = flowerAt(start, one);
        const { x, y } = this.point(spot.x, spot.z, 0.15);
        const k = this.at().scale * 0.0085;
        return {
          id: one.id,
          color: colorOf(one.id),
          transform: `translate(${x} ${y}) scale(${k})`,
        };
      });
  });
  protected readonly drops = computed(() => {
    const { start } = this.frame();
    return start.drops.map((cell) => {
      const { x, z } = cellAt(start, cell);
      const at = this.point(x, z, 0.1);
      return { transform: `translate(${at.x} ${at.y}) scale(${this.at().scale * 0.01})` };
    });
  });
  protected readonly cocoons = computed(() => {
    const { cocoons, out, start, total, mood } = this.frame();
    if (mood === 'hatch') return [];
    return [...cocoons, ...out].map((id, n) => {
      const spot = cocoonAt(start, n, total);
      const at = this.point(spot.x, spot.z, 0.3);
      return {
        color: id === 'A' ? PINK : TEAL,
        transform: `translate(${at.x} ${at.y}) scale(${this.at().scale * 0.0092})`,
      };
    });
  });
  protected readonly crawlers = computed(() => {
    const { leaf, held, lit, calls } = this.frame();
    const { scale, grid } = this.at();
    const long = leaf.crawlers.filter((one) => !isBird(one));
    return long.map((one) => {
      const { x, z } = middleOf(grid, shownAt(this.frame(), one));
      const middle = this.point(x, z);
      const { count, gap } = ballsOf(one);
      const balls = Array.from({ length: count }, (_, n) => {
        const off = (n - (count - 1) / 2) * gap;
        const ball = this.point(
          x + (one.lie === 'across' ? off : 0),
          z + (one.lie === 'across' ? 0 : off),
        );
        // Drawn around its middle, which the group brings to its place, so that it can slide.
        return { x: ball.x - middle.x, y: ball.y - middle.y };
      });
      const head = balls[headsOn(one) > 0 ? count - 1 : 0]!;
      return {
        id: one.id,
        place: `translate(${middle.x}px, ${middle.y}px)`,
        color: colorOf(one.id),
        r: scale * 0.29,
        balls,
        spine: `M${balls[0]!.x} ${balls[0]!.y}L${balls.at(-1)!.x} ${balls.at(-1)!.y}`,
        face: `translate(${head.x} ${head.y - scale * 0.06}) scale(${scale * 0.0072})`,
        lit: lit.includes(one.id),
        calls: calls.includes(one.id),
        held: held?.id === one.id,
      };
    });
  });
  protected readonly bird = computed(() => {
    const { leaf, held, lit, calls } = this.frame();
    const one = leaf.crawlers.find(isBird);
    if (!one) return null;
    const { x, z } = middleOf(this.at().grid, shownAt(this.frame(), one));
    const at = this.point(x, z, 0.1);
    return {
      place: `translate(${at.x}px, ${at.y}px)`,
      size: `scale(${this.at().scale * 0.0092})`,
      color: colorOf(one.id),
      lit: lit.includes(one.id),
      calls: calls.includes(one.id),
      held: held?.id === one.id,
    };
  });
  /** The daisies between the two friends. */
  protected readonly chain = computed(() => {
    const { leaf } = this.frame();
    const [a, b] = ['s', 't'].map((id) => leaf.crawlers.find((one) => one.id === id));
    if (!a || !b) return [];
    const { grid, scale } = this.at();
    const from = middleOf(grid, shownAt(this.frame(), a));
    const to = middleOf(grid, shownAt(this.frame(), b));
    return CHAIN.map(([k, up]) => {
      const at = this.point(from.x + (to.x - from.x) * k, from.z + (to.z - from.z) * k, up - 0.4);
      return `translate(${at.x} ${at.y}) scale(${scale * 0.0088})`;
    });
  });
  protected readonly flies = computed(() => {
    const { cocoons, out, start, total, mood } = this.frame();
    if (mood !== 'hatch') return [];
    const size = Math.min(130, this.at().scale * 1.7);
    return [...cocoons, ...out].map((_, n) => {
      const spot = cocoonAt(start, n, total);
      const at = this.point(spot.x, spot.z, 0.3);
      return { size, x: at.x - size * 0.7, y: at.y - size * 0.5 };
    });
  });
}
