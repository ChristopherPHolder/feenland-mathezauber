import { createEnvironmentInjector, EnvironmentInjector } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { fakeAudio, SPEC_TUNE, type FakeAudio } from '../../core/audio/fake-audio';
import { PlaytestStore } from '../../core/playtest-store';
import { GameMusic } from '../../shared/game-music';
import { SuitcaseSounds, type SuitcaseSound } from './suitcase-sounds';

const KINDS: readonly SuitcaseSound[] = [
  'start',
  'show',
  'home',
  'sign',
  'drop',
  'sneeze',
  'pack',
  'oops',
  'peek',
  'close',
  'heart',
  'golden',
  'tick',
  'late',
  'sticker',
  'leave',
  'best',
  'longest',
];

/** Lets the engine's `ready()` resolve and the sound get scheduled. */
const settle = () => new Promise((resolve) => setTimeout(resolve));

describe('the packing room sounds', () => {
  let audio: FakeAudio;
  beforeEach(() => {
    localStorage.clear();
    audio = fakeAudio();
    vi.stubGlobal('AudioContext', audio.AudioContext);
    TestBed.configureTestingModule({ providers: [GameMusic, SuitcaseSounds] });
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.unstubAllGlobals();
  });

  it('plays every sound on the one shared context', async () => {
    const sounds = TestBed.inject(SuitcaseSounds);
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
    const sounds = TestBed.inject(SuitcaseSounds);
    for (const kind of KINDS) {
      for (const level of [0, 1, 20]) {
        const before = audio.started().length;
        sounds.play(kind, level);
        await settle();
        expect(audio.started().length, `${kind} at ${level}`).toBeGreaterThan(before);
      }
    }
  });

  it('climbs a step for every thing that is back in the case', async () => {
    const sounds = TestBed.inject(SuitcaseSounds);
    const pitches = async (level: number) => {
      const before = audio.frequencies().length;
      sounds.play('pack', level);
      await settle();
      return audio.frequencies().slice(before);
    };
    // The first sound of a page also wakes the engine; measure after it.
    await pitches(0);
    const lists = [await pitches(0), await pitches(1), await pitches(2)];
    // The swish and the bump stay where they are; the lowest pitch that changes is the scale's.
    const only = (list: number[], other: number[]) =>
      Math.min(...list.filter((hz) => !other.some((same) => Math.abs(same - hz) < 0.5)));
    expect(only(lists[1], lists[0])).toBeGreaterThan(only(lists[0], lists[1]));
    expect(only(lists[2], lists[1])).toBeGreaterThan(only(lists[1], lists[2]));
  });

  it('lines a sound up after a delay on the audio clock', async () => {
    TestBed.inject(SuitcaseSounds).play('close', 0, 0.8);
    await settle();
    const now = audio.contexts[0].currentTime;
    expect(Math.min(...audio.started().map((start) => start.time))).toBeGreaterThanOrEqual(
      now + 0.8,
    );
  });

  it('stays quiet with the effects off, and the sound button switches music and effects', async () => {
    const store = TestBed.inject(PlaytestStore);
    const sounds = TestBed.inject(SuitcaseSounds);
    sounds.toggle();
    expect(store.audio()).toMatchObject({ music: false, effects: false });
    expect(sounds.enabled).toBe(false);
    sounds.play('drop');
    await settle();
    expect(audio.started()).toHaveLength(0);
    sounds.toggle();
    expect(sounds.enabled).toBe(true);
  });

  it('never closes the shared context when the game is left', async () => {
    const game = createEnvironmentInjector(
      [GameMusic, SuitcaseSounds],
      TestBed.inject(EnvironmentInjector),
    );
    game.get(SuitcaseSounds).play('pack');
    await settle();
    game.destroy();
    expect(audio.contexts[0].state).toBe('running');
    const after = audio.started().length;
    TestBed.inject(SuitcaseSounds).play('pack');
    await settle();
    expect(audio.started().length).toBeGreaterThan(after);
  });
});
