import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { LocaleService } from '../../core/locale';
import type { Locale } from '../../core/messages';
import { MotionPreference } from '../../core/motion';
import { isSeated, itemGroups, seatingOf } from './express-board';
import { holds } from './express-clues';
import { ExpressDemo } from './express-demo';
import { type ExpressDemoKey, expressDemoText, expressDemoTranslations } from './express-demo-text';
import { filmFrame, filmOf } from './express-films';
import { type DemoKind, EXPRESS_ORDER } from './express-levels';
import { nearlyKept, tagOf } from './express-riddles';
import { fits } from './express-squares';

const KINDS = [...new Set(EXPRESS_ORDER.map(({ demo }) => demo))];
const LOCALES: readonly Locale[] = ['en', 'de', 'es', 'fr'];

describe('the films of the express', () => {
  it.each(KINDS)('%s: ends with a train that may leave', (kind) => {
    const { shots, riddle } = filmOf(kind);
    const last = shots.at(-1)!;
    expect(last).toMatchObject({ caption: 'capGo', riding: true });
    const ready = [...shots].reverse().find((shot) => shot.finger?.on === 'go')!;
    if (riddle) {
      expect(isSeated(ready.board, itemGroups(riddle))).toBe(true);
      const seating = seatingOf(riddle, ready.board);
      const broken = riddle.clues.flatMap((clue, at) =>
        holds(clue, seating, riddle.setting) ? [] : [at],
      );
      expect(broken).toEqual(riddle.fib === null ? [] : [riddle.fib]);
      expect(riddle.deduction.solved).toBe(true);
    } else
      expect(shots.filter(({ square }) => square).some(({ square }) => fits(square!))).toBe(true);
    expect(shots.reduce((ms, shot) => ms + shot.ms, 0)).toBeLessThan(32_000);
    for (const shot of shots) expect(shot.ms).toBeGreaterThanOrEqual(300);
  });

  it('shows what its level is about, and nothing the level has not got', () => {
    const tags = (kind: DemoKind) => filmOf(kind).riddle!.clues.map(tagOf);
    expect(new Set(tags('places'))).toEqual(new Set(['at']));
    expect(tags('behind')).toContain('close');
    expect(tags('between')).toContain('between');
    expect(tags('not')).toContain('notAt');
    expect(tags('luggage')).toContain('with');
    expect(tags('compare')).toContain('by');
    expect(filmOf('compare').riddle!.setting.values).toBeDefined();
    expect(filmOf('spare').riddle!.spare).not.toBeNull();
    expect(tags('either')).toContain('either');
    expect(tags('apart')).toContain('apart');
    expect(tags('double')).toContain('double');
    expect(filmOf('line').riddle!.theme).toBe('line');
    expect(nearlyKept(filmOf('fib').riddle!.clues, filmOf('fib').riddle!.setting)).toHaveLength(1);
    // The film of the middle sign first tries one that does not fit.
    expect(filmOf('middle').shots.some(({ caption }) => caption === 'capNotYet')).toBe(true);
    // Only the film of "not" takes out the pencil.
    for (const kind of KINDS)
      expect(filmOf(kind).shots.some(({ board }) => board.notes.size > 0)).toBe(kind === 'not');
    // Nobody waits any more for a square of sums; the one with signs only starts with a try.
    expect(filmOf('sums').shots.some(({ caption }) => caption === 'capTry')).toBe(false);
    expect(filmOf('signs').shots.some(({ caption }) => caption === 'capTry')).toBe(true);
  });

  it('looks for a better clue first where the first one does not help', () => {
    const { shots, riddle } = filmOf('order');
    expect(riddle!.deduction.steps[0]!.clue).toBe(1);
    expect(shots.find(({ caption }) => caption === 'capLater')!.clue).toBe(0);
  });

  it('seats nobody before the finger is on the carriage', () => {
    for (const kind of KINDS) {
      const { shots, riddle } = filmOf(kind);
      if (!riddle || kind === 'spare') continue;
      shots.forEach((shot, at) => {
        const before = shots[at - 1];
        if (!before) return;
        if (Object.keys(shot.board.seats).length > Object.keys(before.board.seats).length)
          expect(before.finger?.on).toBe('car');
      });
      expect(filmFrame(filmOf(kind), shots[0]!).riding).toBe(false);
    }
  });

  it.each(LOCALES)('%s: has every text, with short captions', (locale) => {
    const keys = Object.keys(expressDemoTranslations.en) as ExpressDemoKey[];
    expect(Object.keys(expressDemoTranslations[locale]).sort()).toEqual([...keys].sort());
    for (const key of keys) {
      const text = expressDemoText(locale, key);
      expect(text.trim(), key).not.toBe('');
      if (!key.startsWith('cap')) continue;
      const words = text.split(/\s+/).filter((word) => /[\p{L}\p{N}]/u.test(word));
      expect(words.length, text).toBeLessThanOrEqual(12);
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
  const en = expressDemoTranslations.en;

  function show(kind: DemoKind) {
    const fixture = TestBed.createComponent(ExpressDemo);
    fixture.componentRef.setInput('kind', kind);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    return {
      fixture,
      root,
      caption: () => root.querySelector('.caption-line:not(.sizer)')?.textContent?.trim(),
      button: () => root.querySelector<HTMLButtonElement>('ui-film-controls button')!,
      dot: () => root.querySelector('ui-film-controls li.on')?.textContent?.trim(),
      wait: (ms: number) => {
        vi.advanceTimersByTime(ms);
        fixture.detectChanges();
      },
    };
  }

  it.each(KINDS)('%s: plays by itself once and rests when the train is off', (kind) => {
    const film = show(kind);
    expect(film.caption()).not.toBe(en.capGo);
    // The dots count from 1, and the last one is on at the end.
    expect(film.dot()).toBe('1');
    film.wait(60_000);
    expect(film.caption()).toBe(en.capGo);
    expect(film.dot()).toBe(String(film.root.querySelectorAll('ui-film-controls li').length));
    film.wait(60_000);
    expect(film.caption()).toBe(en.capGo);
    expect(film.button().getAttribute('aria-label')).toBe(en.demoReplay);
    expect(film.root.querySelector('.sr-only')!.textContent!.trim()).not.toBe('');
  });

  it('is a row of stills under calm motion', () => {
    TestBed.inject(MotionPreference).set(true);
    const film = show('behind');
    film.wait(60_000);
    expect(film.dot()).toBe('1');
    expect(film.button().getAttribute('aria-label')).toBe(en.demoNext);
    const seen = new Set([film.caption()]);
    for (let taps = 0; taps < 40; taps++) {
      film.button().click();
      film.fixture.detectChanges();
      seen.add(film.caption());
    }
    expect(seen).toContain(en.capClose);
    expect(seen).toContain(en.capGo);
  });
});
