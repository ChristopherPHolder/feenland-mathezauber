import {
  type Board,
  boardOf,
  emptyBoard,
  isTag,
  type Item,
  seat,
  toggleNote,
} from './express-board';
import { type Clue, deduce, type Setting, solve } from './express-clues';
import type { ExpressDemoKey } from './express-demo-text';
import { type ExpressFrame, placesOf } from './express-frame';
import type { DemoKind } from './express-levels';
import type { SeatRiddle, Theme } from './express-riddles';
import { MIDDLE, SIDES, type Square, squareSteps } from './express-squares';
import { type Animal, isLuggage, type Thing } from './express-things';

/** What the film's finger is on: somebody waiting, a carriage, a clue, a field, or Go. */
export type Finger =
  | { readonly on: 'wait'; readonly item: Item }
  | { readonly on: 'car'; readonly at: number }
  | { readonly on: 'field'; readonly at: number }
  | { readonly on: 'clue' | 'go' };

/** One picture of a film. */
export interface Shot {
  readonly caption: ExpressDemoKey;
  readonly ms: number;
  readonly board: Board;
  readonly picked: Item | null;
  /** The clue that lies beside the train, by its place in the riddle. */
  readonly clue: number | null;
  readonly struck: boolean;
  readonly square: Square | null;
  readonly field: number | null;
  readonly finger: Finger | null;
  readonly riding: boolean;
}
export interface Film {
  readonly kind: DemoKind;
  /** The made-up riddle; null at a freight train. */
  readonly riddle: SeatRiddle | null;
  readonly shots: readonly Shot[];
}

/** A riddle nobody meets in a journey: only the film knows it. */
function made(
  kind: DemoKind,
  theme: Theme,
  animals: readonly Thing[],
  clues: readonly Clue[],
  more: {
    bags?: readonly Thing[];
    values?: readonly number[];
    size?: number;
    spare?: number;
    fib?: number;
  } = {},
): SeatRiddle {
  const { bags, values, size = animals.length, spare = null, fib = null } = more;
  const setting: Setting = {
    size,
    groups: bags ? [animals, bags] : [animals],
    ...(values ? { values } : {}),
  };
  const honest = clues.filter((_clue, at) => at !== fib);
  const { solved, steps } = deduce(honest, setting);
  return {
    mode: 'seat',
    key: kind,
    slot: 0,
    kind,
    theme,
    setting,
    clues,
    solution: solve(honest, setting)[0]!,
    deduction: {
      solved,
      steps: steps.map((step) => ({ ...step, clue: clues.indexOf(honest[step.clue]!) })),
    },
    cars: values ? (animals as readonly Animal[]) : [],
    waiting: setting.groups.flat(),
    spare,
    fib,
  };
}

