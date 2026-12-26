import { Component, computed, input, output } from '@angular/core';
import { ball, type Bit, box, line, shape } from '../../shared/bits/bits';
import { Bits } from '../../shared/bits/bits-art';
import { LEAN } from './nuts-layout';
import { NUT } from './nuts-looks';
import type { PartId } from './nuts-machine';
import type { NutKind, Tray } from './nuts-stages';
import { flapBits, nutBits, partBits } from './nuts-things';

const HUSK = '#8fa63a';
const HUSK_DARK = '#6f8429';
const SHELL = '#d9b98a';
const spikes = (x: number, y: number, r: number, count: number, from = 0): readonly Bit[] =>
  Array.from({ length: count }, (_, n) => {
    const a = ((from + (n * 360) / count) * Math.PI) / 180;
    const [dx, dy] = [Math.cos(a), Math.sin(a)];
    return line(
      HUSK_DARK,
      [x + dx * r * 0.8, y + dy * r * 0.8],
      [x + dx * r * 1.25, y + dy * r * 1.25],
      0.05,
    );
  });
const big = (bits: readonly Bit[], by: number): readonly Bit[] =>
  bits.map((bit) => ({
    ...bit,
    x: bit.x * by,
    y: bit.y * by,
    w: bit.w * by,
    h: bit.h * by,
    r: bit.r * by,
    ...(bit.points ? { points: bit.points.map(([x, y]) => [x * by, y * by] as const) } : {}),
  }));

