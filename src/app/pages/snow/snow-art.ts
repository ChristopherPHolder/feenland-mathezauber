import { Component, computed, input, output } from '@angular/core';
import { Bits } from '../../shared/bits/bits-art';
import { BREEDS, type DogId, FOX } from './snow-breeds';
import { columnName, type Grid, rowName, xOf, yOf } from './snow-field';
import { faceBits, type SideDog, sideOf } from './snow-dogs';
import type { SnowFrame } from './snow-frame';
import { longOf, type ThingId } from './snow-field';
import type { Step, StepWay, Team } from './snow-game';
import { thingBits } from './snow-things';
import { BELOW, BESIDE, project, type SnowLayout } from './snow-layout';
import { DARK_WOOD, EDGE, INK, PLATE, SNOW, TEAM } from './snow-looks';

/** A dog's face for the kennel, the finish card and the score; `fox` is Fips. */
@Component({
  selector: 'app-dog-face',
  imports: [Bits],
  template: `
    <svg viewBox="-1.25 -1.25 2.5 2.4" aria-hidden="true">
      <g [appBits]="bits()" />
    </svg>
  `,
  styles: `
    :host,
    svg {
      display: block;
      width: 100%;
    }
  `,
})
export class DogFace {
  readonly dog = input.required<DogId | 'fox'>();
  protected readonly bits = computed(() => {
    const dog = this.dog();
    return faceBits(dog === 'fox' ? FOX : BREEDS[dog]);
  });
}

/** A dog from the side, its feet at 0, 0 and about one unit high. */
@Component({
  selector: 'g[appSideDog]',
  imports: [Bits],
  template: `
    @let d = parts();
    @for (leg of d.legs; track $index) {
      <svg:g [attr.transform]="at(leg)">
        <svg:g class="leg" [class.odd]="$index === 0 || $index === 3" [appBits]="leg.bits" />
      </svg:g>
    }
    <svg:g [attr.transform]="at(d.tail)"><svg:g class="tail" [appBits]="d.tail.bits" /></svg:g>
    <svg:g [appBits]="d.body" />
    <svg:g [attr.transform]="at(d.head)"><svg:g class="head" [appBits]="d.head.bits" /></svg:g>
  `,
  styles: `
    @media (prefers-reduced-motion: no-preference) {
      .tail {
        animation: wags 0.4s ease-in-out infinite alternate;
      }
      :host(.runs) .leg {
        animation: steps 0.16s ease-in-out infinite alternate;
      }
      :host(.runs) .leg.odd {
        animation-direction: alternate-reverse;
      }
      :host(.digs) .head {
        animation: nods 0.18s ease-in-out infinite alternate;
      }
    }
    @keyframes wags {
      from {
        transform: rotate(-10deg);
      }
      to {
        transform: rotate(14deg);
      }
    }
    @keyframes steps {
      from {
        transform: rotate(-32deg);
      }
      to {
        transform: rotate(32deg);
      }
    }
    @keyframes nods {
      to {
        transform: rotate(26deg);
      }
    }
    :host-context(.calm-motion) .tail,
    :host-context(.calm-motion) .leg,
    :host-context(.calm-motion) .head {
      animation: none;
    }
  `,
})
export class SideDogArt {
  readonly dog = input.required<DogId | 'fox'>({ alias: 'appSideDog' });
  protected readonly parts = computed<SideDog>(() => {
    const dog = this.dog();
    return dog === 'fox' ? sideOf(FOX, TEAM.fox) : sideOf(BREEDS[dog], TEAM.me);
  });
  protected at({ x, y }: { x: number; y: number }) {
    return `translate(${x} ${y})`;
  }
}

