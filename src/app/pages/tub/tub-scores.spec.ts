import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vite-plus/test';
import { TubScores, parseTub } from './tub-scores';

describe('what The Bathtub Harbour keeps', () => {
  beforeEach(() => localStorage.clear());

  it('keeps the best round of every level, and its thing', () => {
    const scores = TestBed.inject(TubScores);
    expect(scores.found()).toEqual([]);
    expect(scores.finish(3, 120)).toEqual({ best: true, first: true });
    expect(scores.finish(3, 80)).toEqual({ best: false, first: false });
    expect(scores.finish(3, 140)).toEqual({ best: true, first: false });
    expect(scores.finish(1, 0)).toEqual({ best: true, first: true });
    expect(scores.best()).toEqual({ 'tub-3': 140, 'tub-1': 0 });
    expect(scores.found()).toEqual([1, 3]);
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
