import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { LocaleService } from '../../core/locale';
import { MotionPreference } from '../../core/motion';
import { demoFrame, type DemoKind, demoOf, demoSteps, FarmDemo } from './farm-demo';
import { farmTranslations } from './farm-messages';
import { buy, canBuy, covers, minus, sleep } from './farm-rules';
import { farmStages } from './farm-stages';

const KINDS: readonly DemoKind[] = ['order', 'chain', 'match', 'chick', 'pair', 'fence', 'swap'];
const en = farmTranslations.en;

describe('the film of The Growing Farm', () => {
  it.each(KINDS)('%s: follows the rules of the game', (kind) => {
    const steps = demoSteps(kind);
    expect(steps.reduce((ms, step) => ms + step.ms, 0)).toBeLessThan(19_000);
    steps.slice(1).forEach((step, n) => {
      const before = steps[n]!;
      step.farms.forEach((farm, who) => {
        const old = before.farms[who]!;
        const same = JSON.stringify(farm) === JSON.stringify(old);
        const name = `${kind} ${n + 1} ${who}`;
        if (same) return;
        if (before.finger === 'buy') {
          expect(canBuy(old, before.offer), name).toBe(true);
          expect(farm, name).toEqual(buy(old, before.offer));
        } else if (step.mood === 'full') {
          expect(step.by, name).toBe(who);
          const truck = before.trucks.findIndex((order, k) => order && !step.trucks[k]);
          expect(covers(old.goods, before.trucks[truck]!), name).toBe(true);
          expect(farm.goods, name).toEqual(minus(old.goods, before.trucks[truck]!));
        } else {
          expect(before.mood, name).toBe('night');
          expect(farm, name).toEqual(sleep(old));
        }
      });
    });
    expect(steps.filter(({ mood }) => mood === 'full').length).toBeGreaterThan(0);
    for (const step of steps) expect(demoFrame(step).farms).toBe(step.farms);
  });

  it('shows on every level how that level is played', () => {
    const kinds = Object.fromEntries(farmStages.map((stage) => [stage.stage, demoOf(stage)]));
    expect(kinds).toMatchObject({ 1: 'order', 9: 'order', 5: 'chain', 11: 'chain', 12: 'match', 20: 'match' }); // prettier-ignore
    expect(kinds).toMatchObject({ 15: 'chick', 16: 'pair', 17: 'fence', 18: 'swap' });
    expect(new Set(Object.values(kinds))).toEqual(new Set(KINDS));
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
      const fixture = TestBed.createComponent(FarmDemo);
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
