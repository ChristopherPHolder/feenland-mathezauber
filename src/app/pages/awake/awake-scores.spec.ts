import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vite-plus/test';
import { AwakeScores, parseAwake } from './awake-scores';

describe('what Who Is Still Awake? keeps', () => {
  beforeEach(() => localStorage.clear());

  it('keeps the best round of every level, and its story', () => {
    const scores = TestBed.inject(AwakeScores);
    expect(scores.found()).toEqual([]);
    expect(scores.finish('awake-3', 120)).toEqual({ best: true, first: true });
    expect(scores.finish('awake-3', 80)).toEqual({ best: false, first: false });
    expect(scores.finish('awake-3', 140)).toEqual({ best: true, first: false });
    expect(scores.finish('awake-1', 0)).toEqual({ best: true, first: true });
    expect(scores.best()).toEqual({ 'awake-3': 140, 'awake-1': 0 });
    expect(scores.finish('awake-15', 60)).toEqual({ best: true, first: true });
    // In the order in which they are played.
    expect(scores.found()).toEqual([1, 15, 3]);
  });

  it('reads only what it can trust', () => {
    const empty = { version: 1, best: {} };
    for (const junk of [null, 'x', [], { version: 2, best: { 'awake-1': 5 } }, { version: 1 }])
      expect(parseAwake(junk)).toEqual(empty);
    const best = { 'awake-1': 50, 'awake-99': 5, 'awake-2': -1, 'awake-3': 'x', 'awake-4': 1.5 };
    expect(parseAwake({ version: 1, best })).toEqual({ version: 1, best: { 'awake-1': 50 } });
  });
});
