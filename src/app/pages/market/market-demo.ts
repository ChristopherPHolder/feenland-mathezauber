import { Component, computed, inject, input } from '@angular/core';
import { FilmCaption, FilmControls } from '@feenland/ui';
import { LocaleService } from '../../core/locale';
import { Hero } from '../../core/players/hero';
import { demoFilm } from '../../shared/demo-film';
import { MONEY_LOOK } from './market-frame';
import type { MarketSkill } from './market-levels';
import { marketText, MarketMessageKey } from './market-messages';
import { Denomination, EURO, formatMoney, writeMoney } from './market-money';

/**
 * The films: paying coin by coin, enough?, counting up to what's left, adding a list; and with
 * cents: small coins, counting up to a whole euro, and reading the digits of a price tag.
 */
export type Film =
  | 'pay'
  | 'enough'
  | 'left'
  | 'total'
  | 'small'
  | 'full'
  | 'comma'
  // Clever shopping: sharing out a price, comparing two offers, and filling a list.
  | 'one'
  | 'better'
  | 'packs';

export function filmFor(skill: MarketSkill): Film {
  switch (skill) {
    case 'coinByCoin':
    case 'notes':
      return 'pay';
    case 'enough':
    case 'spree':
      return 'enough';
    case 'left':
    case 'change10':
    case 'change20':
    case 'till':
    case 'jar':
      return 'left';
    case 'cents':
    case 'bakery':
      return 'small';
    case 'fullEuro':
    case 'centTill':
      return 'full';
    case 'comma':
    case 'one':
    case 'better':
    case 'packs':
      return skill;
    default:
      return 'total';
  }
}

/**
 * The made-up numbers of each film, in euros, and another set for when the turn on screen
 * uses the same price: a film must never show how to solve the question being asked.
 */
export const FILM_NUMBERS = {
  pay: [
    { price: 5, coins: [200, 200, 100] as Denomination[] },
    { price: 4, coins: [200, 100, 100] as Denomination[] },
  ],
  enough: [
    { purse: [500, 200] as Denomination[], yes: 6, no: 9 },
    { purse: [500, 200, 100] as Denomination[], yes: 7, no: 10 },
  ],
  left: [
    { price: 5, purse: 8 },
    { price: 6, purse: 9 },
  ],
  total: [
    { a: 3, b: 4 },
    { a: 2, b: 5 },
  ],
  small: [
    { price: 0.75, coins: [50, 20, 5] as Denomination[] },
    { price: 0.8, coins: [50, 20, 10] as Denomination[] },
  ],
  full: [
    { price: 0.7, purse: 1 },
    { price: 0.8, purse: 1 },
  ],
  comma: [
    { whole: 1, digit: 4 },
    { whole: 2, digit: 5 },
  ],
  /** So many for a price: what one costs, in the end. */
  one: [
    { count: 3, one: 2 },
    { count: 3, one: 3 },
  ],
  better: [
    [
      { count: 2, one: 3 },
      { count: 4, one: 2 },
    ],
    [
      { count: 3, one: 3 },
      { count: 5, one: 1 },
    ],
  ],
  /** Four places: single ones, or a pack of three and a single one. */
  packs: [
    { one: 3, pack: 7 },
    { one: 4, pack: 9 },
  ],
} as const;

/** Whether the turn on screen (prices in cents) would be answered by the usual film. */
export function filmClash(film: Film, prices: readonly number[]): boolean {
  const used = new Set(prices.map((price) => price / EURO));
  const usual = FILM_NUMBERS;
  switch (film) {
    case 'pay':
      return used.has(usual.pay[0].price);
    case 'enough':
      return used.has(usual.enough[0].yes) || used.has(usual.enough[0].no);
    case 'left':
      return used.has(usual.left[0].price);
    case 'total':
      return used.has(usual.total[0].a + usual.total[0].b);
    case 'small':
      return used.has(usual.small[0].price);
    case 'full':
      return used.has(usual.full[0].price);
    case 'one':
      return used.has(usual.one[0].count * usual.one[0].one);
    case 'better':
      return usual.better[0].every(({ count, one }) => used.has(count * one));
    case 'packs':
      return used.has(usual.packs[0].pack);
    case 'comma': {
      const { whole, digit } = usual.comma[0];
      return used.has(whole + digit / 10) || used.has(whole + digit / 100);
    }
  }
}

