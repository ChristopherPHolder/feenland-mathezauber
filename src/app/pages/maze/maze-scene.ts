import { Component, computed, input } from '@angular/core';
import type { Bit } from '../../shared/bits/bits';
import { Bits } from '../../shared/bits/bits-art';
import { goneOf } from '../../shared/three/time-gone';
import { apart, lineOf } from './maze-board';
import { type MazeFrame, SLIDE, walkSeconds } from './maze-frame';
import { layoutFor, PITCH, project, spotOf } from './maze-layout';
import {
  HATCH,
  HATCH_WIDE,
  HIGH,
  LOOK,
  OWN,
  type Patch,
  PIECE,
  shelvesOf,
  SPINES,
  STEPS,
  waysOf,
} from './maze-look';
import { bookBits, catBits, hareBits, moleBits } from './maze-pictures';
import { BLANKETS, lightRadius, sleepersFor, sleepOf } from './maze-sleep';

const FLAT = Math.sin(PITCH);
/** The tops of the shelves show this much higher up, in pieces of floor. */
const RAISED = HIGH * Math.cos(PITCH);
const rect = ({ x, z, w, d }: Patch, grow = 0): string =>
  `M${x - w / 2 - grow} ${z - d / 2 - grow}h${w + grow * 2}v${d + grow * 2}h${-w - grow * 2}z`;

interface Drawn {
  readonly id: number;
  readonly at: string;
  readonly ways: string;
  readonly seam: string;
  readonly shelves: readonly {
    readonly top: string;
    readonly front: string;
    readonly spines: string;
    readonly color: string;
  }[]; // prettier-ignore
  readonly near: boolean;
  readonly far: boolean;
  readonly hatch: boolean;
  readonly cat: boolean;
}

