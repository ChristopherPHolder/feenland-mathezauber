import {
  addMinutes,
  at,
  digital,
  DAY,
  dialHour,
  ClockFormat,
  HALF_DAY,
  hourOf,
  minuteOf,
  minutesBetween,
  sameOnDial,
  wrapDial,
} from './clock-time';
import { randomInt, shuffle, type Random } from '../../core/random';
import { randomLength } from './clock-lengths';
import { createVisits, inOrder, type Visit } from './clock-visits';
import {
  type ClockTask,
  type ClockShow,
  type LengthAsk,
  type MinuteRule,
  type EventId,
  type Mode,
  type ClockStage,
  clockStages,
} from './clock-stages';

// The levels are a file of their own: the menu knows them, the puzzles come with the game.
export * from './clock-stages';

// Re-exported for branches opened before core/random existed; import from core/random instead.
export { seeded, type Random } from '../../core/random';

/** Who wants the time: each event wakes a creature who moves onto the balcony. */
export interface ClockEvent {
  readonly id: EventId;
  /** The hours this event can happen at (24-hour, inclusive), so the sky makes sense. */
  readonly from: number;
  readonly to: number;
}

export const EVENTS: readonly ClockEvent[] = [
  { id: 'rooster', from: 5, to: 7 },
  { id: 'bakery', from: 6, to: 8 },
  { id: 'school', from: 7, to: 9 },
  { id: 'market', from: 8, to: 10 },
  { id: 'post', from: 9, to: 11 },
  { id: 'lunch', from: 11, to: 13 },
  { id: 'nap', from: 13, to: 15 },
  { id: 'swim', from: 14, to: 16 },
  { id: 'tea', from: 15, to: 17 },
  { id: 'bath', from: 17, to: 19 },
  { id: 'fireworks', from: 19, to: 21 },
  { id: 'stars', from: 20, to: 22 },
];
/** The midnight bell ends every round: Pip's night watch, worth double. */
export const MIDNIGHT: ClockEvent = { id: 'midnight', from: 21, to: 23 };

export interface ClockItem {
  readonly event: EventId;
  readonly task: ClockTask;
  readonly show: ClockShow;
  /** The time asked for (24-hour minutes). For `until`, the end time. */
  readonly time: number;
  /** "Whole hours later" and "how long": where the clock starts. */
  readonly start?: number;
  /** "Whole hours later": how many hours on. */
  readonly hours?: number;
  /** Steps for the minute buttons: 5, or 1 on the to-the-minute level. */
  readonly step: 1 | 5;
  /** The minute marks this turn's level teaches; wrong choices keep to them. */
  readonly rule?: MinuteRule;
  /** "How long ago?": the event was at `start`, the clock shows now (`time`); count back. */
  readonly back?: boolean;
  /** How many minutes the event lasts (`length` turns, and `set` turns that ask for the end). */
  readonly length?: number;
  /** What a `length` turn wants typed or picked. */
  readonly ask?: LengthAsk;
  /** Only the short hand is there, until the time is right. */
  readonly lone?: boolean;
  /** The clock is seen in a mirror, until the time is right. */
  readonly mirror?: boolean;
  /** Getting ready takes `length` minutes: the event is at `start`, `time` is when to begin. */
  readonly before?: boolean;
  /** The clock shows `start` and is this many minutes fast; slow when below zero. */
  readonly off?: number;
  /** Who comes to the tower on an `order` turn, in the order of the cards. */
  readonly visits?: readonly Visit[];
}

/** Events that go on for a while, so asking how long they last makes sense. */
const LASTING: readonly EventId[] = [
  'school',
  'market',
  'lunch',
  'nap',
  'swim',
  'tea',
  'bath',
  'fireworks',
  'stars',
];

export const TOTAL_STAGES = clockStages.length;

export function clockStage(id: string | null | undefined): ClockStage | undefined {
  const match = /^clock-([1-9]\d*)$/.exec(id ?? '');
  return match ? clockStages.find((stage) => stage.stage === Number(match[1])) : undefined;
}

/** Where a level sits in the list, counting from 1: the number a child sees. */
export function clockPosition(stage: ClockStage): number {
  return clockStages.indexOf(stage) + 1;
}

