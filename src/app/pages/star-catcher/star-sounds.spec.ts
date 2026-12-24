import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { createEnvironmentInjector, EnvironmentInjector } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { fakeAudio, type FakeAudio } from '../../core/audio/fake-audio';
import { PlaytestStore } from '../../core/playtest-store';
import { GameMusic } from '../../shared/game-music';
import { StarSounds, type StarSound } from './star-sounds';

const KINDS: readonly StarSound[] = [
  'start',
  'appear',
  'catch',
  'golden',
  'bounce',
  'drain',
  'low',
  'comet',
  'finale',
  'constellation',
  'best',
];

describe('StarSounds', () => {
  let audio: FakeAudio;
  beforeEach(() => {
    localStorage.clear();
    audio = fakeAudio();
    vi.stubGlobal('AudioContext', audio.AudioContext);
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.unstubAllGlobals();
  });

  const settle = () => new Promise((resolve) => setTimeout(resolve));

  it('plays every star sound through the shared engine and leaves its context open', async () => {
    const game = createEnvironmentInjector(
      [GameMusic, StarSounds],
      TestBed.inject(EnvironmentInjector),
    );
    const sounds = game.get(StarSounds);
    for (const kind of KINDS) {
      const before = audio.started().length;
      sounds.play(kind);
      await settle();
      expect(audio.started().length, kind).toBeGreaterThan(before);
    }
    sounds.play('catch', { closeness: 1, streak: 4 });
    await settle();
    expect(audio.contexts).toHaveLength(1);
    game.destroy();
    expect(audio.contexts[0].state).toBe('running');
  });

  it('stays quiet with the effects off; the header button switches all sound', async () => {
    TestBed.configureTestingModule({ providers: [GameMusic, StarSounds] });
    const sounds = TestBed.inject(StarSounds);
    sounds.toggle();
    expect(TestBed.inject(PlaytestStore).audio()).toMatchObject({ music: false, effects: false });
    expect(sounds.enabled).toBe(false);
    sounds.play('start');
    await settle();
    expect(audio.started()).toHaveLength(0);
  });
});
