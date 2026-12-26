import { pick, type Random, randomInt, shuffle } from '../../core/random';
import {
  allSeatings,
  type Clue,
  deduce,
  type Deduction,
  effort,
  holds,
  named,
  type Overtaking,
  type Place,
  placeAt,
  runRace,
  type Seating,
  type Setting,
  solve,
  superfluous,
} from './express-clues';
import { type DemoKind, EXPRESS_ORDER } from './express-levels';
import {
  CRATES,
  FIELDS,
  fillSquare,
  MIDDLE,
  SIGNS,
  type Square,
  squareOf,
  type SquareStep,
  squareSteps,
} from './express-squares';
import { type Animal, ANIMALS, isLuggage, LUGGAGE, type Thing } from './express-things';

/** What a riddle with passengers is about, which is also how its clues are worded. */
export type Theme = 'train' | 'luggage' | 'line' | 'height' | 'weight' | 'race' | 'you';

interface RiddleBase {
  /** Tells two riddles apart, so a round never asks the same one twice. */
  readonly key: string;
  /** Which of the level's orders it was made from; a second chance is made from the same one. */
  readonly slot: number;
  /** The kind of puzzle, and so the film that explains it. */
  readonly kind: DemoKind;
}
export interface SeatRiddle extends RiddleBase {
  readonly mode: 'seat';
  readonly theme: Theme;
  readonly setting: Setting;
  /** In the order the child reads them. */
  readonly clues: readonly Clue[];
  readonly solution: Seating;
  readonly deduction: Deduction;
  /** With heights and weights everybody sits already, and the numbers are to be handed out. */
  readonly cars: readonly Animal[];
  /** How everybody waits on the platform. */
  readonly waiting: readonly Thing[];
  /** The clue nobody needs, in the level that asks for it: then the train is seated already. */
  readonly spare: number | null;
  /** The clue of the passenger who mixed something up: the one that is not true. */
  readonly fib: number | null;
}
export interface SquareRiddle extends RiddleBase {
  readonly mode: 'square';
  /** What is written on the wagon; the gaps are the child's. */
  readonly given: Square;
  /** One way to do it. Any other that fits counts just as much. */
  readonly numbers: readonly number[];
  /** How many ways there are. */
  readonly ways: number;
  /** The same signs as that riddle before it, and other crates are wanted now. */
  readonly like: number | null;
}
export type Riddle = SeatRiddle | SquareRiddle;

// ---- What each level orders ------------------------------------------------------------------------------

/** A clue by what a child has to understand to read it. */
export type Tag =
  | 'at'
  | 'notAt'
  | 'either'
  | 'apart'
  | 'close'
  | 'far'
  | 'beside'
  | 'notBeside'
  | 'between'
  | 'with'
  | 'notWith'
  | 'value'
  | 'notValue'
  | 'by'
  | 'than'
  | 'double'
  | 'top';

type Range = readonly [least: number, most: number];

export interface SeatOrder {
  readonly kind: DemoKind;
  readonly theme: Exclude<Theme, 'you'>;
  readonly size: number;
  /** The clues it may use. */
  readonly menu: readonly Tag[];
  /** At least one clue of each of these groups. */
  readonly must?: readonly (readonly Tag[])[];
  /** At most so many clues of these tags. */
  readonly most?: Readonly<Partial<Record<Tag, number>>>;
  readonly clues: Range;
  /** The looks at a clue it takes, a look that only rules out counting twice (see `effort`). */
  readonly effort: Range;
  /** The clue to begin with is not the first one in the list. */
  readonly mixed?: true;
  /** One clue more than needed, and the child finds out which. */
  readonly spare?: true;
}
/** Clues that cannot all be true: one passenger is mixed up. */
export interface FibOrder {
  readonly kind: 'fib';
  readonly theme: 'train';
  readonly size: number;
}
interface YouOrder {
  readonly kind: 'race' | 'chase';
  readonly theme: 'you';
  readonly size: number;
  readonly asks: readonly Overtaking['type'][];
}
export interface SquareOrder {
  readonly kind: 'sums' | 'some' | 'signs' | 'middle';
  /** No sign is bigger. Page 20 of the book goes to about 13. */
  readonly most: number;
  /** Steps that take away, for squares with some crates and some signs. */
  readonly minus?: Range;
  /** The square before this one once more, with other crates. */
  readonly again?: true;
}
export type Order = SeatOrder | FibOrder | YouOrder | SquareOrder;

export interface ExpressStage {
  readonly stage: number;
  readonly orders: readonly Order[];
  readonly masteryStars: 2 | 3;
  /** The engine may stand on the right as well, so "in front" never means "left". */
  readonly turns: boolean;
}

const seat = (order: SeatOrder): SeatOrder => order;

const PLACES = (size: number, effort: Range) =>
  seat({ kind: 'places', theme: 'train', size, menu: ['at'], clues: [2, 4], effort });
