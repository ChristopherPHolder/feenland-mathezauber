import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { LocaleService } from '../../core/locale';
import { MotionPreference } from '../../core/motion';
import { DigDemo, demoSteps } from './dig-demo';
import { dig, type DigPlay, flag, isDone, startPlay } from './dig-game';
import { digTranslations } from './dig-messages';
import { type DigFilm, digStages } from './dig-stages';

const KINDS: readonly DigFilm[] = [
  'one',
  'sure',
  'two',
  'tones',
  'lost',
  'found',
  'round',
  'mirror',
];
const en = digTranslations.en;
const movesFrom = (play: DigPlay): DigPlay[] =>
  play.squares.flatMap((_, n) => [dig(play, n), flag(play, n)]);

describe('the film of The Meerkat Dig', () => {
  it.each(KINDS)('%s: follows the rules of the game', (kind) => {
    const steps = demoSteps(kind);
    expect(steps.reduce((ms, { ms: more }) => ms + more, 0)).toBeLessThan(20_000);
    expect(steps[0]!.play).toEqual(startPlay(steps[0]!.play.task));
    for (const [n, { play }] of steps.entries()) {
      if (!n || play === steps[n - 1]!.play) continue;
      // Between two pictures there is one move.
      expect(movesFrom(steps[n - 1]!.play), `${kind} ${n}`).toContainEqual(play);
    }
    expect(isDone(steps.at(-1)!.play)).toBe(true);
    // Nobody ever guesses in a film.
    expect(steps.at(-1)!.play.slips).toBe(0);
  });

  it('shows on every level how that level is played', () => {
    expect(new Set(digStages.map(({ film }) => film))).toEqual(new Set(KINDS));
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
    it.each(KINDS)('%s: plays once by itself and rests on its last picture', (kind) => {
      const fixture = TestBed.createComponent(DigDemo);
      fixture.componentRef.setInput('kind', kind);
      fixture.detectChanges();
      const root = fixture.nativeElement as HTMLElement;
      const caption = () => root.querySelector('.caption')?.textContent?.trim();
      const steps = demoSteps(kind);
      expect(caption()).toBe(en[steps[0]!.caption]);
      for (let t = 0; t < 30_000; t += 500) {
        vi.advanceTimersByTime(500);
        fixture.detectChanges();
      }
      expect(caption()).toBe(en[steps.at(-1)!.caption]);
      expect(root.querySelectorAll('.film button')).toHaveLength(0);
    });
  });
});
