import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vite-plus/test';
import { RobotsScores, parseRobots } from './robots-scores';

describe('what The Sleepy Robots keeps', () => {
  beforeEach(() => localStorage.clear());

  it('keeps the best round of every level, and its story', () => {
    const scores = TestBed.inject(RobotsScores);
    expect(scores.found()).toEqual([]);
    expect(scores.finish(3, 120)).toEqual({ best: true, first: true });
    expect(scores.finish(3, 80)).toEqual({ best: false, first: false });
    expect(scores.finish(3, 140)).toEqual({ best: true, first: false });
    expect(scores.finish(1, 0)).toEqual({ best: true, first: true });
    expect(scores.best()).toEqual({ 'robots-3': 140, 'robots-1': 0 });
    expect(scores.found()).toEqual([1, 3]);
  });

  it('reads only what it can trust', () => {
    const empty = { version: 1, best: {} };
    for (const junk of [null, 'x', [], { version: 2, best: { 'robots-1': 5 } }, { version: 1 }])
      expect(parseRobots(junk)).toEqual(empty);
    const best = {
      'robots-1': 50,
      'robots-99': 5,
      'robots-2': -1,
      'robots-3': 'x',
      'robots-4': 1.5,
    };
    expect(parseRobots({ version: 1, best })).toEqual({ version: 1, best: { 'robots-1': 50 } });
  });
});
