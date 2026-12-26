import { computed, Service } from '@angular/core';
import { isLevelOf } from '../../core/level-cards';
import { saved } from '../../core/saved';
import { type Month, MONTHS } from './calendar-dates';
import { calendarLevels } from './calendar-levels';

const KEY = 'feenland.calendar.v1';

/** So many things live behind the windows of each month. */
export const PER_MONTH = 4;
export const ALL_THINGS = MONTHS.length * PER_MONTH;

/** One thing of the house: its month, and which of the month's four it is. */
export interface Thing {
  readonly month: Month;
  /** 0 to 3. */
  readonly nr: number;
}

export interface CalendarRecord {
  readonly version: 1;
  /** Most points per level. */
  readonly best: Readonly<Record<string, number>>;
  /** How many things of each month are in the house. */
  readonly house: Readonly<Partial<Record<Month, number>>>;
}

const empty = (): CalendarRecord => ({ version: 1, best: {}, house: {} });

function numbers(
  raw: unknown,
  isKey: (key: string) => boolean,
  most: number,
): Record<string, number> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  return Object.fromEntries(
    Object.entries(raw).filter(
      ([key, value]) =>
        isKey(key) &&
        Number.isInteger(value) &&
        (value as number) >= 0 &&
        (value as number) <= most,
    ),
  ) as Record<string, number>;
}

export function parseCalendar(value: unknown): CalendarRecord {
  if (!value || typeof value !== 'object' || (value as { version?: unknown }).version !== 1)
    return empty();
  const raw = value as Partial<Record<keyof CalendarRecord, unknown>>;
  return {
    version: 1,
    best: numbers(raw.best, (key) => isLevelOf(calendarLevels, key), Infinity),
    house: numbers(raw.house, (key) => MONTHS.some((month) => `${month}` === key), PER_MONTH),
  };
}

/**
 * What the Calendar House remembers between visits: best points per level and the things that
 * have come out of its doors. A door found in May brings the next thing of May.
 */
@Service()
export class CalendarScores {
  private readonly state = saved(KEY, parseCalendar);
  readonly best = computed(() => this.state().best);
  /** The house window by window: the month, and how many of its things are in. */
  readonly house = computed(() =>
    MONTHS.map((month) => ({ month, count: this.state().house[month] ?? 0 })),
  );
  readonly things = computed(() => this.house().reduce((sum, { count }) => sum + count, 0));

  /**
   * The next thing of this month. A month that is complete gives one of the emptiest month
   * instead, so no door is ever for nothing; null once the whole house is full.
   */
  collect(month: Month): Thing | null {
    const state = this.state();
    const count = (one: Month) => state.house[one] ?? 0;
    let from = month;
    if (count(month) >= PER_MONTH) {
      from = MONTHS.reduce((least, one) => (count(one) < count(least) ? one : least));
      if (count(from) >= PER_MONTH) return null;
    }
    const nr = count(from);
    this.state.set({ ...state, house: { ...state.house, [from]: nr + 1 } });
    return { month: from, nr };
  }

  /** Records a finished round and says whether it was a new best. */
  finish(levelId: string, score: number): boolean {
    const state = this.state();
    if ((state.best[levelId] ?? 0) >= score) return false;
    this.state.set({ ...state, best: { ...state.best, [levelId]: score } });
    return true;
  }
}