type FreightKind = 'sums' | 'some' | 'signs' | 'middle';
const RIDDLES: Readonly<Record<Exclude<DemoKind, FreightKind>, SeatRiddle>> = {
  places: made(
    'places',
    'train',
    ['frog', 'pig', 'owl'],
    [
      { kind: 'at', who: 'pig', place: 'first' },
      { kind: 'at', who: 'frog', place: 'last' },
    ],
  ),
  behind: made(
    'behind',
    'train',
    ['frog', 'pig', 'owl'],
    [
      { kind: 'at', who: 'owl', place: 'first' },
      { kind: 'behind', who: 'frog', of: 'owl', close: true },
    ],
  ),
  between: made(
    'between',
    'train',
    ['frog', 'pig', 'owl'],
    [
      { kind: 'between', who: 'pig', of: 'frog', and: 'owl' },
      { kind: 'at', who: 'owl', place: 'last' },
    ],
  ),
  not: made(
    'not',
    'train',
    ['frog', 'pig', 'owl'],
    [
      { kind: 'at', who: 'frog', place: 'last' },
      { kind: 'at', who: 'pig', place: 'first', not: true },
    ],
  ),
  either: made(
    'either',
    'train',
    ['frog', 'pig', 'owl'],
    [
      { kind: 'either', who: 'frog', place: 'first', or: 'last' },
      { kind: 'at', who: 'owl', place: 'first' },
    ],
  ),
  apart: made(
    'apart',
    'train',
    ['frog', 'pig', 'owl', 'bear'],
    [
      { kind: 'at', who: 'owl', place: 'first' },
      { kind: 'apart', who: 'frog', of: 'owl', count: 1 },
      { kind: 'at', who: 'pig', place: 'last' },
    ],
  ),
  line: made(
    'line',
    'line',
    ['frog', 'pig', 'owl'],
    [
      { kind: 'at', who: 'pig', place: 'first' },
      { kind: 'behind', who: 'frog', of: 'owl', close: false },
    ],
  ),
  double: made(
    'double',
    'weight',
    ['frog', 'pig', 'owl'],
    [
      { kind: 'value', who: 'pig', value: 12 },
      { kind: 'double', who: 'owl', of: 'pig' },
    ],
    { values: [12, 21, 24] },
  ),
  chase: made(
    'chase',
    'you',
    ['you'],
    [{ kind: 'overtake', who: 'you', ask: { type: 'chase', from: 4, up: 2, down: 1 } }],
    { size: 5 },
  ),
  fib: made(
    'fib',
    'train',
    ['frog', 'pig', 'owl'],
    [
      { kind: 'at', who: 'frog', place: 'first' },
      { kind: 'at', who: 'owl', place: 'first' },
      { kind: 'before', who: 'pig', of: 'owl', close: true },
    ],
    { fib: 1 },
  ),
  order: made(
    'order',
    'train',
    ['frog', 'pig', 'owl'],
    [
      { kind: 'behind', who: 'frog', of: 'pig', close: true },
      { kind: 'at', who: 'pig', place: 'middle' },
    ],
  ),
  luggage: made(
    'luggage',
    'luggage',
    ['frog', 'owl'],
    [
      { kind: 'at', who: 'owl', place: 'first' },
      { kind: 'with', who: 'owl', of: 'drum' },
    ],
    { bags: ['cake', 'drum'] },
  ),
  compare: made(
    'compare',
    'weight',
    ['frog', 'pig', 'owl'],
    [
      { kind: 'value', who: 'pig', value: 30 },
      { kind: 'less', who: 'owl', of: 'pig', by: 5 },
    ],
    { values: [22, 25, 30] },
  ),
  race: made(
    'race',
    'race',
    ['frog', 'pig', 'owl'],
    [
      { kind: 'at', who: 'frog', place: 'first' },
      { kind: 'behind', who: 'pig', of: 'owl', close: true },
    ],
  ),
  spare: made(
    'spare',
    'train',
    ['frog', 'pig', 'owl'],
    [
      { kind: 'at', who: 'pig', place: 'first' },
      { kind: 'at', who: 'owl', place: 'last' },
      { kind: 'behind', who: 'frog', of: 'pig', close: true },
    ],
    { spare: 2 },
  ),
};
/** The clue the film stops at, and what it says about it. */
const LOOKS: Readonly<Partial<Record<DemoKind, readonly [number, ExpressDemoKey]>>> = {
  behind: [1, 'capClose'],
  between: [0, 'capBetween'],
  not: [1, 'capNote'],
  either: [0, 'capEither'],
  apart: [1, 'capApart'],
  double: [1, 'capDouble'],
  order: [0, 'capLater'],
};

const _ = null;
const SQUARES: Readonly<Record<FreightKind, readonly [Square, readonly number[]]>> = {
  sums: [[2, 3, 1, 4, _, _, _, _], []],
  some: [[2, _, _, 4, 5, _, 5, _], []],
  // Any crate may start: the film tries a 1, and the others follow from the signs.
  signs: [[_, _, _, _, 4, 5, 6, 5], [1]],
  // The first try gives all four sides, but not the sign in the middle.
  middle: [
    [_, _, _, _, 5, 4, 5, 6, 3],
    [1, 2],
  ],
};

