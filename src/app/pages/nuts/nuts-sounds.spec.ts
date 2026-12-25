import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { fakeAudio, SPEC_TUNE, type FakeAudio } from '../../core/audio/fake-audio';
import { GameMusic } from '../../shared/game-music';
import { NUTS_MUSIC } from './nuts-music';
import { type NutsSound, NutsSounds } from './nuts-sounds';

const SOUNDS: Readonly<Record<NutsSound, true>> = {
  start: true,
  hop: true,
  pick: true,
  put: true,
  tip: true,
  take: true,
  knock: true,
  flap: true,
  roll: true,
  switch: true,
  land: true,
  miss: true,
  help: true,
  wind: true,
  tick: true,
  done: true,
  party: true,
  hello: true,
  best: true,
  album: true,
};
const settle = () => new Promise((resolve) => setTimeout(resolve));

describe('the sounds of The Nut Machine', () => {
  let audio: FakeAudio;
  beforeEach(() => {
    localStorage.clear();
    audio = fakeAudio();
    vi.stubGlobal('AudioContext', audio.AudioContext);
    TestBed.configureTestingModule({ providers: [GameMusic, NutsSounds] });
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.unstubAllGlobals();
  });

  it.each([
    ['game', NUTS_MUSIC],
    ['spec', SPEC_TUNE],
  ] as const)('play in the key of the %s tune', async (_, tune) => {
    TestBed.inject(GameMusic).play(tune, 0);
    const sounds = TestBed.inject(NutsSounds);
    for (const kind of Object.keys(SOUNDS) as NutsSound[])
      for (const level of [0, 1, 6, 100]) {
        const before = audio.started().length;
        expect(() => sounds.play(kind, level), kind).not.toThrow();
        await settle();
        expect(audio.started().length, kind).toBeGreaterThan(before);
      }
  });
});
