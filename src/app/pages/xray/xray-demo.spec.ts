import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { LocaleService } from '../../core/locale';
import { MotionPreference } from '../../core/motion';
import { demoSteps, demoTask, XrayDemo } from './xray-demo';
import { cardsOf, choose, guess, isClean, partsOf, startPlay, type XrayPlay } from './xray-game';
import { type XrayMessageKey, xrayTranslations } from './xray-messages';
import { type FilmKind, xrayStages } from './xray-stages';

const LAST: Readonly<Record<FilmKind, XrayMessageKey>> = {
  things: 'capOut',
  food: 'capOut',
  part: 'capYes',
  does: 'capYes',
  crack: 'capPlaster',
  who: 'capWho',
  way: 'capWay',
  shadow: 'capOut',
  cast: 'capOff',
  gap: 'capFits',
  side: 'capYes',
  same: 'capSame',
  blind: 'capYes',
};
const KINDS = Object.keys(LAST) as FilmKind[];
const en = xrayTranslations.en;
const movesFrom = (play: XrayPlay): XrayPlay[] => {
  const { task } = play;
  return [
    ...(task.kind === 'things'
      ? task.things.map((_, n) => choose(play, { on: 'thing', n }).play)
      : []),
    ...cardsOf(task).map((card) => guess(play, card).play),
    ...(task.kind === 'cast' ? task.casts.map((n) => choose(play, { on: 'cast', n }).play) : []),
    ...partsOf(task).flatMap(
      ({ id }) =>
      ([undefined, 'left', 'right'] as const).map((side) => choose(play, { on: 'part', part: id, side }).play), // prettier-ignore
    ),
    choose(play, { on: 'crack' }).play,
  ];
};

describe('the film of The X-ray Clinic', () => {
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

  it('has the elephant behind the screen, because it says so', () => {
    expect(demoTask('who').patient).toBe('elephant');
  });
  it('shows on every level how that level is played', () => {
    expect(new Set(xrayStages.map(({ film }) => film))).toEqual(new Set(KINDS));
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
      const fixture = TestBed.createComponent(XrayDemo);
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
