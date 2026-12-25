import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vite-plus/test';
import { JamScores, parseJam } from './jam-scores';

describe('what Caterpillar Jam keeps', () => {
  beforeEach(() => localStorage.clear());

  it('keeps the best round of every level, and its butterfly', () => {
    const scores = TestBed.inject(JamScores);
    expect(scores.found()).toEqual([]);
    expect(scores.finish(3, 120)).toEqual({ best: true, first: true });
    expect(scores.finish(3, 80)).toEqual({ best: false, first: false });
    expect(scores.finish(3, 140)).toEqual({ best: true, first: false });
    expect(scores.finish(1, 0)).toEqual({ best: true, first: true });
    expect(scores.best()).toEqual({ 'jam-3': 140, 'jam-1': 0 });
    expect(scores.found()).toEqual([1, 3]);
  });

  it('reads only what it can trust', () => {
    const empty = { version: 1, best: {} };
    for (const junk of [null, 'x', [], { version: 2, best: { 'jam-1': 5 } }, { version: 1 }])
      expect(parseJam(junk)).toEqual(empty);
    const best = { 'jam-1': 50, 'jam-99': 5, 'jam-2': -1, 'jam-3': 'x', 'jam-4': 1.5 };
    expect(parseJam({ version: 1, best })).toEqual({ version: 1, best: { 'jam-1': 50 } });
  });
});