/** The store of the squirrels: a nut or a seed for every level, within one unit of 0, 0. */
const STORE: readonly (readonly Bit[])[] = [
  big(nutBits('hazel'), 4.2),
  big(nutBits('walnut'), 4.2),
  big(nutBits('acorn'), 4.4),
  // Beechnuts: two with three edges each, in their open case.
  [
    ...spikes(0, 0.3, 0.62, 14),
    shape(HUSK_DARK, [
      [-0.72, 0.1],
      [0.72, 0.1],
      [0.42, 0.78],
      [-0.42, 0.78],
    ]),
    ...[-0.28, 0.28].flatMap((x) => [
      shape('#8a4b20', [
        [x, -0.72],
        [x + 0.27, 0.36],
        [x - 0.27, 0.36],
      ]),
      shape('#b5713a', [
        [x, -0.72],
        [x + 0.04, 0.36],
        [x - 0.27, 0.36],
      ]),
    ]),
    shape(HUSK, [
      [-0.62, 0.26],
      [0.62, 0.26],
      [0.38, 0.78],
      [-0.38, 0.78],
    ]),
  ],
  // A sweet chestnut looks out of its prickles.
  [
    ...spikes(0, 0.08, 0.72, 22),
    ball(HUSK, 0, 0.08, 1.5, 1.4),
    ball('#f3e6c4', 0, 0.02, 1.02, 0.92),
    ball('#7a3b1a', 0, 0.08, 0.86, 0.74),
    ball('#a75c2c', -0.16, -0.06, 0.26, 0.16, { turn: -24 }),
    ball('#e7cfa0', 0, 0.36, 0.5, 0.16),
  ],
  // The seed of a maple with its wing.
  [
    shape('#dfa54e', [
      [-0.5, 0.42],
      [-0.2, -0.14],
      [0.5, -0.78],
      [0.86, -0.66],
      [0.72, -0.2],
      [-0.2, 0.62],
    ]),
    line('#b9772d', [-0.4, 0.4], [0.72, -0.62], 0.05),
    line('#b9772d', [-0.2, 0.36], [0.66, -0.3], 0.035),
    ball('#8fa63a', -0.5, 0.5, 0.56, 0.44, { turn: -40 }),
  ],
  // A sunflower seed with its stripes.
  [
    ball('#2f2a2c', 0, 0, 0.84, 1.62),
    shape('#2f2a2c', [
      [-0.3, -0.5],
      [0, -0.95],
      [0.3, -0.5],
    ]),
    ...[-0.24, 0, 0.24].map((x) =>
      box('#f4efe4', x, 0.02 + Math.abs(x) * 0.4, 0.07, 1.3 - Math.abs(x) * 2, { r: 0.03 }),
    ),
  ],
  // A peanut in its shell.
  [
    ball(SHELL, 0, -0.42, 0.88, 0.92),
    ball(SHELL, 0, 0.38, 1, 1.04),
    box(SHELL, 0, 0, 0.66, 0.6, { r: 0.1 }),
    ...[-0.22, 0.02, 0.26].flatMap((x) => [
      box('#b8915c', x, -0.42, 0.045, 0.6, { r: 0.02 }),
      box('#b8915c', x, 0.4, 0.045, 0.7, { r: 0.02 }),
    ]),
    ...[-0.62, -0.2, 0.2, 0.6].map((y) => box('#b8915c', 0, y, 0.62, 0.035, { r: 0.015 })),
  ],
  // An almond.
  [
    shape('#b06a34', [
      [0, -0.9],
      [0.34, -0.4],
      [-0.34, -0.4],
    ]),
    ball('#b06a34', 0, 0.12, 1.06, 1.4),
    ...[-0.28, -0.1, 0.1, 0.28].map((x) =>
      box('#8a4b20', x, 0.12, 0.04, 1.1 - Math.abs(x) * 1.2, { r: 0.02 }),
    ),
  ],
  // The cone of a pine.
  [
    box('#6b4a2b', 0, -0.86, 0.12, 0.24, { r: 0.05 }),
    ...[-0.62, -0.34, -0.04, 0.27, 0.56].flatMap((y, row) => {
      const wide = [0.5, 0.86, 1.06, 0.96, 0.6][row]!;
      const many = [2, 3, 4, 3, 2][row]!;
      return Array.from({ length: many }, (_, n) => {
        const x = ((n + 0.5) / many - 0.5) * wide;
        return [
          ball('#6f4323', x, y, wide / many + 0.16, 0.44),
          ball('#a8703c', x, y + 0.06, wide / many, 0.24),
        ];
      }).flat();
    }),
  ],
  // A cashew under its fruit.
  [
    box('#6f8429', 0, -0.84, 0.1, 0.26, { r: 0.04 }),
    shape('#f0a63a', [
      [-0.36, -0.74],
      [0.36, -0.74],
      [0.52, 0.1],
      [-0.52, 0.1],
    ]),
    ball('#e2632f', 0, 0, 1.06, 0.6),
    ball('#f7c968', -0.18, -0.4, 0.16, 0.42, { turn: 6 }),
    ball('#7f8a6a', 0.06, 0.52, 0.8, 0.44, { turn: -10 }),
    ball('#e2632f', 0.06, 0.32, 0.34, 0.24),
  ],
  // A pistachio with its shell open.
  [
    ball('#e6cfa2', 0, 0.06, 1.16, 1.56),
    ball('#7f9a3a', 0.04, -0.08, 0.56, 1.24),
    ball('#8d4a63', 0.12, -0.02, 0.2, 0.9),
    ball('#f6e6c4', -0.38, 0.1, 0.16, 0.9, { turn: 8 }),
    ball('#d6b983', 0, 0.62, 0.8, 0.36),
  ],
  // A coconut, half of it open.
  [
    ball('#5f3a22', 0, 0, 1.66, 1.62),
    ...[-0.5, -0.2, 0.4].map((x) =>
      box('#86572f', x, -0.42 + Math.abs(x) * 0.2, 0.05, 0.5, { r: 0.02, turn: x * 40 }),
    ),
    ball('#fffaf0', 0, 0.3, 1.3, 0.82),
    ball('#d9ebf2', 0, 0.36, 0.9, 0.5),
  ],
  // Three Brazil nuts, like pieces of an orange.
  [
    ...[-34, 34, 0].flatMap((turn, n) => {
      const x = [-0.4, 0.4, 0][n]!;
      const y = [0.06, 0.06, 0.16][n]!;
      return [
        ball(['#7a5636', '#7a5636', '#93693f'][n]!, x, y, 0.62, 1.4, { turn }),
        ball(['#94704c', '#94704c', '#b78b5b'][n]!, x - 0.08, y, 0.16, 1, { turn }),
      ];
    }),
  ],
  // A macadamia: round, with a slit in its hard shell.
  [
    ball('#7a4a2c', 0, 0.04, 1.6, 1.56),
    ball('#9c6640', -0.12, -0.12, 1.16, 1.06),
    ball('#c79a6d', -0.36, -0.4, 0.34, 0.22, { turn: -34 }),
    shape('#fff3d6', [
      [0.06, -0.6],
      [0.24, 0],
      [0.1, 0.62],
      [-0.02, 0],
    ]),
  ],
  // A pecan with its long furrows.
  [
    ball('#8a4f28', 0, 0, 0.98, 1.72),
    ...[-0.26, 0, 0.26].map((x) =>
      box('#5f3216', x, 0, 0.06, 1.36 - Math.abs(x) * 1.6, { r: 0.03, turn: x * 14 }),
    ),
    ...[-0.13, 0.13].map((x) => ball('#b87643', x, -0.06, 0.09, 1.1, { turn: x * 20 })),
  ],
  // A dandelion seed under its parachute.
  [
    ...Array.from({ length: 11 }, (_, n) => {
      const a = ((n - 5) * 15 * Math.PI) / 180;
      const to = [Math.sin(a) * 0.86, -0.06 - Math.cos(a) * 0.8] as const;
      return [line('#9fb4c4', [0, -0.06], to, 0.035), ball('#f4f8fb', to[0], to[1], 0.15)];
    }).flat(),
    line('#8fa3b1', [0, -0.06], [0, 0.56], 0.05),
    ball('#7a5636', 0, 0.7, 0.2, 0.42),
    ball('#a98258', -0.03, 0.66, 0.06, 0.24),
  ],
  // Two peas in their open pod.
  [
    ball('#5f8f33', 0, 0.08, 1.86, 0.98, { turn: -14 }),
    ball('#a9cf6b', 0, 0.02, 1.6, 0.68, { turn: -14 }),
    ...[-0.5, 0, 0.5].flatMap((x) => [
      ball('#6fae3c', x, 0.02 - x * 0.24, 0.46),
      ball('#cfe9a0', x - 0.08, -0.08 - x * 0.24, 0.13),
    ]),
    line('#4a7426', [0.84, -0.18], [1, -0.42], 0.08),
  ],
  // Two linden nuts hang under their wing.
  [
    ball('#c9d58a', 0.1, -0.42, 0.52, 1.24, { turn: 66 }),
    line('#93a350', [-0.5, -0.2], [0.68, -0.64], 0.04),
    line('#7d8a45', [0.02, -0.4], [0, 0.2], 0.05),
    line('#7d8a45', [0, 0.16], [-0.32, 0.44], 0.05),
    line('#7d8a45', [0, 0.16], [0.32, 0.44], 0.05),
    ...[-0.36, 0.36].flatMap((x) => [
      ball('#8b7a4a', x, 0.62, 0.5),
      ball('#b5a56d', x - 0.08, 0.54, 0.16),
    ]),
  ],
  // Many small seeds of a pumpkin: one big one in front.
  [
    ball('#e8842a', 0, 0.06, 1.8, 1.5),
    ...[-0.52, 0.52].map((x) => ball('#cf6a1c', x, 0.06, 0.16, 1.24, { turn: x * -10 })),
    box('#5f8f33', 0, -0.78, 0.18, 0.32, { r: 0.06, turn: 10 }),
    ball('#fff3d6', 0, 0.16, 0.62, 0.86),
    shape('#fff3d6', [
      [-0.2, -0.12],
      [0, -0.42],
      [0.2, -0.12],
    ]),
    ball('#e3cf9f', 0, 0.18, 0.4, 0.6),
    ball('#fffaf0', 0, 0.18, 0.3, 0.48),
  ],
];

