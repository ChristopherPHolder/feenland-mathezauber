import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { fakeAudio, SPEC_TUNE, type FakeAudio } from '../../core/audio/fake-audio';
import { GameMusic } from '../../shared/game-music';
import { PASTURE_MUSIC } from './pasture-music';
import { PastureSounds, type PastureSound } from './pasture-sounds';

const SOUNDS: Readonly<Record<PastureSound, true>> = {
  start: true,
  tap: true,
  lay: true,
  lift: true,
  roll: true,
  knock: true,
  pull: true,
  empty: true,
  miss: true,
  home: true,
  finale: true,
  tick: true,
  dusk: true,
  best: true,
  meadow: true,
  hello: true,
  night: true,
  morning: true,
};
const settle = () => new Promise((resolve) => setTimeout(resolve));

describe('the sounds of the pasture', () => {
  let audio: FakeAudio;
  beforeEach(() => {
    localStorage.clear();
    audio = fakeAudio();
    vi.stubGlobal('AudioContext', audio.AudioContext);
    TestBed.configureTestingModule({ providers: [GameMusic, PastureSounds] });
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.unstubAllGlobals();
  });

  it.each([
    ['game', PASTURE_MUSIC],
    ['spec', SPEC_TUNE],
  ] as const)('play in the key of the %s tune', async (_, tune) => {
    TestBed.inject(GameMusic).play(tune, 0);
    const sounds = TestBed.inject(PastureSounds);
    for (const kind of Object.keys(SOUNDS) as PastureSound[])
      for (const level of [0, 1, 25]) {
        const before = audio.started().length;
        expect(() => sounds.play(kind, level), kind).not.toThrow();
        await settle();
        expect(audio.started().length, kind).toBeGreaterThan(before);
      }
  });
});
