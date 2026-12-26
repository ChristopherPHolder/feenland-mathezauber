import { createEnvironmentInjector, EnvironmentInjector } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { fakeAudio, SPEC_TUNE, type FakeAudio } from '../../core/audio/fake-audio';
import { PlaytestStore } from '../../core/playtest-store';
import { GameMusic } from '../../shared/game-music';
import { PostSounds, type PostSound } from './post-sounds';

const KINDS: readonly PostSound[] = [
  'start',
  'card',
  'key',
  'out',
  'takeoff',
  'ahead',
  'left',
  'right',
  'blown',
  'slid',
  'pick',
  'forgot',
  'door',
  'pond',
  'meadow',
  'office',
  'cat',
  'edge',
  'still',
  'oops',
  'home',
  'stamp',
  'tailwind',
  'express',
  'tick',
  'rain',
  'best',
];

/** Lets the engine's `ready()` resolve and the sound get scheduled. */
const settle = () => new Promise((resolve) => setTimeout(resolve));

describe('the sounds of the post', () => {
  let audio: FakeAudio;
  beforeEach(() => {
    localStorage.clear();
    audio = fakeAudio();
    vi.stubGlobal('AudioContext', audio.AudioContext);
    TestBed.configureTestingModule({ providers: [GameMusic, PostSounds] });
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.unstubAllGlobals();
  });

  it('plays every sound on the one shared context', async () => {
    const sounds = TestBed.inject(PostSounds);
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
    const sounds = TestBed.inject(PostSounds);
    for (const kind of KINDS) {
      for (const level of [0, 1, 20]) {
        const before = audio.started().length;
        sounds.play(kind, level);
        await settle();
        expect(audio.started().length, `${kind} at ${level}`).toBeGreaterThan(before);
      }
    }
  });

  it('rings the bell higher with every first try in a row', async () => {
    const sounds = TestBed.inject(PostSounds);
    // Streaks 0 and 1 play the same voices; the random sparkle only joins from 2.
    const pitch = async (streak: number) => {
      const before = audio.started().length;
      sounds.play('home', streak);
      await settle();
      // The lowest voice at each moment is the note; the synth leaves out overtones too high to
      // hear, so all voices together can go down while the tune goes up.
      const notes = new Map<number, number>();
      for (const { kind, time, frequency } of audio.started().slice(before))
        if (kind === 'oscillator')
          notes.set(time, Math.min(notes.get(time) ?? Infinity, frequency!));
      return [...notes.values()].reduce((sum, one) => sum + one, 0);
    };
    // The first sound of a page also wakes the engine; measure after it.
    await pitch(0);
    const first = await pitch(0);
    expect(await pitch(1)).toBeGreaterThan(first);
  });

  it('lines a sound up after a delay on the audio clock', async () => {
    TestBed.inject(PostSounds).play('takeoff', 0, 0.8);
    await settle();
    const now = audio.contexts[0].currentTime;
    expect(Math.min(...audio.started().map((start) => start.time))).toBeGreaterThanOrEqual(
      now + 0.8,
    );
  });

  it('stays quiet with the effects off, and the sound button switches music and effects', async () => {
    const store = TestBed.inject(PlaytestStore);
    const sounds = TestBed.inject(PostSounds);
    sounds.toggle();
    expect(store.audio()).toMatchObject({ music: false, effects: false });
    expect(sounds.enabled).toBe(false);
    sounds.play('ahead');
    await settle();
    expect(audio.started()).toHaveLength(0);
    sounds.toggle();
    expect(sounds.enabled).toBe(true);
  });

  it('never closes the shared context when the game is left', async () => {
    const game = createEnvironmentInjector(
      [GameMusic, PostSounds],
      TestBed.inject(EnvironmentInjector),
    );
    game.get(PostSounds).play('home');
    await settle();
    game.destroy();
    expect(audio.contexts[0].state).toBe('running');
    const after = audio.started().length;
    TestBed.inject(PostSounds).play('home');
    await settle();
    expect(audio.started().length).toBeGreaterThan(after);
  });
});