const BEHIND = (size: number, clues: Range, effort: Range, at = 1) =>
  seat({
    kind: 'behind',
    theme: 'train',
    size,
    menu: ['at', 'close', 'far'],
    must: [['close'], ...(size > 3 ? [['far'] as const] : [])],
    most: { at, far: 2 },
    clues,
    effort,
  });
const BETWEEN = (size: number, clues: Range, effort: Range) =>
  seat({
    kind: 'between',
    theme: 'train',
    size,
    menu: size > 3 ? ['at', 'close', 'far', 'beside', 'between'] : ['at', 'beside', 'between'],
    must: size > 3 ? [['between'], ['beside']] : [['between', 'beside']],
    most: { at: 1, between: 2, beside: 2, far: 1 },
    clues,
    effort,
  });
const NOT = (size: number, clues: Range, effort: Range) =>
  seat({
    kind: 'not',
    theme: 'train',
    size,
    menu: ['at', 'notAt', 'close', 'far', 'beside', 'notBeside'],
    must: size > 3 ? [['notAt'], ['notAt', 'notBeside']] : [['notAt']],
    most: { at: 1, notAt: 3, notBeside: 1, far: 1 },
    clues,
    effort,
  });
const EITHER = (size: number, clues: Range, effort: Range) =>
  seat({
    kind: 'either',
    theme: 'train',
    size,
    menu: ['at', 'notAt', 'either', 'close', 'far'],
    must: size > 3 ? [['either'], ['either', 'close']] : [['either']],
    most: { at: 1, notAt: 1, either: 2, far: 1 },
    clues,
    effort,
  });
const APART = (size: number, clues: Range, effort: Range) =>
  seat({
    kind: 'apart',
    theme: 'train',
    size,
    menu: ['at', 'notAt', 'apart', 'close', 'far', 'beside'],
    must: size > 4 ? [['apart'], ['apart', 'close']] : [['apart']],
    most: { at: 1, notAt: 1, apart: 2, far: 1, beside: 1 },
    clues,
    effort,
  });
const LINE = (size: number, clues: Range, effort: Range) =>
  seat({
    kind: 'line',
    theme: 'line',
    size,
    menu: ['at', 'notAt', 'far'],
    must: [['far'], ...(size > 3 ? [['far'] as const] : [])],
    most: { at: 1, notAt: 1 },
    clues,
    effort,
  });
const DOUBLE = (size: number, clues: Range, effort: Range) =>
  seat({
    kind: 'double',
    theme: 'weight',
    size,
    menu: ['value', 'by', 'than', 'top', 'double'],
    must: [['double'], ['value', 'by', 'top']],
    most: { value: 1, top: 1, than: 1, double: 2 },
    clues,
    effort,
  });
const FIB = (size: number): FibOrder => ({ kind: 'fib', theme: 'train', size });
const ORDER = (effort: Range) =>
  seat({
    kind: 'order',
    theme: 'train',
    size: 5,
    menu: ['at', 'notAt', 'close', 'far', 'beside', 'between', 'notBeside'],
    most: { at: 1, notAt: 1, notBeside: 1, beside: 2, between: 2, far: 1 },
    clues: [3, 5],
    effort,
    mixed: true,
  });
const LUGGAGE_ORDER = (clues: Range, effort: Range) =>
  seat({
    kind: 'luggage',
    theme: 'luggage',
    size: 3,
    menu: ['at', 'notAt', 'with', 'notWith', 'close'],
    must: [['with'], ['at', 'close']],
    most: { at: 2, with: 2, notWith: 2, notAt: 1, close: 2 },
    clues,
    effort,
  });
const VALUES = (theme: 'height' | 'weight', size: number, clues: Range, effort: Range) =>
  seat({
    kind: 'compare',
    theme,
    size,
    menu: ['value', 'by', 'than', 'top', 'notValue'],
    must: [['by'], ['value', 'top']],
    most: { value: 1, top: 1, than: 1, notValue: 1 },
    clues,
    effort,
  });
const RACE = (size: number, clues: Range, effort: Range) =>
  seat({
    kind: 'race',
    theme: 'race',
    size,
    menu: ['at', 'notAt', 'close', 'far', 'between'],
    must: [['at'], ['close', 'far', 'between']],
    most: { at: 2, notAt: 1, far: 1, between: 1 },
    clues,
    effort,
  });
const YOU = (...asks: Overtaking['type'][]): YouOrder => ({
  kind: asks.some((ask) => ask === 'chase' || ask === 'before') ? 'chase' : 'race',
  theme: 'you',
  size: 5,
  asks,
});
const SPARE = (size: number, clues: Range) =>
  seat({
    kind: 'spare',
    theme: 'train',
    size,
    menu: ['at', 'notAt', 'close', 'far', 'beside', 'between'],
    most: { at: 2, notAt: 1, far: 1 },
    clues,
    effort: [2, 9],
    spare: true,
  });

