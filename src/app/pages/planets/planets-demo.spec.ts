import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { LocaleService } from '../../core/locale';
import { MotionPreference } from '../../core/motion';
import { type DemoKind, demoOf, demoSteps, PlanetsDemo } from './planets-demo';
import {
  flyTo,
  isDone,
  isFlight,
  isSwap,
  type Play,
  putInto,
  startOf,
  swapTwo,
} from './planets-game';
import { planetsTranslations } from './planets-messages';
import { PLANETS } from './planets-sky';
import { planetsStages } from './planets-stages';

const KINDS: readonly DemoKind[] = [
  'path',
  'veil',
  'swap',
  'size',
  'spare',
  'fly',
  'clues',
  'tour',
  'pumps',
];
const en = planetsTranslations.en;
const movesFrom = (play: Play): Play[] =>
  isFlight(play)
    ? PLANETS.map((to) => flyTo(play, to))
    : isSwap(play)
      ? play.places.flatMap((_, a) => play.places.map((_, b) => swapTwo(play, a, b)))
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
    for (const kind of ['fly', 'clues', 'tour', 'pumps'] as const) {
      const { play } = demoSteps(kind).at(-1)!;
      expect(play.misses).toBe(0);
      expect(isFlight(play) && play.refuels).toBe(0);
    }
  });

  it('shows on every level how that level is played', () => {
    const kinds = planetsStages.map(({ tasks }) => demoOf(tasks[0]!));
    const of = (id: number) => kinds[planetsStages.findIndex(({ stage }) => stage === id)];
    expect([1, 7, 10, 13].map(of)).toEqual(['path', 'size', 'fly', 'tour']);
    expect([15, 16, 17, 18, 19].map(of)).toEqual(['veil', 'swap', 'spare', 'clues', 'pumps']);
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