const STEPS: Record<Film, readonly number[]> = {
  pay: [1100, 1000, 1000, 1000, 2600],
  enough: [1200, 1400, 1800, 1400, 2600],
  left: [1300, 900, 900, 900, 2600],
  total: [1300, 900, 900, 900, 2600],
  small: [1100, 1000, 1000, 1000, 2600],
  full: [1300, 900, 900, 900, 2600],
  comma: [1500, 1700, 1900, 1900, 3000],
  one: [1400, 1300, 1300, 2800],
  better: [1500, 1900, 1900, 3000],
  packs: [1300, 1900, 1500, 3000],
};
const CAPTIONS: Record<Film, readonly MarketMessageKey[]> = {
  pay: ['demoPay1', 'demoPay1', 'demoPay1', 'demoPay1', 'demoPay2'],
  enough: ['demoEnough1', 'demoEnough1', 'demoEnough2', 'demoEnough1', 'demoEnough2'],
  left: ['demoLeft1', 'demoLeft2', 'demoLeft2', 'demoLeft2', 'demoLeft3'],
  total: ['demoTotal1', 'demoTotal2', 'demoTotal2', 'demoTotal2', 'demoTotal3'],
  small: ['demoPay1', 'demoPay1', 'demoPay1', 'demoPay1', 'demoPay2'],
  full: ['demoFull1', 'demoFull2', 'demoFull2', 'demoFull2', 'demoFull3'],
  one: ['demoOne1', 'demoOne2', 'demoOne2', 'demoOne3'],
  better: ['demoBetter1', 'demoBetter2', 'demoBetter2', 'demoBetter3'],
  packs: ['demoPacks1', 'demoPacks2', 'demoPacks3', 'demoPacks3'],
  comma: ['demoComma1', 'demoComma2', 'demoComma3', 'demoComma4', 'demoComma5'],
};
/** The little number track of the counting films: 0 to 10 (or 0 to 100 c) across the picture. */
const trackX = (n: number) => 30 + n * 26;

/**
 * A tiny "how to shop" film made from the game's own pieces, so a child sees the move instead
 * of reading about it: coins hopping onto the tray as they are counted, a purse checked
 * against two prices, hops counted up from the price to the purse, and two prices counted on.
 * The numbers are made up. It plays once by itself and waits on the last picture; the play
 * button under it pauses it or plays it again, as in every game's film. Under calm motion it
 * still steps, without the hops.
 */
