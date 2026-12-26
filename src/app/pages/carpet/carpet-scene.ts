import { Component, computed, input } from '@angular/core';
import { knotColor, woolsOf } from './carpet-designs';
import { cloudAt, eveningOf, goneOf, heavensAt, mix, skyAt } from './carpet-evening';
import { patternOf, weaveOf, type CarpetFrame } from './carpet-frame';
import { cityOf, holeBox, layoutFor, pieceBox, rollBox, type Tower } from './carpet-layout';
import { CarpetMoth } from './carpet-moth';

interface Run {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly fill: string;
}
const WOOD = '#8a5a34';

/**
 * The same evening as the 3D world, as a flat picture: for devices without WebGL, and for the
 * film on the level card.
 */
@Component({
  selector: 'app-carpet-scene',
  imports: [CarpetMoth],
  template: `
    <svg [attr.viewBox]="'0 0 ' + at().width + ' ' + at().height" aria-hidden="true">
      <defs>
        <linearGradient [attr.id]="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" [attr.stop-color]="evening()[0]" />
          <stop offset=".3" [attr.stop-color]="evening()[1]" />
          <stop offset=".6" [attr.stop-color]="evening()[2]" />
          <stop offset="1" [attr.stop-color]="evening()[3]" />
        </linearGradient>
        <!-- Everything but the holes -->
        @if (holes(); as path) {
          <clipPath [attr.id]="sky + '-wool'">
            <path [attr.d]="path.wool" clip-rule="evenodd" />
          </clipPath>
        }
      </defs>
      <rect
        [attr.width]="at().width"
        [attr.height]="at().height"
        [attr.fill]="'url(#' + sky + ')'"
      />
      @for (star of stars(); track $index) {
        <circle [attr.cx]="star.x" [attr.cy]="star.y" [attr.r]="star.r" fill="#fff" />
      }
      @if (heavens(); as heavens) {
        <circle
          [attr.cx]="heavens.sun.x"
          [attr.cy]="heavens.sun.y"
          [attr.r]="heavens.radius"
          [attr.fill]="heavens.color"
        />
        @if (heavens.night) {
          <circle
            [attr.cx]="heavens.moon.x"
            [attr.cy]="heavens.moon.y"
            [attr.r]="heavens.radius"
            fill="#fbf4ff"
          />
        }
      }
      @for (tower of city(); track $index) {
        <g [attr.transform]="'translate(' + tower.x + ' ' + tower.y + ')'">
          @if (tower.lit) {
            <circle
              [attr.cy]="-tower.tall * 0.72"
              [attr.r]="tower.half * 2.2"
              fill="#ffd76a"
              opacity=".35"
            />
          }
          <path [attr.d]="tower.wall" [attr.fill]="tower.last ? '#8a78c8' : '#7a68b4'" />
          <path [attr.d]="tower.roofPath" [attr.fill]="tower.last ? '#e8629a' : '#54438f'" />
          <path [attr.d]="tower.windows" [attr.fill]="tower.lit ? '#ffe27a' : '#3d3170'" />
        </g>
      }
      @for (cloud of clouds(); track $index) {
        <ellipse
          [attr.cx]="cloud.x"
          [attr.cy]="cloud.y"
          [attr.rx]="cloud.r"
          [attr.ry]="cloud.r * 0.52"
          [attr.fill]="cloud.fill"
        />
      }
      <!-- The frame -->
      <rect
        [attr.y]="at().deck"
        [attr.width]="at().width"
        [attr.height]="at().height - at().deck + 2"
        fill="#a8713f"
      />
      @for (x of at().posts; track $index) {
        <rect
          [attr.x]="x - at().unit * 0.12"
          [attr.y]="at().beam - at().unit * 0.3"
          [attr.width]="at().unit * 0.24"
          [attr.height]="at().deck - at().beam + at().unit * 0.3"
          rx="3"
          fill="${WOOD}"
        />
      }
      <rect
        [attr.x]="at().posts[0] - at().unit * 0.3"
        [attr.y]="at().beam - at().unit * 0.13"
        [attr.width]="at().posts[1] - at().posts[0] + at().unit * 0.6"
        [attr.height]="at().unit * 0.26"
        [attr.rx]="at().unit * 0.13"
        fill="${WOOD}"
      />
      <!-- The carpet: hung up, or on its way over the city -->
      <g [attr.transform]="flown()">
        @for (piece of pieces(); track piece.key) {
          <g
            [attr.opacity]="piece.spare ? 0.6 : 1"
            [attr.clip-path]="holes() ? 'url(#' + sky + '-wool)' : null"
          >
            <path [attr.d]="piece.fringes" [attr.stroke]="edge()" stroke-width="2" />
            @for (run of piece.runs; track $index) {
              <rect
                [attr.x]="run.x"
                [attr.y]="run.y"
                [attr.width]="run.width"
                [attr.height]="run.height"
                [attr.fill]="run.fill"
              />
            }
            <path [attr.d]="piece.lines" stroke="#2b1d4a" stroke-opacity=".28" fill="none" />
            <path [attr.d]="piece.tens" stroke="#fff3c4" stroke-width="2.500" fill="none" />
            <rect
              [attr.x]="piece.x"
              [attr.y]="piece.y"
              [attr.width]="piece.width"
              [attr.height]="piece.height"
              fill="none"
              stroke="#2b1d4a"
              stroke-opacity=".55"
              stroke-width="1.500"
            />
          </g>
        }
        @if (holes(); as path) {
          <path
            [attr.d]="path.rims"
            fill="none"
            stroke="#2b1d4a"
            stroke-opacity=".6"
            stroke-width="2"
          />
        }
        @if (frame().mood === 'happy') {
          <g
            [attr.transform]="
              'translate(' +
              at().width / 2 +
              ' ' +
              (at().loom.y - 4) +
              ') scale(' +
              at().unit / 20 +
              ')'
            "
          >
            <g appCarpetMoth />
          </g>
        }
      </g>
      @if (roll(); as roll) {
        <rect
          [attr.x]="roll.x"
          [attr.y]="roll.y - 4"
          [attr.width]="roll.width"
          [attr.height]="roll.height + 8"
          [attr.rx]="roll.width * 0.3"
          [attr.fill]="wool()[0]"
          stroke="#2b1d4a"
          stroke-opacity=".5"
          stroke-width="1.500"
        />
        <path [attr.d]="roll.bands" [attr.stroke]="wool()[1]" stroke-width="4" fill="none" />
      }
      @if (frame().mood !== 'happy') {
        <g
          [attr.transform]="
            'translate(' +
            at().moth.x +
            ' ' +
            (at().moth.y + at().unit * 0.62) +
            ') scale(' +
            at().unit / 24 +
            ')'
          "
        >
          <g appCarpetMoth [oops]="frame().mood === 'oops'" />
        </g>
        <!-- The lantern that goes to the tower -->
        <g
          [attr.transform]="
            'translate(' +
            at().lantern.x +
            ' ' +
            (at().lantern.y + at().unit * 0.62) +
            ') scale(' +
            at().unit / 34 +
            ')'
          "
        >
          <circle cy="-14" r="22" fill="#ffd76a" [attr.opacity]="0.4 * glow()" />
          <rect
            x="-9"
            y="-24"
            width="18"
            height="22"
            rx="4"
            [attr.fill]="glow() ? '#ffeaa8' : '#8d86a8'"
          />
          <rect
            x="-3.500"
            [attr.y]="-4 - candle()"
            width="7"
            [attr.height]="candle()"
            fill="#fff8e6"
          />
          @if (glow()) {
            <path
              [attr.transform]="'translate(0 ' + -candle() + ')'"
              d="M0-14q5 6 0 10-5-4 0-10z"
              fill="#ff8a2e"
            />
          }
          <path d="M-12-24h24L6-31H-6zM-11-2h22v3h-22z" fill="#5d3a7e" />
        </g>
      }
    </svg>
  `,
  styles: `
    :host {
      display: block;
    }
    svg {
      display: block;
      width: 100%;
      height: 100%;
    }
  `,
})
export class CarpetScene {
  readonly frame = input.required<CarpetFrame>();
  readonly width = input(0);
  readonly height = input(0);
  readonly timed = input(false);
  /** Two scenes on one page need gradients of their own. */
  private static count = 0;
  protected readonly sky = `carpet-sky-${CarpetScene.count++}`;

