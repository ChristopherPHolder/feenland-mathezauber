import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { LocaleService } from '../../core/locale';
import { MotionPreference } from '../../core/motion';
import { type DemoKind, demoOf, demoSteps, AwakeDemo } from './awake-demo';
import { ask, freshReplies, isFound, putOut, sendLetter, startOf } from './awake-game';
import { awakeTranslations } from './awake-messages';
import { awakeStages, placeOf } from './awake-stages';

const KINDS: readonly DemoKind[] = [
  'look',
  'half',
  'number',
  'dial',
  'place',
  'pair',
  'inside',
  'fib',
  'letter',
  'spread',
];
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
          ? play.search.letter
            ? [
                sendLetter(
                  before,
                  freshReplies(play).map(({ question }) => question),
                ),
              ]
            : [ask(before, play.asked.at(-1)!.question)]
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
    const at = (stage: number) => kinds[placeOf(stage) - 1];
    expect([1, 4, 7, 10].map(at)).toEqual(['look', 'half', 'number', 'dial']);
    // What only one level has, it shows itself.
    expect([15, 16, 17, 18, 19, 20].map(at)).toEqual(KINDS.slice(4));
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
