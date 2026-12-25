import { describe, expect, it } from 'vite-plus/test';
import {
  blockReason,
  createPotion,
  createRound,
  encorePotion,
  hourglassSeconds,
  isMastered,
  mendedStars,
  mix,
  potionCoins,
  potionStage,
  potionStages,
  potionStars,
  type PotionStage,
  ROUND_LENGTH,
  roundStars,
  solve,
} from './potion-puzzles';
import { localOps, potionLevels } from './potion-levels';

/** A small, repeatable random source, so failures can be replayed. */
function seeded(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1103515245 + 12345) % 2147483648;
    return state / 2147483648;
  };
}

describe('potion puzzles', () => {
  it('mixes whole numbers and never empties or overfills a bottle', () => {
    expect(mix(7, '+', 5, 20)).toBe(12);
    expect(mix(7, '−', 5, 20)).toBe(2);
    expect(mix(5, '−', 5, 20)).toBeNull();
    expect(mix(3, '−', 5, 20)).toBeNull();
    expect(mix(6, '×', 4, 20)).toBeNull();
    expect(mix(6, '×', 4, 100)).toBe(24);
    expect(mix(12, '÷', 3, 100)).toBe(4);
    expect(mix(13, '÷', 3, 100)).toBeNull();
    expect(blockReason(3, '−', 5, 20)).toBe('notEnough');
    expect(blockReason(13, '÷', 3, 100)).toBe('cannotShare');
    expect(blockReason(15, '+', 9, 20)).toBe('tooMuch');
    expect(blockReason(15, '+', 2, 20)).toBeNull();
  });

  it('finds a recipe that uses every bottle, or proves there is none', () => {
    const recipe = solve([8, 5, 3], 10, ['+', '−'], 20)!;
    expect(recipe).toHaveLength(2);
    expect(recipe.at(-1)!.result).toBe(10);
    expect(solve([8, 5, 3], 16, ['+', '−'], 20)).not.toBeNull();
    expect(solve([2, 2], 5, ['+', '−', '×'], 100)).toBeNull();
    expect(solve([8, 2, 3], 13, ['+', '−', '×', '÷'], 100)).not.toBeNull();
  });

  it('builds rounds of brewable potions that need the level’s spells', () => {
    for (const stage of potionStages) {
      const random = seeded(stage.stage * 7919);
      for (let round = 0; round < 15; round++) {
        const potions = createRound(stage, random);
        expect(potions).toHaveLength(ROUND_LENGTH);
        expect(new Set(potions.map((potion) => potion.target)).size).toBe(ROUND_LENGTH);
        potions.forEach((potion, index) => {
          const big = index === ROUND_LENGTH - 1;
          const [low, high] = (big && stage.bigTargets) || stage.targets;
          expect(potion.values).toHaveLength(big ? stage.bigBottles : stage.bottles);
          expect(potion.target).toBeGreaterThanOrEqual(low);
          expect(potion.target).toBeLessThanOrEqual(high);
          expect(potion.values).not.toContain(potion.target);
          const recipe = solve(potion.values, potion.target, potion.ops, potion.max);
          expect(recipe).not.toBeNull();
          // Replay with individual bottles, including duplicates, just as the controls do.
          const bottles = [...potion.values];
          for (const step of recipe!) {
            for (const value of [step.a, step.b]) {
              const index = bottles.indexOf(value);
              expect(index).toBeGreaterThanOrEqual(0);
              bottles.splice(index, 1);
            }
            expect(potion.ops).toContain(step.op);
            expect(mix(step.a, step.op, step.b, potion.max)).toBe(step.result);
            bottles.push(step.result);
            expect(solve(bottles, potion.target, potion.ops, potion.max)).not.toBeNull();
          }
          expect(bottles).toEqual([potion.target]);
          if (stage.needs) {
            const without = stage.ops.filter((op) => !stage.needs!.includes(op));
            expect(solve(potion.values, potion.target, without, potion.max)).toBeNull();
          }
        });
      }
    }
  });

  it('makes the tens level need a full ten, never just adding everything', () => {
    const stage = potionStage('potion-3')!;
    const random = seeded(42);
    for (let index = 0; index < 40; index++) {
      const potion = createPotion(stage, { big: index % 4 === 0 }, random);
      expect(potion.target % 10).toBe(0);
      const ones = potion.values.filter((value) => value % 10 !== 0);
      expect(ones).toHaveLength(2);
      expect((ones[0] + ones[1]) % 10).toBe(0);
      // Taking one friend away and adding the other never lands on a round number.
      expect((ones[0] - ones[1]) % 10).not.toBe(0);
      expect(potion.values.reduce((sum, value) => sum + value, 0)).not.toBe(potion.target);
    }
  });

  it('makes every level past the first a real puzzle for a child who mixes at random', () => {
    const random = seeded(7);
    const fizzles = (stage: PotionStage) => {
      let total = 0;
      let potions = 0;
      for (let round = 0; round < 2; round++)
        for (const potion of createRound(stage, random)) {
          potions++;
          let bottles = [...potion.values];
          while (bottles.length > 1) {
            const mixes = bottles.flatMap((a, i) =>
              bottles.flatMap((b, j) =>
                i === j
                  ? []
                  : potion.ops.flatMap((op) => {
                      const made = mix(a, op, b, potion.max);
                      return made === null
                        ? []
                        : [[...bottles.filter((_, k) => k !== i && k !== j), made]];
                    }),
              ),
            );
            const next = mixes[Math.floor(random() * mixes.length)];
            if (solve(next, potion.target, potion.ops, potion.max)) bottles = next;
            else total++;
          }
        }
      return total / potions;
    };
    const guessing = potionStages.map(fizzles);
    for (const average of guessing.slice(1)) expect(average).toBeGreaterThan(1.5);
    // The five-bottle top level is the hardest to guess.
    expect(guessing.at(-1)).toBeGreaterThan(Math.max(...guessing.slice(0, 3)));
  });

  it('brings a missed potion back with the same bottles and a new number', () => {
    const random = seeded(41);
    for (const stage of potionStages) {
      const missed = createPotion(stage, {}, random);
      const again = encorePotion(stage, missed, [missed.target], random);
      expect(solve(again.values, again.target, again.ops, again.max)).not.toBeNull();
      expect(again.target).not.toBe(missed.target);
      expect(again.values).not.toContain(again.target);
      const [low, high] = stage.targets;
      expect(again.target).toBeGreaterThanOrEqual(low);
      expect(again.target).toBeLessThanOrEqual(high);
    }
    // 9 and 4 only make 13 or 5: the encore of a 5 potion is the 13 one.
    const first = potionStages[0];
    const encore = encorePotion(first, { values: [9, 4], target: 5, ops: first.ops, max: 20 });
    expect([...encore.values].sort((a, b) => a - b)).toEqual([4, 9]);
    expect(encore.target).toBe(13);
  });

  it('wins one star back for an encore brewed without a fizzle', () => {
    expect(mendedStars(1, 3)).toBe(2);
    expect(mendedStars(2, 3)).toBe(3);
    expect(mendedStars(3, 3)).toBe(3);
    expect(mendedStars(1, 2)).toBe(1);
  });

  it('pays stars and coins for careful brewing', () => {
    expect([0, 1, 2, 5].map(potionStars)).toEqual([3, 2, 1, 1]);
    expect(roundStars([3, 3, 3, 3, 3, 2])).toBe(3);
    expect(roundStars([2, 2, 2, 2, 2, 2])).toBe(2);
    expect(roundStars([1, 1, 2, 2, 1, 1])).toBe(1);
    expect(isMastered([2, 2, 2, 2, 2, 2])).toBe(true);
    expect(potionCoins({ stars: 3, moon: false, sparkle: false, streak: 1, big: false })).toBe(30);
    expect(potionCoins({ stars: 3, moon: true, sparkle: true, streak: 3, big: true })).toBe(145);
    expect(hourglassSeconds('off', 3)).toBe(0);
    expect(hourglassSeconds('fast', 3)).toBe(21);
  });

  it('lists eight levels with stable ids and local division signs', () => {
    expect(potionLevels.map((level) => level.id)).toEqual([
      'potion-1',
      'potion-2',
      'potion-3',
      'potion-4',
      'potion-5',
      'potion-6',
      'potion-7',
      'potion-8',
    ]);
    expect(potionStage('potion-8')!.bottles).toBe(5);
    expect(potionStage('potion-9')).toBeUndefined();
    expect(potionStage('treasure-lock-1')).toBeUndefined();
    expect(localOps('12 ÷ 3 + 2 → 6', ':')).toBe('12 : 3 + 2 → 6');
  });
});
