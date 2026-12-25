import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vite-plus/test';
import { GlobeScores, parseGlobe } from './globe-scores';

describe('what Around the World keeps', () => {
  beforeEach(() => localStorage.clear());

  it('keeps the best round of every level, and its story', () => {
    const scores = TestBed.inject(GlobeScores);
    expect(scores.found()).toEqual([]);
    expect(scores.finish(3, 120)).toEqual({ best: true, first: true });
    expect(scores.finish(3, 80)).toEqual({ best: false, first: false });
    expect(scores.finish(3, 140)).toEqual({ best: true, first: false });
    expect(scores.finish(1, 0)).toEqual({ best: true, first: true });
    expect(scores.best()).toEqual({ 'globe-3': 140, 'globe-1': 0 });
    expect(scores.found()).toEqual([1, 3]);
  });

  it('reads only what it can trust', () => {
    const empty = { version: 1, best: {} };
    for (const junk of [null, 'x', [], { version: 2, best: { 'globe-1': 5 } }, { version: 1 }])
      expect(parseGlobe(junk)).toEqual(empty);
    const best = {
      'globe-1': 50,
      'globe-99': 5,
      'globe-2': -1,
      'globe-3': 'x',
      'globe-4': 1.5,
    };
    expect(parseGlobe({ version: 1, best })).toEqual({ version: 1, best: { 'globe-1': 50 } });
  });
});
