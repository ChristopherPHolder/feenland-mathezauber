import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  signal,
} from '@angular/core';
import { LocaleService } from '../../core/locale';
import { pileItems } from './mine-frame';
import { Piles, pilesOf, valueOf } from './mine-math';
import { mineText, MineMessageKey } from './mine-messages';

export type DemoKind = 'build' | 'add' | 'sub' | 'round';

interface Shot {
  readonly cart: Piles;
  readonly other?: Piles;
  readonly caption: MineMessageKey;
  /** The button the finger presses in this shot, already worded. */
  readonly tap: MineMessageKey | null;
  /** A pile glows: ten gems to fuse, a short pile, the deciding pile. */
  readonly glow?: 0 | 1 | 2;
  /** The cart rolls off (sent) or to a shelf (−1 left, 1 right). */
  readonly roll?: number;
}

/** The made-up numbers of each film, and the other set for when they are on screen. */
const NUMBERS: Record<DemoKind, readonly [readonly [number, number], readonly [number, number]]> = {
  build: [
    [132, 0],
    [213, 0],
  ],
  add: [
    [26, 7],
    [18, 5],
  ],
  sub: [
    [32, 5],
    [41, 6],
  ],
  round: [
    [47, 10],
    [63, 10],
  ],
};

function shots(kind: DemoKind, a: number, b: number): Shot[] {
  switch (kind) {
    case 'build': {
      const [o, t, h] = pilesOf(a);
      return [
        { cart: [0, 0, 0], caption: 'demoBuildLook', tap: null },
        { cart: [0, 0, h], caption: 'demoBuildBlocks', tap: 'demoTapBlock' },
        { cart: [0, t, h], caption: 'demoBuildBars', tap: 'demoTapBar' },
        { cart: [o, t, h], caption: 'demoBuildGems', tap: 'demoTapGem' },
        { cart: [o, t, h], caption: 'demoBuildSend', tap: 'demoTapSend', roll: 2 },
      ];
    }
    case 'add': {
      const start = pilesOf(a);
      const poured: Piles = [start[0] + b, start[1], 0];
      return [
        { cart: start, other: pilesOf(b), caption: 'demoAddLook', tap: null },
        { cart: poured, other: [0, 0, 0], caption: 'demoAddPour', tap: 'demoTapPour' },
        { cart: poured, other: [0, 0, 0], caption: 'demoAddTen', tap: null, glow: 0 },
        { cart: pilesOf(a + b), caption: 'demoAddFuse', tap: 'demoTapFuse' },
        { cart: pilesOf(a + b), caption: 'demoAddRead', tap: null },
      ];
    }
    case 'sub': {
      const start = pilesOf(a);
      const cracked: Piles = [start[0] + 10, start[1] - 1, 0];
      return [
        { cart: start, caption: 'demoSubLook', tap: null },
        { cart: start, caption: 'demoSubShort', tap: null, glow: 0 },
        { cart: cracked, caption: 'demoSubCrack', tap: 'demoTapCrack' },
        { cart: [cracked[0] - b, cracked[1], 0], caption: 'demoSubPay', tap: 'demoTapPay' },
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

const STEP_MS = 1700;
const CART_WIDTH = 210;

/**
 * A tiny "how to play" film in the game's own pieces, one per kind of order: build a number
 * from blocks, bars and gems; pour two carts and fuse ten gems into a bar; crack a bar to pay;
 * roll a cart to the nearer shelf. The numbers are made up (26 + 7, or 18 + 5 when that is the
 * order on screen), so it shows how to play without giving an answer away. It plays once and
 * waits on the last picture; the button plays it again or pauses it.
 */
@Component({
  selector: 'app-mine-demo',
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
          <text x="247" y="36">{{ t(tap, values()) }}</text>
          <path
            class="finger"
            transform="translate(268 30)"
            d="M10 18V4a3.5 3.5 0 0 1 7 0v10l7 1.6a4 4 0 0 1 2.8 4.5L25.4 30a7 7 0 0 1-7 5.8H12a7 7 0 0 1-5.6-3L1 26a3 3 0 0 1 4.6-3.9L10 26z"
          />
        </g>
      }
      @if (otherItems().length) {
        <g class="cart other" transform="translate(14 90) scale(0.42)">
          <path class="body" [attr.d]="cartPath" />
          @for (item of otherItems(); track item.kind + item.index) {
            <path
              class="gem"
              [attr.transform]="'translate(' + item.x + ' ' + (152 + item.y) + ')'"
              d="M0-6 5-1 0 6-5-1z"
            />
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
                width="6.5"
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
      <p class="caption" aria-hidden="true">{{ t(shot().caption, values()) }}</p>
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
    return kind === 'build' || kind === 'round' ? a === first[0] : a === first[0] && b === first[1];
  }

  protected readonly step = signal(0);
  protected readonly playing = signal(false);
  private readonly numbers = computed(() => NUMBERS[this.kind()][this.alternate() ? 1 : 0]);
  private readonly film = computed(() => shots(this.kind(), ...this.numbers()));
  protected readonly shot = computed(
    () => this.film()[Math.min(this.step(), this.film().length - 1)],
  );
  protected readonly cartPath = `M0 100h${CART_WIDTH}l-12 64H12z`;
  protected readonly values = computed(() => {
    const [a, b] = this.numbers();
    const kind = this.kind();
    const n =
      kind === 'add'
        ? a + b
        : kind === 'sub'
          ? a - b
          : kind === 'round'
            ? Math.round(a / 10) * 10
            : a;
    const [gems, bars, blocks] = pilesOf(a);
    return { a, b, n, gems, bars, blocks };
  });
  protected readonly order = computed(() => {
    const [a, b] = this.numbers();
    switch (this.kind()) {
      case 'add':
        return `${a} + ${b}`;
      case 'sub':
        return `${a} − ${b}`;
      default:
        return String(a);
    }
  });
  protected readonly summaryKey = computed(
    () =>
      ({
        build: 'demoSummaryBuild',
        add: 'demoSummaryAdd',
        sub: 'demoSummarySub',
        round: 'demoSummaryRound',
      })[this.kind()] as MineMessageKey,
  );
  private readonly places = computed(() => (this.kind() === 'build' ? 3 : 2));
  protected readonly items = computed(() => pileItems(this.shot().cart, this.places(), CART_WIDTH));
  protected readonly otherItems = computed(() =>
    this.shot().other ? pileItems(this.shot().other!, 2, CART_WIDTH) : [],
  );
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
  protected readonly cartX = computed(() => (this.kind() === 'add' ? 104 : 55));
  private timer?: ReturnType<typeof setTimeout>;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
    afterNextRender(() => this.play());
  }

  protected t(key: MineMessageKey, values: Record<string, string | number> = {}) {
    return mineText(this.i.locale(), key, values);
  }

  protected toggle() {
    if (this.playing()) {
      clearTimeout(this.timer);
      this.playing.set(false);
    } else this.play();
  }

  /** Plays from the start, or from where a pause left it, and stops on the last picture. */
  private play() {
    clearTimeout(this.timer);
    const last = this.film().length - 1;
    if (this.step() >= last) this.step.set(0);
    this.playing.set(true);
    const next = () => {
      if (this.step() >= this.film().length - 1) {
        this.playing.set(false);
        return;
      }
      this.timer = setTimeout(() => {
        this.step.update((step) => step + 1);
        next();
      }, STEP_MS);
    };
    next();
  }
}

/** For tests: the film's cart total on its last shot is the made-up answer, never the order's. */
export function filmAnswer(kind: DemoKind, alternate: boolean): number {
  const film = shots(kind, ...NUMBERS[kind][alternate ? 1 : 0]);
  return valueOf(film[film.length - 1].cart);
}
