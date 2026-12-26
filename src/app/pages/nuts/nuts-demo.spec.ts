import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { LocaleService } from '../../core/locale';
import { MotionPreference } from '../../core/motion';
import { NutsDemo, demoSteps } from './nuts-demo';
import { type NutPlay, startPlay, letGo, lineUp, touch } from './nuts-game';
import { rollTime } from './nuts-layout';
import { placesIn } from './nuts-machine';
import { nutsTranslations } from './nuts-messages';
import { NUT_KINDS, type NutFilm, nutStages } from './nuts-stages';

const KINDS: readonly NutFilm[] = [
  'catch',
  'cross',
  'mushroom',
  'lead',
  'owl',
  'fix',
  'switch',
  'twins',
  'sort',
  'order',
  'count',
  'share',
  'many',
];
const en = nutsTranslations.en;
const movesFrom = (play: NutPlay): NutPlay[] => {
  const { rows } = play.task;
  return [
    ...Array.from({ length: placesIn(rows) }, (_, place) =>
      (['board', 'switch', 'cross'] as const).map((id) => touch(play, place, id).play),
    ).flat(),
    ...Array.from({ length: rows + 1 }, (_, spot) => ({ ...play, spot })),
    ...NUT_KINDS.map((kind) => lineUp(play, kind)),
  ];
};

describe('the film of The Nut Machine', () => {
  it.each(KINDS)('%s: follows the rules of the game', (kind) => {
    const steps = demoSteps(kind);
    expect(steps.reduce((ms, { ms: more }) => ms + more, 0)).toBeLessThan(20_000);
    expect(steps[0]!.play).toEqual(startPlay(steps[0]!.play.task));
    for (const [n, { play, run, ms, mood }] of steps.entries()) {
      if (run) {
        // The nuts are given the time to land, and every run of a film goes well.
        expect(letGo(play).run).toMatchObject({ good: true, rolls: run.rolls });
        if (mood === 'play') expect(ms).toBeGreaterThan(rollTime(play.task.rows, run.until) * 1000);
      }
      if (!n || play === steps[n - 1]!.play || play.task.stays) continue;
      // Between two pictures there is one move.
      expect(movesFrom(steps[n - 1]!.play), `${kind} ${n}`).toContainEqual(play);
    }
    expect(steps.at(-1)).toMatchObject({ mood: 'glad' });
  });

  it('shows on every level how that level is played', () => {
    expect(new Set(nutStages.map(({ film }) => film))).toEqual(new Set(KINDS));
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
      const fixture = TestBed.createComponent(NutsDemo);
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
