import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { fakeAudio, SPEC_TUNE, type FakeAudio } from '../../core/audio/fake-audio';
import { GameMusic } from '../../shared/game-music';
import { JAM_MUSIC } from './jam-music';
import { type JamSound, JamSounds } from './jam-sounds';

const SOUNDS: Readonly<Record<JamSound, true>> = {
  start: true,
  grab: true,
  crawl: true,
  bump: true,
  undo: true,
  lamp: true,
  eat: true,
  free: true,
  cocoon: true,
  clean: true,
  tick: true,
  snail: true,
  hatch: true,
  best: true,
  album: true,
};
const settle = () => new Promise((resolve) => setTimeout(resolve));

describe('the sounds of Caterpillar Jam', () => {
  let audio: FakeAudio;
  beforeEach(() => {
    localStorage.clear();
    audio = fakeAudio();
    vi.stubGlobal('AudioContext', audio.AudioContext);
    TestBed.configureTestingModule({ providers: [GameMusic, JamSounds] });
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.unstubAllGlobals();
  });

  it.each([
    ['game', JAM_MUSIC],
    ['spec', SPEC_TUNE],
  ] as const)('play in the key of the %s tune', async (_, tune) => {
    TestBed.inject(GameMusic).play(tune, 0);
    const sounds = TestBed.inject(JamSounds);
    for (const kind of Object.keys(SOUNDS) as JamSound[])
      for (const level of [0, 1, 5, 24]) {
        const before = audio.started().length;
        expect(() => sounds.play(kind, level), kind).not.toThrow();
        await settle();
        expect(audio.started().length, kind).toBeGreaterThan(before);
      }
  });
});
