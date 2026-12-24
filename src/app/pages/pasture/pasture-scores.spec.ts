import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vite-plus/test';
import { parsePasture, PastureScores, type Meadow } from './pasture-scores';

const MEADOW: Meadow = { cols: 3, rows: 2, cells: [0, 1, 2, 4], dragon: 'ember' };

describe('PastureScores', () => {
  beforeEach(() => localStorage.clear());

  it('keeps the best points and the newest meadow of every level', () => {
    const scores = TestBed.inject(PastureScores);
    expect(scores.finish('pasture-3', 80, MEADOW)).toEqual({ best: true, first: true });
    const other = { ...MEADOW, cells: [0, 1, 3, 4] };
    expect(scores.finish('pasture-3', 60, other)).toEqual({ best: false, first: false });
    expect(scores.best()).toEqual({ 'pasture-3': 80 });
    expect(scores.meadows()['pasture-3']).toEqual(other);
    expect(scores.built()).toBe(1);
    TestBed.resetTestingModule();
    expect(TestBed.inject(PastureScores).meadows()['pasture-3']).toEqual(other);
  });

  it('throws away what is damaged and keeps the rest', () => {
    expect(parsePasture('x')).toEqual({ version: 1, best: {}, meadows: {} });
    expect(
      parsePasture({
        version: 1,
        best: { 'pasture-1': 40, 'pasture-2': 'x', 'pasture-99': 7 },
        meadows: {
          'pasture-1': MEADOW,
          'pasture-2': { ...MEADOW, cells: [0, 6] },
          'pasture-3': { ...MEADOW, cells: [] },
          'pasture-4': { ...MEADOW, cols: 0 },
          'pasture-5': null,
          'fair-1': MEADOW,
        },
      }),
    ).toEqual({ version: 1, best: { 'pasture-1': 40 }, meadows: { 'pasture-1': MEADOW } });
  });
});
