import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vite-plus/test';
import { VoltScores, parseVolt } from './volt-scores';

describe('what The Dark Doll’s House keeps', () => {
  beforeEach(() => localStorage.clear());

  it('keeps the best round of every level, and its lamp', () => {
    const scores = TestBed.inject(VoltScores);
    expect(scores.found()).toEqual([]);
    expect(scores.finish(3, 120)).toEqual({ best: true, first: true });
    expect(scores.finish(3, 80)).toEqual({ best: false, first: false });
    expect(scores.finish(3, 140)).toEqual({ best: true, first: false });
    expect(scores.finish(1, 0)).toEqual({ best: true, first: true });
    expect(scores.best()).toEqual({ 'volt-3': 140, 'volt-1': 0 });
    expect(scores.found()).toEqual([1, 3]);
  });

  it('reads only what it can trust', () => {
    const empty = { version: 1, best: {} };
    for (const junk of [null, 'x', [], { version: 2, best: { 'volt-1': 5 } }, { version: 1 }])
      expect(parseVolt(junk)).toEqual(empty);
    const best = {
      'volt-1': 50,
      'volt-99': 5,
      'volt-2': -1,
      'volt-3': 'x',
      'volt-4': 1.5,
    };
    expect(parseVolt({ version: 1, best })).toEqual({ version: 1, best: { 'volt-1': 50 } });
  });
});
