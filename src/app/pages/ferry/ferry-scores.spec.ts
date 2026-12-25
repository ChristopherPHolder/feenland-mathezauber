import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vite-plus/test';
import { ferryStages } from './ferry-levels';
import { PASSENGERS, passengerOf } from './ferry-passengers';
import { FerryScores, parseFerry } from './ferry-scores';

describe('what the harbour keeps', () => {
  beforeEach(() => localStorage.clear());

  it('has a passenger of its own for every level', () => {
    const all = ferryStages.map((_, index) => passengerOf(index + 1));
    expect(new Set(all).size).toBe(ferryStages.length);
    expect(all).toHaveLength(PASSENGERS.length);
  });

  it('keeps the best points, and every passenger once', () => {
    const scores = TestBed.inject(FerryScores);
    expect(scores.finish(3, 120)).toEqual({ best: true, first: true });
    expect(scores.finish(3, 80)).toEqual({ best: false, first: false });
    expect(scores.finish(3, 140)).toEqual({ best: true, first: false });
    expect(scores.best()).toEqual({ 'ferry-3': 140 });
    expect(scores.passengers()).toEqual([passengerOf(3)]);
  });

  it('reads only what it can trust', () => {
    const empty = { version: 1, best: {}, passengers: [] };
    for (const junk of [null, 'x', [], { version: 2, best: { 'ferry-1': 5 } }, { version: 1 }])
      expect(parseFerry(junk)).toEqual(empty);
    expect(
      parseFerry({
        version: 1,
        best: { 'ferry-1': 50, 'ferry-99': 5, 'ferry-2': -1, 'ferry-3': 'x' },
        passengers: ['cook', 'cook', 'nobody', 7],
      }),
    ).toEqual({ version: 1, best: { 'ferry-1': 50 }, passengers: ['cook'] });
  });
});
