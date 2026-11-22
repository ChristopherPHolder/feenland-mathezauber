import { createEnvironmentInjector, EnvironmentInjector } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { fakeAudio, type FakeAudio } from '../../core/audio/fake-audio';
import { PlaytestStore } from '../../core/playtest-store';
import { DuelSounds } from './duel-sounds';

describe('the duel sounds', () => {
  let audio: FakeAudio;
  let injector: ReturnType<typeof createEnvironmentInjector>;
  const sounds = () => injector.get(DuelSounds);

  beforeEach(() => {
    localStorage.clear();
    audio = fakeAudio();
    vi.stubGlobal('AudioContext', audio.AudioContext);
    injector = createEnvironmentInjector([DuelSounds], TestBed.inject(EnvironmentInjector));
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.unstubAllGlobals();
  });

  it('roars and breathes fire on the shared engine, and never closes it', async () => {
    sounds().play('critical', 4);
    await vi.waitFor(() => expect(audio.started().length).toBeGreaterThan(20));
    expect(audio.contexts).toHaveLength(1);
    injector.destroy();
    expect(audio.contexts[0].state).toBe('running');
  });

  it('answers a slip with a giggle, not a buzzer', async () => {
    sounds().play('giggle');
    await vi.waitFor(() => expect(audio.started().length).toBeGreaterThan(0));
    expect(Math.max(...audio.frequencies())).toBeLessThan(1300);
  });

  it('stays quiet with the effects switched off', async () => {
    TestBed.inject(PlaytestStore).toggle('effects');
    expect(sounds().enabled).toBe(true);
    sounds().play('attack');
    await new Promise((resolve) => setTimeout(resolve));
    expect(audio.started()).toHaveLength(0);
  });
});
