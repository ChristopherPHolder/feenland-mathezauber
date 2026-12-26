import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { fakeAudio, SPEC_TUNE, type FakeAudio } from '../../core/audio/fake-audio';
import { GameMusic } from '../../shared/game-music';
import { PAINT_MUSIC } from './paint-music';
import { type PaintSound, PaintSounds } from './paint-sounds';

const SOUNDS: Readonly<Record<PaintSound, true>> = {
  start: true,
  nothing: true,
  stand: true,
  roll: true,
  turn: true,
  build: true,
  back: true,
  wash: true,
  fill: true,
  stuck: true,
  right: true,
  bright: true,
  next: true,
  help: true,
  tick: true,
  rain: true,
  party: true,
  pot: true,
  best: true,
  signs: true,
};
const settle = () => new Promise((resolve) => setTimeout(resolve));

describe('the sounds of Wet Paint!', () => {
  let audio: FakeAudio;
  beforeEach(() => {
    localStorage.clear();
    audio = fakeAudio();
    vi.stubGlobal('AudioContext', audio.AudioContext);
    TestBed.configureTestingModule({ providers: [GameMusic, PaintSounds] });
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.unstubAllGlobals();
  });

  it.each([
    ['game', PAINT_MUSIC],
    ['spec', SPEC_TUNE],
  ] as const)('play in the key of the %s tune', async (_, tune) => {
    TestBed.inject(GameMusic).play(tune, 0);
    const sounds = TestBed.inject(PaintSounds);
    for (const kind of Object.keys(SOUNDS) as PaintSound[])
      for (const level of [0, 1, 6, 100]) {
        const before = audio.started().length;
        expect(() => sounds.play(kind, level), kind).not.toThrow();
        await settle();
        expect(audio.started().length, kind).toBeGreaterThan(before);
      }
  });
});
