import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { beesFor, type Counts, fewest, many, runDay, total } from './wild-day';
import {
  eatersHere,
  FOOD,
  foodsHere,
  GAPS_3,
  GAPS_4,
  isBee,
  isPlant,
  type KindId,
  KINDS,
  PLACES,
  STRANGERS,
  tierOf,
  WINTERS_4,
  WINTERS_5,
} from './wild-kinds';
import { TOTAL_STAGES } from './wild-cards';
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
      for (const kind of kinds.slice(1))
        if (!isBee(kind)) expect(foodsHere(kind, kinds)).not.toEqual([]);
      // From the plants to the hunters.
      const tiers = kinds.map((kind) => tierOf(kind, kinds));
      expect(tiers).toEqual([...tiers].sort((a, b) => a - b));
    }
    const all = [...PLACES, ...WINTERS_4, ...WINTERS_5];
    for (const kind of KINDS) expect(all.some(({ kinds }) => kinds.includes(kind))).toBe(true);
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
    // Nobody has a wrong food: plants, the bee and those who are only there in winter have none.
    for (const kind of KINDS) if (isPlant(kind) || isBee(kind)) expect(FOOD[kind]).toBeUndefined();
  });
  it('has one right card for every gap, and the others fit on one side at most', () => {
    const tempting = new Set<string>();
    for (const { kinds, gap, wrong } of [...GAPS_3, ...GAPS_4]) {
      const n = kinds.indexOf(gap);
      const [below, above] = [kinds[n - 1]!, kinds[n + 1]];
      expect(below).toBeDefined();
      expect(new Set(wrong.map(([kind]) => kind)).size).toBe(3);
      for (const [kind, why] of wrong) {
        expect(kinds).not.toContain(kind);
        if (why === 'below') expect(FOOD[kind] ?? []).not.toContain(below);
        else expect(FOOD[above!]).not.toContain(kind);
        if (why === 'above' && FOOD[kind]?.includes(below)) tempting.add(`${gap} ${kind}`);
      }
    }
    expect(tempting.size).toBeGreaterThan(3);
  });
  it('knows for certain who flies away and who sleeps', () => {
    for (const { kinds, flies, sleeps } of [...WINTERS_4, ...WINTERS_5]) {
      expect(flies.length).toBeGreaterThan(0);
      expect(sleeps.length).toBeGreaterThan(0);
      for (const kind of flies) expect(['swallow', 'cuckoo']).toContain(kind);
      for (const kind of sleeps) expect(['hedgehog', 'marmot', 'dormouse']).toContain(kind);
      const awake = kinds.filter((kind) => !flies.includes(kind) && !sleeps.includes(kind));
      expect(awake).toHaveLength(2);
      // They differ from place to place, or in the books: nobody is asked about them.
      for (const kind of ['squirrel', 'frog', 'tit', 'sparrowhawk', 'heron'] as const) expect(kinds).not.toContain(kind); // prettier-ignore
    }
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
  it('begins with the bees: every flower needs a visit, and a bee manages three', () => {
    const kinds = ['clover', 'bee', 'hare'] as const;
    const day = (clover: number, bee: number) => runDay(kinds, { clover, bee, hare: 2 });
    expect(day(3, 1).good).toBe(true);
    expect(day(3, 1).meals[0]).toMatchObject({ eater: 'bee', alone: [], empty: [], hungry: [] });
    expect(day(4, 1).good).toBe(false);
    expect(day(4, 1).meals).toHaveLength(1);
    expect(day(4, 1).meals[0]!.alone).toEqual([3]);
    expect(day(4, 2).good).toBe(true);
    expect([1, 3, 4, 6, 7].map(beesFor)).toEqual([1, 1, 2, 2, 3]);
    expect(fewest(kinds, { hare: 3 })).toEqual({ clover: 4, bee: 2, hare: 3 });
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
        if (!['gone', 'winter'].includes(tasks[n]!.kind))
          expect(tasks[n]!.kinds.join()).not.toBe(tasks[n - 1]!.kinds.join());
    }
  });
  it('can be solved in every place, never without thinking, and `fewest` really is the fewest', () => {
    const seen = new Set<string>();
    for (const { tasks } of rounds)
      for (const task of tasks) {
        if (task.kind !== 'settle' || task.scarce) continue;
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
  it('leaves a right number in between, and both fewer and more are wrong', () => {
    const seen = new Map<string, number>();
    for (const { tasks } of rounds)
      for (const task of tasks) {
        if (task.kind !== 'settle' || !task.scarce) continue;
        const good = [...fillings(task)].filter((counts) => works(task, counts));
        // One answer, or two next to each other.
        expect(good.length).toBeGreaterThanOrEqual(1);
        expect(good.length).toBeLessThanOrEqual(2);
        seen.set(JSON.stringify(task), good.length);
        const [plant] = task.kinds;
        const eater = task.kinds[1]!;
        for (const counts of good) {
          expect(many(counts, plant!)).toBe(many(task.start, plant!));
          expect(works(task, { ...counts, [eater]: 1 })).toBe(false);
          expect(works(task, { ...counts, [eater]: 9 })).toBe(false);
        }
        for (const kind of task.kinds) expect(many(good[0]!, kind)).toBeLessThanOrEqual(9);
      }
    expect(seen.size).toBeGreaterThan(20);
    expect([...seen.values()].filter((n) => n === 1).length).toBeGreaterThan(seen.size / 2);
  });
  it('begins with a place that works, until one more hunter comes', () => {
    let news = 0;
    for (const { tasks } of rounds)
      for (const task of tasks) {
        if (task.kind !== 'settle' || !task.was) continue;
        const { was, start, fixed } = task;
        const lived = task.kinds.filter((kind) => was[kind]);
        expect(runDay(lived, was, task.appetite).good).toBe(true);
        expect(total(start)).toBe(total(was) + 1);
        expect(works(task, start)).toBe(false);
        // Nobody has to go: what is there stays, and more come on every step.
        const good = fewest(task.kinds, fixed, task.appetite);
        for (const kind of task.kinds)
          expect(good[kind]!).toBeGreaterThanOrEqual(many(start, kind));
        if (lived.length < task.kinds.length) news++;
      }
    expect(news).toBeGreaterThan(20);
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
