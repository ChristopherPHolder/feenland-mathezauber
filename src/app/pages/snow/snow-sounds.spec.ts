import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { fakeAudio, SPEC_TUNE, type FakeAudio } from '../../core/audio/fake-audio';
import { GameMusic } from '../../shared/game-music';
import { SNOW_MUSIC } from './snow-music';
import { type SnowSound, SnowSounds } from './snow-sounds';

const SOUNDS: Readonly<Record<SnowSound, true>> = {
  start: true,
  pad: true,
  run: true,
  dig: true,
  found: true,
  part: true,
  empty: true,
  nose: true,
  tin: true,
  knock: true,
  peg: true,
  whistle: true,
  storm: true,
  tick: true,
  done: true,
  party: true,
  hello: true,
  best: true,
  album: true,
};
const settle = () => new Promise((resolve) => setTimeout(resolve));

describe('the sounds of Snow Dogs', () => {
  let audio: FakeAudio;
  beforeEach(() => {
    localStorage.clear();
    audio = fakeAudio();
    vi.stubGlobal('AudioContext', audio.AudioContext);
    TestBed.configureTestingModule({ providers: [GameMusic, SnowSounds] });
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.unstubAllGlobals();
  });

  it.each([
    ['game', SNOW_MUSIC],
    ['spec', SPEC_TUNE],
  ] as const)('play in the key of the %s tune', async (_, tune) => {
    TestBed.inject(GameMusic).play(tune, 0);
    const sounds = TestBed.inject(SnowSounds);
    for (const kind of Object.keys(SOUNDS) as SnowSound[])
      for (const level of [0, 1, 6, 100]) {
        const before = audio.started().length;
        expect(() => sounds.play(kind, level), kind).not.toThrow();
        await settle();
        expect(audio.started().length, kind).toBeGreaterThan(before);
      }
  });
});
