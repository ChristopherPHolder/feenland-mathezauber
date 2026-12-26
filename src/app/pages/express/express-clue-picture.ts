import { Component, computed, input } from '@angular/core';
import { type Clue, placeAt, startOf } from './express-clues';
import { ExpressFace } from './express-face';
import type { Side } from './express-layout';
import type { Theme } from './express-riddles';
import type { Thing } from './express-things';
import { measureText } from './express-words';

/** One carriage of the little train: who is in it, crossed out, or only perhaps in it. */
interface Cell {
  readonly x: number;
  readonly who: Thing | null;
  readonly off?: boolean;
  readonly maybe?: boolean;
  /** The one who speaks is ringed. */
  readonly me?: boolean;
}
interface Picture {
  readonly kind: 'train' | 'bars' | 'pair' | 'run';
  readonly width: number;
  readonly cells: readonly Cell[];
  /** Dots where any number of carriages may be. */
  readonly gaps: readonly number[];
  /** Without the engine nobody can tell the two ends apart: "between" holds both ways round. */
  readonly loose?: boolean;
  readonly bag?: Thing;
  readonly off?: boolean;
  readonly bars?: readonly {
    readonly x: number;
    readonly high: number;
    readonly who: Thing | null;
    readonly me: boolean;
    readonly off?: boolean;
  }[];
  readonly text?: string;
  readonly run?: { readonly you: number; readonly hops: number; readonly forward: boolean };
}

const STEP = 26;
const ENGINE = 30;

/**
 * What a clue says, without words: a little train with its engine at the same end as the big
 * one, and the faces where the clue puts them. Somebody crossed out is not there, a pale face
 * may be there, and three dots stand for any number of carriages.
 */
@Component({
  selector: 'app-express-clue-picture',
  imports: [ExpressFace],
  template: `<svg [attr.viewBox]="'0 0 ' + picture().width + ' 40'" aria-hidden="true">
    @switch (picture().kind) {
      @case ('run') {
        <path class="track" d="M4 34H146" />
        @for (nr of [1, 2, 3, 4, 5]; track nr) {
          <g [attr.transform]="'translate(' + runX(nr) + ' 22)'">
            <circle class="runner" [class.is-you]="nr === picture().run!.you" r="10.5" />
            <text class="nr" y="4.6">{{ nr === picture().run!.you ? '' : nr }}</text>
          </g>
        }
        <g
          [attr.transform]="'translate(' + runX(picture().run!.you) + ' 22) scale(.56)'"
          appExpressFace="you"
        />
        @if (picture().run!.hops) {
          <path class="hop" [attr.d]="hop()" />
          <path class="tip" [attr.d]="tip()" />
        }
      }
      @case ('bars') {
        @for (bar of picture().bars; track $index) {
          <rect
            class="bar"
            [class.is-me]="bar.me"
            [attr.x]="bar.x - 10"
            [attr.y]="38 - bar.high"
            width="20"
            [attr.height]="bar.high"
            rx="3"
          />
          @if (bar.who; as who) {
            <g
              [attr.transform]="'translate(' + bar.x + ' ' + (26 - bar.high) + ') scale(.5)'"
              [appExpressFace]="who"
            />
          }
          @if (bar.off) {
            <path
              class="cross"
              [attr.transform]="'translate(' + bar.x + ' ' + (26 - bar.high) + ')'"
              d="M-9-9L9 9M9-9L-9 9"
            />
          }
        }
        <text class="sum" [attr.x]="textX()" y="25">
          {{ picture().text }}
        </text>
      }
      @default {
        <g
          [attr.transform]="
            side() === 'right' ? 'translate(' + picture().width + ' 0) scale(-1 1)' : null
          "
        >
          @if (picture().kind === 'train' && !picture().loose) {
            <path class="engine" d="M4 28V21H16V12H27V28z" />
            <path class="funnel" d="M7 21V12H12V21z" />
            <circle class="wheel" cx="9" cy="31" r="4" />
            <circle class="wheel" cx="21" cy="31" r="4" />
          }
          @for (cell of picture().cells; track $index) {
            <g [attr.transform]="'translate(' + cell.x + ' 0)'">
              <path class="car" [class.is-maybe]="cell.maybe" d="M-11 4H11V28H-11z" />
              <path class="link" d="M-14 26H-11" />
              <circle class="wheel" cx="-6" cy="31" r="3.4" />
              <circle class="wheel" cx="6" cy="31" r="3.4" />
            </g>
          }
          @for (gap of picture().gaps; track $index) {
            <g class="dots" [attr.transform]="'translate(' + gap + ' 25)'">
              <circle cx="-5" r="1.9" />
              <circle r="1.9" />
              <circle cx="5" r="1.9" />
            </g>
          }
          @for (cell of picture().cells; track $index) {
            @if (cell.who; as who) {
              <g
                [attr.transform]="
                  'translate(' + cell.x + ' 17)' + (side() === 'right' ? ' scale(-1 1)' : '')
                "
              >
                <g [class.is-pale]="cell.maybe" transform="scale(.53)" [appExpressFace]="who" />
                @if (cell.off) {
                  <path class="cross" d="M-9-9L9 9M9-9L-9 9" />
                }
              </g>
            }
          }
        </g>
        @if (picture().bag; as bag) {
          <g transform="translate(47 20) scale(.72)" [appExpressFace]="bag" />
          @if (picture().off) {
            <path class="cross" d="M36 9L58 31M58 9L36 31" />
          }
        }
      }
    }
  </svg>`,
  styles: `
    :host,
    svg {
      display: block;
    }
    svg {
      height: 100%;
      max-width: 100%;
    }
    .engine {
      fill: #2f7f6a;
      stroke: #17463a;
      stroke-width: 1.6;
      stroke-linejoin: round;
    }
    .funnel {
      fill: #d3283a;
      stroke: #7a1420;
      stroke-width: 1.4;
    }
    .wheel {
      fill: #4a3a34;
    }
    .car {
      fill: #fff6e0;
      stroke: #8a6a4a;
      stroke-width: 1.8;
      stroke-linejoin: round;
    }
    .car.is-maybe {
      stroke-dasharray: 4 3;
    }
    .link {
      stroke: #4a3a34;
      stroke-width: 2.4;
    }
    .dots {
      fill: #4a3a34;
    }
    .is-pale {
      opacity: 0.5;
    }
    .cross {
      fill: none;
      stroke: #c1121f;
      stroke-width: 3;
      stroke-linecap: round;
      opacity: 0.85;
    }
    .bar {
      fill: #cfe0ea;
      stroke: #55707f;
      stroke-width: 1.6;
    }
    .bar.is-me {
      fill: #ffd84a;
      stroke: #8a5a00;
    }
    .sum {
      font: 700 15px var(--font-sans);
      fill: var(--ink);
      text-anchor: middle;
    }
    .track {
      stroke: #a9886a;
      stroke-width: 3;
      stroke-linecap: round;
    }
    .runner {
      fill: #cfe0ea;
      stroke: #55707f;
      stroke-width: 1.6;
    }
    .runner.is-you {
      fill: #fff;
      stroke: #6a3fc0;
    }
    .nr {
      font: 700 13px var(--font-sans);
      fill: var(--ink);
      text-anchor: middle;
    }
    .hop {
      fill: none;
      stroke: #6a3fc0;
      stroke-width: 2.4;
      stroke-dasharray: 4 3;
    }
    .tip {
      fill: #6a3fc0;
    }
  `,
})
export class ExpressCluePicture {
  readonly clue = input.required<Clue>();
  readonly theme = input.required<Theme>();
  /** Carriages of the train, or runners. */
  readonly size = input.required<number>();
  readonly side = input<Side>('left');