/** The minute marks each rule may use. Half past and the quarters lean on the new mark. */
export function minuteChoices(rule: MinuteRule): readonly number[] {
  switch (rule) {
    case 'hour':
      return [0];
    case 'half':
      return [0, 30, 30];
    case 'quarter':
      return [15, 45, 15, 45, 30];
    case 'quarters':
      return [0, 15, 30, 45];
    case 'five':
      return [5, 10, 20, 25, 35, 40, 50, 55, 15, 45];
    case 'one':
      return Array.from({ length: 60 }, (_, minute) => minute).filter((minute) => minute % 5);
  }
}

function eventTime(event: ClockEvent, rule: MinuteRule, random: Random): number {
  const minutes = minuteChoices(rule);
  return at(
    randomInt(random, event.from, event.to),
    minutes[randomInt(random, 0, minutes.length - 1)],
  );
}

/**
 * Durations for "how long": they cross the hour, in fives, from 15 minutes to about two hours.
 * On the 24-hour level the end lies after noon, so midday durations cross 12:00.
 */
function untilItem(
  event: ClockEvent,
  random: Random,
  noon = false,
): Pick<ClockItem, 'start' | 'time'> {
  const from = noon ? Math.max(12, event.from) : event.from;
  const end = at(randomInt(random, from, Math.max(from, event.to)), 5 * randomInt(random, 1, 5));
  // The start lies before the hour, so the hops go to the full hour first.
  const before = 5 * randomInt(random, 2, 6);
  const extra = random() < 0.35 ? 60 : 0;
  const start = addMinutes(end, -(minuteOf(end) + before + extra));
  return { start, time: end };
}

function laterItem(
  event: ClockEvent,
  rule: MinuteRule,
  random: Random,
): Pick<ClockItem, 'start' | 'time' | 'hours'> {
  const hours = randomInt(random, 1, 4);
  const end = eventTime(event, rule, random);
  return { start: addMinutes(end, -60 * hours), time: end, hours };
}

/**
 * Getting ready takes 15 to 75 minutes and always reaches back over the full hour, so the child
 * winds back to it first and then the rest.
 */
function beforeItem(
  event: ClockEvent,
  rule: MinuteRule,
  random: Random,
): Pick<ClockItem, 'start' | 'time' | 'length'> {
  const start = eventTime(event, rule, random);
  const past = minuteOf(start);
  const length = past + 5 * randomInt(random, past ? 1 : 3, 9);
  return { start, length, time: addMinutes(start, -length) };
}

/** A clock five to 25 minutes slow or fast; about half of them are wrong by the hour too. */
function offItem(
  event: ClockEvent,
  rule: MinuteRule,
  random: Random,
): Pick<ClockItem, 'start' | 'time' | 'off'> {
  const time = eventTime(event, rule, random);
  const off = 5 * randomInt(random, 1, 5) * (random() < 0.5 ? 1 : -1);
  return { time, off, start: addMinutes(time, off) };
}

function makeItem(event: ClockEvent, mode: Mode, stage: ClockStage, random: Random): ClockItem {
  const rule = mode.minutes ?? stage.minutes;
  const step = rule === 'one' ? 1 : 5;
  if (mode.task === 'until')
    return {
      event: event.id,
      task: 'until',
      show: mode.show,
      step,
      rule,
      ...(mode.back ? { back: true } : {}),
      ...untilItem(event, random, mode.noon),
    };
  if (mode.task === 'order') {
    const visits = createVisits(!!mode.near, event.id, random);
    const time = inOrder(visits).at(-1)!.time;
    return { event: event.id, task: 'order', show: mode.show, step, rule, visits, time };
  }
  if (mode.lasts) {
    // It begins at an hour that suits it, and is over before midnight.
    let start: number;
    let length: number;
    do {
      start = eventTime(event, rule, random);
      length = randomLength('set', random);
    } while (start + length >= DAY);
    const time = start + length;
    return { event: event.id, task: 'set', show: mode.show, step, rule, start, length, time };
  }
  if (mode.task === 'length')
    return {
      event: event.id,
      task: 'length',
      show: mode.show,
      step,
      rule,
      ask: mode.ask,
      length: randomLength(mode.ask!, random),
      time: eventTime(event, rule, random),
    };
  if (mode.before || mode.off)
    return {
      event: event.id,
      task: 'set',
      show: mode.show,
      step,
      rule,
      ...(mode.before
        ? { before: true, ...beforeItem(event, rule, random) }
        : offItem(event, rule, random)),
    };
  if (mode.later)
    return {
      event: event.id,
      task: 'set',
      show: mode.show,
      step,
      rule,
      ...laterItem(event, rule, random),
    };
  return {
    event: event.id,
    task: mode.task,
    show: mode.show,
    step,
    rule,
    ...(mode.lone ? { lone: true } : {}),
    ...(mode.mirror ? { mirror: true } : {}),
    time: eventTime(event, rule, random),
  };
}

