import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vite-plus/test';
import { PaintScores, parsePaint } from './paint-scores';

describe('what Wet Paint! keeps', () => {
  beforeEach(() => localStorage.clear());

  it('keeps the best round of every level, and its pot', () => {
    const scores = TestBed.inject(PaintScores);
    expect(scores.found()).toEqual([]);
    expect(scores.finish(3, 120)).toEqual({ best: true, first: true });
    expect(scores.finish(3, 80)).toEqual({ best: false, first: false });
    expect(scores.finish(3, 140)).toEqual({ best: true, first: false });
    expect(scores.finish(1, 0)).toEqual({ best: true, first: true });
    expect(scores.best()).toEqual({ 'paint-3': 140, 'paint-1': 0 });
    expect(scores.found()).toEqual([1, 3]);
  });

  it('reads only what it can trust', () => {
    const empty = { version: 1, best: {}, worn: null };
    for (const junk of [null, 'x', [], { version: 2, best: { 'paint-1': 5 } }, { version: 1 }])
      expect(parsePaint(junk)).toEqual(empty);
    const best = {
      'paint-1': 50,
      'paint-99': 5,
      'paint-2': -1,
      'paint-3': 'x',
      'paint-4': 1.5,
    };
    expect(parsePaint({ version: 1, best })).toEqual({
      version: 1,
      best: { 'paint-1': 50 },
      worn: null,
    });
  });

  it('paints the truck with a pot that has been won, and only with that', () => {
    const scores = TestBed.inject(PaintScores);
    expect(scores.worn()).toBeNull();
    scores.wear(2);
    expect(scores.worn()).toBeNull();
    scores.finish(2, 50);
    expect(scores.worn()).toBe(2);
    scores.finish(2, 90);
    expect(scores.worn()).toBe(2);
    expect(parsePaint({ version: 1, best: {}, worn: '2' }).worn).toBeNull();
    expect(parsePaint({ version: 1, best: {}, worn: 15 }).worn).toBeNull();
  });
});
