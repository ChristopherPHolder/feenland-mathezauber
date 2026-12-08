import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { fakeAudio, type FakeAudio } from '../../core/audio/fake-audio';
import { PlaytestStore } from '../../core/playtest-store';
import { GameMusic } from '../../shared/game-music';
import { GardenSounds, type GardenSound } from './garden-sounds';

const KINDS: readonly GardenSound[] = [
  'start',
  'select',
  'key',
  'hop',
  'slip',
  'solve',
  'firefly',
  'away',
  'golden',
  'finale',
  'best',
];

describe("the hundred garden's sounds", () => {
  let audio: FakeAudio;
  const settle = async () => {
    for (let n = 0; n < 5; n++) await Promise.resolve();
  };
  beforeEach(() => {
    localStorage.clear();
    audio = fakeAudio();
    vi.stubGlobal('AudioContext', audio.AudioContext);
    TestBed.configureTestingModule({ providers: [GameMusic, GardenSounds] });
    // The game's tune sets the key its sounds play in.
    TestBed.inject(GameMusic).play('garden', 0);
    TestBed.inject(GameMusic).stop(0);
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.unstubAllGlobals();
  });

  it('plays every sound on the one shared context', async () => {
    const sounds = TestBed.inject(GardenSounds);
    for (const kind of KINDS) {
      const before = audio.started().length;
      sounds.play(kind, 3);
      await settle();
      expect(audio.started().length, kind).toBeGreaterThan(before);
    }
    expect(audio.contexts).toHaveLength(1);
  });

  it('stays quiet with effects off, and the sound button switches music and effects', async () => {
    const sounds = TestBed.inject(GardenSounds);
    expect(sounds.enabled).toBe(true);
    sounds.toggle();
    expect(TestBed.inject(PlaytestStore).audio()).toMatchObject({ music: false, effects: false });
    expect(sounds.enabled).toBe(false);
    const before = audio.started().length;
    sounds.play('start');
    await settle();
    expect(audio.started().length).toBe(before);
  });
});
