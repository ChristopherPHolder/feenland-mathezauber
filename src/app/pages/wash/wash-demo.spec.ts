import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { LocaleService } from '../../core/locale';
import { MotionPreference } from '../../core/motion';
import { type DemoKind, demoOf, demoSteps, ropesOf, WashDemo } from './wash-demo';
import { hang, isHung, lineOf, type Play } from './wash-game';
import { washTranslations } from './wash-messages';
import { placeOf, washStages } from './wash-stages';

const KINDS: readonly DemoKind[] = [
  'row',
  'set',
  'step',
  'lift',
  'dots',
  'sums',
  'wild',
  'ice',
  'boards',
  'pegs',
];
const en = washTranslations.en;

describe('the film of Washing Day', () => {
  it.each(KINDS)('%s: follows the rules of the game', (kind) => {
    const steps = demoSteps(kind);
    expect(steps.reduce((ms, { ms: more }) => ms + more, 0)).toBeLessThan(16_000);
    const { lines, basket } = steps[0]!;
    let play: Play = { ...ropesOf(kind), lines, basket, before: null };
    for (const [n, step] of steps.entries()) {
      for (const sock of step.lines.flat()) {
        const to = step.lines.findIndex((line) => line.includes(sock));
        if (lineOf(play, sock.id) === to) continue;
        const next = hang(play, sock.id, to);
        expect(next, `${kind} ${n} ${sock.id}`).not.toBe(null);
        play = next!;
      }
      expect(play.lines, `${kind} ${n}`).toEqual(step.lines);
      expect(play.basket, `${kind} ${n}`).toEqual(step.basket);
    }
    expect(isHung(play)).toBe(true);
    expect(steps.at(-1)!.party).toBe(true);
  });

  it('shows on every level how that level is played', () => {
    const kinds = washStages.map(demoOf);
    const of = (stage: number) => kinds[placeOf(stage) - 1];
    expect([1, 4, 6, 9].map(of)).toEqual(['row', 'set', 'lift', 'step']);
    expect([15, 16, 17, 18, 19, 20].map(of)).toEqual([
      'dots',
      'sums',
      'wild',
      'ice',
      'boards',
      'pegs',
    ]);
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
      const fixture = TestBed.createComponent(WashDemo);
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