/** What each level asks, by its number. */
const ORDERS: Readonly<Record<number, readonly Order[]>> = {
  1: [
    PLACES(3, [2, 2]),
    PLACES(3, [2, 2]),
    PLACES(4, [3, 3]),
    PLACES(4, [3, 3]),
    PLACES(4, [3, 3]),
    PLACES(5, [4, 4]),
  ],
  2: [
    BEHIND(3, [2, 2], [2, 3]),
    BEHIND(3, [2, 2], [2, 3]),
    BEHIND(4, [3, 3], [3, 4]),
    BEHIND(4, [3, 3], [3, 4]),
    BEHIND(5, [4, 4], [4, 6]),
  ],
  3: [
    BETWEEN(3, [2, 2], [2, 4]),
    BETWEEN(4, [3, 3], [3, 5]),
    BETWEEN(4, [3, 3], [3, 5]),
    BETWEEN(4, [3, 4], [4, 6]),
    BETWEEN(5, [4, 4], [4, 7]),
  ],
  4: [
    NOT(3, [2, 3], [2, 4]),
    NOT(4, [3, 4], [4, 6]),
    NOT(4, [3, 4], [4, 6]),
    NOT(4, [3, 4], [5, 7]),
    NOT(5, [4, 5], [5, 8]),
  ],
  5: [ORDER([5, 7]), ORDER([5, 7]), ORDER([6, 8]), ORDER([7, 10])],
  6: [
    LUGGAGE_ORDER([3, 4], [3, 5]),
    LUGGAGE_ORDER([3, 4], [4, 6]),
    LUGGAGE_ORDER([4, 4], [4, 7]),
    LUGGAGE_ORDER([4, 5], [5, 8]),
  ],
  7: [
    VALUES('height', 3, [2, 3], [2, 4]),
    VALUES('weight', 3, [2, 3], [2, 4]),
    VALUES('height', 4, [3, 4], [3, 6]),
    VALUES('weight', 4, [3, 4], [3, 6]),
    VALUES('weight', 5, [4, 5], [4, 7]),
  ],
  8: [
    RACE(4, [3, 3], [3, 4]),
    YOU('pass'),
    RACE(4, [3, 4], [3, 5]),
    YOU('passMany', 'passed'),
    YOU('passNextToLast'),
    RACE(5, [4, 5], [4, 7]),
  ],
  9: [
    { kind: 'sums', most: 9 },
    { kind: 'sums', most: 10 },
    { kind: 'sums', most: 12 },
    { kind: 'sums', most: 13 },
    { kind: 'sums', most: 13 },
  ],
  10: [
    { kind: 'some', most: 9, minus: [1, 1] },
    { kind: 'some', most: 10, minus: [1, 2] },
    { kind: 'some', most: 12, minus: [2, 2] },
    { kind: 'some', most: 13, minus: [2, 3] },
    { kind: 'some', most: 13, minus: [3, 3] },
  ],
  11: [
    { kind: 'signs', most: 9 },
    { kind: 'signs', most: 10 },
    { kind: 'signs', most: 10, again: true },
    { kind: 'signs', most: 13 },
    { kind: 'signs', most: 13, again: true },
  ],
  12: [SPARE(3, [3, 3]), SPARE(4, [4, 4]), SPARE(4, [4, 5]), SPARE(4, [4, 5])],
  13: [
    BEHIND(4, [3, 3], [3, 4]),
    { kind: 'some', most: 13, minus: [2, 3] },
    LUGGAGE_ORDER([3, 4], [4, 6]),
    VALUES('height', 4, [3, 4], [3, 6]),
    SPARE(4, [4, 4]),
    ORDER([6, 9]),
  ],
  14: [
    EITHER(3, [2, 3], [2, 5]),
    EITHER(4, [3, 4], [3, 6]),
    EITHER(4, [3, 4], [4, 7]),
    EITHER(4, [3, 4], [5, 8]),
    EITHER(5, [4, 5], [5, 9]),
  ],
  15: [
    APART(4, [3, 3], [3, 5]),
    APART(4, [3, 4], [4, 6]),
    APART(5, [4, 4], [4, 7]),
    APART(5, [4, 5], [5, 8]),
    APART(5, [4, 5], [6, 9]),
  ],
  16: [
    LINE(3, [2, 2], [2, 4]),
    LINE(4, [3, 3], [3, 6]),
    LINE(4, [3, 3], [4, 7]),
    LINE(4, [3, 4], [5, 8]),
    LINE(5, [4, 4], [5, 10]),
  ],
  17: [
    DOUBLE(3, [2, 3], [2, 4]),
    DOUBLE(3, [2, 3], [2, 5]),
    DOUBLE(4, [3, 4], [3, 6]),
    DOUBLE(4, [3, 4], [4, 7]),
    DOUBLE(5, [4, 5], [4, 8]),
  ],
  18: [YOU('before'), YOU('chase'), YOU('chase'), YOU('before'), YOU('chase')],
  19: [
    { kind: 'middle', most: 9 },
    { kind: 'middle', most: 10 },
    { kind: 'middle', most: 12 },
    { kind: 'middle', most: 14 },
    { kind: 'middle', most: 18 },
  ],
  20: [FIB(3), FIB(3), FIB(4), FIB(4), FIB(4)],
};

