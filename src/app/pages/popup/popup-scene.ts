import { Component, computed, input } from '@angular/core';
import { Bits } from '../../shared/bits/bits-art';
import type { Bit } from '../../shared/bits/bits';
import {
  SHEET_COLUMNS,
  SHEET_ROWS,
  SHEET_URL,
  sheetPlace,
  type ToyId,
} from '../../shared/toys/toy-list';
import { biteBits, blotBits, headBits, markBits, partBits } from './popup-bits';
import { lookOf, needsOf, type PopupFrame, TURNS } from './popup-frame';
import { landOf } from './popup-lands';
import {
  biteAt,
  biteSize,
  bitten,
  BOOK,
  cellButton,
  crawlTo,
  LAYER_OUT,
  LEAN,
  MARK_AT,
  onBack,
  PICTURE_OUT,
  PITCH,
  type Point,
  popupLayout,
  project,
  RIM_TOP,
  SINKS,
} from './popup-layout';
import { COVER, DESK, pale, PAPER, SQUARES } from './popup-looks';

/** The part of the picture sheet that shows this thing. */
export const cropOf = (id: ToyId): string => {
  const [column, row] = sheetPlace(id);
  return `${column} ${row} 1 1`;
};
const EASEL = Math.cos(PITCH - LEAN);
const faded = new WeakMap<readonly Bit[], readonly Bit[]>();
const fadedOf = (bits: readonly Bit[]): readonly Bit[] => {
  const known = faded.get(bits) ?? bits.map((bit) => ({ ...bit, color: pale(bit.color) }));
  faded.set(bits, known);
  return known;
};

