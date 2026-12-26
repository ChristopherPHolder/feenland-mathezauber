import { Component, computed, input } from '@angular/core';
import { Bits } from '../../shared/bits/bits-art';
import {
  bodyBits,
  cakeBits,
  clothBits,
  edgeBits,
  eyeBits,
  handBits,
  lampBits,
  mouthBits,
  plateBits,
  pupilBits,
  shelfBits,
  wallBits,
} from './picky-bits';
import { needsOf, type PickyFrame, turnOf } from './picky-frame';
import { mouthOf, pickyLayout } from './picky-layout';
import { CLOTH, HUNGER, hungerTop, LIGHT, LOOKS, WALL } from './picky-looks';
import { SHEET_COLUMNS, SHEET_ROWS, SHEET_URL, sheetPlace } from '../../shared/toys/toy-list';
import { eats } from './picky-stages';
import { type ThingId } from './picky-things';

const crop = (id: ThingId) => {
  const [column, row] = sheetPlace(id);
  return `${column} ${row} 1 1`;
};

let scenes = 0;

/** Waves of heat, one under the other, from where they have got to down to the table. */
const WAVES = Array.from({ length: 13 }, (_, n) => {
  const y = (n * HUNGER.step + HUNGER.step / 2 - HUNGER.wave / 2).toFixed(3);
  // An odd number of bows, so that the way back begins like the way there.
  const bows = (x: number) => `q${x / 2} -.06 ${x} 0${`t${x} 0`.repeat(10)}`;
  return `M-1.2 ${y}${bows(0.22)}v${HUNGER.wave}${bows(-0.22)}z`;
}).join('');