/** A nut of the store (by the number of its level), for the album and the finish card. */
@Component({
  selector: 'app-store-nut',
  imports: [Bits],
  template: ` <svg viewBox="-1.1 -1.1 2.2 2.2" aria-hidden="true"><g [appBits]="bits()" /></svg> `,
  styles: `
    :host,
    svg {
      display: block;
      width: 100%;
    }
  `,
})
export class StoreNut {
  readonly nut = input.required<number>();
  protected readonly bits = computed(() => STORE[this.nut() - 1]!);
}

/** A part as it lies in the tray. */
@Component({
  selector: 'app-nuts-part',
  imports: [Bits],
  template: `
    <svg viewBox="-.5 -.42 1 .84" aria-hidden="true">
      <g [attr.transform]="lean()"><g [appBits]="bits()" /></g>
    </svg>
  `,
  styles: `
    :host,
    svg {
      display: block;
      width: 100%;
      height: 100%;
    }
  `,
})
export class PartPicture {
  readonly part = input.required<PartId>();
  protected readonly bits = computed(() => partBits(this.part()));
  protected readonly lean = computed(() =>
    this.part() === 'cross'
      ? null
      : `rotate(${-LEAN})${this.part() === 'switch' ? ' translate(0 -.06)' : ''}`,
  );
}

