import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { familyKey, familyMembers, familySign } from './garden-families';
import {
  asks,
  createRound,
  familyLeft,
  gardenStage,
  gardenStages,
  goal,
  isClean,
  litBy,
  MAX_REPEATS,
  paceRange,
  rulerStones,
  turnSeconds,
  turnWork,
  wholeRule,
  withRepeat,
} from './garden-math';

const SEEDS = Array.from({ length: 120 }, (_, index) => index + 1);
const levels = gardenStages.filter((stage) => stage.family);
const rounds = levels.flatMap((stage) =>
  SEEDS.map((seed) => ({ stage, items: createRound(stage, seeded(seed)) })),
);

describe('number families', () => {
  it('know their members', () => {
    expect(familyMembers('ones', 7)).toEqual([7, 17, 27, 37, 47, 57, 67, 77, 87, 97]);
    expect(familyMembers('tens', 3)).toEqual([30, 31, 32, 33, 34, 35, 36, 37, 38, 39]);
    expect(familyMembers('twins', 0)).toEqual([11, 22, 33, 44, 55, 66, 77, 88, 99]);
    expect(familyMembers('sum', 7)).toEqual([7, 16, 25, 34, 43, 52, 61, 70]);
    expect(familyMembers('between', 0, [37, 43])).toEqual([38, 39, 40, 41, 42]);
    expect(familyMembers('trail', 9, [5, 41])).toEqual([5, 14, 23, 32, 41]);
    expect(familyMembers('over', 7, undefined, 40)).toEqual([47, 57, 67, 77, 87, 97]);
    expect(familyMembers('under', 7, undefined, 40)).toEqual([7, 17, 27, 37]);
    expect(familyMembers('even', 3)).toEqual([30, 32, 34, 36, 38]);
    expect(familyMembers('odd', 3)).toEqual([31, 33, 35, 37, 39]);
    expect(familyMembers('diff', 3)).toEqual([30, 41, 52, 63, 74, 85, 96]);
  });

  it('are drawn as a pattern without words', () => {
    const family = { value: 7, members: [], start: [] };
    expect(familySign({ ...family, kind: 'ones' })).toBe('▢7');
    expect(familySign({ ...family, kind: 'tens' })).toBe('7▢');
    expect(familySign({ ...family, kind: 'sum' })).toBe('▢ + ▢ = 7');
    expect(familySign({ ...family, kind: 'twins', start: [44] })).toBe('44 …');
    expect(familySign({ ...family, kind: 'between', ends: [37, 43] })).toBe('37 … 43');
    expect(familySign({ ...family, kind: 'trail', ends: [12, 40], start: [12, 16] })).toBe(
      '12 · 16 … 40',
    );
    expect(familySign({ ...family, kind: 'over', limit: 40 })).toBe('▢7 > 40');
    expect(familySign({ ...family, kind: 'under', limit: 60 })).toBe('▢7 < 60');
    expect(familySign({ ...family, kind: 'even' })).toBe('7▢ · 2, 4, 6 …');
    expect(familySign({ ...family, kind: 'diff', start: [41] })).toBe('41 …');
  });

  it('come on the last four levels, each family once a round', () => {
    expect(levels.map(({ stage }) => stage)).toEqual([14, 19, 15, 20]);
    for (const { stage, items } of rounds) {
      expect(items).toHaveLength(stage.turns);
      expect(items.every((item) => item.task === 'family' && !item.cells.length)).toBe(true);
      expect(new Set(items.map((item) => familyKey(item.family!))).size).toBe(items.length);
      expect(items.map((item) => item.finale)).toEqual(
        items.map((_, index) => index === items.length - 1),
      );
      const kinds = items.map((item) => item.family!.kind);
      const all = stage.family!.kinds;
      expect(new Set(kinds.slice(0, all.length)).size).toBe(all.length);
    }
  });

  it('leave enough to find, and show at least one stone that belongs', () => {
    for (const { stage, items } of rounds) {
      const rulers = rulerStones(wholeRule(stage)!);
      for (const { family, given } of items) {
        const left = familyLeft(family!);
        expect(left.length).toBeGreaterThanOrEqual(4);
        expect(left.length).toBeLessThanOrEqual(9);
        // What is still to find is nowhere on show.
        for (const stone of left) {
          expect(rulers).not.toContain(stone);
          expect(given).not.toContain(stone);
        }
        if (family!.kind === 'between') {
          const [from, to] = family!.ends!;
          expect(family!.members).not.toContain(from);
          expect(family!.members).not.toContain(to);
          expect(to).toBeLessThanOrEqual(100);
          expect(Math.floor((from - 1) / 10)).toBeLessThan(Math.floor((to - 1) / 10));
        } else expect(family!.start.length).toBeGreaterThan(0);
      }
    }
  });

  it('start a trail with its first two stones and end it on the last one named', () => {
    const trails = rounds.flatMap(({ items }) =>
      items.map((item) => item.family!).filter(({ kind }) => kind === 'trail'),
    );
    expect(trails.length).toBeGreaterThan(500);
    for (const { value, members, start, ends } of trails) {
      expect(start).toEqual(members.slice(0, 2));
      expect(members.at(-1)).toBe(ends![1]);
      members.slice(1).forEach((stone, index) => expect(stone - members[index]!).toBe(value));
    }
  });

  it('hold both rules of a stone at once', () => {
    for (const { items } of rounds)
      for (const { family } of items) {
        const { kind, value, limit, members } = family!;
        if (kind === 'over')
          expect(members.every((n) => n % 10 === value && n > limit!)).toBe(true);
        if (kind === 'under')
          expect(members.every((n) => n % 10 === value && n < limit!)).toBe(true);
      }
  });

  it('ask for taps, not for a number, and stay lit as a whole', () => {
    const item = rounds[0]!.items[0]!;
    expect(asks(item)).toEqual([]);
    expect(goal(item)).toBeNull();
    expect(litBy(item)).toBe(item.family!.members);
  });

  it('forgive one finger on the stone next door, on families only', () => {
    const [family] = rounds[0]!.items;
    const [find] = createRound(gardenStage('garden-11')!, seeded(1));
    expect([0, 1, 2].map((slips) => isClean(family!, slips))).toEqual([true, true, false]);
    expect([0, 1].map((slips) => isClean(find!, slips))).toEqual([true, false]);
  });

  it('bring a missed one back as another family, by the same rule where there is one', () => {
    for (const { stage, items } of rounds) {
      const again = withRepeat(stage, items, 0, 0, seeded(3))!;
      const repeat = again.at(-2)!.family!;
      expect(again).toHaveLength(items.length + 1);
      expect(items.map((item) => familyKey(item.family!))).not.toContain(familyKey(repeat));
      if (items[0]!.family!.kind !== 'twins') expect(repeat.kind).toBe(items[0]!.family!.kind);
      expect(withRepeat(stage, items, 0, MAX_REPEATS, seeded(3))).toBeNull();
    }
  });

  it('keep every wait inside what the level card says', () => {
    for (const { stage, items } of rounds) {
      const [low, high] = paceRange('normal', stage);
      for (const item of items) {
        const seconds = turnSeconds('normal', turnWork(item));
        expect(seconds).toBeGreaterThanOrEqual(low);
        expect(seconds).toBeLessThanOrEqual(high);
      }
    }
  });
});
