import { createEnvironmentInjector, EnvironmentInjector } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { fakeAudio, type FakeAudio } from '../../core/audio/fake-audio';
import { Synth } from '../../core/audio/synth';
import { PlaytestStore } from '../../core/playtest-store';
import { GameMusic } from '../../shared/game-music';
import { RaceSounds } from './race-sounds';
import { RACE_MUSIC } from './race-music';

describe('the race sounds', () => {
  let audio: FakeAudio;
  let injector: ReturnType<typeof createEnvironmentInjector>;
  const sounds = () => injector.get(RaceSounds);

  beforeEach(() => {
    localStorage.clear();
    audio = fakeAudio();
    vi.stubGlobal('AudioContext', audio.AudioContext);
    injector = createEnvironmentInjector(
      [RaceSounds, GameMusic],
      TestBed.inject(EnvironmentInjector),
    );
    // The race plays its tune, so its sounds are in the tune's key.
    injector.get(GameMusic).play(RACE_MUSIC, 0);
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('gallops on the shared engine and leaves its context open when the race closes', async () => {
    sounds().unlock();
    sounds().play('go');
    await vi.waitFor(() => expect(audio.started().length).toBeGreaterThan(20));
    expect(audio.contexts).toHaveLength(1);
    injector.destroy();
    expect(audio.contexts[0].state).toBe('running');
  });

  it('chimes higher as the streak grows, in the race tune’s key of D', async () => {
    const note = vi.spyOn(Synth.prototype, 'note');
    const chime = () =>
      note.mock.calls
        .filter(([instrument]) => instrument === 'marimba')
        .map(([, , , midi]) => midi);
    sounds().play('gallop', 0);
    await vi.waitFor(() => expect(chime()).toHaveLength(2));
    const first = chime();
    note.mockClear();
    sounds().play('gallop', 2);
    await vi.waitFor(() => expect(chime()).toHaveLength(2));
    expect(first[0] % 12).toBe(62 % 12);
    expect(chime()[0]).toBeGreaterThan(first[0]);
  });

  it('keeps a stumble soft and low', async () => {
    sounds().play('stumble');
    await vi.waitFor(() => expect(audio.started().length).toBeGreaterThan(0));
    expect(Math.max(...audio.frequencies())).toBeLessThan(600);
  });

  it('switches music and effects together from the header button', () => {
    sounds().toggle();
    expect(TestBed.inject(PlaytestStore).audio()).toMatchObject({ music: false, effects: false });
    expect(sounds().enabled).toBe(false);
    sounds().toggle();
    expect(sounds().enabled).toBe(true);
  });
});
