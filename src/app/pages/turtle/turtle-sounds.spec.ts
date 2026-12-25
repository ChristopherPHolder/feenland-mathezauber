import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { fakeAudio, SPEC_TUNE, type FakeAudio } from '../../core/audio/fake-audio';
import { GameMusic } from '../../shared/game-music';
import { TURTLE_MUSIC } from './turtle-music';
import { TurtleSounds, type TurtleSound } from './turtle-sounds';

const SOUNDS: Readonly<Record<TurtleSound, true>> = {
  start: true,
  pick: true,
  move: true,
  turn: true,
  lay: true,
  hop: true,
  rival: true,
  harvest: true,
  miss: true,
  right: true,
  walk: true,
  tick: true,
  gull: true,
  best: true,
  album: true,
};
const settle = () => new Promise((resolve) => setTimeout(resolve));

describe('the sounds of Turtle Land', () => {
  let audio: FakeAudio;
  beforeEach(() => {
    localStorage.clear();
    audio = fakeAudio();
    vi.stubGlobal('AudioContext', audio.AudioContext);
    TestBed.configureTestingModule({ providers: [GameMusic, TurtleSounds] });
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.unstubAllGlobals();
  });

  it.each([
    ['game', TURTLE_MUSIC],
    ['spec', SPEC_TUNE],
  ] as const)('play in the key of the %s tune', async (_, tune) => {
    TestBed.inject(GameMusic).play(tune, 0);
    const sounds = TestBed.inject(TurtleSounds);
    for (const kind of Object.keys(SOUNDS) as TurtleSound[])
      for (const level of [0, 1, 5, 24]) {
        const before = audio.started().length;
        expect(() => sounds.play(kind, level), kind).not.toThrow();
        await settle();
        expect(audio.started().length, kind).toBeGreaterThan(before);
      }
  });
});
