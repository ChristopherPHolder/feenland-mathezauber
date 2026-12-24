import { createEnvironmentInjector, EnvironmentInjector } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { fakeAudio, type FakeAudio } from '../../core/audio/fake-audio';
import { Synth } from '../../core/audio/synth';
import { PlaytestStore } from '../../core/playtest-store';
import { CrocodileSounds } from './crocodile-sounds';

describe('the pond sounds', () => {
  let audio: FakeAudio;
  let injector: ReturnType<typeof createEnvironmentInjector>;
  const sounds = () => injector.get(CrocodileSounds);
  const settle = () => new Promise((resolve) => setTimeout(resolve));

  beforeEach(() => {
    localStorage.clear();
    audio = fakeAudio();
    vi.stubGlobal('AudioContext', audio.AudioContext);
    injector = createEnvironmentInjector([CrocodileSounds], TestBed.inject(EnvironmentInjector));
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('plays on the shared engine and leaves its context open when the pond closes', async () => {
    sounds().play('chomp');
    await vi.waitFor(() => expect(audio.started().length).toBeGreaterThan(6));
    expect(audio.contexts).toHaveLength(1);
    injector.destroy();
    expect(audio.contexts[0].state).toBe('running');
  });

  it('chimes higher as the combo grows, in the pond tune’s key', async () => {
    const note = vi.spyOn(Synth.prototype, 'note');
    const chime = () =>
      note.mock.calls
        .filter(([instrument]) => instrument === 'marimba')
        .map(([, , , midi]) => midi);
    sounds().play('chomp', 0);
    await vi.waitFor(() => expect(chime()).toHaveLength(2));
    const first = chime();
    note.mockClear();
    sounds().play('chomp', 4);
    await vi.waitFor(() => expect(chime()).toHaveLength(2));
    expect(first[0] % 12).toBe(67 % 12);
    expect(chime()[0]).toBeGreaterThan(first[0]);
  });

  it('keeps a wrong answer soft and low', async () => {
    sounds().play('wrong');
    await vi.waitFor(() => expect(audio.started().length).toBeGreaterThan(0));
    expect(Math.max(...audio.frequencies())).toBeLessThan(1000);
  });

  it('switches music and effects together, and drops a cue that was still waiting', async () => {
    const store = TestBed.inject(PlaytestStore);
    sounds().play('wrong');
    sounds().toggle();
    expect(store.audio()).toMatchObject({ music: false, effects: false });
    expect(sounds().enabled).toBe(false);
    await settle();
    expect(audio.started()).toHaveLength(0);
    sounds().toggle();
    expect(sounds().enabled).toBe(true);
  });

  it('keeps the game playable when browser audio fails', async () => {
    const real = audio.AudioContext;
    vi.stubGlobal(
      'AudioContext',
      class {
        constructor() {
          const context = new real() as { resume: () => Promise<void>; state: string };
          context.state = 'suspended';
          context.resume = () => Promise.reject(new Error('Audio unavailable'));
          return context;
        }
      },
    );
    expect(() => sounds().play('chomp')).not.toThrow();
    await settle();
    expect(audio.started()).toHaveLength(0);
  });
});
