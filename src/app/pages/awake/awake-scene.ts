import { Component, computed, input } from '@angular/core';
import { AwakeFlora, AwakeResident } from './awake-art';
import type { AwakeFrame } from './awake-frame';
import {
  chimneyAt,
  EAVES,
  faceSize,
  floraAt,
  FOUND_SIZE,
  layoutFor,
  LEAN,
  openingOf,
  project,
  readsAt,
  skyAt,
  WALL,
  windowAt,
} from './awake-layout';
import {
  CURTAIN,
  CURTAIN_FOLD,
  DARK,
  FRAME,
  INK,
  LIGHT,
  LOWER,
  ODD_MOON,
  ROOF,
  TRUE_MOON,
  UPPER,
  wallOf,
} from './awake-looks';

/** The house without WebGL: the same windows at the same places, drawn flat. */
@Component({
  selector: 'app-awake-scene',
  imports: [AwakeFlora, AwakeResident],
  template: `
    <svg class="back" [attr.viewBox]="'0 0 ' + at().width + ' ' + at().height" aria-hidden="true">
      @for (star of stars(); track $index) {
        <circle [attr.cx]="star.x" [attr.cy]="star.y" [attr.r]="star.r" fill="#fff6c8" />
      }
      @if (frame().upsideDown === null) {
        <circle
          [attr.cx]="sky().moon.x"
          [attr.cy]="sky().moon.y"
          [attr.r]="at().scale * 0.45"
          fill="#fff3c0"
        />
      }
      <path [attr.d]="land().hill" fill="#2c4a5e" />
      <path [attr.d]="land().grass" fill="#2f6b52" />
      <path [attr.d]="house().chimney" fill="#a85a4a" [attr.stroke]="ink" stroke-width="2" />
      <path [attr.d]="house().wall" [attr.fill]="wall()" [attr.stroke]="ink" stroke-width="2.500" />
      <path
        [attr.d]="house().roof"
        [attr.fill]="roof"
        [attr.stroke]="ink"
        stroke-width="2.500"
        stroke-linejoin="round"
      />
      @if (faceMoon(); as moon) {
        <g
          class="face-moon"
          [attr.transform]="moon.place"
          [attr.stroke]="ink"
          stroke-linecap="round"
        >
          <circle r="30" [attr.fill]="moon.fill" stroke-width="3" />
          <path d="M-13-6v1M13-6v1" stroke-width="8" />
          <path d="M-11 9q11 11 22 0" fill="none" stroke-width="4" />
        </g>
      }
      @for (one of windows(); track one.id) {
        <g class="window" [class.out]="!one.lit" [class.no]="one.no" [class.glows]="one.found">
          <rect
            [attr.x]="one.x"
            [attr.y]="one.y"
            [attr.width]="one.w"
            [attr.height]="one.h"
            [attr.rx]="one.r"
            [attr.fill]="one.fill"
            [attr.stroke]="one.found ? '#fff' : frameColor"
            [attr.stroke-width]="one.edge"
          />
          @if (!one.lit) {
            <path [attr.d]="one.curtain" [attr.fill]="curtain" />
            <path [attr.d]="one.folds" [attr.stroke]="fold" [attr.stroke-width]="one.edge * 0.7" />
          }
          @if (one.plate; as plate) {
            <rect
              [attr.x]="plate.x"
              [attr.y]="plate.y"
              [attr.width]="plate.w"
              [attr.height]="plate.h"
              [attr.rx]="plate.h * 0.3"
              [attr.fill]="one.lit ? '#fffaf0' : '#a9aed2'"
              [attr.stroke]="ink"
              stroke-width="1.500"
            />
          }
          @if (one.text; as text) {
            <text
              text-anchor="middle"
              dominant-baseline="central"
              [attr.x]="text.x"
              [attr.y]="text.y"
              [attr.font-size]="text.size"
              [attr.fill]="one.lit || one.plate ? ink : '#e3e6ff'"
            >
              {{ one.n }}
            </text>
          }
        </g>
      }
    </svg>
    @for (one of faces(); track one.id) {
      <div
        class="face"
        [class.no]="one.no"
        [style.left.px]="one.x"
        [style.top.px]="one.y"
        [style.width.px]="one.w"
        [style.height.px]="one.h"
      >
        <app-awake-resident [who]="one.who" [style.width.px]="one.size" />
      </div>
    }
    @if (frame().mood !== 'play') {
      @for (z of sleeping(); track $index) {
        <span class="z" [style.left.px]="z.x" [style.top.px]="z.y" [style.--n]="$index">z</span>
      }
    }
    <app-awake-flora
      class="flora"
      [story]="frame().mood === 'play' ? undefined : frame().story"
      [style.width.px]="flora().size"
      [style.translate]="flora().place"
    />
  `,
  styles: `
    :host {
      position: relative;
      display: block;
      height: 100%;
      overflow: hidden;
      background: linear-gradient(#1a1f4d, #3c3f85 60%, #6a5aa0);
      color: var(--ink);
    }
    .back {
      display: block;
      width: 100%;
      height: 100%;
    }
    :host(.odd) {
      background: linear-gradient(#3a1a4d, #7a3f85 60%, #a05a90);
    }
    text {
      font-weight: 700;
      font-variant-numeric: tabular-nums;
    }
    .face {
      position: absolute;
      display: grid;
      align-items: end;
      justify-items: center;
      overflow: hidden;
      border-radius: 6px;
    }
    .face app-awake-resident {
      translate: 0 7%;
    }
    .glows {
      filter: drop-shadow(0 0 8px #ffe680);
    }
    .z {
      position: absolute;
      color: #e3e6ff;
      font-size: 20px;
      font-weight: 700;
    }
    .flora {
      position: absolute;
      top: 0;
      left: 0;
    }
    @media (prefers-reduced-motion: no-preference) {
      .flora {
        transition: translate 0.7s ease-in-out;
      }
      .no {
        animation: shake 0.45s ease-in-out;
      }
      .z {
        animation: rise 2s calc(var(--n) * 0.23s) ease-in-out infinite;
      }
    }
    @keyframes shake {
      25% {
        transform: translateX(-4px);
      }
      75% {
        transform: translateX(4px);
      }
    }
    @keyframes rise {
      from {
        opacity: 0;
      }
      50% {
        opacity: 1;
      }
      to {
        opacity: 0;
        transform: translate(8px, -18px);
      }
    }
    :host-context(.calm-motion) .flora {
      transition: none;
    }
    :host-context(.calm-motion) .no,
    :host-context(.calm-motion) .z {
      animation: none;
    }
  `,
  host: { '[class.odd]': 'frame().upsideDown' },
})
export class AwakeScene {
  readonly frame = input.required<AwakeFrame>();
  readonly timed = input(false);
  readonly width = input(0);
  readonly height = input(0);

