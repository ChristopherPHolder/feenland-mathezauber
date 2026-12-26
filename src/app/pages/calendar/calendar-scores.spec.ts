import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vite-plus/test';
import { isSyncedKey } from '../../core/players/player-storage';
import { type CalendarDate, MONTHS } from './calendar-dates';
import { CalendarDaysStore, nextOf, parseOwnDays, todayOf } from './calendar-days-store';
import { ALL_THINGS, CalendarScores, parseCalendar, PER_MONTH } from './calendar-scores';

beforeEach(() => localStorage.clear());

describe('CalendarScores', () => {
  it('fills the window of the month a door was found in', () => {
    const scores = TestBed.inject(CalendarScores);
    expect(scores.collect(5)).toEqual({ month: 5, nr: 0 });
    expect(scores.collect(5)).toEqual({ month: 5, nr: 1 });
    expect(scores.collect(2)).toEqual({ month: 2, nr: 0 });
    expect(scores.things()).toBe(3);
    expect(parseCalendar(JSON.parse(localStorage.getItem('feenland.calendar.v1')!)).house).toEqual({
      5: 2,
      2: 1,
    });
  });

  it('gives something of another month once a window is full, until the house is', () => {
    const scores = TestBed.inject(CalendarScores);
    for (let nr = 0; nr < PER_MONTH; nr++) expect(scores.collect(5)).toEqual({ month: 5, nr });
    expect(scores.collect(5)).toEqual({ month: 1, nr: 0 });
    for (let more = scores.things(); more < ALL_THINGS; more++)
      expect(scores.collect(5)).not.toBeNull();
    expect(scores.house().every(({ count }) => count === PER_MONTH)).toBe(true);
    expect(scores.collect(5)).toBeNull();
  });

  it('keeps the best score and drops what is damaged', () => {
    const scores = TestBed.inject(CalendarScores);
    expect(scores.finish('calendar-3', 120)).toBe(true);
    expect(scores.finish('calendar-3', 90)).toBe(false);
    expect(scores.best()).toEqual({ 'calendar-3': 120 });
    expect(parseCalendar('x')).toEqual({ version: 1, best: {}, house: {} });
    expect(
      parseCalendar({
        version: 1,
        best: { 'calendar-14': 5, 'calendar-20': 6, 'calendar-21': 5, 'post-1': 9 },
        house: { 1: 4, 2: 5, 13: 1 },
      }),
    ).toEqual({ version: 1, best: { 'calendar-14': 5, 'calendar-20': 6 }, house: { 1: 4 } });
    expect(MONTHS).toHaveLength(12);
  });
});

describe('CalendarDaysStore', () => {
  it('keeps one birthday and three family days, without a year', () => {
    const store = TestBed.inject(CalendarDaysStore);
    store.add({ kind: 'birthday', month: 3, day: 17 });
    store.add({ kind: 'birthday', month: 3, day: 18 });
    for (const day of [1, 1, 2, 3, 4]) store.add({ kind: 'family', month: 6, day });
    expect(store.days()).toEqual([
      { kind: 'birthday', month: 3, day: 18 },
      { kind: 'family', month: 6, day: 1 },
      { kind: 'family', month: 6, day: 2 },
      { kind: 'family', month: 6, day: 3 },
    ]);
    store.remove(store.days()[0]!);
    expect(store.days().every(({ kind }) => kind === 'family')).toBe(true);
    const keys = Object.keys(localStorage);
    expect(keys).toHaveLength(1);
    expect(isSyncedKey(keys[0]!)).toBe(false);
  });

  it('drops days no year has', () => {
    const day = (month: number, number: number) => ({ kind: 'family', month, day: number });
    expect(
      parseOwnDays({
        version: 1,
        days: [day(2, 29), day(2, 30), day(4, 31), day(13, 1), day(1, 0), { kind: 'x' }, null],
      }).days,
    ).toEqual([day(2, 29)]);
    expect(parseOwnDays(null).days).toEqual([]);
  });

  it('finds the next time a day comes round, by the clock on the wall', () => {
    const today: CalendarDate = todayOf(new Date(2026, 11, 24, 23, 30));
    expect(today).toEqual({ year: 2026, month: 12, day: 24 });
    const next = (month: 1 | 2 | 12, day: number) => nextOf({ kind: 'family', month, day }, today);
    expect(next(12, 24)).toEqual(today);
    expect(next(12, 23)).toEqual({ year: 2027, month: 12, day: 23 });
    expect(next(2, 29)).toEqual({ year: 2028, month: 2, day: 29 });
  });
});
