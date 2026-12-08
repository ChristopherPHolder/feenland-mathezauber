import { beforeEach, describe, expect, it } from 'vite-plus/test';
import { TestBed } from '@angular/core/testing';
import { GardenScores, parseGardenSave } from './garden-scores';

describe('garden scores', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.resetTestingModule();
  });

  it('starts empty and reads only a well-formed save', () => {
    expect(parseGardenSave(null)).toEqual({ best: {}, stars: {}, fireflies: 0 });
    expect(parseGardenSave({ version: 2, best: { 'garden-1': 50 } })).toEqual({
      best: {},
      stars: {},
      fireflies: 0,
    });
    expect(
      parseGardenSave({
        version: 1,
        best: { 'garden-1': 120, 'clock-1': 99, 'garden-2': -4, 'garden-3': 'lots' },
        stars: { 'garden-1': 3, 'garden-2': 7, 'garden-x': 2 },
        fireflies: 9.5,
      }),
    ).toEqual({ best: { 'garden-1': 120 }, stars: { 'garden-1': 3 }, fireflies: 0 });
  });

  it('keeps the best points and stars per level and adds up the fireflies', () => {
    const scores = TestBed.inject(GardenScores);
    expect(scores.record('garden-1', 120, 2, 4)).toBe(true);
    expect(scores.record('garden-1', 90, 3, 2)).toBe(false);
    expect(scores.record('garden-2', 60, 1, 0)).toBe(true);
    expect(scores.best()).toEqual({ 'garden-1': 120, 'garden-2': 60 });
    expect(scores.stars()).toEqual({ 'garden-1': 3, 'garden-2': 1 });
    expect(scores.fireflies()).toBe(6);
    expect(JSON.parse(localStorage.getItem('feenland.hundred-garden.v1')!)).toEqual({
      version: 1,
      best: { 'garden-1': 120, 'garden-2': 60 },
      stars: { 'garden-1': 3, 'garden-2': 1 },
      fireflies: 6,
    });
  });
});
