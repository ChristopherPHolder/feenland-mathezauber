import { Component, computed, inject, input } from '@angular/core';
import { FilmCaption } from '@feenland/ui';
import { LocaleService } from '../../core/locale';
import { demoFilm } from '../../shared/demo-film';
import { pileItems } from './mine-frame';
import { fences, type Order, orderText, Piles, pilesOf, target, valueOf } from './mine-math';
import { mineText, MineMessageKey } from './mine-messages';

/**
 * What a film shows: filling two piles, three, or three with an empty one; changing one pile of a
 * full cart; ten gems that fuse, or ten bars; a bar that cracks, or a block; rolling to a shelf;
 * a sum on paper with the small 1 going up, or a digit that gives ten; numbers put in a line; a
 * messy cart; a missing number; a number riddle; the wrong digit of a finished sum.
 */
export type DemoKind =
  | 'pair'
  | 'build'
  | 'gap'
  | 'step'
  | 'add'
  | 'bigAdd'
  | 'sub'
  | 'bigSub'
  | 'round'
  | 'paperAdd'
  | 'paperSub'
  | 'line'
  | 'tidy'
  | 'missing'
  | 'riddle'
  | 'check';

/** The film for an order: the same kind of work, with as many piles as the cart has. */
export function filmFor(order: Order, places: 2 | 3 | 4, paper = false): DemoKind {
  if (paper) return order.kind === 'add' ? 'paperAdd' : 'paperSub';
  switch (order.kind) {
    case 'build':
      if (places === 2) return 'pair';
      return pilesOf(order.a).slice(0, 2).includes(0) ? 'gap' : 'build';
    case 'add':
      return places === 2 ? 'add' : 'bigAdd';
    case 'sub':
      return places === 2 ? 'sub' : 'bigSub';
    default:
      return order.kind;
  }
}

/** How many piles the film's cart has. */
export const filmPlaces = (kind: DemoKind): 2 | 3 =>
  ['pair', 'add', 'sub', 'round'].includes(kind) ? 2 : 3;

interface Shot {
  readonly cart: Piles;
  readonly other?: Piles;
  readonly caption: MineMessageKey;
  /** The button the finger presses in this shot, already worded. */
  readonly tap: MineMessageKey | null;
  /** How much of this pile is paid, when the pay is made pile by pile. */
  readonly pay?: number;
  /** A pile glows: ten gems to fuse, a short pile, the deciding pile. */
  readonly glow?: 0 | 1 | 2;
  /** The cart rolls off (sent) or to a shelf (−1 left, 1 right). */
  readonly roll?: number;
  /** On paper: the sum so far, and the spot the finger presses. */
  readonly paper?: PaperShot;
  /** Numbers in a line: how many stand in it already. */
  readonly lined?: number;
}

/** A written sum in the middle of being worked out; columns are ones first. */
interface PaperShot {
  readonly written: readonly number[];
  /** The columns with a small 1 above them. */
  readonly carried?: readonly number[];
  /** Taking away: the top digits that have changed, by column. */
  readonly changed?: Readonly<Partial<Record<0 | 1 | 2, number>>>;
  /** The column being worked on. */
  readonly at: number;
  /** Where the finger is: above a column, on its top digit or under the line. */
  readonly finger?: 'carry' | 'top' | 'under';
  readonly fingerAt?: number;
}

