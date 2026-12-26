import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { createEnvironmentInjector, EnvironmentInjector } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { fakeAudio, type FakeAudio } from '../../core/audio/fake-audio';
import { PlaytestStore } from '../../core/playtest-store';
import { GameMusic } from '../../shared/game-music';
import { FireworkSounds, type FireworkSound } from './firework-sounds';

const KINDS: readonly FireworkSound[] = [
  'start',
  'whoosh',
  'pop',
  'fallOut',
  'flyIn',
  'aah',
  'fizzle',
  'peek',
  'spotter',
  'bigShow',
  'finale',
  'show',
  'shape',
  'best',
];

describe('FireworkSounds', () => {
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

  it('plays every firework sound through the shared engine and leaves its context open', async () => {
    const game = createEnvironmentInjector(
      [GameMusic, FireworkSounds],
      TestBed.inject(EnvironmentInjector),
    );
    const sounds = game.get(FireworkSounds);
    for (const kind of KINDS) {
      const before = audio.started().length;
      sounds.play(kind);
      await settle();
      expect(audio.started().length, kind).toBeGreaterThan(before);
    }
    sounds.play('aah', { streak: 5 });
    await settle();
    expect(audio.contexts).toHaveLength(1);
    game.destroy();
    expect(audio.contexts[0].state).toBe('running');
  });

  it('stays quiet with the effects off; the header button switches all sound', async () => {
    TestBed.configureTestingModule({ providers: [GameMusic, FireworkSounds] });
    const sounds = TestBed.inject(FireworkSounds);
    sounds.toggle();
    expect(TestBed.inject(PlaytestStore).audio()).toMatchObject({ music: false, effects: false });
    expect(sounds.enabled).toBe(false);
    sounds.play('start');
    await settle();
    expect(audio.started()).toHaveLength(0);
  });
});