export interface TrayPart {
  readonly id: PartId;
  readonly label: string;
}
/** What there is to build with: a key for every kind of part, and how many of it are left. */
@Component({
  selector: 'app-nuts-tray',
  imports: [PartPicture],
  template: `
    @for (one of parts(); track one.id) {
      <button
        type="button"
        class="part"
        [attr.data-part]="one.id"
        [class.out]="!tray()[one.id]"
        [attr.aria-pressed]="hand() === one.id"
        [attr.aria-label]="one.label"
        (click)="pick.emit(one.id)"
      >
        <app-nuts-part [part]="one.id" />
        <b aria-hidden="true">{{ tray()[one.id] }}</b>
      </button>
    }
  `,
  styles: `
    :host {
      display: flex;
      gap: 8px;
      min-width: 0;
      min-height: 0;
    }
    .part {
      position: relative;
      flex: 1 1 0;
      min-width: 0;
      padding: 6px;
      border: 0;
      border-radius: 16px;
      background: #fff6e2;
      box-shadow:
        inset 0 0 0 2px #b98a4e,
        0 3px 0 #b98a4e;
      color: #33241a;
      cursor: pointer;
      touch-action: manipulation;
    }
    .part[aria-pressed='true'] {
      background: #ffe08a;
      box-shadow:
        inset 0 0 0 4px #a55a12,
        0 3px 0 #a55a12;
    }
    .part.out {
      background: #efe6d4;
    }
    .out app-nuts-part {
      opacity: 0.35;
    }
    .part:focus-visible {
      outline: 4px solid var(--focus);
      outline-offset: 2px;
    }
    b {
      position: absolute;
      right: 4px;
      bottom: 4px;
      display: grid;
      place-items: center;
      min-width: 26px;
      height: 26px;
      border-radius: 13px;
      background: #33241a;
      color: #fff;
      font-size: 17px;
      line-height: 1;
    }
    .out b {
      background: #6d5b4b;
    }
  `,
})
export class NutsTray {
  readonly parts = input.required<readonly TrayPart[]>();
  readonly tray = input.required<Tray>();
  readonly hand = input<PartId | null>(null);
  readonly pick = output<PartId>();
}

/** One kind of nut, for the bag. */
@Component({
  selector: 'app-nuts-kind',
  imports: [Bits],
  template: `<svg viewBox="-.24 -.27 .48 .5" aria-hidden="true"><g [appBits]="bits()" /></svg>`,
  styles: `
    :host,
    svg {
      display: block;
      width: 100%;
      height: 100%;
    }
  `,
})
export class NutPicture {
  readonly kind = input.required<NutKind>();
  protected readonly bits = computed(() => nutBits(this.kind()));
}
export interface BagNut {
  readonly id: NutKind;
  readonly label: string;
  readonly left: number;
}
/**
 * The nuts that the child puts on the branch: a key for every kind and one to take the last nut back.
 * Where only the number counts, it stands in the middle between one less and one more.
 */
