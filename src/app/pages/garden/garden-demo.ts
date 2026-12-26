import { Component, computed, effect, inject, input } from '@angular/core';
import { FilmCaption } from '@feenland/ui';
import { LocaleService } from '../../core/locale';
import { demoFilm } from '../../shared/demo-film';
import { type GridFilm, gridShots } from './garden-demo-more';
import { GardenDemoKey, gardenDemoText } from './garden-demo-text';

/**
 * Which film: a cut-out, one of Momo's ways, a stone or a family to find, a way walked back, or
 * one of the twists on the whole garden (`garden-demo-more.ts`).
 */
export type GardenDemoKind = 'fill' | 'way' | 'find' | 'family' | 'back' | GridFilm;

/** A stepping stone of the film, in the film's own units (320 × 180). */
export interface FilmStone {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  /** Small stones make up the whole-garden film; the others are a cut-out seen close. */
  readonly small: boolean;
  /** The number on it, the digits typed so far, "?" on the stone being asked, or nothing. */
  readonly label: string;
  /** A stone of the cut-out or the way: it stands out from the garden's blank stones. */
  readonly raised: boolean;
  readonly known: boolean;
  readonly selected: boolean;
  /** Tapped by mistake: it turned up its number in the "not this one" tint. */
  readonly poked: boolean;
  /** The stone that was looked for, found. */
  readonly found: boolean;
}

/** One picture of a film: everything on screen while its caption shows. */
export interface Shot {
  readonly caption: GardenDemoKey;
  readonly ms: number;
  readonly stones: readonly FilmStone[];
  /** Where the finger rests or taps. */
  readonly finger: readonly [x: number, y: number];
  /** The pad key under the finger. */
  readonly key: number | 'ok' | null;
  /** The rules on screen once a stone is right: "+1" beside the step it belongs to. */
  readonly rules: readonly { readonly x: number; readonly y: number; readonly text: string }[];
  /** Arrows lying on the ground between the stones of a way, as outlines. */
  readonly arrows: readonly string[];
  /** A way's card: the start number, its arrows and the question, with the arrow being walked. */
  readonly chips: readonly { readonly text: string; readonly on: boolean }[] | null;
  /** A find turn's card: the number Momo names. */
  readonly clue: string | null;
  readonly momo: readonly [x: number, y: number];
  /** She is drawn smaller on the small stones of the whole garden. */
  readonly momoScale: number;
  /** Momo jumps in this shot: 1 or 2, so two jumps in a row both play; 0 when she sits. */
  readonly jump: 0 | 1 | 2;
}

const SMALL = { w: 23, h: 21, pitch: 26, left: 12, top: 22 } as const;
const REST: readonly [number, number] = [150, 140];
const KEYS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0];
const keyPlace = (digit: number) => {
  const index = KEYS.indexOf(digit);
  return [184 + (index % 5) * 25, 44 + Math.floor(index / 5) * 27] as const;
};
const digitsOf = (n: number) => [...String(n)].map(Number);
/** Momo perches on the back right corner of a big stone. */
const perch = ([x, y]: readonly [number, number]): readonly [number, number] => [x + 50, y + 6];
const tapOn = ([x, y]: readonly [number, number]): readonly [number, number] => [x + 14, y + 30];

function big(
  id: string,
  [x, y]: readonly [number, number],
  label: string,
  state: Partial<Pick<FilmStone, 'known' | 'selected'>> = {},
): FilmStone {
  return {
    id,
    x,
    y,
    small: false,
    label,
    raised: true,
    known: false,
    selected: false,
    poked: false,
    found: false,
    ...state,
  };
}

// ---- The cut-out film ---------------------------------------------------------------------------

const CUT = { given: [34, 30], right: [100, 30], down: [34, 96] } as const;
type Spot = keyof typeof CUT;

