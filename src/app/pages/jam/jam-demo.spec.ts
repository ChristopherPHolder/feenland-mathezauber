import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { LocaleService } from '../../core/locale';
import { MotionPreference } from '../../core/motion';
import { type DemoKind, demoFrame, demoLeaf, demoOf, demoSteps, JamDemo } from './jam-demo';
import { startOf, crawl } from './jam-game';
import { blockersOf, crawlerOf, isDone, leaverOf } from './jam-leaf';
import { jamTranslations } from './jam-messages';
import { jamStages } from './jam-stages';

const KINDS: readonly DemoKind[] = ['one', 'dew', 'two', 'bird', 'berry', 'friends'];
const en = jamTranslations.en;

describe('the film of Caterpillar Jam', () => {
  it.each(KINDS)('%s: follows the rules of the game', (kind) => {
    const steps = demoSteps(kind);
    expect(isDone(steps.at(-1)!.leaf)).toBe(true);
    expect(steps.reduce((ms, step) => ms + step.ms, 0)).toBeLessThan(16_000);
    let play = startOf(demoLeaf(kind));
    for (const [n, { leaf, leaves, lit }] of steps.entries()) {
      for (const id of lit ?? []) expect(blockersOf(leaf)).toContain(id);
      // Whoever leaves has a free way.
      if (leaves) {
        expect(leaverOf(leaf)?.id).toBe(leaves);
        expect(demoFrame(kind, steps[n]!).held?.id).toBe(leaves);
      }
      for (const one of leaf.crawlers) {
        const before = crawlerOf(play.leaf, one.id);
        if (!before || before.at === one.at) continue;
        const next = crawl(play, one.id, one.at);
        expect(next, `${kind} ${n} ${one.id}`).not.toBe(null);
        play = next!;
      }
    }
  });

  it('shows on every level how that level is played', () => {
    const kinds = jamStages.map(demoOf);
    expect(kinds[0]).toBe('one');
    jamStages.forEach(({ duo }, n) => expect(kinds[n] === 'two').toBe(duo));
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
      const fixture = TestBed.createComponent(JamDemo);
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
