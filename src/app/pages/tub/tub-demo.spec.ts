import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { LocaleService } from '../../core/locale';
import { MotionPreference } from '../../core/motion';
import { TubDemo, demoSteps, FILMS } from './tub-demo';
import { tubTranslations } from './tub-messages';
import { tubStages, type FilmKind } from './tub-stages';

const KINDS = Object.keys(FILMS) as FilmKind[];
const en = tubTranslations.en;

describe('the film of The Bathtub Harbour', () => {
  it.each(KINDS)('%s: ends well, and every tap does something', (kind) => {
    const { board, shots } = FILMS[kind];
    const steps = demoSteps(kind);
    expect(steps.reduce((ms, { ms: more }) => ms + more, 0)).toBeLessThan(32_000);
    expect(steps[0]!.play.board).toBe(board);
    const last = steps.at(-1)!;
    expect(last.caption).toBe('capDone');
    expect(last.play.solved).toBe(true);
    // Every shot with a finger changes something in the bath.
    const moves = shots.filter((shot) => !('ms' in shot) && Object.keys(shot).length > 1).length;
    expect(last.play.last.n).toBeGreaterThanOrEqual(moves);
    // Whatever it says goes down does so, and the other way round.
    for (const { caption, play } of steps.filter(({ finger }) => !finger)) {
      if (caption === 'capSinks' || caption === 'capStays') expect(play.last.what).toBe('lost');
      if (caption === 'capFloats' || caption === 'capComes') expect(play.last.what).toBe('fits');
      if (caption === 'capOver') expect(play.last.what).toBe('over');
      if (caption === 'capTips') expect(play.last.what).toBe('tips');
    }
  });

  it('shows on every level how that level is played', () => {
    expect(new Set(tubStages.map(({ film }) => film))).toEqual(new Set(KINDS));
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
      const fixture = TestBed.createComponent(TubDemo);
      fixture.componentRef.setInput('kind', kind);
      fixture.detectChanges();
      const root = fixture.nativeElement as HTMLElement;
      const caption = () => root.querySelector('.caption')?.textContent?.trim();
      expect(caption()).not.toContain('{');
      for (let t = 0; t < 36_000; t += 250) {
        vi.advanceTimersByTime(250);
        fixture.detectChanges();
        await Promise.resolve();
      }
      expect(caption()).toBe(en.capDone);
      expect(root.querySelectorAll('.film button, .film [role=status]')).toHaveLength(0);
    });
  });
});
