import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { LocaleService } from '../../core/locale';
import { MotionPreference } from '../../core/motion';
import { DEMO_TASKS, demoFrame, demoSteps, FerryDemo } from './ferry-demo';
import { aboardIn } from './ferry-frame';
import type { DemoKind } from './ferry-levels';
import { ferryTranslations } from './ferry-messages';
import { answerTo, asksOf } from './ferry-tasks';

const KINDS = Object.keys(DEMO_TASKS) as DemoKind[];
const en = ferryTranslations.en;

describe('the film of the ferry', () => {
  it.each(KINDS)('%s: gives the right answers and ends with the ferries out', (kind) => {
    const task = DEMO_TASKS[kind];
    const steps = demoSteps(kind);
    for (const { work } of steps)
      for (const [ask, given] of Object.entries(work.answered))
        expect(given).toBe(answerTo(task, ask as ReturnType<typeof asksOf>[number]));
    const last = steps.at(-1)!;
    expect(last.work.solved).toBe(true);
    const frame = demoFrame(kind, last);
    const waiting = {
      board: 2,
      trips: 2,
      home: 0,
      share: 2,
      pick: 0,
      leave: 2,
      crowd: 2,
      fleet: 0,
      fill: 0,
      cargo: 1,
      moon: 0,
      fair: 0,
      gaps: 0,
      docks: 0,
    }[kind];
    expect(frame.n - aboardIn(frame)).toBe(waiting);
    expect(steps.reduce((ms, step) => ms + step.ms, 0)).toBeLessThan(16_000);
  });

  describe('on the page', () => {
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
      const fixture = TestBed.createComponent(FerryDemo);
      fixture.componentRef.setInput('kind', kind);
      fixture.detectChanges();
      const root = fixture.nativeElement as HTMLElement;
      return {
        root,
        caption: () => root.querySelector('.caption')?.textContent?.trim(),
        button: () => root.querySelector<HTMLButtonElement>('ui-film-controls button')!,
        change: () => fixture.detectChanges(),
        wait: (ms: number) => {
          for (let t = 0; t < ms; t += 500) {
            vi.advanceTimersByTime(500);
            fixture.detectChanges();
          }
        },
      };
    }

    it.each(KINDS)('%s: plays once by itself and rests on its last picture', (kind) => {
      const film = show(kind);
      expect(film.caption()).toBe(en[demoSteps(kind)[0]!.caption]);
      film.wait(30_000);
      expect(film.caption()).toBe(en[demoSteps(kind).at(-1)!.caption]);
      expect(film.button().getAttribute('aria-label')).toBe(en.demoReplay);
      // Pictures of buttons are nothing to tab to.
      expect(film.root.querySelectorAll('.film button')).toHaveLength(0);
    });

    it('is a row of stills under calm motion', () => {
      TestBed.inject(MotionPreference).set(true);
      const film = show('board');
      film.wait(30_000);
      expect(film.caption()).toBe(en.capCrowd);
      film.button().click();
      film.change();
      expect(film.caption()).toBe(en.capFull);
    });
  });
});
