import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { LocaleService } from '../../core/locale';
import { locales } from '../../core/messages';
import { MotionPreference } from '../../core/motion';
import { AgentDemo, captionOf, demoSteps, demoTask } from './agent-demo';
import { readWith } from './agent-game';
import { agentTranslations } from './agent-messages';
import { agentStage, agentStages } from './agent-stages';

const en = agentTranslations.en;

describe('the film of Agent Chameleon', () => {
  it.each(agentStages.map((stage) => [stage.stage, stage] as const))(
    'level %i: taps the letters that belong there, or turns the wheel to the word',
    (_, stage) => {
      for (const locale of locales) {
        const task = demoTask(stage, locale);
        const steps = demoSteps(task);
        expect(task.kind).toBe(stage.kinds[0]);
        expect(steps.reduce((ms, { ms: one }) => ms + one, 0)).toBeLessThan(24_000);
        steps.slice(1).forEach((step, n) => {
          const before = steps[n]!;
          if (step.turn !== before.turn) {
            expect(before.finger).toBe('on');
            expect(step.turn).toBe(before.turn + 1);
          }
          if (step.full === before.full) return;
          if (task.kind.way === 'set') {
            expect(before.finger).toBe('read');
            expect(readWith(task, before.turn)).toBe(task.word.text);
          } else expect(task.picks[before.finger as number]).toBe(task.wanted[before.full]);
        });
        expect(steps.at(-1)).toMatchObject({ full: task.wanted.length, open: true });
      }
    },
  );
  it('says something of its own about every kind of message', () => {
    const kinds = agentStages.map(({ kinds: [first] }) => captionOf(first!));
    expect(new Set(kinds).size).toBeGreaterThanOrEqual(10);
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
    it.each([1, 3, 11, 13, 18])('level %i: plays once and rests on its last picture', (level) => {
      const fixture = TestBed.createComponent(AgentDemo);
      fixture.componentRef.setInput('kind', agentStage(`agent-${level}`));
      fixture.detectChanges();
      const root = fixture.nativeElement as HTMLElement;
      const caption = () => root.querySelector('.caption')?.textContent?.trim();
      expect(caption()).toBe(en.capLook);
      for (let t = 0; t < 30_000; t += 500) {
        vi.advanceTimersByTime(500);
        fixture.detectChanges();
      }
      expect(caption()).toBe(en.capOut);
      // Nothing in the film can be tapped or reached with the keyboard.
      expect(root.querySelectorAll('.film button:not([tabindex="-1"]):not([disabled])')).toHaveLength(0); // prettier-ignore
    });
  });
});
