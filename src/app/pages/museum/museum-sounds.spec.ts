import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { fakeAudio, SPEC_TUNE, type FakeAudio } from '../../core/audio/fake-audio';
import { GameMusic } from '../../shared/game-music';
import { MUSEUM_MUSIC } from './museum-music';
import { type MuseumSound, MuseumSounds } from './museum-sounds';

const SOUNDS: Readonly<Record<MuseumSound, true>> = {
  start: true,
  nothing: true,
  lift: true,
  swap: true,
  look: true,
  doors: true,
  miss: true,
  right: true,
  bright: true,
  next: true,
  help: true,
  tick: true,
  sun: true,
  party: true,
  hello: true,
  best: true,
  bone: true,
};
const settle = () => new Promise((resolve) => setTimeout(resolve));

describe('the sounds of The Time Museum', () => {
  let audio: FakeAudio;
  beforeEach(() => {
    localStorage.clear();
    audio = fakeAudio();
    vi.stubGlobal('AudioContext', audio.AudioContext);
    TestBed.configureTestingModule({ providers: [GameMusic, MuseumSounds] });
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.unstubAllGlobals();
  });

  it.each([
    ['game', MUSEUM_MUSIC],
    ['spec', SPEC_TUNE],
  ] as const)('play in the key of the %s tune', async (_, tune) => {
    TestBed.inject(GameMusic).play(tune, 0);
    const sounds = TestBed.inject(MuseumSounds);
    for (const kind of Object.keys(SOUNDS) as MuseumSound[])
      for (const level of [0, 1, 6, 100]) {
        const before = audio.started().length;
        expect(() => sounds.play(kind, level), kind).not.toThrow();
        await settle();
        expect(audio.started().length, kind).toBeGreaterThan(before);
      }
  });
});
