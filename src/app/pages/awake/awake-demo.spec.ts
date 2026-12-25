import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { LocaleService } from '../../core/locale';
import { MotionPreference } from '../../core/motion';
import { type DemoKind, demoOf, demoSteps, AwakeDemo } from './awake-demo';
import { ask, isFound, putOut, startOf } from './awake-game';
import { awakeTranslations } from './awake-messages';
import { awakeStages } from './awake-stages';

const KINDS: readonly DemoKind[] = ['look', 'half', 'number', 'dial'];
const en = awakeTranslations.en;

describe('the film of Who Is Still Awake?', () => {
  it.each(KINDS)('%s: follows the rules of the game', (kind) => {
    const steps = demoSteps(kind);
    expect(steps.reduce((ms, { ms: more }) => ms + more, 0)).toBeLessThan(19_000);
    for (const [n, { play }] of steps.entries()) {
      if (!n) {
        expect(play).toEqual(startOf(play.search));
        continue;
      }
      const before = steps[n - 1]!.play;
      if (play === before) continue;
      // Between two pictures there is one question, or one tap on a window.
      const moves = [
        ...(play.asked.length > before.asked.length
          ? [ask(before, play.asked.at(-1)!.question)]
          : before.lit.map((id) => putOut(before, id))),
      ];
      expect(moves, `${kind} ${n}`).toContainEqual(play);
      expect(play.slips).toBe(0);
    }
  });

  it('ends with the one who is awake', () => {
    const { play } = demoSteps('look').at(-1)!;
    expect(isFound(play)).toBe(true);
    expect(play.lit).toEqual([play.search.awake]);
  });

  it('shows on every level how that level is played', () => {
    const kinds = awakeStages.map(demoOf);
    expect(kinds[0]).toBe('look');
    expect(kinds[3]).toBe('half');
    expect(kinds[6]).toBe('number');
    expect(kinds[9]).toBe('dial');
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
      const fixture = TestBed.createComponent(AwakeDemo);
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
