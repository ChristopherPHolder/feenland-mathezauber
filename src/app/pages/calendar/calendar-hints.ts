import type { Locale } from '../../core/messages';
import { exists } from './calendar-dates';
import { type CalendarMessageKey, calendarText } from './calendar-messages';
import { dateName } from './calendar-names';
import { placeName } from './calendar-question';
import { type Answer, meaningOf, type Task } from './calendar-tasks';

/**
 * After a miss: what the child has just opened, if there is something to say about it, and where
 * to look next. The first line may name what was tapped, because that is on the door anyway; no
 * line says the answer or counts to it.
 */
export function hintFor(locale: Locale, task: Task, picked: Answer, slips: number): string[] {
  const seen = saw(locale, task, picked);
  const look = calendarText(locale, lookAt(task, slips));
  return seen ? [seen, look] : [look];
}

function saw(locale: Locale, { kind, tap }: Task, picked: Answer): string | null {
  const meaning = meaningOf(picked);
  if (kind === 'monthEnd' && meaning.is === 'date') {
    const what = dateName(locale, meaning.date);
    if (!exists(meaning.date)) return calendarText(locale, 'sawNoDay', { what });
    // Only for a day far from the end; for the last but one it would say the answer.
    return meaning.date.day === 28 ? calendarText(locale, 'sawNotLast', { what }) : null;
  }
  if (kind === 'overDate' && meaning.is === 'date' && !exists(meaning.date))
    return calendarText(locale, 'sawNoDay', { what: dateName(locale, meaning.date) });
  if (kind === 'fake')
    return calendarText(locale, 'sawRealDay', {
      what: meaning.is === 'date' ? dateName(locale, meaning.date) : '',
    });
  if (tap === 'cards') return null;
  return calendarText(locale, 'sawPlace', { what: placeName(locale, picked) });
}

/** Where to look. A second miss gets another line where there is one. */
export function lookAt(task: Task, slips: number): CalendarMessageKey {
  const { kind, back, said, right } = task;
  const again = slips > 1;
  switch (kind) {
    case 'near':
      return again ? (back ? 'lookBack' : 'lookOn') : 'lookNear';
    case 'nearBack':
      return 'lookNearBack';
    case 'days':
      return back ? 'lookBack' : 'lookOn';
    case 'weeks':
      return again ? 'lookOn' : 'lookRound';
    case 'next': {
      const to = meaningOf(right[0]!);
      const from = said.month!;
      // Where the ring of the year closes, "row by row" would lead nowhere.
      if (to.is === 'month' && (back ? to.month > from : to.month < from) && !again)
        return 'lookRing';
      return back ? 'lookBefore' : 'lookRows';
    }
    case 'sign':
      return 'lookNeighbour';
    case 'nth':
    case 'place':
      return 'lookCount';
    case 'three':
      return again ? 'lookSeasons' : 'lookThree';
    case 'seasonNext':
      return 'lookSeasons';
    case 'seasonIn':
      return again ? 'lookSeasons' : 'lookWeather';
    case 'long':
    case 'withDays':
      return 'lookKnuckles';
    case 'shortest':
      return again ? 'lookShortest' : 'lookKnuckles';
    case 'door':
      return 'lookDoor';
    case 'weekday':
      return again && task.page?.blank.length ? 'lookDoor' : 'lookUp';
    case 'nthDay':
      return 'lookColumn';
    case 'lastDay':
      return 'lookLast';
    case 'weekLater':
      return back ? 'lookWeekBack' : 'lookWeek';
    case 'after':
      return back ? 'lookFirstBack' : 'lookFirst';
    case 'sleeps':
      return again ? 'lookNights' : 'lookStart';
    case 'over':
      return again ? (back ? 'lookFirstBack' : 'lookFirst') : back ? 'lookOverBack' : 'lookOver';
    case 'overSleeps':
      return again ? 'lookStart' : 'lookOver';
    case 'overDate':
      return again ? 'lookFirst' : 'lookEnd';
    case 'fake':
    case 'monthEnd':
      return 'lookKnuckles';
    case 'digitMonth':
    case 'digitDate':
    case 'inDigits':
      return 'lookDigits';
    case 'row':
      return 'lookRow';
    case 'soon': {
      const next = meaningOf(right[0]!);
      const over = next.is === 'date' && next.date.month < said.date!.month;
      return over && again ? 'lookRing' : 'lookSoon';
    }
    case 'every':
      return 'lookEvery';
    case 'howMany':
      return 'lookColumn';
    case 'rhythm':
      return 'lookRhythm';
    case 'named':
    case 'column':
      return again ? 'lookSame' : 'lookNamed';
    case 'lostPage':
      return again ? 'lookKnuckles' : 'lookLost';
    case 'startsOn':
      return 'lookStartsOn';
    case 'secret':
      return 'lookSecret';
  }
}