/** The library without WebGL: the same things in the same places, drawn flat. */
@Component({
  selector: 'app-maze-scene',
  imports: [Bits],
  template: `
    @let at = layout();
    @let unit = at.scale;
    <svg [attr.viewBox]="'0 0 ' + at.width + ' ' + at.height" aria-hidden="true">
      <rect [attr.width]="at.width" [attr.height]="at.height" [attr.fill]="look.plank" />
      <path [attr.d]="planks()" [attr.stroke]="look.hall" stroke-width="1.500" opacity="0.5" />
      @let rim = frameBox();
      <rect
        [attr.x]="rim.x"
        [attr.y]="rim.y"
        [attr.width]="rim.w"
        [attr.height]="rim.h"
        [attr.rx]="unit * 0.06"
        [attr.fill]="look.rim"
        [attr.stroke]="look.rim2"
        [attr.stroke-width]="unit * 0.05"
      />
      @for (one of sleepers(); track $index) {
        <g [attr.transform]="one.at">
          <g [attr.transform]="one.close">
            <rect x="-.55" y="-1" width="1.1" height="1" rx=".05" [attr.fill]="one.color" />
            <rect x="-.5" y="-.94" width="1" height=".88" rx=".04" [attr.fill]="look.cream" />
            <path d="M0 -.94V-.06" [attr.stroke]="look.edge" stroke-width=".03" />
            <ellipse cx="-.21" cy="-.64" rx=".07" [attr.ry]="one.eye" [attr.fill]="look.ink" />
            <ellipse cx=".21" cy="-.64" rx=".07" [attr.ry]="one.eye" [attr.fill]="look.ink" />
            @if (one.high > 0) {
              <rect
                x="-.6"
                [attr.y]="-one.high"
                width="1.2"
                [attr.height]="one.high + 0.04"
                rx=".1"
                [attr.fill]="one.blanket"
              />
              <rect
                x="-.62"
                [attr.y]="-one.high - 0.06"
                width="1.24"
                height=".13"
                rx=".06"
                fill="#fffaf0"
              />
            }
          </g>
          @if (one.high > 0.5) {
            <path class="zzz" d="M.5 -1.02h.22l-.22 .24h.22M.78 -1.32h.16l-.16 .18h.16" />
          }
        </g>
      }
      @for (piece of pieces(); track piece.id) {
        <g class="piece" [class.jumps]="jumps()" [style.transform]="piece.at">
          <g [attr.transform]="ground">
            <rect
              [attr.x]="-half"
              [attr.y]="-half"
              [attr.width]="half * 2"
              [attr.height]="half * 2"
              rx="0.03"
              [attr.fill]="look.floor"
            />
            <path [attr.d]="piece.seam" [attr.fill]="look.edge" />
            <path
              class="ways"
              [attr.d]="piece.ways"
              [attr.fill]="piece.near ? look.near : piece.far ? look.far : look.way"
            />
            @if (piece.hatch) {
              <circle [attr.r]="wide" [attr.fill]="holes.hole" />
              <path
                [attr.d]="steps"
                fill="none"
                [attr.stroke]="holes.step"
                stroke-width="0.034"
                stroke-linecap="round"
              />
              <circle [attr.r]="wide" fill="none" [attr.stroke]="holes.rim" stroke-width="0.055" />
            }
          </g>
          @for (shelf of piece.shelves; track $index) {
            <path [attr.d]="shelf.front" [attr.fill]="look.wood" />
            <path [attr.d]="shelf.top" [attr.fill]="look.wood2" />
            <path [attr.d]="shelf.spines" [attr.fill]="shelf.color" />
          }
          @if (piece.cat) {
            <g transform="translate(0 -.36) scale(.2)" [appBits]="cat"></g>
            <path class="zzz" d="M.2 -.94h.15l-.15 .17h.15M.4 -1.13h.11l-.11 .13h.11" />
          }
        </g>
      }
      @if (strip(); as strip) {
        <rect
          class="strip"
          [attr.x]="strip.x"
          [attr.y]="strip.y"
          [attr.width]="strip.w"
          [attr.height]="strip.h"
          [attr.rx]="unit * 0.08"
        />
      }
      @for (book of books(); track book.key) {
        <g class="piece" [class.jumps]="jumps()" [style.transform]="book.at">
          <ellipse rx="0.19" ry="0.16" fill="none" [attr.stroke]="book.color" stroke-width="0.05" />
          @if (book.shared) {
            <ellipse rx="0.24" ry="0.205" fill="none" [attr.stroke]="blue" stroke-width="0.05" />
          }
          <g class="book" [class.high]="book.high">
            <g transform="scale(.145)" [appBits]="book.bits"></g>
          </g>
        </g>
      }
      @for (one of people(); track one.who) {
        <g
          class="piece person"
          [class.jumps]="jumps()"
          [class.walks]="one.walks"
          [style.transform]="one.at"
          [style.offset-path]="one.path"
          [style.--long.s]="one.long"
        >
          <g [attr.transform]="'scale(' + unit + ')'">
            <ellipse
              rx="0.2"
              ry="0.17"
              fill="none"
              [attr.stroke]="one.color"
              stroke-width="0.045"
            />
            <g class="figure" [class.glad]="one.glad">
              <g transform="translate(0 .06) scale(.205)" [appBits]="one.bits"></g>
            </g>
          </g>
        </g>
      }
      @if (gone()) {
        <radialGradient
          id="maze-light"
          gradientUnits="userSpaceOnUse"
          [attr.cx]="at.cx"
          [attr.cy]="at.cy"
          [attr.r]="radius()"
        >
          <stop offset="0.7" stop-color="#0d1030" stop-opacity="0" />
          <stop offset="1" stop-color="#0d1030" stop-opacity="0.6" />
        </radialGradient>
        <rect
          fill="url(#maze-light)"
          [attr.width]="at.width"
          [attr.height]="at.height"
          [attr.opacity]="gone() * 2.5"
        />
      }
      @if (frame().dark) {
        <rect class="night" [attr.width]="at.width" [attr.height]="at.height" />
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
    .piece {
      transition: transform 0.65s ease-in-out;
    }
    .piece.jumps {
      transition: none;
    }
    .ways {
      transition: fill 0.3s;
    }
    .zzz {
      fill: none;
      stroke: #fff3c9;
      stroke-width: 0.06;
    }
    .piece .zzz {
      stroke-width: 0.045;
      stroke: #fff;
    }
    .strip {
      fill: #ffd23e;
      opacity: 0.35;
    }
    .night {
      fill: #1b2458;
      opacity: 0.34;
      pointer-events: none;
    }
    .book {
      transition: transform 0.3s;
    }
    .book.high {
      transform: translateY(-0.75px) scale(1.4);
    }
    .walks {
      transition: none;
      animation: walk var(--long) linear both;
    }
    .glad {
      animation: glad 0.5s ease-in-out infinite alternate;
    }
    @keyframes walk {
      from {
        offset-distance: 0%;
      }
      to {
        offset-distance: 100%;
      }
    }
    @keyframes glad {
      to {
        transform: translateY(-0.18px);
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .piece,
      .book {
        transition: none;
      }
      .walks {
        animation-duration: 0.01s;
      }
      .glad {
        animation: none;
      }
    }
    :host-context(.calm-motion) .piece,
    :host-context(.calm-motion) .book {
      transition: none;
    }
    :host-context(.calm-motion) .walks {
      animation-duration: 0.01s;
    }
    :host-context(.calm-motion) .glad {
      animation: none;
    }
  `,
})
export class MazeScene {
  readonly frame = input.required<MazeFrame>();
  readonly timed = input(false);
  readonly width = input(0);
  readonly height = input(0);