/** A riddle of every kind; the only level that wants three stars. */
const GREAT_JOURNEY = 13;

/** In the order they are played. */
export const expressStages: readonly ExpressStage[] = EXPRESS_ORDER.map(({ stage }, index) => ({
  stage,
  orders: ORDERS[stage]!,
  masteryStars: stage === GREAT_JOURNEY ? 3 : 2,
  turns: index >= 3,
}));

export function expressStage(id: string | null | undefined): ExpressStage | undefined {
  return expressStages.find(({ stage }) => `express-${stage}` === id);
}

// ---- Making a riddle ----------------------------------------------------------------------------------------

export function tagOf(clue: Clue): Tag {
  switch (clue.kind) {
    case 'at':
      return clue.not ? 'notAt' : 'at';
    case 'either':
    case 'apart':
      return clue.kind;
    case 'double':
    case 'half':
      return 'double';
    case 'before':
    case 'behind':
      return clue.close ? 'close' : 'far';
    case 'beside':
      return clue.not ? 'notBeside' : 'beside';
    case 'with':
      return clue.not ? 'notWith' : 'with';
    case 'value':
      return clue.not ? 'notValue' : 'value';
    case 'more':
    case 'less':
      return clue.by === null ? 'than' : 'by';
    case 'most':
    case 'least':
      return 'top';
    case 'between':
      return 'between';
    case 'overtake':
      return 'at';
  }
}

/** What the places of a train or a race are called; every place has one name at most. */
function placeNames(theme: Theme, size: number): readonly Place[] {
  const names: readonly Place[] =
    theme === 'race' || theme === 'you'
      ? ['first', 'last', 'nextToLast', 'second', 'third']
      : theme === 'line'
        ? ['first', 'last', 'second', 'nextToLast']
        : ['first', 'last', 'middle', 'second'];
  const taken = new Set<number>();
  return names.filter((name) => {
    const at = placeAt(name, size);
    if (at < 0 || taken.has(at)) return false;
    taken.add(at);
    return true;
  });
}

/**
 * A step between two numbers a child takes in the head, there and back: the ones never cross a
 * ten (36 and 38, 35 and 40), as the school book has it by the page of these puzzles.
 */
const easyGap = (high: number, by: number) =>
  high <= 20 || high % 10 >= by % 10 || (high % 10 === 0 && by < 10);

/** "The first or the last": pairs of places that are said with one word each. */
const EITHER_PLACES: readonly (readonly [Place, Place])[] = [
  ['first', 'last'],
  ['first', 'second'],
  ['second', 'last'],
];

/** Every clue the order's menu can put into words. */
function menuOf(
  { theme, menu }: Pick<SeatOrder, 'theme' | 'menu'>,
  { size, groups, values }: Setting,
): readonly Clue[] {
  const animals = groups[0]!;
  const things = groups.flat();
  const has = (tag: Tag) => menu.includes(tag);
  const clues: Clue[] = [];
  const add = (...more: Clue[]) => clues.push(...more.filter((clue) => has(tagOf(clue))));
  const names = placeNames(theme, size);
  for (const who of things)
    for (const place of names)
      // In a line by height only the two ends have a word that "not" can go with.
      add(
        { kind: 'at', who, place },
        ...(theme === 'line' && place !== 'first' && place !== 'last'
          ? []
          : [{ kind: 'at', who, place, not: true } as const]),
      );
  for (const who of animals)
    for (const [place, or] of EITHER_PLACES) add({ kind: 'either', who, place, or });
  for (const who of animals) {
    for (const of of things) {
      if (of === who) continue;
      for (const close of [true, false])
        add({ kind: 'before', who, of, close }, { kind: 'behind', who, of, close });
      if (isLuggage(of)) {
        add({ kind: 'with', who, of }, { kind: 'with', who, of, not: true });
        continue;
      }
      add({ kind: 'beside', who, of }, { kind: 'beside', who, of, not: true });
      // One between in a train of three only says who is at the ends.
      add({ kind: 'apart', who, of, count: 1 });
      if (size > 4) add({ kind: 'apart', who, of, count: 2 });
      for (const and of animals)
        if (and !== who && animals.indexOf(and) > animals.indexOf(of))
          add({ kind: 'between', who, of, and });
      if (!values) continue;
      add({ kind: 'double', who, of }, { kind: 'half', who, of });
      add({ kind: 'more', who, of, by: null }, { kind: 'less', who, of, by: null });
      // Whichever two numbers are that far apart, the step has to be an easy one.
      const gaps = Array.from({ length: 15 }, (_, index) => index + 1).filter((by) => {
        const high = values.filter((value) => values.includes(value - by));
        return high.length > 0 && high.every((value) => easyGap(value, by));
      });
      for (const by of gaps) add({ kind: 'more', who, of, by }, { kind: 'less', who, of, by });
    }
    for (const value of values ?? [])
      add({ kind: 'value', who, value }, { kind: 'value', who, value, not: true });
    if (values) add({ kind: 'most', who }, { kind: 'least', who });
  }
  return clues;
}

