import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vite-plus/test';
import { SnowScores, parseSnow } from './snow-scores';

describe('what the Snow Dogs keep', () => {
  beforeEach(() => localStorage.clear());

  it('keeps the best round of every level, and its dog', () => {
    const scores = TestBed.inject(SnowScores);
    expect(scores.found()).toEqual([]);
    expect(scores.finish(3, 120)).toEqual({ best: true, first: true });
    expect(scores.finish(3, 80)).toEqual({ best: false, first: false });
    expect(scores.finish(3, 140)).toEqual({ best: true, first: false });
    expect(scores.finish(1, 0)).toEqual({ best: true, first: true });
    expect(scores.best()).toEqual({ 'snow-3': 140, 'snow-1': 0 });
    expect(scores.found()).toEqual([1, 3]);
  });

  it('reads only what it can trust', () => {
    const empty = { version: 1, best: {} };
    for (const junk of [null, 'x', [], { version: 2, best: { 'snow-1': 5 } }, { version: 1 }])
      expect(parseSnow(junk)).toEqual(empty);
    const best = {
      'snow-1': 50,
      'snow-99': 5,
      'snow-2': -1,
      'snow-3': 'x',
      'snow-4': 1.5,
    };
    expect(parseSnow({ version: 1, best })).toEqual({ version: 1, best: { 'snow-1': 50 } });
  });
});
