import { describe, expect, it } from 'vite-plus/test';
import {
  bestPath,
  canReach,
  cast,
  chestCoins,
  createRound,
  encoreSlot,
  gemSpots,
  hopDistances,
  hourglassSeconds,
  isMastered,
  lockPosition,
  lockStage,
  lockStages,
  lockKeys,
  lockStars,
  parseLockPace,
  ROUND_LENGTH,
  roundStars,
  runPlan,
  scrollSize,
  Spell,
  unsplittable,
} from './lock-puzzles';
import { lockLevels } from './lock-levels';

const half: Spell = { op: '÷', n: 2 };

function seeded(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

describe('treasure lock puzzles', () => {
  it('casts hops and refuses to leave the dial', () => {
    expect(cast(5, { op: '+', n: 10 }, 20)).toBe(15);
    expect(cast(15, { op: '+', n: 10 }, 20)).toBeNull();
    expect(cast(0, { op: '−', n: 1 }, 20)).toBeNull();
    expect(cast(6, { op: '×', n: 2 }, 20)).toBe(12);
  });

  it('halves even numbers only', () => {
    expect(cast(40, half, 50)).toBe(20);
    expect(cast(10, half, 50)).toBe(5);
    expect(cast(5, half, 50)).toBeNull();
    expect(cast(39, half, 50)).toBeNull();
    expect(unsplittable(7, half)).toBe(true);
    expect(unsplittable(8, half)).toBe(false);
    expect(unsplittable(7, { op: '+', n: 2 })).toBe(false);
  });

  it('never lets the solver halve an odd number', () => {
    // From 40 halving alone reaches 20, 10 and 5, and stops there: 5 is odd.
    const distance = hopDistances(40, 50, [half]);
    expect(distance[20]).toBe(1);
    expect(distance[10]).toBe(2);
    expect(distance[5]).toBe(3);
    expect(distance.filter((hops) => hops >= 0)).toHaveLength(4);
    expect(hopDistances(7, 50, [half]).filter((hops) => hops >= 0)).toHaveLength(1);
    for (const stage of lockStages.filter((s) => s.spells.some((spell) => spell.op === '÷')))
      for (let seed = 1; seed <= 60; seed++)
        for (const lock of createRound(stage, seeded(seed * 31 + stage.stage))) {
          let value = lock.start;
          for (const step of bestPath(lock, seeded(seed))) {
            const ways = lock.spells.filter((spell) => cast(value, spell, lock.max) === step);
            expect(ways.length).toBeGreaterThan(0);
            for (const spell of ways) if (spell.op === '÷') expect(value % spell.n).toBe(0);
            value = step;
          }
        }
  });

  it('keeps halving levels to locks where ÷2 is part of the best way', () => {
    for (const id of ['treasure-lock-8', 'treasure-lock-9', 'treasure-lock-19']) {
      const stage = lockStage(id)!;
      const without = stage.spells.filter((spell) => spell.op !== '÷');
      for (let seed = 1; seed <= 40; seed++)
        for (const lock of createRound(stage, seeded(seed))) {
          const slower = hopDistances(lock.start, lock.max, without, lock.thorns)[lock.target];
          expect(slower === -1 || slower > lock.par, `${id} → ${lock.target}`).toBe(true);
        }
    }
  });

  it('shows a worked example on every level that is a best way to its number', () => {
    for (const stage of lockStages) {
      const [hops, target] = stage.example.split(' → ');
      const words = hops.split(' ');
      let value = /^\d+$/.test(words[0]) ? Number(words.shift()) : stage.start;
      expect(value, stage.example).toBe(stage.start);
      for (const word of words) {
        const spell = stage.spells.find((candidate) => `${candidate.op}${candidate.n}` === word);
        expect(spell, `${stage.example}: ${word}`).toBeDefined();
        value = cast(value, spell!, stage.max)!;
      }
      expect(value, stage.example).toBe(Number(target));
      expect(hopDistances(stage.start, stage.max, stage.spells)[value], stage.example).toBe(
        words.length,
      );
    }
  });

  it('finds the fewest hops, so the nine trick beats counting', () => {
    const spells = lockStage('treasure-lock-4')!.spells;
    const distance = hopDistances(0, 50, spells);
    expect(distance[19]).toBe(3);
    expect(distance[29]).toBe(4);
    expect(distance[34]).toBe(7);
    // A thorn on 10 forces a longer way to 19.
    expect(hopDistances(0, 50, spells, [10])[19]).toBeGreaterThan(3);
  });

  it('builds solvable rounds at the right size for every level', () => {
    for (const stage of lockStages)
      for (let seed = 1; seed <= 120; seed++) {
        const round = createRound(stage, seeded(seed * 7919 + stage.stage));
        expect(round).toHaveLength(ROUND_LENGTH);
        expect(new Set(round.map((lock) => lock.target)).size).toBe(ROUND_LENGTH);
        for (const lock of round) {
          expect(lock.par).toBeGreaterThanOrEqual(stage.par[0]);
          expect(lock.par).toBeLessThanOrEqual(stage.par[1]);
          expect(hopDistances(lock.start, lock.max, lock.spells, lock.thorns)[lock.target]).toBe(
            lock.par,
          );
          expect(lock.thorns).not.toContain(lock.target);
          expect(lock.thorns).not.toContain(lock.start);
          expect(stage.fits?.(lock.target, lock.thorns) ?? true).toBe(true);
          if (lock.gem !== null) {
            expect(lock.thorns).not.toContain(lock.gem);
            expect(lock.gem).not.toBe(lock.target);
            expect(gemSpots(lock)).toContain(lock.gem);
          }
        }
        // The big chest is never easier than the locks before it.
        const last = round.at(-1)!;
        expect(Math.max(...round.map((lock) => lock.par))).toBe(last.par);
      }
  });

  it('walks a best path that ends on the lock and avoids thorns', () => {
    const stage = lockStage('treasure-lock-7')!;
    for (let seed = 1; seed <= 40; seed++) {
      const lock = createRound(stage, seeded(seed))[0];
      const path = bestPath(lock, seeded(seed + 1));
      expect(path).toHaveLength(lock.par);
      expect(path.at(-1)).toBe(lock.target);
      let value = lock.start;
      for (const step of path) {
        expect(lock.spells.some((spell) => cast(value, spell, lock.max) === step)).toBe(true);
        expect(lock.thorns).not.toContain(step);
        value = step;
      }
    }
  });

  it('rates locks and rounds generously', () => {
    expect(lockStars(4, 4)).toBe(3);
    expect(lockStars(6, 4)).toBe(2);
    expect(lockStars(7, 4)).toBe(1);
    expect(roundStars([3, 3, 3, 3, 3, 3])).toBe(3);
    expect(roundStars([3, 3, 3, 3, 3, 2])).toBe(3);
    expect(roundStars([2, 2, 2, 2, 2, 2])).toBe(2);
    expect(roundStars([1, 1, 1, 2, 2, 2])).toBe(1);
    expect(isMastered([2, 2, 2, 2, 2, 2])).toBe(true);
  });

  it('pays coins for keys, gems, crystals, the big chest and the fever', () => {
    const plain = { stars: 3, gem: false, crystal: false, streak: 1, big: false };
    expect(chestCoins(plain)).toBe(30);
    expect(chestCoins({ ...plain, gem: true, crystal: true })).toBe(55);
    expect(chestCoins({ ...plain, streak: 3 })).toBe(60);
    expect(chestCoins({ ...plain, big: true, stars: 1 })).toBe(20);
  });

  it('runs the hourglass longer for longer locks and not at all when off', () => {
    expect(hourglassSeconds('off', 5)).toBe(0);
    expect(hourglassSeconds('normal', 4)).toBe(30);
    expect(hourglassSeconds('fast', 4)).toBeLessThan(hourglassSeconds('relaxed', 4));
    expect(parseLockPace('nope')).toBe('off');
  });

  it('lists one catalog level per stage', () => {
    expect(lockLevels.map((level) => level.id)).toEqual(
      lockStages.map((stage) => `treasure-lock-${stage.stage}`),
    );
    expect(lockStage('treasure-lock-9')?.trick).toBe('doubleHalve');
    expect(lockStage('treasure-lock-21')).toBeUndefined();
    expect(lockStage('treasure-lock-')).toBeUndefined();
  });

  it('slots new levels in by difficulty without renumbering their ids', () => {
    expect(lockStages.map((stage) => stage.stage)).toEqual([
      1, 2, 10, 11, 3, 4, 5, 12, 13, 14, 15, 6, 8, 16, 7, 18, 9, 17, 19, 20,
    ]);
    expect(lockPosition(lockStage('treasure-lock-8')!)).toBe(13);
    expect(lockPosition(lockStage('treasure-lock-7')!)).toBe(15);
    expect(lockPosition(lockStage('treasure-lock-20')!)).toBe(20);
    expect(new Set(lockStages.map((stage) => stage.stage)).size).toBe(lockStages.length);
  });

  it('knows when Pip has hopped where no spell reaches the keyhole', () => {
    const tens = { target: 23, max: 50, spells: lockStage('treasure-lock-3')!.spells, thorns: [] };
    expect(canReach(tens, 20)).toBe(true);
    expect(canReach(tens, 23)).toBe(true);
    // Past the keyhole with only + spells.
    expect(canReach(tens, 30)).toBe(false);
    const threes = {
      target: 13,
      max: 20,
      spells: lockStage('treasure-lock-2')!.spells,
      thorns: [],
    };
    // 3, 6, 9, 12 leaves 1, and the smallest hop is +2.
    expect(canReach(threes, 12)).toBe(false);
    expect(canReach(threes, 9)).toBe(true);
    // A thorn on the only way in blocks it.
    expect(canReach({ ...tens, thorns: [23 - 1] }, 21)).toBe(false);
    // Levels with a step back can always get there.
    const fives = { target: 9, max: 20, spells: lockStage('treasure-lock-1')!.spells, thorns: [] };
    expect(canReach(fives, 20)).toBe(true);
  });

  it('brings back the lock that won the fewest keys, the later one on a tie', () => {
    expect(encoreSlot([3, 3, 3, 3, 3])).toBeNull();
    expect(encoreSlot([3, 1, 3, 2, 3])).toBe(1);
    expect(encoreSlot([2, 3, 2, 3, 3])).toBe(2);
    expect(encoreSlot([])).toBeNull();
  });

  it('lays gems within one spare hop, and not only on a best way', () => {
    let offTheWay = 0;
    let onTheWay = 0;
    for (const stage of lockStages)
      for (let seed = 1; seed <= 30; seed++)
        for (const lock of createRound(stage, seeded(seed * 104729 + stage.stage))) {
          if (lock.gem === null) continue;
          const there = hopDistances(lock.start, lock.max, lock.spells, lock.thorns)[lock.gem];
          const onward = hopDistances(lock.gem, lock.max, lock.spells, lock.thorns)[lock.target];
          expect(there).toBeGreaterThan(0);
          expect(onward).toBeGreaterThan(0);
          expect(there + onward).toBeLessThanOrEqual(lock.par + 1);
          if (there + onward > lock.par) offTheWay++;
          else onTheWay++;
        }
    expect(offTheWay).toBeGreaterThan(50);
    expect(onTheWay).toBeGreaterThan(50);
    // From 5 to 40 with ×2 +10 −1, 20 is on the only best way; 15 and 30 are a hop off it.
    const spells: Spell[] = [
      { op: '×', n: 2 },
      { op: '+', n: 10 },
      { op: '−', n: 1 },
    ];
    const spots = gemSpots({ start: 5, target: 40, max: 100, spells, thorns: [], par: 2 });
    expect(spots).toEqual(expect.arrayContaining([10, 15, 20]));
    expect(spots).not.toContain(40);
  });

  it('hops a planned scroll until the keyhole, a thorn or a spell that cannot work', () => {
    const spells: Spell[] = [{ op: '×', n: 2 }, half, { op: '+', n: 1 }];
    const [double, halve, one] = spells;
    const lock = { start: 3, target: 13, max: 30, thorns: [] as number[] };
    expect(runPlan(lock, [double, double, one])).toEqual({
      landings: [6, 12, 13],
      cast: [double, double, one],
      end: 'open',
    });
    // The chest opens as soon as Pip lands on the keyhole; the rest of the scroll is not cast.
    expect(runPlan(lock, [double, double, one, one]).cast).toHaveLength(3);
    expect(runPlan(lock, [double, one]).end).toBe('short');
    expect(runPlan(lock, [double, one]).landings).toEqual([6, 7]);
    expect(runPlan({ ...lock, thorns: [12] }, [double, double, one])).toEqual({
      landings: [6, 12],
      cast: [double, double],
      end: 'thorn',
    });
    expect(runPlan(lock, [halve, double])).toEqual({ landings: [], cast: [], end: 'blocked' });
    expect(runPlan({ ...lock, max: 20 }, [double, double, double])).toEqual({
      landings: [6, 12],
      cast: [double, double],
      end: 'blocked',
    });
    expect(runPlan(lock, []).end).toBe('short');
  });

  it('takes a key for every missed plan and keeps two spare slots on the scroll', () => {
    expect(lockKeys(4, 4)).toBe(3);
    expect(lockKeys(4, 4, 1)).toBe(2);
    expect(lockKeys(5, 4, 1)).toBe(1);
    expect(lockKeys(4, 4, 5)).toBe(1);
    expect(scrollSize(4)).toBe(6);
    expect(lockStages.filter((stage) => stage.plan).map((stage) => stage.stage)).toEqual([
      6, 8, 16, 7, 18, 9, 17, 19, 20,
    ]);
  });
});