@Component({
  selector: 'app-market-demo',
  imports: [FilmCaption, FilmControls],
  template: `
    <svg class="film" viewBox="0 0 320 200" aria-hidden="true" [attr.data-step]="step()">
      <rect class="wall" width="320" height="200" rx="16" />
      <rect class="counter" x="0" y="150" width="320" height="50" />
      @switch (scene()) {
        @case ('pay') {
          <g class="tag" transform="translate(222 22)">
            <rect width="78" height="40" rx="10" />
            <text x="39" y="27">🍯 {{ money(pay().price) }}</text>
          </g>
          <rect class="tray" x="40" y="96" width="190" height="44" rx="10" />
          @for (coin of pay().coins; track $index) {
            <g
              class="coin"
              [style.transform]="
                'translate(' +
                (step() > $index ? 70 + $index * 50 : 60 + $index * 46) +
                'px,' +
                (step() > $index ? 118 : 176) +
                'px)'
              "
            >
              <circle r="17" [attr.fill]="look(coin).rim" />
              <circle r="12" [attr.fill]="look(coin).fill" />
              <text y="5" [class.cents]="coin < 100">{{ face(coin) }}</text>
            </g>
          }
          @if (step() >= 1 && step() <= 3) {
            <g class="bubble" transform="translate(150 70)">
              <rect x="-40" y="-18" width="80" height="30" rx="15" />
              <text y="4">{{ money(running(step())) }}</text>
            </g>
          }
          @if (step() === 4) {
            <g class="pay-chip" transform="translate(262 116)">
              <rect x="-40" y="-18" width="80" height="36" rx="18" />
              <text y="6">✓</text>
            </g>
          }
        }
        @case ('enough') {
          <g class="purse" transform="translate(24 60)">
            <path d="M0 18h100l-8 62H8z" />
            <path class="clasp" d="M30 18a20 20 0 0 1 40 0" />
            @for (coin of enough().purse; track $index) {
              @if (coin >= 500) {
                <rect
                  [attr.x]="8 + $index * 30"
                  y="34"
                  width="42"
                  height="24"
                  rx="3"
                  [attr.fill]="look(coin).fill"
                  [attr.stroke]="look(coin).rim"
                  stroke-width="2"
                />
                <text [attr.x]="29 + $index * 30" y="51">{{ coin / 100 }}</text>
              } @else {
                <circle [attr.cx]="30 + $index * 30" cy="64" r="12" [attr.fill]="look(coin).rim" />
                <circle [attr.cx]="30 + $index * 30" cy="64" r="8" [attr.fill]="look(coin).fill" />
                <text [attr.x]="30 + $index * 30" y="68" class="small">{{ coin / 100 }}</text>
              }
            }
          </g>
          @if (step() >= 1) {
            <g class="bubble" transform="translate(74 40)">
              <rect x="-36" y="-18" width="72" height="30" rx="15" />
              <text y="4">{{ money(enoughTotal()) }}</text>
            </g>
          }
          <g class="tag" transform="translate(200 40)">
            <rect width="96" height="44" rx="10" />
            <text x="48" y="29">
              {{ step() < 3 ? '🧸' : '🪁' }} {{ money(step() < 3 ? enough().yes : enough().no) }}
            </text>
          </g>
          @if (step() === 2) {
            <text class="mark yes" x="248" y="132">✓</text>
          }
          @if (step() === 4) {
            <text class="mark no" x="248" y="132">✗</text>
          }
        }
        @case ('one') {
          <g class="tag" transform="translate(116 14)">
            <rect width="88" height="38" rx="10" />
            <text x="44" y="26">{{ money(one().count * one().one) }}</text>
          </g>
          @for (at of upTo(one().count); track at) {
            <g [attr.transform]="'translate(' + spread(at, one().count, 80) + ' 0)'">
              <text class="ware" y="104">🎀</text>
              @for (coin of upTo(sharedOut()); track coin) {
                <g
                  class="coin"
                  [attr.transform]="'translate(' + (coin - (one().one - 1) / 2) * 25 + ' 132)'"
                >
                  <circle r="12" [attr.fill]="look(100).rim" />
                  <circle r="9" [attr.fill]="look(100).fill" />
                  <text y="4">1</text>
                </g>
              }
              @if (step() === 3) {
                <g class="bubble" transform="translate(0 182)">
                  <rect x="-30" y="-16" width="60" height="28" rx="14" />
                  <text y="4">{{ money(one().one) }}</text>
                </g>
              }
            </g>
          }
        }
        @case ('better') {
          @for (offer of better(); track $index) {
            <g [attr.transform]="'translate(' + (82 + $index * 156) + ' 0)'">
              <g class="tag" transform="translate(-68 20)">
                <rect width="136" height="118" rx="14" />
                @if (step() === 3 && $index) {
                  <rect class="winner" x="-4" y="-4" width="144" height="126" rx="17" />
                }
                @for (at of upTo(offer.count); track at) {
                  <text
                    class="ware small-ware"
                    [attr.x]="68 + ((at % 3) - (offer.count === 2 ? 0.5 : 1)) * 38"
                    [attr.y]="38 + Math.floor(at / 3) * 34"
                  >
                    🍎
                  </text>
                }
                <text x="68" y="108" class="price">{{ money(offer.count * offer.one) }}</text>
              </g>
              @if (step() > $index) {
                <g class="bubble" transform="translate(0 172)">
                  <rect x="-52" y="-18" width="104" height="34" rx="17" />
                  <text y="5">1 🍎 = {{ money(offer.one) }}</text>
                </g>
              }
            </g>
          }
        }
        @case ('packs') {
          @for (at of upTo(4); track at) {
            <g [attr.transform]="'translate(' + spread(at, 4, 50) + ' 40)'">
              <rect class="place" x="-20" y="-20" width="40" height="40" rx="9" />
              @if (step()) {
                <text class="ware small-ware" y="10">🍪</text>
              }
            </g>
          }
          @if (step() > 1) {
            <rect class="winner" x="62" y="14" width="146" height="52" rx="13" />
          }
          @for (line of packLines(); track $index) {
            @if (step() > $index) {
              <g class="tag" [attr.transform]="'translate(' + (18 + $index * 146) + ' 92)'">
                <rect width="138" height="58" rx="12" />
                @if (step() === 3 && $index) {
                  <rect class="winner" x="-4" y="-4" width="146" height="66" rx="15" />
                }
                <text x="69" y="24" class="small">{{ line.sum }}</text>
                <text x="69" y="47">= {{ money(line.total) }}</text>
              </g>
            }
          }
        }
        @case ('comma') {
          @for (tag of tags(); track $index) {
            <g [attr.transform]="'translate(' + (12 + $index * 154) + ' 0)'">
              <g class="tag" transform="translate(16 18)">
                <rect width="110" height="44" rx="10" />
                @if (step() === 4 && !$index) {
                  <rect class="winner" x="-4" y="-4" width="118" height="52" rx="13" />
                }
                <text x="55" y="30" class="price">
                  @for (mark of tag.marks; track $index) {
                    <tspan [class.lit]="mark.part === step()">{{ mark.text }}</tspan>
                  }
                </text>
              </g>
              @for (coin of tag.coins; track $index) {
                @if (step() >= coin.part) {
                  <g class="coin" [attr.transform]="'translate(' + coin.x + ' ' + coin.y + ')'">
                    <circle [attr.r]="coin.r" [attr.fill]="look(coin.value).rim" />
                    <circle [attr.r]="coin.r * 0.72" [attr.fill]="look(coin.value).fill" />
                    <text y="4" class="cents">{{ face(coin.value) }}</text>
                  </g>
                }
              }
            </g>
          }
          @if (step() === 4) {
            <text class="mark yes more" x="160" y="58">&gt;</text>
          }
        }
        @default {
          <path class="track" [attr.d]="'M' + trackX(0) + ' 118H' + trackX(10)" />
          @for (n of ticks; track n) {
            <path class="tick" [attr.d]="'M' + trackX(n) + ' 110v16'" />
            <text class="small" [attr.x]="trackX(n)" y="142">{{ n * unit() }}</text>
          }
          <g class="flag start" [attr.transform]="'translate(' + trackX(start()) + ' 108)'">
            <rect x="-28" y="-62" width="56" height="28" rx="8" />
            <text y="-42">{{ startLabel() }}</text>
          </g>
          @for (hop of hops(); track hop) {
            @if (step() > $index) {
              <path class="hop" [attr.d]="'M' + trackX(hop - 1) + ' 110q13 -26 26 0'" />
              <circle class="hop-dot" [attr.cx]="trackX(hop) - 13" cy="92" r="9" />
              <text class="small hop-n" [attr.x]="trackX(hop) - 13" y="96">
                {{ ($index + 1) * unit() }}
              </text>
            }
          }
          @if (scene() === 'left') {
            <g class="flag end" [attr.transform]="'translate(' + trackX(goal()) + ' 108)'">
              <rect x="-28" y="-62" width="56" height="28" rx="8" />
              <text y="-42">{{ film() === 'full' ? money(1) : '👛' }}</text>
            </g>
          }
          @if (step() === 4) {
            <g class="bubble" transform="translate(160 176)">
              <rect x="-60" y="-18" width="120" height="30" rx="15" />
              <text y="4">{{ resultLabel() }}</text>
            </g>
          }
        }
      }
    </svg>
    <ui-film-controls
      [count]="steps()"
      [current]="step()"
      [playing]="playing()"
      [playLabel]="t('demoReplay')"
      [pauseLabel]="t('demoPause')"
      (toggle)="player.toggle()"
    />
    <p class="caption"><ui-film-caption [text]="caption()" [all]="captions()" /></p>
  `,
  styles: `
    :host {
      display: grid;
      gap: 6px;
      justify-items: center;
      width: 100%;
    }
    .film {
      width: 100%;
      max-width: 420px;
      aspect-ratio: 8 / 5;
    }
    .wall {
      fill: #f6e2c2;
    }
    .counter {
      fill: #c99a62;
    }
    text {
      font: 600 16px var(--font-sans);
      text-anchor: middle;
      fill: var(--ink);
    }
    .small {
      font-size: 11px;
    }
    .tag rect,
    .flag rect {
      fill: var(--paper);
      stroke: var(--bronze);
      stroke-width: 2;
    }
    .tray {
      fill: #8a5a2b55;
    }
    .coin {
      transition: transform 0.45s cubic-bezier(0.3, 1.4, 0.5, 1);
    }
    .coin text {
      font-size: 13px;
    }
    .coin text.cents {
      font-size: 11px;
    }
    .price {
      font-size: 24px;
    }
    .price .lit {
      fill: var(--pink-deep);
      text-decoration: underline;
    }
    .ware {
      font-size: 34px;
    }
    .small-ware {
      font-size: 24px;
    }
    .place {
      fill: #fff8ec;
      stroke: #b98a52;
      stroke-width: 2;
      stroke-dasharray: 5 4;
    }
    .winner,
    .tag .winner {
      fill: none;
      stroke: var(--success-strong);
      stroke-width: 4;
    }
    .mark.more {
      font-size: 34px;
    }
    .bubble rect {
      fill: var(--gold);
      stroke: var(--gold-deep);
      stroke-width: 2;
    }
    .pay-chip rect {
      fill: var(--pink);
    }
    .pay-chip text {
      fill: var(--paper);
      font-size: 22px;
    }
    .purse path {
      fill: #f7a8c4;
      stroke: var(--pink-deep);
      stroke-width: 2;
    }
    .purse .clasp {
      fill: none;
      stroke: var(--gold-deep);
      stroke-width: 3;
    }
    .mark {
      font-size: 54px;
    }
    .mark.yes {
      fill: var(--success-strong);
    }
    .mark.no {
      fill: var(--pink-deep);
    }
    .track,
    .tick {
      stroke: var(--bronze);
      stroke-width: 3;
      stroke-linecap: round;
    }
    .hop {
      fill: none;
      stroke: var(--pink);
      stroke-width: 3;
      stroke-linecap: round;
    }
    .hop-dot {
      fill: var(--pink);
    }
    .hop-n {
      fill: var(--paper);
    }
    .caption {
      min-height: 2.6em;
      margin: 0;
      font-weight: 600;
      text-align: center;
      line-height: 1.3;
    }
    :host-context(.calm-motion) .coin {
      transition: none;
    }
    @media (prefers-reduced-motion: reduce) {
      .coin {
        transition: none;
      }
    }
  `,
})
export class MarketDemo {
  private readonly i = inject(LocaleService);
  private readonly hero = inject(Hero).words;
  readonly film = input.required<Film>();
  /** The turn on screen uses the usual numbers: show the other set. */
  readonly alternate = input(false);
  protected readonly player = demoFilm(() => STEPS[this.film()]);
  protected readonly step = this.player.step;
  protected readonly playing = this.player.playing;
  /** The numbered steps after the opening shot, the way the other games' films count. */
  protected readonly steps = computed(() => STEPS[this.film()].length - 1);
  protected readonly ticks = Array.from({ length: 11 }, (_, n) => n);
  private readonly set = computed(() => (this.alternate() ? 1 : 0));
  /** Which set the film plays on: the films with cents reuse the tray and the number track. */
  protected readonly scene = computed(() => {
    const film = this.film();
    return film === 'small' ? 'pay' : film === 'full' ? 'left' : film;
  });
  /** What one mark of the number track is worth: 1 €, or 10 c. */
  protected readonly unit = computed(() => (this.film() === 'full' ? 10 : 1));
  protected readonly pay = computed(
    () => FILM_NUMBERS[this.film() === 'small' ? 'small' : 'pay'][this.set()],
  );
  protected readonly enough = computed(() => FILM_NUMBERS.enough[this.set()]);
  protected readonly left = computed(
    () => FILM_NUMBERS[this.film() === 'full' ? 'full' : 'left'][this.set()],
  );
  /** Where the counting ends on the track. */
  protected readonly goal = computed(() => this.left().purse * (this.film() === 'full' ? 10 : 1));
  /**
   * Two price tags with the same digits, "1,40 €" and "1,04 €". Each digit lights up with the
   * coins it stands for: part 1 the euros, 2 the tens of cents, 3 the single cents.
   */
  protected readonly tags = computed(() => {
    const { whole, digit } = FILM_NUMBERS.comma[this.set()];
    return [10, 1].map((worth) => {
      let part = 0;
      const text = formatMoney(whole * EURO + digit * worth, this.i.locale());
      const marks = [...text].map((char) => ({
        text: char,
        part: /\d/.test(char) ? ++part : /[.,]/.test(char) ? 0 : -1,
      }));
      const euros = Array.from({ length: whole }, (_, n) => ({
        value: 100 as Denomination,
        part: 1,
        r: 17,
        x: 71 + (n - (whole - 1) / 2) * 38,
        y: 88,
      }));
      const cents = Array.from({ length: digit }, (_, n) => ({
        value: worth as Denomination,
        part: worth === 10 ? 2 : 3,
        r: 14,
        x: 71 + (n - (digit - 1) / 2) * 28,
        y: 126,
      }));
      return { marks, coins: [...euros, ...cents] };
    });
  });
  protected readonly Math = Math;
  protected readonly one = computed(() => FILM_NUMBERS.one[this.set()]);
  /** How many euros lie under every ribbon by now. */
  protected readonly sharedOut = computed(() =>
    this.step() === 3 ? this.one().one : Math.min(this.step(), this.one().one),
  );
  protected readonly better = computed(() => FILM_NUMBERS.better[this.set()]);
  protected readonly packLines = computed(() => {
    const { one, pack } = FILM_NUMBERS.packs[this.set()];
    const say = (parts: readonly number[]) => ({
      sum: parts.map((euros) => euros).join(' + '),
      total: parts.reduce((sum, euros) => sum + euros, 0),
    });
    return [say([one, one, one, one]), say([pack, one])];
  });
  protected upTo(count: number) {
    return Array.from({ length: count }, (_, n) => n);
  }
  /** The middle of one of so many things beside each other. */
  protected spread(at: number, count: number, apart: number) {
    return 160 + (at - (count - 1) / 2) * apart;
  }
  protected readonly total = computed(() => FILM_NUMBERS.total[this.set()]);
  protected readonly enoughTotal = computed(() =>
    this.enough().purse.reduce((sum: number, coin) => sum + coin / EURO, 0),
  );
  /** Where the counting starts: the price, or the bigger of the two prices. */
  protected readonly start = computed(() =>
    this.film() === 'full'
      ? Math.round(this.left().price * 10)
      : this.film() === 'left'
        ? this.left().price
        : Math.max(this.total().a, this.total().b),
  );
  protected readonly hops = computed(() => {
    const steps =
      this.scene() === 'left'
        ? this.goal() - this.start()
        : Math.min(this.total().a, this.total().b);
    return Array.from({ length: steps }, (_, n) => this.start() + n + 1);
  });
  protected readonly startLabel = computed(() =>
    this.film() === 'full'
      ? this.money(this.left().price)
      : this.film() === 'left'
        ? `🧁 ${this.money(this.left().price)}`
        : this.money(this.start()),
  );
  protected readonly resultLabel = computed(() =>
    this.scene() === 'left'
      ? this.t(this.film() === 'full' ? 'demoFullResult' : 'demoLeftResult', {
          amount: this.money(this.left().purse - this.left().price),
        })
      : this.t('demoTotalResult', { amount: this.money(this.total().a + this.total().b) }),
  );
  /** Every caption, so the box can hold the tallest one and the page never moves. */
  protected readonly captions = computed(() => CAPTIONS[this.film()].map((key) => this.say(key)));
  protected readonly caption = computed(() => this.say(CAPTIONS[this.film()][this.step()]));

  private say(key: MarketMessageKey) {
    const other = Math.min(this.total().a, this.total().b);
    return this.t(key, { n: this.money(other) });
  }

  protected t(key: MarketMessageKey, values: Record<string, string | number> = {}) {
    return marketText(this.i.locale(), this.hero(), key, values);
  }
  protected money(euros: number) {
    return writeMoney(Math.round(euros * EURO), this.i.locale(), 'apart');
  }
  protected face(value: Denomination) {
    return value >= EURO ? `${value / EURO}` : `${value} c`;
  }
  protected look(value: Denomination) {
    return MONEY_LOOK[value];
  }
  protected trackX(n: number) {
    return trackX(n);
  }
  /** The money on the tray after `count` coins went down. */
  protected running(count: number) {
    return this.pay()
      .coins.slice(0, count)
      .reduce((sum: number, coin) => sum + coin / EURO, 0);
  }
}
