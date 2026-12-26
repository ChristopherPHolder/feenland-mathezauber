import { Component, computed, input } from '@angular/core';
import {
  ballArt,
  balloonArt,
  box,
  comboArt,
  fill,
  guestArt,
  LAMP_ART,
  line,
  outlined,
  oval,
  PARK_ART,
  partArt,
  ROSA_ART,
  type Art,
} from './fair-art';
import { FairPieces } from './fair-art-view';
import { bagArt, diceArt, wheelArt } from './fair-pictures';
import { isRest, type FairFrame } from './fair-frame';
import {
  AWNING_BULBS,
  barRoom,
  BULB_TONES,
  bulbOrder,
  chartBoard,
  guestSpot,
  isLit,
  placeBags,
  placeDice,
  placeLantern,
  placeMenu,
  placeRosa,
  placeShelf,
  placeTubes,
  placeWheel,
  project,
  stallFor,
  type Cell,
  type Round,
  type Stall,
} from './fair-layout';
import { isRow } from './fair-tasks';
import { FAIR_PARTS, LOOKS, type FairPart } from './fair-things';
import { LAMPS, placeBigWheel, ridesLit, spokeAngle, spokeLit, SPOKES } from './fair-wheel';

/** One picture on the stage: pieces drawn in a box of 100 units, `scale` pixels to the unit. */
interface Prop {
  readonly key: string;
  readonly art: Art;
  readonly x: number;
  readonly y: number;
  readonly scale: number;
  readonly look: string;
}

/** Where each part of the fair stands behind the stall: x as a share, size, how far back. */
export const PARK_SPOTS: Readonly<Record<FairPart, readonly [number, number, 0 | 1]>> = {
  gate: [-0.05, 1.7, 1],
  balloons: [0.62, 1.3, 1],
  tent: [-0.62, 2.1, 0],
  carousel: [0.3, 1.9, 1],
  candy: [-0.32, 1.35, 1],
  ferris: [0.72, 2.9, 0],
  slide: [-0.86, 2.2, 0],
  icecream: [-0.72, 1.25, 1],
  train: [0.9, 1.3, 1],
  theatre: [-0.24, 1.6, 0],
  lanterns: [0.36, 2, 0],
  fireworks: [0.06, 2.1, 0],
  crystal: [-0.44, 1.25, 0],
  swings: [0.5, 1.7, 0],
  popcorn: [0.18, 1.05, 1],
  pirate: [0.9, 2, 0],
  teacups: [-0.5, 1.25, 1],
  cans: [-0.17, 1.1, 1],
  pretzels: [0.45, 1.1, 1],
  swans: [0.76, 1.25, 1],
};

