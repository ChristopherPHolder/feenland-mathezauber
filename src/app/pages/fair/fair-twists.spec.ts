import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import type { Recipe } from './fair-stages';
import {
  allCombos,
  answerOf,
  compareShares,
  helpForOrder,
  isBanned,
  makeTask,
  meets,
  seated,
  type Task,
} from './fair-tasks';
import { bagSize, KINDS, kindsIn } from './fair-things';
import { fitsPair, isFace, roomOf, WHEEL_STEPS, worstLuck } from './fair-twists';

/** Many tasks of one recipe. */
function many<K extends Task['kind']>(recipe: Recipe, kind: K): Extract<Task, { kind: K }>[] {
  return Array.from({ length: 400 }, (_, n) => {
    const task = makeTask(recipe, seeded(n * 17 + 3));
    if (task.kind !== kind) throw new Error(`No ${kind}`);
    return task as Extract<Task, { kind: K }>;
  });
}
/** How often each answer is right. */
const answers = (tasks: readonly Task[]) => new Set(tasks.map(answerOf));

describe('which bag was it?', () => {
  it('can always have been one of them, and both only where that is the question', () => {
    for (const shape of ['plain', 'trap'] as const)
      expect(answers(many({ kind: 'which', shape }, 'which'))).toEqual(new Set(['left', 'right']));
    expect(answers(many({ kind: 'which', shape: 'both' }, 'which'))).toEqual(new Set(['same']));
  });

  it('sets the trap: the wrong bag has more of the colour that came most', () => {
    for (const task of many({ kind: 'which', shape: 'trap' }, 'which')) {
      const most = KINDS.find((kind) => task.drawn.filter((ball) => ball === kind).length > 1)!;
      const [left, right] = task.bags.map((bag) => bag[most] / bagSize(bag));
      expect(answerOf(task)).toBe(left < right ? 'left' : 'right');
    }
  });
});

describe('two balls at once', () => {
  it.each([
    ['twoSure', 'certain'],
    ['mixSure', 'certain'],
    ['oneSure', 'certain'],
    ['twoSome', 'possible'],
    ['mixSome', 'possible'],
    ['oneSome', 'possible'],
    ['twoNever', 'impossible'],
    ['mixNever', 'impossible'],
  ] as const)('%s is %s', (shape, word) => {
    expect(answers(many({ kind: 'pair', shape }, 'pair'))).toEqual(new Set([word]));
  });

  it('does not care which ball is which', () => {
    expect(fitsPair(['red', 'blue'], 'blue', 'red')).toBe(true);
    expect(fitsPair(['red', 'red'], 'blue', 'red')).toBe(false);
    expect(fitsPair(['red', null], 'blue', 'red')).toBe(true);
  });
});

describe('how many to be certain?', () => {
  it('is the worst luck there can be, with a wish that only its last ball grants', () => {
    for (const need of [1, 2, 'twins'] as const)
      for (const colors of [2, 3] as const)
        for (const task of many({ kind: 'sure', need, colors }, 'sure')) {
          const luck = worstLuck(task);
          const granted = (balls: typeof luck) =>
            task.want
              ? balls.filter((ball) => ball === task.want).length >= task.need
              : new Set(balls).size < balls.length;
          expect(granted(luck)).toBe(true);
          expect(granted(luck.slice(0, -1))).toBe(false);
          // Nothing comes out that is not in the bag, and no answer is more than there is.
          for (const kind of KINDS)
            expect(luck.filter((ball) => ball === kind).length).toBeLessThanOrEqual(task.bag[kind]);
          expect(Math.max(...task.options)).toBeLessThanOrEqual(bagSize(task.bag));
          expect(task.options.length).toBeGreaterThanOrEqual(3);
        }
  });
});

