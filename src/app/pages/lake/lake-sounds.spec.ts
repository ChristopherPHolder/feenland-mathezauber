import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { fakeAudio, SPEC_TUNE, type FakeAudio } from '../../core/audio/fake-audio';
import { GameMusic } from '../../shared/game-music';
import { LAKE_MUSIC } from './lake-music';
import { LakeSounds, type LakeSound } from './lake-sounds';

const SOUNDS: Readonly<Record<LakeSound, true>> = {
  start: true,
  tap: true,
  hop: true,
  sun: true,
  moon: true,
  slip: true,
  wind: true,
  row: true,
  lost: true,
  tie: true,
  tick: true,
  out: true,
  light: true,
};
const settle = () => new Promise((resolve) => setTimeout(resolve));

describe('the sounds of the lake', () => {
  let audio: FakeAudio;
  beforeEach(() => {
    localStorage.clear();
    audio = fakeAudio();
    vi.stubGlobal('AudioContext', audio.AudioContext);
    TestBed.configureTestingModule({ providers: [GameMusic, LakeSounds] });
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.unstubAllGlobals();
  });

  it.each([
    ['game', LAKE_MUSIC],
    ['spec', SPEC_TUNE],
  ] as const)('play in the key of the %s tune', async (_, tune) => {
    TestBed.inject(GameMusic).play(tune, 0);
    const sounds = TestBed.inject(LakeSounds);
    for (const kind of Object.keys(SOUNDS) as LakeSound[])
      for (const level of [1, 3, 25]) {
        const before = audio.started().length;
        expect(() => sounds.play(kind, level), kind).not.toThrow();
        await settle();
        expect(audio.started().length, kind).toBeGreaterThan(before);
      }
  });
});
