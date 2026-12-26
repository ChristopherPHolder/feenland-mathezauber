import { describe, expect, it } from 'vite-plus/test';
import { dozeOf, TURNS } from './theatre-doze';

const row = (gone: number) => TURNS.map((turn) => dozeOf(gone, turn, TURNS.length));
const asleep = (gone: number) => row(gone).filter(({ sunk }) => sunk > 0.95).length;

describe('the audience falls asleep', () => {
  it('gives everybody a turn of their own', () => {
    expect(new Set(TURNS)).toEqual(new Set([0, 1, 2, 3, 4, 5, 6]));
  });

  it('keeps everybody awake without a timer and at the start', () => {
    for (const { cap, sunk, nods } of row(0)) expect([cap, sunk, nods]).toEqual([0, 0, 0]);
  });

  it('sends one after the other to sleep, and all of them at the end', () => {
    expect([0.1, 0.3, 0.5, 0.7, 0.9].map(asleep)).toEqual([0, 1, 3, 4, 6]);
    expect(row(0.1).filter(({ cap }) => cap > 0.9)).toHaveLength(1);
    for (const { cap, sunk, nods } of row(1)) {
      expect([cap, sunk]).toEqual([1, 1]);
      expect(nods).toBeCloseTo(0);
    }
  });

  it('never wakes anybody while the time runs', () => {
    for (let gone = 0.02; gone <= 1; gone += 0.02)
      row(gone).forEach(({ sunk }, n) =>
        expect(sunk).toBeGreaterThanOrEqual(row(gone - 0.02)[n]!.sunk),
      );
  });
});