/** The made-up numbers of each film, and the other set for when they are on screen. */
const NUMBERS: Record<DemoKind, readonly [readonly [number, number], readonly [number, number]]> = {
  pair: [
    [35, 0],
    [24, 0],
  ],
  build: [
    [132, 0],
    [213, 0],
  ],
  gap: [
    [204, 0],
    [305, 0],
  ],
  step: [
    [243, 10],
    [325, 100],
  ],
  add: [
    [26, 7],
    [18, 5],
  ],
  bigAdd: [
    [152, 73],
    [164, 52],
  ],
  sub: [
    [32, 5],
    [41, 6],
  ],
  bigSub: [
    [235, 52],
    [318, 43],
  ],
  round: [
    [47, 10],
    [63, 10],
  ],
  paperAdd: [
    [148, 235],
    [257, 128],
  ],
  paperSub: [
    [452, 128],
    [361, 145],
  ],
  line: [
    [34, 0],
    [52, 0],
  ],
  tidy: [
    [134, 0],
    [253, 0],
  ],
  missing: [
    [28, 14],
    [37, 16],
  ],
  riddle: [
    [123, 10],
    [214, 10],
  ],
  check: [
    [148, 235],
    [257, 128],
  ],
};

/** The film's three numbers for a line, smallest first: one without blocks, two that share them. */
const lineNumbers = (a: number) => {
  const [o, t] = pilesOf(a);
  return [a, t * 100 + o, t * 100 + 40] as const;
};

/** The numbers a paper film's captions name: the ones and tens above, below and after the crack. */
function paperValues(kind: DemoKind, a: number, b: number) {
  const [o1, t1, h1] = pilesOf(a);
  const [o2, t2, h2] = pilesOf(b);
  const adding = kind !== 'paperSub';
  const os = o1 + o2;
  const ox = o1 + 10;
  const tx = t1 - 1;
  return {
    ...{ o1, o2, t1, t2, os, ox, tx, t: t1 + t2 },
    ow: adding ? os % 10 : ox - o2,
    tw: adding ? t1 + t2 + 1 : tx - t2,
    hw: adding ? h1 + h2 : h1 - h2,
  };
}

