import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { LocaleService } from '../../core/locale';
import { MotionPreference } from '../../core/motion';
import { DEMO_TASKS, demoFrame, demoSteps, PastureDemo } from './pasture-demo';
import { pastureDemoText, pastureDemoTranslations, type PastureDemoKey } from './pasture-demo-text';
import { isBuilt } from './pasture-frames';
import type { DemoKind } from './pasture-levels';
import { answerOf, answersOf, judge } from './pasture-tasks';

const KINDS = Object.keys(DEMO_TASKS) as DemoKind[];
const LOCALES = ['en', 'de', 'es', 'fr'] as const;
const words = (text: string) => text.split(/\s+/).filter((word) => /[\p{L}\p{N}]/u.test(word));

describe('the pictures of the pasture films', () => {
  it.each(KINDS)('%s: a few short pictures', (kind) => {
    const steps = demoSteps(kind);
    expect(steps.length).toBeGreaterThanOrEqual(4);
    expect(steps.length).toBeLessThanOrEqual(6);
    expect(steps.reduce((sum, step) => sum + step.ms, 0)).toBeLessThanOrEqual(12_000);
    expect(demoFrame(kind, steps[0]).fun).toBeNull();
    expect(demoFrame(kind, steps[steps.length - 1]).fun).not.toBeNull();
  });

  it.each(KINDS)('%s: the finger only ever chooses what is right', (kind) => {
    const task = DEMO_TASKS[kind];
    for (const { finger, work } of demoSteps(kind)) {
      if (typeof finger === 'object' && 'tool' in finger) {
        expect(answersOf(task)[finger.tool]).toBe(answerOf(task));
        // The question comes once the grass or the fence is there.
        if (task.kind === 'lay' || task.kind === 'fence') expect(isBuilt(task, work)).toBe(true);
      }
      if (task.kind !== 'lay') continue;
      if (finger === 'go' || work.solved) expect(judge(task, work.laid)).toBeNull();
      if (typeof finger === 'object' && 'cell' in finger) expect(task.plot).toContain(finger.cell);
      if (task.stock !== null) expect(work.laid.length).toBeLessThanOrEqual(task.stock);
      for (const cell of work.laid) expect(task.plot).toContain(cell);
    }
  });
});

describe('the words of the pasture films', () => {
  const keys = Object.keys(pastureDemoTranslations.en) as PastureDemoKey[];
  const captions = keys.filter((key) => key.startsWith('cap'));

  it.each(LOCALES)('%s: every caption is short, and there is every text', (locale) => {
    expect(Object.keys(pastureDemoTranslations[locale]).sort()).toEqual([...keys].sort());
    for (const key of keys) expect(pastureDemoText(locale, key).trim(), key).not.toBe('');
    for (const key of captions) {
      const text = pastureDemoText(locale, key);
      expect(words(text).length, `${key}: ${text}`).toBeLessThanOrEqual(6);
    }
  });

  it('uses every caption in a film', () => {
    const used = new Set(KINDS.flatMap((kind) => demoSteps(kind).map((step) => step.caption)));
    expect([...used].sort()).toEqual([...captions].sort());
  });
});

describe('the pasture film on the page', () => {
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
    const fixture = TestBed.createComponent(PastureDemo);
    fixture.componentRef.setInput('kind', kind);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    return {
      fixture,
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
    film.wait(60_000);
    expect(film.step()).toBe(`${demoSteps(kind).length - 1}`);
    expect(film.button().getAttribute('aria-label')).toBe(pastureDemoTranslations.en.demoReplay);
  });

  it('is a row of stills under calm motion', () => {
    TestBed.inject(MotionPreference).set(true);
    const film = show('sameTiles');
    film.wait(30_000);
    expect(film.step()).toBe('0');
    for (const next of ['1', '2', '3', '4', '0']) {
      film.button().click();
      film.fixture.detectChanges();
      expect(film.step()).toBe(next);
    }
  });
});
