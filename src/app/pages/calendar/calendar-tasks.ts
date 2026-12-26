import { stagesFrom } from '../../core/level-cards';
import type { MessageKey } from '../../core/messages';
import { pick, type Random, randomInt, shuffle } from '../../core/random';
import {
  addDays,
  type CalendarDate,
  daysInMonth,
  exists,
  isLeapYear,
  lastWeekday,
  type Month,
  MONTHS,
  monthsOf,
  neverExists,
  nextMonth,
  nthWeekday,
  sameDate,
  type Season,
  SEASONS,
  seasonOf,
  shiftMonth,
  shiftSeason,
  shiftWeekday,
  type Weekday,
  WEEKDAYS,
  weekdayOf,
} from './calendar-dates';
import { calendarLevels } from './calendar-levels';

/**
 * Whatever a child can tap: a weekday, a month, a door, a number of nights or days, a season, or
 * the place of a month in the year.
 */
export type Answer =
  | `w${number}`
  | `m${number}`
  | `d${number}-${number}-${number}`
  | `n${number}`
  | `p${number}`
  | `s-${Season}`;

export const weekdayAnswer = (weekday: Weekday): Answer => `w${weekday}`;
export const monthAnswer = (month: Month): Answer => `m${month}`;
export const dateAnswer = ({ year, month, day }: CalendarDate): Answer =>
  `d${year}-${month}-${day}`;
export const numberAnswer = (n: number): Answer => `n${n}`;
export const placeAnswer = (n: number): Answer => `p${n}`;
export const seasonAnswer = (season: Season): Answer => `s-${season}`;

/** What an answer stands for, for whoever has to write it or look it up. */
export type Meaning =
  | { readonly is: 'weekday'; readonly weekday: Weekday }
  | { readonly is: 'month'; readonly month: Month }
  | { readonly is: 'date'; readonly date: CalendarDate }
  | { readonly is: 'number' | 'place'; readonly n: number }
  | { readonly is: 'season'; readonly season: Season };
export function meaningOf(answer: Answer): Meaning {
  const rest = answer.slice(1);
  switch (answer[0]) {
    case 'w':
      return { is: 'weekday', weekday: Number(rest) as Weekday };
    case 'm':
      return { is: 'month', month: Number(rest) as Month };
    case 'd': {
      const [year, month, day] = rest.split('-').map(Number);
      return { is: 'date', date: { year: year!, month: month as Month, day: day! } };
    }
    case 's':
      return { is: 'season', season: rest.slice(1) as Season };
    default:
      return { is: answer[0] === 'p' ? 'place' : 'number', n: Number(rest) };
  }
}

export type TaskKind =
  /** Yesterday, today, tomorrow; `nearBack` tells tomorrow and asks for today. */
  | 'near'
  | 'nearBack'
  /** In 3 days, 3 days ago, and more than once round the week. */
  | 'days'
  | 'weeks'
  /** The month after April, two months before June; a window whose sign is gone. */
  | 'next'
  | 'sign'
  /** The 3rd month; which place May has. */
  | 'nth'
  | 'place'
  /** All three windows of a season; the season after autumn; the season of July. */
  | 'three'
  | 'seasonNext'
  | 'seasonIn'
  /** How many days April has; a month with 30 (or 31) days; the shortest month. */
  | 'long'
  | 'withDays'
  | 'shortest'
  /** The door for a date; its weekday. */
  | 'door'
  | 'weekday'
  /** The 2nd Tuesday, the last Friday; a week after the 9th. */
  | 'nthDay'
  | 'lastDay'
  | 'weekLater'
  /** Nights from one date to another; the door so many days on. */
  | 'sleeps'
  | 'after'
  /** The same over the end of a month; and which date it is, with only the first page open. */
  | 'over'
  | 'overSleeps'
  | 'overDate'
  /** The one date that is in no calendar; the last day of a month. */
  | 'fake'
  | 'monthEnd'
  /** 5/11: the window of its month; the date in words; a date in words, and its numbers. */
  | 'digitMonth'
  | 'digitDate'
  | 'inDigits'
  /** Birthdays in the order of the year; the next one after today. */
  | 'row'
  | 'soon'
  /** Every Wednesday; how many there are; every 3 days from a door on. */
  | 'every'
  | 'howMany'
  | 'rhythm'
  /** No weekdays on top, but one door's is told: another door's, or a door for a weekday. */
  | 'named'
  | 'column'
  /** Which month a page without a name is; the weekday the next month begins on. */
  | 'lostPage'
  | 'startsOn'
  /** The one door two clues agree on. */
  | 'secret';

/** The second clue of a secret day; the first is always its weekday. */
export type Clue = 'between' | 'ends' | 'twins' | 'even' | 'odd';

/** The scene a question is asked in: the wheel of the week, the house, or one month's page. */
export type Board = 'wheel' | 'house' | 'page';
/** What is tapped: places in the scene, or cards beside it. */
export type Tap = 'wheel' | 'windows' | 'heads' | 'doors' | 'cards';

export const VISITORS = ['mole', 'badger', 'robin', 'snail', 'bee', 'toad'] as const;
export type Visitor = (typeof VISITORS)[number];

/** A day a child has put in for themselves. */
export interface OwnDay {
  readonly kind: 'birthday' | 'family';
  readonly month: Month;
  readonly day: number;
}

/** The numbers and names a question is made with; each language builds its own sentence. */
export interface Said {
  readonly weekday?: Weekday;
  readonly month?: Month;
  readonly season?: Season;
  readonly date?: CalendarDate;
  readonly to?: CalendarDate;
  readonly n?: number;
  readonly nth?: number;
  /** A second weekday, for a question that tells one and asks for another. */
  readonly other?: Weekday;
  /** So many doors are wanted. */
  readonly times?: number;
  readonly clue?: Clue;
}

/** One stop on the way to the answer, shown once it is found: a place and what is counted there. */
export interface Hop {
  readonly at: Answer;
  readonly n: number | null;
}

/** The page of a month; `turn` shows the end of it and the beginning of the next one. */
export interface Page {
  readonly year: number;
  readonly month: Month;
  readonly turn: boolean;
  /** Doors whose number is snowed over. */
  readonly blank: readonly Answer[];
  /** The weekdays on top are what is tapped: they need the room for a finger. */
  readonly tall?: boolean;
  /** The month's name is gone from the sign: the season and the doors have to tell it. */
  readonly nameless?: boolean;
  /** The weekdays on top are gone. */
  readonly headless?: boolean;
}