  protected readonly look = LOOK;
  protected readonly half = PIECE / 2;
  protected readonly holes = HATCH;
  protected readonly wide = HATCH_WIDE;
  protected readonly steps = STEPS;
  protected readonly blue = OWN[1];
  protected readonly cat = CAT;
  protected readonly ground = `scale(1 ${FLAT})`;
  protected readonly layout = computed(() =>
    layoutFor(this.width(), this.height(), this.frame().size, { timed: this.timed() }),
  );
  protected readonly gone = computed(() => goneOf(this.frame().light));
  protected readonly radius = computed(() => lightRadius(this.layout(), this.gone()));
  private readonly spots = computed(() =>
    sleepersFor(this.layout(), this.frame().gates, this.timed()),
  );
  /** The books beside the floor: open, or closed and under a blanket. */
  protected readonly sleepers = computed(() => {
    const spots = this.spots();
    return spots.map(({ x, y, size, order }, n) => {
      const sleep = sleepOf(this.gone(), order, spots.length);
      return {
        at: `translate(${x} ${y}) scale(${size * 0.88})`,
        close: `rotate(${(n % 2 ? 9 : -9) * sleep}) scale(${1 - sleep * 0.35} ${1 - sleep * 0.1})`,
        eye: Math.max(0.018, 0.09 * (1 - sleep * 1.3)),
        high: Math.max(0, sleep - 0.4),
        color: SPINES[(n * 5 + 1) % SPINES.length]!,
        blanket: BLANKETS[n % BLANKETS.length]!,
      };
    });
  });
  /** A new library does not slide in from the old one. */
  protected readonly jumps = computed(() => !this.frame().push);

  private place(cell: number, scaled = true): string {
    const at = this.layout();
    const { x, z } = spotOf(at, cell);
    const spot = project(at, x, 0, z);
    const size = scaled ? ` scale(${at.scale * spot.near})` : '';
    return `translate(${spot.x.toFixed(2)}px, ${spot.y.toFixed(2)}px)${size}`;
  }

