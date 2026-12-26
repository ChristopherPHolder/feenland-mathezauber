import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { fakeAudio, SPEC_TUNE, type FakeAudio } from '../../core/audio/fake-audio';
import { GameMusic } from '../../shared/game-music';
import { TUB_MUSIC } from './tub-music';
import { type TubSound, TubSounds } from './tub-sounds';

const SOUNDS: Readonly<Record<TubSound, true>> = {
  start: true,
  nothing: true,
  hold: true,
  go: true,
  take: true,
  splash: true,
  sinks: true,
  sits: true,
  tips: true,
  wrong: true,
  right: true,
  bright: true,
  next: true,
  help: true,
  tick: true,
  shark: true,
  party: true,
  thing: true,
  best: true,
  found: true,
};
const settle = () => new Promise((resolve) => setTimeout(resolve));

describe('the sounds of The Bathtub Harbour', () => {
  let audio: FakeAudio;
  beforeEach(() => {
    localStorage.clear();
    audio = fakeAudio();
    vi.stubGlobal('AudioContext', audio.AudioContext);
    TestBed.configureTestingModule({ providers: [GameMusic, TubSounds] });
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.unstubAllGlobals();
  });

  it.each([
    ['game', TUB_MUSIC],
    ['spec', SPEC_TUNE],
  ] as const)('play in the key of the %s tune', async (_, tune) => {
    TestBed.inject(GameMusic).play(tune, 0);
    const sounds = TestBed.inject(TubSounds);
    for (const kind of Object.keys(SOUNDS) as TubSound[])
      for (const level of [0, 1, 6, 100]) {
        const before = audio.started().length;
        expect(() => sounds.play(kind, level), kind).not.toThrow();
        await settle();
        expect(audio.started().length, kind).toBeGreaterThan(before);
      }
  });
});