export interface Task {
  readonly kind: TaskKind;
  /** What is asked, in a word: no two of a round share it. */
  readonly key: string;
  readonly board: Board;
  readonly tap: Tap;
  /** Every right answer. */
  readonly right: readonly Answer[];
  /** All of `right` are wanted, one after the other. */
  readonly all: boolean;
  /** `right` has to be tapped in exactly this order. */
  readonly inRow: boolean;
  /** Whose birthday each card is. */
  readonly who: readonly Visitor[];
  /** The cards to choose from, in the order they lie; empty when the scene is tapped. */
  readonly cards: readonly Answer[];
  readonly said: Said;
  /** Back in time instead of on. */
  readonly back: boolean;
  /** Whose collection the surprise comes from. */
  readonly month: Month;
  readonly visitor: Visitor;
  /** The wheel's golden frame. */
  readonly today: Weekday | null;
  /** Windows without a name sign. */
  readonly unsigned: readonly Month[];
  /** The window the question is about. */
  readonly asked: Month | null;
  readonly page: Page | null;
  /** The door the counting starts at (a pillow) and the one it goes to (a present). */
  readonly start: CalendarDate | null;
  readonly end: CalendarDate | null;
  readonly hops: readonly Hop[];
  /** The child's own birthday or family day. */
  readonly own: OwnDay['kind'] | null;
  /** Its place in the programme, for a second chance of the same kind. */
  readonly slot: number;
}

/** What one visitor of a level asks about. */
export interface Order {
  readonly kind: TaskKind;
  /** Days, months or weeks on (or back), or the place in a row. */
  readonly n?: readonly [number, number];
  readonly back?: boolean;
  /** Over the end of the year, where the ring closes. */
  readonly wrap?: boolean;
  /** Share of the doors without a number. */
  readonly blank?: number;
  /** How many days the month asked about has, or has to have. */
  readonly days?: 28 | 30 | 31;
  /** This one may be about the child's own day. */
  readonly own?: boolean;
  /** So many doors, or birthdays, one after the other. */
  readonly times?: number;
  /** Two of the birthdays, or of the months to choose from, lie close together. */
  readonly close?: boolean;
  readonly clue?: Clue;
  /** What a second chance asks instead, where this one has only one question to ask. */
  readonly again?: Order;
}

export interface CalendarStage {
  readonly stage: number;
  readonly group: MessageKey;
  readonly example: string;
  readonly orders: readonly Order[];
  readonly masteryStars: number;
}

const level = (
  stage: number,
  orders: readonly Order[],
  masteryStars = 2,
): Omit<CalendarStage, 'group' | 'example'> => ({
  stage,
  orders,
  masteryStars,
});

/** Every level's visitors; the last question of a round opens the feast. */
export const calendarStages = stagesFrom<CalendarStage>(calendarLevels, [
  level(1, [
    { kind: 'near', n: [1, 1] },
    { kind: 'near', n: [1, 1], back: true },
    { kind: 'near', n: [1, 1], wrap: true, again: { kind: 'near', n: [1, 1] } },
    { kind: 'near', n: [2, 2] },
    { kind: 'near', n: [2, 2], back: true },
    { kind: 'nearBack', n: [1, 1] },
    { kind: 'nearBack', n: [1, 1], back: true },
  ]),
  level(2, [
    { kind: 'days', n: [2, 3] },
    { kind: 'days', n: [3, 4] },
    { kind: 'days', n: [2, 3], back: true },
    { kind: 'days', n: [4, 5] },
    { kind: 'days', n: [3, 5], back: true },
    { kind: 'days', n: [5, 6] },
    { kind: 'days', n: [5, 6], back: true },
  ]),
  level(3, [
    { kind: 'weeks', n: [7, 7] },
    { kind: 'weeks', n: [8, 8] },
    { kind: 'weeks', n: [9, 10] },
    { kind: 'weeks', n: [9, 12] },
    { kind: 'weeks', n: [14, 14] },
    { kind: 'weeks', n: [11, 13] },
    { kind: 'weeks', n: [15, 20] },
  ]),
  level(4, [
    { kind: 'next', n: [1, 1] },
    { kind: 'next', n: [1, 1], back: true },
    { kind: 'sign' },
    { kind: 'next', n: [1, 1], wrap: true, again: { kind: 'next', n: [2, 3], wrap: true } },
    { kind: 'next', n: [2, 2] },
    { kind: 'sign' },
    { kind: 'next', n: [2, 3], wrap: true },
  ]),
  level(5, [
    { kind: 'nth', n: [2, 4] },
    { kind: 'nth', n: [5, 7] },
    { kind: 'nth', n: [12, 12], again: { kind: 'nth', n: [8, 11] } },
    { kind: 'place', n: [3, 6] },
    { kind: 'nth', n: [8, 11] },
    { kind: 'place', n: [6, 9] },
    { kind: 'place', n: [8, 11] },
  ]),
  level(6, [
    { kind: 'seasonIn' },
    { kind: 'three' },
    { kind: 'seasonNext' },
    { kind: 'three', again: { kind: 'seasonNext' } },
    { kind: 'seasonIn' },
    { kind: 'seasonNext', back: true },
    { kind: 'three', wrap: true },
  ]),
  level(7, [
    { kind: 'long', days: 31 },
    { kind: 'long', days: 30 },
    { kind: 'shortest', again: { kind: 'long', days: 28 } },
    { kind: 'withDays', days: 30, again: { kind: 'long', days: 30 } },
    { kind: 'long', days: 30 },
    { kind: 'long', days: 31 },
    { kind: 'withDays', days: 31 },
  ]),
  level(8, [
    { kind: 'door', blank: 0 },
    { kind: 'door', blank: 0.3 },
    { kind: 'door', blank: 0.45, own: true },
    { kind: 'door', blank: 0.55 },
    { kind: 'door', blank: 0.6 },
    { kind: 'door', blank: 0.68 },
    { kind: 'door', blank: 0.75 },
  ]),
  level(9, [
    { kind: 'weekday', blank: 0 },
    { kind: 'weekday', blank: 0 },
    { kind: 'weekday', blank: 0.3, own: true },
    { kind: 'weekday', blank: 0.45 },
    { kind: 'weekday', blank: 0.55 },
    { kind: 'weekday', blank: 0.6 },
    { kind: 'weekday', blank: 0.7 },
  ]),
  level(10, [
    { kind: 'nthDay', n: [1, 1] },
    { kind: 'nthDay', n: [2, 2] },
    { kind: 'weekLater', n: [1, 1] },
    { kind: 'nthDay', n: [3, 4] },
    { kind: 'lastDay' },
    { kind: 'weekLater', n: [1, 2], back: true },
    { kind: 'weekLater', n: [2, 3] },
  ]),
  level(11, [
    { kind: 'after', n: [2, 4] },
    { kind: 'sleeps', n: [2, 4] },
    { kind: 'sleeps', n: [4, 6] },
    { kind: 'after', n: [4, 6], back: true },
    { kind: 'sleeps', n: [7, 9] },
    { kind: 'after', n: [6, 9] },
    { kind: 'sleeps', n: [9, 12] },
  ]),
  level(12, [
    { kind: 'over', n: [2, 4] },
    { kind: 'over', n: [4, 6] },
    { kind: 'overSleeps', n: [3, 5] },
    { kind: 'overDate', n: [2, 4] },
    { kind: 'over', n: [4, 7], back: true },
    { kind: 'overSleeps', n: [5, 8] },
    { kind: 'overDate', n: [4, 7] },
  ]),
  level(13, [
    { kind: 'fake', days: 30 },
    { kind: 'monthEnd', days: 31 },
    { kind: 'fake', days: 30 },
    { kind: 'monthEnd', days: 30 },
    { kind: 'fake', days: 28 },
    { kind: 'monthEnd', days: 30 },
    { kind: 'fake', days: 30 },
  ]),
  level(
    14,
    [
      { kind: 'weeks', n: [8, 13] },
      { kind: 'secret', clue: 'ends' },
      { kind: 'nthDay', n: [2, 4] },
      { kind: 'sleeps', n: [4, 9] },
      { kind: 'fake', days: 30 },
      { kind: 'weekday', blank: 0.6 },
      { kind: 'over', n: [4, 7] },
    ],
    3,
  ),
  level(15, [
    { kind: 'digitMonth', n: [2, 6] },
    { kind: 'digitDate', n: [13, 28] },
    { kind: 'digitMonth', n: [6, 12] },
    { kind: 'digitDate', n: [1, 12] },
    { kind: 'inDigits', n: [1, 12] },
    { kind: 'digitMonth', n: [9, 12] },
    { kind: 'inDigits', n: [1, 12] },
  ]),
  level(16, [
    { kind: 'row', times: 3 },
    { kind: 'soon' },
    { kind: 'row', times: 3, close: true },
    { kind: 'row', times: 4 },
    { kind: 'soon' },
    { kind: 'soon', wrap: true },
    { kind: 'row', times: 4, close: true },
  ]),
  level(17, [
    { kind: 'every', blank: 0 },
    { kind: 'howMany' },
    { kind: 'rhythm', n: [2, 3], times: 3 },
    { kind: 'every', blank: 0.6 },
    { kind: 'rhythm', n: [4, 6], times: 3 },
    { kind: 'howMany' },
    { kind: 'rhythm', n: [3, 4], times: 3, wrap: true },
  ]),
  level(18, [
    { kind: 'named', n: [1, 2] },
    { kind: 'named', n: [3, 5] },
    { kind: 'column' },
    { kind: 'named', n: [2, 4], back: true },
    { kind: 'named', n: [7, 9] },
    { kind: 'column' },
    { kind: 'named', n: [10, 13] },
  ]),
  level(19, [
    { kind: 'lostPage' },
    { kind: 'startsOn' },
    { kind: 'lostPage', close: true },
    { kind: 'lostPage', close: true },
    { kind: 'startsOn' },
    { kind: 'startsOn' },
    { kind: 'lostPage', close: true },
  ]),
  level(20, [
    { kind: 'secret', clue: 'between' },
    { kind: 'secret', clue: 'ends' },
    { kind: 'secret', clue: 'twins', again: { kind: 'secret', clue: 'ends' } },
    { kind: 'secret', clue: 'even' },
    { kind: 'secret', clue: 'between' },
    { kind: 'secret', clue: 'odd' },
    { kind: 'secret', clue: 'ends' },
  ]),
]);

