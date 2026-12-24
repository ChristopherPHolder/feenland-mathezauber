import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { TestBed } from '@angular/core/testing';
import { PlaytestStore } from '../../core/playtest-store';
import { fakeAudio, recordingFiles } from '../../core/audio/fake-audio';
import { ClockAnchor, DrumSounds } from './drum-sounds';

describe('the game clock anchor', () => {
  it('starts on the wall clock and follows it', () => {
    const anchor = new ClockAnchor();
    expect(anchor.read('wall', 100, 100)).toBe(100);
    expect(anchor.read('wall', 101.5, 101.5)).toBe(101.5);
  });

  it('switches to the audio clock without a jump and then follows it', () => {
    const anchor = new ClockAnchor();
    anchor.read('wall', 100, 100);
    // The audio clock starts at 0.3 when the wall clock says 100.2.
    expect(anchor.read('audio', 0.3, 100.2)).toBeCloseTo(100.2);
    expect(anchor.read('audio', 1.3, 101.2)).toBeCloseTo(101.2);
    expect(anchor.toSource(101.5)).toBeCloseTo(1.6);
  });

  it('never runs backwards when a suspended context hands back to the wall clock', () => {
    const anchor = new ClockAnchor();
    anchor.read('wall', 100, 100);
    anchor.read('audio', 0, 100);
    const before = anchor.read('audio', 2, 102);
    // The context was suspended at audio time 2; the wall clock moved on to 105.
    const after = anchor.read('wall', 105, 105);
    expect(after).toBeGreaterThanOrEqual(before);
    expect(after).toBeCloseTo(105);
    // Back on audio, which resumed where it froze.
    expect(anchor.read('audio', 2, 105.1)).toBeCloseTo(105.1);
    expect(anchor.read('audio', 2.5, 105.6)).toBeCloseTo(105.6);
  });

  it('holds still rather than stepping back when a source wobbles', () => {
    const anchor = new ClockAnchor();
    anchor.read('wall', 50, 50);
    expect(anchor.read('wall', 49.9, 49.9)).toBe(50);
  });
});

describe('the drum sounds without Web Audio', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [DrumSounds] });
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
  });

  it('keeps a game clock on the wall clock', () => {
    const sounds = TestBed.inject(DrumSounds);
    expect(typeof AudioContext).toBe('undefined');
    const start = sounds.now();
    vi.advanceTimersByTime(1500);
    expect(sounds.now() - start).toBeCloseTo(1.5);
    expect(sounds.latency).toBe(0);
  });

  it('turns every call into a quiet no-op', () => {
    const sounds = TestBed.inject(DrumSounds);
    expect(() => {
      sounds.unlock();
      sounds.song({ level: 3, origin: sounds.now(), period: 0.6 });
      sounds.setLayers(4);
      sounds.hit(27);
      sounds.play('bonk');
      sounds.countIn(sounds.now() + 0.5, 0.6);
      sounds.roll(true);
      sounds.hold(true);
      sounds.hold(false);
      sounds.roll(false);
      sounds.pause();
      sounds.resume();
      sounds.stopSong();
    }).not.toThrow();
  });

  it('switches music and effects off together, and back on together', () => {
    const sounds = TestBed.inject(DrumSounds);
    const store = TestBed.inject(PlaytestStore);
    expect(sounds.enabled).toBe(true);
    const toggleSound = vi.spyOn(store, 'toggleSound');
    sounds.toggle();
    expect(toggleSound).toHaveBeenCalledTimes(1);
    expect(sounds.enabled).toBe(false);
    expect(store.audio()).toMatchObject({ music: false, effects: false });
    store.toggle('effects');
    expect(sounds.enabled).toBe(true);
    sounds.toggle();
    expect(store.audio()).toMatchObject({ music: false, effects: false });
    sounds.toggle();
    expect(store.audio()).toMatchObject({ music: true, effects: true });
  });
});

describe('the band on the log', () => {
  const PERIOD = 0.6;
  let audio: ReturnType<typeof fakeAudio>;

  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    audio = fakeAudio({ recordings: true });
    vi.stubGlobal('AudioContext', audio.AudioContext);
    vi.stubGlobal('fetch', recordingFiles);
    TestBed.configureTestingModule({ providers: [DrumSounds] });
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  /** Lets the clocks run and says how many sounds started meanwhile. */
  const listen = async (seconds: number) => {
    const before = audio.started().length;
    for (let passed = 0; passed < seconds; passed += 0.025) {
      await vi.advanceTimersByTimeAsync(25);
      for (const context of audio.contexts)
        if (context.state === 'running') context.currentTime += 0.025;
    }
    return audio.started().slice(before);
  };

  const start = async () => {
    const sounds = TestBed.inject(DrumSounds);
    sounds.unlock();
    await listen(0.1);
    sounds.song({ level: 1, origin: sounds.now(), period: PERIOD });
    return sounds;
  };

  it('plays recordings, and more of them with every layer and extra', async () => {
    const sounds = await start();
    const bars = 2 * 4 * PERIOD;
    const drums = await listen(bars);
    expect(drums.length).toBeGreaterThan(20);
    expect(drums.every((sound) => sound.kind === 'buffer')).toBe(true);
    sounds.setLayers(5);
    const band = await listen(bars);
    expect(band.length).toBeGreaterThan(drums.length * 1.5);
    sounds.setExtras(6);
    expect((await listen(bars)).length).toBeGreaterThan(band.length);
  });

  it('swells one long chord while the beat waits, then plays on', async () => {
    const sounds = await start();
    await listen(1);
    sounds.hold(true);
    expect(await listen(1)).toHaveLength(6);
    sounds.hold(false);
    expect((await listen(2.4)).length).toBeGreaterThan(6);
  });

  it('swells the waiting chord again at once after a pause', async () => {
    const sounds = await start();
    sounds.hold(true);
    expect(await listen(1)).toHaveLength(6);
    sounds.pause();
    await listen(1);
    sounds.resume();
    expect(await listen(0.5)).toHaveLength(6);
  });

  it('is silent while paused, after the song and with the sound off', async () => {
    const sounds = await start();
    sounds.pause();
    expect(await listen(1)).toHaveLength(0);
    sounds.resume();
    expect((await listen(1)).length).toBeGreaterThan(0);
    sounds.toggle();
    expect(await listen(1)).toHaveLength(0);
    sounds.toggle();
    sounds.stopSong();
    expect(await listen(1)).toHaveLength(0);
  });

  it('counts in with four sticks and gives a landing its drum and its note', async () => {
    const sounds = TestBed.inject(DrumSounds);
    sounds.unlock();
    await listen(0.1);
    sounds.countIn(sounds.now() + 0.1, PERIOD);
    const [first, ...others] = audio.started();
    expect(others.map((stick) => stick.time - first.time)).toEqual(
      [1, 2, 3].map((beat) => expect.closeTo(beat * PERIOD)),
    );
    sounds.hit(24);
    expect(audio.started()).toHaveLength(6);
  });
});
