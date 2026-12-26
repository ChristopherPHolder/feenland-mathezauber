import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { LocaleService } from '../../core/locale';
import { MotionPreference } from '../../core/motion';
import { demoSteps, FILMS, RayDemo } from './ray-demo';
import { lightOf, startPlay } from './ray-game';
import { rayTranslations } from './ray-messages';
import { allAwake, settingOf, trace } from './ray-optics';
import { type FilmKind, rayStages } from './ray-stages';

const KINDS = Object.keys(FILMS) as FilmKind[];
const en = rayTranslations.en;

describe('the film of The Sunbeam Palace', () => {
  it.each(KINDS)('%s: ends with everybody awake', (kind) => {
    const { hall } = FILMS[kind];
    const steps = demoSteps(kind);
    expect(steps.reduce((ms, { ms: more }) => ms + more, 0)).toBeLessThan(30_000);
    expect(steps[0]!.play).toEqual(startPlay(hall));
    const last = steps.at(-1)!;
    expect(last.caption).toBe('capDone');
    expect(last.play.solved).toBe(true);
    // Nobody is said to sleep when they are awake.
    for (const { caption, play } of steps)
      if (caption === 'capMiss' || caption === 'capBat') expect(play.solved).toBe(false);
    if (kind === 'guess' || kind === 'gate') return;
    // There is something to do: nobody is awake before the mirrors are touched.
    expect(allAwake(hall, trace(hall, settingOf(hall)))).toBe(false);
  });

  it('shows the bat awake, both ways of glass, and light of one colour', () => {
    const lights = (kind: FilmKind) => demoSteps(kind).filter(({ play }) => play.open).map(({ play }) => lightOf(play)); // prettier-ignore
    expect(lights('bat').some(({ bats }) => bats.length)).toBe(true);
    expect(lights('half').at(-1)!.statues).toHaveLength(2);
    expect(
      lights('glass')
        .at(-1)!
        .legs.map(({ light }) => light),
    ).toEqual(['sun', 'red', 'red']);
    expect(
      lights('suns')
        .at(-1)!
        .legs.filter(({ start }) => !start),
    ).toHaveLength(2);
  });

  it('shows two mirrors that turn at one tap, one that slides, a stone and all the colours', () => {
    const last = (kind: FilmKind) => demoSteps(kind).at(-1)!.play;
    expect(last('twins').tilts).toEqual(['/', '/']);
    expect(last('rails').slid).toEqual([1]);
    expect(last('shade').put).toEqual([null, 'stone']);
    expect(last('gate').gate).toBe(0);
    expect(new Set(lightOf(last('prism')).legs.map(({ light }) => light)).size).toBe(4);
  });

  it('shows on every level how that level is played', () => {
    expect(new Set(rayStages.map(({ film }) => film))).toEqual(new Set(KINDS));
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
      const fixture = TestBed.createComponent(RayDemo);
      fixture.componentRef.setInput('kind', kind);
      fixture.detectChanges();
      const root = fixture.nativeElement as HTMLElement;
      const caption = () => root.querySelector('.caption')?.textContent?.trim();
      expect(caption()).toBe(en[demoSteps(kind)[0]!.caption]);
      for (let t = 0; t < 32_000; t += 250) {
        vi.advanceTimersByTime(250);
        fixture.detectChanges();
        await Promise.resolve();
      }
      expect(caption()).toBe(en.capDone);
      expect(root.querySelectorAll('.film button, .film [role=status]')).toHaveLength(0);
    });
  });
});