export function calendarStage(id: string | null | undefined): CalendarStage | null {
  return calendarStages.find(({ stage }) => id === `calendar-${stage}`) ?? null;
}
/** Which level it is when they are counted through, from 1. */
export const calendarPosition = (stage: CalendarStage): number => calendarStages.indexOf(stage) + 1;

// ---- Making one question -----------------------------------------------------------------------

type Draft = Omit<Task, 'key' | 'visitor' | 'slot' | 'own' | 'month'> & {
  readonly month?: Month;
  readonly own?: OwnDay['kind'];
};

const base = {
  all: false,
  inRow: false,
  who: [],
  cards: [],
  back: false,
  today: null,
  unsigned: [],
  asked: null,
  page: null,
  start: null,
  end: null,
  hops: [],
} as const;

const between = (random: Random, [least, most]: readonly [number, number]) =>
  randomInt(random, least, most);

/** Four cards at most: the right one, then the slips that come first, all different. */
function cardsOf(random: Random, right: Answer, slips: readonly Answer[], count = 4): Answer[] {
  const others = [...new Set(slips)].filter((slip) => slip !== right).slice(0, count - 1);
  return shuffle(random, [right, ...others]);
}
const inOrder = (cards: readonly Answer[]): Answer[] =>
  [...cards].sort((a, b) => Number(a.slice(1)) - Number(b.slice(1)));

const anyYear = (random: Random) => randomInt(random, 2001, 2040);
const allDays = (year: number, month: Month): CalendarDate[] =>
  Array.from({ length: daysInMonth(year, month) }, (_, at) => ({ year, month, day: at + 1 }));

/** A page with some doors snowed over: never the first, and one number stays in every week. */
function pageOf(
  random: Random,
  year: number,
  month: Month,
  share = 0,
  target?: CalendarDate,
): Page {
  const days = allDays(year, month);
  const row = (date: CalendarDate) =>
    Math.floor((date.day - 1 + weekdayOf({ year, month, day: 1 }) - 1) / 7);
  const kept = new Set<number>([1]);
  for (let week = 0; week <= row(days.at(-1)!); week++) {
    const own = days.filter((date) => row(date) === week);
    if (own.some(({ day }) => kept.has(day))) continue;
    const others = own.filter((date) => !target || !sameDate(date, target));
    // A week with nobody but the wanted day has to show it.
    kept.add(pick(random, others.length ? others : own).day);
  }
  const want = Math.round(days.length * share);
  const hidden = shuffle(
    random,
    days.filter(({ day }) => !kept.has(day)),
  );
  const first = target && share > 0 && !kept.has(target.day) ? [target] : [];
  const blank = [...first, ...hidden.filter((date) => !target || !sameDate(date, target))].slice(
    0,
    want,
  );
  return { year, month, turn: false, blank: blank.map(dateAnswer) };
}