/**
 * Two turns that clash: the same kind of turn showing the same clock picture, or two events at
 * the very same time of day (Pip's planner can't have tea and the bath both at 17:30), or the
 * same length asked twice.
 */
const clash = (a: ClockItem, b: ClockItem) =>
  (a.length !== undefined && a.length === b.length) ||
  (a.task === b.task ? sameOnDial(a.time, b.time) : a.time === b.time);

/**
 * A round: eight events in a shuffled order, each once, and the midnight bell last. The level's
 * kinds of turn take turns, so a mixed level mixes. No two turns ask the same clock picture.
 */
export function createRound(stage: ClockStage, random: Random = Math.random): ClockItem[] {
  const pool = stage.afternoon
    ? EVENTS.filter((event) => event.to >= 13)
    : stage.lasting
      ? EVENTS.filter((event) => LASTING.includes(event.id))
      : EVENTS;
  const events = shuffle(random, pool).slice(0, stage.turns - 1);
  // Keep the day in order: the village wakes up, then goes to bed.
  events.sort((a, b) => a.from - b.from);
  const modes = shuffle(random, stage.modes);
  const items: ClockItem[] = [];
  for (const [index, event] of [...events, MIDNIGHT].entries()) {
    let item = makeItem(event, modes[index % modes.length], stage, random);
    // A busy hour is taken: try other times, then the level's other kinds of turn.
    for (let tries = 1; tries < 40 && items.some((used) => clash(used, item)); tries++)
      item = makeItem(event, modes[(index + Math.floor(tries / 8)) % modes.length], stage, random);
    items.push(item);
  }
  return items;
}

/** The format a time is written in for this turn. */
export function formatOf(item: Pick<ClockItem, 'show'>): ClockFormat {
  return item.show === 'digital24' ? '24' : '12';
}

/**
 * The minutes a wrong choice may show on a level, so a child who only knows o'clock never has to
 * read "twenty to one". Levels from five minutes on may show any time.
 */
function choiceMinutes(rule: MinuteRule | undefined): readonly number[] | null {
  switch (rule) {
    case 'hour':
      return [0];
    case 'half':
      return [0, 30];
    case 'quarter':
    case 'quarters':
      return [0, 15, 30, 45];
    default:
      return null;
  }
}

/**
 * Three times to pick from: the right one and two mix-ups children really make. The hour one
 * off (half past three read as half past four, or the German "halb" read as the hour named),
 * the hands swapped (at o'clock: the long hand on the 12 read as the hour), the quarter the
 * wrong way round, or (on the 24-hour clock) the other half of the day. Wrong choices keep to
 * the minute words the level teaches.
 */
