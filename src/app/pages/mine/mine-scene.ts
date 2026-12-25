import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, input, linkedSignal } from '@angular/core';
import { MineFrame, PILE_COLORS, pileItems } from './mine-frame';
import type { Place } from './mine-math';

/** The cart's box in SVG units: its piles stand on the floor at `y`. */
const CART = { width: 246, height: 64, y: 206 };
/** Where shelf `index` of `count` stands across the cave wall, in SVG units. */
const shelfX = (index: number, count: number) => 200 + (index - (count - 1) / 2) * 88;
const PIECE_TINTS = [PILE_COLORS.gem, PILE_COLORS.bar, PILE_COLORS.block, PILE_COLORS.crystal];
/** A fuse or crack being played: where over the cart, and the colour of its ten pieces. */
interface Moment {
  readonly id: number;
  readonly crack: boolean;
  readonly x: number;
  readonly tint: string;
}
const CRYSTALS = [
  [34, 40, 0.9, -12],
  [72, 18, 0.6, 8],
  [312, 30, 0.8, 14],
  [358, 54, 1.1, -6],
  [196, 14, 0.5, 0],
  [250, 44, 0.7, 20],
] as const;

/**
 * The flat mine: a lantern-lit cave wall with crystal veins, the cart on its rails with its
 * piles (blocks left, bars middle, gems right, like digits), the second cart while adding, the
 * two shelves while rounding, and Moss's lantern. The 3D cave replaces it where WebGL works;
 * jsdom tests and older devices see this one. Purely a picture: the game's controls and status
 * line say everything it shows.
 */
