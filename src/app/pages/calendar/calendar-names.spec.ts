import { describe, expect, it } from 'vite-plus/test';
import type { Locale } from '../../core/messages';
import { MONTHS, SEASONS, WEEKDAYS } from './calendar-dates';
import {
  dateName,
  fullDate,
  monthName,
  nthName,
  pageName,
  seasonName,
  shortWeekday,
  weekdayName,
} from './calendar-names';

const LOCALES: readonly Locale[] = ['en', 'de', 'es', 'fr'];

describe('how each language writes the calendar', () => {
  it('writes a date', () => {
    const written = (day: number) => LOCALES.map((locale) => dateName(locale, { month: 3, day }));
    expect(written(17)).toEqual(['17 March', '17. März', '17 de marzo', '17 mars']);
    expect(written(1)).toEqual(['1 March', '1. März', '1 de marzo', '1er mars']);
    expect(written(2)).toEqual(['2 March', '2. März', '2 de marzo', '2 mars']);
    expect(written(21)).toEqual(['21 March', '21. März', '21 de marzo', '21 mars']);
  });

  it('writes a date with its weekday', () => {
    expect(LOCALES.map((locale) => fullDate(locale, { month: 3, day: 18 }, 4))).toEqual([
      'Thursday, 18 March',
      'Donnerstag, 18. März',
      'jueves, 18 de marzo',
      'jeudi 18 mars',
    ]);
    expect(LOCALES.map((locale) => fullDate(locale, { month: 5, day: 1 }, 6))).toEqual([
      'Saturday, 1 May',
      'Samstag, 1. Mai',
      'sábado, 1 de mayo',
      'samedi 1er mai',
    ]);
  });

  it('writes the sign over a page', () => {
    expect(LOCALES.map((locale) => pageName(locale, { year: 2027, month: 1 }))).toEqual([
      'January 2027',
      'Jänner 2027',
      'enero de 2027',
      'janvier 2027',
    ]);
  });

  it('writes a date that does not exist like any other', () => {
    expect(LOCALES.map((locale) => dateName(locale, { month: 6, day: 31 }))).toEqual([
      '31 June',
      '31. Juni',
      '31 de junio',
      '31 juin',
    ]);
  });

  it('starts weekdays and months small in Spanish and French, big in English and German', () => {
    for (const locale of LOCALES) {
      const names = [
        ...WEEKDAYS.map((day) => weekdayName(locale, day)),
        ...MONTHS.map((month) => monthName(locale, month)),
      ];
      expect(new Set(names).size).toBe(19);
      for (const name of names) {
        const big = name[0] === name[0]!.toUpperCase();
        expect(big, name).toBe(locale === 'en' || locale === 'de');
      }
    }
  });

  it('starts the week on Monday, and shortens each weekday to its own beginning', () => {
    expect(LOCALES.map((locale) => weekdayName(locale, 1))).toEqual([
      'Monday',
      'Montag',
      'lunes',
      'lundi',
    ]);
    for (const locale of LOCALES) {
      expect(new Set(WEEKDAYS.map((day) => shortWeekday(locale, day))).size).toBe(7);
      for (const day of WEEKDAYS)
        expect(weekdayName(locale, day).startsWith(shortWeekday(locale, day))).toBe(true);
    }
  });

  it('counts the 1st to the 12th', () => {
    for (const locale of LOCALES) {
      const all = MONTHS.map((nth) => nthName(locale, nth));
      expect(all.every(Boolean)).toBe(true);
      expect(new Set(all).size).toBe(12);
      expect(new Set(SEASONS.map((season) => seasonName(locale, season))).size).toBe(4);
    }
    expect([1, 2, 3, 4, 11].map((nth) => nthName('en', nth))).toEqual([
      '1st',
      '2nd',
      '3rd',
      '4th',
      '11th',
    ]);
    expect([1, 2, 3].map((nth) => nthName('fr', nth))).toEqual(['1er', '2e', '3e']);
  });
});