/** Look, tap the stone on the right, type it, OK, hop; then the stone below. */
function fillShots(start: number): Shot[] {
  const value: Record<Spot, number> = { given: start, right: start + 1, down: start + 10 };
  const picture = (
    caption: GardenDemoKey,
    ms: number,
    state: {
      done: readonly Spot[];
      selected?: Spot;
      typed?: string;
      momo: Spot;
      rule?: 'right' | 'down';
      finger?: readonly [number, number];
      key?: number | 'ok';
    },
  ): Shot => ({
    caption,
    ms,
    stones: (['given', 'right', 'down'] as const).map((spot) => {
      const known = spot === 'given' || state.done.includes(spot);
      const selected = state.selected === spot;
      return big(
        spot,
        CUT[spot],
        known ? String(value[spot]) : selected ? state.typed || '?' : '',
        {
          known,
          selected,
        },
      );
    }),
    finger: state.finger ?? REST,
    key: state.key ?? null,
    rules:
      state.rule === 'right'
        ? [{ x: 95, y: 16, text: '+1' }]
        : state.rule === 'down'
          ? [{ x: 50, y: 91, text: '+10' }]
          : [],
    arrows: [],
    chips: null,
    clue: null,
    momo: perch(CUT[state.momo]),
    momoScale: 1,
    jump: state.key === 'ok' ? 1 : 0,
  });
  const list: Shot[] = [picture('demoLook', 1700, { done: [], momo: 'given' })];
  const write = (spot: 'right' | 'down', done: readonly Spot[], momo: Spot) => {
    const rule = done.includes('right') ? ('right' as const) : undefined;
    list.push(
      picture('demoTap', 1000, { done, momo, rule, selected: spot, finger: tapOn(CUT[spot]) }),
    );
    let typed = '';
    for (const digit of digitsOf(value[spot])) {
      typed += digit;
      const [x, y] = keyPlace(digit);
      list.push(
        picture('demoType', 700, {
          done,
          momo,
          rule,
          selected: spot,
          typed,
          finger: [x - 1, y + 8],
          key: digit,
        }),
      );
    }
    list.push(
      picture(spot === 'right' ? 'demoRight' : 'demoDown', 2200, {
        done: [...done, spot],
        momo: spot,
        rule: spot,
        finger: [262, 112],
        key: 'ok',
      }),
    );
  };
  write('right', [], 'given');
  write('down', ['right'], 'right');
  // The film rests with the finger out of the way and the last rule on show.
  list.push({ ...list[list.length - 1], finger: REST, key: null, jump: 0, ms: 0 });
  return list;
}

// ---- The way film -------------------------------------------------------------------------------

const WAY = { start: [34, 30], mid: [100, 30], land: [100, 96] } as const;
/** Where the finger waits in the way film: on a blank stone, clear of the way. */
const WAY_REST: readonly [number, number] = [56, 112];
const ACROSS = 'M82 53H99V49L109 56L99 63V59H82z';
const DOWN = 'M125 74V93H121L128 104L135 93H131V74z';

/** Look at the start and the arrows, walk them one by one, type where Momo lands, she hops. */
function wayShots(start: number): Shot[] {
  const mid = start + 1;
  const land = start + 11;
  const picture = (
    caption: GardenDemoKey,
    ms: number,
    state: {
      /** Arrows walked so far: 0, 1 or 2. */
      walked: number;
      typed?: string;
      /** Stones Momo has run over once the answer is in: 0 none, 1 the middle, 2 both. */
      run?: number;
      finger?: readonly [number, number];
      key?: number | 'ok';
      jump?: 1 | 2;
    },
  ): Shot => {
    const run = state.run ?? 0;
    const asking = state.walked === 2 && run < 2;
    return {
      caption,
      ms,
      stones: [
        big('start', WAY.start, String(start), { known: true }),
        big('mid', WAY.mid, run >= 1 ? String(mid) : '', { known: run >= 1 }),
        big('land', WAY.land, run >= 2 ? String(land) : asking ? state.typed || '?' : '', {
          known: run >= 2,
          selected: asking,
        }),
      ],
      finger: state.finger ?? WAY_REST,
      key: state.key ?? null,
      // The rule of each arrow, once Momo has run them.
      rules:
        run >= 2
          ? [
              { x: 95, y: 16, text: '+1' },
              { x: 99, y: 89, text: '+10' },
            ]
          : [],
      arrows: [ACROSS, DOWN].slice(0, state.walked),
      chips: [
        { text: String(start), on: false },
        { text: '→', on: state.walked === 1 && run === 0 },
        { text: '↓', on: state.walked === 2 && run === 0 && !state.typed },
        { text: '?', on: false },
      ],
      clue: null,
      momo: perch(run >= 2 ? WAY.land : run === 1 ? WAY.mid : WAY.start),
      momoScale: 1,
      jump: state.jump ?? 0,
    };
  };
  const list: Shot[] = [
    picture('wayLook', 1900, { walked: 0 }),
    picture('wayRight', 1500, { walked: 1 }),
    picture('wayDown', 1500, { walked: 2 }),
  ];
  let typed = '';
  for (const digit of digitsOf(land)) {
    typed += digit;
    const [x, y] = keyPlace(digit);
    list.push(picture('wayType', 700, { walked: 2, typed, finger: [x - 1, y + 8], key: digit }));
  }
  list.push(
    picture('wayRule', 600, { walked: 2, typed, run: 1, finger: [262, 112], key: 'ok', jump: 1 }),
    picture('wayRule', 2200, { walked: 2, run: 2, jump: 2 }),
    picture('wayRule', 0, { walked: 2, run: 2 }),
  );
  return list;
}

