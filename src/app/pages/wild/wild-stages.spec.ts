import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { type Counts, fewest, many, runDay, total } from './wild-day';
import {
  eatersHere,
  FOOD,
  foodsHere,
  isPlant,
  type KindId,
  KINDS,
  PLACES,
  STRANGERS,
  tierOf,
} from './wild-kinds';
import { TOTAL_STAGES } from './wild-levels';
import {
  hungryWithout,
  type LivingTask,
  moreWithout,
  openRound,
  questions,
  wildStages,
  works,
} from './wild-stages';

const rounds = wildStages.flatMap((stage) =>
  Array.from({ length: 30 }, (_, seed) => ({ stage, tasks: openRound(stage, seeded(seed + 1)) })),
);
/** Every way to fill a place, with at most `room` in it. */
function* fillings({ kinds, fixed, room }: LivingTask): Generator<Counts> {
  const free = kinds.filter((kind) => !fixed[kind]);
  function* fill(at: number, counts: Counts, left: number): Generator<Counts> {
    const kind = free[at];
    if (!kind) return yield counts;
    for (let n = 0; n <= left; n++) yield* fill(at + 1, { ...counts, [kind]: n }, left - n);
  }
  yield* fill(0, fixed, room - total(fixed));
}

describe('who eats what', () => {
  it('begins with plants, and everybody finds something', () => {
    for (const { kinds } of PLACES) {
      expect(kinds.filter(isPlant)).toHaveLength(1);
      expect(isPlant(kinds[0]!)).toBe(true);
      for (const kind of kinds.slice(1)) expect(foodsHere(kind, kinds)).not.toEqual([]);
      // From the plants to the hunters.
      const tiers = kinds.map((kind) => tierOf(kind, kinds));
      expect(tiers).toEqual([...tiers].sort((a, b) => a - b));
    }
    for (const kind of KINDS) expect(PLACES.some(({ kinds }) => kinds.includes(kind))).toBe(true);
  });
  it('never lets two meet of which one might eat the other after all', () => {
    const never: readonly (readonly [KindId, KindId])[] = [
      ['owl', 'squirrel'],
      ['tit', 'hazelnut'],
      ['orca', 'herring'],
      ['fox', 'frog'],
      ['penguin', 'herring'],
      ['heron', 'frog'],
      ['snake', 'mouse'],
      ['lion', 'hare'],
    ];
    for (const { land, kinds } of PLACES)
      for (const guest of [null, ...STRANGERS[land]]) {
        const all = guest ? [...kinds, guest] : kinds;
        for (const [one, other] of never) expect(all.includes(one) && all.includes(other)).toBe(false); // prettier-ignore
        if (!guest) continue;
        expect(kinds).not.toContain(guest);
        expect(foodsHere(guest, kinds)).toEqual([]);
        expect(eatersHere(guest, kinds)).toEqual([]);
      }
    expect(Object.keys(FOOD)).toHaveLength(KINDS.length - 6);
  });
});

describe('a day', () => {
  const chain = ['algae', 'flea', 'stickleback', 'heron'] as const;
  it('is good when nobody is hungry and some of every kind are left', () => {
    const day = runDay(chain, { heron: 1, stickleback: 2, flea: 3, algae: 4 });
    expect(day.good).toBe(true);
    expect(day.meals.map(({ eater, bites }) => [eater, bites.length])).toEqual([
      ['flea', 3],
      ['stickleback', 2],
      ['heron', 1],
    ]);
  });
  it('ends at the first meal at which something goes wrong', () => {
    const last = runDay(chain, { heron: 1, stickleback: 1, flea: 3, algae: 4 }).meals.at(-1)!;
    expect(last).toMatchObject({ eater: 'heron', hungry: [], empty: ['stickleback'] });
    const early = runDay(chain, { heron: 1, stickleback: 2, flea: 5, algae: 4 });
    expect(early.meals).toHaveLength(1);
    expect(early.meals[0]).toMatchObject({ eater: 'flea', hungry: [4], empty: ['algae'] });
  });
  it('lets whoever is choosy eat first, and the others take what there is most of', () => {
    const kinds = ['clover', 'hare', 'mouse', 'fox', 'owl'] as const;
    const day = runDay(kinds, { clover: 5, hare: 2, mouse: 2, fox: 1, owl: 1 });
    expect(day.good).toBe(true);
    expect(day.meals.at(-2)!.eater).toBe('owl');
    expect(day.meals.at(-1)!.bites[0]!.food).toBe('hare');
  });
  it('knows more than one bite', () => {
    const kinds = ['grass', 'zebra', 'lion'] as const;
    expect(fewest(kinds, { lion: 1 }, { lion: 2 })).toEqual({ lion: 1, zebra: 3, grass: 4 });
    expect(runDay(kinds, { lion: 1, zebra: 2, grass: 4 }, { lion: 2 }).good).toBe(false);
  });
});