/** Counting on from a door: 1, 2, 3 … on the doors that follow. */
const steps = (from: CalendarDate, days: number): Hop[] =>
  Array.from({ length: Math.abs(days) }, (_, at) => ({
    at: dateAnswer(addDays(from, Math.sign(days) * (at + 1))),
    n: at + 1,
  }));

/** Round the wheel: whole weeks land on the same day again, then single days. */
function round(today: Weekday, days: number): Hop[] {
  const whole = Math.floor(Math.abs(days) / 7) * 7;
  const rest = Math.abs(days) - whole;
  const weeks: Hop[] = Array.from({ length: whole / 7 }, () => ({
    at: weekdayAnswer(today),
    n: 0,
  })).map((hop, at) => ({ ...hop, n: (at + 1) * 7 }));
  const singles = Array.from({ length: rest }, (_, at) => ({
    at: weekdayAnswer(shiftWeekday(today, Math.sign(days) * (at + 1))),
    n: whole + at + 1,
  }));
  // Two weeks land twice on one door, so only the last of them is shown.
  return [...weeks.slice(-1), ...singles];
}

type Maker = (random: Random, order: Order, own: OwnDay | null) => Draft;

const wheel = (random: Random, order: Order): Draft => {
  const n = between(random, order.n!) * (order.back ? -1 : 1);
  // Over the weekend, where the ring closes: from Sunday on, or from Monday back.
  // The first questions leave that one to the order that is about it.
  const plain = order.kind === 'near' && n === 1 ? WEEKDAYS.slice(0, 6) : WEEKDAYS;
  const today = order.wrap ? 7 : pick(random, plain);
  return {
    ...base,
    kind: order.kind,
    board: 'wheel',
    tap: 'wheel',
    right: [weekdayAnswer(shiftWeekday(today, n))],
    said: { weekday: today, n: Math.abs(n) },
    back: n < 0,
    today,
    hops: round(today, n),
  };
};

/** The windows whose signs are gone: the ones asked for and a few more, never `keep`. */
function lostSigns(random: Random, gone: readonly Month[], keep: readonly Month[], more: number) {
  const others = shuffle(
    random,
    MONTHS.filter((month) => !gone.includes(month) && !keep.includes(month)),
  );
  return [...gone, ...others.slice(0, more)].sort((a, b) => a - b);
}

