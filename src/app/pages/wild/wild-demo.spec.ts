import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { LocaleService } from '../../core/locale';
import { MotionPreference } from '../../core/motion';
import { demoSteps, demoTask, WildDemo } from './wild-demo';
import { change, isClean, isLiving, startDay, startPlay, tap, type WildPlay } from './wild-game';
import { type WildMessageKey, wildTranslations } from './wild-messages';
import { type FilmKind, wildStages } from './wild-stages';

const LAST: Readonly<Record<FilmKind, WildMessageKey>> = {
  settle: 'capGood',
  eats: 'capGood',
  fix: 'capGood',
  chain: 'capChain',
  gone: 'capHungry',
  more: 'capMore',
  gap: 'capChain',
  between: 'capGood',
  guest: 'capGood',
  bees: 'capGood',
  winter: 'capSnow',
};
const KINDS = Object.keys(LAST) as FilmKind[];
const en = wildTranslations.en;
const movesFrom = (play: WildPlay): WildPlay[] => {
  const { task } = play;
  if (!isLiving(task)) return task.cards.map((kind) => tap(play, kind).play);
  const more = task.kinds.map((kind) => change(play, kind, 1));
  return [...more.filter((next) => typeof next !== 'string'), startDay(play).play];
};

describe('the film of The Little Wilderness', () => {
  it.each(KINDS)('%s: follows the rules of the game', (kind) => {
    const steps = demoSteps(kind);
    expect(steps.reduce((ms, { ms: more }) => ms + more, 0)).toBeLessThan(20_000);
    expect(steps[0]!.play).toEqual(startPlay(demoTask(kind)));
    for (const [n, { play }] of steps.entries())
      // Between two pictures there is one move at the most.
      if (n && play !== steps[n - 1]!.play)
        expect(movesFrom(steps[n - 1]!.play), `${kind} ${n}`).toContainEqual(play);
    const last = steps.at(-1)!;
    expect(last.caption).toBe(LAST[kind]);
    expect(last.play.solved).toBe(true);
    expect(isClean(last.play)).toBe(true);
  });

  it('shows the kinds of which the captions talk', () => {
    expect(demoTask('settle').kinds).toEqual(['clover', 'hare', 'fox']);
    for (const kind of ['gone', 'more'] as const) expect(demoTask(kind)).toMatchObject({ lost: 'frog' }); // prettier-ignore
  });
  it('shows on every level how that level is played', () => {
    expect(new Set(wildStages.map(({ film }) => film))).toEqual(new Set(KINDS));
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
      const fixture = TestBed.createComponent(WildDemo);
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
      expect(caption()).toBe(en[LAST[kind]]);
      expect(root.querySelectorAll('.film button')).toHaveLength(0);
    });
  });
});
