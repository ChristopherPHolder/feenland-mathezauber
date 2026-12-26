import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vite-plus/test';
import { PopupScores, parsePopup } from './popup-scores';

describe('what The Pop-up Book keeps', () => {
  beforeEach(() => localStorage.clear());

  it('keeps the best round of every level, and its page', () => {
    const scores = TestBed.inject(PopupScores);
    expect(scores.found()).toEqual([]);
    expect(scores.finish('popup-3', 120)).toEqual({ best: true, first: true });
    expect(scores.finish('popup-3', 80)).toEqual({ best: false, first: false });
    expect(scores.finish('popup-3', 140)).toEqual({ best: true, first: false });
    expect(scores.finish('popup-1', 0)).toEqual({ best: true, first: true });
    expect(scores.best()).toEqual({ 'popup-3': 140, 'popup-1': 0 });
    expect(scores.found()).toEqual(['popup-1', 'popup-3']);
    // In the order of the levels, not of their numbers.
    scores.finish('popup-15', 10);
    expect(scores.found()).toEqual(['popup-1', 'popup-15', 'popup-3']);
  });

  it('reads only what it can trust', () => {
    const empty = { version: 1, best: {} };
    for (const junk of [null, 'x', [], { version: 2, best: { 'popup-1': 5 } }, { version: 1 }])
      expect(parsePopup(junk)).toEqual(empty);
    const best = {
      'popup-1': 50,
      'popup-99': 5,
      'popup-2': -1,
      'popup-3': 'x',
      'popup-4': 1.5,
    };
    expect(parsePopup({ version: 1, best })).toEqual({ version: 1, best: { 'popup-1': 50 } });
  });
});
