import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { bodyOf } from './xray-bodies';
import { openClinic, TOY_THINGS, xrayStage, xrayStages } from './xray-stages';

const rounds = (stage: number) =>
  Array.from({ length: 60 }, (_, seed) => openClinic(xrayStages[stage - 1]!, seeded(seed + 1)));

describe('the levels of The X-ray Clinic', () => {
  it('finds a level by its address', () => {
    expect(xrayStage('xray-3')?.stage).toBe(3);
    expect(xrayStage('xray-99')).toBeUndefined();
    expect(xrayStage(null)).toBeUndefined();
  });

  it.each(xrayStages.map(({ stage }) => stage))(
    'level %i: has patients that can be helped',
    (stage) => {
      for (const tasks of rounds(stage)) {
        expect(tasks.length).toBeGreaterThanOrEqual(5);
        expect(tasks.map(({ kind }) => kind)).toEqual(xrayStages[stage - 1]!.tasks.map(({ kind }) => kind)); // prettier-ignore
        for (const task of tasks) {
          const { cracks, belly } = bodyOf(task.patient);
          if (task.kind === 'crack') expect(cracks[task.crack]).toBeDefined();
          if (task.kind === 'who') {
            expect(task.cards).toContain(task.patient);
            expect(new Set(task.cards).size).toBe(task.cards.length);
          }
          if (task.kind === 'things') {
            // Each thing has its own place, and nothing is food and rubbish at once.
            expect(new Set(task.things.map(({ at }) => at.join())).size).toBe(task.things.length);
            expect(belly.length).toBeGreaterThanOrEqual(task.things.length);
            expect(task.things.some(({ food }) => !food)).toBe(true);
            for (const { toy, food } of task.things)
              expect((TOY_THINGS as readonly string[]).includes(toy)).toBe(!food);
          }
        }
      }
    },
  );

  it('never asks the same twice in a round, as long as there is something else', () => {
    for (const stage of [3, 4, 5, 6, 7, 9, 12, 13])
      for (const tasks of rounds(stage)) {
        const keys = tasks.map((task) =>
          'part' in task ? `${task.patient} ${task.part}` : task.patient,
        );
        const others = new Set(rounds(stage).flat().map((task) => ('part' in task ? `${task.patient} ${task.part}` : task.patient))); // prettier-ignore
        expect(new Set(keys).size, `level ${stage}`).toBe(Math.min(others.size, tasks.length));
      }
  });

  it('puts those side by side who look alike inside', () => {
    for (const task of rounds(10).flat())
      if (task.kind === 'who') {
        expect(task.alike).toBe(true);
        expect(task.cards).toHaveLength(4);
      }
  });
});