describe('the rounds', () => {
  it('has a round for every level', () => {
    expect(wildStages).toHaveLength(TOTAL_STAGES);
    for (const { tasks } of rounds) {
      expect(tasks.length).toBeGreaterThanOrEqual(4);
      for (let n = 1; n < tasks.length; n++)
        if (tasks[n]!.kind !== 'gone')
          expect(tasks[n]!.kinds.join()).not.toBe(tasks[n - 1]!.kinds.join());
    }
  });
  it('can be solved in every place, never without thinking, and `fewest` really is the fewest', () => {
    const seen = new Set<string>();
    for (const { tasks } of rounds)
      for (const task of tasks) {
        if (task.kind !== 'settle') continue;
        const key = JSON.stringify(task);
        if (seen.has(key)) continue;
        seen.add(key);
        const good = [...fillings(task)].filter((counts) => works(task, counts));
        const least = Math.min(...good.map(total));
        expect(least).toBe(total(fewest(task.kinds, task.fixed, task.appetite)));
        expect(task.room - least).toBeLessThanOrEqual(2);
        for (const counts of good)
          for (const kind of task.kinds) expect(many(counts, kind)).toBeLessThanOrEqual(9);
        expect(task.room).toBeLessThanOrEqual(16);
      }
    expect(seen.size).toBeGreaterThan(30);
  });
  it('can be put right with exactly the changes that are allowed', () => {
    const seen = new Set<string>();
    for (const { tasks } of rounds)
      for (const task of tasks) {
        if (task.kind !== 'fix' || seen.has(JSON.stringify(task))) continue;
        seen.add(JSON.stringify(task));
        expect(works(task, task.start)).toBe(false);
        expect(total(task.start)).toBeLessThanOrEqual(task.room);
        const needed = [...fillings(task)]
          .filter((counts) => works(task, counts))
          .map((counts) =>
            task.kinds.reduce(
              (sum, kind) => sum + Math.abs(many(counts, kind) - many(task.start, kind)),
              0,
            ),
          );
        expect(Math.min(...needed)).toBe(task.changes);
      }
    expect(seen.size).toBeGreaterThan(20);
  });
  it('asks only what has one answer', () => {
    for (const { tasks } of rounds)
      for (const task of tasks) {
        if (task.kind !== 'gone') continue;
        const all = (task.asks === 'hungry' ? hungryWithout : moreWithout)(task.lost, task.kinds);
        expect(all).toEqual([task.answer]);
        expect(task.cards).not.toContain(task.lost);
        expect(task.cards).toContain(task.answer);
      }
    expect(questions(['clover', 'hare', 'mouse', 'fox', 'owl'], 'hungry')).toEqual([
      { lost: 'mouse', answer: 'owl' },
    ]);
  });
  it('mixes the cards of a chain, with somebody from elsewhere in the later level', () => {
    for (const { stage, tasks } of rounds)
      for (const task of tasks) {
        if (task.kind !== 'chain') continue;
        const mine = task.cards.filter((kind) => kind !== task.stranger);
        expect([...mine].sort()).toEqual([...task.kinds].sort());
        expect(mine).not.toEqual(task.kinds);
        expect(!!task.stranger).toBe(stage.stage === 10);
      }
  });
});
