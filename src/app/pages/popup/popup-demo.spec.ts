import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { LocaleService } from '../../core/locale';
import type { Locale } from '../../core/messages';
import { MotionPreference } from '../../core/motion';
import { TOY_NAMES } from '../../shared/toys/toy-names';
import { cellsOf } from './popup-cross';
import { demoPage, demoSteps, PopupDemo } from './popup-demo';
import {
  isDone,
  pickStrip,
  place,
  type PopupPlay,
  put,
  startPlay,
  tapCell,
  touch,
} from './popup-game';
import { popupTranslations } from './popup-messages';
import { type FilmKind, popupStages } from './popup-stages';

const KINDS: readonly FilmKind[] = [
  'write',
  'cross',
  'mend',
  'blot',
  'place',
  'read',
  'label',
  'vowels',
  'swap',
  'parts',
  'find',
  'rhyme',
];
const LOCALES = Object.keys(TOY_NAMES) as Locale[];
const en = popupTranslations.en;
const movesFrom = (play: PopupPlay): PopupPlay[] => {
  const cells = play.page.slots.flatMap(cellsOf);
  if (play.page.kind === 'swap' || play.page.kind === 'find')
    return cells.map((cell) => touch(play, cell).play);
  return [
    ...play.page.piles.flatMap(({ letter }) => put(play, letter)?.play ?? []),
    ...cells.map((cell) => tapCell(play, cell)),
    ...play.page.strips.map((n) => pickStrip(play, n)),
    ...play.page.slots.flatMap((_, n) =>
      play.picked === null ? [] : [place(play, play.picked, n).play],
    ),
  ];
};

describe('the film of The Pop-up Book', () => {
  for (const locale of LOCALES)
    it.each(KINDS)(`${locale} %s: follows the rules of the game`, (kind) => {
      const steps = demoSteps(kind, locale);
      expect(steps.reduce((ms, { ms: more }) => ms + more, 0)).toBeLessThan(30_000);
      expect(steps[0]!.play).toEqual(startPlay(demoPage(kind, locale)));
      for (const [n, { play }] of steps.entries())
        // Between two pictures there is one move at the most.
        if (n && play !== steps[n - 1]!.play)
          expect(movesFrom(steps[n - 1]!.play), `${kind} ${n}`).toContainEqual(play);
      const last = steps.at(-1)!;
      expect(last.caption).toBe('capJumps');
      expect(isDone(last.play)).toBe(true);
      expect(last.play.misses.every((many) => many === 0)).toBe(true);
    });

  it('shows on every level how that level is played', () => {
    expect(new Set(popupStages.map(({ film }) => film))).toEqual(new Set(KINDS));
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
      const fixture = TestBed.createComponent(PopupDemo);
      fixture.componentRef.setInput('kind', kind);
      fixture.detectChanges();
      const root = fixture.nativeElement as HTMLElement;
      const caption = () => root.querySelector('.caption')?.textContent?.trim();
      const steps = demoSteps(kind, 'en');
      expect(caption()).toBe(en[steps[0]!.caption]);
      for (let t = 0; t < 34_000; t += 250) {
        vi.advanceTimersByTime(250);
        fixture.detectChanges();
      }
      expect(caption()).toBe(en.capJumps);
      expect(root.querySelectorAll('.film button')).toHaveLength(0);
    });
  });
});
