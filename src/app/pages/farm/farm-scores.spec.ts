import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vite-plus/test';
import { FarmScores, parseFarm } from './farm-scores';

describe('what The Growing Farm keeps', () => {
  beforeEach(() => localStorage.clear());

  it('keeps the best round of every level, and its rosette', () => {
    const scores = TestBed.inject(FarmScores);
    expect(scores.found()).toEqual([]);
    expect(scores.finish('farm-3', 120)).toEqual({ best: true, first: true });
    expect(scores.finish('farm-3', 80)).toEqual({ best: false, first: false });
    expect(scores.finish('farm-3', 140)).toEqual({ best: true, first: false });
    expect(scores.finish('farm-1', 0)).toEqual({ best: true, first: true });
    expect(scores.best()).toEqual({ 'farm-3': 140, 'farm-1': 0 });
    expect(scores.found()).toEqual(['farm-1', 'farm-3']);
  });

  it('reads only what it can trust', () => {
    const empty = { version: 1, best: {} };
    for (const junk of [null, 'x', [], { version: 2, best: { 'farm-1': 5 } }, { version: 1 }])
      expect(parseFarm(junk)).toEqual(empty);
    const best = { 'farm-1': 50, 'farm-99': 5, 'farm-2': -1, 'farm-3': 'x', 'farm-4': 1.5 };
    expect(parseFarm({ version: 1, best })).toEqual({ version: 1, best: { 'farm-1': 50 } });
  });
});
