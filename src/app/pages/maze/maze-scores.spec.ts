import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vite-plus/test';
import { MazeScores, parseMaze } from './maze-scores';

describe('what The Wandering Library keeps', () => {
  beforeEach(() => localStorage.clear());

  it('keeps the best round of every level, and its book', () => {
    const scores = TestBed.inject(MazeScores);
    expect(scores.found()).toEqual([]);
    expect(scores.finish('maze-3', 120)).toEqual({ best: true, first: true });
    expect(scores.finish('maze-3', 80)).toEqual({ best: false, first: false });
    expect(scores.finish('maze-3', 140)).toEqual({ best: true, first: false });
    expect(scores.finish('maze-1', 0)).toEqual({ best: true, first: true });
    expect(scores.best()).toEqual({ 'maze-3': 140, 'maze-1': 0 });
    expect(scores.found()).toEqual(['maze-1', 'maze-3']);
  });

  it('reads only what it can trust', () => {
    const empty = { version: 1, best: {} };
    for (const junk of [null, 'x', [], { version: 2, best: { 'maze-1': 5 } }, { version: 1 }])
      expect(parseMaze(junk)).toEqual(empty);
    const best = { 'maze-1': 50, 'maze-99': 5, 'maze-2': -1, 'maze-3': 'x', 'maze-4': 1.5 };
    expect(parseMaze({ version: 1, best })).toEqual({ version: 1, best: { 'maze-1': 50 } });
  });
});