/**
 * Where did Momo start? She sits at the end of the arrows; the last arrow is walked back first,
 * then the one before it, and the number of the first stone is typed.
 */
function backShots(start: number): Shot[] {
  const mid = start + 1;
  const land = start + 11;
  const picture = (
    caption: GardenDemoKey,
    ms: number,
    state: {
      /** Arrows walked back so far: 0, 1 or 2. */
      walked: number;
      typed?: string;
      /** Stones she has run back over: 0 none, 1 the middle, 2 both. */
      run?: number;
      finger?: readonly [number, number];
      key?: number | 'ok';
      jump?: 1 | 2;
    },
  ): Shot => {
    const run = state.run ?? 0;
    const asking = state.walked === 2 && run < 2;
    return {
      caption,
      ms,
      stones: [
        big('start', WAY.start, run >= 2 ? String(start) : asking ? state.typed || '?' : '', {
          known: run >= 2,
          selected: asking,
        }),
        big('mid', WAY.mid, run >= 1 ? String(mid) : '', { known: run >= 1 }),
        big('land', WAY.land, String(land), { known: true }),
      ],
      finger: state.finger ?? WAY_REST,
      key: state.key ?? null,
      rules:
        run >= 2
          ? [
              { x: 95, y: 16, text: '−1' },
              { x: 99, y: 89, text: '−10' },
            ]
          : [],
      arrows: [DOWN, ACROSS].slice(0, state.walked),
      chips: [
        { text: '?', on: false },
        { text: '→', on: state.walked === 2 && run === 0 && !state.typed },
        { text: '↓', on: state.walked === 1 && run === 0 },
        { text: String(land), on: false },
      ],
      clue: null,
      momo: perch(run >= 2 ? WAY.start : run === 1 ? WAY.mid : WAY.land),
      momoScale: 1,
      jump: state.jump ?? 0,
    };
  };
  const list: Shot[] = [
    picture('backLook', 2100, { walked: 0 }),
    picture('backUp', 1900, { walked: 1 }),
    picture('backLeft', 1700, { walked: 2 }),
  ];
  let typed = '';
  for (const digit of digitsOf(start)) {
    typed += digit;
    const [x, y] = keyPlace(digit);
    list.push(picture('demoType', 700, { walked: 2, typed, finger: [x - 1, y + 8], key: digit }));
  }
  list.push(
    picture('backRule', 600, { walked: 2, typed, run: 1, finger: [262, 112], key: 'ok', jump: 1 }),
    picture('backRule', 2200, { walked: 2, run: 2, jump: 2 }),
    picture('backRule', 0, { walked: 2, run: 2 }),
  );
  return list;
}

// ---- The find film ------------------------------------------------------------------------------

const FIND = { cols: 7, rows: 6 } as const;
/** Where the finger waits on a find turn: beside Momo, clear of the stones. */
const FIND_REST: readonly [number, number] = [262, 138];
const smallPlace = (row: number, col: number): readonly [number, number] => [
  SMALL.left + col * SMALL.pitch,
  SMALL.top + row * SMALL.pitch,
];

/**
 * The top left of the garden with its ruler row and column, the number Momo names, a tap one
 * row too high that turns up its number, then the right stone.
 */
