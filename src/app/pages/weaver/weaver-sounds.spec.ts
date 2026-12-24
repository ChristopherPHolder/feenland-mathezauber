import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { fakeAudio, SPEC_TUNE, type FakeAudio } from '../../core/audio/fake-audio';
import { GameMusic } from '../../shared/game-music';
import { BEAD_IDS, beadLook } from './weaver-beads';
import { WeaverSounds, type WeaverSound } from './weaver-sounds';
import { WEAVER_MUSIC } from './weaver-music';

const KINDS: readonly WeaverSound[] = [
  'start',
  'tap',
  'size',
  'miss',
  'stamp',
  'clash',
  'found',
  'weave',
  'golden',
  'finale',
  'tick',
  'gust',
  'best',
  'hang',
];
const settle = () => new Promise((resolve) => setTimeout(resolve));

describe('the sounds of the loom', () => {
  let audio: FakeAudio;
  beforeEach(() => {
    localStorage.clear();
    audio = fakeAudio();
    vi.stubGlobal('AudioContext', audio.AudioContext);
    TestBed.configureTestingModule({ providers: [GameMusic, WeaverSounds] });
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.unstubAllGlobals();
  });

  it.each([
    ['game', WEAVER_MUSIC],
    ['spec', SPEC_TUNE],
  ] as const)('plays every sound in the key of the %s tune', async (_, tune) => {
    TestBed.inject(GameMusic).play(tune, 0);
    const sounds = TestBed.inject(WeaverSounds);
    for (const kind of KINDS)
      for (const level of [0, 1, 12]) {
        const before = audio.started().length;
        expect(() => sounds.play(kind, level), kind).not.toThrow();
        await settle();
        expect(audio.started().length, kind).toBeGreaterThan(before);
      }
    expect(audio.contexts).toHaveLength(1);
  });

  it('gives every kind of bead a note of its own', () => {
    expect(new Set(BEAD_IDS.map((bead) => beadLook(bead).note)).size).toBe(BEAD_IDS.length);
  });

  it('plays a ribbon with rests for its empty pegs, and numbers too', async () => {
    const sounds = TestBed.inject(WeaverSounds);
    sounds.song([null, null]);
    await settle();
    const silent = audio.started().length;
    sounds.song(['berry', null, 'leaf']);
    await settle();
    const played = audio.started().length;
    expect(played).toBeGreaterThan(silent);
    sounds.number(128);
    await settle();
    expect(audio.started().length).toBeGreaterThan(played);
  });
});
