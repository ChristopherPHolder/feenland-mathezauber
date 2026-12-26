import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { LocaleService } from '../../core/locale';
import { MotionPreference } from '../../core/motion';
import { demoSteps, FILMS, PaintDemo } from './paint-demo';
import { startPlay } from './paint-game';
import { paintTranslations } from './paint-messages';
import { canBeDone, startOf } from './paint-net';
import { type FilmKind, paintStages } from './paint-stages';

const KINDS = Object.keys(FILMS) as FilmKind[];
const en = paintTranslations.en;

describe('the film of Wet Paint!', () => {
  it.each(KINDS)('%s: ends with a town in all its colours', (kind) => {
    const steps = demoSteps(kind);
    expect(steps.reduce((ms, { ms: more }) => ms + more, 0)).toBeLessThan(30_000);
    expect(steps[0]!.play).toEqual(startPlay(FILMS[kind].town));
    const last = steps.at(-1)!;
    expect(last.caption).toBe('capDone');
    expect(last.play.solved).toBe(true);
    // One kind of level shows two trucks at work, all the others what goes wrong first.
    expect(steps.some(({ play }) => play.stuck)).toBe(kind !== 'trucks');
  });

  it.each(KINDS)('%s: never needs a move that is not there', (kind) => {
    for (const { play } of demoSteps(kind)) expect(play.at).not.toContain(undefined);
    expect(canBeDone(startOf(FILMS[kind].town))).toBe(true);
  });

  it('shows on every level how that level is played', () => {
    expect(new Set(paintStages.map(({ film }) => film))).toEqual(new Set(KINDS));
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
      const fixture = TestBed.createComponent(PaintDemo);
      fixture.componentRef.setInput('kind', kind);
      fixture.detectChanges();
      const root = fixture.nativeElement as HTMLElement;
      const caption = () => root.querySelector('.caption')?.textContent?.trim();
      expect(caption()).toBe(en[demoSteps(kind)[0]!.caption]);
      for (let t = 0; t < 32_000; t += 250) {
        vi.advanceTimersByTime(250);
        fixture.detectChanges();
        await Promise.resolve();
      }
      expect(caption()).toBe(en.capDone);
      expect(root.querySelectorAll('.film button, .film [role=status]')).toHaveLength(0);
    });
  });
});
