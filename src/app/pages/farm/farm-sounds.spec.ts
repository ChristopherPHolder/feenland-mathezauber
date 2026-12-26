import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { fakeAudio, SPEC_TUNE, type FakeAudio } from '../../core/audio/fake-audio';
import { GameMusic } from '../../shared/game-music';
import { FARM_MUSIC } from './farm-music';
import { type FarmSound, FarmSounds } from './farm-sounds';

const SOUNDS: Readonly<Record<FarmSound, true>> = {
  start: true,
  no: true,
  hen: true,
  goose: true,
  cow: true,
  sheep: true,
  chick: true,
  pullet: true,
  fence: true,
  night: true,
  gives: true,
  morning: true,
  truck: true,
  clean: true,
  fox: true,
  next: true,
  back: true,
  lamp: true,
  tick: true,
  sunset: true,
  party: true,
  lost: true,
  best: true,
  album: true,
};
const settle = () => new Promise((resolve) => setTimeout(resolve));

describe('the sounds of The Growing Farm', () => {
  let audio: FakeAudio;
  beforeEach(() => {
    localStorage.clear();
    audio = fakeAudio();
    vi.stubGlobal('AudioContext', audio.AudioContext);
    TestBed.configureTestingModule({ providers: [GameMusic, FarmSounds] });
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.unstubAllGlobals();
  });

  it.each([
    ['game', FARM_MUSIC],
    ['spec', SPEC_TUNE],
  ] as const)('play in the key of the %s tune', async (_, tune) => {
    TestBed.inject(GameMusic).play(tune, 0);
    const sounds = TestBed.inject(FarmSounds);
    for (const kind of Object.keys(SOUNDS) as FarmSound[])
      for (const level of [0, 1, 6, 100]) {
        const before = audio.started().length;
        expect(() => sounds.play(kind, level), kind).not.toThrow();
        await settle();
        expect(audio.started().length, kind).toBeGreaterThan(before);
      }
  });
});
