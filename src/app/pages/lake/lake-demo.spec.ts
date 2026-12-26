import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { LocaleService } from '../../core/locale';
import { MotionPreference } from '../../core/motion';
import { make } from './lake-board';
import {
  DEMO_LAKES,
  demoFrame,
  type DemoGoal,
  demoNumbers,
  demoPads,
  demoSteps,
  LakeDemo,
} from './lake-demo';
import { shapeOf } from './lake-board';
import type { LakeSign } from './lake-levels';
import { lakeMessages } from './lake-messages';

const SIGNS: readonly LakeSign[] = ['+', '−', '×', '÷'];
const GOALS: readonly DemoGoal[] = [
  { need: 3 },
  { need: 4 },
  { need: 3, shape: 'corner' },
  { need: 4, shape: 'square' },
];
const en = lakeMessages.en;

describe('the film of the lake', () => {
  it.each(SIGNS)('%s: every lantern goes where its sum is', (sign) => {
    const { stones, flights, start } = DEMO_LAKES[sign];
    const [a, b, c] = flights;
    for (const stone of [...flights, start]) expect(stones).toContain(stone);
    for (const goal of GOALS) {
      const pads = demoNumbers(sign, goal);
      const flown = demoPads(goal);
      expect(flown.map((pad) => pads[pad])).toEqual([
        make(sign, a, start),
        make(sign, a, b),
        make(sign, b, c),
      ]);
      const steps = demoSteps(sign, goal);
      for (const { value, owners } of steps)
        if (value !== null)
          expect(flown.some((pad) => pads[pad] === value && owners[pad] !== null)).toBe(true);
      // It ends with exactly what wins on such a lake.
      const last = demoFrame(steps.at(-1)!, goal);
      expect(last.line!.every((pad) => last.owners[pad] === 0)).toBe(true);
      expect(last.line).toHaveLength(goal.need);
      expect(shapeOf(last.line!)).toBe(goal.shape ?? 'row');
    }
    const steps = demoSteps(sign, GOALS[0]!);
    expect(steps.reduce((ms, step) => ms + step.ms, 0)).toBeLessThan(20_000);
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
    function show(sign: LakeSign) {
      const fixture = TestBed.createComponent(LakeDemo);
      fixture.componentRef.setInput('sign', sign);
      fixture.detectChanges();
      const root = fixture.nativeElement as HTMLElement;
      return {
        root,
        caption: () => root.querySelector('.caption')?.textContent?.trim(),
        button: () => root.querySelector<HTMLButtonElement>('ui-film-controls button')!,
        change: () => fixture.detectChanges(),
        wait: (ms: number) => {
          vi.advanceTimersByTime(ms);
          fixture.detectChanges();
        },
      };
    }

    it.each(SIGNS)('%s: plays once by itself and rests on the finished row', (sign) => {
      const film = show(sign);
      expect(film.caption()).toBe(en.capFly);
      film.wait(60_000);
      expect(film.caption()).toBe(en.capRow);
      expect(film.button().getAttribute('aria-label')).toBe(en.demoReplay);
      // A picture of the desk is nothing to tab to.
      for (const stone of film.root.querySelectorAll('.stone'))
        expect(stone.getAttribute('tabindex')).toBe('-1');
    });

    it('is a row of stills under calm motion', () => {
      TestBed.inject(MotionPreference).set(true);
      const film = show('+');
      film.wait(60_000);
      expect(film.caption()).toBe(en.capFly);
      const seen = new Set([film.caption()]);
      for (let taps = 0; taps < 12; taps++) {
        film.button().click();
        film.change();
        seen.add(film.caption());
      }
      for (const caption of [en.capSum, en.capThem, en.capRow]) expect(seen).toContain(caption);
    });
  });
});