  protected readonly picture = computed(() => pictureOf(this.clue(), this.theme(), this.size()));

  /** The runners come in at the side the engine stands on, so "in front" is the same way. */
  protected runX(nr: number) {
    return this.side() === 'left' ? 15 + (nr - 1) * 30 : 135 - (nr - 1) * 30;
  }
  protected readonly textX = computed(() => {
    const { width, bars } = this.picture();
    if (this.theme() === 'line') return width / 2;
    return width - (bars!.length === 1 ? 46 : 32);
  });
  protected readonly hop = computed(() => {
    const { you, hops, forward } = this.picture().run!;
    // Those who overtake jump over the child; the child jumps over those it overtakes.
    const from = this.runX(forward ? you : Math.min(5, you + hops));
    const to = this.runX(forward ? Math.max(1, you - hops) : you);
    return `M${from} 10Q${(from + to) / 2} -5 ${to} 7`;
  });
  protected readonly tip = computed(() => {
    const { you, hops, forward } = this.picture().run!;
    const to = this.runX(forward ? Math.max(1, you - hops) : you);
    return `M${to - 4.5} 3L${to + 4.5} 3L${to} 10z`;
  });
}

export function pictureOf(clue: Clue, theme: Theme, size: number): Picture {
  const at = (index: number) => ENGINE + 14 + index * STEP;
  const train = (cells: readonly Cell[], gaps: readonly number[], width: number): Picture => ({
    kind: 'train',
    width,
    cells,
    gaps,
  });
  const me = clue.who;
  if (theme === 'line') return lineOf(clue);
  switch (clue.kind) {
    case 'either': {
      const places = [placeAt(clue.place, size), placeAt(clue.or, size)];
      const cells = Array.from({ length: size }, (_, index) => ({
        x: at(index),
        who: places.includes(index) ? me : null,
        maybe: places.includes(index),
        me: true,
      }));
      return train(cells, [], at(size - 1) + 15);
    }
    case 'apart': {
      const cells = Array.from({ length: clue.count + 2 }, (_, index) => ({
        x: 15 + index * STEP,
        who: index === 0 ? me : index === clue.count + 1 ? clue.of : null,
        me: index === 0,
      }));
      return { ...train(cells, [], 30 + (clue.count + 1) * STEP), loose: true };
    }
    case 'at': {
      const place = placeAt(clue.place, size);
      const cells = Array.from({ length: size }, (_, index) => ({
        x: at(index),
        who: index === place ? me : null,
        off: index === place && !!clue.not,
        me: true,
      }));
      return train(cells, [], at(size - 1) + 15);
    }
    case 'before':
    case 'behind': {
      const first = clue.kind === 'before' ? me : clue.of;
      const second = clue.kind === 'before' ? clue.of : me;
      const lead = ENGINE + 10;
      if (clue.close)
        return train(
          [
            { x: lead + 24, who: first, me: first === me },
            { x: lead + 24 + STEP, who: second, me: second === me },
          ],
          [lead],
          lead + 24 + STEP + 26,
        );
      return train(
        [
          { x: lead + 24, who: first, me: first === me },
          { x: lead + 72, who: second, me: second === me },
        ],
        [lead, lead + 48],
        lead + 87,
      );
    }
    case 'beside': {
      const lead = ENGINE + 10;
      const side = { who: me, me: true, maybe: !clue.not, off: !!clue.not };
      return train(
        [
          { x: lead + 24, ...side },
          { x: lead + 24 + STEP, who: clue.of },
          { x: lead + 24 + 2 * STEP, ...side },
        ],
        [lead],
        lead + 24 + 2 * STEP + 15,
      );
    }
    case 'between': {
      const lead = 15;
      return {
        ...train(
          [
            { x: lead, who: clue.of },
            { x: lead + 47, who: me, me: true },
            { x: lead + 94, who: clue.and },
          ],
          [lead + 23.5, lead + 70.5],
          lead + 109,
        ),
        loose: true,
      };
    }
    case 'with':
      return {
        kind: 'pair',
        width: 62,
        cells: [{ x: 15, who: me, me: true }],
        gaps: [],
        bag: clue.of,
        off: !!clue.not,
      };
    case 'overtake': {
      const { ask } = clue;
      const forward = ask.type !== 'passed';
      const you = startOf(ask, size);
      // A race in two parts only shows where you are: the running happens in the head.
      const hops =
        ask.type === 'passMany' || ask.type === 'passed'
          ? ask.count
          : ask.type === 'chase' || ask.type === 'before'
            ? 0
            : 1;
      return { kind: 'run', width: 150, cells: [], gaps: [], run: { you, hops, forward } };
    }
    default:
      return barsOf(clue, theme);
  }
}