/** The book without WebGL: the same page at the same places, drawn flat. */
@Component({
  selector: 'app-popup-scene',
  imports: [Bits],
  template: `
    @let at = layout();
    <svg [attr.viewBox]="'0 0 ' + at.width + ' ' + at.height" aria-hidden="true">
      <rect [attr.width]="at.width" [attr.height]="at.height" [attr.fill]="desk.wood" />
      @for (y of boards(); track y) {
        <rect [attr.y]="y" [attr.width]="at.width" height="3" [attr.fill]="desk.dark" />
      }
      @let book = pages();
      <polygon [attr.points]="book.cover" [attr.fill]="cover" />
      <polygon [attr.points]="book.front" [attr.fill]="paper.page" />
      <polygon [attr.points]="book.back" [attr.fill]="sky()" class="sky" />
      <g [class.cheers]="frame().mood !== 'play'">
        @for (one of layers(); track one.key) {
          <g [attr.transform]="one.at">
            <g class="layer" [class.rises]="one.colour" [style.--n]="$index">
              <g [appBits]="one.bits" />
            </g>
          </g>
        }
      </g>
      @for (one of pictures(); track one.key) {
        <g [attr.transform]="'translate(' + one.x + ' ' + one.y + ') scale(' + one.size + ')'">
          <g
            class="picture"
            [class.stands]="one.solved"
            [class.hops]="one.solved && frame().mood !== 'play'"
            [style.--wait]="one.wait + 's'"
            [style.--n]="$index"
          >
            @if (one.active) {
              <circle class="glow" r=".54" />
            }
            @if (one.blot) {
              <g [appBits]="blot" />
              <text class="asks" y=".17">?</text>
            } @else {
              <svg x="-.5" y="-.5" width="1" height="1" [attr.viewBox]="one.crop">
                <image
                  [class.pencil]="!one.solved"
                  [attr.href]="sheet"
                  [attr.width]="columns"
                  [attr.height]="rows"
                />
              </svg>
            }
            @if (one.number) {
              <circle class="disc" cx="-.38" cy="-.38" r=".125" />
              <text class="number" x="-.38" y="-.31">{{ one.number }}</text>
            }
          </g>
        </g>
      }
      <g [class.shakes]="frame().shakes % 2" [class.shakes-too]="shakesToo()">
        @for (one of cells(); track one.cell) {
          <g [attr.transform]="'translate(' + one.x + ' ' + one.y + ')'">
            <g class="square" [class.turns]="one.solved" [style.--n]="one.n">
              <rect
                [attr.x]="-one.w / 2"
                [attr.y]="-one.h / 2"
                [attr.width]="one.w"
                [attr.height]="one.h"
                [attr.rx]="one.w * 0.16"
                [attr.fill]="one.look.paper"
                [attr.stroke]="one.look.rim"
                [attr.stroke-width]="one.w * 0.07"
              />
              @if (one.number) {
                <text
                  class="corner"
                  [attr.x]="-one.w * 0.33"
                  [attr.y]="-one.h * 0.14"
                  [attr.font-size]="one.w * 0.28"
                >
                  {{ one.number }}
                </text>
              }
              @if (one.letter) {
                <text
                  class="letter"
                  [attr.y]="one.h * 0.31"
                  [attr.x]="one.number ? one.w * 0.06 : 0"
                  [attr.font-size]="one.size"
                >
                  {{ one.letter }}
                </text>
              }
            </g>
          </g>
        }
      </g>
      @if (worm(); as worm) {
        @for (at of worm.bites; track $index) {
          <g [attr.transform]="at"><g [appBits]="bite" /></g>
        }
        <g [attr.transform]="worm.mark"><g [appBits]="worm.gold" /></g>
        @for (part of worm.parts; track $index) {
          <g class="crawls" [style.transform]="part"><g [appBits]="body" /></g>
        }
        <g class="crawls" [style.transform]="worm.head"><g [appBits]="worm.face" /></g>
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
    text {
      font-weight: 700;
      text-anchor: middle;
      fill: #2b2140;
    }
    .asks {
      font-size: 0.5px;
      fill: #fff;
    }
    .number {
      font-size: 0.2px;
    }
    .corner {
      fill: #5b4a86;
    }
    .disc {
      fill: #fff;
      stroke: #2b2140;
      stroke-width: 0.02;
    }
    .glow {
      fill: #ffd23e;
      opacity: 0.75;
    }
    .pencil {
      filter: grayscale(1) brightness(1.25) contrast(0.7);
    }
    .sky {
      transition: fill 0.6s;
    }
    .layer,
    .square,
    .picture {
      transform-box: fill-box;
      transform-origin: 50% 100%;
    }
    @media (prefers-reduced-motion: no-preference) {
      .crawls {
        transition: transform 0.26s linear;
      }
      .rises {
        animation: rises 0.6s cubic-bezier(0.3, 1.7, 0.5, 1) calc(var(--n) * 0.12s) both;
      }
      .cheers .layer {
        animation: sways 0.5s ease-in-out calc(var(--n) * 0.1s) infinite alternate;
      }
      .turns {
        animation: turns 0.4s ease-in-out calc(var(--n) * 0.07s) both;
      }
      .stands {
        animation: stands 0.7s cubic-bezier(0.3, 1.7, 0.5, 1) var(--wait) both;
      }
      .stands.hops {
        animation: hops 0.34s ease-out calc(var(--n) * 0.1s) infinite alternate;
      }
      .glow {
        animation: glows 0.7s ease-in-out infinite alternate;
      }
      .shakes {
        animation: shakes 0.09s linear 6 alternate;
      }
      .shakes-too {
        animation: shakes-too 0.09s linear 6 alternate;
      }
    }
    @keyframes rises {
      from {
        transform: scaleY(0.8);
      }
    }
    @keyframes sways {
      from {
        transform: skewX(-0.6deg);
      }
      to {
        transform: skewX(0.6deg);
      }
    }
    @keyframes turns {
      50% {
        transform: scaleY(0.1);
      }
    }
    @keyframes stands {
      from {
        transform: scale(0.8);
      }
      40% {
        transform: translateY(-0.2px) scale(1.2) rotate(6deg);
      }
    }
    @keyframes hops {
      to {
        transform: translateY(-0.12px) rotate(3deg);
      }
    }
    @keyframes glows {
      to {
        opacity: 0.45;
      }
    }
    @keyframes shakes {
      to {
        transform: translateX(4px);
      }
    }
    @keyframes shakes-too {
      to {
        transform: translateX(-4px);
      }
    }
    :host-context(.calm-motion) g,
    :host-context(.calm-motion) circle {
      animation: none;
      transition: none;
    }
  `,
})
export class PopupScene {
  readonly frame = input.required<PopupFrame>();
  readonly timed = input(false);
  readonly width = input(0);
  readonly height = input(0);
  protected readonly desk = DESK;
  protected readonly paper = PAPER;
  protected readonly cover = COVER.cloth;
  protected readonly blot = blotBits;
  protected readonly body = partBits;
  protected readonly sheet = SHEET_URL;
  protected readonly columns = SHEET_COLUMNS;
  protected readonly rows = SHEET_ROWS;

