import { createEnvironmentInjector, EnvironmentInjector } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { fakeAudio, type FakeAudio } from '../../core/audio/fake-audio';
import { PlaytestStore } from '../../core/playtest-store';
import { GameMusic } from '../../shared/game-music';
import { ScalesSounds, type ScalesSound } from './scales-sounds';

const KINDS: readonly ScalesSound[] = [
  'start',
  'clunk',
  'lift',
  'creak',
  'level',
  'glug',
  'splash',
  'oops',
  'tick',
  'bubble',
  'trumpet',
  'feast',
  'best',
  'dish',
];

/** Lets the engine's `ready()` resolve and the sound get scheduled. */
const settle = () => new Promise((resolve) => setTimeout(resolve));

describe('the kitchen sounds', () => {
  let audio: FakeAudio;
  beforeEach(() => {
    localStorage.clear();
    audio = fakeAudio();
    vi.stubGlobal('AudioContext', audio.AudioContext);
    TestBed.configureTestingModule({ providers: [GameMusic, ScalesSounds] });
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.unstubAllGlobals();
  });

  it('plays every sound on the one shared context', async () => {
    const sounds = TestBed.inject(ScalesSounds);
    for (const kind of KINDS) {
      const before = audio.started().length;
      sounds.play(kind, 3);
      await settle();
      expect(audio.started().length, kind).toBeGreaterThan(before);
    }
    expect(audio.contexts).toHaveLength(1);
  });

  it('climbs the level chime with the streak', async () => {
    const sounds = TestBed.inject(ScalesSounds);
    sounds.play('level', 0);
    await settle();
    const count = audio.frequencies().length;
    sounds.play('level', 4);
    await settle();
    // The first note of each chime is the kalimba's.
    expect(audio.frequencies()[count]).toBeGreaterThan(audio.frequencies()[0]);
  });

  it('lines a sound up after a delay on the audio clock', async () => {
    TestBed.inject(ScalesSounds).play('best', 0, 2);
    await settle();
    const now = audio.contexts[0].currentTime;
    expect(Math.min(...audio.started().map((start) => start.time))).toBeGreaterThanOrEqual(now + 2);
  });

  it('stays quiet with the effects off, and the sound button switches music and effects', async () => {
    const store = TestBed.inject(PlaytestStore);
    const sounds = TestBed.inject(ScalesSounds);
    sounds.toggle();
    expect(store.audio()).toMatchObject({ music: false, effects: false });
    expect(sounds.enabled).toBe(false);
    sounds.play('splash');
    await settle();
    expect(audio.started()).toHaveLength(0);
    sounds.toggle();
    expect(sounds.enabled).toBe(true);
  });

  it('never closes the shared context when the game is left', async () => {
    const game = createEnvironmentInjector(
      [GameMusic, ScalesSounds],
      TestBed.inject(EnvironmentInjector),
    );
    game.get(ScalesSounds).play('splash');
    await settle();
    game.destroy();
    expect(audio.contexts[0].state).toBe('running');
    const after = audio.started().length;
    TestBed.inject(ScalesSounds).play('splash');
    await settle();
    expect(audio.started().length).toBeGreaterThan(after);
  });
});
