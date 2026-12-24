import { Component, computed, inject, signal } from '@angular/core';
import { LocaleService } from '../../core/locale';
import { type Month, MONTHS, neverExists, sleepsBetween, weekdayOf } from './calendar-dates';
import { CalendarDaysStore, FAMILY_DAYS, nextOf, todayOf } from './calendar-days-store';
import { type CalendarMessageKey, calendarText } from './calendar-messages';
import { dateName, monthName, weekdayName, whole } from './calendar-names';
import type { OwnDay } from './calendar-tasks';

interface Row {
  readonly kind: OwnDay['kind'];
  readonly day: number | null;
  readonly month: Month | null;
}

/**
 * Where a child puts in the days they look forward to: a birthday and up to three family days.
 * Only a day and a month, never a year. They stay on this device (`CalendarDaysStore`), and
 * each one says at once which weekday it is next and how many more sleeps it takes.
 */
@Component({
  selector: 'app-calendar-own-days',
  template: `<p class="help">{{ t('ownHelp') }}</p>
    <ul>
      @for (row of shown(); track $index) {
        <li>
          <fieldset>
            <legend>{{ t(row.kind === 'birthday' ? 'ownBirthday' : 'ownFamily') }}</legend>
            <label>
              <span class="sr-only">{{ t('ownDay') }}</span>
              <select class="day" (change)="put($index, { day: number($event) })">
                <option value="" [selected]="row.day === null">{{ t('ownDay') }}</option>
                @for (day of daysFor(row.month); track day) {
                  <option [value]="day" [selected]="row.day === day">{{ day }}</option>
                }
              </select>
            </label>
            <label>
              <span class="sr-only">{{ t('ownMonth') }}</span>
              <select class="month" (change)="put($index, { month: number($event) })">
                <option value="" [selected]="row.month === null">{{ t('ownMonth') }}</option>
                @for (month of months; track month) {
                  <option [value]="month" [selected]="row.month === month">
                    {{ name(month) }}
                  </option>
                }
              </select>
            </label>
            @if (row.day !== null || row.month !== null) {
              <button type="button" [attr.aria-label]="t('ownRemove')" (click)="clear($index)">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
              </button>
            }
          </fieldset>
          <p class="next" role="status">{{ when(row) }}</p>
        </li>
      }
    </ul>`,
  styles: `
    :host {
      display: block;
      justify-self: stretch;
    }
    .help {
      margin: 0 0 10px;
      line-height: 1.4;
    }
    ul {
      display: grid;
      gap: 10px;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    li {
      padding: 8px 12px 10px;
      border: 2px solid var(--parchment-deep);
      border-radius: var(--radius-chip);
      background: var(--parchment);
    }
    fieldset {
      display: flex;
      gap: 8px;
      min-width: 0;
      margin: 0;
      padding: 0;
      border: 0;
    }
    legend {
      margin-bottom: 4px;
      padding: 0;
      font-weight: 700;
    }
    label {
      flex: 1 1 0;
      min-width: 0;
    }
    label:first-of-type {
      flex-grow: 0.6;
    }
    select {
      box-sizing: border-box;
      width: 100%;
      min-height: 46px;
      padding: 0 10px;
      border: 2px solid #7d7466;
      border-radius: 12px;
      background: var(--paper);
      color: var(--ink);
      font: 600 17px/1.2 var(--font-sans);
    }
    select:focus-visible,
    button:focus-visible {
      outline: 3px solid var(--focus);
      outline-offset: 2px;
    }
    button {
      display: grid;
      place-items: center;
      flex: none;
      width: 46px;
      height: 46px;
      padding: 0;
      border: 2px solid #7d7466;
      border-radius: 12px;
      background: var(--paper);
      cursor: pointer;
    }
    button svg {
      width: 20px;
      height: 20px;
      stroke: var(--ink);
      stroke-width: 3;
      stroke-linecap: round;
    }
    .next {
      margin: 6px 0 0;
      font-weight: 600;
      line-height: 1.3;
    }
    .next:empty {
      display: none;
    }
  `,
})
export class CalendarOwnDays {
  private readonly i = inject(LocaleService);
  private readonly store = inject(CalendarDaysStore);
  protected readonly months = MONTHS;
  private readonly today = todayOf(new Date());

  private readonly rows = signal<readonly Row[]>(this.stored());
  /** The birthday, the family days there are, and one more to fill in. */
  protected readonly shown = computed(() => {
    const rows = this.rows();
    const last = rows.map(({ day, month }) => day !== null || month !== null).lastIndexOf(true);
    return rows.slice(0, Math.max(2, last + 2));
  });

  private stored(): Row[] {
    const days = this.store.days();
    const birthday = days.find(({ kind }) => kind === 'birthday');
    const family = days.filter(({ kind }) => kind === 'family');
    return [
      birthday ?? { kind: 'birthday', day: null, month: null },
      ...Array.from(
        { length: FAMILY_DAYS },
        (_, at): Row => family[at] ?? { kind: 'family', day: null, month: null },
      ),
    ];
  }

  protected t(key: CalendarMessageKey, values: Record<string, string | number> = {}) {
    return calendarText(this.i.locale(), key, values);
  }
  protected name(month: Month) {
    return monthName(this.i.locale(), month);
  }
  /** Only days the month has, in a leap year too. */
  protected daysFor(month: Month | null): number[] {
    return Array.from({ length: 31 }, (_, at) => at + 1).filter(
      (day) => month === null || !neverExists(month, day),
    );
  }
  protected number(event: Event) {
    const { value } = event.target as HTMLSelectElement;
    return value ? Number(value) : null;
  }

  protected put(index: number, change: { day?: number | null; month?: number | null }) {
    this.rows.update((rows) =>
      rows.map((row, at) => {
        if (at !== index) return row;
        const next = { ...row, ...change } as Row;
        // The 31st of a month that has none: the day is asked for again.
        const lost = next.day !== null && next.month !== null && neverExists(next.month, next.day);
        return lost ? { ...next, day: null } : next;
      }),
    );
    this.save();
  }
  protected clear(index: number) {
    this.rows.update((rows) =>
      rows.map((row, at) => (at === index ? { ...row, day: null, month: null } : row)),
    );
    this.save();
  }
  private save() {
    this.store.keep(
      this.rows().flatMap(({ kind, day, month }) =>
        day !== null && month !== null ? [{ kind, day, month }] : [],
      ),
    );
  }

  /** "17 March is a Wednesday. 84 more sleeps!" */
  protected when({ kind, day, month }: Row): string {
    if (day === null || month === null) return '';
    const locale = this.i.locale();
    const next = nextOf({ kind, day, month }, this.today);
    const n = sleepsBetween(this.today, next);
    const date = dateName(locale, next);
    const says = this.t('ownNext', { date, weekday: weekdayName(locale, weekdayOf(next)) });
    if (n === 0) return `${says} ${this.t('ownToday')}`;
    return whole(`${says} ${n === 1 ? this.t('ownSleep') : this.t('ownSleeps', { n })}`);
  }
}
