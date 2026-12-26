import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { LocaleService } from '../../core/locale';
import { MotionPreference } from '../../core/motion';
import { type DemoKind, demoOf, demoSteps, RobotsDemo } from './robots-demo';
import { flip, isDone, put, type RobotPlay, startPlay, takeOut, turn } from './robots-game';
import { robotsTranslations } from './robots-messages';
import { robotsStage, robotsStages } from './robots-stages';

const KINDS: readonly DemoKind[] = [
  'fit',
  'turn',
  'flip',
  'spare',
  'rust',
  'mirror',
  'two',
  'socket',
  'mix',
];
const en = robotsTranslations.en;
const movesFrom = (play: RobotPlay): RobotPlay[] =>
  play.task.pieces.flatMap((_, piece) => [
    turn(play, piece),
    flip(play, piece),
    takeOut(play, piece),
    ...play.task.belly.cells.map((cell) => put(play, piece, cell)),
  ]);

describe('the film of The Sleepy Robots', () => {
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
  });

  it('shows on every level how that level is played', () => {
    const film = (stage: number) => demoOf(robotsStage(`robots-${stage}`)!);
    expect([1, 4, 7, 12, 15, 16, 17, 18, 20].map(film)).toEqual([
      'fit',
      'turn',
      'flip',
      'spare',
      'rust',
      'mirror',
      'two',
      'socket',
      'mix',
    ]);
    expect(new Set(robotsStages.map(demoOf))).toEqual(new Set(KINDS));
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
      const fixture = TestBed.createComponent(RobotsDemo);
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
