import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { fakeAudio, SPEC_TUNE, type FakeAudio } from '../../core/audio/fake-audio';
import { GameMusic } from '../../shared/game-music';
import { VOLT_MUSIC } from './volt-music';
import { type VoltSound, VoltSounds } from './volt-sounds';

const SOUNDS: Readonly<Record<VoltSound, true>> = {
  start: true,
  nothing: true,
  pick: true,
  clip: true,
  unclip: true,
  click: true,
  mark: true,
  power: true,
  found: true,
  miss: true,
  hiss: true,
  wakes: true,
  right: true,
  bright: true,
  next: true,
  help: true,
  tick: true,
  puff: true,
  party: true,
  hello: true,
  best: true,
  lamp: true,
};
const settle = () => new Promise((resolve) => setTimeout(resolve));

describe('the sounds of The Dark Doll’s House', () => {
  let audio: FakeAudio;
  beforeEach(() => {
    localStorage.clear();
    audio = fakeAudio();
    vi.stubGlobal('AudioContext', audio.AudioContext);
    TestBed.configureTestingModule({ providers: [GameMusic, VoltSounds] });
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.unstubAllGlobals();
  });

  it.each([
    ['game', VOLT_MUSIC],
    ['spec', SPEC_TUNE],
  ] as const)('play in the key of the %s tune', async (_, tune) => {
    TestBed.inject(GameMusic).play(tune, 0);
    const sounds = TestBed.inject(VoltSounds);
    for (const kind of Object.keys(SOUNDS) as VoltSound[])
      for (const level of [0, 1, 6, 100]) {
        const before = audio.started().length;
        expect(() => sounds.play(kind, level), kind).not.toThrow();
        await settle();
        expect(audio.started().length, kind).toBeGreaterThan(before);
      }
  });
});
