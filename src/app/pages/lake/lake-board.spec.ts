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
  ROCK,
  shapeOf,
  sumOf,
  wind,
  wonLine,
} from './lake-board';
import { LAKE_ORDER, TOTAL_STAGES } from './lake-levels';
import { MINDS, think } from './lake-mind';
import { lakeBoard, lakeStage, lakeStages } from './lake-stages';

const small = lakeStages[0]!;
const everyPlan = lakeStages.flatMap((stage) =>
  stage.plans.map((plan, index) => ({ stage: lakeBoard(stage, index), plan })),
);

describe('the board of the Lantern Lake', () => {
  it('makes numbers from two others, with minus the bigger one first', () => {
    expect(make('+', 4, 3)).toBe(7);
    expect(make('−', 3, 9)).toBe(6);
    expect(make('×', 4, 3)).toBe(12);
    expect(sumOf('−', 3, 9)).toEqual([9, 3]);
    expect(sumOf('+', 3, 9)).toEqual([3, 9]);
    expect(make('÷', 4, 24)).toBe(6);
    expect(sumOf('÷', 4, 24)).toEqual([24, 4]);
  });

  it('knows every row across, down and slanted', () => {
    // 4 × 4 with three in a row: 8 across, 8 down, 4 each way slanted.
    expect(linesOf(small)).toHaveLength(24);
    expect(linesOf({ cols: 6, rows: 6, need: 4 })).toHaveLength(18 + 18 + 9 + 9);
    for (const line of linesOf(small)) expect(new Set(line).size).toBe(3);
  });

  it('knows corners, squares, and rocks that no row goes through', () => {
    // Nine blocks of four, and in each of them any three.
    const corners = linesOf({ cols: 4, rows: 4, need: 3, shape: 'corner' });
    expect(corners).toHaveLength(36);
    expect(new Set(corners.map((line) => line.join())).size).toBe(36);
    for (const line of corners) expect(shapeOf(line)).toBe('corner');
    const wide = linesOf({ cols: 5, rows: 5, need: 4, shape: 'square' });
    expect(wide.filter((line) => shapeOf(line) === 'row')).toHaveLength(10 + 10 + 4 + 4);
    expect(wide.filter((line) => shapeOf(line) === 'square')).toHaveLength(16);
    const rocks = [6, 13];
    for (const line of linesOf({ cols: 5, rows: 4, need: 3, rocks }))
      expect(line.some((pad) => rocks.includes(pad))).toBe(false);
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
        pads.forEach((value, pad) => {
          if (stage.rocks?.includes(pad)) expect(value).toBe(ROCK);
          else expect(ways.has(value)).toBe(true);
        });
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
      lakeStage(`lake-${stage}`)!.plans.flatMap((plan) => [...numbersOf(plan).keys()]);
    for (const stage of [1, 2, 3, 12, 13])
      expect(Math.max(...range(stage))).toBeLessThanOrEqual(10);
    for (const stage of [4, 5, 14]) expect(Math.max(...range(stage))).toBeLessThanOrEqual(20);
    for (const stage of [6, 15, 16, 17, 18])
      expect(Math.max(...range(stage))).toBeLessThanOrEqual(100);
    // Only tens are added in the level of the whole tens.
    for (const id of ['lake-6', 'lake-15'])
      for (const { stones } of lakeStage(id)!.plans)
        expect(stones.some((side) => side.every((n) => n % 10 === 0))).toBe(true);
    // Everything that is shared comes out without a rest, and tens and ones add up apart.
    for (const { plan } of everyPlan)
      if (plan.sign === '÷')
        for (const value of numbersOf(plan).keys()) expect(Number.isInteger(value)).toBe(true);
    for (const { stones } of lakeStage('lake-17')!.plans)
      for (const a of stones[0])
        for (const b of stones[1]) expect((a % 10) + (b % 10)).toBeLessThan(10);
  });

  it('has a lake for every level, the last one three kinds of sums', () => {
    expect([...LAKE_ORDER].sort((a, b) => a - b)).toEqual(
      Array.from({ length: TOTAL_STAGES }, (_, n) => n + 1),
    );
    expect(TOTAL_STAGES).toBeGreaterThanOrEqual(20);
    expect(lakeStages.map(({ stage }) => stage)).toEqual(LAKE_ORDER);
    expect(new Set(lakeStages.at(-1)!.plans.map(({ sign }) => sign)).size).toBe(3);
  });
});
