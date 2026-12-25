import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { fakeAudio, SPEC_TUNE, type FakeAudio } from '../../core/audio/fake-audio';
import { GameMusic } from '../../shared/game-music';
import { XRAY_MUSIC } from './xray-music';
import { type XraySound, XraySounds } from './xray-sounds';

const SOUNDS: Readonly<Record<XraySound, true>> = {
  start: true,
  nothing: true,
  found: true,
  miss: true,
  right: true,
  plaster: true,
  bright: true,
  next: true,
  help: true,
  tick: true,
  yawn: true,
  party: true,
  hello: true,
  best: true,
  photo: true,
};
const settle = () => new Promise((resolve) => setTimeout(resolve));

describe('the sounds of The X-ray Clinic', () => {
  let audio: FakeAudio;
  beforeEach(() => {
    localStorage.clear();
    audio = fakeAudio();
    vi.stubGlobal('AudioContext', audio.AudioContext);
    TestBed.configureTestingModule({ providers: [GameMusic, XraySounds] });
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.unstubAllGlobals();
  });

  it.each([
    ['game', XRAY_MUSIC],
    ['spec', SPEC_TUNE],
  ] as const)('play in the key of the %s tune', async (_, tune) => {
    TestBed.inject(GameMusic).play(tune, 0);
    const sounds = TestBed.inject(XraySounds);
    for (const kind of Object.keys(SOUNDS) as XraySound[])
      for (const level of [0, 1, 6, 100]) {
        const before = audio.started().length;
        expect(() => sounds.play(kind, level), kind).not.toThrow();
        await settle();
        expect(audio.started().length, kind).toBeGreaterThan(before);
      }
  });
});
