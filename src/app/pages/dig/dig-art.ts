import { Component, computed, input } from '@angular/core';
import { Bits } from '../../shared/bits/bits-art';
import { type Kat, katOf } from './dig-kat';
import type { DigLayout } from './dig-layout';
import { numberSpots } from './dig-layout';
import type { Clues, Line } from './dig-lines';
import { INK, PLAQUE, ROUND, WALL } from './dig-looks';
import { GLAZES, type Glaze, type PictureId, pictureOf } from './dig-pictures';

export type KatMood = 'watch' | 'cheer' | 'duck';

/** A meerkat, drawn flat, its feet at 0, 0 and two units tall. */
@Component({
  selector: 'g[appKat]',
  imports: [Bits],
  template: `
    @let k = kat();
    <svg:g class="all">
      <svg:g [appBits]="k.body" />
      <svg:g [attr.transform]="at(k.head)">
        <svg:g class="head">
          <svg:g [appBits]="k.head.bits" />
          @for (eye of k.eyes; track $index) {
            @if (mood() === 'watch') {
              <svg:circle [attr.cx]="eye.x" [attr.cy]="eye.y" r=".062" fill="#fff" />
              <svg:circle [attr.cx]="eye.x" [attr.cy]="eye.y" r=".038" [attr.fill]="ink" />
            } @else {
              <svg:path
                [attr.d]="'M' + (eye.x - 0.06) + ' ' + (eye.y + 0.02) + 'q.06 -.08 .12 0'"
                fill="none"
                stroke="#fff"
                stroke-width=".035"
                stroke-linecap="round"
              />
            }
          }
          @if (mood() === 'cheer') {
            <svg:path d="M-.07-.1q.07.14.14 0z" fill="#c23a55" />
          }
        </svg:g>
      </svg:g>
      @for (arm of k.arms; track $index) {
        <svg:g [attr.transform]="at(arm)">
          <svg:g class="arm" [class.right]="$index" [appBits]="arm.bits" />
        </svg:g>
      }
    </svg:g>
  `,
  styles: `
    :host(.cheer) .arm {
      transform: rotate(140deg);
    }
    :host(.cheer) .arm.right {
      transform: rotate(-140deg);
    }
    :host(.duck) .all {
      transform: scaleY(0.72);
    }
    :host(.duck) .arm {
      transform: rotate(-150deg);
    }
    :host(.duck) .arm.right {
      transform: rotate(150deg);
    }
    @media (prefers-reduced-motion: no-preference) {
      .arm,
      .all {
        transition: transform 0.25s ease-out;
      }
      :host(.moves.cheer) .all {
        animation: jumps 0.32s ease-out infinite alternate;
      }
      :host(.moves.watch) .head {
        animation: looks 4s ease-in-out infinite;
      }
    }
    @keyframes jumps {
      to {
        transform: translateY(-0.26px);
      }
    }
    @keyframes looks {
      0%,
      40%,
      100% {
        transform: none;
      }
      50%,
      62% {
        transform: rotate(-9deg);
      }
      74%,
      88% {
        transform: rotate(9deg);
      }
    }
    :host-context(.calm-motion) .all,
    :host-context(.calm-motion) .arm,
    :host-context(.calm-motion) .head {
      transition: none;
      animation: none;
    }
  `,
  host: { '[class]': 'mood()', '[class.moves]': 'moves()' },
})
export class DigKat {
  readonly index = input.required<number>({ alias: 'appKat' });
  readonly mood = input<KatMood>('watch');
  readonly moves = input(false);
  protected readonly ink = INK;
  protected readonly kat = computed<Kat>(() => katOf(this.index()));
  protected at({ x, y }: { x: number; y: number }) {
    return `translate(${x} ${y})`;
  }
}

/** On these glazes a number is white. */
const DARK: ReadonlySet<Glaze> = new Set(['d', 'k', 'r', 'v']);

