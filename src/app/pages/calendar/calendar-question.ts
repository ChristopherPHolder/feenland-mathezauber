import type { Locale } from '../../core/messages';
import { weekdayOf } from './calendar-dates';
import { type CalendarMessageKey, calendarText } from './calendar-messages';
import {
  dateName,
  digitsName,
  fullDate,
  monthName,
  nthName,
  seasonName,
  theSeason,
  weekdayName,
} from './calendar-names';
import { type Answer, meaningOf, type Said, type Task, type TaskKind } from './calendar-tasks';

/** The sentence a visitor says. Each one is a whole sentence of its language. */
export function questionKey(
  task: Pick<Task, 'kind' | 'said' | 'back' | 'own'>,
): CalendarMessageKey {
  const { kind, said, back, own } = task;
  const n = said.n ?? 1;
  switch (kind) {
    case 'near':
      return n === 1
        ? back
          ? 'askYesterday'
          : 'askTomorrow'
        : back
          ? 'askDayBefore'
          : 'askDayAfter';
    case 'nearBack':
      return back ? 'askTodayYesterday' : 'askTodayTomorrow';
    case 'days':
    case 'weeks':
      return back ? 'askDaysAgo' : 'askInDays';
    case 'next':
      return n > 1 ? 'askMonthsLater' : back ? 'askBefore' : 'askAfter';
    case 'sign':
      return 'askSign';
    case 'nth':
      return said.nth === 12 ? 'askLastMonth' : 'askNth';
    case 'place':
      return 'askPlace';
    case 'three':
      return `askThree_${said.season!}`;
    case 'seasonNext':
      return back ? 'askSeasonBefore' : 'askSeasonAfter';
    case 'seasonIn':
      return 'askSeasonIn';
    case 'long':
      return 'askLong';
    case 'withDays':
      return 'askWithDays';
    case 'shortest':
      return 'askShortest';
    case 'door':
      return own ? `askDoor_${own}` : 'askDoor';
    case 'weekday':
      return own ? `askWeekday_${own}` : 'askWeekday';
    case 'nthDay':
      return 'askNthDay';
    case 'lastDay':
      return 'askLastDay';
    case 'weekLater':
      return n > 1
        ? back
          ? 'askWeeksBefore'
          : 'askWeeksLater'
        : back
          ? 'askWeekBefore'
          : 'askWeekLater';
    case 'after':
    case 'over':
      return back ? 'askDaysBefore' : 'askDaysAfter';
    case 'sleeps':
    case 'overSleeps':
      return 'askSleeps';
    case 'overDate':
      return 'askOverDate';
    case 'fake':
      return 'askFake';
    case 'monthEnd':
      return 'askMonthEnd';
    case 'digitMonth':
      return 'askDigitMonth';
    case 'digitDate':
      return 'askDigitDate';
    case 'inDigits':
      return 'askInDigits';
    case 'row':
      return 'askRow';
    case 'soon':
      return 'askSoon';
    case 'every':
      return 'askEvery';
    case 'howMany':
      return 'askHowMany';
    case 'rhythm':
      return 'askRhythm';
    case 'named':
      return 'askNamed';
    case 'column':
      return 'askColumn';
    case 'lostPage':
      return 'askLostPage';
    case 'startsOn':
      return 'askStartsOn';
    case 'secret':
      return `askSecret_${said.clue!}`;
  }
}

function values(locale: Locale, said: Said): Record<string, string | number> {
  const found: Record<string, string | number> = {};
  if (said.weekday) found['weekday'] = weekdayName(locale, said.weekday);
  if (said.month) found['month'] = monthName(locale, said.month);
  if (said.season) found['theSeason'] = theSeason(locale, said.season);
  if (said.other) found['other'] = weekdayName(locale, said.other);
  if (said.date) {
    found['date'] = dateName(locale, said.date);
    found['digits'] = digitsName(locale, said.date);
  }
  if (said.to) found['to'] = dateName(locale, said.to);
  if (said.nth) found['nth'] = nthName(locale, said.nth);
  if (said.times) found['times'] = said.times;
  if (said.n !== undefined) found['n'] = said.n;
  return found;
}

export function question(
  locale: Locale,
  task: Pick<Task, 'kind' | 'said' | 'back' | 'own'>,
): string {
  return calendarText(locale, questionKey(task), values(locale, task.said));
}

/** Kinds whose numbers are days of a month, not nights. */
const DAYS: readonly TaskKind[] = ['long', 'withDays', 'shortest'];

/** What is written on a card: "5 sleeps", "30 days", "the 5th month", "31 April", "May". */
export function cardText(locale: Locale, kind: TaskKind, answer: Answer): string {
  const meaning = meaningOf(answer);
  switch (meaning.is) {
    case 'weekday':
      return weekdayName(locale, meaning.weekday);
    case 'month':
      return monthName(locale, meaning.month);
    case 'season':
      return seasonName(locale, meaning.season);
    case 'date':
      return (kind === 'inDigits' ? digitsName : dateName)(locale, meaning.date);
    case 'place':
      return calendarText(locale, 'cardPlace', { nth: nthName(locale, meaning.n) });
    case 'number': {
      const { n } = meaning;
      if (kind === 'howMany') return `${n}`;
      if (DAYS.includes(kind))
        return calendarText(locale, n === 28 ? 'cardDays28' : 'cardDays', { n });
      return calendarText(locale, n === 1 ? 'cardSleep' : 'cardSleeps', { n });
    }
  }
}

/** The name of a place in the scene: "Wednesday, 17 March", "Tuesday", "May". */
export function placeName(locale: Locale, answer: Answer): string {
  const meaning = meaningOf(answer);
  return meaning.is === 'date'
    ? fullDate(locale, meaning.date, weekdayOf(meaning.date))
    : cardText(locale, 'door', answer);
}