  protected readonly pieces = computed<readonly Drawn[]>(() => {
    const { tiles, near, far, cat, doors } = this.frame();
    return tiles
      .map(({ id, open }, cell) => ({
        id,
        at: this.place(cell),
        ways: waysOf(open).map((one) => rect(one)).join(''),
        seam: waysOf(open).map((one) => rect(one, 0.022)).join(''),
        shelves: shelvesOf(open).map(({ x, z, w, d }, n) => {
          const [left, top] = [x - w / 2, (z - d / 2) * FLAT - RAISED];
          const deep = d * FLAT;
          const across = w >= d;
          const count = 3;
          const spines = Array.from({ length: count }, (_, k) =>
            across
              ? `M${left + 0.03 + (k * (w - 0.04)) / count} ${top + 0.03}h${(w - 0.04) / count - 0.025}v${deep - 0.05}h${0.025 - (w - 0.04) / count}z`
              : `M${left + 0.03} ${top + 0.03 + (k * (deep - 0.04)) / count}h${w - 0.06}v${(deep - 0.04) / count - 0.025}h${0.06 - w}z`,
          ).join('');
          return {
            top: `M${left} ${top}h${w}v${deep}h${-w}z`,
            front: `M${left} ${top + deep}h${w}v${RAISED}h${-w}z`,
            spines,
            color: SPINES[(id * 3 + n) % SPINES.length]!,
          };
        }),
        near: near.includes(id),
        far: far.includes(id),
        hatch: !!doors?.includes(id),
        cat: id === cat,
      }))
      .sort((a, b) => a.id - b.id); // prettier-ignore
  });
  private cellOf(tile: number): number {
    return this.frame().tiles.findIndex(({ id }) => id === tile);
  }
  protected readonly books = computed(() => {
    const { books, mood, walk, at } = this.frame();
    return books.flatMap(({ tile, kind, who, shared }) => {
      const cell = this.cellOf(tile);
      if (cell < 0) return [];
      const high = mood === 'found' && (shared || walk.who === who) && at[walk.who] === tile;
      return [{ key: `${kind} ${who}`, at: this.place(cell), bits: bookBits(kind), color: OWN[who], shared, high }]; // prettier-ignore
    });
  });
  protected readonly people = computed(() => {
    const { at, walk, mood } = this.frame();
    return at.map((tile, who) => {
      const cell = this.cellOf(tile);
      const walks = walk.who === who && walk.cells.length > 1 && walk.cells.at(-1) === cell;
      const layout = this.layout();
      const seen = (one: number) => {
        const { x, z } = spotOf(layout, one);
        return project(layout, x, 0, z);
      };
      // The way as seen from its end, where they stand already: so nothing jumps when they arrive.
      const end = seen(cell);
      const way = walk.cells.map((one, n) => {
        const { x, y } = seen(one);
        // Through the secret passage nobody is seen: down here, and up again there.
        const gap = !n || apart(layout.size, one, walk.cells[n - 1]!) > 1;
        return `${gap ? 'M' : 'L'}${(x - end.x).toFixed(1)} ${(y - end.y).toFixed(1)}`;
      });
      return {
        who,
        walks,
        at: this.place(cell, false),
        path: walks ? `path('${way.join('')}')` : null,
        long: walkSeconds(walk.cells.length),
        bits: (who ? HARE : MOLE) as readonly Bit[],
        color: OWN[who === 1 ? 1 : 0],
        glad: mood !== 'play' && walk.who === who,
      };
    });
  });
  protected readonly strip = computed(() => {
    const { line, size } = this.frame();
    if (!line) return null;
    const at = this.layout();
    const cells = lineOf({ size }, line).map((cell) => spotOf(at, cell));
    const [xs, zs] = [cells.map(({ x }) => x), cells.map(({ z }) => z)];
    const from = project(at, Math.min(...xs) - 0.48, 0, Math.min(...zs) - 0.48);
    const to = project(at, Math.max(...xs) + 0.48, 0, Math.max(...zs) + 0.48);
    return { x: from.x, y: from.y, w: to.x - from.x, h: to.y - from.y };
  });
  protected readonly frameBox = computed(() => {
    const at = this.layout();
    const half = at.size / 2 + 0.12;
    const from = project(at, -half, 0, -half);
    const to = project(at, half, 0, half);
    return { x: from.x, y: from.y, w: to.x - from.x, h: to.y - from.y };
  });
  protected readonly planks = computed(() => {
    const { width, height, scale } = this.layout();
    const step = scale * 0.5;
    return Array.from({ length: Math.ceil(height / step) }, (_, n) => {
      const x = ((n * 0.37) % 1) * width;
      return `M0 ${(n * step).toFixed(1)}H${width}M${x.toFixed(1)} ${(n * step).toFixed(1)}v${step.toFixed(1)}`;
    }).join('');
  });
}
const [MOLE, HARE, CAT] = [moleBits(), hareBits(), catBits()];
/** So long the pieces slide, in ms; the stylesheet above says the same. */
export const SLIDE_MS = SLIDE * 1000;
