import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { LocaleService } from '../../core/locale';
import type { Locale } from '../../core/messages';
import { MotionPreference } from '../../core/motion';
import { demoSteps, PickyDemo } from './picky-demo';
import { FLY } from './picky-frame';
import { clear, feed, name, type PickyPlay, possible, startPlay, whoEats } from './picky-game';
import { pickyTranslations } from './picky-messages';
import { TOY_NAMES as NAMES } from '../../shared/toys/toy-names';
import { ideasFor, type PickyFilm, pickyStages } from './picky-stages';
import { likes } from './picky-things';

const KINDS: readonly PickyFilm[] = [
  'taste',
  'not',
  'last',
  'bites',
  'share',
  'two',
  'three',
  'double',
  'either',
  'letter',
  'long',
];
const LOCALES = Object.keys(NAMES) as Locale[];
const en = pickyTranslations.en;
const movesFrom = (play: PickyPlay): PickyPlay[] => [
  ...play.table.flatMap((_, n) =>
    ([0, 1, 2, 3, 4] as const).flatMap((to) => feed(play, n, to)?.play ?? []),
  ),
  clear(play),
  ...(play.task.cards[play.named] ?? []).map((rule) => name(play, rule).play),
];

describe('the film of The Picky Monsters', () => {
  for (const locale of LOCALES)
    it.each(KINDS)(`${locale} %s: follows the rules of the game`, (kind) => {
      const steps = demoSteps(kind, NAMES[locale]);
      expect(steps.reduce((ms, { ms: more }) => ms + more, 0)).toBeLessThan(
        kind === 'three' ? 34_000 : 28_000,
      );
      expect(steps[0]!.play).toEqual(startPlay(steps[0]!.play.task));
      // Nothing in it can be argued about.
      const { task } = steps[0]!.play;
      for (const id of [...task.things, ...task.shown.map((one) => one.id)])
        for (const rule of task.cards.flat())
          expect(likes(rule, id, task.names), `${id} ${rule.join()}`).not.toBeNull();
      for (const [n, { play, meal, seen, ms }] of steps.entries()) {
        // It is on a plate in the desk only when it has been eaten.
        expect(seen).toBeLessThanOrEqual(play.served.length);
        if (meal && seen < play.served.length) expect(ms).toBeGreaterThanOrEqual(FLY * 1000);
        if (!n || play === steps[n - 1]!.play) continue;
        // Between two pictures there is one move.
        expect(movesFrom(steps[n - 1]!.play), `${kind} ${n}`).toContainEqual(play);
      }
      const last = steps.at(-1)!;
      expect(last).toMatchObject({ right: true, caption: 'capRight' });
      expect(last.play).toMatchObject({ named: task.rules.length, wrong: 0 });
      // It was found by thinking: nothing else was left.
      if (task.kind !== 'last')
        return task.rules.forEach((_, monster) =>
          expect(possible(last.play, monster)).toHaveLength(1),
        );
      const right = task.things.filter((id) => whoEats(last.play, id));
      expect(right).toHaveLength(1);
      for (const rule of ideasFor(task.shown, task.names))
        for (const id of task.things)
          if (id !== right[0]) expect(likes(rule, id, task.names)).toBe(false);
    });

  it('shows on every level how that level is played', () => {
    expect(new Set(pickyStages.map(({ film }) => film))).toEqual(new Set(KINDS));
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
      const fixture = TestBed.createComponent(PickyDemo);
      fixture.componentRef.setInput('kind', kind);
      fixture.detectChanges();
      const root = fixture.nativeElement as HTMLElement;
      const caption = () => root.querySelector('.caption')?.textContent?.trim();
      const steps = demoSteps(kind, NAMES.en);
      expect(caption()).toBe(en[steps[0]!.caption]);
      for (let t = 0; t < 36_000; t += 500) {
        vi.advanceTimersByTime(500);
        fixture.detectChanges();
      }
      expect(caption()).toBe(en[steps.at(-1)!.caption]);
      expect(root.querySelectorAll('.film button')).toHaveLength(0);
    });
  });
});