/** The dining room without WebGL: the same guests at the same places, drawn flat. */
@Component({
  selector: 'app-picky-scene',
  imports: [Bits],
  template: `
    @let f = frame();
    @let at = layout();
    <svg [attr.viewBox]="'0 0 ' + at.width + ' ' + at.height" aria-hidden="true">
      <rect [attr.width]="at.width" [attr.height]="at.height" [attr.fill]="wall" />
      <defs>
        <filter [attr.id]="id + '-hot'">
          <feFlood [attr.flood-color]="hot.hot" [attr.flood-opacity]="hot.cover" />
          <feComposite in2="SourceGraphic" operator="in" />
        </filter>
        <clipPath [attr.id]="id + '-top'">
          <path class="top" [attr.d]="waves" [style.transform]="hunger()" />
        </clipPath>
      </defs>
      <g [attr.transform]="world()">
        <g
          class="room"
          [class.shakes]="f.bells % 2"
          [class.shakes-too]="f.bells && f.bells % 2 === 0"
        >
          @for (x of tiles(); track x) {
            @for (y of [0, -5.5]; track y) {
              <g [attr.transform]="'translate(' + x + ' ' + y + ')'"><g [appBits]="paper" /></g>
            }
          }
          @for (one of decor(); track $index) {
            <g [attr.transform]="'translate(' + one.x + ' ' + one.y + ') scale(' + one.size + ')'">
              <g [appBits]="one.bits" />
            </g>
          }
          @for (one of guests(); track one.key) {
            <g [attr.transform]="'translate(' + one.x + ' ' + one.y + ') scale(' + one.size + ')'">
              <g
                [class.hops]="one.glad"
                [class.shakes-head]="one.bah"
                [class.munches]="one.eats"
                [style.--n]="$index"
              >
                @for (bits of one.bits; track $index) {
                  <g [appBits]="bits" />
                  <!-- Warm from the tummy up, like a thermometer -->
                  @if ($first && f.near !== null) {
                    <g [attr.clip-path]="'url(#' + id + '-top)'">
                      <g [appBits]="bits" [attr.filter]="'url(#' + id + '-hot)'" />
                    </g>
                  }
                }
              </g>
            </g>
          }
          <rect x="-40" y="0" width="80" height="40" [attr.fill]="cloth" />
          @for (x of tiles(); track x) {
            @for (y of rows(); track y) {
              <g [attr.transform]="'translate(' + x + ' ' + y + ')'"><g [appBits]="check" /></g>
            }
            <g [attr.transform]="'translate(' + x + ' 0)'"><g [appBits]="edge" /></g>
          }
          @for (one of guests(); track one.key) {
            <g [attr.transform]="'translate(' + one.x + ' ' + one.y + ') scale(' + one.size + ')'">
              <g [appBits]="one.hands" />
              @if (f.near !== null) {
                <g [attr.clip-path]="'url(#' + id + '-top)'">
                  <g [appBits]="one.hands" [attr.filter]="'url(#' + id + '-hot)'" />
                </g>
              }
            </g>
          }
          @if (cake(); as spot) {
            <g [attr.transform]="'translate(' + spot.x + ' ' + (spot.y + 0.5) + ')'">
              <g [appBits]="cakes" />
            </g>
          } @else {
            @for (one of dishes(); track $index) {
              <g [attr.transform]="'translate(' + one.x + ' ' + (one.y + 0.4) + ')'">
                <g [appBits]="plate" />
              </g>
              @if (one.glow; as glow) {
                <circle
                  class="glows"
                  [attr.cx]="one.x"
                  [attr.cy]="one.y"
                  r=".48"
                  [attr.stroke]="glow"
                />
              }
            }
          }
          @for (one of things(); track one.id) {
            <g class="thing" [style.transform]="one.at">
              <svg x="-.5" y="-.5" width="1" height="1" [attr.viewBox]="one.crop">
                <image [attr.href]="sheet" [attr.width]="columns" [attr.height]="sheetRows" />
              </svg>
            </g>
          }
          @for (one of bites(); track one.key) {
            <g
              class="bite"
              [class.out]="one.out"
              [style.--x0.px]="one.from.x"
              [style.--y0.px]="one.from.y"
              [style.--x1.px]="one.mouth.x"
              [style.--y1.px]="one.mouth.y"
              [style.--x2.px]="one.away.x"
              [style.--y2.px]="one.away.y"
            >
              <svg x="-.5" y="-.5" width="1" height="1" [attr.viewBox]="one.crop">
                <image [attr.href]="sheet" [attr.width]="columns" [attr.height]="sheetRows" />
              </svg>
            </g>
          }
        </g>
      </g>
    </svg>
  `,
  styles: `
    :host,
    svg {
      display: block;
      width: 100%;
      height: 100%;
    }
    .thing {
      transition: transform 0.5s ease-in-out;
    }
    .bite {
      opacity: 0;
    }
    .glows {
      fill: #fffdf4;
      fill-opacity: 0.85;
      stroke-width: 0.08;
    }
    @media (prefers-reduced-motion: no-preference) {
      /* The clock ticks four times a second. */
      .top {
        transition: transform 0.26s linear;
      }
      .bite {
        animation: eaten 0.42s ease-in both;
      }
      .bite.out {
        animation:
          eaten 0.42s ease-in both,
          spat 0.6s 0.58s ease-out both;
      }
      .hops {
        animation: hops 0.35s ease-out infinite alternate;
        animation-delay: calc(var(--n) * 0.12s);
      }
      .munches {
        animation: munches 0.14s 0.42s ease-in-out 6 alternate;
      }
      .shakes-head {
        animation: head 0.16s 0.42s ease-in-out 6 alternate;
      }
      .glows {
        animation: glows 0.7s ease-in-out infinite alternate;
      }
      .shakes {
        animation: table 0.1s linear 8 alternate;
      }
      .shakes-too {
        animation: table-too 0.1s linear 8 alternate;
      }
    }
    @keyframes eaten {
      from {
        opacity: 1;
        transform: translate(var(--x0), var(--y0)) scale(0.85);
      }
      90% {
        opacity: 1;
      }
      to {
        opacity: 0;
        transform: translate(var(--x1), var(--y1)) scale(0.45);
      }
    }
    @keyframes spat {
      from {
        opacity: 1;
        transform: translate(var(--x1), var(--y1)) scale(0.45);
      }
      to {
        opacity: 0;
        transform: translate(var(--x2), var(--y2)) rotate(300deg) scale(0.85);
      }
    }
    @keyframes hops {
      to {
        transform: translateY(-0.18px);
      }
    }
    @keyframes munches {
      to {
        transform: scale(1.02, 0.97);
      }
    }
    @keyframes head {
      from {
        transform: rotate(-4deg);
      }
      to {
        transform: rotate(4deg);
      }
    }
    @keyframes glows {
      to {
        opacity: 0.5;
      }
    }
    @keyframes table {
      to {
        transform: translateY(0.07px);
      }
    }
    @keyframes table-too {
      to {
        transform: translateY(-0.07px);
      }
    }
    :host-context(.calm-motion) .top,
    :host-context(.calm-motion) g {
      animation: none;
      transition: none;
    }
  `,
})
export class PickyScene {
  readonly frame = input.required<PickyFrame>();
  readonly timed = input(false);
  readonly width = input(0);
  readonly height = input(0);
  protected readonly id = `picky-scene-${++scenes}`;
  protected readonly hot = HUNGER;
  protected readonly waves = WAVES;
  protected readonly hunger = computed(() => `translateY(${-hungerTop(this.frame().near)}px)`);
  protected readonly wall = WALL.low;
  protected readonly cloth = CLOTH.base;
  protected readonly paper = wallBits;
  protected readonly check = clothBits;
  protected readonly edge = edgeBits;
  protected readonly plate = plateBits;
  protected readonly cakes = cakeBits;
  protected readonly sheet = SHEET_URL;
  protected readonly columns = SHEET_COLUMNS;
  protected readonly sheetRows = SHEET_ROWS;

