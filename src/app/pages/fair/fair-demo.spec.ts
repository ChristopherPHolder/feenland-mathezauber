import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { LocaleService } from '../../core/locale';
import { MotionPreference } from '../../core/motion';
import { DEMO_TASKS, demoFrame, demoSteps, FairDemo } from './fair-demo';
import { fairDemoText, fairDemoTranslations, type FairDemoKey } from './fair-demo-text';
import type { DemoKind } from './fair-stages';
import { allCombos, answerOf, answersOf, barsOf, meets } from './fair-tasks';
import { builtOf } from './fair-frames';

const KINDS = Object.keys(DEMO_TASKS) as DemoKind[];
const LOCALES = ['en', 'de', 'es', 'fr'] as const;
const words = (text: string) => text.split(/\s+/).filter((word) => /[\p{L}\p{N}]/u.test(word));

describe('the pictures of the fair films', () => {
  it.each(KINDS)('%s: a few short pictures', (kind) => {
    const steps = demoSteps(kind);
    expect(steps.length).toBeGreaterThanOrEqual(4);
    expect(steps.length).toBeLessThanOrEqual(6);
    expect(steps.reduce((sum, step) => sum + step.ms, 0)).toBeLessThanOrEqual(12_000);
    expect(demoFrame(kind, steps[0]).solved).toBe(false);
  });

  it.each(KINDS)('%s: the finger only ever chooses what is right', (kind) => {
    const task = DEMO_TASKS[kind];
    const steps = demoSteps(kind);
    steps.forEach((step) => {
      const { finger, work } = step;
      if (typeof finger === 'object' && 'tool' in finger && answerOf(task) !== null)
        expect(answersOf(task)[finger.tool]).toBe(answerOf(task));
      if (finger === 'go' && (task.kind === 'fill' || task.kind === 'wheel'))
        expect(meets(task.order, builtOf(task, work))).toBe(true);
    });
    const end = steps[steps.length - 1].work;
    if (task.kind === 'ways') {
      const all = [...task.given, ...end.found].map(String);
      expect(new Set(all).size).toBe(all.length);
      for (const combo of all) expect(allCombos(task).map(String)).toContain(combo);
    }
    // What is drawn at the end could have come out of this bag, and lands in the bar it belongs to.
    const bars = barsOf(task, builtOf(task, end));
    for (const draw of end.draws) for (const bar of draw.bars) expect(bars[bar]).toBeDefined();
    if (task.kind === 'word' || task.kind === 'more')
      for (const draw of end.draws) {
        expect(task.bag[draw.kinds[0]]).toBeGreaterThan(0);
        expect(bars[draw.bars[0]].kind).toBe(draw.kinds[0]);
      }
    if (task.kind === 'dice')
      for (const { dice, bars: at } of end.draws)
        expect(bars[at[0]].number ?? -1).toBe(
          [task.left, task.right].includes(dice[0] + dice[1]) ? dice[0] + dice[1] : -1,
        );
  });
});

describe('the words of the fair films', () => {
  const keys = Object.keys(fairDemoTranslations.en) as FairDemoKey[];
  const captions = keys.filter((key) => key.startsWith('cap'));

  it.each(LOCALES)('%s: every caption is short', (locale) => {
    for (const key of captions) {
      const text = fairDemoText(locale, key);
      expect(words(text).length, `${key}: ${text}`).toBeLessThanOrEqual(6);
    }
  });

  it.each(LOCALES)('%s: has every text', (locale) => {
    expect(Object.keys(fairDemoTranslations[locale]).sort()).toEqual([...keys].sort());
    for (const key of keys) expect(fairDemoText(locale, key).trim(), key).not.toBe('');
  });

  it('uses every caption in a film', () => {
    const used = new Set(KINDS.flatMap((kind) => demoSteps(kind).map((step) => step.caption)));
    expect([...used].sort()).toEqual([...captions].sort());
  });
});

describe('the fair film on the page', () => {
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
    const fixture = TestBed.createComponent(FairDemo);
    fixture.componentRef.setInput('kind', kind);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    return {
      fixture,
      root,
      step: () => root.querySelector<HTMLElement>('.film')!.dataset['step'],
      button: () => root.querySelector<HTMLButtonElement>('ui-film-controls button')!,
      wait: (ms: number) => {
        vi.advanceTimersByTime(ms);
        fixture.detectChanges();
      },
    };
  }

  it.each(KINDS)('%s: plays by itself to its last picture and rests there', (kind) => {
    const film = show(kind);
    expect(film.step()).toBe('0');
    expect(film.root.querySelector('.film')!.getAttribute('aria-hidden')).toBe('true');
    film.wait(30_000);
    expect(film.step()).toBe(`${demoSteps(kind).length - 1}`);
    film.wait(30_000);
    expect(film.step()).toBe(`${demoSteps(kind).length - 1}`);
    expect(film.button().getAttribute('aria-label')).toBe(fairDemoTranslations.en.demoReplay);
  });

  it('is a row of stills under calm motion', () => {
    TestBed.inject(MotionPreference).set(true);
    const film = show('more');
    film.wait(30_000);
    expect(film.step()).toBe('0');
    for (const next of ['1', '2', '3', '4', '0']) {
      film.button().click();
      film.fixture.detectChanges();
      expect(film.step()).toBe(next);
    }
  });
});