@Component({
  selector: 'app-mine-scene',
  host: {
    'aria-hidden': 'true',
    '[class.is-lode]': 'frame().lode',
    '[class.is-sent]': "frame().phase === 'sent'",
    '[class.is-timed]': 'frame().time !== null',
    '[class.is-out]': 'gone() === 1',
    '[class.is-flaring]': "frame().phase === 'sent' && frame().time === 0",
  },
  styleUrl: './mine-scene.css',
  template: `<svg viewBox="0 0 400 250" preserveAspectRatio="xMidYMid meet">
    <defs>
      <radialGradient id="mine-glow" cx="0.82" cy="0.22" r="0.8">
        <stop offset="0" stop-color="#6b4a2e" />
        <stop offset="0.55" stop-color="#3b2a3f" />
        <stop offset="1" stop-color="#221a33" />
      </radialGradient>
      <radialGradient
        id="mine-dark"
        gradientUnits="userSpaceOnUse"
        gradientTransform="translate(200 150) scale(1 0.7)"
        r="250"
      >
        <stop offset="0.35" stop-color="#070414" stop-opacity="0" />
        <stop offset="1" stop-color="#070414" />
      </radialGradient>
    </defs>
    <rect width="400" height="250" fill="url(#mine-glow)" />
    <path class="rock" d="M0 0h400v26q-40 14-90 4-60-14-120 2-70 18-120 0-40-12-70 4z" />
    @for (crystal of crystals; track $index) {
      <g
        class="crystal"
        [attr.transform]="
          'translate(' +
          crystal[0] +
          ' ' +
          crystal[1] +
          ') rotate(' +
          crystal[3] +
          ') scale(' +
          crystal[2] +
          ')'
        "
      >
        <path d="M0 0-6 -14 0-26 6-14z" />
        <path d="M8 2 4-8 9-16 13-7z" />
      </g>
    }
    @if (frame().time !== null) {
      <rect class="blue" x="-400" y="-400" width="1200" height="1050" />
      <rect
        class="dark"
        x="-400"
        y="-400"
        width="1200"
        height="1050"
        fill="url(#mine-dark)"
        [style.opacity]="gone()"
      />
      @for (eye of eyes; track $index) {
        <g
          class="eyes"
          [class.is-open]="gone() > 0.3 + $index * 0.09"
          [style.animation-delay.ms]="$index * -730"
          [attr.transform]="'translate(' + eye[0] + ' ' + eye[1] + ')'"
        >
          <path d="M-7 0a3 4 0 1 1 6 0 3 4 0 1 1-6 0M2 0a3 4 0 1 1 6 0 3 4 0 1 1-6 0" />
        </g>
      }
    }
    <rect class="floor" y="214" width="400" height="36" />
    <path class="rail" d="M0 230h400M0 240h400" />
    @for (tie of ties; track tie) {
      <rect class="tie" [attr.x]="tie" y="226" width="8" height="18" rx="2" />
    }

    @if (shelves(); as shelves) {
      @for (shelf of shelves; track shelf.value) {
        <g
          class="shelf"
          [class.is-picked]="frame().shelf === shelf.value"
          [class.is-lined]="frame().lined.includes(shelf.value)"
        >
          <rect [attr.x]="shelf.x - 40" y="74" width="80" height="10" rx="3" />
          <path [attr.d]="'M' + (shelf.x - 32) + ' 84v18M' + (shelf.x + 32) + ' 84v18'" />
          <rect class="tag" [attr.x]="shelf.x - 34" y="44" width="68" height="28" rx="8" />
          <text [attr.x]="shelf.x" y="64">{{ shelf.value }}</text>
        </g>
      }
    }

    <g class="moss" transform="translate(30 200)">
      <ellipse class="fur" cx="0" cy="0" rx="17" ry="20" />
      <ellipse class="belly" cx="0" cy="5" rx="10" ry="12" />
      <circle class="fur" cx="0" cy="-22" r="12" />
      <path class="hat" d="M-13-27q13-16 26 0z" />
      <circle class="lamp" cx="0" cy="-34" r="3" />
      <circle class="nose" cx="0" cy="-17" r="3.6" />
      <circle class="eye" cx="-5" cy="-24" r="1.4" />
      <circle class="eye" cx="5" cy="-24" r="1.4" />
      <path class="paw" d="M-16 0q-8 6-4 12M16 0q8 6 4 12" />
    </g>

    @if (other(); as other) {
      <g class="cart is-other" transform="translate(52 120) scale(0.56)">
        <ng-container
          *ngTemplateOutlet="cartArt; context: { $implicit: other, column: null, help: null }"
        />
      </g>
    }
    <g class="cart is-main" [attr.transform]="mainAt()">
      <ng-container
        *ngTemplateOutlet="cartArt; context: { $implicit: main(), column: column(), help: help() }"
      />
      @for (moment of moments(); track moment.id) {
        <g
          class="moment"
          [class.is-crack]="moment.crack"
          [attr.transform]="'translate(' + moment.x + ' ' + (cart.y - 112) + ')'"
        >
          <path class="flash" d="M0-34 7-9 32-10 12 4 21 28 0 14-21 28-12 4-32-10-7-9z" />
          @for (spot of ring; track $index) {
            <circle
              r="5"
              [attr.fill]="moment.tint"
              [style.--x.px]="spot[0]"
              [style.--y.px]="spot[1]"
            />
          }
        </g>
      }
    </g>

    <g class="lantern" transform="translate(372 16)">
      <path class="chain" d="M0-16v14" />
      <rect class="frame" x="-9" y="-2" width="18" height="24" rx="4" />
      <rect class="flame" x="-5" y="3" width="10" height="14" rx="5" [style.opacity]="flame()" />
    </g>
    @if (gone() === 1) {
      @for (bat of bats; track $index) {
        <path
          class="bat"
          [style.--y.px]="bat[0]"
          [style.--size]="bat[1]"
          [style.animation-delay.ms]="$index * 90"
          d="M0-7-3-2-9-8-20-6-14-1-13 5-7 2 0 8 7 2 13 5 14-1 20-6 9-8 3-2z"
        />
      }
    }
    @if (frame().phase === 'sent') {
      <g class="sparkles">
        @for (spark of sparks; track $index) {
          <path
            [attr.transform]="'translate(' + spark[0] + ' ' + spark[1] + ')'"
            d="M0-8 2-2 8 0 2 2 0 8-2 2-8 0-2-2z"
          />
        }
      </g>
    }
    <ng-template #cartArt let-piles let-column="column" let-help="help">
      <path class="cart-body" [attr.d]="cartPath" />
      @for (wall of walls(); track wall) {
        <path
          class="divider"
          [attr.d]="'M' + wall + ' ' + (cart.y - cart.height + 6) + 'v' + (cart.height - 10)"
        />
      }
      @for (box of boxes(); track box.place) {
        <rect
          class="slot"
          [class.is-column]="column === box.place"
          [class.is-wobble]="help?.kind === 'wobble' && help?.place === box.place"
          [class.is-shimmer]="help?.kind === 'shimmer' && help?.place === box.place"
          [attr.x]="box.x + 3"
          [attr.y]="cart.y - 104"
          [attr.width]="box.width - 6"
          height="104"
          rx="10"
        />
      }
      @if (frame().covered) {
        @for (box of boxes(); track box.place) {
          @if (frame().peek !== box.place) {
            <path
              class="cloth"
              [attr.transform]="'translate(' + box.x + ' ' + (cart.y - 100) + ')'"
              [attr.d]="clothPath()"
            />
          }
        }
      }
      @if (frame().digits) {
        @for (box of boxes(); track box.place) {
          <text
            class="digit"
            [class.is-big]="piles.piles[box.place] > 9"
            [attr.x]="box.x + box.width / 2"
            [attr.y]="cart.y - 18"
          >
            {{ piles.piles[box.place] }}
          </text>
        }
      } @else {
        @for (item of piles.items; track item.kind + item.index) {
          @switch (item.kind) {
            @case ('gem') {
              <path
                class="gem"
                [class.is-ten]="item.index >= 10"
                [attr.transform]="'translate(' + item.x + ' ' + (cart.y - 12 + item.y) + ')'"
                d="M0-6 5-1 0 6-5-1z"
              />
            }
            @case ('bar') {
              <g [attr.transform]="'translate(' + item.x + ' ' + (cart.y - 8 + item.y) + ')'">
                <rect class="bar" x="-3" y="-42" width="6.5" height="42" rx="2.5" />
                <path class="bar-lines" d="M-3-34h6.5M-3-25.5h6.5M-3-17h6.5M-3-8.5h6.5" />
              </g>
            }
            @case ('crystal') {
              <rect
                class="crystal-block"
                [attr.x]="item.x - 22"
                [attr.y]="cart.y - 48 + item.y"
                width="44"
                height="44"
                rx="5"
              />
            }
            @case ('block') {
              <rect
                class="block"
                [attr.x]="item.x - 6.5"
                [attr.y]="cart.y - 20 + item.y"
                width="13"
                height="13"
                rx="2"
              />
            }
          }
        }
      }
      <circle class="wheel" [attr.cx]="cart.width * 0.18" [attr.cy]="cart.y + 12" r="10" />
      <circle class="wheel" [attr.cx]="cart.width * 0.82" [attr.cy]="cart.y + 12" r="10" />
    </ng-template>
  </svg>`,
  imports: [NgTemplateOutlet],
})
export class MineScene {
  readonly frame = input.required<MineFrame>();
  protected readonly cart = CART;
  protected readonly crystals = CRYSTALS;
  /** Where eyes look out of the dark, one pair after another. */
  protected readonly eyes = [
    [22, 104],
    [376, 118],
    [118, 34],
    [286, 62],
    [14, 160],
    [388, 176],
    [170, 40],
  ] as const;
  /** How high the bats cross, and how big they are. */
  protected readonly bats = [
    [70, 1],
    [46, 0.7],
    [92, 1.3],
    [60, 0.9],
    [104, 0.8],
    [36, 1.1],
  ] as const;
  protected readonly ties = Array.from({ length: 14 }, (_, index) => index * 30 + 4);
  protected readonly sparks = [
    [150, 90],
    [250, 70],
    [200, 50],
    [120, 120],
    [290, 110],
  ] as const;
  /** Ten places in a ring: where the ten pieces of a fuse start and those of a crack end. */
  protected readonly ring = Array.from({ length: 10 }, (_, index) => {
    const angle = (index / 10) * Math.PI * 2 - Math.PI / 2;
    return [Math.round(Math.cos(angle) * 42), Math.round(Math.sin(angle) * 26)] as const;
  });
  /**
   * The latest fuse or crack, played once over the cart: ten pieces pull together into a flash,
   * or a flash throws ten pieces out. A new id each time makes it play again.
   */
  protected readonly moments = linkedSignal<MineFrame, readonly Moment[]>({
    source: this.frame,
    computation: (frame, previous) => {
      const before = previous?.source;
      if (!before || before.order !== frame.order) return [];
      const crack = frame.cracks > before.cracks;
      if (!crack && frame.fuses <= before.fuses) return previous.value;
      // The ten small pieces are the pile below a crack, or the pile that fused.
      const small = (crack ? frame.lastPlace - 1 : frame.lastPlace) as Place;
      const room = CART.width / frame.places;
      return [
        {
          id: frame.fuses + frame.cracks,
          crack,
          x: (frame.places - 1 - small) * room,
          tint: PIECE_TINTS[small],
        },
      ];
    },
  });
  protected readonly cartPath = `M0 ${CART.y - CART.height}h${CART.width}l-14 ${CART.height}H14z`;

