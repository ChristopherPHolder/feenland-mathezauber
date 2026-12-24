import type { Locale } from '../../core/messages';
import { randomInt, shuffle, type Random } from '../../core/random';
import { EVENT_IDS, type EventId } from './clock-stages';
import { at, digital, hourOf, minuteOf } from './clock-time';

/**
 * "A day at the tower": three friends visit the tower and the child says who comes first, next
 * and last. Some times are on the 24-hour clock (15:30), some say the part of the day (7:30 in
 * the evening), so the smallest number is not always the earliest. Friends, not events: nobody
 * can guess that the firefly comes before the frog.
 */
export interface Visit {
  readonly friend: EventId;
  readonly time: number;
  /** Written as "3:30 in the afternoon" instead of 15:30. */
  readonly said: boolean;
}

/** The hour a child reads first: 3 for "3:30 in the afternoon", 15 for 15:30. */
export function writtenNumber({ time, said }: Pick<Visit, 'time' | 'said'>): number {
  return ((said ? hourOf(time) % 12 || 12 : hourOf(time)) * 60 + minuteOf(time)) % (24 * 60);
}

/** The visits from the first to the last of the day. */
export function inOrder(visits: readonly Visit[]): Visit[] {
  return [...visits].sort((a, b) => a.time - b.time);
}

/** Going by the numbers alone gives the wrong order. */
function tricky(visits: readonly Visit[]): boolean {
  const byNumber = [...visits].sort((a, b) => writtenNumber(a) - writtenNumber(b));
  return inOrder(visits).some((visit, index) => visit !== byNumber[index]);
}

const five = (random: Random) => 5 * randomInt(random, 0, 11);

function times(near: boolean, random: Random): number[] {
  if (near) {
    // One afternoon, all within an hour and a half: the minutes count too.
    const from = at(randomInt(random, 13, 17), five(random));
    const first = 5 * randomInt(random, 2, 9);
    return [from, from + first, from + first + 5 * randomInt(random, 2, 8)];
  }
  return [
    at(randomInt(random, 7, 11), five(random)),
    at(randomInt(random, 13, 17), five(random)),
    at(randomInt(random, 18, 20), five(random)),
  ];
}

/** Three visits in the order of the cards, which is never the right one. */
export function createVisits(near: boolean, last: EventId, random: Random): Visit[] {
  const friends = shuffle(
    random,
    EVENT_IDS.filter((id) => id !== last),
  ).slice(0, 2);
  for (;;) {
    const said = shuffle(random, [true, false, random() < 0.5]);
    const day = times(near, random).map((time, index) => ({
      friend: friends[index] ?? last,
      time,
      said: said[index]!,
    }));
    // The night owl comes after everyone else has gone to bed.
    if (last === 'midnight' && !near)
      day[2] = { ...day[2]!, time: at(randomInt(random, 21, 23), five(random)) };
    if (!tricky(day)) continue;
    const cards = shuffle(random, day);
    if (cards.some((visit, index) => visit !== day[index])) return cards;
  }
}

/** The part of the day as each language says it after a time, by the hour it starts at. */
const PARTS: Readonly<Record<Locale, readonly (readonly [number, string])[]>> = {
  en: [
    [0, 'in the morning'],
    [12, 'in the afternoon'],
    [18, 'in the evening'],
    [21, 'at night'],
  ],
  de: [
    [0, 'morgens'],
    [10, 'vormittags'],
    [12, 'nachmittags'],
    [18, 'abends'],
  ],
  es: [
    [0, 'de la mañana'],
    [12, 'de la tarde'],
    [20, 'de la noche'],
  ],
  fr: [
    [0, 'du matin'],
    [12, 'de l’après-midi'],
    [18, 'du soir'],
  ],
};

/** The part of the day that goes with a time, from 7 in the morning to midnight. */
export function dayPart(locale: Locale, time: number): string {
  const hour = hourOf(time);
  return PARTS[locale].filter(([from]) => from <= hour).at(-1)![1];
}

/** How a visit's time is written: "15:30", or "3:30" with its part of the day. */
export function visitText(locale: Locale, { time, said }: Visit): { time: string; part: string } {
  return said
    ? { time: digital(time), part: dayPart(locale, time) }
    : { time: digital(time, '24'), part: '' };
}

/**
 * Checks who is tapped next:
 * - `hour`: someone else comes at an earlier hour;
 * - `minutes`: someone else comes in the same hour, a few minutes sooner.
 */
export function checkVisit(
  visits: readonly Visit[],
  placed: readonly EventId[],
  friend: EventId,
): 'right' | 'hour' | 'minutes' {
  const [first] = inOrder(visits.filter((visit) => !placed.includes(visit.friend)));
  const tapped = visits.find((visit) => visit.friend === friend);
  if (!first || !tapped || tapped === first) return 'right';
  return hourOf(tapped.time) === hourOf(first.time) ? 'minutes' : 'hour';
}
