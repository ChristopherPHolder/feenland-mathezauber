import { createEnvironmentInjector, EnvironmentInjector } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { fakeAudio, SPEC_TUNE, type FakeAudio } from '../../core/audio/fake-audio';
import { PlaytestStore } from '../../core/playtest-store';
import { GameMusic } from '../../shared/game-music';
import { TheatreSounds, type TheatreSound } from './theatre-sounds';

const KINDS: readonly TheatreSound[] = [
  'start',
  'curtain',
  'move',
  'cloth',
  'card',
  'oops',
  'key',
  'reveal',
  'applause',
  'golden',
  'tick',
  'restless',
  'finale',
  'best',
  'poster',
];

/** Lets the engine's `ready()` resolve and the sound get scheduled. */
const settle = () => new Promise((resolve) => setTimeout(resolve));

describe('the sounds of the theatre', () => {
  let audio: FakeAudio;
  beforeEach(() => {
    localStorage.clear();
    audio = fakeAudio();
    vi.stubGlobal('AudioContext', audio.AudioContext);
    TestBed.configureTestingModule({ providers: [GameMusic, TheatreSounds] });
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.unstubAllGlobals();
  });

  it('plays every sound on the one shared context', async () => {
    const sounds = TestBed.inject(TheatreSounds);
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
    const sounds = TestBed.inject(TheatreSounds);
    for (const kind of KINDS) {
      for (const level of [0, 1, 20]) {
        const before = audio.started().length;
        sounds.play(kind, level);
        await settle();
        expect(audio.started().length, `${kind} at ${level}`).toBeGreaterThan(before);
      }
    }
  });

  it('climbs the reveal with every first try in a row', async () => {
    const sounds = TestBed.inject(TheatreSounds);
    // Streaks 0 and 1 play the same voices; the random sparkle only joins from 2.
    const highest = async (streak: number) => {
      const before = audio.frequencies().length;
      sounds.play('reveal', streak);
      await settle();
      return Math.max(...audio.frequencies().slice(before));
    };
    // The first sound of a page also wakes the engine; measure after it.
    await highest(0);
    const first = await highest(0);
    expect(await highest(1)).toBeGreaterThan(first);
  });

  it('lines a sound up after a delay on the audio clock', async () => {
    TestBed.inject(TheatreSounds).play('curtain', 0, 0.8);
    await settle();
    const now = audio.contexts[0].currentTime;
    expect(Math.min(...audio.started().map((start) => start.time))).toBeGreaterThanOrEqual(
      now + 0.8,
    );
  });

  it('stays quiet with the effects off, and the sound button switches music and effects', async () => {
    const store = TestBed.inject(PlaytestStore);
    const sounds = TestBed.inject(TheatreSounds);
    sounds.toggle();
    expect(store.audio()).toMatchObject({ music: false, effects: false });
    expect(sounds.enabled).toBe(false);
    sounds.play('move');
    await settle();
    expect(audio.started()).toHaveLength(0);
    sounds.toggle();
    expect(sounds.enabled).toBe(true);
  });

  it('never closes the shared context when the game is left', async () => {
    const game = createEnvironmentInjector(
      [GameMusic, TheatreSounds],
      TestBed.inject(EnvironmentInjector),
    );
    game.get(TheatreSounds).play('reveal');
    await settle();
    game.destroy();
    expect(audio.contexts[0].state).toBe('running');
    const after = audio.started().length;
    TestBed.inject(TheatreSounds).play('reveal');
    await settle();
    expect(audio.started().length).toBeGreaterThan(after);
  });
});