function shots(kind: DemoKind, a: number, b: number): Shot[] {
  const cart: Piles = [0, 0, 0, 0];
  switch (kind) {
    case 'pair': {
      const [o, t] = pilesOf(a);
      return [
        { cart: [0, 0, 0, 0], caption: 'demoBuildLook', tap: null },
        { cart: [0, t, 0, 0], caption: 'demoBuildBars', tap: 'demoTapBar' },
        { cart: [o, t, 0, 0], caption: 'demoBuildGems', tap: 'demoTapGem' },
        { cart: [o, t, 0, 0], caption: 'demoBuildSend', tap: 'demoTapSend', roll: 2 },
      ];
    }
    case 'gap': {
      const [o, , h] = pilesOf(a);
      return [
        { cart: [0, 0, 0, 0], caption: 'demoBuildLook', tap: null },
        { cart: [0, 0, h, 0], caption: 'demoBuildBlocks', tap: 'demoTapBlock' },
        { cart: [0, 0, h, 0], caption: 'demoGapBars', tap: null, glow: 1 },
        { cart: [o, 0, h, 0], caption: 'demoBuildGems', tap: 'demoTapGem' },
        { cart: [o, 0, h, 0], caption: 'demoBuildSend', tap: 'demoTapSend', roll: 2 },
      ];
    }
    case 'step': {
      const place = b === 10 ? 1 : 2;
      const done = pilesOf(a + b);
      return [
        { cart: pilesOf(a), caption: 'demoStepLook', tap: null },
        {
          cart: done,
          caption: place === 1 ? 'demoStepTen' : 'demoStepHundred',
          tap: place === 1 ? 'demoTapBar' : 'demoTapBlock',
          glow: place,
        },
        { cart: done, caption: 'demoStepSame', tap: null },
        { cart: done, caption: 'demoBuildSend', tap: 'demoTapSend', roll: 2 },
      ];
    }
    case 'build': {
      const [o, t, h] = pilesOf(a);
      return [
        { cart: [0, 0, 0, 0], caption: 'demoBuildLook', tap: null },
        { cart: [0, 0, h, 0], caption: 'demoBuildBlocks', tap: 'demoTapBlock' },
        { cart: [0, t, h, 0], caption: 'demoBuildBars', tap: 'demoTapBar' },
        { cart: [o, t, h, 0], caption: 'demoBuildGems', tap: 'demoTapGem' },
        { cart: [o, t, h, 0], caption: 'demoBuildSend', tap: 'demoTapSend', roll: 2 },
      ];
    }
    case 'add': {
      const start = pilesOf(a);
      const poured: Piles = [start[0] + b, start[1], 0, 0];
      return [
        { cart: start, other: pilesOf(b), caption: 'demoAddLook', tap: null },
        { cart: poured, other: [0, 0, 0, 0], caption: 'demoAddPour', tap: 'demoTapPour' },
        { cart: poured, other: [0, 0, 0, 0], caption: 'demoAddTen', tap: null, glow: 0 },
        { cart: pilesOf(a + b), caption: 'demoAddFuse', tap: 'demoTapFuse' },
        { cart: pilesOf(a + b), caption: 'demoAddRead', tap: null },
      ];
    }
    case 'bigAdd': {
      const [o, t, h] = pilesOf(a);
      const [gems, bars] = pilesOf(b);
      const full: Piles = [o + gems, t + bars, h, 0];
      const none: Piles = [0, 0, 0, 0];
      return [
        { cart: pilesOf(a), other: pilesOf(b), caption: 'demoAddLook', tap: null },
        {
          cart: [o + gems, t, h, 0],
          other: [0, bars, 0, 0],
          caption: 'demoAddPour',
          tap: 'demoTapPour',
        },
        { cart: full, other: none, caption: 'demoBigPour', tap: 'demoTapPour' },
        { cart: full, other: none, caption: 'demoBigTen', tap: null, glow: 1 },
        { cart: pilesOf(a + b), caption: 'demoBigFuse', tap: 'demoTapFuse' },
        { cart: pilesOf(a + b), caption: 'demoAddRead', tap: null },
      ];
    }
    case 'bigSub': {
      const [o, t, h] = pilesOf(a);
      const [gems, bars] = pilesOf(b);
      const left = o - gems;
      return [
        { cart: [o, t, h, 0], caption: 'demoBigLook', tap: null },
        { cart: [left, t, h, 0], caption: 'demoBigGems', tap: 'demoTapPay', pay: gems },
        { cart: [left, t, h, 0], caption: 'demoBigShort', tap: null, glow: 1 },
        { cart: [left, t + 10, h - 1, 0], caption: 'demoBigCrack', tap: 'demoTapCrack' },
        { cart: pilesOf(a - b), caption: 'demoBigPay', tap: 'demoTapPay', pay: bars },
        { cart: pilesOf(a - b), caption: 'demoSubRead', tap: null },
      ];
    }
    case 'sub': {
      const start = pilesOf(a);
      const cracked: Piles = [start[0] + 10, start[1] - 1, 0, 0];
      return [
        { cart: start, caption: 'demoSubLook', tap: null },
        { cart: start, caption: 'demoSubShort', tap: null, glow: 0 },
        { cart: cracked, caption: 'demoSubCrack', tap: 'demoTapCrack' },
        { cart: [cracked[0] - b, cracked[1], 0, 0], caption: 'demoSubPay', tap: 'demoTapPay' },
        { cart: pilesOf(a - b), caption: 'demoSubRead', tap: null },
      ];
    }
    case 'paperAdd': {
      const { ow, tw, hw } = paperValues(kind, a, b);
      const tap = null;
      const shot = (caption: MineMessageKey, paper: PaperShot): Shot => ({
        cart,
        caption,
        tap,
        paper,
      });
      return [
        shot('demoPaperLook', { written: [], at: 0 }),
        shot('demoPaperWrite', { written: [ow], at: 0, finger: 'under', fingerAt: 0 }),
        shot('demoPaperCarry', {
          written: [ow],
          carried: [1],
          at: 1,
          finger: 'carry',
          fingerAt: 1,
        }),
        shot('demoPaperTens', {
          written: [ow, tw],
          carried: [1],
          at: 1,
          finger: 'under',
          fingerAt: 1,
        }),
        shot('demoPaperLast', {
          written: [ow, tw, hw],
          carried: [1],
          at: 2,
          finger: 'under',
          fingerAt: 2,
        }),
      ];
    }
    case 'paperSub': {
      const { ow, tw, hw, ox, tx } = paperValues(kind, a, b);
      const changed = { 0: ox, 1: tx };
      const shot = (caption: MineMessageKey, paper: PaperShot): Shot => ({
        cart,
        caption,
        tap: null,
        paper,
      });
      return [
        shot('demoPaperShort', { written: [], at: 0 }),
        shot('demoPaperCrack', { written: [], changed, at: 0, finger: 'top', fingerAt: 1 }),
        shot('demoPaperOnes', { written: [ow], changed, at: 0, finger: 'under', fingerAt: 0 }),
        shot('demoPaperLess', { written: [ow, tw], changed, at: 1, finger: 'under', fingerAt: 1 }),
        shot('demoPaperLast', {
          written: [ow, tw, hw],
          changed,
          at: 2,
          finger: 'under',
          fingerAt: 2,
        }),
      ];
    }
    case 'line': {
      const numbers = lineNumbers(a);
      return [
        { cart, caption: 'demoLineLook', tap: null, lined: 0 },
        { cart: pilesOf(numbers[0]), caption: 'demoLineShort', tap: null, lined: 1 },
        { cart: pilesOf(numbers[1]), caption: 'demoLineSame', tap: null, lined: 2 },
        { cart: pilesOf(numbers[2]), caption: 'demoLineDone', tap: null, lined: 3 },
      ];
    }
    case 'tidy': {
      const [o, t, h] = pilesOf(a);
      const messy: Piles = [o + 10, t - 1, h, 0];
      return [
        { cart: messy, caption: 'demoTidyLook', tap: null },
        { cart: messy, caption: 'demoAddTen', tap: null, glow: 0 },
        { cart: pilesOf(a), caption: 'demoAddFuse', tap: 'demoTapFuse' },
        { cart: pilesOf(a), caption: 'demoTidyRead', tap: null },
      ];
    }
    case 'missing': {
      const done = pilesOf(b);
      return [
        { cart, caption: 'demoMissingLook', tap: null },
        { cart: [10 - (a % 10), 0, 0, 0], caption: 'demoMissingTen', tap: 'demoTapGem' },
        { cart: done, caption: 'demoMissingRest', tap: 'demoTapBar' },
        { cart: done, caption: 'demoMissingDone', tap: 'demoTapSend', roll: 2 },
      ];
    }
    case 'riddle': {
      const [, t, h] = pilesOf(a);
      return [
        { cart, caption: 'demoRiddleLook', tap: null },
        { cart: [0, t, h, 0], caption: 'demoRiddleSure', tap: 'demoTapBar' },
        { cart: pilesOf(a), caption: 'demoRiddleRest', tap: 'demoTapGem' },
        { cart: pilesOf(a), caption: 'demoBuildSend', tap: 'demoTapSend', roll: 2 },
      ];
    }
    case 'check': {
      const { ow, tw, hw } = paperValues(kind, a, b);
      const wrong = [ow, tw - 1, hw];
      const shot = (caption: MineMessageKey, paper: PaperShot): Shot => ({
        cart,
        caption,
        tap: null,
        paper,
      });
      return [
        shot('demoCheckLook', { written: wrong, at: 0 }),
        shot('demoCheckOnes', { written: wrong, carried: [1], at: 0 }),
        shot('demoCheckTens', { written: wrong, carried: [1], at: 1 }),
        shot('demoCheckTap', {
          written: wrong,
          carried: [1],
          at: 1,
          finger: 'under',
          fingerAt: 1,
        }),
        shot('demoAddRead', { written: [ow, tw, hw], carried: [1], at: 1 }),
      ];
    }
    case 'round': {
      const up = a % 10 >= 5;
      return [
        { cart: pilesOf(a), caption: 'demoRoundLook', tap: null },
        { cart: pilesOf(a), caption: up ? 'demoRoundUp' : 'demoRoundDown', tap: null, glow: 0 },
        { cart: pilesOf(a), caption: 'demoRoundRoll', tap: null, roll: up ? 1 : -1 },
      ];
    }
  }
}