/** Heights in centimetres over one metre, or weights in kilograms, smallest first. */
function makeValues(random: Random, theme: 'height' | 'weight', size: number): readonly number[] {
  for (;;) {
    // Heights go in fives, as in "1 m 40 cm"; suitcases and children weigh any number of kilos.
    const all =
      theme === 'height'
        ? Array.from({ length: 9 }, (_, n) => 15 + n * 5)
        : Array.from({ length: 22 }, (_, n) => 21 + n);
    const values = shuffle(random, all)
      .slice(0, size)
      .sort((a, b) => a - b);
    const gaps = values.slice(1).map((value, index) => value - values[index]!);
    if (gaps.every((gap) => gap >= 2 && gap <= 10)) return values;
  }
}

/**
 * Weights with exactly two pairs of which one is twice the other. With only one such pair the
 * clue would give both away at once; so there is always something to choose between.
 */
function makeDoubles(random: Random, size: number): readonly number[] {
  for (;;) {
    const half = randomInt(random, 10, size > 3 ? 20 : 12);
    const other = size > 3 ? randomInt(random, 10, 20) : 2 * half;
    const values = [...new Set([half, 2 * half, other, 2 * other])];
    while (values.length < size) {
      const near = pick(random, values) + pick(random, [-5, -4, -3, 3, 4, 5]);
      if (near >= 10 && near <= MOST_DOUBLE && !values.includes(near)) values.push(near);
    }
    values.sort((a, b) => a - b);
    const apart = values.slice(1).every((value, index) => value - values[index]! > 1);
    const pairs = values.filter((value) => values.includes(2 * value));
    if (values.length === size && apart && pairs.length === 2) return values;
  }
}
/** The biggest weight in the level about doubles: twice 24. */
const MOST_DOUBLE = 48;

const inside = (value: number, [least, most]: Range) => value >= least && value <= most;

/** The things of a riddle and where they belong. */
function makeSetting(
  random: Random,
  { theme, size, kind }: Pick<SeatOrder, 'theme' | 'size' | 'kind'>,
): Setting {
  const animals = shuffle(random, ANIMALS).slice(0, size);
  if (kind === 'double') return { size, groups: [animals], values: makeDoubles(random, size) };
  if (theme === 'height' || theme === 'weight')
    return { size, groups: [animals], values: makeValues(random, theme, size) };
  return {
    size,
    groups: theme === 'luggage' ? [animals, shuffle(random, LUGGAGE).slice(0, size)] : [animals],
  };
}

/** How often one setting is tried before the next one is drawn. */
const TRIES = 60;

function makeSeats(random: Random, order: SeatOrder, slot: number): SeatRiddle {
  for (;;) {
    const setting = makeSetting(random, order);
    const seatings = allSeatings(setting);
    const menu = menuOf(order, setting);
    // Some numbers have no easy step between them, and then there is no clue of that kind.
    const missing = order.must?.some((group) => !menu.some((clue) => group.includes(tagOf(clue))));
    if (missing) continue;
    // Which seatings keep which clue; asked over and over while clues are chosen.
    const keeps = new Map(
      menu.map((clue) => [clue, seatings.map((one) => holds(clue, one, setting))]),
    );
    for (let attempt = 0; attempt < TRIES; attempt++) {
      const at = randomInt(random, 0, seatings.length - 1);
      const chosen = chooseClues(random, order, menu, keeps, at, seatings.length);
      if (!chosen) continue;
      const solution = seatings[at]!;
      let clues = chosen.clues;
      let deduction = deduce(clues, setting);
      if (!deduction.solved || !inside(effort(deduction), order.effort)) continue;
      const listed = listClues(random, order, clues, deduction, setting);
      if (!listed) continue;
      clues = listed;
      deduction = deduce(clues, setting);
      if (!inside(effort(deduction), order.effort)) continue;
      const spare = order.spare ? clues.indexOf(chosen.extra!) : null;
      const animals = setting.groups[0] as readonly Animal[];
      return {
        mode: 'seat',
        key: JSON.stringify([
          order.theme,
          solution,
          clues.map((clue) => JSON.stringify(clue)).sort(),
        ]),
        slot,
        kind: order.kind,
        theme: order.theme,
        setting,
        clues,
        solution,
        deduction,
        cars: setting.values ? shuffle(random, animals) : [],
        waiting: setting.groups.flatMap((group) => waitingFor(random, group, solution)),
        spare,
        fib: null,
      };
    }
  }
}

/** The platform never happens to show the train as it has to be. */
function waitingFor(random: Random, group: readonly Thing[], solution: Seating): readonly Thing[] {
  for (;;) {
    const waiting = shuffle(random, group);
    const right = waiting.filter((thing, index) => solution[thing] === index).length;
    if (right < Math.max(1, group.length - 1)) return waiting;
  }
}

