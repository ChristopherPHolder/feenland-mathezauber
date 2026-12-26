import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { bodyOf } from './xray-bodies';
import { xrayLevels } from './xray-levels';
import {
  apart,
  GAPS,
  openClinic,
  SAME,
  SAME_LIMBS,
  SHAPES,
  TOY_THINGS,
  xrayStage,
  xrayStages,
  type XrayTask,
} from './xray-stages';

const rulesOf = (stage: number) => xrayStage(`xray-${stage}`)!;
const rounds = (stage: number) =>
  Array.from({ length: 60 }, (_, seed) => openClinic(rulesOf(stage), seeded(seed + 1)));

const keyOf = (task: XrayTask) => `${task.patient} ${'part' in task ? task.part : ''} ${'side' in task ? `${task.side} ${task.behind}` : ''}`; // prettier-ignore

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
        expect(tasks.map(({ kind }) => kind)).toEqual(rulesOf(stage).tasks.map(({ kind }) => kind)); // prettier-ignore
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
    for (const stage of [3, 4, 5, 6, 7, 9, 12, 13, 15, 17, 18, 19, 20])
      for (const tasks of rounds(stage)) {
        const keys = tasks.map((task) => keyOf(task));
        const others = new Set(rounds(stage).flat().map(keyOf)); // prettier-ignore
        expect(new Set(keys).size, `level ${stage}`).toBe(Math.min(others.size, tasks.length));
      }
  });

  it('has twenty levels, and keeps the numbers of the first fourteen', () => {
    expect(xrayLevels).toHaveLength(20);
    const numbers = xrayStages.map(({ stage }) => stage);
    expect([...numbers].sort((a, b) => a - b)).toEqual(Array.from({ length: 20 }, (_, n) => n + 1));
    expect(numbers.filter((n) => n <= 13)).toEqual(Array.from({ length: 13 }, (_, n) => n + 1));
    expect(numbers.at(-1)).toBe(14);
  });

  it('level 15: there is one card with the right shape, and later others that are like it', () => {
    for (const round of rounds(15))
      for (const [n, task] of round.entries()) {
        if (task.kind !== 'shadow') throw new Error('a shadow');
        const { toy } = task.things[0]!;
        expect(new Set(task.cards).size).toBe(n < 3 ? 3 : 4);
        expect(task.cards).toContain(toy);
        const like = SHAPES.find((all: readonly string[]) => all.includes(toy))! as readonly string[]; // prettier-ignore
        expect(task.cards.filter((one) => like.includes(one)).length).toBe(n < 3 ? 1 : 3);
      }
  });

  it('level 16: one bone has healed, and the casts do not lie on each other', () => {
    for (const task of rounds(16).flat()) {
      if (task.kind !== 'cast') throw new Error('casts');
      expect(task.casts).toContain(task.healed);
      expect(new Set(task.casts).size).toBe(task.casts.length);
      expect(task.casts.length).toBeGreaterThanOrEqual(2);
      for (const n of task.casts) expect(apart(task.patient)).toContain(n);
    }
  });

  it('level 17: the missing bone is on one card, and nothing that looks the same', () => {
    for (const task of rounds(17).flat()) {
      if (task.kind !== 'gap') throw new Error('a gap');
      const [, groups] = GAPS.find(([who]) => who === task.patient)!;
      expect(task.cards.filter((one) => one === task.part)).toHaveLength(1);
      for (const group of groups)
        expect(task.cards.filter((one) => group.includes(one)).length).toBeLessThan(2);
    }
    for (const [who, groups] of GAPS) {
      expect(groups.length).toBeGreaterThanOrEqual(4);
      for (const part of groups.flat())
        expect(bodyOf(who).bones.map(({ id }) => id), who).toContain(part); // prettier-ignore
    }
  });

  it('level 18: asks for left and right, and never three times for the same', () => {
    for (const round of rounds(18)) {
      const sides = round.map((task) => (task.kind === 'side' ? task.side : ''));
      expect(new Set(sides)).toEqual(new Set(['left', 'right']));
      for (let n = 2; n < sides.length; n++)
        expect(new Set(sides.slice(n - 2, n + 1)).size).toBeGreaterThan(1);
    }
  });

  it('level 19: shows bones that the child and the animal have', () => {
    for (const [who, part, mine] of [...SAME, ...SAME_LIMBS]) {
      expect(bodyOf(who).bones.map(({ id }) => id)).toContain(part);
      for (const one of mine) expect(bodyOf('child').bones.map(({ id }) => id)).toContain(one);
    }
  });

  it('level 20: the light rests, and bones and organs take turns', () => {
    for (const task of rounds(20).flat()) expect(task).toMatchObject({ kind: 'part', blind: true });
  });

  it('puts those side by side who look alike inside', () => {
    for (const task of rounds(10).flat())
      if (task.kind === 'who') {
        expect(task.alike).toBe(true);
        expect(task.cards).toHaveLength(4);
      }
  });
});
