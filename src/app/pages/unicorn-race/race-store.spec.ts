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
  const save = (extra: Record<string, unknown>) =>
    localStorage.setItem(
      RACE_SAVE_KEY,
      JSON.stringify({ version: 2, records: {}, sparkles: 0, stableSeen: true, ...extra }),
    );
  const race = (seconds: number, won = true) => ({
    stage: { parMs: 60_000, mode: 'race' as const },
    elapsedMs: seconds * 1000,
    longestWaitMs: 3000,
    won,
    auto: true,
  });
  it('starts a new player on Auto', () => {
    expect(TestBed.inject(RaceStore).save().pace).toBe('auto');
    expect(TestBed.inject(RaceStore).save().form).toEqual({ ease: 0, tracks: {} });
  });
  it('moves a save from before Auto off Normal once, and keeps a chosen Relaxed or Fast', () => {
    for (const [saved, pace] of [
      ['normal', 'auto'],
      ['relaxed', 'relaxed'],
      ['fast', 'fast'],
      ['sideways', 'auto'],
    ] as const) {
      save({ pace: saved });
      expect(TestBed.inject(RaceStore).save().pace, saved).toBe(pace);
      TestBed.resetTestingModule();
    }
    // Normal picked after the move is a choice, and stays.
    save({ pace: 'normal' });
    TestBed.inject(RaceStore).setPace('normal');
    expect(JSON.parse(localStorage.getItem(RACE_SAVE_KEY)!).form).toEqual({ ease: 0, tracks: {} });
    TestBed.resetTestingModule();
    expect(TestBed.inject(RaceStore).save().pace).toBe('normal');
    TestBed.resetTestingModule();
    TestBed.inject(RaceStore).setPace('auto');
    TestBed.resetTestingModule();
    expect(TestBed.inject(RaceStore).save().pace).toBe('auto');
  });
  it('keeps the form of every track and lesson across a reload, inside save version 2', () => {
    const store = TestBed.inject(RaceStore);
    expect(store.recordForm('7', race(42))).toBe(false);
    expect(store.recordForm('7', race(45, false))).toBe(false);
    // Quicker than her best on the track: a personal best.
    expect(store.recordForm('7', race(40))).toBe(true);
    expect(store.recordForm('zr2-31', race(50))).toBe(false);
    const form = store.save().form;
    expect(form.tracks['7']).toMatchObject({ races: 3 });
    expect(form.tracks['7']!.best).toBeCloseTo(40 / 60);
    expect(form.tracks['zr2-31']!.races).toBe(1);
    TestBed.resetTestingModule();
    expect(TestBed.inject(RaceStore).save().form).toEqual(form);
    expect(JSON.parse(localStorage.getItem(RACE_SAVE_KEY)!).version).toBe(2);
  });
  it('does not count a race she walked away from', () => {
    const store = TestBed.inject(RaceStore);
    store.recordForm('1', race(40));
    const form = store.save().form;
    expect(store.recordForm('1', { ...race(30), longestWaitMs: 20_000 })).toBe(false);
    expect(store.save().form).toBe(form);
  });
  it('reads a save with broken or foreign form and keeps the rest of it', () => {
    save({
      pace: 'fast',
      sparkles: 120,
      form: {
        overall: 'quick',
        ease: 0.035,
        tracks: { '1': { form: 0.8, races: 3 }, '99': { form: 0.5, races: 1 }, x: 4 },
      },
    });
    const store = TestBed.inject(RaceStore);
    expect(store.save().sparkles).toBe(120);
    expect(store.save().pace).toBe('fast');
    expect(store.save().form).toEqual({ ease: 0.035, tracks: { '1': { form: 0.8, races: 3 } } });
    TestBed.resetTestingModule();
    save({ pace: 'relaxed', form: 'none' });
    expect(TestBed.inject(RaceStore).save().form).toEqual({ ease: 0, tracks: {} });
  });
});