/**
 * Clues that leave only one seating, none of them superfluous; for the level that asks for the
 * spare one, one more that is.
 */
function chooseClues(
  random: Random,
  order: SeatOrder,
  menu: readonly Clue[],
  keeps: ReadonlyMap<Clue, readonly boolean[]>,
  at: number,
  all: number,
): { readonly clues: readonly Clue[]; readonly extra: Clue | null } | null {
  const truths = shuffle(
    random,
    menu.filter((clue) => keeps.get(clue)![at]),
  );
  const chosen: Clue[] = [];
  const fits = (clue: Clue) => {
    const tag = tagOf(clue);
    const limit = order.most?.[tag] ?? Infinity;
    if (chosen.filter((one) => tagOf(one) === tag).length >= limit) return false;
    const spoken = chosen.filter((one) => one.who === clue.who).length;
    if (spoken >= (order.theme === 'luggage' ? 2 : 1)) return false;
    // Two clues about the same two sound like one said twice.
    const things = named(clue);
    return !chosen.some(
      (one) => things.length > 1 && named(one).length > 1 && samePair(named(one), things),
    );
  };
  const left = (clues: readonly Clue[]) => {
    let count = 0;
    for (let one = 0; one < all; one++) if (clues.every((clue) => keeps.get(clue)![one])) count++;
    return count;
  };
  const needless = (clues: readonly Clue[]) =>
    clues.filter((clue) => left(clues.filter((other) => other !== clue)) === 1);

  for (const group of order.must ?? []) {
    if (chosen.some((clue) => group.includes(tagOf(clue)))) {
      // Two groups that share a tag mean two clues of it.
      const same = order.must!.filter((other) => other.some((tag) => group.includes(tag))).length;
      if (same < 2) continue;
    }
    const clue = truths.find((one) => group.includes(tagOf(one)) && fits(one));
    if (!clue) return null;
    chosen.push(clue);
  }
  let open = left(chosen);
  for (const clue of truths) {
    if (open === 1) break;
    if (!fits(clue)) continue;
    const next = left([...chosen, clue]);
    if (next === open) continue;
    chosen.push(clue);
    open = next;
  }
  if (open !== 1) return null;
  for (const clue of shuffle(random, chosen))
    if (chosen.length > 1 && needless(chosen).includes(clue))
      chosen.splice(chosen.indexOf(clue), 1);
  const musts = (order.must ?? []).every((group) =>
    chosen.some((clue) => group.includes(tagOf(clue))),
  );
  if (!musts) return null;
  if (!order.spare)
    return inside(chosen.length, order.clues) ? { clues: chosen, extra: null } : null;
  if (!inside(chosen.length + 1, order.clues)) return null;
  // One more true clue; all the others must still be needed with it.
  const extra = truths.find((clue) => {
    if (chosen.includes(clue) || !fits(clue)) return false;
    const spare = needless([...chosen, clue]);
    return spare.length === 1 && spare[0] === clue;
  });
  return extra ? { clues: [...chosen, extra], extra } : null;
}

const samePair = (a: readonly Thing[], b: readonly Thing[]) =>
  a.length === b.length && a.every((thing) => b.includes(thing));

/**
 * The order the clues are read in: the way they are used, or, in a mixed riddle, one where the
 * first clue is no good to begin with.
 */
function listClues(
  random: Random,
  order: SeatOrder,
  clues: readonly Clue[],
  deduction: Deduction,
  setting: Setting,
): readonly Clue[] | null {
  if (order.mixed) {
    for (let attempt = 0; attempt < 12; attempt++) {
      const mixed = shuffle(random, clues);
      if (deduce(mixed, setting).steps[0]!.clue >= 1) return mixed;
    }
    return null;
  }
  if (order.spare) return shuffle(random, clues);
  const used = [...new Set(deduction.steps.map(({ clue }) => clue))];
  return [...used, ...clues.keys()]
    .filter((index, at, list) => list.indexOf(index) === at)
    .map((index) => clues[index]!);
}

// ---- The overtaking riddle ---------------------------------------------------------------------------------------

function overtakings(type: Overtaking['type'], size: number): readonly Overtaking[] {
  const from = (least: number, most: number) =>
    Array.from({ length: most - least + 1 }, (_, n) => least + n);
  switch (type) {
    case 'pass':
      return from(2, size - 1).map((place) => ({ type, place }));
    case 'passNextToLast':
      return [{ type }];
    case 'passMany':
      return from(3, size).map((place) => ({ type, from: place, count: 2 }));
    case 'passed':
      return from(1, size - 2).flatMap((place) => [
        { type, from: place, count: 1 } as const,
        { type, from: place, count: 2 } as const,
      ]);
    case 'before':
      return from(1, size - 1).flatMap((now) =>
        from(1, Math.min(2, size - now)).map((count) => ({ type, now, count }) as const),
      );
    case 'chase':
      // Forwards and back by the same number would end where it began, and need no thinking.
      return from(2, size).flatMap((place) =>
        from(1, Math.min(3, place - 1)).flatMap((up) =>
          from(1, Math.min(2, size - place + up))
            .filter((down) => down !== up)
            .map((down) => ({ type, from: place, up, down }) as const),
        ),
      );
  }
}

