import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vite-plus/test';
import { WashScores, parseWash } from './wash-scores';

describe('what Washing Day keeps', () => {
  beforeEach(() => localStorage.clear());

  it('keeps the best round of every level, and its socks', () => {
    const scores = TestBed.inject(WashScores);
    expect(scores.found()).toEqual([]);
    expect(scores.finish('wash-3', 120)).toEqual({ best: true, first: true });
    expect(scores.finish('wash-3', 80)).toEqual({ best: false, first: false });
    expect(scores.finish('wash-3', 140)).toEqual({ best: true, first: false });
    expect(scores.finish('wash-1', 0)).toEqual({ best: true, first: true });
    expect(scores.best()).toEqual({ 'wash-3': 140, 'wash-1': 0 });
    expect(scores.finish('wash-15', 60)).toEqual({ best: true, first: true });
    // In the order in which they are played.
    expect(scores.found()).toEqual([1, 15, 3]);
  });

  it('reads only what it can trust', () => {
    const empty = { version: 1, best: {} };
    for (const junk of [null, 'x', [], { version: 2, best: { 'wash-1': 5 } }, { version: 1 }])
      expect(parseWash(junk)).toEqual(empty);
    const best = { 'wash-1': 50, 'wash-99': 5, 'wash-2': -1, 'wash-3': 'x', 'wash-4': 1.5 };
    expect(parseWash({ version: 1, best })).toEqual({ version: 1, best: { 'wash-1': 50 } });
  });
});