/** The letters and the numbers round the field, over the 3D world and in the flat scene alike. */
@Component({
  selector: 'app-snow-labels',
  template: `
    <svg [attr.viewBox]="'0 0 ' + at().width + ' ' + at().height" aria-hidden="true">
      @for (one of plates(); track one.key) {
        <g [attr.data-look]="one.look">
          <rect
            [attr.x]="one.x - one.w / 2"
            [attr.y]="one.y - one.h / 2"
            [attr.width]="one.w"
            [attr.height]="one.h"
            [attr.rx]="one.h * 0.3"
          />
          <text [attr.x]="one.x" [attr.y]="one.y" [attr.font-size]="one.size">{{ one.text }}</text>
        </g>
      }
    </svg>
  `,
  styles: `
    :host {
      display: block;
      pointer-events: none;
    }
    svg {
      display: block;
      width: 100%;
      height: 100%;
    }
    rect {
      fill: ${PLATE.plain};
      stroke: ${SNOW.deep};
      stroke-width: 1.5;
    }
    text {
      fill: ${INK};
      font-family: var(--font-display, inherit);
      font-weight: 700;
      text-anchor: middle;
      dominant-baseline: central;
    }
    [data-look='help'] rect {
      fill: ${PLATE.look};
      stroke: ${DARK_WOOD};
      stroke-width: 2.5;
    }
    [data-look='me'] rect {
      fill: ${TEAM.me};
      stroke: #fff;
      stroke-width: 2.5;
    }
    [data-look='fox'] rect {
      fill: ${TEAM.fox};
      stroke: #fff;
      stroke-width: 2.5;
    }
    [data-look='edge'] rect {
      fill: ${EDGE.plain};
      stroke: #fff;
    }
    [data-look='full'] rect {
      fill: ${EDGE.full};
      stroke: #fff;
    }
    [data-look='none'] rect {
      fill: ${EDGE.none};
      stroke: #fff;
    }
    [data-look='bark'] rect {
      fill: ${EDGE.bark};
      stroke: ${DARK_WOOD};
    }
    [data-look='edge'] text,
    [data-look='full'] text,
    [data-look='none'] text,
    [data-look='me'] text,
    [data-look='fox'] text {
      fill: #fff;
    }
    @media (prefers-reduced-motion: no-preference) {
      rect {
        transition: fill 0.2s;
      }
      /* It barks when it has dug and found nothing. */
      [data-look='bark'] {
        animation: barks 0.3s ease-out 0.6s backwards;
      }
      [data-look='help'] rect {
        animation: calls 0.8s ease-in-out infinite alternate;
      }
    }
    @keyframes calls {
      from {
        fill: #ffeaa0;
      }
      to {
        fill: #ffc21a;
      }
    }
    @keyframes barks {
      from {
        opacity: 0;
      }
    }
    :host-context(.calm-motion) rect,
    :host-context(.calm-motion) g {
      animation: none;
    }
  `,
})
export class SnowLabels {
  readonly at = input.required<SnowLayout>();
  readonly frame =
    input.required<
      Pick<SnowFrame, 'grid' | 'help' | 'picked' | 'trip' | 'edge' | 'holes' | 'mood'>
    >();

  protected readonly plates = computed(() => {
    const at = this.at();
    const { grid, help, picked, trip, edge, holes, mood } = this.frame();
    const [w, h] = [at.cell * 0.56, Math.min(at.high * 0.62, at.cell * 0.56)];
    const size = at.cell * 0.42;
    // Where a dog runs just now, its letter and its number shine in the colour of its team.
    const goes = { column: trip && xOf(grid, trip.to), row: trip && yOf(grid, trip.to) };
    type Look = 'help' | 'edge' | 'full' | 'none' | 'bark' | Team | null;
    const look = (way: 'column' | 'row', n: number): Look =>
      goes[way] === n ? trip!.by : picked[way] === n ? 'me' : help?.[way] === n ? 'help' : null;
    return [
      ...Array.from({ length: grid.columns }, (_, n) => ({
        key: `column ${n}`,
        text: columnName(grid, n),
        look: look('column', n),
        ...project(at, n + 0.5, -BELOW / 2 - 0.05),
        w,
        h,
        size,
      })),
      ...Array.from({ length: grid.rows }, (_, n) => ({
        key: `row ${n}`,
        text: rowName(grid, n),
        look: look('row', n),
        ...project(at, -BESIDE / 2 - 0.02, n + 0.5),
        w,
        h,
        size,
      })),
      // So many squares are taken: over every column, and to the right of every row.
      ...(edge
        ? (['columns', 'rows'] as const).flatMap((way) =>
            edge[way].map(({ n, full }, k) => ({
              key: `edge ${way} ${k}`,
              text: String(n),
              look: (full ? 'full' : n ? 'edge' : 'none') as Look,
              ...(way === 'columns'
                ? project(at, k + 0.5, grid.rows + BESIDE / 2 + 0.02)
                : project(at, grid.columns + BESIDE / 2 + 0.02, k + 0.5)),
              w,
              h,
              size,
            })),
          )
        : []),
      // How often it barked there: the way that is left, in steps.
      ...(mood === 'play' ? holes : [])
        .filter(({ far }) => far !== null)
        .map(({ n, far }) => ({
          key: `bark ${n}`,
          text: String(far),
          look: 'bark' as Look,
          ...project(at, xOf(grid, n) + 0.5, yOf(grid, n) + 0.5),
          w: at.cell * 0.62,
          h: at.high * 0.72,
          size: at.cell * 0.5,
        })),
    ];
  });
}

