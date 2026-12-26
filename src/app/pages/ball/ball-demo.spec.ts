import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { LocaleService } from '../../core/locale';
import { MotionPreference } from '../../core/motion';
import { BallDemo, demoSteps } from './ball-demo';
import { DANCES } from './ball-frame';
import { type BallPlay, goBack, judge, leave, startPlay, touch } from './ball-game';
import { ballTranslations } from './ball-messages';
import { type BallFilm, ballStages, filmOf } from './ball-stages';
import { triosIn } from './ball-wings';

const KINDS: readonly BallFilm[] = [
  'third',
  'partner',
  'swap',
  'find',
  'wish',
  'whether',
  'clear',
  'plan',
  'rival',
  'gold',
];
const en = ballTranslations.en;
const movesFrom = (play: BallPlay): BallPlay[] => [
  ...play.field.map((_, n) => touch(play, n)),
  goBack(play),
  ...(judge(play)?.good
    ? (['me', 'nox'] as const).flatMap((who) => {
        const gone = leave(play, who, Math.random);
        // The last three stay on the floor.
        return [gone, { ...play, found: gone.found }];
      })
    : []),
];

describe('the film of The Butterfly Ball', () => {
  it.each(KINDS)('%s: follows the rules of the game', (kind) => {
    const steps = demoSteps(kind);
    expect(steps.reduce((ms, { ms: more }) => ms + more, 0)).toBeLessThan(26_000);
    expect(steps[0]!.play).toEqual(startPlay(steps[0]!.play.task));
    for (const [n, { play, dance, verdict, mood, ms }] of steps.entries()) {
      if (dance) {
        expect(judge(play)!.good).toBe(true);
        expect(ms).toBeGreaterThanOrEqual(DANCES * 1000);
      }
      if (verdict) expect(verdict).toEqual(judge(play));
      if (mood === 'sad') expect(verdict!.good).toBe(false);
      if (!n || play === steps[n - 1]!.play) continue;
      // Between two pictures there is one move.
      expect(movesFrom(steps[n - 1]!.play), `${kind} ${n}`).toContainEqual(play);
    }
    expect(steps.at(-1)).toMatchObject({ mood: 'party' });
  });

  it('says that nobody fits only where nobody does', () => {
    expect(triosIn(demoSteps('whether')[0]!.play.field)).toEqual([]);
  });
  it('shows on every level how that level is played', () => {
    expect(new Set(ballStages.map(filmOf))).toEqual(new Set(KINDS));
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
      const fixture = TestBed.createComponent(BallDemo);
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
