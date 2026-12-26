import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { fakeAudio, SPEC_TUNE, type FakeAudio } from '../../core/audio/fake-audio';
import { GameMusic } from '../../shared/game-music';
import { WILD_MUSIC } from './wild-music';
import { type WildSound, WildSounds } from './wild-sounds';

const SOUNDS: Readonly<Record<WildSound, true>> = {
  start: true,
  more: true,
  less: true,
  nothing: true,
  morning: true,
  munch: true,
  hungry: true,
  gone: true,
  buzz: true,
  away: true,
  snooze: true,
  guest: true,
  found: true,
  miss: true,
  right: true,
  dry: true,
  rain: true,
  next: true,
  help: true,
  tick: true,
  party: true,
  hello: true,
  best: true,
  photo: true,
};
const settle = () => new Promise((resolve) => setTimeout(resolve));

describe('the sounds of The Little Wilderness', () => {
  let audio: FakeAudio;
  beforeEach(() => {
    localStorage.clear();
    audio = fakeAudio();
    vi.stubGlobal('AudioContext', audio.AudioContext);
    TestBed.configureTestingModule({ providers: [GameMusic, WildSounds] });
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.unstubAllGlobals();
  });

  it.each([
    ['game', WILD_MUSIC],
    ['spec', SPEC_TUNE],
  ] as const)('play in the key of the %s tune', async (_, tune) => {
    TestBed.inject(GameMusic).play(tune, 0);
    const sounds = TestBed.inject(WildSounds);
    for (const kind of Object.keys(SOUNDS) as WildSound[])
      for (const level of [0, 1, 6, 100]) {
        const before = audio.started().length;
        expect(() => sounds.play(kind, level), kind).not.toThrow();
        await settle();
        expect(audio.started().length, kind).toBeGreaterThan(before);
      }
  });
});