function makeYou(random: Random, { kind, size, asks }: YouOrder, slot: number): SeatRiddle {
  const ask = pick(
    random,
    asks.flatMap((type) => overtakings(type, size)),
  );
  const setting: Setting = { size, groups: [['you']] };
  const clues: readonly Clue[] = [{ kind: 'overtake', who: 'you', ask }];
  return {
    mode: 'seat',
    key: JSON.stringify(ask),
    slot,
    kind,
    theme: 'you',
    setting,
    clues,
    solution: { you: runRace(ask, size) - 1 },
    deduction: deduce(clues, setting),
    cars: [],
    waiting: ['you'],
    spare: null,
    fib: null,
  };
}

// ---- One passenger is mixed up --------------------------------------------------------------------------------------

const FIB_MENU: readonly Tag[] = ['at', 'notAt', 'close', 'beside'];

/** Every seating that keeps all the clues but one. */
export function nearlyKept(
  clues: readonly Clue[],
  setting: Setting,
): readonly { readonly seating: Seating; readonly broken: number }[] {
  return allSeatings(setting).flatMap((seating) => {
    const broken = clues.flatMap((clue, at) => (holds(clue, seating, setting) ? [] : [at]));
    return broken.length === 1 ? [{ seating, broken: broken[0]! }] : [];
  });
}

/** Two clues that cannot both be true: the way into the riddle. */
export function clash(
  clues: readonly Clue[],
  setting: Setting,
): readonly [first: number, second: number] | null {
  for (let a = 0; a < clues.length; a++)
    for (let b = a + 1; b < clues.length; b++)
      if (!solve([clues[a]!, clues[b]!], setting).length) return [a, b];
  return null;
}

/**
 * Everybody says one clue, and one of them is not true. Two of the clues can't both be right, so
 * all the others are; and only one of the two leaves everybody a seat.
 */
function makeFib(random: Random, { theme, size, kind }: FibOrder, slot: number): SeatRiddle {
  for (;;) {
    const setting = makeSetting(random, { theme, size, kind });
    const animals = setting.groups[0] as readonly Animal[];
    const menu = menuOf({ theme, menu: FIB_MENU }, setting);
    const solution = pick(random, allSeatings(setting));
    const speakers = shuffle(random, animals);
    const clues = speakers.map((who, at) =>
      pick(
        random,
        menu.filter((clue) => clue.who === who && holds(clue, solution, setting) === at > 0),
      ),
    );
    // One "not" at most, and the one who is mixed up says something plain.
    if (clues.filter((clue) => tagOf(clue) === 'notAt').length > (size > 3 ? 1 : 0)) continue;
    if (tagOf(clues[0]!) === 'notAt') continue;
    const ways = nearlyKept(clues, setting);
    if (ways.length !== 1 || !clash(clues, setting)?.includes(0)) continue;
    const told = shuffle(random, clues);
    const fib = told.indexOf(clues[0]!);
    const honest = told.filter((_, at) => at !== fib);
    const { steps, solved } = deduce(honest, setting);
    if (!solved) continue;
    return {
      mode: 'seat',
      key: JSON.stringify([kind, solution, clues.map((clue) => JSON.stringify(clue)).sort()]),
      slot,
      kind,
      theme,
      setting,
      clues: told,
      solution,
      // The steps count the clues as they are told, the mixed-up one included.
      deduction: {
        solved,
        steps: steps.map((step) => ({ ...step, clue: told.indexOf(honest[step.clue]!) })),
      },
      cars: [],
      waiting: waitingFor(random, animals, solution),
      spare: null,
      fib,
    };
  }
}

// ---- Puzzle squares ----------------------------------------------------------------------------------------------------

function makeSquare(random: Random, order: SquareOrder, slot: number): SquareRiddle {
  const { kind, most } = order;
  const free = kind === 'signs' || kind === 'middle';
  for (;;) {
    const crates = CRATES.map(() => randomInt(random, free ? 1 : 0, Math.min(9, most)));
    const numbers = squareOf(crates, kind === 'middle');
    const signs = SIGNS.map((sign) => numbers[sign]!);
    if (signs.some((sum) => sum > most || sum < 3)) continue;
    if (new Set(crates).size < 3 || new Set(signs).size < 3) continue;
    if (!free && Math.max(...signs) < most - 2) continue;
    const given = blanks(random, order, numbers);
    if (!given) continue;
    const ways = fillSquare(given).length;
    if (kind === 'signs' ? ways < 3 : ways !== 1) continue;
    return {
      mode: 'square',
      key: JSON.stringify([kind, given]),
      slot,
      kind,
      given,
      numbers,
      ways,
      like: null,
    };
  }
}

