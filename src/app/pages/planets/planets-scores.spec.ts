import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vite-plus/test';
import { PlanetsScores, parsePlanets } from './planets-scores';

describe('what The Runaway Planets keeps', () => {
  beforeEach(() => localStorage.clear());

  it('keeps the best round of every level, and its story', () => {
    const scores = TestBed.inject(PlanetsScores);
    expect(scores.found()).toEqual([]);
    expect(scores.finish('planets-3', 120)).toEqual({ best: true, first: true });
    expect(scores.finish('planets-3', 80)).toEqual({ best: false, first: false });
    expect(scores.finish('planets-3', 140)).toEqual({ best: true, first: false });
    expect(scores.finish('planets-1', 0)).toEqual({ best: true, first: true });
    expect(scores.best()).toEqual({ 'planets-3': 140, 'planets-1': 0 });
    expect(scores.finish('planets-20', 90)).toEqual({ best: true, first: true });
    expect(scores.found()).toEqual(['planets-3', 'planets-1', 'planets-20']);
  });

  it('reads only what it can trust', () => {
    const empty = { version: 1, best: {} };
    for (const junk of [null, 'x', [], { version: 2, best: { 'planets-1': 5 } }, { version: 1 }])
      expect(parsePlanets(junk)).toEqual(empty);
    const best = {
      'planets-1': 50,
      'planets-99': 5,
      'planets-2': -1,
      'planets-3': 'x',
      'planets-4': 1.5,
    };
    expect(parsePlanets({ version: 1, best })).toEqual({ version: 1, best: { 'planets-1': 50 } });
  });
});
