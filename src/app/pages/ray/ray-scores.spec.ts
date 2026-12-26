import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vite-plus/test';
import { RayScores, parseRay } from './ray-scores';

describe('what The Sunbeam Palace keeps', () => {
  beforeEach(() => localStorage.clear());

  it('keeps the best round of every level, and its animal', () => {
    const scores = TestBed.inject(RayScores);
    expect(scores.found()).toEqual([]);
    expect(scores.finish(3, 120)).toEqual({ best: true, first: true });
    expect(scores.finish(3, 80)).toEqual({ best: false, first: false });
    expect(scores.finish(3, 140)).toEqual({ best: true, first: false });
    expect(scores.finish(1, 0)).toEqual({ best: true, first: true });
    expect(scores.best()).toEqual({ 'ray-3': 140, 'ray-1': 0 });
    expect(scores.found()).toEqual([1, 3]);
  });

  it('reads only what it can trust', () => {
    const empty = { version: 1, best: {} };
    for (const junk of [null, 'x', [], { version: 2, best: { 'ray-1': 5 } }, { version: 1 }])
      expect(parseRay(junk)).toEqual(empty);
    const best = {
      'ray-1': 50,
      'ray-99': 5,
      'ray-2': -1,
      'ray-3': 'x',
      'ray-4': 1.5,
    };
    expect(parseRay({ version: 1, best })).toEqual({
      version: 1,
      best: { 'ray-1': 50 },
    });
  });
});
