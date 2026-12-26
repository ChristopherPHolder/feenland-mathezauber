import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { LocaleService } from '../../core/locale';
import { MotionPreference } from '../../core/motion';
import { type DemoKind, demoFrame, demoOf, demoSteps, TurtleDemo } from './turtle-demo';
import { animalsOn, coveredBy } from './turtle-land';
import { turtleTranslations } from './turtle-messages';
import { turtleStages } from './turtle-stages';

const KINDS: readonly DemoKind[] = ['add', 'times', 'rival', 'join', 'guest', 'rainbow', 'river'];
const en = turtleTranslations.en;

describe('the film of Turtle Land', () => {
  it.each(KINDS)('%s: lays a tile where it fits, and the land grows', (kind) => {
    const steps = demoSteps(kind);
    for (const { shell, place, offer, picked } of steps) {
      if (place) expect(coveredBy(shell, place)).not.toBe(null);
      if (picked !== undefined) expect(offer[picked]).toBeDefined();
    }
    expect(animalsOn(steps.at(-1)!.shell)).toBeGreaterThan(animalsOn(steps[0]!.shell));
    expect(steps.reduce((ms, step) => ms + step.ms, 0)).toBeLessThan(16_000);
    // Where the tile is laid it joins something, so the child sees what laying is good for.
    const laid = steps.filter(({ finger }) => finger === 'lay').at(-1)!;
    expect(demoFrame(laid).held!.joins.length).toBeGreaterThan(0);
  });

  it('shows on every level how that level is played', () => {
    const kinds = turtleStages.map(demoOf);
    expect(kinds[0]).toBe('add');
    turtleStages.forEach(({ rival }, index) => expect(kinds[index] === 'rival').toBe(!!rival));
    expect(new Set(kinds)).toEqual(new Set(KINDS));
  });

  it('shows what is new: a house for the guest, a rainbow for both, a river that falls', () => {
    const last = (kind: DemoKind) => demoFrame(demoSteps(kind).at(-1)!);
    expect(last('guest').counting).toMatchObject({ houses: 2, fields: [4, 5, 6, 7] });
    expect(last('join').counting).toMatchObject({ houses: 2, fields: [4, 5, 6, 7] });
    const [wood, lake] = demoSteps('rainbow')
      .slice(-2)
      .map((step) => demoFrame(step).counting!);
    expect(wood).toMatchObject({ land: 'forest', houses: 2, fields: [4, 5, 6] });
    expect(lake).toMatchObject({ land: 'lake', houses: 1, fields: [5, 9, 10] });
    expect(last('river').falls).toEqual([4, 7]);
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
      const fixture = TestBed.createComponent(TurtleDemo);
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
      // Pictures of buttons are nothing to tab to.
      expect(root.querySelectorAll('.film button')).toHaveLength(0);
    });
  });
});
