import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vite-plus/test';
import { ExpressScores, LINE_PIECES, parseExpress } from './express-scores';

describe('what the express remembers', () => {
  beforeEach(() => localStorage.clear());

  it('builds a piece of the line with every journey, and two with three stars', () => {
    const scores = TestBed.inject(ExpressScores);
    expect(scores.line()).toBe(0);
    expect(scores.finish('express-1', 60, 1).pieces).toEqual([0]);
    expect(scores.finish('express-1', 60, 2).pieces).toEqual([1]);
    expect(scores.finish('express-2', 60, 3).pieces).toEqual([2, 3]);
    expect(scores.line()).toBe(4);
  });

  it('stops at the terminus and never takes a piece away', () => {
    localStorage.setItem(
      'feenland.express.v1',
      JSON.stringify({ version: 1, best: {}, line: LINE_PIECES - 1 }),
    );
    const scores = TestBed.inject(ExpressScores);
    expect(scores.finish('express-1', 10, 3).pieces).toEqual([LINE_PIECES - 1]);
    expect(scores.finish('express-1', 10, 3).pieces).toEqual([]);
    expect(scores.line()).toBe(LINE_PIECES);
  });

  it('keeps the best points of each level', () => {
    const scores = TestBed.inject(ExpressScores);
    expect(scores.finish('express-3', 120, 2).best).toBe(true);
    expect(scores.finish('express-3', 110, 2).best).toBe(false);
    expect(scores.finish('express-3', 120, 2).best).toBe(false);
    expect(scores.finish('express-13', 90, 2).best).toBe(true);
    expect(scores.best()).toEqual({ 'express-3': 120, 'express-13': 90 });
  });

  it('reads only what it wrote', () => {
    const empty = { version: 1, best: {}, line: 0 };
    for (const junk of [null, 'x', [], {}, { version: 2, best: { 'express-1': 5 }, line: 3 }])
      expect(parseExpress(junk)).toEqual(empty);
    expect(
      parseExpress({
        version: 1,
        best: { 'express-1': 50, 'express-14': 9, 'post-1': 9, 'express-3': -1, 'express-4': 'a' },
        line: 99,
      }),
    ).toEqual({ version: 1, best: { 'express-1': 50 }, line: LINE_PIECES });
    expect(parseExpress({ version: 1, best: [], line: 2.5 })).toEqual(empty);
  });
});
