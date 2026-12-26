import { describe, expect, it } from 'vite-plus/test';
import {
  bandStage,
  BAND_EXTRAS,
  extrasJoined,
  finishedLevels,
  newlyJoined,
  nextExtra,
} from './drum-band';

describe('the forest band extras', () => {
  it('counts each finished drums level once and ignores other games', () => {
    expect(finishedLevels(undefined)).toBe(0);
    expect(finishedLevels(['drums-1', 'drums-1', 'drums-12', 'potions-3', 'drums-21'])).toBe(2);
  });

  it('lets extras join in order as levels are finished, the last after every level', () => {
    expect(extrasJoined(0)).toBe(0);
    expect(extrasJoined(1)).toBe(1);
    expect(extrasJoined(2)).toBe(1);
    expect(extrasJoined(3)).toBe(2);
    // The owl still comes with twelve, as when there were twelve levels.
    expect(extrasJoined(12)).toBe(6);
    expect(extrasJoined(16)).toBe(7);
    expect(extrasJoined(20)).toBe(BAND_EXTRAS.length);
    expect(BAND_EXTRAS.at(-1)?.levels).toBe(20);
  });

  it('says who joins next and how many more levels that needs', () => {
    expect(nextExtra(0)).toEqual({ id: 'cricket', more: 1 });
    expect(nextExtra(3)).toEqual({ id: 'woodpecker', more: 2 });
    expect(nextExtra(12)).toEqual({ id: 'hare', more: 4 });
    expect(nextExtra(20)).toBeNull();
  });

  it('names who joined with a finish', () => {
    expect(newlyJoined(0, 1)).toEqual(['cricket']);
    expect(newlyJoined(1, 2)).toEqual([]);
    expect(newlyJoined(2, 3)).toEqual(['snail']);
    expect(newlyJoined(3, 3)).toEqual([]);
  });

  it('has the whole foot of an upright picture and only a corner of a wide one', () => {
    expect(bandStage(0.8)).toBe(1);
    expect(bandStage(1.15)).toBeCloseTo(1);
    expect(bandStage(2)).toBe(0);
    // Help makes the picture lower: the band gives way little by little, never at a jump.
    expect(bandStage(1.3)).toBeGreaterThan(0.4);
    expect(bandStage(1.3)).toBeLessThan(0.7);
  });
});
