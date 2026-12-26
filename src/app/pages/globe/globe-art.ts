import { Component, computed, input } from '@angular/core';
import { ball, type Bit, box, line, shape } from '../../shared/bits/bits';
import { Bits } from '../../shared/bits/bits-art';
import { FIGURES } from './globe-figures';
import type { Place, Spot } from './globe-geo';
import type { Goal, Subject, WithFlag, Zone } from './globe-places';
import { LandArt } from './globe-shape';

// ---- Flags ------------------------------------------------------------------------------------------------

type Flag =
  | { readonly kind: 'down' | 'across'; readonly colors: readonly string[] }
  /** A cross with an edge, a little to the left of the middle. */
  | {
      readonly kind: 'cross';
      readonly ground: string;
      readonly edge: string;
      readonly cross: string;
    }
  | { readonly kind: 'own' };
const FLAG: Readonly<Record<WithFlag, Flag>> = {
  de: { kind: 'across', colors: ['#1d1d1d', '#dd1f26', '#ffce00'] },
  fr: { kind: 'down', colors: ['#1f3f94', '#ffffff', '#e2303d'] },
  it: { kind: 'down', colors: ['#1a8c49', '#ffffff', '#cf2b37'] },
  at: { kind: 'across', colors: ['#e0303b', '#ffffff', '#e0303b'] },
  pl: { kind: 'across', colors: ['#ffffff', '#dc2540'] },
  ie: { kind: 'down', colors: ['#169b62', '#ffffff', '#ff883e'] },
  nl: { kind: 'across', colors: ['#b3202c', '#ffffff', '#23468d'] },
  be: { kind: 'down', colors: ['#1d1d1d', '#fdda25', '#ef3340'] },
  es: { kind: 'across', colors: ['#c8141e', '#ffc400', '#ffc400', '#c8141e'] },
  no: { kind: 'cross', ground: '#d72638', edge: '#ffffff', cross: '#17305f' },
  is: { kind: 'cross', ground: '#1b4f9c', edge: '#ffffff', cross: '#dc2a36' },
  se: { kind: 'cross', ground: '#14649f', edge: '#14649f', cross: '#fecb00' },
  fi: { kind: 'cross', ground: '#ffffff', edge: '#ffffff', cross: '#153f86' },
  dk: { kind: 'cross', ground: '#d02a3e', edge: '#d02a3e', cross: '#ffffff' },
  ch: { kind: 'own' },
  gr: { kind: 'own' },
  gb: { kind: 'own' },
};

@Component({
  selector: 'svg[appFlag]',
  template: `
    @let look = flag();
    @switch (look.kind) {
      @case ('down') {
        @for (color of look.colors; track $index) {
          <svg:rect [attr.x]="$index * 12" width="12.1" height="24" [attr.fill]="color" />
        }
      }
      @case ('across') {
        @let high = 24 / look.colors.length;
        @for (color of look.colors; track $index) {
          <svg:rect
            [attr.y]="$index * high"
            width="36"
            [attr.height]="high + 0.1"
            [attr.fill]="color"
          />
        }
      }
      @case ('cross') {
        <svg:rect width="36" height="24" [attr.fill]="look.ground" />
        <svg:path d="M12.5 0v24M0 12h36" [attr.stroke]="look.edge" stroke-width="7" />
        <svg:path
          d="M12.5 0v24M0 12h36"
          [attr.stroke]="look.cross"
          [attr.stroke-width]="look.edge === look.ground ? 5 : 3.4"
        />
      }
      @default {
        @switch (appFlag()) {
          @case ('ch') {
            <svg:rect x="6" width="24" height="24" fill="#da291c" />
            <svg:path d="M18 5v14M11 12h14" stroke="#fff" stroke-width="4.6" />
          }
          @case ('gr') {
            <svg:rect width="36" height="24" fill="#fff" />
            @for (n of [0, 1, 2, 3, 4]; track n) {
              <svg:rect [attr.y]="n * 5.333" width="36" height="2.7" fill="#0d5eaf" />
            }
            <svg:rect width="13.4" height="13.4" fill="#0d5eaf" />
            <svg:path d="M6.7 0v13.4M0 6.700h13.4" stroke="#fff" stroke-width="2.7" />
          }
          @case ('gb') {
            <svg:rect width="36" height="24" fill="#1b2f6e" />
            <svg:path d="M0 0l36 24M36 0L0 24" stroke="#fff" stroke-width="5" />
            <svg:path d="M0 0l36 24M36 0L0 24" stroke="#cf1b2b" stroke-width="2" />
            <svg:path d="M18 0v24M0 12h36" stroke="#fff" stroke-width="7.6" />
            <svg:path d="M18 0v24M0 12h36" stroke="#cf1b2b" stroke-width="4.6" />
          }
        }
      }
    }
  `,
  host: { viewBox: '0 0 36 24', 'aria-hidden': 'true' },
})
export class FlagArt {
  readonly appFlag = input.required<WithFlag>();
  protected readonly flag = computed(() => FLAG[this.appFlag()]);
}

