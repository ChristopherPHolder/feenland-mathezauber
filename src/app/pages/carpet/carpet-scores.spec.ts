import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vite-plus/test';
import { carpetStages } from './carpet-levels';
import { DESIGN_IDS, designOf } from './carpet-designs';
import { CarpetScores, parseCarpet } from './carpet-scores';

describe('what the carpet frame keeps', () => {
  beforeEach(() => localStorage.clear());

  it('has a pattern of its own for every level', () => {
    const all = carpetStages.map((_, index) => designOf(index + 1));
    expect(new Set(all).size).toBe(carpetStages.length);
    expect(all).toHaveLength(DESIGN_IDS.length);
  });

  it('keeps the best points, and every carpet once', () => {
    const scores = TestBed.inject(CarpetScores);
    expect(scores.finish(3, 120)).toEqual({ best: true, first: true });
    expect(scores.finish(3, 80)).toEqual({ best: false, first: false });
    expect(scores.finish(3, 140)).toEqual({ best: true, first: false });
    expect(scores.best()).toEqual({ 'carpet-3': 140 });
    expect(scores.carpets()).toEqual([designOf(3)]);
  });

  it('reads only what it can trust', () => {
    const empty = { version: 1, best: {}, carpets: [] };
    for (const junk of [null, 'x', [], { version: 2, best: { 'carpet-1': 5 } }, { version: 1 }])
      expect(parseCarpet(junk)).toEqual(empty);
    expect(
      parseCarpet({
        version: 1,
        best: { 'carpet-1': 50, 'carpet-99': 5, 'carpet-2': -1, 'carpet-3': 'x' },
        carpets: ['sea', 'sea', 'nobody', 7],
      }),
    ).toEqual({ version: 1, best: { 'carpet-1': 50 }, carpets: ['sea'] });
  });
});
