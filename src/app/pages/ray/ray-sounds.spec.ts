import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { fakeAudio, SPEC_TUNE, type FakeAudio } from '../../core/audio/fake-audio';
import { GameMusic } from '../../shared/game-music';
import { RAY_MUSIC } from './ray-music';
import { type RaySound, RaySounds } from './ray-sounds';

const SOUNDS: Readonly<Record<RaySound, true>> = {
  start: true,
  nothing: true,
  turn: true,
  put: true,
  take: true,
  slide: true,
  stone: true,
  open: true,
  wake: true,
  bat: true,
  sleeps: true,
  wrong: true,
  right: true,
  bright: true,
  next: true,
  help: true,
  tick: true,
  moon: true,
  party: true,
  pet: true,
  best: true,
  signs: true,
};
const settle = () => new Promise((resolve) => setTimeout(resolve));

describe('the sounds of The Sunbeam Palace', () => {
  let audio: FakeAudio;
  beforeEach(() => {
    localStorage.clear();
    audio = fakeAudio();
    vi.stubGlobal('AudioContext', audio.AudioContext);
    TestBed.configureTestingModule({ providers: [GameMusic, RaySounds] });
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.unstubAllGlobals();
  });

  it.each([
    ['game', RAY_MUSIC],
    ['spec', SPEC_TUNE],
  ] as const)('play in the key of the %s tune', async (_, tune) => {
    TestBed.inject(GameMusic).play(tune, 0);
    const sounds = TestBed.inject(RaySounds);
    for (const kind of Object.keys(SOUNDS) as RaySound[])
      for (const level of [0, 1, 6, 100]) {
        const before = audio.started().length;
        expect(() => sounds.play(kind, level), kind).not.toThrow();
        await settle();
        expect(audio.started().length, kind).toBeGreaterThan(before);
      }
  });
});