/** The kind of order a film is about. */
const ORDER_KIND: Readonly<Record<DemoKind, Order['kind']>> = {
  pair: 'build',
  build: 'build',
  gap: 'build',
  step: 'step',
  add: 'add',
  bigAdd: 'add',
  sub: 'sub',
  bigSub: 'sub',
  round: 'round',
  paperAdd: 'add',
  paperSub: 'sub',
  line: 'line',
  tidy: 'tidy',
  missing: 'missing',
  riddle: 'riddle',
  check: 'add',
};

const STEP_MS = 1700;
const CART_WIDTH = 210;

/**
 * A tiny "how to play" film in the game's own pieces, one per kind of order: build a number
 * from blocks, bars and gems; change one pile; pour two carts and fuse a pile of ten; crack a bar
 * or a block to pay; roll a cart to the nearer shelf. It never shows a pile the level's cart does
 * not have. The numbers are made up (26 + 7, or 18 + 5 when that is the
 * order on screen), so it shows how to play without giving an answer away. It plays once and
 * waits on the last picture; the button plays it again or pauses it.
 */
@Component({
  selector: 'app-mine-demo',
  imports: [FilmCaption],
  template: `
    <svg class="film" viewBox="0 0 320 200" [attr.data-kind]="kind()" aria-hidden="true">
      <rect class="cave" width="320" height="200" rx="16" />
      <path class="vein" d="M18 30l14-10 8 14zM270 26l12-12 6 16zM150 14l8-8 6 10z" />
      <rect class="floor" y="176" width="320" height="24" />
      <path class="rail" d="M0 184h320M0 192h320" />
      @if (sheet(); as sheet) {
        <rect class="paper" x="72" y="6" width="180" height="188" rx="12" />
        @for (column of sheet.columns; track column.place) {
          @if (column.now) {
            <rect class="now" [attr.x]="column.x - 19" y="14" width="38" height="172" rx="10" />
          }
          @if (column.carried) {
            <text class="small" [attr.x]="column.x" y="38">1</text>
          }
          @if (column.changed !== null) {
            <text class="small is-changed" [attr.x]="column.x" y="38">{{ column.changed }}</text>
            <path class="strike" [attr.d]="'M' + (column.x - 12) + ' 74l24-18'" />
          }
          <text class="number" [attr.x]="column.x" y="76">{{ column.top }}</text>
          <text class="number" [attr.x]="column.x" y="116">{{ column.under }}</text>
          @if (column.written !== null) {
            <text class="number is-written" [attr.x]="column.x" y="168">{{ column.written }}</text>
          }
        }
        <text class="number" x="96" y="116">{{ sheet.op }}</text>
        <path class="line" d="M84 128h158" />
        @if (sheet.finger; as finger) {
          <path
            class="finger is-moving"
            [style.--x.px]="finger.x"
            [style.--y.px]="finger.y - 8"
            [attr.d]="fingerPath"
          />
        }
      } @else if (kind() !== 'line') {
        <g class="scroll">
          <rect x="12" y="12" width="118" height="40" rx="10" />
          <text x="71" y="39" [class.is-long]="order().length > 9">{{ order() }}</text>
        </g>
      }
      @if (lineSigns(); as signs) {
        @for (sign of signs; track sign.value) {
          <g class="shelf">
            <rect [attr.x]="sign.shelf - 38" y="68" width="76" height="7" rx="3" />
          </g>
          <g
            class="sign"
            [class.is-taken]="sign.taken"
            [style.--x.px]="sign.x"
            [style.--y.px]="sign.y"
          >
            <rect x="-28" y="-15" width="56" height="30" rx="8" />
            <text y="7">{{ sign.value }}</text>
          </g>
          @if (sign.last) {
            <path
              class="finger is-moving"
              [style.--x.px]="sign.x + 6"
              [style.--y.px]="sign.y"
              [attr.d]="fingerPath"
            />
          }
        }
      }
      @if (kind() === 'round') {
        @for (shelf of shelfSpots(); track shelf.value) {
          <g class="shelf">
            <rect [attr.x]="shelf.x - 40" y="82" width="80" height="8" rx="3" />
            <text [attr.x]="shelf.x" y="76">{{ shelf.value }}</text>
          </g>
        }
      }
      @if (shot().tap; as tap) {
        <g class="tap" [attr.data-step]="step()">
          <rect x="186" y="14" width="122" height="34" rx="17" />
          <text x="247" y="36">{{ t(tap, tapValues()) }}</text>
          <path class="finger" transform="translate(270 37)" [attr.d]="fingerPath" />
        </g>
      }
      @if (otherItems().length) {
        <g class="cart other" transform="translate(14 90) scale(0.42)">
          <path class="body" [attr.d]="cartPath" />
          @for (item of otherItems(); track item.kind + item.index) {
            @if (item.kind === 'gem') {
              <path
                class="gem"
                [style.--x.px]="item.x"
                [style.--y.px]="152 + item.y"
                d="M0-6 5-1 0 6-5-1z"
              />
            } @else {
              <rect
                class="bar"
                [style.--x.px]="item.x - 3"
                [style.--y.px]="114 + item.y"
                [attr.width]="barWidth()"
                height="42"
                rx="2.5"
              />
            }
          }
        </g>
      }
      @if (!sheet()) {
        <g class="cart" [style.--roll]="shot().roll ?? 0" [style.--x.px]="cartX()">
          <path class="body" [attr.d]="cartPath" />
          @for (slot of slots(); track slot.place) {
            <rect
              class="slot"
              [class.is-glow]="shot().glow === slot.place"
              [attr.x]="slot.x + 3"
              y="72"
              [attr.width]="slot.width - 6"
              height="92"
              rx="10"
            />
          }
          @for (item of items(); track item.kind + item.index) {
            @switch (item.kind) {
              @case ('gem') {
                <path
                  class="gem"
                  [style.--x.px]="item.x"
                  [style.--y.px]="152 + item.y"
                  d="M0-6 5-1 0 6-5-1z"
                />
              }
              @case ('bar') {
                <rect
                  class="bar"
                  [style.--x.px]="item.x - 3"
                  [style.--y.px]="114 + item.y"
                  [attr.width]="barWidth()"
                  height="42"
                  rx="2.5"
                />
              }
              @case ('block') {
                <rect
                  class="block"
                  [style.--x.px]="item.x - 6.5"
                  [style.--y.px]="142 + item.y"
                  width="13"
                  height="13"
                  rx="2"
                />
              }
            }
          }
          <circle class="wheel" cx="40" cy="172" r="9" />
          <circle class="wheel" cx="170" cy="172" r="9" />
        </g>
      }
    </svg>
    <div class="controls">
      <p class="caption" aria-hidden="true">
        <ui-film-caption [text]="t(shot().caption, values())" [all]="captions()" />
      </p>
      <button
        type="button"
        class="replay"
        [attr.aria-label]="t(playing() ? 'demoPause' : 'demoReplay')"
        [title]="t(playing() ? 'demoPause' : 'demoReplay')"
        (click)="toggle()"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          @if (playing()) {
            <path d="M8 5v14M16 5v14" />
          } @else {
            <path d="M7 4v16l13-8z" />
          }
        </svg>
      </button>
    </div>
    <p class="sr-only">{{ t(summaryKey(), values()) }}</p>
  `,
  styleUrl: './mine-demo.css',
})
export class MineDemo {
  private readonly i = inject(LocaleService);
  readonly kind = input<DemoKind>('add');
  /** Use the other made-up numbers, because the order on screen uses the usual ones. */
  readonly alternate = input(false);

