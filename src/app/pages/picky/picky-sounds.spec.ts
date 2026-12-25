import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { fakeAudio, SPEC_TUNE, type FakeAudio } from '../../core/audio/fake-audio';
import { GameMusic } from '../../shared/game-music';
import { PICKY_MUSIC } from './picky-music';
import { type PickySound, PickySounds } from './picky-sounds';

const SOUNDS: Readonly<Record<PickySound, true>> = {
  start: true,
  take: true,
  fly: true,
  yum: true,
  bah: true,
  clear: true,
  right: true,
  miss: true,
  help: true,
  rumble: true,
  tick: true,
  party: true,
  hello: true,
  best: true,
  album: true,
};
const settle = () => new Promise((resolve) => setTimeout(resolve));

describe('the sounds of The Picky Monsters', () => {
  let audio: FakeAudio;
  beforeEach(() => {
    localStorage.clear();
    audio = fakeAudio();
    vi.stubGlobal('AudioContext', audio.AudioContext);
    TestBed.configureTestingModule({ providers: [GameMusic, PickySounds] });
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.unstubAllGlobals();
  });

  it.each([
    ['game', PICKY_MUSIC],
    ['spec', SPEC_TUNE],
  ] as const)('play in the key of the %s tune', async (_, tune) => {
    TestBed.inject(GameMusic).play(tune, 0);
    const sounds = TestBed.inject(PickySounds);
    for (const kind of Object.keys(SOUNDS) as PickySound[])
      for (const level of [0, 1, 6, 100]) {
        const before = audio.started().length;
        expect(() => sounds.play(kind, level), kind).not.toThrow();
        await settle();
        expect(audio.started().length, kind).toBeGreaterThan(before);
      }
  });
});