export function filmOf(kind: DemoKind): Film {
  switch (kind) {
    case 'sums':
    case 'some':
    case 'signs':
    case 'middle':
      return freightFilm(kind);
    case 'spare':
      return spareFilm(RIDDLES.spare);
    case 'chase':
      return chaseFilm(RIDDLES.chase);
    case 'fib':
      return seatFilm(kind, RIDDLES.fib, [
        ['capClash', 2000, 0],
        ['capClash', 2200, 1],
        ['capMuddled', 3400, 2],
        ['capMuddled', 1800, 1, true],
      ]);
    default:
      return seatFilm(kind, RIDDLES[kind]);
  }
}

const blank: Omit<Shot, 'caption' | 'ms'> = {
  board: emptyBoard,
  picked: null,
  clue: null,
  struck: false,
  square: null,
  field: null,
  finger: null,
  riding: false,
};

/** Follows the clues step by step, as the solver does, and seats whoever has only one place left. */
function seatFilm(
  kind: DemoKind,
  riddle: SeatRiddle,
  /** Looks at clues before anybody is seated. */
  first: readonly (readonly [ExpressDemoKey, ms: number, clue: number, struck?: boolean])[] = [],
): Film {
  const shots: Shot[] = [];
  let board = emptyBoard;
  const shot = (caption: ExpressDemoKey, ms: number, more: Partial<Shot> = {}) =>
    shots.push({ ...blank, board, caption, ms, ...more });
  const { clues, solution, deduction, setting, cars } = riddle;
  const [lookAt, words] = LOOKS[kind] ?? [-1, 'capClue'];
  const seatCaption = setting.values ? 'capTag' : 'capSeat';
  shot(kind === 'race' ? 'capPlace' : kind === 'line' ? 'capLine' : 'capFront', 2300);
  for (const [caption, ms, clue, struck = false] of first) shot(caption, ms, { clue, struck });
  if (kind === 'order') shot(words, 2400, { clue: lookAt });

  const sit = (thing: Thing, clue: number | null) => {
    const item: Item = setting.values ? `tag${solution[thing]!}` : thing;
    const car = setting.values ? cars.indexOf(thing as Animal) : solution[thing]!;
    const caption = isLuggage(thing) ? 'capBag' : seatCaption;
    const group = setting.groups.find((one) => one.includes(thing))!;
    shot(caption, 950, { clue, finger: { on: 'wait', item }, picked: item });
    shot(caption, 850, { clue, finger: { on: 'car', at: car }, picked: item });
    board = seat(board, setting.values ? [] : group, item, car);
    shot(caption, 750, { clue });
  };
  for (const { clue, seats } of deduction.steps) {
    const one = clues[clue]!;
    shot(clue === lookAt && kind !== 'order' ? words : 'capClue', 2200, { clue });
    if (one.kind === 'at' && one.not) {
      const car = one.place === 'first' ? 0 : setting.size - 1;
      shot('capNote', 900, { clue, picked: one.who, finger: { on: 'car', at: car } });
      board = toggleNote(board, one.who, car);
      shot('capNote', 1500, { clue });
    }
    // Whoever the clue names comes first; the others only take what is left.
    const first = [...seats].sort((a, b) => Number(b === one.who) - Number(a === one.who));
    for (const thing of first) sit(thing, thing === one.who ? clue : null);
  }
  shot('capGo', 1000, { finger: { on: 'go' } });
  shot('capGo', 3000, { riding: true });
  return { kind, riddle, shots };
}

function spareFilm(riddle: SeatRiddle): Film {
  const board = boardOf(riddle, riddle.solution);
  const shot = (caption: ExpressDemoKey, ms: number, more: Partial<Shot> = {}): Shot => ({
    ...blank,
    board,
    caption,
    ms,
    ...more,
  });
  const spare = riddle.spare!;
  return {
    kind: 'spare',
    riddle,
    shots: [
      shot('capSpare', 2400),
      ...riddle.clues.flatMap((_clue, clue) =>
        clue === spare ? [] : [shot('capSpare', 1700, { clue })],
      ),
      shot('capSpare', 1700, { clue: spare }),
      shot('capCross', 1300, { clue: spare, finger: { on: 'clue' } }),
      shot('capCross', 1800, { clue: spare, struck: true }),
      shot('capGo', 1000, { clue: spare, struck: true, finger: { on: 'go' } }),
      shot('capGo', 3000, { riding: true }),
    ],
  };
}

