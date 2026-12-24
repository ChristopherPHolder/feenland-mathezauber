import { Injectable } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { fakeAudio, SPEC_TUNE, type FakeAudio } from '../core/audio/fake-audio';
import { PlaytestStore } from '../core/playtest-store';
import { GameMusic } from './game-music';
import { SoundEffects, type SoundOut } from './sound-effects';

@Injectable()
class TestSounds extends SoundEffects {
  readonly played: { at: number; sound: SoundOut }[] = [];
  play(delay = 0) {
    this.schedule((sound, at) => {
      this.played.push({ at, sound });
      sound.synth.note('glock', sound.out, at, sound.tonic, 0.1);
    }, delay);
  }
  hush() {
    this.silence();
  }
}

const flush = () => new Promise((resolve) => setTimeout(resolve));

describe('SoundEffects', () => {
  let audio: FakeAudio;

  beforeEach(() => {
    localStorage.clear();
    audio = fakeAudio();
    vi.stubGlobal('AudioContext', audio.AudioContext);
    TestBed.configureTestingModule({ providers: [TestSounds, GameMusic] });
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.unstubAllGlobals();
  });

  it('plays on the one shared context, slightly ahead of its clock, after any delay', async () => {
    const sounds = TestBed.inject(TestSounds);
    sounds.play();
    sounds.play(0.5);
    await flush();
    expect(audio.contexts).toHaveLength(1);
    expect(sounds.played.map((p) => p.at)).toEqual([10.02, 10.52]);
    expect(audio.started().length).toBeGreaterThan(0);
  });

  it('plays in the key of the game tune', async () => {
    TestBed.inject(GameMusic).play(SPEC_TUNE);
    const sounds = TestBed.inject(TestSounds);
    sounds.play();
    await flush();
    expect(sounds.played[0].sound.tonic).toBe(62);
  });

  it('lights the sound button while music or effects play, and switches both', async () => {
    const sounds = TestBed.inject(TestSounds);
    const store = TestBed.inject(PlaytestStore);
    store.toggle('effects');
    expect(sounds.enabled).toBe(true);
    sounds.play();
    await flush();
    expect(sounds.played).toEqual([]);
    sounds.toggle();
    expect(store.audio()).toMatchObject({ music: false, effects: false });
    expect(sounds.enabled).toBe(false);
    sounds.toggle();
    expect(store.audio()).toMatchObject({ music: true, effects: true });
  });

  it('drops a cue that was still waiting when sounds were silenced', async () => {
    const sounds = TestBed.inject(TestSounds);
    sounds.play();
    sounds.hush();
    await flush();
    expect(sounds.played).toEqual([]);
  });

  it('skips cues when the context will not start', async () => {
    const sounds = TestBed.inject(TestSounds);
    sounds.play();
    await flush();
    const context = audio.contexts[0];
    context.state = 'suspended';
    context.resume = async () => undefined;
    sounds.play();
    await flush();
    expect(sounds.played).toHaveLength(1);
  });

  it('does nothing without Web Audio', async () => {
    vi.stubGlobal('AudioContext', undefined);
    const sounds = TestBed.inject(TestSounds);
    expect(() => sounds.play()).not.toThrow();
    await flush();
    expect(sounds.played).toEqual([]);
  });

  it('plays nothing more once the game is gone', async () => {
    const sounds = TestBed.inject(TestSounds);
    sounds.play();
    await flush();
    TestBed.resetTestingModule();
    sounds.play();
    await flush();
    expect(sounds.played).toHaveLength(1);
  });
});
