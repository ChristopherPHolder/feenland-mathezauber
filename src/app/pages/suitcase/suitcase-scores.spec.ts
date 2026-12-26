import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vite-plus/test';
import { parseSuitcase, SuitcaseScores } from './suitcase-scores';

describe('what the suitcase remembers', () => {
  beforeEach(() => localStorage.clear());

  it('keeps the best points, a sticker per trip and the longest list', () => {
    const scores = TestBed.inject(SuitcaseScores);
    expect(scores.finish('suitcase-2', 100, 4)).toEqual({
      best: true,
      sticker: true,
      longest: true,
    });
    expect(scores.finish('suitcase-2', 80, 5)).toEqual({
      best: false,
      sticker: false,
      longest: true,
    });
    expect(scores.finish('suitcase-10', 90, 3)).toEqual({
      best: true,
      sticker: true,
      longest: false,
    });
    expect(scores.best()).toEqual({ 'suitcase-2': 100, 'suitcase-10': 90 });
    expect(scores.longest()).toBe(5);
    // By the level's number, wherever it stands in the game.
    scores.finish('suitcase-19', 50, 0);
    expect(scores.stuck()[18]).toBe(true);
    expect(scores.stickers()).toBe(3);
    expect(scores.stuck()[1]).toBe(true);
    expect(scores.stuck()[0]).toBe(false);
    TestBed.tick();
    TestBed.resetTestingModule();
    expect(TestBed.inject(SuitcaseScores).longest()).toBe(5);
  });

  it('reads damaged saves as far as they make sense', () => {
    expect(parseSuitcase(null).stickers).toEqual([]);
    expect(parseSuitcase({ version: 2, longest: 9 }).longest).toBe(0);
    expect(
      parseSuitcase({
        version: 1,
        best: { 'suitcase-1': 40, 'suitcase-21': 9, 'suitcase-3': -4, other: 5 },
        stickers: ['suitcase-1', 'suitcase-1', 7, 'suitcase-0'],
        longest: 2.5,
      }),
    ).toEqual({ version: 1, best: { 'suitcase-1': 40 }, stickers: ['suitcase-1'], longest: 0 });
  });
});
