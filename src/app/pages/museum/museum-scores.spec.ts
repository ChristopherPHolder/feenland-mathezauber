import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vite-plus/test';
import { MuseumScores, parseMuseum } from './museum-scores';

describe('what The Time Museum keeps', () => {
  beforeEach(() => localStorage.clear());

  it('keeps the best round of every level, and its bone', () => {
    const scores = TestBed.inject(MuseumScores);
    expect(scores.found()).toEqual([]);
    expect(scores.finish('museum-3', 120)).toEqual({ best: true, first: true });
    expect(scores.finish('museum-3', 80)).toEqual({ best: false, first: false });
    expect(scores.finish('museum-3', 140)).toEqual({ best: true, first: false });
    expect(scores.finish('museum-1', 0)).toEqual({ best: true, first: true });
    expect(scores.best()).toEqual({ 'museum-3': 140, 'museum-1': 0 });
    expect(scores.found()).toEqual(['museum-1', 'museum-3']);
    // A level that stands between older ones keeps its own id.
    scores.finish('museum-15', 50);
    expect(scores.found()).toEqual(['museum-1', 'museum-15', 'museum-3']);
  });

  it('reads only what it can trust', () => {
    const empty = { version: 1, best: {} };
    for (const junk of [null, 'x', [], { version: 2, best: { 'museum-1': 5 } }, { version: 1 }])
      expect(parseMuseum(junk)).toEqual(empty);
    const best = {
      'museum-1': 50,
      'museum-99': 5,
      'museum-2': -1,
      'museum-3': 'x',
      'museum-4': 1.5,
    };
    expect(parseMuseum({ version: 1, best })).toEqual({ version: 1, best: { 'museum-1': 50 } });
  });
});