  /** The pile items that can be seen: under the cloth, only those of the pile being looked at. */
  private seen(piles: MineFrame['cart']) {
    const { places, covered, peek } = this.frame();
    const items = pileItems(piles, places, CART.width);
    return covered ? items.filter((item) => item.place === peek) : items;
  }
  protected readonly main = computed(() => {
    const frame = this.frame();
    return {
      piles: frame.cart,
      items: this.seen(frame.cart),
    };
  });
  protected readonly other = computed(() => {
    const frame = this.frame();
    if (!frame.other || frame.other.every((count) => count === 0)) return null;
    return {
      piles: frame.other,
      items: this.seen(frame.other),
    };
  });
  protected readonly column = computed<Place | null>(() =>
    this.frame().phase === 'work' ? this.frame().column : null,
  );
  protected readonly help = computed(() => this.frame().help);
  protected readonly boxes = computed(() => {
    const places = this.frame().places;
    const width = CART.width / places;
    return Array.from({ length: places }, (_, column) => ({
      place: (places - 1 - column) as Place,
      x: column * width,
      width,
    }));
  });
  /** A flap of cloth over one compartment, down over the cart's rim. */
  protected readonly clothPath = computed(() => {
    const w = CART.width / this.frame().places;
    return `M0 78V22Q${w * 0.1} 0 ${w / 2} 4T${w} 22V78q${-w / 8} 9 ${-w / 4} 0t${-w / 4} 0t${-w / 4} 0t${-w / 4} 0z`;
  });
  protected readonly walls = computed(() =>
    this.boxes()
      .slice(1)
      .map((box) => box.x),
  );
  protected readonly shelves = computed(() => {
    const { shelves, kind, phase, lined } = this.frame();
    // A finished line stands in the order the child gave it.
    const row = kind === 'line' && phase !== 'work' ? lined : shelves;
    return row && shelves
      ? row.map((value, index) => ({ value, x: shelfX(index, shelves.length) }))
      : null;
  });
  protected readonly mainAt = computed(() => {
    const frame = this.frame();
    let x = frame.other ? 140 : 90;
    if (frame.phase === 'sent' && frame.shelves && frame.shelf !== null)
      x += (shelfX(frame.shelves.indexOf(frame.shelf), frame.shelves.length) - 200) * 0.4;
    return `translate(${x} 0)`;
  });
  /** The share of the oil burnt; the light is back as soon as the cart is off. */
  protected readonly gone = computed(() => {
    const { time, phase } = this.frame();
    return time === null || phase === 'sent' ? 0 : 1 - time;
  });
  protected readonly flame = computed(() => {
    const gone = this.gone();
    return gone === 1 ? 0 : 1 - 0.55 * gone;
  });
}
