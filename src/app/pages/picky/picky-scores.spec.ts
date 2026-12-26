import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vite-plus/test';
import { PickyScores, parsePicky } from './picky-scores';

describe('what The Picky Monsters keep', () => {
  beforeEach(() => localStorage.clear());

  it('keeps the best round of every level, and its animal', () => {
    const scores = TestBed.inject(PickyScores);
    expect(scores.found()).toEqual([]);
    expect(scores.finish('picky-3', 120)).toEqual({ best: true, first: true });
    expect(scores.finish('picky-3', 80)).toEqual({ best: false, first: false });
    expect(scores.finish('picky-3', 140)).toEqual({ best: true, first: false });
    expect(scores.finish('picky-20', 0)).toEqual({ best: true, first: true });
    expect(scores.best()).toEqual({ 'picky-3': 140, 'picky-20': 0 });
    expect(scores.found()).toEqual(['picky-3', 'picky-20']);
  });

  it('reads only what it can trust', () => {
    const empty = { version: 1, best: {} };
    for (const junk of [null, 'x', [], { version: 2, best: { 'picky-1': 5 } }, { version: 1 }])
      expect(parsePicky(junk)).toEqual(empty);
    const best = {
      'picky-1': 50,
      'picky-99': 5,
      'picky-2': -1,
      'picky-3': 'x',
      'picky-4': 1.5,
    };
    expect(parsePicky({ version: 1, best })).toEqual({ version: 1, best: { 'picky-1': 50 } });
  });
});
