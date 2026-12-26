import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { LocaleService } from '../../core/locale';
import { MotionPreference } from '../../core/motion';
import { DEMO_TASKS, demoFrame, demoOf, demoSteps, DiveDemo, type DemoKind } from './dive-demo';
import { diveStages } from './dive-levels';
import { diveTranslations } from './dive-messages';
import { guestsOf, isRight, startWork, typedAnswer } from './dive-tasks';

const KINDS = Object.keys(DEMO_TASKS) as DemoKind[];
const en = diveTranslations.en;

describe('the film of the dive', () => {
  it.each(KINDS)('%s: does the right thing and ends with somebody in the light', (kind) => {
    const task = DEMO_TASKS[kind];
    const steps = demoSteps(kind);
    const last = steps.at(-1)!;
    expect(last.work.solved).toBe(true);
    expect(demoFrame(kind, last, String).mood).toBe('happy');
    expect(steps.reduce((ms, step) => ms + step.ms, 0)).toBeLessThan(16_000);
    // What stands on the pad, where the boat stops, which button is pressed: all of it is right.
    const typed = steps.filter((step) => step.typed).at(-1)?.typed;
    if (typed) expect(Number(typed)).toBe(typedAnswer(task));
    if (kind === 'steer' || kind === 'guess' || task.kind === 'pumps')
      expect(isRight(task, last.work, last.work.hold)).toBe(true);
    if (kind === 'near')
      expect(isRight(task, last.work, task.stations![steps.at(-2)!.finger as number]!)).toBe(true);
    if (kind === 'visit')
      expect(steps.flatMap(({ finger }) => (typeof finger === 'number' ? [finger] : []))).toEqual(
        guestsOf(task),
      );
    if (kind === 'order') {
      let work = startWork(task);
      for (const { finger } of steps.slice(1, 3)) {
        expect(isRight(task, work, finger as number)).toBe(true);
        work = { ...work, placed: [...work.placed, finger as number] };
      }
    }
  });

  it('stands on every level with the film of its first dive', () => {
    expect(diveStages.map(demoOf)).toEqual([
      ...['read', 'steer', 'pumps', 'read', 'steer', 'steps', 'map', 'pumps', 'many', 'clever'],
      ...['way', 'near', 'near', 'near', 'visit', 'order', 'order', 'guess', 'guess', 'read'],
    ]);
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
      const fixture = TestBed.createComponent(DiveDemo);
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
      const film = show('order');
      film.wait(30_000);
      expect(film.caption()).toBe(en.capOrder);
      for (let n = 0; n < 2; n++) film.button().click();
      film.change();
      expect(film.caption()).toBe(en.capNext);
    });
  });
});
