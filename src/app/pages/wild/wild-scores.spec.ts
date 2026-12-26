import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vite-plus/test';
import { WildScores, parseWild } from './wild-scores';

describe('what The Little Wilderness keeps', () => {
  beforeEach(() => localStorage.clear());

  it('keeps the best round of every level, and its photo', () => {
    const scores = TestBed.inject(WildScores);
    expect(scores.found()).toEqual([]);
    expect(scores.finish(3, 120)).toEqual({ best: true, first: true });
    expect(scores.finish(3, 80)).toEqual({ best: false, first: false });
    expect(scores.finish(3, 140)).toEqual({ best: true, first: false });
    expect(scores.finish(1, 0)).toEqual({ best: true, first: true });
    expect(scores.best()).toEqual({ 'wild-3': 140, 'wild-1': 0 });
    expect(scores.found()).toEqual([1, 3]);
  });

  it('reads only what it can trust', () => {
    const empty = { version: 1, best: {} };
    for (const junk of [null, 'x', [], { version: 2, best: { 'wild-1': 5 } }, { version: 1 }])
      expect(parseWild(junk)).toEqual(empty);
    const best = {
      'wild-1': 50,
      'wild-99': 5,
      'wild-2': -1,
      'wild-3': 'x',
      'wild-4': 1.5,
    };
    expect(parseWild({ version: 1, best })).toEqual({ version: 1, best: { 'wild-1': 50 } });
  });
});
