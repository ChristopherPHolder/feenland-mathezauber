import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { LocaleService } from '../../core/locale';
import { MotionPreference } from '../../core/motion';
import { make } from './lake-board';
import { DEMO_LAKES, DEMO_PADS, demoFrame, demoSteps, LakeDemo } from './lake-demo';
import type { LakeSign } from './lake-levels';
import { lakeMessages } from './lake-messages';

const SIGNS: readonly LakeSign[] = ['+', '−', '×'];
const en = lakeMessages.en;

describe('the film of the lake', () => {
  it.each(SIGNS)('%s: every lantern goes where its sum is', (sign) => {
    const { pads, stones, flights, start } = DEMO_LAKES[sign];
    const [a, b, c] = flights;
    expect(pads[DEMO_PADS[0]]).toBe(make(sign, a, start));
    expect(pads[DEMO_PADS[1]]).toBe(make(sign, a, b));
    expect(pads[DEMO_PADS[2]]).toBe(make(sign, b, c));
    for (const stone of [...flights, start]) expect(stones).toContain(stone);
    const steps = demoSteps(sign);
    for (const { value, owners } of steps)
      if (value !== null)
        expect(DEMO_PADS.some((pad) => pads[pad] === value && owners[pad] !== null)).toBe(true);
    const last = demoFrame(steps.at(-1)!);
    expect(last.line!.every((pad) => last.owners[pad] === 0)).toBe(true);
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
