import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vite-plus/test';
import { BallScores, parseBall } from './ball-scores';

describe('what the Butterfly Ball keeps', () => {
  beforeEach(() => localStorage.clear());

  it('keeps the best round of every level, and its butterfly', () => {
    const scores = TestBed.inject(BallScores);
    expect(scores.found()).toEqual([]);
    expect(scores.finish(3, 120)).toEqual({ best: true, first: true });
    expect(scores.finish(3, 80)).toEqual({ best: false, first: false });
    expect(scores.finish(3, 140)).toEqual({ best: true, first: false });
    expect(scores.finish(1, 0)).toEqual({ best: true, first: true });
    expect(scores.best()).toEqual({ 'ball-3': 140, 'ball-1': 0 });
    expect(scores.found()).toEqual([1, 3]);
  });

  it('reads only what it can trust', () => {
    const empty = { version: 1, best: {} };
    for (const junk of [null, 'x', [], { version: 2, best: { 'ball-1': 5 } }, { version: 1 }])
      expect(parseBall(junk)).toEqual(empty);
    const best = {
      'ball-1': 50,
      'ball-99': 5,
      'ball-2': -1,
      'ball-3': 'x',
      'ball-4': 1.5,
    };
    expect(parseBall({ version: 1, best })).toEqual({ version: 1, best: { 'ball-1': 50 } });
  });
});