/** The edge of a light number on its light plaque. */
const EDGE = '#94714a';

/** The numbers of the wall on their plaques, over the 3D world and in the flat scene alike. */
@Component({
  selector: 'app-dig-numbers',
  template: `
    <svg [attr.viewBox]="'0 0 ' + at().width + ' ' + at().height" aria-hidden="true">
      @for (one of plaques(); track one.key) {
        <rect
          class="plaque"
          [class.look]="one.look"
          [attr.x]="one.x"
          [attr.y]="one.y"
          [attr.width]="one.w"
          [attr.height]="one.h"
          [attr.rx]="at().cell * 0.2"
          [attr.fill]="one.look ? colors.look : one.read ? colors.read : colors.plain"
        />
      }
      @if (mirror(); as d) {
        <path class="mirror under" [attr.d]="d" [attr.stroke-width]="at().cell * 0.13" />
        <path class="mirror" [attr.d]="d" [attr.stroke-width]="at().cell * 0.07" />
      }
      @for (one of numbers(); track $index) {
        @if (one.chip; as chip) {
          <rect
            class="chip"
            [class.read]="one.read"
            [attr.x]="one.x - chip.w / 2"
            [attr.y]="one.y - chip.h / 2"
            [attr.width]="chip.w"
            [attr.height]="chip.h"
            [attr.rx]="chip.r"
            [attr.fill]="chip.fill"
            [attr.stroke]="chip.line"
            [attr.stroke-width]="at().cell * 0.035"
          />
        }
        <text
          [class.read]="one.read"
          [attr.x]="one.x"
          [attr.y]="one.y"
          [attr.font-size]="one.size"
          [attr.fill]="one.ink"
        >
          {{ one.value ?? '?' }}
        </text>
      }
      @for (one of ticks(); track $index) {
        <path class="tick" [attr.d]="one" [attr.stroke-width]="at().cell * 0.07" />
      }
    </svg>
  `,
  styles: `
    :host {
      display: block;
      pointer-events: none;
    }
    svg {
      display: block;
      width: 100%;
      height: 100%;
    }
    text {
      font-family: var(--font-display, inherit);
      font-weight: 700;
      text-anchor: middle;
      dominant-baseline: central;
    }
    .chip.read {
      opacity: 0.62;
    }
    .mirror {
      fill: none;
      stroke: #fff;
      stroke-linecap: round;
      stroke-dasharray: 9 12;
    }
    .mirror.under {
      stroke: #3a2a20;
      stroke-dasharray: none;
      opacity: 0.55;
    }
    .tick {
      fill: none;
      stroke: #2f7a3c;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    @media (prefers-reduced-motion: no-preference) {
      .plaque {
        transition: fill 0.25s;
      }
      .plaque.look {
        animation: calls 0.8s ease-in-out infinite alternate;
      }
    }
    @keyframes calls {
      from {
        fill: #ffeaa0;
      }
      to {
        fill: #ffc21a;
      }
    }
    :host-context(.calm-motion) .plaque {
      animation: none;
    }
  `,
})
export class DigNumbers {
  readonly at = input.required<DigLayout>();
  readonly clues = input.required<Clues>();
  readonly read = input<{ rows: readonly boolean[]; columns: readonly boolean[] }>({
    rows: [],
    columns: [],
  });
  readonly line = input<Line | null>(null);
  protected readonly colors = PLAQUE;
  protected readonly ink = INK;
  protected readonly faded = '#7a5f3c';

