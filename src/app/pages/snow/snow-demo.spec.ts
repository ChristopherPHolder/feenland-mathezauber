import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { LocaleService } from '../../core/locale';
import { MotionPreference } from '../../core/motion';
import { SnowDemo, demoSteps } from './snow-demo';
import { cellsIn } from './snow-field';
import { isDone, send, type SnowPlay, startPlay } from './snow-game';
import { snowTranslations } from './snow-messages';
import { type SnowFilm, snowStages } from './snow-stages';

const KINDS = Object.keys({
  go: 0,
  call: 0,
  steps: 0,
  nose: 0,
  bark: 0,
  search: 0,
  woods: 0,
  counts: 0,
  match: 0,
  race: 0,
  points: 0,
  corner: 0,
  mirror: 0,
} satisfies Record<SnowFilm, 0>) as SnowFilm[];
const en = snowTranslations.en;
const movesFrom = (play: SnowPlay): SnowPlay[] =>
  cellsIn(play.task.grid).flatMap((n) => [send(play, n).play, send(play, n, 'fox').play]);

describe('the film of Snow Dogs', () => {
  it.each(KINDS)('%s: follows the rules of the game', (kind) => {
    const steps = demoSteps(kind);
    expect(steps.reduce((ms, { ms: more }) => ms + more, 0)).toBeLessThan(20_000);
    expect(steps[0]!.play).toEqual(startPlay(steps[0]!.play.task));
    for (const [n, { play, trip, ms }] of steps.entries()) {
      // A dog is given the time to arrive.
      if (trip) expect(ms).toBeGreaterThan(1000);
      if (!n || play === steps[n - 1]!.play) continue;
      // Between two pictures there is one move.
      expect(movesFrom(steps[n - 1]!.play), `${kind} ${n}`).toContainEqual(play);
    }
    expect(isDone(steps.at(-1)!.play)).toBe(true);
    expect(steps.at(-1)!.play.tins).toBe(0);
  });

  it('shows on every level how that level is played', () => {
    expect(new Set(snowStages.map(({ film }) => film))).toEqual(new Set(KINDS));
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
      const fixture = TestBed.createComponent(SnowDemo);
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