const TURN: Readonly<Record<StepWay, number>> = { right: 0, down: 90, left: 180, up: 270 };
/** So many squares along, and so many up or down: "→ 2 ↑ 3". */
@Component({
  selector: 'app-snow-steps',
  template: `
    @for (step of steps(); track $index) {
      <svg viewBox="0 0 24 24" [style.rotate.deg]="turn[step.way]" aria-hidden="true">
        <path d="M3 12h16M12 5l7 7-7 7" />
      </svg>
      <b aria-hidden="true">{{ step.n }}</b>
    }
  `,
  styles: `
    :host {
      display: flex;
      align-items: center;
      gap: 4px;
    }
    b + svg {
      margin-left: 8px;
    }
    svg {
      width: 1.05em;
      height: 1.05em;
      fill: none;
      stroke: #b01e34;
      stroke-width: 4;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
  `,
})
export class SnowSteps {
  readonly steps = input.required<readonly Step[]>();
  protected readonly turn = TURN;
}

export interface Picked {
  readonly column: number | null;
  readonly row: number | null;
}
/** The letters and the numbers to call: along first, and then up. */
@Component({
  selector: 'app-snow-pads',
  template: `
    @for (line of lines(); track line.way) {
      <div class="line" role="group" [attr.aria-label]="line.label">
        <svg class="way" viewBox="0 0 24 24" aria-hidden="true">
          <path
            [attr.d]="line.way === 'column' ? 'M3 12h16M13 6l6 6-6 6' : 'M12 21V5M6 11l6-6 6 6'"
          />
        </svg>
        <div class="keys" [style.--per]="line.per">
          @for (one of line.keys; track one.n) {
            <button
              type="button"
              class="key"
              [attr.data-way]="line.way"
              [attr.data-n]="one.n"
              [attr.aria-pressed]="picked()[line.way] === one.n"
              [attr.aria-disabled]="locked()"
              (click)="pick.emit({ way: line.way, n: one.n })"
            >
              {{ one.text }}
            </button>
          }
        </div>
      </div>
    }
  `,
  styles: `
    :host {
      display: grid;
      grid-template-rows: repeat(2, minmax(0, 1fr));
      gap: 8px;
    }
    .line {
      display: flex;
      align-items: stretch;
      gap: 6px;
      min-width: 0;
      min-height: 0;
    }
    .way {
      flex: none;
      align-self: center;
      width: 24px;
      fill: none;
      stroke: #4a7fc4;
      stroke-width: 3.4;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    .keys {
      display: grid;
      flex: 1 1 auto;
      grid-auto-flow: column;
      grid-auto-columns: minmax(0, 1fr);
      gap: 6px;
      min-width: 0;
    }
    .key {
      min-width: 0;
      padding: 0;
      border: 0;
      border-radius: 13px;
      background: var(--paper);
      box-shadow:
        inset 0 0 0 2px #7f9fca,
        0 3px 0 #9bb3cc;
      color: var(--ink);
      font: 700 24px var(--font-sans);
      cursor: pointer;
      touch-action: manipulation;
    }
    [data-way='row'] {
      background: #eaf3ff;
    }
    .key[aria-pressed='true'] {
      background: ${TEAM.me};
      box-shadow:
        inset 0 0 0 2px #fff,
        0 0 0 3px ${TEAM.me};
      color: #fff;
    }
    .key[aria-disabled='true'] {
      cursor: default;
    }
    .key:focus-visible {
      outline: 4px solid var(--focus);
      outline-offset: 2px;
    }
    @media (orientation: landscape) {
      .keys {
        grid-auto-flow: row;
        grid-template-columns: repeat(var(--per, 4), minmax(0, 1fr));
        grid-auto-rows: minmax(0, 1fr);
      }
    }
    @media (max-width: 520px), (max-height: 520px) {
      :host {
        gap: 6px;
      }
      .keys {
        gap: 4px;
      }
      .line {
        gap: 4px;
      }
      .way {
        width: 18px;
      }
      .key {
        border-radius: 10px;
        font-size: 20px;
      }
    }
    @media (max-height: 340px) {
      :host {
        gap: 4px;
      }
      .key {
        font-size: 17px;
      }
    }
  `,
})
export class SnowPads {
  readonly grid = input.required<Grid>();
  readonly picked = input.required<Picked>();
  readonly locked = input(false);
  readonly columnLabel = input.required<string>();
  readonly rowLabel = input.required<string>();
  readonly pick = output<{ readonly way: 'column' | 'row'; readonly n: number }>();

