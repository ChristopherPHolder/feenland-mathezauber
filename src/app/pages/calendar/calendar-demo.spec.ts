import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { LocaleService } from '../../core/locale';
import type { Locale } from '../../core/messages';
import { MotionPreference } from '../../core/motion';
import { exists, type Month, weekdayOf } from './calendar-dates';
import { CalendarDemo } from './calendar-demo';
import {
  type CalendarDemoKey,
  calendarDemoText,
  calendarDemoTranslations,
} from './calendar-demo-text';
import { knuckleOf } from './calendar-fists';
import { filmFrame, filmOf } from './calendar-films';
import { demoOf, type DemoKind } from './calendar-levels';
import { calendarStages, doorsOf, meaningOf } from './calendar-tasks';

const KINDS = [...new Set(calendarStages.map(({ stage }) => demoOf(stage)))];
const LOCALES: readonly Locale[] = ['en', 'de', 'es', 'fr'];

describe('the films of the Calendar House', () => {
  it('show for every level a question that level asks', () => {
    for (const { stage, orders } of calendarStages) {
      const { kind, tap } = filmOf(demoOf(stage)).task;
      expect(
        orders.some((order) => order.kind === kind),
        `level ${stage}: ${kind}`,
      ).toBe(true);
      expect(tap).toBeTruthy();
    }
  });

  it.each(KINDS)('%s: ends with the right door open and lasts under half a minute', (kind) => {
    const { task, shots } = filmOf(kind);
    const last = shots.at(-1)!;
    expect(last).toMatchObject({ caption: 'capOpen', found: true, slip: null });
    expect(last.picked).toEqual(task.right);
    expect(shots.reduce((ms, shot) => ms + shot.ms, 0)).toBeLessThan(26_000);
    for (const { ms } of shots) expect(ms).toBeGreaterThanOrEqual(500);
    // Nothing is given away before the finger taps.
    for (const shot of shots.slice(0, -1)) expect(shot.found).toBe(false);
  });

  it.each(KINDS)('%s: every finger lies on something that is there', (kind) => {
    const { task, shots } = filmOf(kind);
    const doors = task.page ? doorsOf(task.page).map(({ answer }) => answer) : [];
    const there = [...doors, ...task.cards, ...task.right];
    for (const { finger, slip } of shots) {
      const meaning = finger && meaningOf(finger);
      if (meaning && meaning.is === 'date') expect(there).toContain(finger);
      if (slip) expect(task.right).not.toContain(slip);
    }
    for (const { at } of task.hops) if (task.page) expect(there).toContain(at);
  });

  it('counts the made-up dates as they really are', () => {
    expect(weekdayOf({ year: 2027, month: 3, day: 17 })).toBe(3);
    expect(weekdayOf({ year: 2027, month: 6, day: 14 })).toBe(1);
    expect(exists({ year: 2027, month: 4, day: 31 })).toBe(false);
    for (const [kind, weekday] of [
      ['every', 3],
      ['secret', 5],
    ] as const)
      for (const { at } of filmOf(kind).task.hops) {
        const meaning = meaningOf(at);
        expect(meaning.is === 'date' && weekdayOf(meaning.date)).toBe(weekday);
      }
  });

  it('counts the months along the fists: long on a bump, short in a dip', () => {
    const long = [1, 3, 5, 7, 8, 10, 12];
    for (let month = 1; month <= 12; month++)
      expect(knuckleOf(month as Month).long).toBe(long.includes(month));
    const xs = Array.from({ length: 12 }, (_, index) => knuckleOf((index + 1) as Month).x);
    expect([...xs].sort((a, b) => a - b)).toEqual(xs);
  });

  it('writes the signs of the scene in the child’s language', () => {
    const film = filmOf('door');
    expect(filmFrame('de', film, film.shots[0]!).signs.page).toBe('März 2027');
    expect(filmFrame('fr', film, film.shots[0]!).signs.page).toBe('mars 2027');
  });

  it.each(LOCALES)('%s: has every text, with short captions', (locale) => {
    const keys = Object.keys(calendarDemoTranslations.en) as CalendarDemoKey[];
    expect(Object.keys(calendarDemoTranslations[locale]).sort()).toEqual([...keys].sort());
    for (const key of keys) {
      const text = calendarDemoText(locale, key);
      expect(text.trim(), key).not.toBe('');
      if (!key.startsWith('cap')) continue;
      const words = text.split(/\s+/).filter((word) => /[\p{L}\p{N}]/u.test(word));
      expect(words.length, text).toBeLessThanOrEqual(16);
    }
  });
});

describe('a film on the page', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.inject(LocaleService).select('en');
    TestBed.inject(MotionPreference).set(false);
  });
  afterEach(() => {
    TestBed.inject(MotionPreference).set(false);
    vi.useRealTimers();
  });

  function show(kind: DemoKind) {
    const fixture = TestBed.createComponent(CalendarDemo);
    fixture.componentRef.setInput('kind', kind);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    return {
      fixture,
      root,
      caption: () => root.querySelector('.caption-line:not(.sizer)')?.textContent?.trim(),
      button: () => root.querySelector<HTMLButtonElement>('ui-film-controls button')!,
      wait: (ms: number) => {
        vi.advanceTimersByTime(ms);
        fixture.detectChanges();
      },
    };
  }
  const en = calendarDemoTranslations.en;

  it.each(KINDS)('%s: plays by itself once and rests on the open door', (kind) => {
    const film = show(kind);
    const dot = () => film.root.querySelector('ui-film-controls li.on')?.textContent?.trim();
    expect(film.caption()).not.toBe(en.capOpen);
    expect(dot()).toBe('1');
    film.wait(60_000);
    expect(film.caption()).toBe(en.capOpen);
    expect(dot()).toBe(String(film.root.querySelectorAll('ui-film-controls li').length));
    film.wait(60_000);
    expect(film.caption()).toBe(en.capOpen);
    expect(film.button().getAttribute('aria-label')).toBe(en.demoReplay);
    expect(film.root.querySelector('.film')!.getAttribute('aria-hidden')).toBe('true');
    expect(film.root.querySelector('.sr-only')!.textContent).toContain('Tilo');
  });

  it('is a row of stills under calm motion', () => {
    TestBed.inject(MotionPreference).set(true);
    const film = show('days');
    film.wait(60_000);
    expect(film.caption()).toBe(en.capAsk);
    expect(film.button().getAttribute('aria-label')).toBe(en.demoNext);
    for (let taps = 1; taps < filmOf('days').shots.length; taps++) {
      film.button().click();
      film.fixture.detectChanges();
    }
    expect(film.caption()).toBe(en.capOpen);
  });
});
