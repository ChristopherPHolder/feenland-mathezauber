import { computed, Service } from '@angular/core';
import { saved } from '../../core/saved';
import { type CalendarDate, type Month, neverExists, nextTime } from './calendar-dates';
import type { OwnDay } from './calendar-tasks';

/** Kept for this device only: the key is never sent to an account (`isSyncedKey`). */
const KEY = 'feenland.this-device.calendar-days.v1';
export const FAMILY_DAYS = 3;

export interface OwnDays {
  readonly version: 1;
  readonly days: readonly OwnDay[];
}

export function parseOwnDays(value: unknown): OwnDays {
  const raw = value as { version?: unknown; days?: unknown } | null;
  if (!raw || typeof raw !== 'object' || raw.version !== 1 || !Array.isArray(raw.days))
    return { version: 1, days: [] };
  const known = raw.days.filter((day): day is OwnDay => {
    if (!day || typeof day !== 'object') return false;
    const { kind, month, day: number } = day as Record<string, unknown>;
    return (
      (kind === 'birthday' || kind === 'family') &&
      Number.isInteger(month) &&
      Number.isInteger(number) &&
      (month as number) >= 1 &&
      (month as number) <= 12 &&
      !neverExists(month as Month, number as number)
    );
  });
  return {
    version: 1,
    days: tidy(known.map(({ kind, month, day }) => ({ kind, month, day }))),
  };
}

/** One birthday, a few family days, and none of them twice. */
function tidy(days: readonly OwnDay[]): OwnDay[] {
  const birthday = days.filter(({ kind }) => kind === 'birthday').slice(-1);
  const seen = new Set<string>();
  const family = days.filter(({ kind, month, day }) => {
    const key = `${month}-${day}`;
    if (kind !== 'family' || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  return [...birthday, ...family.slice(0, FAMILY_DAYS)];
}

/**
 * The days a child looks forward to: their birthday and a few family days, without a year.
 * They belong to the player who put them in, and they never leave this device.
 */
@Service()
export class CalendarDaysStore {
  private readonly state = saved(KEY, parseOwnDays);
  readonly days = computed(() => this.state().days);
  readonly saveFailed = this.state.saveFailed;

  add(day: OwnDay) {
    this.state.set({ version: 1, days: tidy([...this.days(), day]) });
  }
  /** All of them at once, as they stand on the page where they are put in. */
  keep(days: readonly OwnDay[]) {
    this.state.set({ version: 1, days: tidy(days) });
  }
  remove(day: OwnDay) {
    this.state.set({ version: 1, days: this.days().filter((one) => one !== day) });
  }
}

/** Today by the clock of this device, only for the page with the child's own days. */
export function todayOf(now: Date): CalendarDate {
  return { year: now.getFullYear(), month: (now.getMonth() + 1) as Month, day: now.getDate() };
}
export const nextOf = ({ month, day }: OwnDay, today: CalendarDate): CalendarDate =>
  // Days no year has were thrown out when the save was read.
  nextTime(month, day, today)!;
