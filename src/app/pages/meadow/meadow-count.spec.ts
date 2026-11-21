import { describe, expect, it } from 'vite-plus/test';
import {
  advance,
  CountRules,
  crossingTime,
  HOLD_AT,
  spotMoth,
  startCount,
  tapTally,
  walkerProgress,
} from './meadow-count';
import { meadowStages, Sheet } from './meadow-levels';

const sheet = (order: number[], moth = -1): Sheet => ({
  plan: meadowStages[0].sheets[0],
  kinds: ['frog', 'snail', 'butterfly'],
  values: [0, 1, 2].map((kind) => order.filter((k) => k === kind).length),
  order,
  moth,
});
const normal: CountRules = { pace: 'normal', calm: false };
const noRush: CountRules = { pace: 'off', calm: false };

describe('the count', () => {
  it('sends the creatures out one after another at the pace', () => {
    const s = sheet([0, 1, 2]);
    let state = startCount(s, 0);
    state = advance(state, s, 0.9, normal);
    expect(state.walkers.map((w) => w.kind)).toEqual(['frog']);
    state = advance(state, s, 3.4, normal);
    expect(state.walkers.map((w) => w.kind)).toEqual(['frog', 'snail']);
  });

  it('counts the matching creature and adds a tally mark', () => {
    const s = sheet([0, 1]);
    let state = advance(startCount(s, 0), s, 3.5, normal);
    const tap = tapTally(state, s, 1, 3.5, normal);
    expect(tap.result).toBe('counted');
    state = tap.state;
    expect(state.tally).toEqual([0, 1, 0]);
    // A second snail tap finds no snail left on the path.
    const again = tapTally(state, s, 1, 3.6, normal);
    expect(again.result).toBe('wrong');
    expect(again.state.tally).toEqual([0, 1, 0]);
    if (again.result === 'wrong') expect(again.waiting).toBe('frog');
  });

  it('lets an uncounted creature slip past without a fail', () => {
    const s = sheet([0]);
    let state = advance(startCount(s, 0), s, 1, normal);
    state = advance(state, s, 1 + crossingTime(normal) + 0.1, normal);
    expect(state.missed).toBe(1);
    expect(state.tally).toEqual([0, 0, 0]);
    state = advance(state, s, 20, normal);
    expect(state.done).toBe(true);
  });

  it('ignores a tap while the path is empty', () => {
    const s = sheet([0]);
    const tap = tapTally(startCount(s, 0), s, 0, 0.2, normal);
    expect(tap.result).toBe('empty');
  });

  it('in no rush, each creature waits in the middle until it is counted', () => {
    const s = sheet([0, 2]);
    let state = advance(startCount(s, 0), s, 1, noRush);
    state = advance(state, s, 30, noRush);
    expect(state.walkers).toHaveLength(1);
    expect(walkerProgress(state.walkers[0], 30)).toBe(HOLD_AT);
    expect(state.missed).toBe(0);
    const tap = tapTally(state, s, 0, 30, noRush);
    state = tap.state;
    expect(walkerProgress(state.walkers[0], 30)).toBeCloseTo(HOLD_AT);
    state = advance(state, s, 30.7, noRush);
    expect(state.walkers.map((w) => w.kind)).toEqual(['frog', 'butterfly']);
  });

  it('walks slower under calm motion', () => {
    expect(crossingTime({ pace: 'normal', calm: true })).toBeGreaterThan(crossingTime(normal));
  });

  it('lets the moon moth out at its moment, to be spotted while it flutters past', () => {
    const s = sheet([0, 1, 2], 1);
    let state = advance(startCount(s, 0), s, 3.4, normal);
    expect(state.moth).toBe('out');
    expect(state.walkers.some((w) => w.kind === 'moth')).toBe(true);
    // The moth is no tally category: tally buttons never count it.
    expect(tapTally(state, s, 0, 3.4, normal).state.tally).toEqual([1, 0, 0]);
    state = spotMoth(state, 4);
    expect(state.moth).toBe('spotted');
    expect(spotMoth(state, 4)).toBe(state);
  });
});