/** Everything the flat stall draws, in pixels of a scene of this size. */
export function drawing(frame: FairFrame, stall: Stall) {
  const px = (x: number, y: number) => project(stall, x, y);
  const prop = (key: string, art: Art, x: number, y: number, size: number, look = ''): Prop => ({
    key,
    art,
    ...px(x, y),
    scale: (size * stall.scale) / 100,
    look,
  });
  const rect = (x: number, y: number, width: number, height: number, r = 0) => {
    const a = px(x - width / 2, y + height);
    const b = px(x + width / 2, y);
    return box(a.x, a.y, b.x - a.x, b.y - a.y, r);
  };
  const { counter, top, inner, scale } = stall;
  const spread = stall.shown.width / 2;
  const { kind, tally, ways } = frame;
  const gone = frame.gone ? 1 : 1 - (frame.timer ?? 1);
  const lit = ridesLit(frame.lit, gone);

  const park = [0, 1].flatMap((row) =>
    FAIR_PARTS.filter((part) => PARK_SPOTS[part][2] === row).map((part) => {
      const [x, size] = PARK_SPOTS[part];
      const lift = part === 'fireworks' ? 2.1 : 0;
      const big = size * (stall.narrow ? 0.9 : 1.08);
      const y = counter + (row ? -0.05 : 0.35) + big * 0.48 + lift;
      return prop(part, PARK_ART[part], x * spread, y, big, lit.includes(part) ? 'lit' : 'dark');
    }),
  );

  const props: Prop[] = [];
  const rosa = placeRosa(stall, kind, !!tally);
  props.push(prop('rosa', ROSA_ART, rosa.x, rosa.y + rosa.size * 1.1, rosa.size * 2.1, frame.mood));

  const bags = placeBags(stall, Math.max(1, frame.bags.length));
  frame.bags.forEach((bag, n) => {
    const place: Round = bags[n];
    props.push(
      prop(`bag${n}`, bagArt(bag, frame.sorted, frame.turn + n), place.x, place.y, place.r * 2, ''),
    );
  });
  if (frame.wheel) {
    const wheel = placeWheel(stall);
    props.push(
      prop(
        'wheel',
        [
          ...(stall.narrow ? [] : [line('M0 0L-30 58M0 0L30 58', '#8a5a2b', 7)]),
          ...wheelArt(frame.wheel, tally ? tally.field : null),
          outlined('M-7 -57H7L0 -43Z', '#ffc83d', '#8a5a00', 1.6),
        ],
        wheel.x,
        wheel.y,
        wheel.r * 2,
      ),
    );
  }
  if (frame.dice)
    placeDice(stall, frame.dice.length).forEach((die, n) =>
      props.push(prop(`die${n}`, diceArt(frame.dice![n]), die.x, die.y, die.r * 2 * 1.1)),
    );

  const wood: Art[] = [];
  const marks: Prop[] = [];
  if (tally) {
    const tubes = placeTubes(stall, kind, tally.bars.length);
    const room = barRoom(tally.bars.map((bar) => bar.count));
    const chip = tubes.high / room;
    const board = chartBoard(tubes);
    wood.push([
      outlined(rect(board.x, board.y, board.width, board.height, 9), '#2a1d52', '#ffd98a', 3),
    ]);
    tally.bars.forEach((bar, n) => {
      const x = tubes.xs[n];
      const color = bar.kind ? LOOKS[bar.kind].color : isRest(bar) ? '#a99fc4' : '#ffb340';
      wood.push([
        outlined(rect(x, tubes.floor, tubes.width, tubes.high, 5), '#e6f4ff30', '#cfe6ff', 2),
        ...Array.from({ length: bar.count }, (_, c) =>
          outlined(
            rect(
              x,
              tubes.floor + c * chip,
              tubes.width * 0.84,
              chip * 0.9,
              Math.min(4, chip * scale * 0.3),
            ),
            color,
            '#1d1436',
            0.8,
          ),
        ),
      ]);
      if (bar.kind)
        marks.push(
          prop(
            `mark${n}`,
            ballArt(bar.kind),
            x,
            tubes.floor - 0.3,
            Math.min(0.46, tubes.width),
            '',
          ),
        );
    });
  }

  if (ways) {
    const cell = (key: string, art: Art, { x, y, size }: Cell, look = '') =>
      prop(key, art, x, y, size, look);
    if (ways.menu) {
      const menu = placeMenu(
        stall,
        ways.kit.parts.map((row) => row.length),
      );
      wood.push(
        menu.boards.map(({ x, y, width }) => fill(rect(x, y - 0.1, width, 0.1, 2), '#c98a4a')),
      );
      let index = 0;
      for (const row of ways.kit.parts)
        for (const part of row) {
          props.push(cell(`menu${index}`, partArt(part), menu.cells[index]));
          index++;
        }
    } else {
      const shelf = placeShelf(stall, ways.shelf.length, isRow(ways.kit));
      wood.push(
        shelf.boards.map(({ x, y, width }) => fill(rect(x, y - 0.1, width, 0.1, 2), '#c98a4a')),
      );
      ways.shelf.forEach((combo, n) => {
        const spot = shelf.cells[n];
        if (combo) {
          props.push(
            cell(`shelf${n}`, comboArt(ways.kit, combo), spot, ways.twin === n ? 'twin' : 'in'),
          );
        } else if (ways.marked)
          props.push(cell(`empty${n}`, [line(oval(0, 8, 26), '#ffffff80', 3)], spot, 'empty'));
      });
      if (ways.hand && !frame.solved)
        props.push(cell('hand', comboArt(ways.kit, ways.hand), shelf.hand));
    }
  }

  const guests = frame.guests.flatMap(({ guest, has }, n) => {
    const { x, size } = guestSpot(stall, kind, n, frame.places, n === frame.guests.length - 1);
    const y = size * 0.72;
    const held =
      has === 'balloon'
        ? [prop(`balloon${n}`, balloonArt(n), x + size * 0.52, y + size * 0.75, size * 1.05, 'in')]
        : has === 'lamp'
          ? [prop(`lamp${n}`, LAMP_ART, x + size * 0.55, y + size * 0.2, size * 0.9, 'in')]
          : [];
    return [
      ...held,
      prop(
        `guest${n}`,
        guestArt(guest),
        x,
        y,
        size * 1.4,
        has === 'question' ? 'asking' : 'served',
      ),
    ];
  });

  const lamp = placeLantern(stall, kind);
  const order = bulbOrder(AWNING_BULBS);
  const flags = 12;
  const eave = px(0, top);
  const roof = eave.y;
  const wide = stall.width / flags;
  return {
    park,
    wood: wood.flat(),
    props,
    marks,
    guests,
    ground: px(0, counter - 0.1).y,
    counter: [
      fill(rect(0, 0, inner + 0.5, counter - 0.12), '#5b3a86'),
      ...Array.from({ length: 11 }, (_, n) =>
        fill(
          rect(-inner / 2 + ((n + 0.5) * inner) / 11, 0, (inner / 11) * 0.5, counter - 0.12),
          '#7a54ab',
        ),
      ),
      outlined(rect(0, counter - 0.14, inner + 0.7, 0.16, 3), '#e0a963', '#7c4a22', 2),
    ],
    posts: [-1, 1].map((side) =>
      outlined(
        rect(side * (inner / 2 + 0.1), counter, 0.2, top - counter, 3),
        '#f5e3ff',
        '#6b4a9a',
        2,
      ),
    ),
    awning: Array.from({ length: flags }, (_, n) =>
      fill(
        `M${n * wide} 0H${(n + 1) * wide}V${roof}q${-wide / 2} ${wide * 0.42} ${-wide} 0Z`,
        n % 2 ? '#fff3ea' : '#e2486f',
      ),
    ),
    lantern: !frame.timed
      ? null
      : {
          ...prop('lantern', LAMP_ART.slice(0, 2), lamp.x, lamp.y, 1.5),
          flame: frame.gone ? 0 : 0.35 + 0.65 * (frame.timer ?? 1),
        },
    /** The big wheel behind the stall, whose spokes go out one after another. */
    bigWheel: !frame.timed ? null : bigWheelArt(stall, gone),
    /** The string lights along the scallops go out one after another, and evening falls. */
    dusk: !frame.timed ? 0 : frame.gone ? 0.72 : gone * 0.42,
    bulbs: !frame.timed
      ? []
      : order.map((rank, n) => ({
          x: ((n + 1) * wide) / 2,
          y: roof + (n % 2 ? 0 : wide * 0.2),
          r: Math.min(6.5, wide * 0.12),
          tone: BULB_TONES[n % BULB_TONES.length],
          on: !frame.gone && isLit(rank, AWNING_BULBS, gone),
          // They come back on in a wave from the middle.
          wait: ((AWNING_BULBS - 1 - rank) / AWNING_BULBS) * 0.7,
        })),
  };
}

