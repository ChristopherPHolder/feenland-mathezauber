/**
 * The calendar, exactly: how long months are, leap years, which weekday a date is, and counting
 * days on and back. Everything is whole-number arithmetic on a count of days, so there are no
 * time zones, no clock changes and no `Date`. The week starts on Monday, as in the school book.
 */

/** 1 is Monday, 7 is Sunday. */
export type Weekday = 1 | 2 | 3 | 4 | 5 | 6 | 7;
export const WEEKDAYS: readonly Weekday[] = [1, 2, 3, 4, 5, 6, 7];
/** 1 is January, 12 is December. */
export type Month = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;
export const MONTHS: readonly Month[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

export interface CalendarDate {
  readonly year: number;
  readonly month: Month;
  readonly day: number;
}

export const isLeapYear = (year: number): boolean =>
  year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);

const LENGTHS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31] as const;

export function daysInMonth(year: number, month: Month): number {
  return month === 2 && isLeapYear(year) ? 29 : LENGTHS[month - 1]!;
}

/** A date that is in a calendar: not the 31st of June. */
export const exists = ({ year, month, day }: CalendarDate): boolean =>
  Number.isInteger(day) && day >= 1 && day <= daysInMonth(year, month);

/** No year has this day in this month, not even a leap year. */
export const neverExists = (month: Month, day: number): boolean =>
  day < 1 || day > (month === 2 ? 29 : LENGTHS[month - 1]!);

/** Days since 1 March of the year 0; the year is counted from March, so a leap day comes last. */
export function dayNumber({ year, month, day }: CalendarDate): number {
  const y = month > 2 ? year : year - 1;
  const m = (month + 9) % 12;
  return (
    365 * y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) +
    Math.floor((153 * m + 2) / 5) +
    day -
    1
  );
}

/** The date with this day number: the way back from `dayNumber`. */
export function dateOf(number: number): CalendarDate {
  const era = Math.floor(number / 146097);
  const inEra = number - era * 146097;
  const yearInEra = Math.floor(
    (inEra - Math.floor(inEra / 1460) + Math.floor(inEra / 36524) - Math.floor(inEra / 146096)) /
      365,
  );
  const inYear =
    inEra - (365 * yearInEra + Math.floor(yearInEra / 4) - Math.floor(yearInEra / 100));
  const m = Math.floor((5 * inYear + 2) / 153);
  const day = inYear - Math.floor((153 * m + 2) / 5) + 1;
  const month = (m < 10 ? m + 3 : m - 9) as Month;
  return { year: yearInEra + era * 400 + (month <= 2 ? 1 : 0), month, day };
}

export const addDays = (date: CalendarDate, days: number): CalendarDate =>
  dateOf(dayNumber(date) + days);

/** The nights between two dates: how often somebody sleeps until then. */
export const sleepsBetween = (from: CalendarDate, to: CalendarDate): number =>
  dayNumber(to) - dayNumber(from);

export const sameDate = (a: CalendarDate, b: CalendarDate): boolean =>
  a.year === b.year && a.month === b.month && a.day === b.day;

/** 1 March of the year 0 was a Wednesday. */
export const weekdayOf = (date: CalendarDate): Weekday =>
  (((((dayNumber(date) + 2) % 7) + 7) % 7) + 1) as Weekday;

/** The weekday so many days on (or back): the week is a ring of seven. */
export const shiftWeekday = (weekday: Weekday, days: number): Weekday =>
  (((((weekday - 1 + days) % 7) + 7) % 7) + 1) as Weekday;

/** The month so many months on (or back): after December comes January. */
export const shiftMonth = (month: Month, months: number): Month =>
  (((((month - 1 + months) % 12) + 12) % 12) + 1) as Month;

/** The first of the month after this one. */
export const nextMonth = ({ year, month }: Pick<CalendarDate, 'year' | 'month'>): CalendarDate => ({
  year: month === 12 ? year + 1 : year,
  month: shiftMonth(month, 1),
  day: 1,
});

/** The 1st, 2nd … Tuesday of a month, or null when the month has no such one. */
export function nthWeekday(
  year: number,
  month: Month,
  weekday: Weekday,
  nth: number,
): CalendarDate | null {
  const first = weekdayOf({ year, month, day: 1 });
  const day = 1 + ((weekday - first + 7) % 7) + (nth - 1) * 7;
  return day <= daysInMonth(year, month) ? { year, month, day } : null;
}

/** The last Tuesday of a month. */
export function lastWeekday(year: number, month: Month, weekday: Weekday): CalendarDate {
  return nthWeekday(year, month, weekday, 5) ?? nthWeekday(year, month, weekday, 4)!;
}

/**
 * The next time a day of the year comes round, today included. The 29th of February waits for
 * the next leap year.
 */
export function nextTime(month: Month, day: number, today: CalendarDate): CalendarDate | null {
  if (neverExists(month, day)) return null;
  for (let year = today.year; year <= today.year + 8; year++) {
    const date = { year, month, day };
    if (exists(date) && sleepsBetween(today, date) >= 0) return date;
  }
  return null;
}

/** The four seasons as the school book has them: three whole months each. */
export type Season = 'spring' | 'summer' | 'autumn' | 'winter';
export const SEASONS: readonly Season[] = ['spring', 'summer', 'autumn', 'winter'];

export const seasonOf = (month: Month): Season => SEASONS[Math.floor(((month + 9) % 12) / 3)]!;
/** In the order they come: winter begins in December. */
export const monthsOf = (season: Season): readonly Month[] => {
  const first = SEASONS.indexOf(season) * 3 + 3;
  return [0, 1, 2].map((on) => (((first + on - 1) % 12) + 1) as Month);
};
export const shiftSeason = (season: Season, by: number): Season =>
  SEASONS[(((SEASONS.indexOf(season) + by) % 4) + 4) % 4]!;