describe('a bag of another size', () => {
  it('can be filled in exactly one way, and never with the balls of the other bag', () => {
    for (const shape of ['grow', 'shrink', 'stretch'] as const)
      for (const { order, size, kinds, start } of many({ kind: 'twin', shape }, 'fill')) {
        if (order.is !== 'like' || !size) throw new Error('No bag beside it');
        const [a, b] = [order.a, kinds.find((kind) => kind !== order.a)!];
        const bags = Array.from({ length: size + 1 }, (_, n) => ({
          ...start,
          [a]: n,
          [b]: size - n,
        }));
        const good = bags.filter((bag) => meets(order, bag));
        expect(good).toHaveLength(1);
        expect(compareShares(good[0][a], size, order.model[a], bagSize(order.model))).toBe('same');
        expect(kindsIn(good[0])).toHaveLength(2);
        expect(size).not.toBe(bagSize(order.model));
        const wrong = bags.find((bag) => !meets(order, bag))!;
        expect(helpForOrder(order, wrong)).toBe('helpLike');
      }
  });
});

describe('a wheel with wide and narrow fields', () => {
  it('is cut into whole steps, and two fields of a colour never look like one', () => {
    for (const shape of ['plain', 'trap', 'same'] as const)
      for (const { fields, widths } of many({ kind: 'spin', shape }, 'spin')) {
        expect(widths.reduce((sum, width) => sum + width, 0)).toBe(WHEEL_STEPS);
        expect(widths).toHaveLength(fields.length);
        fields.forEach((kind, n) => expect(kind).not.toBe(fields[(n + 1) % fields.length]));
      }
  });

  it('sets the trap: the colour with more room has fewer fields', () => {
    for (const task of many({ kind: 'spin', shape: 'trap' }, 'spin')) {
      const count = (kind: string) => task.fields.filter((field) => field === kind).length;
      const more = roomOf(task, task.left) > roomOf(task, task.right);
      expect(count(task.left) < count(task.right)).toBe(more);
      expect(answerOf(task)).toBe(more ? 'left' : 'right');
    }
    expect(answers(many({ kind: 'spin', shape: 'same' }, 'spin'))).toEqual(new Set(['same']));
  });
});

describe('groups of numbers on a die', () => {
  it('knows them', () => {
    const faces = (set: Parameters<typeof isFace>[0]) =>
      [1, 2, 3, 4, 5, 6].filter((value) => isFace(set, value));
    expect(faces({ is: 'even' })).toEqual([2, 4, 6]);
    expect(faces({ is: 'odd' })).toEqual([1, 3, 5]);
    expect(faces({ is: 'over', n: 4 })).toEqual([5, 6]);
    expect(faces({ is: 'under', n: 4 })).toEqual([1, 2, 3]);
    expect(faces({ is: 'one', n: 6 })).toEqual([6]);
  });

  it('asks for the same only where it is, and never compares a group with its like', () => {
    expect(answers(many({ kind: 'faces', shape: 'same' }, 'faces'))).toEqual(new Set(['same']));
    for (const shape of ['near', 'far'] as const)
      for (const task of many({ kind: 'faces', shape }, 'faces')) {
        expect(answerOf(task)).not.toBe('same');
        expect(task.left.is).not.toBe(task.right.is);
      }
  });
});

describe('ways with a rule', () => {
  it('leaves something for every flavour and every topping, and never shows a forbidden one', () => {
    for (const bans of [1, 2])
      for (const task of many(
        { kind: 'ways', what: 'cones', sizes: [3, 3], given: 3, bans },
        'ways',
      )) {
        const all = allCombos(task);
        expect(task.bans).toHaveLength(bans);
        expect(all).toHaveLength(9 - bans);
        expect(task.given.some((combo) => isBanned(task, combo))).toBe(false);
        task.parts.forEach((row, place) =>
          row.forEach((_, choice) =>
            expect(all.some((combo) => combo[place] === choice)).toBe(true),
          ),
        );
      }
  });

  it('takes two guests in a boat as one pair, whoever sits on the left', () => {
    for (const task of many({ kind: 'ways', what: 'boats', sizes: [2, 5], given: 5 }, 'ways')) {
      const all = allCombos(task);
      expect(all).toHaveLength(10);
      for (const [a, b] of all) expect(seated(task, [b, a])).toEqual([a, b]);
    }
  });
});
