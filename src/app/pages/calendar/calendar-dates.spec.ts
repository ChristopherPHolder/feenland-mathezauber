import { describe, expect, it } from 'vite-plus/test';
import {
  addDays,
  type CalendarDate,
  dateOf,
  dayNumber,
  daysInMonth,
  exists,
  isLeapYear,
  lastWeekday,
  type Month,
  MONTHS,
  monthsOf,
  neverExists,
  nextMonth,
  nextTime,
  nthWeekday,
  sameDate,
  SEASONS,
  seasonOf,
  shiftMonth,
  shiftSeason,
  shiftWeekday,
  sleepsBetween,
  WEEKDAYS,
  weekdayOf,
} from './calendar-dates';

const DAY = 86_400_000;
const utc = ({ year, month, day }: CalendarDate) => Date.UTC(year, month - 1, day);
const fromUtc = (ms: number): CalendarDate => {
  const date = new Date(ms);
  return {
    year: date.getUTCFullYear(),
    month: (date.getUTCMonth() + 1) as Month,
    day: date.getUTCDate(),
  };
};

describe('the calendar', () => {
  it('agrees with the platform on every single day from 1899 to 2101', () => {
    const start = Date.UTC(1899, 0, 1);
    const end = Date.UTC(2101, 11, 31);
    const zero = dayNumber(fromUtc(start));
    const wrong: string[] = [];
    for (let ms = start, index = 0; ms <= end; ms += DAY, index++) {
      const date = fromUtc(ms);
      const weekday = new Date(ms).getUTCDay() || 7;
      if (
        dayNumber(date) !== zero + index ||
        !sameDate(dateOf(zero + index), date) ||
        weekdayOf(date) !== weekday
      )
        wrong.push(new Date(ms).toISOString());
    }
    expect(wrong).toEqual([]);
  });

  it('knows how long every month is, in every year', () => {
    for (let year = 1890; year <= 2110; year++) {
      for (const month of MONTHS)
        expect(daysInMonth(year, month), `${year}-${month}`).toBe(
          new Date(Date.UTC(year, month, 0)).getUTCDate(),
        );
      expect(isLeapYear(year)).toBe(daysInMonth(year, 2) === 29);
    }
    expect([1900, 2000, 2024, 2023, 2100].map(isLeapYear)).toEqual([
      false,
      true,
      true,
      false,
      false,
    ]);
  });

  it('counts days on and back over months and years', () => {
    for (let index = 0; index < 4000; index++) {
      const from = dateOf(dayNumber({ year: 1900, month: 1, day: 1 }) + index * 18);
      const days = ((index * 37) % 801) - 400;
      const to = addDays(from, days);
      expect(utc(to) - utc(from)).toBe(days * DAY);
      expect(sleepsBetween(from, to)).toBe(days);
      expect(shiftWeekday(weekdayOf(from), days)).toBe(weekdayOf(to));
    }
    expect(addDays({ year: 2023, month: 2, day: 27 }, 3)).toEqual({ year: 2023, month: 3, day: 2 });
    expect(addDays({ year: 2024, month: 2, day: 27 }, 3)).toEqual({ year: 2024, month: 3, day: 1 });
    expect(addDays({ year: 2026, month: 12, day: 30 }, 4)).toEqual({
      year: 2027,
      month: 1,
      day: 3,
    });
  });

  it('has the weekdays of the days everybody can look up', () => {
    expect(weekdayOf({ year: 2000, month: 1, day: 1 })).toBe(6);
    expect(weekdayOf({ year: 1969, month: 7, day: 20 })).toBe(7);
    expect(weekdayOf({ year: 2026, month: 12, day: 24 })).toBe(4);
  });

  it('finds the nth and the last weekday of a month', () => {
    for (let year = 1996; year <= 2032; year++)
      for (const month of MONTHS)
        for (const weekday of WEEKDAYS) {
          const days = Array.from({ length: daysInMonth(year, month) }, (_, at) => at + 1).filter(
            (day) => new Date(Date.UTC(year, month - 1, day)).getUTCDay() === weekday % 7,
          );
          for (const nth of [1, 2, 3, 4, 5])
            expect(nthWeekday(year, month, weekday, nth)?.day).toBe(days[nth - 1]);
          expect(lastWeekday(year, month, weekday).day).toBe(days.at(-1));
        }
  });

  it('knows which dates are in no calendar', () => {
    expect(exists({ year: 2027, month: 6, day: 31 })).toBe(false);
    expect(exists({ year: 2027, month: 2, day: 29 })).toBe(false);
    expect(exists({ year: 2028, month: 2, day: 29 })).toBe(true);
    // Some years have it, so it is not one that never comes.
    expect(neverExists(2, 29)).toBe(false);
    expect(neverExists(2, 30)).toBe(true);
    const never = MONTHS.filter((month) => neverExists(month, 31));
    expect(never).toEqual([2, 4, 6, 9, 11]);
  });

  it('goes round: the months, the seasons and the turn of the year', () => {
    expect(shiftMonth(12, 1)).toBe(1);
    expect(shiftMonth(1, -1)).toBe(12);
    expect(nextMonth({ year: 2027, month: 12 })).toEqual({ year: 2028, month: 1, day: 1 });
    expect(shiftSeason('winter', 1)).toBe('spring');
    expect(shiftSeason('spring', -1)).toBe('winter');
    expect(SEASONS.map((season) => [...monthsOf(season)])).toEqual([
      [3, 4, 5],
      [6, 7, 8],
      [9, 10, 11],
      [1, 2, 12],
    ]);
    expect(MONTHS.map(seasonOf)[11]).toBe('winter');
  });

  it('finds the next time a day comes round', () => {
    const today = { year: 2026, month: 12, day: 24 } as const;
    expect(nextTime(12, 24, today)).toEqual(today);
    expect(nextTime(12, 23, today)).toEqual({ year: 2027, month: 12, day: 23 });
    expect(nextTime(3, 17, today)).toEqual({ year: 2027, month: 3, day: 17 });
    expect(nextTime(2, 29, today)).toEqual({ year: 2028, month: 2, day: 29 });
    expect(nextTime(2, 29, { year: 2097, month: 1, day: 1 })).toEqual({
      year: 2104,
      month: 2,
      day: 29,
    });
    expect(nextTime(4, 31, today)).toBeNull();
  });
});