@Component({
  selector: 'app-nuts-bag',
  imports: [NutPicture],
  template: `
    @if (count() !== null) {
      <button type="button" class="key back" [attr.aria-label]="backLabel()" (click)="back.emit()">
        <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M8 16h16" /></svg>
      </button>
      <strong class="count" aria-hidden="true">{{ count() }}</strong>
    }
    @for (one of nuts(); track one.id) {
      <button
        type="button"
        class="key"
        [attr.data-nut]="one.id"
        [class.out]="!one.left"
        [attr.aria-label]="one.label"
        (click)="add.emit(one.id)"
      >
        <app-nuts-kind [kind]="one.id" />
        <b aria-hidden="true">{{ count() === null ? one.left : '+' }}</b>
      </button>
    }
    @if (count() === null) {
      <button type="button" class="key back" [attr.aria-label]="backLabel()" (click)="back.emit()">
        <svg viewBox="0 0 32 32" aria-hidden="true">
          <path d="M12 7l-6 6 6 6M7 13h12a6.500 6.500 0 0 1 0 13h-4" />
        </svg>
      </button>
    }
  `,
  styles: `
    :host {
      display: flex;
      gap: 6px;
      min-width: 0;
      min-height: 0;
    }
    .key {
      position: relative;
      display: grid;
      flex: 1 1 0;
      min-width: 0;
      min-height: 0;
      padding: 8px 5px;
      border: 0;
      border-radius: 16px;
      background: #fff6e2;
      box-shadow:
        inset 0 0 0 2px #b98a4e,
        0 3px 0 #b98a4e;
      color: #33241a;
      cursor: pointer;
      touch-action: manipulation;
    }
    .key:active {
      translate: 0 2px;
    }
    .key.out {
      background: #efe6d4;
    }
    .out app-nuts-kind {
      opacity: 0.35;
    }
    app-nuts-kind {
      min-height: 0;
    }
    .key:focus-visible {
      outline: 4px solid var(--focus);
      outline-offset: 2px;
    }
    .back svg {
      place-self: center;
      width: min(40px, 100%);
      fill: none;
      stroke: #6a4a26;
      stroke-width: 4;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    .count {
      flex: 0.8 1 0;
      align-self: center;
      font-size: 44px;
      line-height: 1;
      text-align: center;
    }
    b {
      position: absolute;
      right: 4px;
      bottom: 4px;
      display: grid;
      place-items: center;
      min-width: 26px;
      height: 26px;
      border-radius: 13px;
      background: #33241a;
      color: #fff;
      font-size: 17px;
      line-height: 1;
    }
    .out b {
      background: #6d5b4b;
    }
    /* Narrow keys: the number stands under the nut, not on it. */
    @media (max-width: 400px) {
      :host {
        gap: 4px;
      }
      .key[data-nut] {
        padding: 5px 4px 27px;
      }
      b {
        right: 50%;
        translate: 50% 0;
        min-width: 24px;
        height: 22px;
      }
      .count {
        font-size: 36px;
      }
    }
  `,
})
export class NutsBag {
  readonly nuts = input.required<readonly BagNut[]>();
  /** So many are on the branch; null where the kinds matter. */
  readonly count = input<number | null>(null);
  readonly backLabel = input.required<string>();
  readonly add = output<NutKind>();
  readonly back = output<void>();
}

/** So many boards may be turned over. */
@Component({
  selector: 'app-nuts-turns',
  imports: [PartPicture],
  template: `
    <app-nuts-part part="board" aria-hidden="true" />
    <svg viewBox="0 0 48 32" aria-hidden="true">
      <path d="M6 24q2-17 18-17t18 13" />
      <path d="M34 15l8 6 4-9" />
    </svg>
    <b aria-hidden="true">{{ left() }}</b>
  `,
  styles: `
    :host {
      position: relative;
      display: grid;
      min-width: 0;
      min-height: 0;
      place-items: center;
      border-radius: 16px;
      background: #fff6e2;
    }
    app-nuts-part,
    svg {
      grid-area: 1 / 1;
      height: 62%;
      width: min(120px, 62%);
      min-height: 0;
    }
    app-nuts-part {
      align-self: end;
    }
    svg {
      align-self: start;
      height: 52%;
      fill: none;
      stroke: #2f6f9f;
      stroke-width: 4;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    b {
      position: absolute;
      right: 6px;
      bottom: 6px;
      display: grid;
      place-items: center;
      min-width: 30px;
      height: 30px;
      border-radius: 15px;
      background: #33241a;
      color: #fff;
      font-size: 19px;
    }
  `,
})
export class NutsTurns {
  readonly left = input.required<number>();
}

/** The flap with the golden nut on it: what the big button does. */
@Component({
  selector: 'app-nuts-flap',
  imports: [Bits],
  template: `
    <svg viewBox="-.5 -.5 1 1.1" aria-hidden="true">
      <path d="M0 .16v.3m-.14-.13l.14 .14 .14-.14" class="down" />
      <g transform="translate(0 -.2)"><g [appBits]="nut" /></g>
      <g transform="translate(-.42 .04) scale(2 1.2)"><g [appBits]="flap" /></g>
    </svg>
  `,
  styles: `
    :host,
    svg {
      display: block;
      width: 100%;
    }
    .down {
      fill: none;
      stroke: ${NUT.goldLight};
      stroke-width: 0.09;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
  `,
})
export class FlapPicture {
  protected readonly nut = nutBits('hazel', true);
  protected readonly flap = flapBits;
}