export function timeChoices(item: ClockItem, random: Random = Math.random): number[] {
  const time = item.time;
  const m = minuteOf(time);
  const h = hourOf(time);
  const candidates: number[] = [];
  if (item.lone) {
    // Half an hour apart or more: closer the short hand alone cannot tell.
    candidates.push(...shuffle(random, [30, -30, 60, -60]).map((by) => addMinutes(time, by)));
  } else if (item.mirror) {
    // What the picture says to a child who forgets the mirror, then only the long hand turned.
    candidates.push(at(0) + HALF_DAY - wrapDial(time), at(h, 60 - m));
    candidates.push(addMinutes(time, 60), addMinutes(time, -60));
  } else if (item.show === 'digital24') {
    candidates.push(addMinutes(time, item.task === 'pick' ? HALF_DAY : 120));
    candidates.push(addMinutes(time, -120), addMinutes(time, 60), addMinutes(time, -60));
  } else {
    // At o'clock the long hand stands on the 12: read as the hour, it says twelve o'clock.
    if (m === 0) candidates.push(at(12), addMinutes(time, random() < 0.5 ? 60 : -60));
    if (m === 30 || m === 45 || m >= 35) candidates.push(addMinutes(time, 60));
    if (m === 30 || m <= 25) candidates.push(addMinutes(time, -60));
    if (m !== 0 && m !== 30) candidates.push(at(h, 60 - m));
    // The hands swapped: the short hand read as minutes and the long one as the hour.
    const swappedHour = Math.round(m / 5) % 12;
    const swapped = at(swappedHour || 12, (dialHour(time) % 12) * 5);
    // On half of the five-minute times it takes the place of the mirrored minutes.
    if (m !== 0 && m !== 30 && random() < 0.5) candidates.splice(1, 0, swapped);
    else candidates.push(swapped);
    if (m === 0) candidates.push(at(h, 30), addMinutes(time, 60), addMinutes(time, -60));
    candidates.push(addMinutes(time, item.step === 1 ? 10 : 15), addMinutes(time, 60));
    candidates.push(addMinutes(time, -60));
  }
  const allowed = item.show === 'digital24' ? null : choiceMinutes(item.rule);
  const unique: number[] = [];
  for (const candidate of candidates) {
    const label = choiceLabel(candidate, item);
    if (
      label !== choiceLabel(time, item) &&
      (!allowed || allowed.includes(minuteOf(candidate))) &&
      !unique.some((other) => choiceLabel(other, item) === label)
    )
      unique.push(candidate);
  }
  return shuffle(random, [time, ...unique.slice(0, 2)]);
}

/** How a choice is compared: the 12-hour picture, or the full 24-hour time. */
function choiceLabel(time: number, item: ClockItem): string {
  return item.show === 'digital24' ? digital(time, '24') : digital(wrapDial(time));
}

export type SetResult = 'right' | 'hour' | 'minute' | 'both';

/** Checks hands set to `dial` against the turn's time on the 12-hour face. */
export function checkSet(item: ClockItem, dial: number): SetResult {
  const wantHour = Math.floor(wrapDial(item.time) / 60);
  const wantMinute = minuteOf(item.time);
  const hour = Math.floor(wrapDial(dial) / 60) === wantHour;
  const minute = wrapDial(dial) % 60 === wantMinute;
  if (hour && minute) return 'right';
  if (minute) return 'hour';
  if (hour) return 'minute';
  return 'both';
}

/**
 * Reads a typed digital time: hours and minutes as typed on the pad. On the 12-hour clock
 * 3:05 and 15:05 both match a clock showing five past three.
 */
export function checkTyped(item: ClockItem, hours: number, minutes: number): SetResult {
  const format = formatOf(item);
  const wantHour = format === '24' ? hourOf(item.time) : dialHour(item.time);
  const typedHour = format === '24' ? hours : hours % 12 || 12;
  const hour = typedHour === wantHour;
  const minute = minutes === minuteOf(item.time);
  if (hour && minute) return 'right';
  if (minute) return 'hour';
  if (hour) return 'minute';
  return 'both';
}

/** "How long": the minutes from the start to the end time. */
export function untilMinutes(item: ClockItem): number {
  return minutesBetween(item.start ?? item.time, item.time);
}

/**
 * Where the hands stand when a turn begins: 12 o'clock, or the start for "later". On a `length`
 * turn the clock is a stopwatch that starts at 12; a day of visits starts at six in the morning.
 */
export function startDial(item: ClockItem): number {
  if (item.task === 'order') return at(6);
  return wrapDial(item.task === 'set' && item.start !== undefined ? item.start : 0);
}

/** The clock picture the scene shows while the child reads: for "how long" now, for "ago" too. */
export function shownTime(item: ClockItem): number {
  return item.task === 'until' && !item.back ? (item.start ?? item.time) : item.time;
}

/**
 * The time of day the sky shows while the child sets the hands: the hands' time in whichever
 * half of the day lies nearer the event, so a morning event set from 12:00 starts under the
 * midday sun rather than the moon, and the sky reaches the event's own light as the hands do.
 */
export function skyTime(item: ClockItem, dial: number): number {
  const am = wrapDial(dial);
  const pm = am + HALF_DAY;
  return Math.abs(pm - item.time) < Math.abs(am - item.time) ? pm : am;
}