  protected readonly at = computed(() =>
    layoutFor(this.width(), this.height(), this.frame().loom, this.timed()),
  );
  protected readonly wool = computed(() => woolsOf(this.frame().design));
  protected readonly edge = computed(() => this.wool()[2]!);
  /** The evening gets darker with every lantern. */
  protected readonly evening = computed(() => skyAt(this.late()));
  private readonly gone = computed(() => goneOf(this.frame()));
  private readonly late = computed(() => {
    const { lit, towers } = this.frame();
    return eveningOf(this.gone(), (lit / towers) * 0.8);
  });
  /** With the clock the sun goes down while the time runs, and the stars and the moon come. */
  protected readonly heavens = computed(() => {
    const gone = this.gone();
    if (gone === null) return null;
    const color = mix('#fff0c2', '#ff8a5c', gone);
    return { ...heavensAt(this.at(), gone), color, night: gone > 0.45 };
  });
  protected readonly stars = computed(() => {
    const { width, horizon } = this.at();
    const many = Math.floor((this.gone() ?? 0) * 26);
    return Array.from({ length: many }, (_, n) => ({
      x: ((n * 0.618 + 0.1) % 1) * width,
      y: ((n * 0.377 + 0.1) % 1) * horizon,
      r: 1.6 + (n % 3) * 0.6,
    }));
  });
  protected readonly city = computed(() => {
    const { towers, lit } = this.frame();
    return cityOf(this.at(), towers).map((tower, n) => ({
      ...tower,
      ...paths(tower),
      lit: n < lit,
      last: n === towers - 1,
    }));
  });
  protected readonly clouds = computed(() => {
    const { width, height, horizon } = this.at();
    const r = Math.max(26, width / 11);
    return Array.from({ length: 33 }, (_, n) => {
      const row = Math.floor(n / 11);
      return {
        x: ((n % 11) + 0.2 + row * 0.4) * (width / 10),
        y: horizon + height * (0.13 + row * 0.15) + Math.sin(n * 2.7) * r * 0.2,
        r: r * (1 + row * 0.25),
        fill: mix(['#f7c6cf', '#fbdcd8', '#fff0e6'][row]!, cloudAt(this.late()), 0.45),
      };
    });
  });

