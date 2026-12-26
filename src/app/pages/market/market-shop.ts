import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { Avatar } from '@feenland/ui';
import { AnimalFace } from '../../shared/animals/animal-face';
import { ANIMAL_LOOKS, type AnimalKind } from '../../shared/animals/animals';
import { duskOf } from './market-dusk';
import { GOOD_EMOJI, MarketFrame, MONEY_LOOK } from './market-frame';
import { GOOD_IDS } from './market-levels';
import { isNote } from './market-money';
import { packRows } from './market-offers';
import { AvatarPicturePipe } from '../../shared/three/hero/avatar-picture.pipe';

/** Sky colours through the window: midday, golden hour, dusk. */
const SKY = ['#9fd6f5', '#ffb66b', '#6b4f9e'] as const;

function mix(a: string, b: string, t: number): string {
  const channel = (hex: string, at: number) => parseInt(hex.slice(at, at + 2), 16);
  const part = (at: number) =>
    Math.round(channel(a, at) + (channel(b, at) - channel(a, at)) * t)
      .toString(16)
      .padStart(2, '0');
  return `#${part(1)}${part(3)}${part(5)}`;
}

let nextId = 0;

/**
 * The flat Fairy Market: Olli's shop as a drawing, for devices without WebGL and for tests.
 * It draws the same frame as the 3D shop: the treat and its price tag on the counter, the
 * coins on the tray, Olli behind the counter, the hero with their basket, the sun in the window and
 * the hero's shelf. Decorative; the game's DOM controls and status carry everything.
 */