// ---- Somebody on their own --------------------------------------------------------------------------------

@Component({
  selector: 'svg[appFigure]',
  imports: [Bits],
  template: `<svg:g [appBits]="bits()" />`,
  host: { viewBox: '-1.45 -2.42 2.9 2.56', 'aria-hidden': 'true' },
})
export class FigureArt {
  readonly appFigure = input.required<Subject>();
  protected readonly bits = computed(() => FIGURES[this.appFigure()]);
}

// ---- Where a photo was taken ------------------------------------------------------------------------------

export type Habitat =
  | 'grass'
  | 'jungle'
  | 'desert'
  | 'meadow'
  | 'mountains'
  | 'outback'
  | 'ice'
  | 'sea'
  | 'town';
export function habitatOf(
  { lat }: Place,
  { water, continents, country }: Spot,
  subject: Subject | null,
): Habitat {
  if (subject === 'pyramids' || subject === 'camel') return 'desert';
  if (subject === 'liberty') return 'sea';
  if (subject === 'eiffel' || subject === 'bigben' || subject === 'colosseum' || subject === 'gate')
    return 'town';
  if (subject === 'machu' || subject === 'wall' || subject === 'ibex' || subject === 'llama')
    return 'mountains';
  if (subject === 'polarbear' || subject === 'walrus' || subject === 'penguin') return 'ice';
  if (water) return 'sea';
  if (Math.abs(lat) > 66) return 'ice';
  switch (continents[0]!) {
    case 'af':
      return country === 'mg' || Math.abs(lat) < 5 ? 'jungle' : lat > 17 ? 'desert' : 'grass';
    case 'as':
      return lat < 26 ? 'jungle' : 'mountains';
    case 'sa':
      return lat > -20 ? 'jungle' : 'grass';
    case 'oc':
      return 'outback';
    case 'an':
      return 'ice';
    case 'na':
      return lat < 24 ? 'jungle' : 'grass';
    case 'eu':
      return 'meadow';
  }
}
const palm = (x: number, y: number, size: number): readonly Bit[] => [
  line('#8a5c34', [x, y], [x + size * 0.1, y - size], size * 0.13),
  ...[-1.3, -0.6, 0.6, 1.3].map((a) =>
    line(
      '#2f8f55',
      [x + size * 0.1, y - size],
      [x + size * 0.1 + Math.sin(a) * size * 0.62, y - size * (0.82 + Math.cos(a) * 0.32)],
      size * 0.16,
    ),
  ),
];
const tree = (x: number, y: number, size: number, color = '#4f9f56'): readonly Bit[] => [
  line('#8a5c34', [x, y], [x, y - size * 0.6], size * 0.13),
  ball(color, x, y - size * 0.86, size * 0.86, size * 0.9),
];
const flat = (x: number, y: number, size: number): readonly Bit[] => [
  line('#8a5c34', [x, y], [x, y - size * 0.8], size * 0.09),
  ball('#7f9f45', x, y - size * 0.86, size * 1.3, size * 0.36),
];
const hill = (color: string, x: number, wide: number, tall: number): Bit =>
  ball(color, x, 0.1, wide, tall * 2);