  /** The rims of the holes, and everything that is left of the wool, fringes included. */
  protected readonly holes = computed(() => {
    const at = this.at();
    const { holes } = this.frame().loom;
    if (!holes) return null;
    const ring = (x: number, y: number, width: number, height: number) =>
      `M${x} ${y}h${width}v${height}h${-width}z`;
    const { x, y, width, height } = at.loom;
    const rims = holes
      .map((hole) => holeBox(at, hole))
      .map((box) => ring(box.x, box.y, box.width, box.height))
      .join('');
    return { rims, wool: ring(x - 6, y - 1, width + 12, height + 2) + rims };
  });
  protected readonly pieces = computed(() => {
    const frame = this.frame();
    const at = this.at();
    const weave = weaveOf(frame.loom);
    const { width: w, height: h } = at.knot;
    return frame.pieces.map((piece, index) => {
      const box = pieceBox(at, piece, frame);
      const start = patternOf(piece);
      const runs: Run[] = [];
      let lines = '';
      let tens = '';
      for (let r = 0; r < piece.knots; r++) {
        for (let c = 0; c < piece.strips; c++) {
          const fill = knotColor(frame.design, start.c + c, start.r + r, weave.strips, weave.knots);
          const last = runs.at(-1);
          if (c && last?.fill === fill) runs[runs.length - 1] = { ...last, width: last.width + w };
          else
            runs.push({
              x: box.x + c * w,
              y: box.y + r * h,
              width: w + 0.4,
              height: h + 0.4,
              fill,
            });
        }
        if (r) lines += `M${box.x} ${box.y + r * h}h${box.width}`;
      }
      for (let c = 1; c < piece.strips; c++) {
        if ((start.c + c) % 10 === 0 && !frame.loom.weave)
          tens += `M${box.x + c * w} ${box.y}v${box.height}`;
        else lines += `M${box.x + c * w} ${box.y}v${box.height}`;
      }
      return {
        ...box,
        key: index,
        runs,
        lines,
        tens,
        spare: piece.spare,
        // Folded is not cut: only the ends of the whole carpet have fringes.
        fringes: Array.from({ length: piece.knots }, (_, r) => {
          const y = box.y + (r + 0.5) * h;
          const left = start.c === 0 ? `M${box.x - 5} ${y}h5` : '';
          const ends = start.c + piece.strips === weave.strips;
          return left + (ends ? `M${box.x + box.width} ${y}h5` : '');
        }).join(''),
      };
    });
  });
  protected readonly roll = computed(() => {
    const frame = this.frame();
    if (!frame.roll) return null;
    const box = rollBox(this.at(), frame);
    const bands = [0.2, 0.5, 0.8].map(
      (k) => `M${box.x + 2} ${box.y + box.height * k}h${box.width - 4}`,
    );
    return { ...box, bands: bands.join('') };
  });
  /** On its way: smaller, tilted, above the city. */
  protected readonly flown = computed(() => {
    if (this.frame().mood !== 'happy') return null;
    const { loom, width, height } = this.at();
    const x = loom.x + loom.width / 2;
    const y = loom.y + loom.height / 2;
    return `translate(${width * 0.54} ${height * 0.46}) rotate(-9) scale(.5) translate(${-x} ${-y})`;
  });

  protected readonly glow = computed(() => (this.frame().candle === 0 ? 0 : 1));
  protected readonly candle = computed(() => 3 + 10 * (this.frame().candle ?? 0.8));
}

function paths({ tall, half, roof }: Tower) {
  const wall = tall * 0.78;
  const lamp = wall * 0.92;
  const windows = [0.3, 0.5, 0.7].map(
    (k) =>
      `M${-half * 0.35} ${-wall * k}v${-half * 0.5}a${half * 0.35} ${half * 0.35} 0 0 1 ${half * 0.7} 0v${half * 0.5}z`,
  );
  const tips = [
    `M${-half * 1.3} ${-wall}L0 ${-tall}L${half * 1.3} ${-wall}z`,
    `M${-half * 1.25} ${-wall}q0 ${-tall * 0.2} ${half * 1.25} ${-tall * 0.2}t${half * 1.25} ${tall * 0.2}z`,
    `M${-half * 1.35} ${-wall}L0 ${-tall}L${half * 1.35} ${-wall}zM${-half * 1.7} ${-wall * 0.55}L${-half * 1.2} ${-lamp * 0.8}L${-half * 0.7} ${-wall * 0.55}z`,
  ];
  return {
    wall: `M${-half * 1.12} 0L${-half} ${-wall}H${half}L${half * 1.12} 0z`,
    roofPath: tips[roof]!,
    windows: windows.join(''),
  };
}
