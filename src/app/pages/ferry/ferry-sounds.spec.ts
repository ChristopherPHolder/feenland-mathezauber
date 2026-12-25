import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { fakeAudio, SPEC_TUNE, type FakeAudio } from '../../core/audio/fake-audio';
import { GameMusic } from '../../shared/game-music';
import { FERRY_MUSIC } from './ferry-music';
import { FerrySounds, type FerrySound } from './ferry-sounds';

const SOUNDS: Readonly<Record<FerrySound, true>> = {
  start: true,
  tap: true,
  send: true,
  back: true,
  lineup: true,
  miss: true,
  sail: true,
  home: true,
  finale: true,
  tick: true,
  ebb: true,
  best: true,
  album: true,
};
const settle = () => new Promise((resolve) => setTimeout(resolve));

describe('the sounds of the harbour', () => {
  let audio: FakeAudio;
  beforeEach(() => {
    localStorage.clear();
    audio = fakeAudio();
    vi.stubGlobal('AudioContext', audio.AudioContext);
    TestBed.configureTestingModule({ providers: [GameMusic, FerrySounds] });
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.unstubAllGlobals();
  });

  it.each([
    ['game', FERRY_MUSIC],
    ['spec', SPEC_TUNE],
  ] as const)('play in the key of the %s tune', async (_, tune) => {
    TestBed.inject(GameMusic).play(tune, 0);
    const sounds = TestBed.inject(FerrySounds);
    for (const kind of Object.keys(SOUNDS) as FerrySound[])
      for (const level of [0, 1, 25]) {
        const before = audio.started().length;
        expect(() => sounds.play(kind, level), kind).not.toThrow();
        await settle();
        expect(audio.started().length, kind).toBeGreaterThan(before);
      }
  });
});
