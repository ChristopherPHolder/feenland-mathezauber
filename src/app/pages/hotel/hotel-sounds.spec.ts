import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { fakeAudio, SPEC_TUNE, type FakeAudio } from '../../core/audio/fake-audio';
import { GameMusic } from '../../shared/game-music';
import { HOTEL_MUSIC } from './hotel-music';
import { type HotelSound, HotelSounds } from './hotel-sounds';

const SOUNDS: Readonly<Record<HotelSound, true>> = {
  start: true,
  nothing: true,
  lift: true,
  put: true,
  back: true,
  full: true,
  bell: true,
  line: true,
  question: true,
  miss: true,
  right: true,
  bright: true,
  next: true,
  help: true,
  tick: true,
  midnight: true,
  party: true,
  hello: true,
  best: true,
  signs: true,
};
const settle = () => new Promise((resolve) => setTimeout(resolve));

describe('the sounds of The Ghost Hotel', () => {
  let audio: FakeAudio;
  beforeEach(() => {
    localStorage.clear();
    audio = fakeAudio();
    vi.stubGlobal('AudioContext', audio.AudioContext);
    TestBed.configureTestingModule({ providers: [GameMusic, HotelSounds] });
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.unstubAllGlobals();
  });

  it.each([
    ['game', HOTEL_MUSIC],
    ['spec', SPEC_TUNE],
  ] as const)('play in the key of the %s tune', async (_, tune) => {
    TestBed.inject(GameMusic).play(tune, 0);
    const sounds = TestBed.inject(HotelSounds);
    for (const kind of Object.keys(SOUNDS) as HotelSound[])
      for (const level of [0, 1, 6, 100]) {
        const before = audio.started().length;
        expect(() => sounds.play(kind, level), kind).not.toThrow();
        await settle();
        expect(audio.started().length, kind).toBeGreaterThan(before);
      }
  });
});