const peak = (x: number, tall: number, color: string, snow = '#ffffff'): readonly Bit[] => [
  shape(color, [
    [x - tall * 0.8, 0],
    [x + tall * 0.8, 0],
    [x, -tall],
  ]),
  shape(snow, [
    [x - tall * 0.24, -tall * 0.7],
    [x - tall * 0.08, -tall * 0.62],
    [x + tall * 0.06, -tall * 0.72],
    [x + tall * 0.24, -tall * 0.7],
    [x, -tall],
  ]),
];
const sun = ball('#fff3b8', 1.45, -2.2, 0.6, 0.6);
const cloud = (x: number, y: number): readonly Bit[] => [
  ball('#ffffff', x, y, 0.8, 0.26),
  ball('#ffffff', x + 0.1, y - 0.12, 0.42, 0.3),
];
/** The sky, the ground, and what stands far behind. */
const PLACES: Readonly<
  Record<Habitat, { readonly sky: string; readonly ground: string; readonly bits: readonly Bit[] }>
> = {
  grass: {
    sky: '#9fdcf5',
    ground: '#e3c25c',
    bits: [sun, hill('#d1ae4e', -1, 2.6, 0.4), ...flat(-1.55, -0.1, 1.15), ...flat(1.6, 0, 0.8)],
  },
  jungle: {
    sky: '#aee9dd',
    ground: '#57a75a',
    bits: [
      ...tree(-1.7, 0, 1.7, '#3d8f55'),
      ...tree(1.75, 0, 1.9, '#2f7f4c'),
      ...palm(-1.15, 0, 1.3),
      ...palm(1.25, 0, 1.1),
    ],
  },
  desert: {
    sky: '#ffe3ae',
    ground: '#eec272',
    bits: [sun, hill('#e3ae5c', -1.1, 2.8, 0.55), hill('#e9b866', 1.4, 2.4, 0.4)],
  },
  meadow: {
    sky: '#a9dcf7',
    ground: '#7cc561',
    bits: [
      ...cloud(-1.2, -2.05),
      hill('#66b055', 1.2, 2.8, 0.55),
      ...tree(-1.55, 0, 1.2),
      ...tree(1.6, -0.2, 0.9),
    ],
  },
  mountains: {
    sky: '#a5d8f6',
    ground: '#86b765',
    bits: [
      ...cloud(1.2, -2.1),
      ...peak(-1.25, 1.75, '#8a94b4'),
      ...peak(1.3, 1.45, '#9ba5c4'),
      ...peak(0.1, 1.1, '#a9b2ce'),
    ],
  },
  outback: {
    sky: '#ffd9b0',
    ground: '#e08a52',
    bits: [sun, box('#c9683d', -1.1, -0.2, 1.7, 0.9, { r: 0.3 }), ...tree(1.55, 0, 1.2, '#8fa85a')],
  },
  ice: {
    sky: '#c6ebfb',
    ground: '#f6fcff',
    bits: [
      ...peak(-1.3, 1.1, '#a9d8ee'),
      ...peak(1.45, 1.35, '#97cce8'),
      hill('#e2f3fb', 0.3, 3, 0.26),
    ],
  },
  sea: {
    sky: '#b5e4fa',
    ground: '#3f9fd8',
    bits: [
      sun,
      ...cloud(-1.1, -2),
      ...[-1.4, -0.2, 1.1].map((x) => ball('#6fbfe8', x, 0.02, 0.9, 0.08)),
    ],
  },
  town: {
    sky: '#b9e2f8',
    ground: '#c9bfae',
    bits: [
      ...cloud(-1.2, -2.1),
      ...(
        [
          [-1.6, 0.7, 1, '#f0b48a'],
          [-1.05, 0.55, 0.72, '#e8d3a2'],
          [1.1, 0.55, 0.8, '#d9b7c9'],
          [1.65, 0.7, 1.1, '#f3cf8f'],
        ] as const
      ).flatMap(([x, w, h, color]) => [
        box(color, x, -h / 2, w, h),
        shape('#b8604a', [
          [x - w * 0.56, -h],
          [x + w * 0.56, -h],
          [x, -h - 0.3],
        ]),
      ]),
    ],
  },
};

