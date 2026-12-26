import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { LocaleService } from '../../core/locale';
import { MotionPreference } from '../../core/motion';
import { demoSteps, FILMS, HotelDemo } from './hotel-demo';
import { startPlay } from './hotel-game';
import { hotelTranslations } from './hotel-messages';
import { type FilmKind, hotelStages } from './hotel-stages';

const KINDS = Object.keys(FILMS) as FilmKind[];
const en = hotelTranslations.en;

describe('the film of The Ghost Hotel', () => {
  it.each(KINDS)('%s: ends with a room that is right', (kind) => {
    const steps = demoSteps(kind);
    expect(steps.reduce((ms, { ms: more }) => ms + more, 0)).toBeLessThan(20_000);
    expect(steps[0]!.play).toEqual(startPlay(FILMS[kind].letter));
    const last = steps.at(-1)!;
    expect(last.caption).toBe('capGlad');
    expect(last.play).toMatchObject({ solved: true, misses: 0 });
  });

  it('shows on every level how that level is played', () => {
    expect(new Set(hotelStages.map(({ film }) => film))).toEqual(new Set(KINDS));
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
      const fixture = TestBed.createComponent(HotelDemo);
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
      expect(caption()).toBe(en.capGlad);
      expect(root.querySelectorAll('.film button, .film [role=status]')).toHaveLength(0);
    });
  });
});
