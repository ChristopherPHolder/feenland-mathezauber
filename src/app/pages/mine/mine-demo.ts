import { Component, computed, inject, input } from '@angular/core';
import { FilmCaption } from '@feenland/ui';
import { LocaleService } from '../../core/locale';
import { demoFilm } from '../../shared/demo-film';
import { pileItems } from './mine-frame';
import { type Order, Piles, pilesOf, target, valueOf } from './mine-math';
import { mineText, MineMessageKey } from './mine-messages';

/**
 * What a film shows: filling two piles, three, or three with an empty one; changing one pile of a
 * full cart; ten gems that fuse, or ten bars; a bar that cracks, or a block; rolling to a shelf.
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
  | 'round';

/** The film for an order: the same kind of work, with as many piles as the cart has. */
export function filmFor(order: Order, places: 2 | 3 | 4): DemoKind {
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
};

function shots(kind: DemoKind, a: number, b: number): Shot[] {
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
      <g class="scroll">
        <rect x="12" y="12" width="118" height="40" rx="10" />
        <text x="71" y="39">{{ order() }}</text>
      </g>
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
          <path
            class="finger"
            transform="translate(270 37)"
            d="M10 18V4a3.5 3.5 0 0 1 7 0v10l7 1.6a4 4 0 0 1 2.8 4.5L25.4 30a7 7 0 0 1-7 5.8H12a7 7 0 0 1-5.6-3L1 26a3 3 0 0 1 4.6-3.9L10 26z"
          />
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
    const alone = ['pair', 'build', 'gap', 'round'].includes(kind);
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
  protected readonly cartPath = `M0 100h${CART_WIDTH}l-12 64H12z`;
  protected readonly values = computed(() => {
    const [a, b] = this.numbers();
    const kind = this.kind();
    const n = target({ kind: ORDER_KIND[kind], a, b });
    const [gems, bars, blocks] = pilesOf(a);
    return { a, b, n, gems, bars, blocks };
  });
  protected readonly tapValues = computed(() => {
    const { b, ...values } = this.values();
    return { ...values, b: this.shot().pay ?? b };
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
      })[this.kind()] as MineMessageKey,
  );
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
  return valueOf(film[film.length - 1].cart);
}