  protected readonly ink = INK;
  protected readonly roof = ROOF;
  protected readonly frameColor = FRAME;
  protected readonly curtain = CURTAIN;
  protected readonly fold = CURTAIN_FOLD;
  protected readonly wall = computed(() => wallOf(this.frame().game));
  protected readonly at = computed(() =>
    layoutFor(this.width(), this.height(), this.frame(), { timed: this.timed() }),
  );
  private point(x: number, y: number) {
    return project(this.at(), x, y);
  }
  private shape(points: readonly (readonly [number, number])[]) {
    const line = points.map(([x, y]) => {
      const at = this.point(x, y);
      return `${at.x.toFixed(1)} ${at.y.toFixed(1)}`;
    });
    return `M${line.join('L')}z`;
  }

  protected readonly stars = computed(() => {
    const { width, height } = this.at();
    return Array.from({ length: 26 }, (_, n) => ({
      x: ((n * 0.618) % 1) * width,
      y: ((n * 0.377) % 1) * height * 0.7,
      r: 0.8 + (n % 3) * 0.5,
    }));
  });
  protected readonly sky = computed(() => {
    const { moon } = skyAt(this.at(), this.frame().dawn ?? 0);
    return { moon: this.point(moon.x, moon.y) };
  });
  /** It hangs before the chimney, and stands on its head when yes means no. */
  protected readonly faceMoon = computed(() => {
    const { upsideDown } = this.frame();
    if (upsideDown === null) return null;
    const at = this.at();
    const chimney = chimneyAt(at);
    const { x, y } = this.point(chimney.x, chimney.y + 0.04);
    return {
      place: `translate(${x} ${y}) scale(${(at.scale * 0.36) / 30})${upsideDown ? ' rotate(180)' : ''}`,
      fill: upsideDown ? ODD_MOON : TRUE_MOON,
    };
  });
  protected readonly land = computed(() => {
    const { width: w, height: h, ground, scale } = this.at();
    const y = Math.min(h - 4, this.point(0, ground).y);
    return {
      hill: `M0 ${h}V${y - scale * 0.9}Q${w * 0.25} ${y - scale * 2} ${w * 0.55} ${y - scale * 0.8}T${w} ${y - scale * 1.1}V${h}z`,
      grass: `M0 ${h}V${y - scale * 0.12}Q${w / 2} ${y - scale * 0.3} ${w} ${y - scale * 0.12}V${h}z`,
    };
  });
  protected readonly house = computed(() => {
    const at = this.at();
    const half = at.cols / 2 + WALL;
    const chimney = chimneyAt(at);
    return {
      wall: this.shape([
        [-half, at.ground],
        [-half, at.top],
        [half, at.top],
        [half, at.ground],
      ]),
      roof: this.shape([
        [-half - EAVES, at.top - 0.02],
        [LEAN - at.cols * 0.3, at.ridge],
        [LEAN + at.cols * 0.3, at.ridge],
        [half + EAVES, at.top - 0.02],
      ]),
      chimney: this.shape([
        [chimney.x - 0.2, at.top],
        [chimney.x - 0.2, chimney.y + 0.3],
        [chimney.x + 0.2, chimney.y + 0.3],
        [chimney.x + 0.2, at.top],
      ]),
    };
  });
  protected readonly windows = computed(() => {
    const at = this.at();
    const { residents, lit, cut, plates, slip, found } = this.frame();
    const opening = openingOf(at, plates);
    return residents.map(({ id, n }) => {
      const { x, y } = windowAt(at, id);
      const from = this.point(x - opening.wide / 2, y + opening.y + opening.high / 2);
      const [w, h] = [opening.wide * at.scale, opening.high * at.scale];
      const on = lit.includes(id);
      const middle = from.x + w / 2;
      const plateHigh = opening.plate * at.scale;
      const plateTop = from.y + h + 0.03 * at.scale;
      const size = at.tiny
        ? Math.min(h * 0.72, (w * 0.92) / (at.count > 99 ? 1.75 : 1.2))
        : plateHigh * (n > 99 ? 0.8 : 0.95);
      return {
        id,
        n,
        lit: on,
        no: slip === id,
        found: found === id,
        x: from.x,
        y: from.y,
        w,
        h,
        r: at.scale * 0.08,
        edge: at.scale * (at.tiny ? 0.05 : 0.07),
        fill: on ? (cut === null ? LIGHT : n > cut ? UPPER : LOWER) : DARK,
        curtain:
          `M${from.x + w * 0.06} ${from.y + h * 0.06}h${w * 0.43}v${h * 0.88}h${-w * 0.43}z` +
          `M${from.x + w * 0.51} ${from.y + h * 0.06}h${w * 0.43}v${h * 0.88}h${-w * 0.43}z`,
        folds: [0.2, 0.36, 0.64, 0.8]
          .map((share) => `M${from.x + w * share} ${from.y + h * 0.1}v${h * 0.8}`)
          .join(''),
        plate:
          plates && !at.tiny
            ? { x: middle - w * 0.36, y: plateTop, w: w * 0.72, h: plateHigh }
            : null,
        text:
          plates || at.tiny
            ? { x: middle, y: at.tiny ? from.y + h / 2 : plateTop + plateHigh / 2, size }
            : null,
      };
    });
  });
  protected readonly faces = computed(() => {
    const { residents, plates } = this.frame();
    const at = this.at();
    if (at.tiny)
      return this.windows()
        .filter(({ found }) => found)
        .map((one) => {
          const size = FOUND_SIZE * at.scale;
          const [x, y] = [one.x + one.w / 2 - size / 2, one.y + one.h / 2 - size * 0.6];
          return { ...one, x, y, w: size, h: size * 1.06, size, who: residents[one.id]! };
        });
    const size = faceSize(openingOf(at, plates)) * at.scale;
    return this.windows()
      .filter(({ lit }) => lit)
      .map((one) => ({ ...one, size, who: residents[one.id]! }));
  });
  protected readonly sleeping = computed(() =>
    this.windows()
      .filter(({ lit }, n) => !lit && n % (this.at().tiny ? 7 : 2) === 0)
      .map(({ x, y, w }) => ({ x: x + w * 0.6, y: y - 6 })),
  );
  protected readonly flora = computed(() => {
    const at = this.at();
    const { found, mood } = this.frame();
    const size = at.scale * (at.tiny ? 1.9 : 1.05);
    const reads = found !== null && mood !== 'play' ? readsAt(at, found) : floraAt(at);
    const { x, y } = this.point(reads.x, reads.y);
    return { size, place: `${x - size / 2}px ${y - size * 0.35}px` };
  });
}