const MAKERS: Readonly<Record<TaskKind, Maker>> = {
  near: wheel,
  days: wheel,
  weeks: wheel,
  nearBack: (random, order) => {
    const by = between(random, order.n!) * (order.back ? -1 : 1);
    const today = pick(random, WEEKDAYS);
    const told = shiftWeekday(today, by);
    return {
      ...base,
      kind: 'nearBack',
      board: 'wheel',
      tap: 'wheel',
      right: [weekdayAnswer(today)],
      said: { weekday: told, n: Math.abs(by) },
      back: by < 0,
      hops: [{ at: weekdayAnswer(told), n: null }],
    };
  },

  next: (random, order) => {
    const n = between(random, order.n!);
    const by = order.back ? -n : n;
    const from = pick(
      random,
      MONTHS.filter((month) => {
        const plain = month + by;
        return !!order.wrap === (plain < 1 || plain > 12);
      }),
    );
    const to = shiftMonth(from, by);
    const way = Array.from({ length: n }, (_, at) => shiftMonth(from, Math.sign(by) * (at + 1)));
    return {
      ...base,
      kind: 'next',
      board: 'house',
      tap: 'windows',
      right: [monthAnswer(to)],
      said: { month: from, n },
      back: by < 0,
      month: to,
      unsigned: lostSigns(random, way, [from], 3),
      hops: way.map((month, at) => ({ at: monthAnswer(month), n: at + 1 })),
    };
  },
  sign: (random) => {
    const month = randomInt(random, 2, 11) as Month;
    const [before, after] = [shiftMonth(month, -1), shiftMonth(month, 1)];
    const beyond = [shiftMonth(month, 2), shiftMonth(month, -2)];
    // One neighbour keeps its sign; the other is a card, for the slip of going the wrong way.
    const [seen, lost] = random() < 0.5 ? [before, after] : [after, before];
    return {
      ...base,
      kind: 'sign',
      board: 'house',
      tap: 'cards',
      right: [monthAnswer(month)],
      cards: cardsOf(random, monthAnswer(month), [lost, ...beyond].map(monthAnswer)),
      said: {},
      month,
      asked: month,
      unsigned: lostSigns(random, [month, lost, ...beyond], [seen], 1),
      hops: [{ at: monthAnswer(seen), n: null }],
    };
  },
  nth: (random, order) => {
    const nth = between(random, order.n!) as Month;
    return {
      ...base,
      kind: 'nth',
      board: 'house',
      tap: 'windows',
      right: [monthAnswer(nth)],
      said: { nth },
      month: nth,
      hops: MONTHS.slice(0, nth).map((month) => ({ at: monthAnswer(month), n: month })),
    };
  },
  place: (random, order) => {
    const month = between(random, order.n!) as Month;
    const near = [month - 1, month + 1, month + 2, month - 2].filter((n) => n >= 1 && n <= 12);
    return {
      ...base,
      kind: 'place',
      board: 'house',
      tap: 'cards',
      right: [placeAnswer(month)],
      cards: inOrder(cardsOf(random, placeAnswer(month), near.map(placeAnswer))),
      said: { month },
      month,
      asked: month,
      hops: MONTHS.slice(0, month).map((one) => ({ at: monthAnswer(one), n: one })),
    };
  },
  three: (random, order) => {
    // Winter is the one whose months lie at both ends of the house.
    const season = order.wrap ? 'winter' : pick(random, ['spring', 'summer', 'autumn'] as const);
    const right = monthsOf(season).map(monthAnswer);
    return {
      ...base,
      kind: 'three',
      board: 'house',
      tap: 'windows',
      right,
      all: true,
      said: { season },
      month: pick(random, monthsOf(season)),
      hops: right.map((at) => ({ at, n: null })),
    };
  },
  seasonNext: (random, order) => {
    const from = pick(random, SEASONS);
    const to = shiftSeason(from, order.back ? -1 : 1);
    return {
      ...base,
      kind: 'seasonNext',
      board: 'house',
      tap: 'cards',
      right: [seasonAnswer(to)],
      cards: SEASONS.map(seasonAnswer),
      said: { season: from },
      back: !!order.back,
      month: pick(random, monthsOf(to)),
      hops: monthsOf(to).map((month) => ({ at: monthAnswer(month), n: null })),
    };
  },
  seasonIn: (random) => {
    // Only months that lie in one season from their first day to their last.
    const month = pick(random, [1, 2, 4, 5, 7, 8, 10, 11] as const);
    return {
      ...base,
      kind: 'seasonIn',
      board: 'house',
      tap: 'cards',
      right: [seasonAnswer(seasonOf(month))],
      cards: SEASONS.map(seasonAnswer),
      said: { month },
      month,
      asked: month,
    };
  },

  long: (random, order) => {
    const month = pick(
      random,
      MONTHS.filter((one) => (one === 2 ? 28 : daysInMonth(2001, one)) === order.days),
    );
    return {
      ...base,
      kind: 'long',
      board: 'house',
      tap: 'cards',
      right: [numberAnswer(order.days!)],
      cards: [28, 30, 31].map(numberAnswer),
      said: { month },
      month,
      asked: month,
    };
  },
  withDays: (random, order) => {
    const right = MONTHS.filter((month) => month !== 2 && daysInMonth(2001, month) === order.days);
    return {
      ...base,
      kind: 'withDays',
      board: 'house',
      tap: 'windows',
      right: right.map(monthAnswer),
      said: { n: order.days! },
      month: pick(random, right),
    };
  },
  shortest: () => ({
    ...base,
    kind: 'shortest',
    board: 'house',
    tap: 'windows',
    right: [monthAnswer(2)],
    said: {},
    month: 2,
  }),

  door: (random, order, own) => {
    const date = own ? ownDate(random, own) : anyDate(random, 8);
    return {
      ...base,
      kind: 'door',
      board: 'page',
      tap: 'doors',
      right: [dateAnswer(date)],
      said: { date },
      month: date.month,
      page: pageOf(random, date.year, date.month, order.blank, date),
      own: own?.kind,
    };
  },
  weekday: (random, order, own) => {
    const date = own ? ownDate(random, own) : anyDate(random, 1);
    const above: Hop[] = [];
    for (let day = date.day; day >= 1; day -= 7)
      above.push({ at: dateAnswer({ ...date, day }), n: null });
    return {
      ...base,
      kind: 'weekday',
      board: 'page',
      tap: 'heads',
      right: [weekdayAnswer(weekdayOf(date))],
      said: { date },
      month: date.month,
      page: { ...pageOf(random, date.year, date.month, order.blank, date), tall: true },
      end: date,
      hops: above,
      own: own?.kind,
    };
  },

  nthDay: (random, order) => {
    const nth = between(random, order.n!);
    const year = anyYear(random);
    const month = pick(random, MONTHS);
    const first = weekdayOf({ year, month, day: 1 });
    // Mostly weekdays that the first row does not have yet, where counting rows goes wrong.
    const missing = WEEKDAYS.filter((one) => one < first);
    const weekday =
      missing.length && random() < 0.7 ? pick(random, missing) : pick(random, WEEKDAYS);
    const date = nthWeekday(year, month, weekday, nth)!;
    return {
      ...base,
      kind: 'nthDay',
      board: 'page',
      tap: 'doors',
      right: [dateAnswer(date)],
      said: { weekday, nth },
      month,
      page: pageOf(random, year, month),
      hops: Array.from({ length: nth }, (_, at) => ({
        at: dateAnswer(nthWeekday(year, month, weekday, at + 1)!),
        n: at + 1,
      })),
    };
  },
  lastDay: (random) => {
    const year = anyYear(random);
    const month = pick(random, MONTHS);
    const weekday = pick(random, WEEKDAYS);
    const date = lastWeekday(year, month, weekday);
    return {
      ...base,
      kind: 'lastDay',
      board: 'page',
      tap: 'doors',
      right: [dateAnswer(date)],
      said: { weekday },
      month,
      page: pageOf(random, year, month),
    };
  },
  weekLater: (random, order) => {
    const n = between(random, order.n!);
    const by = order.back ? -n : n;
    const start = within(random, by * 7);
    const to = addDays(start, by * 7);
    return {
      ...base,
      kind: 'weekLater',
      board: 'page',
      tap: 'doors',
      right: [dateAnswer(to)],
      said: { date: start, n },
      back: by < 0,
      month: to.month,
      page: pageOf(random, start.year, start.month),
      start,
      hops: Array.from({ length: n }, (_, at) => ({
        at: dateAnswer(addDays(start, Math.sign(by) * 7 * (at + 1))),
        n: (at + 1) * 7,
      })),
    };
  },

  after: (random, order) => {
    const n = between(random, order.n!);
    const by = order.back ? -n : n;
    const start = within(random, by);
    const to = addDays(start, by);
    return {
      ...base,
      kind: 'after',
      board: 'page',
      tap: 'doors',
      right: [dateAnswer(to)],
      said: { date: start, n },
      back: by < 0,
      month: to.month,
      page: pageOf(random, start.year, start.month),
      start,
      hops: steps(start, by),
    };
  },
  sleeps: (random, order) => {
    const n = between(random, order.n!);
    const start = within(random, n);
    return nights(random, 'sleeps', start, n, pageOf(random, start.year, start.month));
  },

  over: (random, order) => {
    const n = between(random, order.n!);
    const { page, last } = turningPage(random);
    // Forwards from the end of one month, or back from the beginning of the next.
    const start = order.back
      ? addDays(last, randomInt(random, 1, n - 1))
      : addDays(last, -randomInt(random, 0, n - 2));
    const by = order.back ? -n : n;
    const to = addDays(start, by);
    return {
      ...base,
      kind: 'over',
      board: 'page',
      tap: 'doors',
      right: [dateAnswer(to)],
      said: { date: start, n },
      back: by < 0,
      month: to.month,
      page,
      start,
      hops: steps(start, by),
    };
  },
  overSleeps: (random, order) => {
    const n = between(random, order.n!);
    const { page, last } = turningPage(random);
    const start = addDays(last, -randomInt(random, 1, n - 2));
    return nights(random, 'overSleeps', start, n, page);
  },
  overDate: (random, order) => {
    const n = between(random, order.n!);
    const { page, last } = turningPage(random);
    const start = addDays(last, -randomInt(random, 0, n - 2));
    const to = addDays(start, n);
    // Counting on past the end of the month, or as if it had one day more or less.
    const beyond: CalendarDate = { ...start, day: start.day + n };
    const slips = [beyond, addDays(to, -1), addDays(to, 1), addDays(to, 2)].filter(
      ({ day, month }) => day >= 1 && (month === to.month || month === start.month),
    );
    return {
      ...base,
      kind: 'overDate',
      board: 'page',
      tap: 'cards',
      right: [dateAnswer(to)],
      cards: cardsOf(random, dateAnswer(to), slips.map(dateAnswer)),
      said: { date: start, n },
      month: to.month,
      page: { ...page, turn: false },
      start,
      hops: steps(start, n),
    };
  },

  fake: (random, order) => {
    // A year without a 29th of February, though nobody asks for that one.
    const year = commonYear(random);
    const month = order.days === 28 ? 2 : pick(random, [4, 6, 9, 11] as const);
    const day = order.days === 28 ? pick(random, [30, 31]) : 31;
    const wrong = dateAnswer({ year, month, day });
    // True ones that look as strange: the 31st twice running, the 30th of a month that has it.
    const others = shuffle(random, [
      ...([1, 3, 5, 7, 8, 10, 12] as const).map((one) => ({ year, month: one, day: 31 })),
      ...([4, 6, 9, 11] as const)
        .filter((one) => one !== month)
        .map((one) => ({ year, month: one, day: 30 })),
      ...(month === 2 ? [] : [{ year, month: 2 as Month, day: 28 }]),
    ]);
    const long = others.find((date) => date.day === 31)!;
    const slips = [long, ...others.filter((date) => date.month !== long.month)].map(dateAnswer);
    return {
      ...base,
      kind: 'fake',
      board: 'house',
      tap: 'cards',
      right: [wrong],
      cards: cardsOf(random, wrong, slips),
      said: {},
      month,
    };
  },
  monthEnd: (random, order) => {
    const year = commonYear(random);
    const month = pick(
      random,
      MONTHS.filter((one) => one !== 2 && daysInMonth(year, one) === order.days),
    );
    const at = (day: number): Answer => dateAnswer({ year, month, day });
    return {
      ...base,
      kind: 'monthEnd',
      board: 'house',
      tap: 'cards',
      right: [at(order.days!)],
      cards: inDays([at(28), at(30), at(31), at(order.days === 31 ? 32 : 29)]),
      said: { month },
      month,
      asked: month,
    };
  },

  digitMonth: (random, order) => {
    const year = commonYear(random);
    const month = between(random, order.n!) as Month;
    // The day could be a month as well: that is the slip.
    const day = pick(
      random,
      MONTHS.filter((one) => one !== month),
    );
    return {
      ...base,
      kind: 'digitMonth',
      board: 'house',
      tap: 'windows',
      right: [monthAnswer(month)],
      said: { date: { year, month, day } },
      month,
      hops: MONTHS.slice(0, month).map((one) => ({ at: monthAnswer(one), n: one })),
    };
  },
  digitDate: digits,
  inDigits: digits,

  row: (random, order) => {
    const count = order.times!;
    const year = commonYear(random);
    const months = shuffle(random, MONTHS).slice(0, count);
    if (order.close) months[1] = months[0]!;
    months.sort((a, b) => a - b);
    // Days far apart; mostly the later month has the smaller one, where looking at days goes wrong.
    const days = [22, 15, 8, 1].slice(4 - count).map((from) => randomInt(random, from, from + 6));
    const spread = random() < 0.7 ? days : shuffle(random, days);
    const right = months
      .map((month, at): CalendarDate => ({ year, month, day: spread[at]! }))
      .sort((a, b) => a.month - b.month || a.day - b.day);
    const mixed = shuffle(random, right);
    const cards = mixed.every((date, at) => date === right[at]) ? [...right].reverse() : mixed;
    return {
      ...base,
      kind: 'row',
      board: 'house',
      tap: 'cards',
      right: right.map(dateAnswer),
      all: true,
      inRow: true,
      cards: cards.map(dateAnswer),
      who: shuffle(random, VISITORS).slice(0, count),
      said: { times: count },
      month: right.at(-1)!.month,
      hops: right.map(({ month }, at) => ({ at: monthAnswer(month), n: at + 1 })),
    };
  },
  soon: (random, order) => {
    const year = commonYear(random);
    // At the end of the year everybody else has had their birthday, so it is January's turn.
    const month = randomInt(random, order.wrap ? 10 : 4, order.wrap ? 12 : 9) as Month;
    const today: CalendarDate = { year, month, day: randomInt(random, 1, 28) };
    const on = (least: number, most: number) => addDays(today, randomInt(random, least, most));
    const right = order.wrap
      ? { year: year + 1, month: pick(random, [1, 2] as const), day: randomInt(random, 2, 28) }
      : on(8, 30);
    // Somebody whose day has just been is nearer, but it is over.
    const others = [on(-25, -5), on(-80, -40), order.wrap ? on(-150, -100) : on(45, 80)];
    const way = (right.month - month + 12) % 12;
    return {
      ...base,
      kind: 'soon',
      board: 'house',
      tap: 'cards',
      right: [dateAnswer(right)],
      cards: shuffle(random, [right, ...others]).map(dateAnswer),
      who: shuffle(random, VISITORS).slice(0, 4),
      said: { date: today },
      month: right.month,
      hops: Array.from({ length: way + 1 }, (_, at) => ({
        at: monthAnswer(shiftMonth(month, at)),
        n: null,
      })),
    };
  },

  every: (random, order) => {
    const year = anyYear(random);
    const month = pick(random, MONTHS);
    const weekday = pick(random, WEEKDAYS);
    const right = allOf(year, month, weekday).map(dateAnswer);
    return {
      ...base,
      kind: 'every',
      board: 'page',
      tap: 'doors',
      right,
      all: true,
      said: { weekday },
      month,
      page: pageOf(random, year, month, order.blank),
      hops: right.map((at, nr) => ({ at, n: nr + 1 })),
    };
  },
  howMany: (random) => {
    const year = anyYear(random);
    const month = pick(random, MONTHS);
    const five = WEEKDAYS.filter((one) => allOf(year, month, one).length === 5);
    const weekday = five.length && random() < 0.5 ? pick(random, five) : pick(random, WEEKDAYS);
    const all = allOf(year, month, weekday);
    return {
      ...base,
      kind: 'howMany',
      board: 'page',
      tap: 'cards',
      right: [numberAnswer(all.length)],
      cards: [3, 4, 5, 6].map(numberAnswer),
      said: { weekday },
      month,
      page: pageOf(random, year, month),
      hops: all.map((date, nr) => ({ at: dateAnswer(date), n: nr + 1 })),
    };
  },
  rhythm: (random, order) => {
    const n = between(random, order.n!);
    const times = order.times!;
    let start = within(random, n * times);
    let page = pageOf(random, start.year, start.month);
    if (order.wrap) {
      const turning = turningPage(random);
      page = turning.page;
      start = addDays(turning.last, -randomInt(random, 0, 6));
    }
    const right = Array.from({ length: times }, (_, at) =>
      dateAnswer(addDays(start, n * (at + 1))),
    );
    return {
      ...base,
      kind: 'rhythm',
      board: 'page',
      tap: 'doors',
      right,
      all: true,
      said: { date: start, n, times },
      month: start.month,
      page,
      start,
      hops: right.map((at, nr) => ({ at, n: nr + 1 })),
    };
  },

  named: (random, order) => {
    const n = between(random, order.n!);
    const by = order.back ? -n : n;
    const start = within(random, by);
    const to = addDays(start, by);
    const [told, right] = [weekdayOf(start), weekdayOf(to)];
    const slips = [shiftWeekday(right, 1), shiftWeekday(right, -1), told, shiftWeekday(right, 2)];
    const weeks = Math.floor(n / 7) * 7;
    const row = addDays(start, weeks);
    return {
      ...base,
      kind: 'named',
      board: 'page',
      tap: 'cards',
      right: [weekdayAnswer(right)],
      cards: inOrder(cardsOf(random, weekdayAnswer(right), slips.map(weekdayAnswer))),
      said: { date: start, weekday: told, to },
      back: by < 0,
      month: start.month,
      page: { ...pageOf(random, start.year, start.month), headless: true },
      start,
      end: to,
      // A row down first, then door by door.
      hops: weeks
        ? [
            { at: dateAnswer(row), n: weeks },
            ...steps(row, n - weeks).map((hop) => ({ ...hop, n: hop.n! + weeks })),
          ]
        : steps(start, by),
    };
  },
  column: (random) => {
    const start = anyDate(random, 1);
    const told = weekdayOf(start);
    const other = shiftWeekday(told, pick(random, [1, 2, 3, 4, 5, 6]));
    return {
      ...base,
      kind: 'column',
      board: 'page',
      tap: 'doors',
      right: allOf(start.year, start.month, other).map(dateAnswer),
      said: { date: start, weekday: told, other },
      month: start.month,
      page: { ...pageOf(random, start.year, start.month), headless: true },
      start,
    };
  },

  lostPage: (random, order) => {
    const year = commonYear(random);
    const month = pick(random, MONTHS);
    const long = (one: Month) => daysInMonth(year, one);
    // The season and the number of doors together leave one card. A month of the same season and
    // the same length would fit as well, so it is never among them.
    const near = MONTHS.filter(
      (one) => seasonOf(one) === seasonOf(month) && long(one) !== long(month),
    );
    const far = MONTHS.filter((one) => seasonOf(one) !== seasonOf(month));
    const alike = far.filter((one) => long(one) === long(month));
    const slips = [
      ...(order.close ? shuffle(random, near) : []),
      ...shuffle(random, alike).slice(0, 1),
      ...shuffle(random, far),
    ];
    const last = { year, month, day: long(month) };
    return {
      ...base,
      kind: 'lostPage',
      board: 'page',
      tap: 'cards',
      right: [monthAnswer(month)],
      cards: inOrder(cardsOf(random, monthAnswer(month), slips.map(monthAnswer))),
      said: {},
      month,
      page: { ...pageOf(random, year, month), nameless: true },
      hops: [{ at: dateAnswer(last), n: last.day }],
    };
  },
  startsOn: (random) => {
    const year = anyYear(random);
    const month = pick(random, MONTHS);
    const first = nextMonth({ year, month });
    return {
      ...base,
      kind: 'startsOn',
      board: 'page',
      tap: 'heads',
      right: [weekdayAnswer(weekdayOf(first))],
      said: { month: first.month },
      month: first.month,
      page: { ...pageOf(random, year, month), tall: true },
      hops: [addDays(first, -1), first].map((date) => ({ at: dateAnswer(date), n: null })),
    };
  },

  secret: (random, order) => {
    const year = anyYear(random);
    const month = pick(random, MONTHS);
    const days = allDays(year, month);
    const { said, day } = secretDay(random, order.clue!, days);
    const date = days[day - 1]!;
    const weekday = weekdayOf(date);
    return {
      ...base,
      kind: 'secret',
      board: 'page',
      tap: 'doors',
      right: [dateAnswer(date)],
      said: { ...said, weekday, clue: order.clue! },
      month,
      page: pageOf(random, year, month),
      hops: allOf(year, month, weekday)
        .filter((one) => one.day <= day)
        .map((one) => ({ at: dateAnswer(one), n: null })),
    };
  },
};