function findShots(target: number): Shot[] {
  const wrong = target - 10;
  const row = Math.floor((target - 1) / 10);
  const col = (target - 1) % 10;
  const picture = (
    caption: GardenDemoKey,
    ms: number,
    state: { poked?: boolean; found?: boolean; finger?: readonly [number, number] },
  ): Shot => {
    const stones: FilmStone[] = [];
    for (let r = 0; r < FIND.rows; r++) {
      for (let c = 0; c < FIND.cols; c++) {
        const n = r * 10 + c + 1;
        const [x, y] = smallPlace(r, c);
        const ruler = r === 0 || c === 0;
        const poked = !!state.poked && n === wrong;
        const found = !!state.found && n === target;
        stones.push({
          id: String(n),
          x,
          y,
          small: true,
          label: ruler || poked || found ? String(n) : '',
          raised: false,
          known: ruler,
          selected: false,
          poked,
          found,
        });
      }
    }
    const [x, y] = smallPlace(row, col);
    return {
      caption,
      ms,
      stones,
      finger: state.finger ?? FIND_REST,
      key: null,
      rules: [],
      arrows: [],
      chips: null,
      clue: String(target),
      // She waits by her card, then sits on the back corner of the stone that was found.
      momo: state.found ? [x + SMALL.w - 1, y + 3] : [224, 158],
      momoScale: state.found ? 0.62 : 1,
      jump: state.found && ms > 0 ? 1 : 0,
    };
  };
  const [wx, wy] = smallPlace(row - 1, col);
  const [tx, ty] = smallPlace(row, col);
  return [
    picture('findLook', 1900, {}),
    picture('findPoke', 1900, { poked: true, finger: [wx - 2, wy + 19] }),
    picture('findRule', 2000, { poked: true }),
    picture('findRule', 2200, { poked: true, found: true, finger: [tx - 2, ty + 19] }),
    picture('findRule', 0, { poked: true, found: true }),
  ];
}

/**
 * The same corner of the garden: Momo names a family by its pattern ("▢4"), the finger taps its
 * stones one after another and the whole column glows.
 */
function familyShots(ones: number): Shot[] {
  const members = Array.from({ length: FIND.rows }, (_, row) => row * 10 + ones);
  const picture = (
    caption: GardenDemoKey,
    ms: number,
    found: number,
    finger: readonly [number, number] = FIND_REST,
  ): Shot => {
    const stones: FilmStone[] = [];
    for (let r = 0; r < FIND.rows; r++) {
      for (let c = 0; c < FIND.cols; c++) {
        const n = r * 10 + c + 1;
        const [x, y] = smallPlace(r, c);
        const ruler = r === 0 || c === 0;
        const lit = members.slice(0, found).includes(n);
        stones.push({
          id: String(n),
          x,
          y,
          small: true,
          label: ruler || lit ? String(n) : '',
          raised: false,
          known: ruler && !lit,
          selected: false,
          poked: false,
          found: lit,
        });
      }
    }
    const all = found === members.length;
    return {
      caption,
      ms,
      stones,
      finger,
      key: null,
      rules: [],
      arrows: [],
      chips: null,
      clue: `▢${ones}`,
      momo: [224, 158],
      momoScale: 1,
      jump: all && ms > 0 ? 1 : 0,
    };
  };
  const at = (row: number): readonly [number, number] => {
    const [x, y] = smallPlace(row, ones - 1);
    return [x - 2, y + 19];
  };
  return [
    picture('familyLook', 2100, 1),
    picture('familyTap', 1000, 2, at(1)),
    picture('familyTap', 900, 3, at(2)),
    picture('familyTap', 700, 4, at(3)),
    picture('familyTap', 700, 5, at(4)),
    picture('familyRule', 2000, 6, at(5)),
    picture('familyRule', 0, 6),
  ];
}

/**
 * A tiny "how to play" film in the game's own pieces, one for each kind of turn:
 *
 * - `fill`: a cut-out of three stepping stones with a made-up number on one, a finger that taps
 *   the blank stone to its right, types its number on the pad and presses OK, Momo hopping
 *   over, and the rule ("+1"); then the stone below ("+10").
 * - `way`: a numbered stone and a card of arrows (→ ↓). The arrows are walked one by one, the
 *   number of the stone where Momo lands is typed, and she hops the way.
 * - `find`: a corner of the whole garden with its ruler row and column, the number Momo names,
 *   a tap one row too high that turns up its own number, and then the right stone.
 * - `family`: the same corner, the pattern of a family and a tap on each of its stones.
 *
 * The numbers are made up (34, 35, 44 and 45; 24), or another set when `alternate` is set
 * because the turn on screen uses the first ones, so a film never gives an answer away. It
 * plays once and waits on the last picture; the button plays it again or pauses it.
 */
