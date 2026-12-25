import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { fakeAudio, SPEC_TUNE, type FakeAudio } from '../../core/audio/fake-audio';
import { GameMusic } from '../../shared/game-music';
import { PLANETS_MUSIC } from './planets-music';
import { type PlanetsSound, PlanetsSounds } from './planets-sounds';

const SOUNDS: Readonly<Record<PlanetsSound, true>> = {
  start: true,
  zip: true,
  take: true,
  hello: true,
  hot: true,
  cold: true,
  big: true,
  small: true,
  fits: true,
  launch: true,
  landed: true,
  empty: true,
  tanker: true,
  knock: true,
  map: true,
  tick: true,
  done: true,
  party: true,
  best: true,
  album: true,
};
const settle = () => new Promise((resolve) => setTimeout(resolve));

describe('the sounds of The Runaway Planets', () => {
  let audio: FakeAudio;
  beforeEach(() => {
    localStorage.clear();
    audio = fakeAudio();
    vi.stubGlobal('AudioContext', audio.AudioContext);
    TestBed.configureTestingModule({ providers: [GameMusic, PlanetsSounds] });
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.unstubAllGlobals();
  });

  it.each([
    ['game', PLANETS_MUSIC],
    ['spec', SPEC_TUNE],
  ] as const)('play in the key of the %s tune', async (_, tune) => {
    TestBed.inject(GameMusic).play(tune, 0);
    const sounds = TestBed.inject(PlanetsSounds);
    for (const kind of Object.keys(SOUNDS) as PlanetsSound[])
      for (const level of [0, 1, 6, 100]) {
        const before = audio.started().length;
        expect(() => sounds.play(kind, level), kind).not.toThrow();
        await settle();
        expect(audio.started().length, kind).toBeGreaterThan(before);
      }
  });
});