function bigWheelArt(stall: Stall, gone: number) {
  const { x, y, r } = placeBigWheel(stall);
  const hub = project(stall, x, y);
  const size = r * stall.scale;
  return {
    ...hub,
    r: size,
    steel: Array.from({ length: SPOKES }, (_, n) => {
      const a = spokeAngle(n);
      return `M${hub.x} ${hub.y}L${hub.x + Math.cos(a) * size} ${hub.y - Math.sin(a) * size}`;
    }).join(''),
    lamps: LAMPS.map((lamp) => ({
      x: hub.x + lamp.x * size,
      y: hub.y - lamp.y * size,
      r: Math.max(1.6, lamp.size * size),
      on: spokeLit(lamp.spoke, gone),
      tone: lamp.cabin ? BULB_TONES[lamp.spoke % BULB_TONES.length]! : '#ffe0a0',
    })),
  };
}

/**
 * Rosa's stall as a flat picture: what shows without WebGL, while the 3D world loads, and in the
 * "how to play" film. It reads the same frame and the same layout as the 3D world.
 */
@Component({
  selector: 'app-fair-scene',
  imports: [FairPieces],
  template: `<svg
    [attr.viewBox]="'0 0 ' + stall().width + ' ' + stall().height"
    preserveAspectRatio="xMidYMid slice"
    aria-hidden="true"
  >
    @let d = view();
    <defs>
      <linearGradient id="fair-night" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#1c1746" />
        <stop offset="0.6" stop-color="#4a3786" />
        <stop offset="1" stop-color="#a65f9a" />
      </linearGradient>
    </defs>
    <rect fill="url(#fair-night)" width="100%" height="100%" />
    @for (star of stars; track $index) {
      <circle
        class="star"
        [attr.cx]="star.x * stall().width"
        [attr.cy]="star.y * stall().height"
        [attr.r]="star.r"
      />
    }
    @for (prop of d.park; track prop.key) {
      <g [attr.transform]="'translate(' + prop.x + ' ' + prop.y + ') scale(' + prop.scale + ')'">
        <g [class]="'part is-' + prop.look" [appFairPieces]="prop.art" />
      </g>
    }
    <rect class="grass" [attr.y]="d.ground" width="100%" height="100%" />
    @if (d.dusk) {
      <rect class="dusk" [attr.opacity]="d.dusk" width="100%" height="100%" />
    }
    @if (d.bigWheel; as wheel) {
      <path [attr.d]="wheel.steel" stroke="#6f62b8" stroke-width="2" />
      <circle
        [attr.cx]="wheel.x"
        [attr.cy]="wheel.y"
        [attr.r]="wheel.r"
        fill="none"
        stroke="#6f62b8"
        stroke-width="3"
      />
      @for (lamp of wheel.lamps; track $index) {
        <circle
          [attr.cx]="lamp.x"
          [attr.cy]="lamp.y"
          [attr.r]="lamp.r"
          [attr.fill]="lamp.on ? lamp.tone : '#4b4478'"
        />
      }
    }
    @if (frame().gone) {
      @for (fly of flies; track $index) {
        <circle
          class="fly"
          r="3"
          [attr.cx]="fly.x * stall().width"
          [attr.cy]="fly.y * stall().height"
          [style.animation-delay.s]="-fly.wait"
        />
      }
    }
    <g [appFairPieces]="d.posts" />
    <g [appFairPieces]="d.counter" />
    @if (frame().ways) {
      <g [appFairPieces]="d.wood" />
    }
    @for (prop of d.props; track prop.key) {
      <g [attr.transform]="'translate(' + prop.x + ' ' + prop.y + ') scale(' + prop.scale + ')'">
        <g
          [class]="'prop is-' + prop.look"
          [class.startled]="frame().gone && prop.key === 'rosa'"
          [appFairPieces]="prop.art"
        />
      </g>
    }
    @if (!frame().ways) {
      <g [appFairPieces]="d.wood" />
    }
    @for (prop of d.marks; track prop.key) {
      <g [attr.transform]="'translate(' + prop.x + ' ' + prop.y + ') scale(' + prop.scale + ')'">
        <g [appFairPieces]="prop.art" />
      </g>
    }
    @for (prop of d.guests; track prop.key) {
      <g [attr.transform]="'translate(' + prop.x + ' ' + prop.y + ') scale(' + prop.scale + ')'">
        <g
          [class]="'guest is-' + prop.look"
          [class.startled]="frame().gone"
          [appFairPieces]="prop.art"
        />
      </g>
    }
    <g [appFairPieces]="d.awning" />
    @for (bulb of d.bulbs; track $index) {
      <g
        class="bulb"
        [class.on]="bulb.on"
        [style.--tone]="bulb.tone"
        [style.transition-delay.s]="frame().solved ? bulb.wait : 0"
      >
        <circle class="halo" [attr.cx]="bulb.x" [attr.cy]="bulb.y" [attr.r]="bulb.r * 2.2" />
        <circle class="glass" [attr.cx]="bulb.x" [attr.cy]="bulb.y" [attr.r]="bulb.r" />
      </g>
    }
    @if (d.lantern; as lamp) {
      <g [attr.transform]="'translate(' + lamp.x + ' ' + lamp.y + ') scale(' + lamp.scale + ')'">
        <circle class="glow" [attr.r]="42 * lamp.flame" />
        <g [appFairPieces]="lamp.art" />
        <path
          class="flame"
          d="M0 -11Q8 -2 0 7Q-8 -2 0 -11Z"
          [attr.transform]="'translate(0 6) scale(' + lamp.flame + ') translate(0 -6)'"
        />
      </g>
    }
  </svg>`,
  styleUrl: './fair-scene.css',
})
export class FairScene {
  readonly frame = input.required<FairFrame>();
  readonly width = input(0);
  readonly height = input(0);
  protected readonly stall = computed(() =>
    stallFor(this.width(), this.height(), this.frame().timed),
  );
  protected readonly view = computed(() => drawing(this.frame(), this.stall()));
  protected readonly stars = Array.from({ length: 26 }, (_, n) => ({
    x: ((n * 61) % 100) / 100,
    y: (((n * 37) % 50) + 12) / 100,
    r: 0.8 + (n % 3) * 0.5,
  }));
  /** Fireflies in the dark: behind the counter, so they never lie on what counts. */
  protected readonly flies = Array.from({ length: 14 }, (_, n) => ({
    x: ((n * 61.8) % 100) / 100,
    y: 0.2 + ((n * 75.5) % 45) / 100,
    wait: (n * 0.7) % 3,
  }));
}
