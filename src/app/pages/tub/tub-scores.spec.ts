import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vite-plus/test';
import { TubScores, parseTub } from './tub-scores';

describe('what The Bathtub Harbour keeps', () => {
  beforeEach(() => localStorage.clear());

  it('keeps the best round of every level, and its thing', () => {
    const scores = TestBed.inject(TubScores);
    expect(scores.found()).toEqual([]);
    expect(scores.finish('tub-3', 120)).toEqual({ best: true, first: true });
    expect(scores.finish('tub-3', 80)).toEqual({ best: false, first: false });
    expect(scores.finish('tub-3', 140)).toEqual({ best: true, first: false });
    expect(scores.finish('tub-20', 0)).toEqual({ best: true, first: true });
    expect(scores.finish('tub-15', 5)).toEqual({ best: true, first: true });
    expect(scores.finish('tub-5', 5)).toEqual({ best: true, first: true });
    expect(scores.best()).toEqual({ 'tub-3': 140, 'tub-20': 0, 'tub-15': 5, 'tub-5': 5 });
    // In the order of the levels, not of their numbers.
    expect(scores.found()).toEqual(['tub-3', 'tub-15', 'tub-5', 'tub-20']);
  });

  it('reads only what it can trust', () => {
    const empty = { version: 1, best: {} };
    for (const junk of [null, 'x', [], { version: 2, best: { 'tub-1': 5 } }, { version: 1 }])
      expect(parseTub(junk)).toEqual(empty);
    const best = {
      'tub-1': 50,
      'tub-99': 5,
      'tub-2': -1,
      'tub-3': 'x',
      'tub-4': 1.5,
    };
    expect(parseTub({ version: 1, best })).toEqual({
      version: 1,
      best: { 'tub-1': 50 },
    });
  });
});
