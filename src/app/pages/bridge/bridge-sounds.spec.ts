import { createEnvironmentInjector, EnvironmentInjector } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { fakeAudio, SPEC_TUNE, type FakeAudio } from '../../core/audio/fake-audio';
import { PlaytestStore } from '../../core/playtest-store';
import { GameMusic } from '../../shared/game-music';
import { BridgeSounds, type BridgeSound } from './bridge-sounds';

const KINDS: readonly BridgeSound[] = [
  'start',
  'slide',
  'gnaw',
  'crack',
  'toss',
  'fit',
  'splash',
  'knock',
  'oops',
  'patter',
  'golden',
  'tick',
  'rain',
  'finale',
  'best',
  'lantern',
];

/** Lets the engine's `ready()` resolve and the sound get scheduled. */
const settle = () => new Promise((resolve) => setTimeout(resolve));

describe('the river sounds', () => {
  let audio: FakeAudio;
  beforeEach(() => {
    localStorage.clear();
    audio = fakeAudio();
    vi.stubGlobal('AudioContext', audio.AudioContext);
    TestBed.configureTestingModule({ providers: [GameMusic, BridgeSounds] });
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.unstubAllGlobals();
  });

  it('plays every sound on the one shared context', async () => {
    const sounds = TestBed.inject(BridgeSounds);
    for (const kind of KINDS) {
      const before = audio.started().length;
      expect(() => sounds.play(kind, 3), kind).not.toThrow();
      await settle();
      expect(audio.started().length, kind).toBeGreaterThan(before);
    }
    expect(audio.contexts).toHaveLength(1);
  });

  it('plays in a minor key too, and at the ends of every level', async () => {
    const music = TestBed.inject(GameMusic);
    music.play(SPEC_TUNE, 0);
    const sounds = TestBed.inject(BridgeSounds);
    for (const kind of KINDS) {
      for (const level of [0, 1, 20]) {
        const before = audio.started().length;
        sounds.play(kind, level);
        await settle();
        expect(audio.started().length, `${kind} at ${level}`).toBeGreaterThan(before);
      }
    }
  });

  it('ticks the cut mark higher the further along the ruler it is', async () => {
    const sounds = TestBed.inject(BridgeSounds);
    sounds.play('slide', 0);
    await settle();
    const low = audio.frequencies()[0];
    const count = audio.frequencies().length;
    sounds.play('slide', 1);
    await settle();
    expect(audio.frequencies()[count]).toBeGreaterThan(low);
    // A step past the ruler's end is no higher than its end.
    const end = audio.frequencies().length;
    sounds.play('slide', 4);
    await settle();
    expect(audio.frequencies()[end]).toBe(audio.frequencies()[count]);
  });

  it('climbs the fit chime with the streak', async () => {
    const sounds = TestBed.inject(BridgeSounds);
    // Streaks 0 and 1 play the same voices (the random sparkle only joins from 2): the thunk
    // stays where it is, and the lowest pitch that changes is the chime's first note, a step up.
    const pitches = async (streak: number) => {
      const before = audio.frequencies().length;
      sounds.play('fit', streak);
      await settle();
      return audio.frequencies().slice(before);
    };
    // The first sound of a page also wakes the engine; measure after it.
    await pitches(0);
    const first = await pitches(0);
    const second = await pitches(1);
    const only = (list: number[], other: number[]) =>
      Math.min(...list.filter((hz) => !other.some((same) => Math.abs(same - hz) < 0.5)));
    expect(Math.min(...second)).toBeCloseTo(Math.min(...first));
    expect(only(second, first)).toBeGreaterThan(only(first, second));
  });

  it('lines a sound up after a delay on the audio clock', async () => {
    TestBed.inject(BridgeSounds).play('crack', 0, 0.8);
    await settle();
    const now = audio.contexts[0].currentTime;
    expect(Math.min(...audio.started().map((start) => start.time))).toBeGreaterThanOrEqual(
      now + 0.8,
    );
  });

  it('stays quiet with the effects off, and the sound button switches music and effects', async () => {
    const store = TestBed.inject(PlaytestStore);
    const sounds = TestBed.inject(BridgeSounds);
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
      [GameMusic, BridgeSounds],
      TestBed.inject(EnvironmentInjector),
    );
    game.get(BridgeSounds).play('fit');
    await settle();
    game.destroy();
    expect(audio.contexts[0].state).toBe('running');
    const after = audio.started().length;
    TestBed.inject(BridgeSounds).play('fit');
    await settle();
    expect(audio.started().length).toBeGreaterThan(after);
  });
});