  /** Does an order use a film's usual numbers? Then the film shows the other set. */
  static clashes(kind: DemoKind, a: number, b: number): boolean {
    const [first] = NUMBERS[kind];
    // A line is built from the digits of its first number, in every order.
    if (kind === 'line')
      return pilesOf(first[0])
        .slice(0, 2)
        .every((n) => `${a}`.includes(`${n}`));
    const alone = ['pair', 'build', 'gap', 'round', 'tidy', 'riddle'].includes(kind);
    return a === first[0] && (alone || b === first[1]);
  }

  private readonly numbers = computed(() => NUMBERS[this.kind()][this.alternate() ? 1 : 0]);
  private readonly film = computed(() => shots(this.kind(), ...this.numbers()));
  private readonly player = demoFilm(() => this.film().map(() => STEP_MS));
  protected readonly step = this.player.step;
  protected readonly playing = this.player.playing;
  protected readonly shot = computed(
    () => this.film()[Math.min(this.step(), this.film().length - 1)],
  );
  protected readonly fingerPath =
    'M10 18V4a3.5 3.5 0 0 1 7 0v10l7 1.6a4 4 0 0 1 2.8 4.5L25.4 30a7 7 0 0 1-7 5.8H12a7 7 0 0 1-5.6-3L1 26a3 3 0 0 1 4.6-3.9L10 26z';
  protected readonly cartPath = `M0 100h${CART_WIDTH}l-12 64H12z`;
  protected readonly values = computed((): Record<string, string | number> => {
    const [a, b] = this.numbers();
    const kind = this.kind();
    if (kind === 'line') return { x: a, sum: lineNumbers(a).join(' < ') };
    const n = target({ kind: ORDER_KIND[kind], a, b });
    if (kind === 'missing') {
      const u = 10 - (a % 10);
      return { a, b, u, r: a + u, v: b - u, c: a + b };
    }
    if (kind === 'riddle') {
      const [low, high] = fences({ kind, a, b });
      const [gems, bars, blocks] = pilesOf(a);
      return { a, low, high, gems, bars, blocks, n: gems + bars + blocks };
    }
    if (kind === 'paperAdd' || kind === 'paperSub' || kind === 'check')
      return { a, b, n, ...paperValues(kind, a, b) };
    const [gems, bars, blocks] = pilesOf(a);
    return { a, b, n, gems, bars, blocks };
  });
  protected readonly tapValues = computed(() => {
    const pay = this.shot().pay;
    return pay === undefined ? this.values() : { ...this.values(), b: pay };
  });
  /** Every caption, so the box can hold the tallest one and the page never moves. */
  protected readonly captions = computed(() =>
    this.film().map((shot) => this.t(shot.caption, this.values())),
  );
  protected readonly order = computed(() => {
    const [a, b] = this.numbers();
    switch (this.kind()) {
      case 'step':
      case 'add':
      case 'bigAdd':
        return `${a} + ${b}`;
      case 'sub':
      case 'bigSub':
        return `${a} − ${b}`;
      case 'tidy':
        return orderText({ kind: 'tidy', a, b, piles: this.film()[0].cart });
      case 'missing':
      case 'riddle':
        return orderText({ kind: this.kind() as 'missing' | 'riddle', a, b });
      default:
        return String(a);
    }
  });
  protected readonly summaryKey = computed(
    () =>
      ({
        pair: 'demoSummaryPair',
        build: 'demoSummaryBuild',
        gap: 'demoSummaryGap',
        step: 'demoSummaryStep',
        add: 'demoSummaryAdd',
        bigAdd: 'demoSummaryBigAdd',
        sub: 'demoSummarySub',
        bigSub: 'demoSummaryBigSub',
        round: 'demoSummaryRound',
        paperAdd: 'demoSummaryPaperAdd',
        paperSub: 'demoSummaryPaperSub',
        line: 'demoSummaryLine',
        tidy: 'demoSummaryTidy',
        missing: 'demoSummaryMissing',
        riddle: 'demoSummaryRiddle',
        check: 'demoSummaryCheck',
      })[this.kind()] as MineMessageKey,
  );
  /** The written sum of a paper film, hundreds first, as it stands in this shot. */
  protected readonly sheet = computed(() => {
    const paper = this.shot().paper;
    if (!paper) return null;
    const [a, b] = this.numbers();
    const top = pilesOf(a);
    const under = pilesOf(b);
    return {
      op: this.kind() === 'paperSub' ? '−' : '+',
      columns: ([2, 1, 0] as const).map((place) => ({
        place,
        x: 222 - place * 42,
        now: paper.at === place,
        top: top[place],
        changed: paper.changed?.[place] ?? null,
        under: under[place],
        carried: !!paper.carried?.includes(place),
        written: paper.written[place] ?? null,
      })),
      finger: paper.finger
        ? {
            x: 222 - (paper.fingerAt ?? 0) * 42,
            y: { carry: 38, top: 76, under: 172 }[paper.finger],
          }
        : null,
    };
  });
  /** The numbers of the line film where they stand: on their shelf, or in the line at the top. */
  protected readonly lineSigns = computed(() => {
    const done = this.shot().lined;
    if (done === undefined) return null;
    const numbers = lineNumbers(this.numbers()[0]);
    return [1, 2, 0].map((index, shelf) => ({
      value: numbers[index],
      shelf: 60 + shelf * 100,
      x: index < done ? 90 + index * 70 : 60 + shelf * 100,
      y: index < done ? 18 : 51,
      taken: index < done,
      last: index === done - 1,
    }));
  });
  private readonly places = computed(() => filmPlaces(this.kind()));
  protected readonly items = computed(() => this.lay(this.shot().cart));
  protected readonly otherItems = computed(() =>
    this.shot().other ? this.lay(this.shot().other!) : [],
  );
  protected readonly barWidth = computed(() => (this.places() === 3 ? 5 : 6.5));
  /** The piles in their compartments. Three are narrower, so bars and gems move together. */
  private lay(piles: Piles) {
    const places = this.places();
    const room = CART_WIDTH / places;
    const tight = { gem: 0.86, bar: 0.76, block: 1, crystal: 1 };
    return pileItems(piles, places, CART_WIDTH).map((item) => {
      if (places === 2) return item;
      const middle = (places - item.place - 0.5) * room;
      return { ...item, x: middle + (item.x - middle) * tight[item.kind] };
    });
  }
  protected readonly slots = computed(() => {
    const places = this.places();
    const width = CART_WIDTH / places;
    return Array.from({ length: places }, (_, column) => ({
      place: places - 1 - column,
      x: column * width,
      width,
    }));
  });
  protected readonly shelfSpots = computed(() => {
    const low = Math.floor(this.numbers()[0] / 10) * 10;
    return [
      { value: low, x: 70 },
      { value: low + 10, x: 250 },
    ];
  });
  /** Where the cart stands: in the middle, or beside the other cart while adding. */
  protected readonly cartX = computed(() =>
    this.kind() === 'add' || this.kind() === 'bigAdd' ? 104 : 55,
  );

  protected t(key: MineMessageKey, values: Record<string, string | number> = {}) {
    return mineText(this.i.locale(), key, values);
  }

  protected toggle() {
    this.player.toggle();
  }
}

/** For tests: the film's cart total on its last shot is the made-up answer, never the order's. */
export function filmAnswer(kind: DemoKind, alternate: boolean): number {
  const film = shots(kind, ...NUMBERS[kind][alternate ? 1 : 0]);
  const last = film[film.length - 1];
  return last.paper ? Number([...last.paper.written].reverse().join('')) : valueOf(last.cart);
}
