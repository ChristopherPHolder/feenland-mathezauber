import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import {
  dealPads,
  endOf,
  isOpen,
  type Lake,
  linesOf,
  make,
  movesOf,
  numbersOf,
  openLake,
  type Owner,
  play,
  sumOf,
  wind,
  wonLine,
} from './lake-board';
import { LAKE_CARDS } from './lake-levels';
import { MINDS, think } from './lake-mind';
import { lakeStages } from './lake-stages';

const small = lakeStages[0]!;
const everyPlan = lakeStages.flatMap((stage) => stage.plans.map((plan) => ({ stage, plan })));

describe('the board of the Lantern Lake', () => {
  it('makes numbers from two others, with minus the bigger one first', () => {
    expect(make('+', 4, 3)).toBe(7);
    expect(make('−', 3, 9)).toBe(6);
    expect(make('×', 4, 3)).toBe(12);
    expect(sumOf('−', 3, 9)).toEqual([9, 3]);
    expect(sumOf('+', 3, 9)).toEqual([3, 9]);
  });

  it('knows every row across, down and slanted', () => {
    // 4 × 4 with three in a row: 8 across, 8 down, 4 each way slanted.
    expect(linesOf(small)).toHaveLength(24);
    expect(linesOf({ cols: 6, rows: 6, need: 4 })).toHaveLength(18 + 18 + 9 + 9);
    for (const line of linesOf(small)) expect(new Set(line).size).toBe(3);
  });

  it('sees a finished row, and when nobody can make one any more', () => {
    const owners: Owner[] = Array.from({ length: 16 }, () => null);
    expect(wonLine(small, owners, 0)).toBeNull();
    for (const pad of [2, 5, 8]) owners[pad] = 0;
    expect(wonLine(small, owners, 0)).toEqual([2, 5, 8]);
    expect(wonLine(small, owners, 1)).toBeNull();
    const full = [0, 0, 1, 1, 1, 1, 0, 0, 0, 0, 1, 1, 1, 1, 0, 0] as const;
    expect(wonLine(small, full, 0)).toBeNull();
    expect(isOpen(small, full)).toBe(false);
  });

  it('puts only numbers on the pads that somebody can make', () => {
    for (const { stage, plan } of everyPlan)
      for (let seed = 1; seed < 20; seed++) {
        const pads = dealPads(stage, plan, seeded(seed));
        expect(pads).toHaveLength(stage.cols * stage.rows);
        const ways = numbersOf(plan);
        for (const pad of pads) expect(ways.has(pad)).toBe(true);
        // Never a 0: a lantern always stands for something.
        expect(Math.min(...ways.keys())).toBeGreaterThanOrEqual(0);
      }
  });

  it('starts with the waiting firefly on a number that leaves a choice', () => {
    for (const { stage, plan } of everyPlan)
      for (let seed = 1; seed < 20; seed++) {
        const lake = openLake(stage, plan, 0, seeded(seed));
        expect(lake.at[0]).toBeNull();
        expect(plan.stones[1]).toContain(lake.at[1]);
        expect(new Set(movesOf(lake).map(({ stone }) => stone)).size).toBeGreaterThanOrEqual(2);
      }
  });

  it('lets the wind help when nothing fits, so every lake can be played to its end', () => {
    for (const { stage, plan } of everyPlan)
      for (let seed = 1; seed < 12; seed++) {
        const random = seeded(seed);
        let lake: Lake = openLake(stage, plan, 0, random);
        let turns = 0;
        while (!endOf(lake)) {
          lake = wind(lake) ?? lake;
          expect(movesOf(lake).length).toBeGreaterThan(0);
          const move = think(lake, MINDS.otter, random);
          lake = play(lake, move);
          expect(++turns).toBeLessThanOrEqual(stage.cols * stage.rows);
        }
      }
  });

  it('keeps every sum inside its level', () => {
    const range = (stage: number) =>
      lakeStages[stage - 1]!.plans.flatMap((plan) => [...numbersOf(plan).keys()]);
    for (const stage of [1, 2, 3]) expect(Math.max(...range(stage))).toBeLessThanOrEqual(10);
    expect(Math.max(...range(4))).toBeLessThanOrEqual(20);
    expect(Math.max(...range(6))).toBeLessThanOrEqual(100);
    // Only tens are added in the level of the whole tens.
    for (const { stones } of lakeStages[5]!.plans)
      expect(stones.some((side) => side.every((n) => n % 10 === 0))).toBe(true);
    expect(LAKE_CARDS).toHaveLength(lakeStages.length);
  });
});
