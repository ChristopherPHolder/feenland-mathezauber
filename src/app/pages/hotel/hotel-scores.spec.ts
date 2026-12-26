import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vite-plus/test';
import { HotelScores, parseHotel } from './hotel-scores';

describe('what The Ghost Hotel keeps', () => {
  beforeEach(() => localStorage.clear());

  it('keeps the best round of every level, and its guest', () => {
    const scores = TestBed.inject(HotelScores);
    expect(scores.found()).toEqual([]);
    expect(scores.finish('hotel-3', 120)).toEqual({ best: true, first: true });
    expect(scores.finish('hotel-3', 80)).toEqual({ best: false, first: false });
    expect(scores.finish('hotel-3', 140)).toEqual({ best: true, first: false });
    expect(scores.finish('hotel-20', 0)).toEqual({ best: true, first: true });
    expect(scores.finish('hotel-16', 5)).toEqual({ best: true, first: true });
    expect(scores.best()).toEqual({ 'hotel-3': 140, 'hotel-20': 0, 'hotel-16': 5 });
    // In the order of the levels, not of their numbers.
    expect(scores.found()).toEqual(['hotel-3', 'hotel-16', 'hotel-20']);
  });

  it('reads only what it can trust', () => {
    const empty = { version: 1, best: {} };
    for (const junk of [null, 'x', [], { version: 2, best: { 'hotel-1': 5 } }, { version: 1 }])
      expect(parseHotel(junk)).toEqual(empty);
    const best = {
      'hotel-1': 50,
      'hotel-99': 5,
      'hotel-2': -1,
      'hotel-3': 'x',
      'hotel-4': 1.5,
    };
    expect(parseHotel({ version: 1, best })).toEqual({ version: 1, best: { 'hotel-1': 50 } });
  });
});