/** A line from tall to small, with whoever speaks in it. */
function lineOf(clue: Clue): Picture {
  const { who } = clue;
  const row = (highs: readonly number[], place: number, off = false): Picture => ({
    kind: 'bars',
    width: 26 + (highs.length - 1) * 23,
    cells: [],
    gaps: [],
    bars: highs.map((high, index) => ({
      x: 13 + index * 23,
      high,
      who: index === place ? who : null,
      me: index === place,
      off: off && index === place,
    })),
    text: '',
  });
  if (clue.kind === 'at')
    switch (clue.place) {
      case 'first':
        return row([15, 10, 6], 0, clue.not);
      case 'last':
        return row([15, 10, 6], 2, clue.not);
      case 'second':
        return row([15, 12, 8, 5], 1);
      default:
        return row([15, 12, 8, 5], 2);
    }
  const other = 'of' in clue ? clue.of : null;
  const before = clue.kind === 'before';
  return {
    ...row([], 0),
    width: 82,
    bars: [
      { x: 14, high: before ? 15 : 6, who, me: true },
      { x: 68, high: before ? 6 : 15, who: other, me: false },
    ],
    text: before ? '>' : '<',
  };
}

function barsOf(
  clue: Extract<Clue, { kind: 'value' | 'more' | 'less' | 'double' | 'half' | 'most' | 'least' }>,
  theme: Theme,
): Picture {
  const unit = theme === 'height' ? 'cm' : 'kg';
  const base = { kind: 'bars', cells: [], gaps: [] } as const;
  switch (clue.kind) {
    case 'value':
      return {
        ...base,
        width: 122,
        bars: [{ x: 14, high: 14, who: clue.who, me: true }],
        text: `${clue.not ? '≠' : '='} ${measureText(theme, clue.value)}`,
      };
    case 'double':
    case 'half': {
      const double = clue.kind === 'double';
      return {
        ...base,
        width: 114,
        bars: [
          { x: 14, high: double ? 16 : 8, who: clue.who, me: true },
          { x: 40, high: double ? 8 : 16, who: clue.of, me: false },
        ],
        text: double ? '= 2 ×' : '= ½ ×',
      };
    }
    case 'more':
    case 'less': {
      const more = clue.kind === 'more';
      return {
        ...base,
        width: 114,
        bars: [
          { x: 14, high: more ? 15 : 6, who: clue.who, me: true },
          { x: 40, high: more ? 6 : 15, who: clue.of, me: false },
        ],
        text: clue.by === null ? (more ? '>' : '<') : `${more ? '+' : '−'}${clue.by} ${unit}`,
      };
    }
    default: {
      const top = clue.kind === 'most';
      return {
        ...base,
        width: 74,
        bars: [
          { x: 13, high: 11, who: null, me: false },
          { x: 37, high: top ? 15 : 5, who: clue.who, me: true },
          { x: 61, high: 9, who: null, me: false },
        ],
        text: '',
      };
    }
  }
}
