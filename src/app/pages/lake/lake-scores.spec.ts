import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vite-plus/test';
import { LakeScores, parseLake } from './lake-scores';

describe('what the lake remembers', () => {
  beforeEach(() => localStorage.clear());

  it('lights a light for everybody beaten on a level, once', () => {
    const scores = TestBed.inject(LakeScores);
    expect(scores.finish('lake-1', 90, 'owl')).toEqual({ best: true, light: true });
    expect(scores.finish('lake-1', 80, 'owl')).toEqual({ best: false, light: false });
    expect(scores.finish('lake-1', 80, 'frog').light).toBe(true);
    expect(scores.finish('lake-2', 80, null).light).toBe(false);
    expect(scores.lights()).toEqual({ 'lake-1': ['frog', 'owl'] });
    expect(scores.lit()).toBe(2);
    expect(scores.best()).toEqual({ 'lake-1': 90, 'lake-2': 80 });
  });

  it('reads only what it wrote', () => {
    const empty = { version: 1, best: {}, lights: {} };
    for (const junk of [null, 'x', [], {}, { version: 2, best: { 'lake-1': 5 } }])
      expect(parseLake(junk)).toEqual(empty);
    expect(
      parseLake({
        version: 1,
        best: { 'lake-1': 50, 'lake-12': 9, 'lake-2': -1, 'lake-3': 'a' },
        lights: { 'lake-1': ['owl', 'bear', 'frog'], 'lake-2': [], 'lake-3': 'frog', x: ['owl'] },
      }),
    ).toEqual({ version: 1, best: { 'lake-1': 50 }, lights: { 'lake-1': ['frog', 'owl'] } });
  });
});