/** You start, run forwards and fall back: the finger moves you from place to place. */
function chaseFilm(riddle: SeatRiddle): Film {
  const shots: Shot[] = [];
  let board = emptyBoard;
  const shot = (caption: ExpressDemoKey, ms: number, more: Partial<Shot> = {}) =>
    shots.push({ ...blank, board, caption, ms, clue: 0, ...more });
  const move = (caption: ExpressDemoKey, car: number, wait: number) => {
    shot(caption, 1000, { finger: { on: 'car', at: car }, picked: 'you' });
    board = seat(board, ['you'], 'you', car);
    shot(caption, wait);
  };
  shot('capPlace', 2200);
  shot('capStart', 1000, { finger: { on: 'wait', item: 'you' }, picked: 'you' });
  move('capStart', 3, 1300);
  move('capUp', 2, 700);
  move('capUp', 1, 1400);
  move('capDown', 2, 1700);
  shot('capGo', 1000, { finger: { on: 'go' } });
  shot('capGo', 3000, { riding: true });
  return { kind: 'chase', riddle, shots };
}

function freightFilm(kind: FreightKind): Film {
  const [given, tries] = SQUARES[kind];
  const shots: Shot[] = [];
  let square: Square = given;
  const shot = (caption: ExpressDemoKey, ms: number, more: Partial<Shot> = {}) =>
    shots.push({ ...blank, square, caption, ms, ...more });
  const fill = (field: number, value: number, caption: ExpressDemoKey) => {
    const quick = kind === 'middle' ? 0.55 : 1;
    shot(caption, 1000 * quick, { field, finger: { on: 'field', at: field } });
    square = square.map((one, at) => (at === field ? value : one));
    shot(caption, 1100 * quick, { field });
  };
  shot('capSum', kind === 'middle' ? 1600 : 2600);
  const follow = () => {
    for (const { field, sign, minus } of squareSteps(square)) {
      const value = valueOf(square, field, sign, minus);
      fill(field, value, tries.length ? 'capFollow' : minus ? 'capGap' : 'capSum');
    }
  };
  if (kind === 'middle')
    tries.forEach((value, turn) => {
      square = given;
      fill(0, value, 'capTry');
      follow();
      shot('capMiddle', 1800, { field: MIDDLE });
      if (turn < tries.length - 1) shot('capNotYet', 2000, { field: MIDDLE });
    });
  else {
    tries.forEach((value, at) => fill(at, value, 'capTry'));
    follow();
  }
  shot('capGo', 1000, { finger: { on: 'go' } });
  shot('capGo', 3000, { riding: true });
  return { kind, riddle: null, shots };
}
function valueOf(square: Square, field: number, sign: number, minus: boolean): number {
  const [a, b] = SIDES[sign]!;
  if (!minus) return square[a]! + square[b]!;
  return square[sign]! - square[field === a ? b : a]!;
}

/** What the flat scene shows at a picture of the film. */
export function filmFrame({ riddle }: Film, shot: Shot): ExpressFrame {
  const base = {
    riddle: 0,
    stop: 0,
    side: 'left',
    picked: shot.picked !== null && !isTag(shot.picked) ? shot.picked : null,
    speaking: null,
    riding: shot.riding,
    clock: null,
    late: false,
    timed: false,
    steam: false,
    big: false,
    finished: false,
    cheers: 0,
    slips: 0,
  } as const;
  return riddle
    ? { ...base, mode: 'seat', numbers: null, ...placesOf(riddle, shot.board) }
    : {
        ...base,
        mode: 'square',
        size: 1,
        riders: [],
        bags: [],
        spots: 0,
        numbers: shot.square,
      };
}