  protected readonly layout = computed(() =>
    popupLayout(this.width(), this.height(), needsOf(this.frame(), this.timed())),
  );
  protected readonly boards = computed(() => {
    const { height, scale } = this.layout();
    const gap = scale * 1.9;
    return Array.from({ length: Math.ceil(height / gap) }, (_, n) => gap * (n + 0.6));
  });
  protected readonly pages = computed(() => {
    const at = this.layout();
    const { front, back } = at;
    const points = (...corners: readonly Point[]) =>
      corners
        .map((corner) => project(at, corner))
        .map(({ x, y }) => `${x},${y}`)
        .join(' ');
    const [w, e] = [BOOK / 2, 0.3];
    return {
      cover: points(
        onBack(-w - e, back + e),
        onBack(w + e, back + e),
        { x: w + e, y: 0, z: 0 },
        { x: w + e, y: 0, z: front + e },
        { x: -w - e, y: 0, z: front + e },
        { x: -w - e, y: 0, z: 0 },
      ),
      back: points(onBack(-w, back), onBack(w, back), onBack(w, 0), onBack(-w, 0)),
      front: points(
        { x: -w, y: 0, z: 0 },
        { x: w, y: 0, z: 0 },
        { x: w, y: 0, z: front },
        { x: -w, y: 0, z: front },
      ),
    };
  });
  /** So many of the words are there: the landscape gets its colours from the back to the front. */
  private readonly share = computed(() => {
    const { pictures, mood } = this.frame();
    return mood === 'play'
      ? pictures.filter(({ solved }) => solved).length / Math.max(1, pictures.length)
      : 1;
  });
  protected readonly sky = computed(() => {
    const { sky } = landOf(this.frame().land);
    return this.share() > 0 ? sky : pale(sky);
  });
  protected readonly layers = computed(() => {
    const at = this.layout();
    const { land, page } = this.frame();
    return landOf(land).layers.map((bits, n) => {
      const colour = this.share() > n / 3;
      const out = LAYER_OUT[n]![colour ? 1 : 0];
      const { x, y } = project(at, onBack(0, out * SINKS * 0.6, out));
      return {
        key: `${page} ${n} ${colour}`,
        colour,
        bits: colour ? bits : fadedOf(bits),
        at: `translate(${x} ${y}) scale(${at.scale} ${at.scale * EASEL})`,
      };
    });
  });
  protected readonly pictures = computed(() => {
    const at = this.layout();
    const { pictures, page } = this.frame();
    return pictures.map((one, n) => {
      const { x, y, size } = at.places[n]!;
      const out = PICTURE_OUT[one.solved ? 1 : 0];
      return {
        ...one,
        key: `${page} ${n} ${one.solved}`,
        blot: one.blot && !one.solved,
        active: one.active && !one.solved,
        crop: cropOf(one.toy),
        wait: TURNS * 4,
        ...project(at, onBack(x, y + size / 2 + out * SINKS, out)),
        size: size * at.scale,
      };
    });
  });
  protected readonly cells = computed(() => {
    const at = this.layout();
    return this.frame().cells.map((one) => {
      const button = cellButton(at, one.x, one.y);
      return {
        cell: one.cell,
        number: one.number,
        letter: one.letter,
        n: one.n,
        solved: one.state === 'solved',
        look: SQUARES[lookOf(one)],
        ...button,
        w: button.w * 0.88,
        h: button.h * 0.88,
        // A part of a word needs the breadth of its square.
        size: Math.min(button.h * 0.77, (button.w * 1.15) / one.letter.length),
      };
    });
  });
  protected readonly shakesToo = computed(() => {
    const { shakes } = this.frame();
    return shakes > 0 && shakes % 2 === 0;
  });
  protected readonly bite = biteBits;
  protected readonly worm = computed(() => {
    const at = this.layout();
    const { near, late } = this.frame();
    if (near === null && !late) return null;
    const { scale, back } = at;
    const go = ({ x, y }: { readonly x: number; readonly y: number }, size = 1) =>
      `translate(${x}px, ${y}px) scale(${scale * size})`;
    const head = crawlTo(late ? 1 : near!);
    const edge = (x: number, up = 0) => project(at, onBack(x, back + 0.2 + up));
    const mark = project(at, onBack(MARK_AT, back + 0.16));
    return {
      bites: Array.from({ length: bitten(late ? 1 : near!) }, (_, n) => {
        const { x, y } = project(at, onBack(biteAt(n), back + RIM_TOP));
        return `translate(${x} ${y}) scale(${scale * biteSize(n)})`;
      }),
      mark: `translate(${mark.x} ${mark.y}) scale(${scale})`,
      gold: markBits(late),
      parts: Array.from({ length: 5 }, (_, n) =>
        go(edge(head - 0.42 - n * 0.32), late ? 1.2 : 1 - n * 0.09),
      ),
      head: go(edge(head, 0.12)),
      face: headBits(late),
    };
  });
}