/** A date in numbers and the same in words. Day and month may be mixed up in the wrong ones. */
function digits(random: Random, order: Order): Draft {
  const year = commonYear(random);
  const day = between(random, order.n!);
  const month = pick(
    random,
    MONTHS.filter((one) => one !== day && one > 1 && one < 12),
  );
  const right: CalendarDate = { year, month, day };
  const beside = random() < 0.5 ? 1 : -1;
  const slips: CalendarDate[] = [
    ...(day <= 12 ? [{ year, month: day as Month, day: month }] : []),
    { year, month: shiftMonth(month, beside), day },
    { year, month: shiftMonth(month, -beside), day },
    { year, month, day: day > 1 ? day - 1 : day + 1 },
  ];
  return {
    ...base,
    kind: order.kind,
    board: 'house',
    tap: 'cards',
    right: [dateAnswer(right)],
    cards: cardsOf(random, dateAnswer(right), slips.map(dateAnswer)),
    said: { date: right },
    month,
    hops: MONTHS.slice(0, month).map((one) => ({ at: monthAnswer(one), n: one })),
  };
}

/** A day of the month, and what is said about it so that with its weekday it is the only one. */
function secretDay(
  random: Random,
  clue: Clue,
  days: readonly CalendarDate[],
): { readonly said: Said; readonly day: number } {
  switch (clue) {
    case 'between': {
      // At most a week to either side: the same weekday may be the day it has to be after.
      const day = randomInt(random, 8, days.length - 7);
      const [from, to] = [day - randomInt(random, 3, 7), day + randomInt(random, 3, 7)];
      return { said: { date: days[from - 1]!, to: days[to - 1]! }, day };
    }
    case 'ends': {
      const day = randomInt(random, 1, days.length);
      return { said: { n: day % 10 }, day };
    }
    case 'twins':
      return { said: {}, day: pick(random, [11, 22]) };
    default: {
      // Two of them are left after that date, one even and one odd.
      const last = randomInt(random, days.length - 6, days.length);
      const from = randomInt(random, last - 14, last - 8);
      const even = clue === 'even';
      return {
        said: { date: days[from - 1]! },
        day: (last % 2 === 0) === even ? last : last - 7,
      };
    }
  }
}

