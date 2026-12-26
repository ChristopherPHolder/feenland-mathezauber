import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { LocaleService } from '../../core/locale';
import { MotionPreference } from '../../core/motion';
import { DEMO_TASKS, demoSteps, MuseumDemo } from './museum-demo';
import { startPlay } from './museum-game';
import { type MuseumMessageKey, museumTranslations } from './museum-messages';
import { type FilmKind, museumStages } from './museum-stages';

const LAST: Readonly<Record<FilmKind, MuseumMessageKey>> = {
  gap: 'capSign',
  years: 'capUnwrap',
  whose: 'capRight',
  first: 'capRight',
  odd: 'capNotYet',
  sort: 'capOrder',
  parade: 'capOrder',
  job: 'capLight',
  dig: 'capRight',
  rope: 'capRight',
  between: 'capRight',
  chest: 'capRight',
};
const KINDS = Object.keys(LAST) as FilmKind[];
const en = museumTranslations.en;

describe('the film of The Time Museum', () => {
  it.each(KINDS)('%s: ends with a hall that is right', (kind) => {
    const steps = demoSteps(kind);
    expect(steps.reduce((ms, { ms: more }) => ms + more, 0)).toBeLessThan(20_000);
    expect(steps[0]!.play).toEqual(startPlay(DEMO_TASKS[kind]));
    const last = steps.at(-1)!;
    expect(last.caption).toBe(LAST[kind]);
    expect(last.play).toMatchObject({ solved: true, misses: 0 });
  });

  it('shows on every level how that level is played', () => {
    expect(new Set(museumStages.map(({ film }) => film))).toEqual(new Set(KINDS));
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
    it.each(KINDS)('%s: plays once by itself and rests on its last picture', async (kind) => {
      const fixture = TestBed.createComponent(MuseumDemo);
      fixture.componentRef.setInput('kind', kind);
      fixture.detectChanges();
      const root = fixture.nativeElement as HTMLElement;
      const caption = () => root.querySelector('.caption')?.textContent?.trim();
      expect(caption()).toBe(en[demoSteps(kind)[0]!.caption]);
      for (let t = 0; t < 22_000; t += 250) {
        vi.advanceTimersByTime(250);
        fixture.detectChanges();
        await Promise.resolve();
      }
      expect(caption()).toBe(en[LAST[kind]]);
      expect(root.querySelectorAll('.film button')).toHaveLength(0);
    });
  });
});
