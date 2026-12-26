import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vite-plus/test';
import { NutsScores, parseNuts } from './nuts-scores';

describe('what the Nut Machine keeps', () => {
  beforeEach(() => localStorage.clear());

  it('keeps the best round of every level, and its nut', () => {
    const scores = TestBed.inject(NutsScores);
    expect(scores.found()).toEqual([]);
    expect(scores.finish('nuts-3', 120)).toEqual({ best: true, first: true });
    expect(scores.finish('nuts-3', 80)).toEqual({ best: false, first: false });
    expect(scores.finish('nuts-3', 140)).toEqual({ best: true, first: false });
    expect(scores.finish('nuts-1', 0)).toEqual({ best: true, first: true });
    expect(scores.best()).toEqual({ 'nuts-3': 140, 'nuts-1': 0 });
    expect(scores.found()).toEqual(['nuts-3', 'nuts-1']);
  });

  it('reads only what it can trust', () => {
    const empty = { version: 1, best: {} };
    for (const junk of [null, 'x', [], { version: 2, best: { 'nuts-1': 5 } }, { version: 1 }])
      expect(parseNuts(junk)).toEqual(empty);
    const best = {
      'nuts-1': 50,
      'nuts-99': 5,
      'nuts-2': -1,
      'nuts-3': 'x',
      'nuts-4': 1.5,
    };
    expect(parseNuts({ version: 1, best })).toEqual({ version: 1, best: { 'nuts-1': 50 } });
  });
});