@Component({
  selector: 'app-garden-demo',
  imports: [FilmCaption],
  template: `
    <svg class="film" viewBox="0 0 320 180" aria-hidden="true">
      <rect class="grass" width="320" height="180" rx="16" />
      @if (!whole()) {
        <circle class="mote" cx="150" cy="24" r="2.5" />
        <circle class="mote" cx="24" cy="150" r="2" />
        <circle class="mote" cx="142" cy="150" r="2.2" />
        @for (ghost of ghosts(); track $index) {
          <rect
            class="ghost"
            [attr.x]="ghost[0]"
            [attr.y]="ghost[1]"
            width="56"
            height="52"
            rx="9"
          />
        }
      }
      @for (stone of shot().stones; track stone.id) {
        <g
          class="stone"
          [class.small]="stone.small"
          [class.raised]="stone.raised"
          [class.known]="stone.known"
          [class.selected]="stone.selected"
          [class.poked]="stone.poked"
          [class.found]="stone.found"
          [attr.transform]="'translate(' + stone.x + ' ' + stone.y + ')'"
        >
          @if (stone.small) {
            <rect class="side" y="3" width="23" height="21" rx="5" />
            <rect class="top" width="23" height="21" rx="5" />
            @if (stone.label) {
              <text class="number" x="11.5" y="11">{{ stone.label }}</text>
            }
          } @else {
            <rect class="side" y="8" width="56" height="52" rx="9" />
            <rect class="top" width="56" height="52" rx="9" />
            <text class="number" [class.asking]="stone.label === '?'" x="28" y="27">
              {{ stone.label }}
            </text>
          }
        </g>
      }
      @for (arrow of shot().arrows; track $index) {
        <path class="way-arrow" [attr.d]="arrow" />
      }
      @for (rule of shot().rules; track rule.text) {
        <g class="rule" [attr.transform]="'translate(' + rule.x + ' ' + rule.y + ')'">
          <rect x="-19" y="-12" width="38" height="24" rx="12" />
          <text y="1">{{ rule.text }}</text>
        </g>
      }
      @if (shot().chips; as chips) {
        <g class="chips">
          <rect class="pad-back" x="176" y="2" width="134" height="20" rx="10" />
          @for (chip of chips; track $index) {
            <g
              class="chip"
              [class.on]="chip.on"
              [attr.transform]="'translate(' + (195 + $index * 32) + ' 12)'"
            >
              <rect x="-13" y="-8" width="26" height="16" rx="8" />
              <text y="0.5">{{ chip.text }}</text>
            </g>
          }
        </g>
      }
      <g class="momo" [style.transform]="momo()">
        <g class="momo-jump" [class.up]="shot().jump === 1" [class.up-b]="shot().jump === 2">
          <ellipse class="momo-shadow" cx="0" cy="0" rx="9" ry="2.5" />
          <circle class="fur" cx="-7.5" cy="-5" r="3" />
          <ellipse class="fur" cx="0" cy="-7" rx="8.4" ry="7" />
          <ellipse class="fur" cx="0.7" cy="-24.5" rx="2.5" ry="7" transform="rotate(-9 0.7 -18)" />
          <ellipse class="fur" cx="7" cy="-24" rx="2.5" ry="7" transform="rotate(15 7 -17.5)" />
          <ellipse
            class="ear"
            cx="0.7"
            cy="-24.5"
            rx="1.2"
            ry="4.9"
            transform="rotate(-9 0.7 -18)"
          />
          <ellipse class="ear" cx="7" cy="-24" rx="1.2" ry="4.9" transform="rotate(15 7 -17.5)" />
          <circle class="fur" cx="4.2" cy="-14" r="6" />
          <circle class="eye" cx="2.1" cy="-14.4" r="1" />
          <circle class="eye" cx="7" cy="-14.4" r="1" />
          <ellipse class="nose" cx="4.5" cy="-12" rx="1" ry="0.7" />
        </g>
      </g>
      @if (shot().clue; as clue) {
        <g class="clue">
          <rect class="pad-back" x="198" y="22" width="110" height="92" rx="14" />
          <text class="clue-number" [class.is-long]="clue.length > 4" x="253" y="62">
            {{ clue }}
          </text>
          @if (kind() === 'find' || kind() === 'sums') {
            <text class="clue-ask" x="253" y="96">?</text>
          }
        </g>
      } @else {
        <g class="pad">
          <rect class="pad-back" x="176" y="24" width="134" height="124" rx="12" />
          @for (key of keys; track key.digit) {
            <g
              class="key"
              [class.pressed]="shot().key === key.digit"
              [attr.transform]="'translate(' + key.x + ' ' + key.y + ')'"
            >
              <rect width="21" height="23" rx="5" />
              <text x="10.5" y="12">{{ key.digit }}</text>
            </g>
          }
          <g class="key ok" [class.pressed]="shot().key === 'ok'" transform="translate(246 102)">
            <rect width="59" height="27" rx="7" />
            <text x="29.5" y="14">OK</text>
          </g>
        </g>
      }
      <path
        class="finger"
        [style.transform]="finger()"
        d="M10 18V4a3.5 3.5 0 0 1 7 0v10l7 1.6a4 4 0 0 1 2.8 4.5L25.4 30a7 7 0 0 1-7 5.8H12a7 7 0 0 1-5.6-3L1 26a3 3 0 0 1 4.6-3.9L10 26z"
      />
    </svg>
    <div class="controls">
      <p class="caption" aria-hidden="true">
        <ui-film-caption [text]="t(shot().caption)" [all]="captions()" />
      </p>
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
            <path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v5h-5" />
          }
        </svg>
      </button>
    </div>
  `,
  styleUrl: './garden-demo.css',
})
export class GardenDemo {
  private readonly i = inject(LocaleService);
  /** The turn on screen uses the film's usual numbers: show the other set. */
  readonly alternate = input(false);
  /** Which kind of turn the film shows: a cut-out, one of Momo's ways, or finding a stone. */
  readonly kind = input<GardenDemoKind>('fill');
  /** The ones of the family in its film. */
  private readonly ones = computed(() => (this.alternate() ? 6 : 4));
  protected readonly whole = computed(() => !['fill', 'way', 'back'].includes(this.kind()));
  private readonly film = computed(() => {
    const other = this.alternate();
    const kind = this.kind();
    switch (kind) {
      case 'way':
        return wayShots(other ? 62 : 34);
      case 'back':
        return backShots(other ? 62 : 34);
      case 'find':
        return findShots(other ? 35 : 24);
      case 'family':
        return familyShots(this.ones());
      case 'fill':
        return fillShots(other ? 62 : 34);
      default:
        return gridShots(kind, other);
    }
  });
  private readonly player = demoFilm(() => this.film().map((shot) => shot.ms));
  protected readonly playing = this.player.playing;
  /** Every caption, so the box can hold the tallest one and the page never moves. */
  protected readonly captions = computed(() => this.film().map((shot) => this.t(shot.caption)));
  protected readonly shot = computed(
    () => this.film()[Math.min(this.player.step(), this.film().length - 1)],
  );
  /** Blank garden stones around the cut-out, so it reads as a piece of something bigger. */
  protected readonly ghosts = computed(() =>
    this.kind() === 'way' || this.kind() === 'back'
      ? [
          [34, 96],
          [-32, 30],
          [-32, 96],
          [34, 162],
          [100, 162],
        ]
      : [
          [100, 96],
          [-32, 30],
          [-32, 96],
          [34, -36],
          [100, -36],
          [34, 162],
          [100, 162],
        ],
  );
  protected readonly keys = KEYS.map((digit) => {
    const [x, y] = keyPlace(digit);
    return { digit, x, y };
  });

  protected readonly momo = computed(() => {
    const [x, y] = this.shot().momo;
    return `translate(${x}px, ${y}px) scale(${this.shot().momoScale})`;
  });
  protected readonly finger = computed(() => {
    const [x, y] = this.shot().finger;
    return `translate(${x}px, ${y}px)`;
  });

  constructor() {
    // Another level's kind of turn: its film starts from the first picture.
    let shown: GardenDemoKind | null = null;
    effect(() => {
      const kind = this.kind();
      if (shown !== null && shown !== kind) this.player.replayFrom(0);
      shown = kind;
    });
  }

  protected t(key: GardenDemoKey) {
    return gardenDemoText(this.i.locale(), key, this.ones());
  }

  protected toggle() {
    this.player.toggle();
  }
}
