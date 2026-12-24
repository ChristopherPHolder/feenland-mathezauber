import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { fakeAudio, SPEC_TUNE, type FakeAudio } from '../../core/audio/fake-audio';
import { GameMusic } from '../../shared/game-music';
import { FairSounds, type FairSound } from './fair-sounds';
import { KINDS, LOOKS } from './fair-things';
import { FAIR_MUSIC } from './fair-music';

const SOUNDS: readonly FairSound[] = [
  'start',
  'tap',
  'put',
  'miss',
  'shelve',
  'twin',
  'served',
  'finale',
  'spin',
  'roll',
  'tick',
  'out',
  'best',
  'light',
];
const settle = () => new Promise((resolve) => setTimeout(resolve));

describe('the sounds of the fair', () => {
  let audio: FakeAudio;
  beforeEach(() => {
    localStorage.clear();
    audio = fakeAudio();
    vi.stubGlobal('AudioContext', audio.AudioContext);
    TestBed.configureTestingModule({ providers: [GameMusic, FairSounds] });
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.unstubAllGlobals();
  });

  it.each([
    ['game', FAIR_MUSIC],
    ['spec', SPEC_TUNE],
  ] as const)('play in the key of the %s tune', async (_, tune) => {
    TestBed.inject(GameMusic).play(tune, 0);
    const sounds = TestBed.inject(FairSounds);
    for (const kind of SOUNDS)
      for (const level of [0, 1, 12]) {
        const before = audio.started().length;
        expect(() => sounds.play(kind, level), kind).not.toThrow();
        await settle();
        expect(audio.started().length, kind).toBeGreaterThan(before);
      }
    for (const kind of KINDS) {
      const before = audio.started().length;
      sounds.drawn(kind);
      await settle();
      expect(audio.started().length).toBeGreaterThan(before);
    }
  });

  it('gives every colour a note of its own', () => {
    expect(new Set(KINDS.map((kind) => LOOKS[kind].note)).size).toBe(KINDS.length);
  });
});