export interface Shot {
  readonly place: Place;
  readonly spot: Spot;
  readonly subject: Subject | null;
  readonly flag: WithFlag | null;
}
/** What Ria's camera sees: somebody, a famous place or a flag, in front of where they are. */
@Component({
  selector: 'svg[appShot]',
  imports: [Bits],
  template: `
    @let place = scene();
    <svg:rect x="-2" y="-2.55" width="4" height="3" [attr.fill]="place.sky" />
    <svg:g [appBits]="place.bits" />
    <svg:rect x="-2" y="-.02" width="4" height=".5" [attr.fill]="place.ground" />
    <svg:ellipse cx="0" cy=".08" rx="1.050" ry=".13" fill="#00000026" />
    @if (figure(); as bits) {
      <svg:g [appBits]="bits" />
    }
  `,
  host: { viewBox: '-2 -2.55 4 3', 'aria-hidden': 'true', preserveAspectRatio: 'xMidYMid slice' },
})
export class ShotArt {
  readonly appShot = input.required<Shot>();
  protected readonly scene = computed(() => {
    const { place, spot, subject } = this.appShot();
    return PLACES[habitatOf(place, spot, subject)];
  });
  protected readonly figure = computed(() => {
    const { subject } = this.appShot();
    return subject && FIGURES[subject];
  });
}

// ---- The picture on an order --------------------------------------------------------------------------------

const ZONE_BITS: Readonly<Record<Zone, readonly Bit[]>> = {
  northPole: [ball('#ffffff', 0, -0.86, 0.86, 0.34)],
  southPole: [ball('#ffffff', 0, 0.86, 0.86, 0.34)],
  equator: [line('#ff5a4e', [-0.94, 0], [0.94, 0], 0.13)],
  northHalf: [],
  southHalf: [],
};
/** A small globe with the part that is meant: a hat of ice, the middle line or one half. */
@Component({
  selector: 'svg[appZone]',
  imports: [Bits],
  template: `
    <svg:circle r=".96" fill="#3fa2dc" />
    @if (appZone() === 'northHalf') {
      <svg:path d="M-.96 0A.96 .96 0 0 1 .96 0z" fill="#ffd05a" />
    }
    @if (appZone() === 'southHalf') {
      <svg:path d="M-.96 0A.96 .96 0 0 0 .96 0z" fill="#ffd05a" />
    }
    <svg:g [appBits]="bits()" />
    <svg:circle r=".96" fill="none" stroke="#1f5f8c" stroke-width=".08" />
  `,
  host: { viewBox: '-1.1 -1.1 2.2 2.2', 'aria-hidden': 'true' },
})
export class ZoneArt {
  readonly appZone = input.required<Zone>();
  protected readonly bits = computed(() => ZONE_BITS[this.appZone()]);
}

