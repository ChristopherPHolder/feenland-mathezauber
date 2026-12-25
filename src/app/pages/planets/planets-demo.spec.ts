import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { LocaleService } from '../../core/locale';
import { MotionPreference } from '../../core/motion';
import { type DemoKind, demoOf, demoSteps, PlanetsDemo } from './planets-demo';
import { flyTo, isDone, isFlight, type Play, putInto, startOf } from './planets-game';
import { planetsTranslations } from './planets-messages';
import { PLANETS } from './planets-sky';
import { planetsStages } from './planets-stages';

const KINDS: readonly DemoKind[] = ['path', 'size', 'fly', 'tour'];
const en = planetsTranslations.en;
const movesFrom = (play: Play): Play[] =>
  isFlight(play)
    ? PLANETS.map((to) => flyTo(play, to))
    : play.box.flatMap((body) => play.places.map((_, place) => putInto(play, body, place)));

describe('the film of The Runaway Planets', () => {
  it.each(KINDS)('%s: follows the rules of the game', (kind) => {
    const steps = demoSteps(kind);
    expect(steps.reduce((ms, { ms: more }) => ms + more, 0)).toBeLessThan(20_000);
    expect(steps[0]!.play).toEqual(startOf(steps[0]!.play.task));
    for (const [n, { play }] of steps.entries()) {
      if (!n || play === steps[n - 1]!.play) continue;
      // Between two pictures there is one move.
      expect(movesFrom(steps[n - 1]!.play), `${kind} ${n}`).toContainEqual(play);
    }
    expect(isDone(steps.at(-1)!.play)).toBe(true);
  });

  it('never needs the tanker', () => {
    for (const kind of ['fly', 'tour'] as const) {
      const { play } = demoSteps(kind).at(-1)!;
      expect(play.misses).toBe(0);
      expect(isFlight(play) && play.refuels).toBe(0);
    }
  });

  it('shows on every level how that level is played', () => {
    const kinds = planetsStages.map(demoOf);
    expect(kinds[0]).toBe('path');
    expect(kinds[6]).toBe('size');
    expect(kinds[9]).toBe('fly');
    expect(kinds[12]).toBe('tour');
    expect(new Set(kinds)).toEqual(new Set(KINDS));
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
      const fixture = TestBed.createComponent(PlanetsDemo);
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