/** Every Tuesday of a month. */
const allOf = (year: number, month: Month, weekday: Weekday): CalendarDate[] =>
  allDays(year, month).filter((date) => weekdayOf(date) === weekday);

const inDays = (cards: readonly Answer[]): Answer[] => {
  const day = (card: Answer) => Number(card.split('-')[2]);
  return [...cards].sort((a, b) => day(a) - day(b));
};

function commonYear(random: Random): number {
  const year = anyYear(random);
  return isLeapYear(year) ? year + 1 : year;
}

/** Any day of any month, from the `from`th on. */
function anyDate(random: Random, from: number): CalendarDate {
  const year = anyYear(random);
  const month = pick(random, MONTHS);
  return { year, month, day: randomInt(random, from, daysInMonth(year, month)) };
}
function ownDate(random: Random, { month, day }: OwnDay): CalendarDate {
  let year = anyYear(random);
  while (!exists({ year, month, day })) year++;
  return { year, month, day };
}
/** A day from which `by` days on or back is still the same month. */
function within(random: Random, by: number): CalendarDate {
  const year = anyYear(random);
  const month = pick(random, MONTHS);
  const last = daysInMonth(year, month);
  return {
    year,
    month,
    day: randomInt(random, Math.max(1, 1 - by), Math.min(last, last - by)),
  };
}
function turningPage(random: Random): { page: Page; last: CalendarDate } {
  const year = anyYear(random);
  // Often a month that does not have 31 days, where the slip shows.
  const month = random() < 0.6 ? pick(random, [2, 4, 6, 9, 11] as const) : pick(random, MONTHS);
  return {
    page: { year, month, turn: true, blank: [] },
    last: { year, month, day: daysInMonth(year, month) },
  };
}

