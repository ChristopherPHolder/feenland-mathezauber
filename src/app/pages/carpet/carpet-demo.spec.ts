import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { LocaleService } from '../../core/locale';
import { MotionPreference } from '../../core/motion';
import { DEMO_TASKS, demoFrame, demoSteps, CarpetDemo } from './carpet-demo';
import { carpetStages, type DemoKind } from './carpet-levels';
import { carpetTranslations } from './carpet-messages';
import { answerTo, askOf, asksOf, createRound, isRight, type Answers } from './carpet-tasks';

const KINDS = Object.keys(DEMO_TASKS) as DemoKind[];
const en = carpetTranslations.en;

describe('the film of the carpets', () => {
  it.each(KINDS)('%s: gives the right answers and ends with the carpet in the air', (kind) => {
    const task = DEMO_TASKS[kind];
    const steps = demoSteps(kind);
    for (const { work, typed } of steps) {
      let before: Answers = {};
      for (const ask of asksOf(task)) {
        const given = work.answered[ask];
        if (given === undefined) break;
        expect(isRight(task, ask, before, given), `${kind} ${ask}`).toBe(true);
        before = { ...before, [ask]: given };
      }
      expect(Object.keys(before)).toHaveLength(Object.keys(work.answered).length);
      // What stands on the pad is the answer to the question of that picture.
      if (typed !== undefined) expect(typed).toBe(answerTo(task, askOf(task, before), before));
    }
    const last = steps.at(-1)!;
    expect(last.work.solved).toBe(true);
    expect(demoFrame(kind, last, '×').mood).toBe('happy');
    expect(steps.reduce((ms, step) => ms + step.ms, 0)).toBeLessThan(16_000);
  });

  it('never shows a carpet of its own level', () => {
    for (const stage of carpetStages.slice(0, -1))
      for (let n = 0; n < 200; n++)
        for (const { strips, knots } of createRound(stage, seeded(n)).tasks)
          expect(`${strips} ${knots}`).not.toBe(
            `${DEMO_TASKS[stage.demo].strips} ${DEMO_TASKS[stage.demo].knots}`,
          );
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
      const fixture = TestBed.createComponent(CarpetDemo);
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
      const film = show('pair');
      film.wait(30_000);
      expect(film.caption()).toBe(en.capPair);
      film.button().click();
      film.change();
      expect(film.caption()).toBe(en.capPairRight);
    });
  });
});