  protected readonly layout = computed(() =>
    pickyLayout(this.width(), this.height(), needsOf(this.frame(), this.timed())),
  );
  protected readonly world = computed(() => {
    const { cx, cy, cell } = this.layout();
    return `translate(${cx} ${cy}) scale(${cell})`;
  });
  protected readonly tiles = computed(() => {
    const { cx, cell, width } = this.layout();
    const from = Math.floor(-cx / cell / 2);
    return Array.from({ length: Math.ceil(width / cell / 2) + 2 }, (_, n) => (from + n) * 2);
  });
  protected readonly rows = computed(() => {
    const { cy, cell, height } = this.layout();
    return Array.from({ length: Math.ceil((height - cy) / cell / 2) }, (_, n) => n * 2);
  });
  protected readonly decor = computed(() => {
    const { cy, cell, width, guests } = this.layout();
    const reach = guests.at(-1)!.x + guests[0]!.size;
    const half = width / cell / 2;
    return [-1, 1].map((side) =>
      half > reach + 1.1
        ? {
            x: side * ((half + reach) / 2 + 0.05),
            y: -1.35,
            size: Math.min(1.15, (half - reach) * 0.42),
            bits: shelfBits,
          }
        : {
            x: side * Math.min(half * 0.66, reach + 1.2),
            y: -cy / cell + 0.62,
            size: 1,
            bits: lampBits,
          },
    );
  });
  protected readonly guests = computed(() => {
    const { guests, mood, meal, asked, game } = this.frame();
    return this.layout().guests.map((spot, n) => {
      const look = LOOKS[guests[n]!]!;
      const [tastes, likes] = [eats(meal?.to ?? 0, n), eats(meal?.who ?? 0, n)];
      const glad = mood === 'party' || (mood === 'glad' && (asked === null || asked === n));
      const [good, bah] = [!glad && likes, !glad && tastes && !likes];
      return {
        ...spot,
        size: spot.size * turnOf(this.frame(), n),
        // Fresh for every bite, so that its little movements play again.
        key: `${game} ${n} ${tastes || likes ? meal?.n : ''} ${glad}`,
        glad,
        eats: good,
        bah,
        hands: handBits(look),
        bits: [
          bodyBits(look),
          eyeBits(look, glad || good ? 'glad' : bah ? 'shut' : 'open'),
          glad || good || bah ? [] : pupilBits(look),
          mouthBits(glad || good ? 'chew' : bah ? 'bah' : 'smile'),
        ],
      };
    });
  });
  protected readonly cake = computed(() =>
    this.frame().mood === 'party' ? this.layout().places[1]! : null,
  );
  protected readonly dishes = computed(() => {
    const { help, cursor, chosen, mood, table } = this.frame();
    const lit = new Set(mood === 'play' ? help?.places : []);
    return this.layout().places.map((spot, n) => ({
      ...spot,
      glow: lit.has(n)
        ? LIGHT.help
        : chosen === n
          ? LIGHT.chosen
          : cursor === n && table[n]
            ? LIGHT.cursor
            : null,
    }));
  });
  protected readonly things = computed(() => {
    const { table, chosen, mood } = this.frame();
    const { places } = this.layout();
    if (mood === 'party') return [];
    return table
      .flatMap((id, n) =>
        id
          ? [
              {
                id,
                crop: crop(id),
                at: `translate(${places[n]!.x}px, ${places[n]!.y - 0.04}px) scale(${chosen === n ? 1.02 : 0.9})`,
              },
            ]
          : [],
      )
      .sort((a, b) => (a.id < b.id ? -1 : 1));
  });
  protected readonly bites = computed(() => {
    const { meal } = this.frame();
    const at = this.layout();
    const from = meal && at.places[meal.place];
    if (!meal || !from) return [];
    return at.guests.flatMap((_, n) => {
      if (!eats(meal.to, n) && !eats(meal.who, n)) return [];
      const mouth = mouthOf(at, n);
      const side = n ? 1 : -1;
      return [
        {
          key: `${meal.n} ${n}`,
          crop: crop(meal.id),
          out: !eats(meal.who, n),
          from,
          mouth,
          away: { x: mouth.x + side * 1.6, y: from.y + 1 },
        },
      ];
    });
  });
}