  protected readonly lines = computed(() => {
    const grid = this.grid();
    const keys = (count: number, name: (grid: Grid, n: number) => string) =>
      Array.from({ length: count }, (_, n) => ({ n, text: name(grid, n) }));
    return [
      {
        way: 'column',
        label: this.columnLabel(),
        keys: keys(grid.columns, columnName),
        per: Math.ceil(grid.columns / 2),
      },
      {
        way: 'row',
        label: this.rowLabel(),
        keys: keys(grid.rows, rowName),
        per: Math.ceil(grid.rows / 2),
      },
    ] as const;
  });
}

/** The radio in the hand of whoever calls. */
@Component({
  selector: 'app-snow-radio',
  template: `<svg viewBox="0 0 40 40" aria-hidden="true">
    <path d="M27 12V3" stroke="#2a3350" stroke-width="3" stroke-linecap="round" />
    <rect x="10" y="10" width="21" height="27" rx="5" fill="#e03e52" />
    <rect x="13.5" y="13.5" width="14" height="8" rx="2" fill="#fff2a8" />
    <path
      d="M14.5 26h12M14.5 29.5h12M14.5 33h12"
      stroke="#8f1d30"
      stroke-width="2"
      stroke-linecap="round"
    />
  </svg>`,
  styles: `
    :host,
    svg {
      display: block;
      width: 100%;
    }
  `,
})
export class SnowRadio {}

/** A biscuit in the shape of a bone. */
@Component({
  selector: 'app-snow-biscuit',
  template: `<svg viewBox="0 0 32 20" aria-hidden="true">
    <path
      d="M9 7h14a4 4 0 1 1 5 3 4 4 0 1 1-5 3H9a4 4 0 1 1-5-3 4 4 0 1 1 5-3z"
      fill="#e6a957"
      stroke="#8a5320"
      stroke-width="2"
      stroke-linejoin="round"
    />
  </svg>`,
  styles: `
    :host,
    svg {
      display: block;
    }
  `,
})
export class SnowBiscuit {}

/** Something that lies under the snow, as long as it is there: one unit high. */
@Component({
  selector: 'app-snow-thing',
  imports: [Bits],
  template: `<svg [attr.viewBox]="'0 0 ' + long() + ' 1'" aria-hidden="true">
    <g [appBits]="bits()" />
  </svg>`,
  styles: `
    :host,
    svg {
      display: block;
      height: 100%;
    }
  `,
})
export class SnowThing {
  readonly thing = input.required<ThingId>();
  protected readonly long = computed(() => longOf(this.thing()));
  protected readonly bits = computed(() => thingBits(this.thing()));
}