/** Three first-try turns in a row bring Golden Hour: the face glows and points double. */
export const GOLDEN_STREAK = 3;
/** Missed times come back later in the round, at most this many. */
export const MAX_REPEATS = 2;

export interface TurnScore {
  readonly firstTry: boolean;
  /** The candle was still burning. */
  readonly candle: boolean;
  readonly golden: boolean;
  /** The midnight bell. */
  readonly midnight: boolean;
  /** A missed time that came back: it rings, but for fewer points. */
  readonly repeat: boolean;
}

export const POINTS = { ring: 10, firstTry: 10, candle: 15 } as const;

/** Points for a right time: the ring and its bonus, doubled by Golden Hour and the midnight bell. */
export function turnPoints(score: TurnScore): number {
  if (score.repeat) return POINTS.ring / 2;
  const base = POINTS.ring + (score.firstTry ? POINTS.firstTry : 0);
  const doubled = base * (score.golden ? 2 : 1) * (score.midnight ? 2 : 1);
  return doubled + (score.candle ? POINTS.candle : 0);
}

/** Round stars from first tries: 7 of 9 earn three, 5 earn two. */
export function roundStars(firstTries: number, turns: number): 1 | 2 | 3 {
  const share = firstTries / turns;
  return share >= 0.75 ? 3 : share >= 0.5 ? 2 : 1;
}

export function isMastered(stage: ClockStage, stars: number) {
  return stars >= (stage.strict ? 3 : 2);
}

/** How long the candle beside the clock burns for each event. */
export const CLOCK_PACES = [
  { id: 'off', label: 'paceOff', seconds: 0 },
  { id: 'relaxed', label: 'paceRelaxed', seconds: 40 },
  { id: 'normal', label: 'paceNormal', seconds: 25 },
  { id: 'fast', label: 'paceFast', seconds: 15 },
] as const;

export type ClockPace = (typeof CLOCK_PACES)[number]['id'];

/**
 * How much longer than picking from three each kind of turn takes: setting the hands with
 * buttons, more so whole hours on, typing the time, and most of all building the hops of a
 * "how long" on the time line and adding them.
 */
const TURN_PACE = {
  pick: 1,
  set: 1.3,
  later: 1.4,
  type: 1.4,
  until: 2,
  length: 1.4,
  lasts: 1.8,
  order: 1.4,
  mirror: 1.4,
} as const;

function paceOf(turn: Mode | ClockItem) {
  if (turn.task === 'set') {
    if (turn.before) return TURN_PACE.lasts;
    if (turn.off) return TURN_PACE.later;
    if ('lasts' in turn ? turn.lasts : 'length' in turn && turn.length !== undefined)
      return TURN_PACE.lasts;
    if ('later' in turn ? turn.later : 'hours' in turn && turn.hours !== undefined)
      return TURN_PACE.later;
  }
  if (turn.mirror) return TURN_PACE.mirror;
  if (turn.task === 'length' && turn.ask === 'words') return TURN_PACE.pick;
  return TURN_PACE[turn.task];
}

/** Candle seconds for one turn: the pace's seconds, stretched for slower kinds of turn. */
export function turnCandleSeconds(pace: ClockPace, item: ClockItem): number {
  const base = CLOCK_PACES.find((option) => option.id === pace)!.seconds;
  return Math.round(base * paceOf(item));
}

/** The shortest and longest candle a level lights at this pace, for the level card. */
export function candleRange(pace: ClockPace, stage: ClockStage): readonly [number, number] {
  const base = CLOCK_PACES.find((option) => option.id === pace)!.seconds;
  const seconds = stage.modes.map((mode) => Math.round(base * paceOf(mode)));
  return [Math.min(...seconds), Math.max(...seconds)];
}

export function parseClockPace(value: unknown): ClockPace {
  return CLOCK_PACES.find((pace) => pace.id === value)?.id ?? 'off';
}

/** Puts a missed turn back before the midnight bell, unless the round already took enough. */
export function withRepeat(items: readonly ClockItem[], index: number, repeats: number) {
  if (repeats >= MAX_REPEATS || index >= items.length - 1) return null;
  const next = [...items];
  next.splice(items.length - 1, 0, items[index]);
  return next;
}