const LAND_BITS: readonly Bit[] = [
  ball('#3fa2dc', 0, 0.62, 2.2, 0.7),
  ball('#8fd06f', 0, 0.42, 1.5, 0.6),
  ...peak(-0.2, 1.05, '#8a94b4').map((bit) => ({ ...bit, y: bit.y + 0.3 })),
  ...tree(0.42, 0.34, 0.56),
];
const SEA_BITS: readonly Bit[] = [
  ...[-0.42, 0.06, 0.54].flatMap((y, row) =>
    [-0.72, 0, 0.72].map((x) =>
      ball(row === 1 ? '#7cc4ee' : '#3fa2dc', x + (row % 2) * 0.2, y, 0.76, 0.3),
    ),
  ),
];
const CITY_BITS: readonly Bit[] = [
  box('#e8d3a2', -0.56, 0.36, 0.5, 0.9),
  box('#f0b48a', 0, 0.14, 0.52, 1.34),
  box('#d9b7c9', 0.56, 0.42, 0.5, 0.78),
  ...[-0.1, 0.12].flatMap((x) => [-0.24, 0.06, 0.36].map((y) => box('#7a4a5a', x, y, 0.11, 0.16))),
  ...[-0.56, 0.56].flatMap((x) => [0.2, 0.5].map((y) => box('#7a4a5a', x, y, 0.13, 0.17))),
  shape('#ffc531', [
    [0, -1.02],
    [0.1, -0.78],
    [0.34, -0.76],
    [0.16, -0.6],
    [0.22, -0.36],
    [0, -0.5],
    [-0.22, -0.36],
    [-0.16, -0.6],
    [-0.34, -0.76],
    [-0.1, -0.78],
  ]),
];
const COMPASS_BITS: readonly Bit[] = [
  ball('#fff6d8', 0, 0, 1.9, 1.9),
  shape('#e2526e', [
    [0, -0.86],
    [0.2, 0],
    [-0.2, 0],
  ]),
  shape('#46607f', [
    [0, 0.86],
    [0.2, 0],
    [-0.2, 0],
  ]),
  ...[-0.76, 0.76].map((x) => ball('#46607f', x, 0, 0.16, 0.16)),
  ball('#1b2a4a', 0, 0, 0.22, 0.22),
];
const BORDER_BITS: readonly Bit[] = [
  shape('#ffd05a', [
    [-0.8, -0.5],
    [-0.1, -0.8],
    [0.2, -0.3],
    [0.8, -0.35],
    [0.7, 0.4],
    [0.1, 0.8],
    [-0.3, 0.4],
    [-0.85, 0.35],
  ]),
  line('#b97a2e', [0, -0.05], [0, -0.05], 0.5),
  line('#fffaf0', [0, -0.05], [0, -0.05], 0.24),
];
/** The lines of an atlas; which field is meant only the words say. */
const FIELD_BITS: readonly Bit[] = [
  box('#d9f0fb', 0, 0, 1.9, 1.9, { r: 0.12 }),
  box('#ffd05a', 0.31, -0.31, 0.6, 0.6),
  ...[-0.31, 0.31].flatMap((at) => [
    line('#2f7fae', [at - (at > 0 ? 0.3 : 0), -0.94], [at - (at > 0 ? 0.3 : 0), 0.94], 0.07),
    line('#2f7fae', [-0.94, at - (at > 0 ? 0.3 : 0)], [0.94, at - (at > 0 ? 0.3 : 0)], 0.07),
  ]),
];
/** Somebody is looked for, and it is not said who. */
const WHO_BITS: readonly Bit[] = [
  line('#8a5c34', [0.42, 0.42], [0.86, 0.86], 0.24),
  ball('#46607f', -0.12, -0.12, 1.5, 1.5),
  ball('#fffaf0', -0.12, -0.12, 1.16, 1.16),
  line('#e2526e', [-0.36, -0.36], [-0.14, -0.52], 0.15),
  line('#e2526e', [-0.14, -0.52], [0.1, -0.38], 0.15),
  line('#e2526e', [0.1, -0.38], [-0.12, -0.08], 0.15),
  line('#e2526e', [-0.12, 0.2], [-0.12, 0.2], 0.17),
];
/**
 * What stands on the card of an order. It never shows the shape of the land that is asked for,
 * unless that is the question: a continent has a hill and a tree, a country a flag pole without a
 * flag.
 */
@Component({
  selector: 'app-order-picture',
  imports: [Bits, FigureArt, FlagArt, LandArt, ZoneArt],
  template: `
    @let one = shown();
    @switch (one?.kind) {
      @case ('animal') {
        <svg [appFigure]="one.animal" />
      }
      @case ('landmark') {
        <svg [appFigure]="one.landmark" />
      }
      @case ('flag') {
        <svg class="flag" [appFlag]="one.country" />
      }
      @case ('zone') {
        <svg [appZone]="one.zone" />
      }
      @case ('shape') {
        <svg [appLand]="one.land" />
      }
      @case ('case') {
        <svg [appFigure]="'case'" />
      }
      @default {
        <svg viewBox="-1.1 -1.1 2.2 2.2" aria-hidden="true"><g [appBits]="bits()" /></svg>
      }
    }
  `,
  styles: `
    :host {
      display: grid;
      place-items: center;
      min-width: 0;
      min-height: 0;
    }
    svg {
      display: block;
      width: 100%;
      height: 100%;
    }
    .flag {
      filter: drop-shadow(0 1px 2px #0005);
    }
  `,
})
export class OrderPicture {
  readonly goal = input.required<Goal>();
  /** Who is meant is still to be found out. */
  readonly secret = input(false);
  protected readonly shown = computed(() => (this.secret() ? null : this.goal()));
  protected readonly bits = computed((): readonly Bit[] => {
    if (this.secret()) return WHO_BITS;
    const { kind } = this.goal();
    if (kind === 'field') return FIELD_BITS;
    if (kind === 'ocean') return SEA_BITS;
    if (kind === 'continent') return LAND_BITS;
    if (kind === 'capital') return CITY_BITS;
    return kind === 'riddle' ? COMPASS_BITS : BORDER_BITS;
  });
}
