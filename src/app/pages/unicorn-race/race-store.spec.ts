import { TestBed } from '@angular/core/testing';
import { RaceStore } from './race-store';
import { heatNumbers, raceLevels } from './race-questions';
import { RACE_SAVE_KEY } from './saved-look';

describe('race store', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => TestBed.resetTestingModule());
  it('keeps the cup and best time of every heat of every track, two-digit ids included', () => {
    const store = TestBed.inject(RaceStore);
    for (const level of raceLevels)
      for (const heat of heatNumbers)
        expect(store.recordRace(level, heat, 'silver', 1, level * 1000 + heat)).toBe(true);
    // A slower run keeps the best time but takes the better cup.
    expect(store.recordRace(22, 6, 'gold', 1, 99_000)).toBe(false);
    TestBed.resetTestingModule();
    const reloaded = TestBed.inject(RaceStore);
    for (const level of raceLevels)
      for (const heat of heatNumbers)
        expect(reloaded.record(level, heat)?.bestMs, `${level}:${heat}`).toBe(level * 1000 + heat);
    expect(reloaded.record(22, 6)?.cup).toBe('gold');
    expect(reloaded.record(10, 1)?.cup).toBe('silver');
    expect(reloaded.heatsDone(19)).toBe(6);
    const saved = JSON.parse(localStorage.getItem(RACE_SAVE_KEY)!);
    expect(saved.version).toBe(2);
    expect(Object.keys(saved.records)).toContain('16:1');
  });
});
