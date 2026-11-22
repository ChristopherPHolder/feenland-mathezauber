import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import { fakeAudio } from '../../core/audio/fake-audio';
import { Synth } from '../../core/audio/synth';
import { PlaytestStore } from '../../core/playtest-store';
import { coinsAt, KEY_START, KEY_STEP } from './lock-reward';
import { LockSounds, rewardNotes } from './lock-sounds';

describe('the chest-opening sound', () => {
  it('rings one rising bell per golden key, in time with the keys popping in', () => {
    const bells = (keys: number) =>
      rewardNotes('open', keys).filter((note) => note.role === 'bell');
    expect(bells(1).map((note) => note.at)).toEqual([KEY_START]);
    const three = bells(3);
    expect(three.map((note) => note.at)).toEqual([
      KEY_START,
      KEY_START + KEY_STEP,
      KEY_START + 2 * KEY_STEP,
    ]);
    expect(three[1].frequency).toBeGreaterThan(three[0].frequency);
    expect(three[2].frequency).toBeGreaterThan(three[1].frequency);
  });

  it('starts with the lock clunk and ends with the coins jingling after the last key', () => {
    const notes = rewardNotes('perfect', 2);
    expect(notes[0]).toMatchObject({ role: 'clunk', at: 0 });
    const last = Math.max(...notes.map((note) => note.at));
    expect(last).toBeGreaterThan(coinsAt(2));
    expect(coinsAt(2)).toBeGreaterThan(KEY_START + KEY_STEP);
  });

  it('plays the fanfare in the jungle tune’s key of G', () => {
    const tune = rewardNotes('open', 1).filter((note) => note.role === 'tune');
    const midi = tune.map((note) => Math.round(69 + 12 * Math.log2(note.frequency / 440)));
    expect(midi.map((note) => note % 12)).toEqual([7, 11, 2, 7]);
  });
});

describe('the treasure lock sounds', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('rings the chest on the shared engine, with real bells for the keys', async () => {
    const audio = fakeAudio();
    vi.stubGlobal('AudioContext', audio.AudioContext);
    const note = vi.spyOn(Synth.prototype, 'note');
    TestBed.configureTestingModule({ providers: [LockSounds] });
    TestBed.inject(LockSounds).reward('open', 3);
    const bells = () => note.mock.calls.filter(([instrument]) => instrument === 'bell');
    await vi.waitFor(() => expect(bells()).toHaveLength(3));
    expect(audio.contexts).toHaveLength(1);
    expect(audio.started().length).toBeGreaterThan(20);
  });

  it('switches the music and the effects with one tap', () => {
    TestBed.configureTestingModule({ providers: [LockSounds] });
    const sounds = TestBed.inject(LockSounds);
    sounds.toggle();
    expect(TestBed.inject(PlaytestStore).audio()).toMatchObject({ music: false, effects: false });
    expect(sounds.enabled).toBe(false);
  });
});
