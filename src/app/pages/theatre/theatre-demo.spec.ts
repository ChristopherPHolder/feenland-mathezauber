import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { LocaleService } from '../../core/locale';
import { MotionPreference } from '../../core/motion';
import { demoSet, demoSteps, TheatreDemo } from './theatre-demo';
import { type TheatreDemoKey, theatreDemoTranslations } from './theatre-demo-text';
import { answerOf } from './theatre-plays';
import { type DemoKind, planOf, theatreStages } from './theatre-rounds';
import { sumKey } from './theatre-sums';

const KINDS: readonly DemoKind[] = [...new Set(theatreStages.map(({ demo }) => demo))];
const LOCALES = ['en', 'de', 'es', 'fr'] as const;

describe('the films of the theatre', () => {
  it.each(KINDS)('%s: shows a story, the right taps and the ending', (kind) => {
    const { told, plans, sums, task } = demoSet(kind);
    const steps = demoSteps(kind);
    if (plans.length) expect(plans.filter((plan) => plan === planOf(told.play))).toHaveLength(1);
    if (task !== 'make' && task !== 'ask')
      expect(sums.filter((sum) => sumKey(sum) === sumKey(told.sum))).toHaveLength(1);
    expect(answerOf(told)).toBeLessThanOrEqual(10);
    // Each choice stands a moment before the finger taps it.
    steps.forEach((step, index) => {
      if (step.tap) expect(steps[index - 1].strip).toBe(step.strip);
      expect(step.ms).toBeGreaterThanOrEqual(300);
    });
    expect(steps.at(-1)).toMatchObject({ beat: 'end', caption: 'capEnd' });
    expect(steps[0].caption).toBe(
      task === 'make' ? 'capMake' : task === 'order' ? 'capOrder' : 'capWatch',
    );
    expect(steps.reduce((ms, step) => ms + step.ms, 0)).toBeLessThan(24_000);
  });

  it.each(LOCALES)('%s: has every text, with captions of six words at most', (locale) => {
    const keys = Object.keys(theatreDemoTranslations.en) as TheatreDemoKey[];
    expect(Object.keys(theatreDemoTranslations[locale]).sort()).toEqual([...keys].sort());
    for (const key of keys) {
      const text = theatreDemoTranslations[locale][key];
      expect(text.trim(), key).not.toBe('');
      if (key.startsWith('cap')) {
        const words = text.split(/\s+/).filter((word) => /[\p{L}\p{N}]/u.test(word));
        expect(words.length, text).toBeLessThanOrEqual(6);
      }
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
    const fixture = TestBed.createComponent(TheatreDemo);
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

  it.each(KINDS)('%s: plays by itself and rests at the ending', (kind) => {
    const film = show(kind);
    const en = theatreDemoTranslations.en;
    const { task } = demoSet(kind);
    expect(film.caption()).toBe(
      task === 'make' ? en.capMake : task === 'order' ? en.capOrder : en.capWatch,
    );
    const summaries = {
      plan: en.summary,
      make: en.summaryMake,
      ask: en.summaryAsk,
      sum: en.summarySum,
      order: en.summaryOrder,
      gap: en.summaryGap,
    };
    expect(film.root.querySelector('.sr-only')?.textContent?.trim()).toBe(summaries[task]);
    film.wait(40_000);
    expect(film.caption()).toBe(en.capEnd);
    film.wait(40_000);
    expect(film.caption()).toBe(en.capEnd);
    expect(film.button().getAttribute('aria-label')).toBe(en.demoReplay);
  });

  it('is a row of stills under calm motion', () => {
    TestBed.inject(MotionPreference).set(true);
    const film = show('away');
    const en = theatreDemoTranslations.en;
    film.wait(40_000);
    expect(film.caption()).toBe(en.capWatch);
    expect(film.button().getAttribute('aria-label')).toBe(en.demoNext);
    for (let taps = 1; taps < demoSteps('away').length; taps++) {
      film.button().click();
      film.fixture.detectChanges();
    }
    expect(film.caption()).toBe(en.capEnd);
  });
});
