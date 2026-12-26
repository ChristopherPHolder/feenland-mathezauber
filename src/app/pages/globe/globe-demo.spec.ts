import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { LocaleService } from '../../core/locale';
import { MotionPreference } from '../../core/motion';
import { demoSteps, GlobeDemo } from './globe-demo';
import { flyTo, hopTo, isDone, isHop, isTour, land, type Play, startOf } from './globe-game';
import { globeTranslations } from './globe-messages';
import { type GlobeFilm, globeStages, tripKm } from './globe-stages';
import { LANDMARK_AT } from './globe-places';
import { globeLayout, show } from './globe-view';

const KINDS: readonly GlobeFilm[] = [
  'pins',
  'land',
  'look',
  'tour',
  'lost',
  'shape',
  'field',
  'beep',
  'trip',
  'parcel',
];
const en = globeTranslations.en;
/** The move of the game that leads from one picture to the next. */
function moved(before: Play, after: Play): Play {
  if (isTour(before)) return flyTo(before, (after as typeof before).done.at(-1)!);
  if (isHop(before)) return hopTo(before, (after as typeof before).path.at(-1)!);
  const { landings, aboard, task } = after as typeof before;
  if (aboard && !before.aboard && task.goal.kind === 'animal')
    return land(before, after.at, false, task.goal.animal);
  return land(before, landings.at(-1)!.place, false);
}

describe('the film of Around the World', () => {
  it.each(KINDS)('%s: follows the rules of the game', (kind) => {
    const steps = demoSteps(kind);
    expect(steps.reduce((ms, { ms: more }) => ms + more, 0)).toBeLessThan(20_000);
    expect(steps[0]!.play).toEqual(startOf(steps[0]!.play.task));
    for (const [n, { play }] of steps.entries())
      if (n && play !== steps[n - 1]!.play)
        expect(play, `${kind} ${n}`).toEqual(moved(steps[n - 1]!.play, play));
    expect(isDone(steps.at(-1)!.play)).toBe(true);
  });

  it.each(KINDS)('%s: the finger only taps what is in sight', (kind) => {
    for (const { finger, view, play } of demoSteps(kind))
      if (typeof finger === 'object' && 'place' in finger) {
        const at = globeLayout(400, 216, { zoom: isHop(play) ? 'europe' : 'world' });
        const { x, y, front } = show(finger.place, view, at);
        expect(front).toBeGreaterThan(0.3);
        expect(x > 0 && x < 400 && y > 0 && y < 216).toBe(true);
      }
  });

  it('shows a tour that only works out in the order it is flown', () => {
    const { play } = demoSteps('tour').at(-1)!;
    if (!isTour(play)) throw new Error('No tour');
    expect(play.refills).toBe(0);
    // The way of the film is not the order of the cards, and that one would not do.
    expect(play.done).not.toEqual(play.task.stops);
    expect(tripKm(play.task.from, play.task.stops)).toBeGreaterThan(play.task.gas);
    expect(LANDMARK_AT[play.done.at(-1)!]).toEqual(play.at);
  });

  it('has a film for every level', () => {
    expect(globeStages[0]!.film).toBe('pins');
    expect(globeStages.at(-1)!.film).toBe('parcel');
    expect(new Set(globeStages.map(({ film }) => film))).toEqual(new Set(KINDS));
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
      const fixture = TestBed.createComponent(GlobeDemo);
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
      expect(root.querySelector('.stage')!.hasAttribute('inert')).toBe(true);
    });
  });
});