  private isRead(way: 'row' | 'column', n: number) {
    const { rows, columns } = this.read();
    return (way === 'row' ? rows : columns)[n] === true;
  }
  protected readonly plaques = computed(() => {
    const { left, top, cell, beside, above } = this.at();
    const { rows, columns } = this.clues();
    const line = this.line();
    const one = (way: 'row' | 'column', n: number) => {
      const row = way === 'row';
      return {
        key: `${way} ${n}`,
        look: line?.way === way && line.n === n,
        read: this.isRead(way, n),
        x: left + (row ? -beside + 0.02 : n + 0.05) * cell,
        y: top + (row ? n + 0.05 : -above + 0.02) * cell,
        w: (row ? beside - 0.1 : 0.9) * cell,
        h: (row ? 0.9 : above - 0.1) * cell,
      };
    };
    return [...rows.map((_, n) => one('row', n)), ...columns.map((_, n) => one('column', n))];
  });
  protected readonly numbers = computed(() => {
    const { cell } = this.at();
    return numberSpots(this.at(), this.clues()).map((spot) => {
      const read = this.isRead(spot.way, spot.n);
      const { glaze, round } = spot;
      const chip = round
        ? { w: cell * 0.7, h: cell * 0.7, r: cell * 0.35, fill: ROUND, line: 'none' }
        : glaze && {
            w: cell * 0.41,
            h: cell * 0.5,
            r: cell * 0.11,
            fill: GLAZES[glaze],
            line: DARK.has(glaze) ? 'none' : EDGE,
          };
      const dark = round || (glaze !== null && DARK.has(glaze));
      return {
        ...spot,
        read,
        chip,
        ink: dark ? '#fff' : read && !chip ? this.faded : this.ink,
        size: cell * (chip && !round ? 0.44 : 0.52),
      };
    });
  });
  /** Down the middle of a wall whose halves are the same. */
  protected readonly mirror = computed(() => {
    const { left, top, cell, above } = this.at();
    const { rows, columns, mirror } = this.clues();
    if (!mirror) return null;
    // Through the middle column it runs over the squares only, and leaves its number alone.
    const over = columns.length % 2 ? 0 : above;
    return `M${left + (columns.length / 2) * cell} ${top - over * cell}v${(over + rows.length) * cell}`;
  });
  /** A tick beside a number that is done, so it is not only a matter of colour. */
  protected readonly ticks = computed(() => {
    const { cell } = this.at();
    return this.plaques()
      .filter(({ read }) => read)
      .map(({ x, y, w }) => {
        const s = cell * 0.11;
        return `M${x + w - s * 2.6} ${y + s * 1.5}l${s * 0.8} ${s * 0.8}l${s * 1.3} ${-s * 1.6}`;
      });
  });
}

/** A mosaic for the museum and the finish card. */
@Component({
  selector: 'app-mosaic-card',
  template: `
    <svg [attr.viewBox]="box()" aria-hidden="true">
      <rect
        x="-.45"
        y="-.45"
        [attr.width]="size() + 0.9"
        [attr.height]="size() + 0.9"
        [attr.rx]="size() * 0.08"
        [attr.fill]="frame"
      />
      @for (one of stones(); track $index) {
        <rect
          [attr.x]="one.x + 0.05"
          [attr.y]="one.y + 0.05"
          width=".9"
          height=".9"
          rx=".16"
          [attr.fill]="one.color"
        />
      }
    </svg>
  `,
  styles: `
    :host,
    svg {
      display: block;
      width: 100%;
    }
  `,
})
export class MosaicCard {
  readonly picture = input.required<PictureId>();
  protected readonly frame = WALL.dark;
  private readonly drawn = computed(() => pictureOf(this.picture()));
  protected readonly size = computed(() => Math.max(this.drawn().width, this.drawn().height));
  protected readonly box = computed(() => {
    const size = this.size() + 0.9;
    return `-0.45 -0.45 ${size} ${size}`;
  });
  protected readonly stones = computed(() => {
    const { width, height, squares, ground } = this.drawn();
    const down = (this.size() - height) / 2;
    return squares.map((glaze, n) => ({
      x: (n % width) + (this.size() - width) / 2,
      y: Math.floor(n / width) + down,
      color: GLAZES[glaze ?? ground],
    }));
  });
}