/** How many nights: the slips are the starting day counted, a day short, and a whole row off. */
function nights(
  random: Random,
  kind: 'sleeps' | 'overSleeps',
  start: CalendarDate,
  n: number,
  page: Page,
): Draft {
  const to = addDays(start, n);
  const slips = [n + 1, n - 1, n > 7 && random() < 0.5 ? n - 7 : n + 2].filter((one) => one > 0);
  return {
    ...base,
    kind,
    board: 'page',
    tap: 'cards',
    right: [numberAnswer(n)],
    cards: inOrder(cardsOf(random, numberAnswer(n), slips.map(numberAnswer))),
    said: { date: start, to },
    month: to.month,
    page,
    start,
    end: to,
    hops: steps(start, n),
  };
}

const keyOf = ({ kind, right, said, back, asked }: Draft) =>
  JSON.stringify([kind, right, said, back, asked]);

// ---- A round ---------------------------------------------------------------------------------------

export interface Guests {
  readonly tasks: readonly Task[];
  /** For each task the one it is a second chance for, or null. */
  readonly comebackOf: readonly (number | null)[];
}

/** So many visitors may come back for a second chance. */
export const MAX_COMEBACKS = 2;

/** One question for this order that is not in the round yet. */
export function makeTask(
  random: Random,
  order: Order,
  slot: number,
  visitor: Visitor,
  taken: ReadonlySet<string> = new Set(),
  own: OwnDay | null = null,
): Task {
  let task: Task | null = null;
  for (let tries = 0; tries < 80; tries++) {
    const draft = MAKERS[order.kind](random, order, order.own ? own : null);
    task = {
      ...draft,
      key: keyOf(draft),
      month: draft.month ?? pick(random, MONTHS),
      own: draft.own ?? null,
      visitor,
      slot,
    };
    if (!taken.has(task.key)) break;
  }
  return task!;
}

export function createGuests(
  { orders }: CalendarStage,
  random: Random = Math.random,
  ownDays: readonly OwnDay[] = [],
): Guests {
  const queue = shuffle(random, VISITORS);
  const own = ownDays.filter(({ month, day }) => !neverExists(month, day));
  const taken = new Set<string>();
  const tasks = orders.map((order, slot) => {
    const day = own.length ? pick(random, own) : null;
    const task = makeTask(random, order, slot, queue[slot % queue.length]!, taken, day);
    taken.add(task.key);
    return task;
  });
  return { tasks, comebackOf: tasks.map(() => null) };
}

/**
 * The round with a second chance for the task at `index`: another question of its kind, just
 * before the feast. A second chance does not come back again, and the feast stays the last.
 */
export function withComeback(
  { orders }: CalendarStage,
  { tasks, comebackOf }: Guests,
  index: number,
  random: Random = Math.random,
): Guests {
  const last = tasks.length - 1;
  const chances = comebackOf.filter((of) => of !== null).length;
  if (index >= last || comebackOf[index] !== null || chances >= MAX_COMEBACKS)
    return { tasks, comebackOf };
  const { slot, visitor } = tasks[index]!;
  const taken = new Set(tasks.map(({ key }) => key));
  const order = orders[slot]!;
  const again = makeTask(random, order.again ?? order, slot, visitor, taken);
  return {
    tasks: [...tasks.slice(0, last), again, tasks[last]!],
    comebackOf: [...comebackOf.slice(0, last), index, null],
  };
}

// ---- What stands on a page -------------------------------------------------------------------------

/** One door on the board: its date, its column and its row from the top. */
export interface Door {
  readonly date: CalendarDate;
  readonly answer: Answer;
  readonly column: number;
  readonly row: number;
  /** A door of the month after, on a page that shows both. */
  readonly next: boolean;
}

/** The weeks a turning page shows before and after the week in which the month ends. */
const TURN_WEEKS = { before: 1, after: 2 } as const;

export function doorsOf({ year, month, turn }: Pick<Page, 'year' | 'month' | 'turn'>): Door[] {
  const first: CalendarDate = { year, month, day: 1 };
  if (!turn) {
    const lead = weekdayOf(first) - 1;
    return allDays(year, month).map((date) => {
      const at = lead + date.day - 1;
      return {
        date,
        answer: dateAnswer(date),
        column: at % 7,
        row: Math.floor(at / 7),
        next: false,
      };
    });
  }
  const last: CalendarDate = { year, month, day: daysInMonth(year, month) };
  const monday = addDays(last, 1 - weekdayOf(last) - TURN_WEEKS.before * 7);
  // A month that ends on a Sunday leaves the next one its own rows.
  const weeks = TURN_WEEKS.before + 1 + TURN_WEEKS.after;
  const beyond = nextMonth(first);
  return Array.from({ length: weeks * 7 }, (_, at) => {
    const date = addDays(monday, at);
    return {
      date,
      answer: dateAnswer(date),
      column: at % 7,
      row: Math.floor(at / 7),
      next: date.month === beyond.month,
    };
  });
}

export const rowsOf = (doors: readonly Door[]): number =>
  1 + Math.max(...doors.map(({ row }) => row));
