import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { fakeAudio, recordingFiles, type FakeAudio } from '../core/audio/fake-audio';
import type { Score } from '../core/audio/score';
import { PlaytestStore } from '../core/playtest-store';
import { GameMusic } from './game-music';

describe('game music', () => {
  let audio: FakeAudio;
  /** Moves the audio clock and the timers on together, like a real tab. */
  const run = (seconds: number) => {
    for (let t = 0; t < seconds; t += 0.05) {
      for (const context of audio.contexts) context.currentTime += 0.05;
      vi.advanceTimersByTime(50);
    }
  };
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
    audio = fakeAudio();
    vi.stubGlobal('AudioContext', audio.AudioContext);
    TestBed.configureTestingModule({ providers: [GameMusic] });
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('plays the theme on the one shared context and stops when the game is left', () => {
    const music = TestBed.inject(GameMusic);
    TestBed.tick();
    music.play('bakery', 1);
    vi.advanceTimersByTime(100);
    expect(audio.contexts).toHaveLength(1);
    const notes = audio.started().length;
    expect(notes).toBeGreaterThan(0);
    // The audio clock moves on: the band keeps scheduling.
    run(2);
    expect(audio.started().length).toBeGreaterThan(notes);
    TestBed.resetTestingModule();
    const after = audio.started().length;
    run(2);
    expect(audio.started().length).toBe(after);
  });

  it('stays quiet with the music switched off, and starts when it is switched back on', () => {
    const store = TestBed.inject(PlaytestStore);
    store.toggle('music');
    const music = TestBed.inject(GameMusic);
    TestBed.tick();
    music.play('race');
    vi.advanceTimersByTime(200);
    expect(audio.started()).toHaveLength(0);
    store.toggle('music');
    TestBed.tick();
    vi.advanceTimersByTime(100);
    expect(audio.started().length).toBeGreaterThan(0);
  });

  it('pauses the band and carries on when resumed', () => {
    const music = TestBed.inject(GameMusic);
    TestBed.tick();
    music.play('pond', 1);
    vi.advanceTimersByTime(100);
    music.pause();
    const held = audio.started().length;
    run(3);
    expect(audio.started().length).toBe(held);
    music.resume();
    run(2);
    expect(audio.started().length).toBeGreaterThan(held);
  });

  it('ends a round with a fanfare that grows with the stars, or the sad trombone', () => {
    const music = TestBed.inject(GameMusic);
    TestBed.tick();
    music.play('castle', 1);
    const small = music.win(0);
    const big = music.win(3);
    expect(small).toBeGreaterThan(500);
    expect(big).toBeGreaterThan(small);
    expect(music.lose()).toBeGreaterThan(2000);
    // The fanfare stops the band: nothing new is scheduled afterwards.
    const after = audio.started().length;
    run(3);
    expect(audio.started().length).toBe(after);
  });

  it('brings the tune back after a mid-game win when asked', () => {
    const music = TestBed.inject(GameMusic);
    TestBed.tick();
    music.play('wall', 1);
    const ms = music.win(2, 'resume');
    run(ms / 1000 + 0.1);
    const after = audio.started().length;
    run(2);
    expect(audio.started().length).toBeGreaterThan(after);
  });

  it('keeps quiet after a final fanfare that cut short a mid-game one', () => {
    const music = TestBed.inject(GameMusic);
    TestBed.tick();
    music.play('wall', 1);
    const ms = music.win(2, 'resume');
    // The child moves on before the wall's fanfare ends; the summary plays its own.
    run(0.3);
    const final = music.win(3);
    run(Math.max(ms, final) / 1000 + 0.2);
    const after = audio.started().length;
    run(2);
    expect(audio.started().length).toBe(after);
  });

  describe('with a score for recorded instruments', () => {
    const score: Score = {
      bpm: 120,
      stepsPerBar: 4,
      stepsPerBeat: 2,
      tonic: 62,
      parts: { harp: { instrument: 'harp', as: 'arp', pattern: '0123' } },
      sections: { A: { chords: 'D | G' } },
      form: ['A'],
    };
    const arrive = () => vi.advanceTimersByTimeAsync(0);
    beforeEach(() => {
      audio = fakeAudio({ recordings: true });
      vi.stubGlobal('AudioContext', audio.AudioContext);
      vi.stubGlobal('fetch', recordingFiles);
    });

    it('starts once the instruments are there, and is in its key before that', async () => {
      const music = TestBed.inject(GameMusic);
      TestBed.tick();
      music.play(score, 1);
      expect(music.tonic).toBe(62);
      expect(audio.started()).toHaveLength(0);
      await arrive();
      run(1);
      expect(audio.started().length).toBeGreaterThan(3);
    });

    it('does not start any more when the child has left, paused or finished meanwhile', async () => {
      const music = TestBed.inject(GameMusic);
      TestBed.tick();
      music.play(score, 1);
      music.pause();
      await arrive();
      run(1);
      expect(audio.started()).toHaveLength(0);
      music.resume();
      await arrive();
      run(1);
      expect(audio.started().length).toBeGreaterThan(0);
      music.stop(0);
      const after = audio.started().length;
      music.play(score, 1);
      TestBed.resetTestingModule();
      await arrive();
      run(1);
      expect(audio.started().length).toBe(after);
    });

    it('stays quiet, and the game goes on, when the instruments cannot be loaded', async () => {
      vi.stubGlobal('fetch', async () => {
        throw new TypeError('offline');
      });
      const music = TestBed.inject(GameMusic);
      TestBed.tick();
      music.play(score, 1);
      await arrive();
      run(1);
      expect(audio.started()).toHaveLength(0);
      expect(music.win(3)).toBeGreaterThan(1000);
    });
  });

  it('plays no fanfare with the effects switched off', () => {
    TestBed.inject(PlaytestStore).toggle('effects');
    const music = TestBed.inject(GameMusic);
    expect(music.win(3)).toBe(0);
    expect(music.lose()).toBe(0);
  });

  it("the games' sound button switches music and effects together", () => {
    const store = TestBed.inject(PlaytestStore);
    store.toggle('music');
    store.toggleSound();
    expect(store.audio()).toMatchObject({ music: false, effects: false });
    store.toggleSound();
    expect(store.audio()).toMatchObject({ music: true, effects: true });
  });
});
