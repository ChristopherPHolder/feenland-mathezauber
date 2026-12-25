import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { fakeAudio, SPEC_TUNE, type FakeAudio } from '../../core/audio/fake-audio';
import { GameMusic } from '../../shared/game-music';
import { DIVE_MUSIC } from './dive-music';
import { DiveSounds, type DiveSound } from './dive-sounds';

const SOUNDS: Readonly<Record<DiveSound, true>> = {
  start: true,
  step: true,
  pump: true,
  place: true,
  miss: true,
  dive: true,
  found: true,
  finale: true,
  tick: true,
  out: true,
  best: true,
  album: true,
};
const settle = () => new Promise((resolve) => setTimeout(resolve));

describe('the sounds of the dive', () => {
  let audio: FakeAudio;
  beforeEach(() => {
    localStorage.clear();
    audio = fakeAudio();
    vi.stubGlobal('AudioContext', audio.AudioContext);
    TestBed.configureTestingModule({ providers: [GameMusic, DiveSounds] });
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.unstubAllGlobals();
  });

  it.each([
    ['game', DIVE_MUSIC],
    ['spec', SPEC_TUNE],
  ] as const)('play in the key of the %s tune', async (_, tune) => {
    TestBed.inject(GameMusic).play(tune, 0);
    const sounds = TestBed.inject(DiveSounds);
    for (const kind of Object.keys(SOUNDS) as DiveSound[])
      for (const level of [0, 1, 13, 25]) {
        const before = audio.started().length;
        expect(() => sounds.play(kind, level), kind).not.toThrow();
        await settle();
        expect(audio.started().length, kind).toBeGreaterThan(before);
      }
  });
});