/** Takes numbers off the wagon, so that what is left leads to all the others. */
function blanks(
  random: Random,
  { kind, minus }: SquareOrder,
  numbers: readonly number[],
): Square | null {
  const keep = (fields: readonly number[]): Square =>
    numbers.map((one, at) => (fields.includes(at) ? one : null));
  if (kind === 'sums') return keep(CRATES);
  if (kind === 'signs' || kind === 'middle') return keep([...SIGNS, MIDDLE]);
  const given = keep(shuffle(random, FIELDS).slice(0, 4));
  const steps = squareSteps(given);
  const crates = CRATES.filter((at) => given[at] !== null).length;
  const back = takesAway(steps);
  return steps.length === 4 && crates >= 1 && crates < 4 && inside(back, minus ?? [0, 4])
    ? given
    : null;
}
export const takesAway = (steps: readonly SquareStep[]): number =>
  steps.filter(({ minus }) => minus).length;

// ---- A journey -----------------------------------------------------------------------------------------------------------

export interface Journey {
  readonly riddles: readonly Riddle[];
  /** For each riddle: null, or the place of the riddle it is the second chance for. */
  readonly comebackOf: readonly (number | null)[];
  /** The side the engine stands on. It is the front of the train, whichever side that is. */
  readonly engine: 'left' | 'right';
}

/** One riddle for an order that no riddle before it was. */
export function makeRiddle(
  random: Random,
  stage: ExpressStage,
  slot: number,
  used: readonly Riddle[] = [],
): Riddle {
  const order = stage.orders[slot]!;
  const taken = new Set(used.map(({ key }) => key));
  // The overtaking riddle has only a handful of questions; one may come back once all are used.
  for (let attempt = 0; ; attempt++) {
    const riddle =
      'theme' in order
        ? order.theme === 'you'
          ? makeYou(random, attempt < 20 ? order : { ...order, asks: ALL_ASKS[order.kind] }, slot)
          : order.kind === 'fib'
            ? makeFib(random, order as FibOrder, slot)
            : makeSeats(random, order as SeatOrder, slot)
        : makeSquare(random, order, slot);
    if (!taken.has(riddle.key)) return riddle;
  }
}
const ALL_ASKS: Readonly<Record<YouOrder['kind'], YouOrder['asks']>> = {
  race: ['pass', 'passMany', 'passed', 'passNextToLast'],
  chase: ['chase', 'before'],
};

export function createJourney(stage: ExpressStage, random: Random = Math.random): Journey {
  const riddles: Riddle[] = [];
  stage.orders.forEach((order, slot) => {
    const before = riddles.at(-1);
    if ('again' in order && order.again && before?.mode === 'square')
      riddles.push({ ...before, key: `${before.key} again`, slot, like: riddles.length - 1 });
    else riddles.push(makeRiddle(random, stage, slot, riddles));
  });
  return {
    riddles,
    comebackOf: riddles.map(() => null),
    engine: stage.turns && random() < 0.5 ? 'right' : 'left',
  };
}

/** A journey stops at most this many times more for a second chance. */
export const MAX_COMEBACKS = 2;

/**
 * The journey after riddle `index` took more than one try: another riddle of the same kind waits
 * at an extra station just before the last stop. The last stop itself, a second chance and a
 * riddle past the limit get none.
 */
export function withComeback(
  stage: ExpressStage,
  journey: Journey,
  index: number,
  random: Random = Math.random,
): Journey {
  const { riddles, comebackOf } = journey;
  const last = riddles.length - 1;
  if (
    index < 0 ||
    index >= last ||
    comebackOf[index] !== null ||
    comebackOf.includes(index) ||
    comebackOf.filter((of) => of !== null).length >= MAX_COMEBACKS
  )
    return journey;
  const riddle = makeRiddle(random, stage, riddles[index]!.slot, riddles);
  // The last stop may be about the wagon before it, which keeps its place in the list.
  return {
    ...journey,
    riddles: [...riddles.slice(0, last), riddle, riddles[last]!],
    comebackOf: [...comebackOf.slice(0, last), index, comebackOf[last]!],
  };
}

/** Whether a riddle is sound; the specs ask this of thousands. */
export function isSound(riddle: SeatRiddle): boolean {
  const { clues, setting, solution, spare, fib, deduction } = riddle;
  const same = (one: Seating) =>
    setting.groups.flat().every((thing) => one[thing] === solution[thing]);
  if (fib !== null) {
    const ways = nearlyKept(clues, setting);
    return (
      deduction.solved &&
      ways.length === 1 &&
      ways[0]!.broken === fib &&
      same(ways[0]!.seating) &&
      !solve(clues, setting).length &&
      !!clash(clues, setting)?.includes(fib)
    );
  }
  const right = allSeatings(setting).filter((one) =>
    clues.every((clue) => holds(clue, one, setting)),
  );
  const extra = superfluous(clues, setting);
  return (
    deduction.solved &&
    right.length === 1 &&
    same(right[0]!) &&
    (spare === null ? extra.length === 0 : extra.length === 1 && extra[0] === spare)
  );
}
