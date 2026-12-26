import type { Locale } from '../../core/messages';
import type { CalendarDate, Month, Weekday } from './calendar-dates';
import { addDays, shiftWeekday } from './calendar-dates';
import type { CalendarDemoKey } from './calendar-demo-text';
import type { CalendarFrame } from './calendar-frame';
import type { DemoKind } from './calendar-levels';
import {
  type Answer,
  dateAnswer,
  type Hop,
  monthAnswer,
  numberAnswer,
  type Page,
  type Task,
  weekdayAnswer,
} from './calendar-tasks';
import { viewOf } from './calendar-view';

/** One picture of a film. */
export interface Shot {
  readonly caption: CalendarDemoKey;
  readonly ms: number;
  /** Where the finger is: a place in the scene, or a card. */
  readonly finger: Answer | null;
  /** The finger presses. */
  readonly tap: boolean;
  /** So many stops of the way have been counted out. */
  readonly counted: number;
  readonly picked: readonly Answer[];
  readonly found: boolean;
  /** A wrong door, with something funny in it. */
  readonly slip: Answer | null;
  /** The month the finger has reached on the fists. */
  readonly knuckle: Month | null;
}
export interface Film {
  readonly task: Task;
  readonly shots: readonly Shot[];
}

/** The films' dates are made up: spring and summer of 2027. */
const day = (month: Month, number: number): CalendarDate => ({ year: 2027, month, day: number });
const page = (month: Month, more: Partial<Page> = {}): Page => ({
  year: 2027,
  month,
  turn: false,
  blank: [],
  ...more,
});
const plain = {
  key: 'film',
  slot: 0,
  own: null,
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

const round = (today: Weekday, days: number, from = 1): Hop[] =>
  Array.from({ length: days - from + 1 }, (_, at) => ({
    at: weekdayAnswer(shiftWeekday(today, from + at)),
    n: from + at,
  }));
const walk = (from: CalendarDate, days: number): Hop[] =>
  Array.from({ length: days }, (_, at) => ({ at: dateAnswer(addDays(from, at + 1)), n: at + 1 }));

const TASKS: Readonly<Record<DemoKind, Task>> = {
  near: {
    ...plain,
    kind: 'near',
    board: 'wheel',
    tap: 'wheel',
    visitor: 'mole',
    month: 5,
    today: 3,
    said: { weekday: 3, n: 1 },
    right: [weekdayAnswer(4)],
    hops: round(3, 1),
  },
  days: {
    ...plain,
    kind: 'days',
    board: 'wheel',
    tap: 'wheel',
    visitor: 'robin',
    month: 4,
    today: 2,
    said: { weekday: 2, n: 3 },
    right: [weekdayAnswer(5)],
    hops: round(2, 3),
  },
  weeks: {
    ...plain,
    kind: 'weeks',
    board: 'wheel',
    tap: 'wheel',
    visitor: 'bee',
    month: 6,
    today: 2,
    said: { weekday: 2, n: 9 },
    right: [weekdayAnswer(4)],
    hops: round(2, 9, 7),
  },
  next: {
    ...plain,
    kind: 'next',
    board: 'house',
    tap: 'windows',
    visitor: 'snail',
    month: 5,
    said: { month: 4, n: 1 },
    right: [monthAnswer(5)],
    unsigned: [5, 7, 10],
    hops: [{ at: monthAnswer(5), n: 1 }],
  },
  nth: {
    ...plain,
    kind: 'nth',
    board: 'house',
    tap: 'windows',
    visitor: 'badger',
    month: 3,
    said: { nth: 3 },
    right: [monthAnswer(3)],
    hops: ([1, 2, 3] as const).map((month) => ({ at: monthAnswer(month), n: month })),
  },
  three: {
    ...plain,
    kind: 'three',
    board: 'house',
    tap: 'windows',
    all: true,
    visitor: 'toad',
    month: 8,
    said: { season: 'summer' },
    right: ([6, 7, 8] as const).map(monthAnswer),
  },
  long: {
    ...plain,
    kind: 'long',
    board: 'house',
    tap: 'cards',
    visitor: 'mole',
    month: 6,
    asked: 6,
    said: { month: 6 },
    right: [numberAnswer(30)],
    cards: [28, 30, 31].map(numberAnswer),
  },
  door: {
    ...plain,
    kind: 'door',
    board: 'page',
    tap: 'doors',
    visitor: 'robin',
    month: 3,
    said: { date: day(3, 17) },
    right: [dateAnswer(day(3, 17))],
    page: page(3, {
      blank: [4, 5, 9, 12, 14, 16, 17, 18, 19, 22, 24, 26, 30].map((one) =>
        dateAnswer(day(3, one)),
      ),
    }),
  },
  weekday: {
    ...plain,
    kind: 'weekday',
    board: 'page',
    tap: 'heads',
    visitor: 'bee',
    month: 3,
    said: { date: day(3, 17) },
    end: day(3, 17),
    right: [weekdayAnswer(3)],
    page: page(3),
    hops: [17, 10, 3].map((one) => ({ at: dateAnswer(day(3, one)), n: null })),
  },
  nthDay: {
    ...plain,
    kind: 'nthDay',
    board: 'page',
    tap: 'doors',
    visitor: 'snail',
    month: 6,
    said: { weekday: 1, nth: 2 },
    right: [dateAnswer(day(6, 14))],
    page: page(6),
    hops: [7, 14].map((one, at) => ({ at: dateAnswer(day(6, one)), n: at + 1 })),
  },
  sleeps: {
    ...plain,
    kind: 'sleeps',
    board: 'page',
    tap: 'cards',
    visitor: 'badger',
    month: 6,
    said: { date: day(6, 9), to: day(6, 13) },
    start: day(6, 9),
    end: day(6, 13),
    right: [numberAnswer(4)],
    cards: [3, 4, 5].map(numberAnswer),
    page: page(6),
    hops: walk(day(6, 9), 4),
  },
  over: {
    ...plain,
    kind: 'over',
    board: 'page',
    tap: 'doors',
    visitor: 'toad',
    month: 5,
    said: { date: day(4, 30), n: 3 },
    start: day(4, 30),
    right: [dateAnswer(day(5, 3))],
    page: page(4, { turn: true }),
    hops: walk(day(4, 30), 3),
  },
  fake: {
    ...plain,
    kind: 'fake',
    board: 'house',
    tap: 'cards',
    visitor: 'robin',
    month: 4,
    said: {},
    right: [dateAnswer(day(4, 31))],
    cards: [day(3, 31), day(4, 31), day(6, 30)].map(dateAnswer),
  },
  digits: {
    ...plain,
    kind: 'digitMonth',
    board: 'house',
    tap: 'windows',
    visitor: 'mole',
    month: 4,
    said: { date: day(4, 9) },
    right: [monthAnswer(4)],
    hops: ([1, 2, 3, 4] as const).map((month) => ({ at: monthAnswer(month), n: month })),
  },
  row: {
    ...plain,
    kind: 'row',
    board: 'house',
    tap: 'cards',
    all: true,
    inRow: true,
    visitor: 'bee',
    month: 9,
    said: { times: 3 },
    right: [day(2, 20), day(5, 12), day(9, 3)].map(dateAnswer),
    cards: [day(9, 3), day(2, 20), day(5, 12)].map(dateAnswer),
    who: ['snail', 'badger', 'robin'],
    hops: ([2, 5, 9] as const).map((month, at) => ({ at: monthAnswer(month), n: at + 1 })),
  },
  every: {
    ...plain,
    kind: 'every',
    board: 'page',
    tap: 'doors',
    all: true,
    visitor: 'toad',
    month: 6,
    said: { weekday: 3 },
    right: [2, 9, 16, 23, 30].map((one) => dateAnswer(day(6, one))),
    page: page(6),
    hops: [2, 9, 16, 23, 30].map((one, at) => ({ at: dateAnswer(day(6, one)), n: at + 1 })),
  },
  names: {
    ...plain,
    kind: 'named',
    board: 'page',
    tap: 'cards',
    visitor: 'robin',
    month: 6,
    said: { date: day(6, 9), weekday: 3, to: day(6, 12) },
    start: day(6, 9),
    end: day(6, 12),
    right: [weekdayAnswer(6)],
    cards: ([5, 6, 7] as const).map(weekdayAnswer),
    page: page(6, { headless: true }),
    hops: walk(day(6, 9), 3),
  },
  lost: {
    ...plain,
    kind: 'lostPage',
    board: 'page',
    tap: 'cards',
    visitor: 'badger',
    month: 2,
    said: {},
    right: [monthAnswer(2)],
    cards: ([1, 2, 4] as const).map(monthAnswer),
    page: page(2, { nameless: true }),
    hops: [{ at: dateAnswer(day(2, 28)), n: 28 }],
  },
  secret: {
    ...plain,
    kind: 'secret',
    board: 'page',
    tap: 'doors',
    visitor: 'snail',
    month: 6,
    said: { weekday: 5, n: 8, clue: 'ends' },
    right: [dateAnswer(day(6, 18))],
    page: page(6),
    hops: [4, 11, 18].map((one) => ({ at: dateAnswer(day(6, one)), n: null })),
  },
};

const COUNT: Readonly<Record<DemoKind, CalendarDemoKey>> = {
  near: 'capSteps',
  days: 'capSteps',
  weeks: 'capWeek',
  next: 'capRows',
  nth: 'capCount',
  three: 'capThree',
  long: 'capFists',
  door: 'capDoor',
  weekday: 'capUp',
  nthDay: 'capColumn',
  sleeps: 'capSleeps',
  over: 'capOver',
  fake: 'capFists',
  digits: 'capDigits',
  row: 'capRow',
  every: 'capEvery',
  names: 'capNames',
  lost: 'capLost',
  secret: 'capSecret',
};

/** The pictures of a film, one after the other; it rests on the last one, the open door. */
export function filmOf(kind: DemoKind): Film {
  const task = TASKS[kind];
  const { right, hops, tap, start, today } = task;
  const shots: Shot[] = [];
  const shot = (caption: CalendarDemoKey, ms: number, more: Partial<Shot> = {}) =>
    shots.push({
      caption,
      ms,
      finger: null,
      tap: false,
      counted: 0,
      picked: [],
      found: false,
      slip: null,
      knuckle: null,
      ...more,
    });
  const count = COUNT[kind];
  const from = start ? dateAnswer(start) : today ? weekdayAnswer(today) : null;

  shot(kind === 'fake' ? 'capFake' : 'capAsk', 2300);
  if (kind === 'near' || kind === 'door') {
    // One wrong door, so nobody is afraid of them.
    const wrong = kind === 'near' ? weekdayAnswer(2) : dateAnswer(day(3, 24));
    shot('capWrong', 700, { finger: wrong });
    shot('capWrong', 2100, { finger: wrong, tap: true, slip: wrong });
  }

  if (count === 'capFists') {
    for (let month = 1; month <= task.month; month++)
      shot(count, month === task.month ? 1700 : 620, { knuckle: month as Month });
  } else if (task.all) {
    right.forEach((at, index) => {
      const before = right.slice(0, index);
      shot(count, 650, { finger: at, picked: before });
      if (index < right.length - 1)
        shot(count, 700, { finger: at, tap: true, picked: [...before, at] });
    });
  } else if (kind === 'door') {
    // From a number that is there, on along the row.
    for (const one of [10, 17] as const) shot(count, 1100, { finger: dateAnswer(day(3, one)) });
  } else {
    if (from) shot(count, 1100, { finger: from });
    hops.forEach(({ at }, index) => shot(count, 760, { finger: at, counted: index + 1 }));
  }

  const counted = task.all ? 0 : hops.length;
  const answer = right.at(-1)!;
  const last = tap === 'cards' ? 'capCard' : 'capTap';
  const before = right.slice(0, -1);
  const picked = task.all ? before : [];
  shot(last, 700, { finger: answer, counted, picked });
  shot(last, 500, { finger: answer, tap: true, counted, picked });
  shot('capOpen', 2600, { counted, picked: right, found: true });
  return { task, shots };
}

/** What the film's scene shows in one picture. */
export function filmFrame(locale: Locale, { task }: Film, shot: Shot): CalendarFrame {
  return {
    ...viewOf(locale, task, shot),
    task: 0,
    tried: [],
    slip: shot.slip ? { at: shot.slip, gag: 2, nr: 1 } : null,
    thing: shot.found ? { month: task.month, nr: 0 } : undefined,
    doze: 0.25,
    golden: false,
    feast: false,
    cheers: 0,
  };
}