@Component({
  selector: 'app-market-shop',
  imports: [AnimalFace, AvatarPicturePipe, Avatar, NgTemplateOutlet],
  host: { 'aria-hidden': 'true' },
  template: `
    <svg
      [attr.viewBox]="frame().timed ? '0 -24 400 274' : '0 0 400 250'"
      preserveAspectRatio="xMidYMid slice"
    >
      <rect y="-30" width="400" height="280" fill="#f3dcb8" />
      <path d="M0-30h400v48q-200 26-400 0z" fill="#c99a62" />
      <!-- The round window and its sun -->
      <circle cx="62" cy="70" r="42" fill="#8a5a2b" />
      <circle cx="62" cy="70" r="36" [attr.fill]="sky()" />
      <circle cx="62" [attr.cy]="sunY()" r="11" fill="#ffd23f" [attr.opacity]="sunShown()" />
      @if (dusk() > 0.6) {
        <circle cx="70" cy="62" r="9" fill="#fff3c4" />
        <circle cx="74" cy="59" r="8" [attr.fill]="sky()" />
      }
      <path d="M26 70h72M62 34v72" stroke="#8a5a2b" stroke-width="4" />
      <!-- The hero's shelf under the window -->
      <rect x="18" y="118" width="88" height="6" rx="3" fill="#a46b35" />
      @for (good of shelfGoods(); track good; let index = $index) {
        <text [attr.x]="26 + (index % 6) * 14" [attr.y]="index < 6 ? 116 : 104" class="mini">
          {{ emoji[good] }}
        </text>
      }
      <!-- Olli's shelves -->
      @for (row of [0, 1]; track row) {
        <rect x="140" [attr.y]="58 + row * 44" width="230" height="7" rx="3" fill="#a46b35" />
        @for (good of shelfRow(row); track good; let index = $index) {
          <text [attr.x]="152 + index * 38" [attr.y]="54 + row * 44" class="ware">
            {{ emoji[good] }}
          </text>
        }
      }
      <!-- Lanterns glow gold for Lucky Shopper -->
      @for (x of [130, 270]; track x) {
        <circle
          [attr.cx]="x"
          cy="26"
          r="8"
          [attr.fill]="frame().golden ? '#ffd23f' : '#f6e3b0'"
          [class.glow]="frame().golden"
        />
      }
      <!-- The evening: the wall gets dark, never Olli, the prices or the coins -->
      @if (dusk() > 0) {
        <defs>
          <radialGradient [attr.id]="glowId">
            <stop offset="0" stop-color="#ffcf6a" />
            <stop offset="1" stop-color="#ffb347" stop-opacity="0" />
          </radialGradient>
        </defs>
        <rect y="-30" width="400" height="280" fill="#241452" [attr.opacity]="dusk() * 0.5" />
        @for (x of [130, 270]; track x) {
          <circle
            [attr.cx]="x"
            cy="26"
            r="62"
            [attr.fill]="'url(#' + glowId + ')'"
            [attr.opacity]="dusk() * 0.85"
          />
        }
        <g class="shutter" [style.translate]="'0 ' + shutter() + 'px'">
          @for (slat of [0, 1, 2, 3, 4]; track slat) {
            <rect
              [attr.y]="-48 + slat * 9"
              width="400"
              height="8"
              rx="3"
              [attr.fill]="slat % 2 ? '#c77f45' : '#a9632f'"
            />
          }
          <rect y="-3" width="400" height="5" rx="2" fill="#7a4a24" />
          <g class="bell" [class.rings]="isNight()">
            <path d="M205 2v10" stroke="#7a4a24" stroke-width="2" />
            <path d="M194 28q0-17 11-17t11 17z" fill="#f6c945" />
            <circle cx="205" cy="30" r="3.4" fill="#8a5a1c" />
          </g>
        </g>
      }
      <!-- Olli the otter behind the counter; on Shop Day he watches from the side -->
      <g [attr.transform]="olliAt()" [class.shake]="frame().slips > 0">
        <ellipse cx="0" cy="40" rx="30" ry="34" fill="#8a5a36" />
        <ellipse cx="0" cy="46" rx="18" ry="22" fill="#f2dcc0" />
        <path d="M-18 24h36v34h-36z" fill="#5fa86b" opacity="0.9" />
        <circle cx="0" cy="0" r="24" fill="#8a5a36" />
        <circle cx="-19" cy="-16" r="6" fill="#6e4528" />
        <circle cx="19" cy="-16" r="6" fill="#6e4528" />
        <ellipse cx="0" cy="8" rx="14" ry="10" fill="#f2dcc0" />
        @if (isNight()) {
          <path d="M-12-4q4 4 8 0M4-4q4 4 8 0" fill="none" stroke="#1d1d2b" stroke-width="2" />
          <path d="M-20-16q4-26 26-24 18 2 22 18-12-10-20-3l12 9z" fill="#5b6fd0" />
          <circle cx="29" cy="-20" r="5" fill="#fdf6ff" />
          <path d="M-21-15q21-10 42 0" stroke="#fdf6ff" stroke-width="7" stroke-linecap="round" />
        } @else {
          <circle cx="-8" cy="-4" r="3" fill="#1d1d2b" />
          <circle cx="8" cy="-4" r="3" fill="#1d1d2b" />
        }
        <ellipse cx="0" cy="4" rx="4" ry="3" fill="#3a2418" />
        @if (dusk() > 0.35 && !isNight()) {
          <ellipse class="yawn" cx="0" cy="13" rx="5" ry="6" fill="#7a2f35" />
        } @else {
          <path d="M-4 10q4 4 8 0" fill="none" stroke="#3a2418" stroke-width="1.6" />
        }
        <path d="M-6 7l-14-3M-6 9l-14 2M6 7l14-3M6 9l14 2" stroke="#3a2418" stroke-width="0.8" />
      </g>
      @if (till()) {
        <ng-container [ngTemplateOutlet]="heroArt" />
      }
      <!-- The counter -->
      <rect x="40" y="178" width="330" height="72" fill="#b97a3f" />
      <rect x="34" y="170" width="342" height="12" rx="5" fill="#d9a066" />
      <!-- The till -->
      <g transform="translate(270 140)">
        <rect x="0" y="12" width="46" height="30" rx="5" fill="#d8a93a" />
        <rect x="6" y="0" width="34" height="16" rx="3" fill="#f2cf6b" />
        <circle cx="23" cy="27" r="5" fill="#a87b1c" />
      </g>
      <!-- The treat with its price tag -->
      @if (offers().length) {
        @for (offer of offers(); track $index) {
          <g [attr.transform]="'translate(' + offer.x + ' 170)'">
            @for (one of offer.places; track $index) {
              <text
                [attr.x]="one.x"
                [attr.y]="one.y"
                class="pack"
                [class.small]="offers().length > 1"
              >
                {{ emoji[offer.good] }}
              </text>
            }
            <rect x="-24" y="4" width="48" height="22" rx="6" fill="#fffdf5" stroke="#8a5a2b" />
            <text y="20" class="tag">{{ offer.priceText }}</text>
          </g>
        }
      } @else if (showTreat()) {
        <g [attr.transform]="'translate(150 ' + (frame().big ? 158 : 164) + ')'">
          @if (frame().big) {
            <circle cx="0" cy="-8" r="22" fill="#fff3b0" opacity="0.8" />
          }
          <text x="0" y="0" class="treat" [class.big]="frame().big">{{ emoji[frame().good] }}</text>
          @if (frame().priceText) {
            <path d="M14 -24l12 -8" stroke="#8a5a2b" stroke-width="1.4" />
            <rect x="22" y="-44" width="44" height="22" rx="6" fill="#fffdf5" stroke="#8a5a2b" />
            <text x="44" y="-28" class="tag">{{ frame().priceText }}</text>
          }
        </g>
      }
      <!-- The tray and its coins -->
      <rect x="70" y="190" width="170" height="40" rx="8" fill="#8a5a2b" opacity="0.35" />
      @for (coin of trayCoins(); track $index) {
        @if (coin.note) {
          <rect
            [attr.x]="coin.x - 14"
            [attr.y]="coin.y - 8"
            width="28"
            height="16"
            rx="2"
            [attr.fill]="coin.fill"
            [attr.stroke]="coin.rim"
          />
        } @else {
          <circle [attr.cx]="coin.x" [attr.cy]="coin.y" r="9" [attr.fill]="coin.rim" />
          <circle [attr.cx]="coin.x" [attr.cy]="coin.y" r="6.5" [attr.fill]="coin.fill" />
        }
      }
      @if (!till()) {
        <ng-container [ngTemplateOutlet]="heroArt" />
      }
      <ng-template #heroArt>
        <!-- The hero, the player's own avatar, with the basket -->
        <svg:g [attr.transform]="till() ? 'translate(205 134)' : 'translate(340 120)'">
          <foreignObject x="-34" y="-30" width="68" height="68">
            <ui-avatar
              class="hero"
              [spec]="frame().hero"
              [picture]="(frame().hero | avatarPicture)()"
              [mood]="frame().outcome === 'bought' ? 'cheer' : 'idle'"
            />
          </foreignObject>
          @if (!till()) {
            <path d="M-30 40h26l-4 16h-18z" fill="#c8924e" />
          }
          @for (good of basketGoods(); track $index) {
            <text
              [attr.x]="-24 + ($index % 3) * 8"
              [attr.y]="40 - Math.floor($index / 3) * 6"
              class="mini"
            >
              {{ emoji[good] }}
            </text>
          }
        </svg:g>
      </ng-template>
      <!-- Shop Day's customer in front of the counter: the face and the feet show the patience -->
      @if (till() && frame().customer) {
        <g
          class="customer"
          [class.is-restless]="gone() > 0.45 && !sulks() && !served()"
          [class.is-gone]="sulks()"
          [class.is-happy]="served() && gone() < 1"
        >
          <ellipse cx="0" cy="44" rx="21" ry="25" [attr.fill]="fur()" />
          <ellipse cx="0" cy="48" rx="12" ry="16" fill="#fff4e6" />
          <ellipse cx="-10" cy="68" rx="9" ry="5" [attr.fill]="fur()" />
          <ellipse class="foot" cx="11" cy="68" rx="9" ry="5" [attr.fill]="fur()" />
          <foreignObject x="-29" y="-32" width="58" height="58">
            <app-animal-face class="face" [kind]="animal()" />
          </foreignObject>
          @if (gone() > 0.3 && !served()) {
            <circle cx="0" cy="2" r="24" fill="#ff4a2e" [attr.opacity]="(gone() - 0.3) * 0.45" />
            <path
              d="M-15-9l11 5M15-9l-11 5"
              stroke="#2a1a12"
              stroke-width="3.4"
              stroke-linecap="round"
            />
          }
          @if (gone() > 0.6 && !served()) {
            <path
              d="M-19 36q19 16 38 2M19 36q-19 16-38 2"
              fill="none"
              stroke="#5a3a24"
              stroke-width="8"
              stroke-linecap="round"
            />
          }
        </g>
        @if (gone() > 0.28 && !sulks() && !served()) {
          <g transform="translate(262 84)" fill="#fff">
            <circle r="17" />
            <circle cx="-14" cy="2" r="11" />
            <circle cx="14" cy="2" r="11" />
            <circle cx="16" cy="20" r="4" />
            <circle r="11" stroke="#d6453d" stroke-width="3" />
            <path
              d="M0 0v-8"
              stroke="#3b2a1a"
              stroke-width="2.6"
              stroke-linecap="round"
              [attr.transform]="'rotate(' + gone() * 360 + ')'"
            />
          </g>
        }
      }
    </svg>
  `,
  styles: `
    :host {
      display: block;
      width: 100%;
      height: 100%;
    }
    svg {
      display: block;
      width: 100%;
      height: 100%;
    }
    text {
      text-anchor: middle;
      font-family: var(--font-sans);
    }
    .shutter {
      transition: translate 0.5s ease-in;
    }
    .customer {
      transform: translate(300px, 142px);
      transition: transform 0.9s ease-in-out;
    }
    .customer.is-gone {
      transform: translate(308px, 142px) rotate(5deg);
    }
    .face {
      display: block;
      width: 58px;
      height: 58px;
    }
    .foot,
    .bell {
      transform-box: fill-box;
      transform-origin: 0 100%;
    }
    .bell {
      transform-origin: 50% 0;
    }
    .ware {
      font-size: 22px;
    }
    .mini {
      font-size: 10px;
    }
    .hero {
      display: block;
      width: 100%;
    }
    .treat {
      font-size: 30px;
    }
    .pack {
      font-size: 24px;
    }
    .pack.small {
      font-size: 17px;
    }
    .treat.big {
      font-size: 40px;
    }
    .tag {
      font-size: 12px;
      font-weight: 600;
      fill: #16264f;
    }
    @media (prefers-reduced-motion: no-preference) {
      .glow {
        animation: glow 1.2s ease-in-out infinite alternate;
      }
      .is-restless .foot {
        animation: tap 0.22s ease-in-out infinite alternate;
      }
      .is-happy {
        animation: joy 0.5s ease-out 3 alternate;
      }
      .is-gone {
        animation: walk-off 4.2s ease-in-out;
      }
      .is-gone .face {
        animation: huff 0.35s ease-in-out 2 alternate;
      }
      .rings {
        animation: ring 0.4s ease-in-out 8 alternate;
      }
      .yawn {
        animation: yawn 1.6s ease-in-out infinite alternate;
        transform-box: fill-box;
        transform-origin: 50% 0;
      }
    }
    @keyframes glow {
      to {
        opacity: 0.6;
      }
    }
    @keyframes tap {
      to {
        transform: rotate(-24deg);
      }
    }
    @keyframes joy {
      to {
        translate: 0 -26px;
      }
    }
    @keyframes huff {
      to {
        scale: 1.12;
      }
    }
    @keyframes walk-off {
      from {
        transform: translate(300px, 142px);
      }
      15% {
        transform: translate(296px, 136px) rotate(-6deg);
      }
      45%,
      62% {
        transform: translate(352px, 142px) rotate(7deg);
      }
    }
    @keyframes ring {
      from {
        transform: rotate(-22deg);
      }
      to {
        transform: rotate(22deg);
      }
    }
    @keyframes yawn {
      from {
        transform: scale(0.5, 0.2);
      }
    }
    :host-context(.calm-motion) .glow,
    :host-context(.calm-motion) .is-restless .foot,
    :host-context(.calm-motion) .is-happy,
    :host-context(.calm-motion) .is-gone,
    :host-context(.calm-motion) .is-gone .face,
    :host-context(.calm-motion) .rings,
    :host-context(.calm-motion) .yawn {
      animation: none;
    }
    :host-context(.calm-motion) .customer,
    :host-context(.calm-motion) .shutter {
      transition: none;
    }
  `,
})
export class MarketShop {
  readonly frame = input.required<MarketFrame>();
  protected readonly emoji = GOOD_EMOJI;
  protected readonly Math = Math;
  protected readonly sky = computed(() => {
    const t = this.frame().sunset;
    return t < 0.5 ? mix(SKY[0], SKY[1], t * 2) : mix(SKY[1], SKY[2], (t - 0.5) * 2);
  });
  protected readonly glowId = `market-glow-${nextId++}`;
  /** How dark the evening is; always 0 on Shop Day and without a timer. */
  protected readonly dusk = computed(() => duskOf(this.frame().sunset));
  protected readonly isNight = computed(() => this.frame().sunset >= 1);
  /** How far the shutter is down, in units of the picture. */
  protected readonly shutter = computed(() => (this.isNight() ? 20 : this.dusk() * 12 - 20));
  protected readonly till = computed(() => this.frame().role === 'till');
  /** On Shop Day he watches from the side; with a sunset he yawns beside the price tag. */
  protected readonly olliAt = computed(() => {
    if (this.till()) return 'translate(122 134) scale(0.8)';
    return this.frame().timed ? 'translate(245 128)' : 'translate(205 128)';
  });
  protected readonly served = computed(() => this.frame().phase === 'solved');
  /** The customer's patience that is used up. */
  protected readonly gone = computed(() => 1 - (this.frame().patience ?? 1));
  protected readonly sulks = computed(() => this.gone() >= 1 && !this.served());
  protected readonly animal = computed<AnimalKind>(() => {
    const customer = this.frame().customer ?? 'fox';
    return customer === 'rabbit' ? 'bunny' : customer;
  });
  protected readonly fur = computed(() => ANIMAL_LOOKS[this.animal()].fur);
  protected readonly sunY = computed(() => 52 + this.frame().sunset * 46);
  protected readonly sunShown = computed(() => (this.frame().sunset >= 1 ? 0 : 1));
  protected readonly shelfGoods = computed(() => GOOD_IDS.slice(0, this.frame().shelf));
  protected readonly basketGoods = computed(() => this.frame().basket.slice(-9));
  /** The packs on the counter, every treat in its place (above the counter's edge). */
  protected readonly offers = computed(() => {
    const { good, count, priceText, extras } = this.frame();
    if (!count || !this.showTreat()) return [];
    const packs = [{ good, count, priceText }, ...extras.map((one) => ({ count: 1, ...one }))];
    const cell = packs.length > 1 ? 17 : 25;
    return packs.map((pack, at) => {
      const { cols, rows } = packRows(pack.count);
      const places = Array.from({ length: pack.count }, (_, n) => {
        const row = Math.floor(n / cols);
        const inRow = row === rows - 1 ? pack.count - cols * row : cols;
        return { x: ((n % cols) - (inRow - 1) / 2) * cell, y: -2 - row * cell };
      });
      return {
        ...pack,
        places,
        x: packs.length > 1 ? 82 + at * (packs.length > 2 ? 72 : 96) : 150,
      };
    });
  });
  protected readonly showTreat = computed(
    () => this.frame().outcome === 'none' && !this.frame().empty,
  );
  protected shelfRow(row: number) {
    return GOOD_IDS.slice(row * 6, row * 6 + 6);
  }
  protected readonly trayCoins = computed(() =>
    this.frame().tray.map((value, index) => ({
      x: 88 + (index % 7) * 22,
      y: index < 7 ? 204 : 220,
      note: isNote(value),
      ...MONEY_LOOK[value],
    })),
  );
}
