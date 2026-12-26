import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vite-plus/test';
import { CogScores, parseCog } from './cog-scores';

describe('what The Music Box keeps', () => {
  beforeEach(() => localStorage.clear());

  it('keeps the best round of every level, and its thing', () => {
    const scores = TestBed.inject(CogScores);
    expect(scores.found()).toEqual([]);
    expect(scores.finish('cog-3', 120)).toEqual({ best: true, first: true });
    expect(scores.finish('cog-3', 80)).toEqual({ best: false, first: false });
    expect(scores.finish('cog-3', 140)).toEqual({ best: true, first: false });
    expect(scores.finish('cog-1', 0)).toEqual({ best: true, first: true });
    expect(scores.best()).toEqual({ 'cog-3': 140, 'cog-1': 0 });
    expect(scores.found()).toEqual(['cog-1', 'cog-3']);
  });

  it('reads only what it can trust', () => {
    const empty = { version: 1, best: {} };
    for (const junk of [null, 'x', [], { version: 2, best: { 'cog-1': 5 } }, { version: 1 }])
      expect(parseCog(junk)).toEqual(empty);
    const best = {
      'cog-1': 50,
      'cog-99': 5,
      'cog-2': -1,
      'cog-3': 'x',
      'cog-4': 1.5,
    };
    expect(parseCog({ version: 1, best })).toEqual({
      version: 1,
      best: { 'cog-1': 50 },
    });
  });
});
