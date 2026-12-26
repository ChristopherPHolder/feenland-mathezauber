import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { fakeAudio, SPEC_TUNE, type FakeAudio } from '../../core/audio/fake-audio';
import { GameMusic } from '../../shared/game-music';
import { COG_MUSIC } from './cog-music';
import { type CogSound, CogSounds } from './cog-sounds';

const SOUNDS: Readonly<Record<CogSound, true>> = {
  start: true,
  nothing: true,
  hold: true,
  put: true,
  take: true,
  go: true,
  stuck: true,
  wrong: true,
  right: true,
  bright: true,
  next: true,
  help: true,
  tick: true,
  dark: true,
  party: true,
  thing: true,
  best: true,
  found: true,
};
const settle = () => new Promise((resolve) => setTimeout(resolve));

describe('the sounds of The Music Box', () => {
  let audio: FakeAudio;
  beforeEach(() => {
    localStorage.clear();
    audio = fakeAudio();
    vi.stubGlobal('AudioContext', audio.AudioContext);
    TestBed.configureTestingModule({ providers: [GameMusic, CogSounds] });
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.unstubAllGlobals();
  });

  it.each([
    ['game', COG_MUSIC],
    ['spec', SPEC_TUNE],
  ] as const)('play in the key of the %s tune', async (_, tune) => {
    TestBed.inject(GameMusic).play(tune, 0);
    const sounds = TestBed.inject(CogSounds);
    for (const kind of Object.keys(SOUNDS) as CogSound[])
      for (const level of [0, 1, 6, 100]) {
        const before = audio.started().length;
        expect(() => sounds.play(kind, level), kind).not.toThrow();
        await settle();
        expect(audio.started().length, kind).toBeGreaterThan(before);
      }
  });
});
