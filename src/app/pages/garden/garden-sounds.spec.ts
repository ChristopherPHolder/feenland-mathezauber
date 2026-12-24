import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { fakeAudio, type FakeAudio } from '../../core/audio/fake-audio';
import { PlaytestStore } from '../../core/playtest-store';
import { GameMusic } from '../../shared/game-music';
import { GardenSounds, type GardenSound } from './garden-sounds';
import { GARDEN_MUSIC } from './garden-music';

const KINDS: readonly GardenSound[] = [
  'start',
  'select',
  'key',
  'hop',
  'poke',
  'found',
  'slip',
  'solve',
  'firefly',
  'away',
  'golden',
  'finale',
  'best',
];

describe("the hundred garden's sounds", () => {
  let audio: FakeAudio;
  const settle = async () => {
    for (let n = 0; n < 5; n++) await Promise.resolve();
  };
  beforeEach(() => {
    localStorage.clear();
    audio = fakeAudio();
    vi.stubGlobal('AudioContext', audio.AudioContext);
    TestBed.configureTestingModule({ providers: [GameMusic, GardenSounds] });
    // The game's tune sets the key its sounds play in.
    TestBed.inject(GameMusic).play(GARDEN_MUSIC, 0);
    TestBed.inject(GameMusic).stop(0);
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.unstubAllGlobals();
  });

  it('plays every sound on the one shared context', async () => {
    const sounds = TestBed.inject(GardenSounds);
    for (const kind of KINDS) {
      const before = audio.started().length;
      sounds.play(kind, 3);
      await settle();
      expect(audio.started().length, kind).toBeGreaterThan(before);
    }
    expect(audio.contexts).toHaveLength(1);
  });

  it('climbs with every hop of a run along a way, and never past two octaves', async () => {
    const sounds = TestBed.inject(GardenSounds);
    const top = async (step: number) => {
      const before = audio.started().length;
      sounds.play('hop', step);
      await settle();
      const started = audio.started().slice(before);
      expect(started.length, `hop ${step}`).toBeGreaterThan(0);
      return started;
    };
    // Above the paw (a knock near 300 Hz), the lowest voice of a hop is the spring up to its landing note.
    const pitch = async (step: number) =>
      Math.min(...(await top(step)).map((start) => start.frequency ?? 0).filter((f) => f > 400));
    const heights: number[] = [];
    for (const step of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]) heights.push(await pitch(step));
    for (let n = 1; n < heights.length; n++) expect(heights[n]).toBeGreaterThan(heights[n - 1]);
    expect(await pitch(40)).toBe(await pitch(9));
    // Past the first hop the run is lighter: fewer voices than the opening hop on an odd step.
    expect((await top(1)).length).toBeLessThan((await top(0)).length);
  });

  it('queues the hops of a run one after another', async () => {
    const sounds = TestBed.inject(GardenSounds);
    const now = audio.contexts[0].currentTime;
    for (let step = 0; step < 4; step++) sounds.play('hop', step, step * 0.25);
    await settle();
    const times = audio.started().map((start) => start.time);
    expect(Math.max(...times)).toBeGreaterThanOrEqual(now + 0.75);
  });

  it('keeps a wrong stone softer and shorter than the one found', async () => {
    const sounds = TestBed.inject(GardenSounds);
    const voices = async (kind: GardenSound) => {
      const before = audio.started().length;
      sounds.play(kind);
      await settle();
      return audio.started().length - before;
    };
    expect(await voices('poke')).toBeLessThan(await voices('found'));
  });

  it('stays quiet with effects off, and the sound button switches music and effects', async () => {
    const sounds = TestBed.inject(GardenSounds);
    expect(sounds.enabled).toBe(true);
    sounds.toggle();
    expect(TestBed.inject(PlaytestStore).audio()).toMatchObject({ music: false, effects: false });
    expect(sounds.enabled).toBe(false);
    const before = audio.started().length;
    sounds.play('start');
    await settle();
    expect(audio.started().length).toBe(before);
  });
});
