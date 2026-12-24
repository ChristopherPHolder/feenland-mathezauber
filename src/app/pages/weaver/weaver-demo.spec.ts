import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { LocaleService } from '../../core/locale';
import { MotionPreference } from '../../core/motion';
import { DEMO_TASKS, demoFrame, demoSteps, WeaverDemo } from './weaver-demo';
import { weaverDemoText, weaverDemoTranslations, type WeaverDemoKey } from './weaver-demo-text';
import { type DemoKind } from './weaver-levels';
import { answersOf, judgePiece, smallestPiece, tilesAt, trayOf } from './weaver-tasks';

const KINDS: readonly DemoKind[] = ['next', 'mend', 'piece', 'mirror', 'build', 'rule', 'place'];
const LOCALES = ['en', 'de', 'es', 'fr'] as const;
const words = (text: string) => text.split(/\s+/).filter((word) => /[\p{L}\p{N}]/u.test(word));

describe('the pictures of the weaving films', () => {
  it.each(KINDS)('%s: a few short pictures that end with a finished ribbon', (kind) => {
    const steps = demoSteps(kind);
    expect(steps.length).toBeGreaterThanOrEqual(4);
    expect(steps.length).toBeLessThanOrEqual(6);
    expect(steps.reduce((sum, step) => sum + step.ms, 0)).toBeLessThanOrEqual(12_000);
    expect(steps.map((step) => step.solved).indexOf(true)).toBe(steps.length - 1);
    const end = demoFrame(kind, steps[steps.length - 1]);
    expect(end.slots.every((slot) => slot.peg === 'full')).toBe(true);
    expect(end.cloth).toHaveLength(2);
    expect(demoFrame(kind, steps[0]).cloth).toHaveLength(1);
  });

  it.each(KINDS)('%s: the finger only ever taps what is right', (kind) => {
    const task = DEMO_TASKS[kind];
    for (const step of demoSteps(kind)) {
      if (typeof step.finger === 'object' && 'pick' in step.finger)
        expect(trayOf(task, step.filled)[step.finger.pick]).toBe(answersOf(task)[step.filled]);
      if (typeof step.finger === 'object' && 'bead' in step.finger)
        expect(step.finger.bead).toBe(task.kind === 'mend' ? task.at : -1);
      if (step.finger === 'go' && task.kind === 'piece')
        expect(judgePiece(task, step.size)).toBe('right');
      if (step.finger === 'go' && task.kind === 'build')
        expect(step.size).toBe(tilesAt(task, task.shown + 1));
    }
  });

  it('frames the smallest piece', () => {
    const task = DEMO_TASKS.piece;
    if (task.kind !== 'piece') throw new Error('Not a piece');
    expect(smallestPiece(task.unit)).toBe(task.unit.length);
  });
});

describe('the words of the weaving films', () => {
  const keys = Object.keys(weaverDemoTranslations.en) as WeaverDemoKey[];
  const captions = keys.filter((key) => key.startsWith('cap'));

  it.each(LOCALES)('%s: every caption is five words at most', (locale) => {
    for (const key of captions) {
      const text = weaverDemoText(locale, key);
      expect(words(text).length, `${key}: ${text}`).toBeLessThanOrEqual(5);
    }
  });

  it.each(LOCALES)('%s: has every text', (locale) => {
    expect(Object.keys(weaverDemoTranslations[locale]).sort()).toEqual([...keys].sort());
    for (const key of keys) expect(weaverDemoText(locale, key).trim(), key).not.toBe('');
  });

  it('uses every caption in a film', () => {
    const used = new Set(KINDS.flatMap((kind) => demoSteps(kind).map((step) => step.caption)));
    expect([...used].sort()).toEqual([...captions].sort());
  });
});

describe('the weaving film on the page', () => {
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
    const fixture = TestBed.createComponent(WeaverDemo);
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
    expect(film.button().getAttribute('aria-label')).toBe(weaverDemoTranslations.en.demoReplay);
  });

  it('starts over when another kind of level is shown', () => {
    const film = show('next');
    film.wait(30_000);
    film.fixture.componentRef.setInput('kind', 'build');
    film.fixture.detectChanges();
    expect(film.step()).toBe('0');
  });

  it('is a row of stills under calm motion', () => {
    TestBed.inject(MotionPreference).set(true);
    const film = show('next');
    film.wait(30_000);
    expect(film.step()).toBe('0');
    expect(film.button().getAttribute('aria-label')).toBe(weaverDemoTranslations.en.demoNext);
    for (const next of ['1', '2', '3', '0']) {
      film.button().click();
      film.fixture.detectChanges();
      expect(film.step()).toBe(next);
    }
  });
});
