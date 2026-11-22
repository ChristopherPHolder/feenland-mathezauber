import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { createEnvironmentInjector, EnvironmentInjector } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { fakeAudio, type FakeAudio } from '../../core/audio/fake-audio';
import { PlaytestStore } from '../../core/playtest-store';
import { GameMusic } from '../../shared/game-music';
import { clinkLift, MarketSounds } from './market-sounds';

describe('MarketSounds', () => {
  let audio: FakeAudio;
  beforeEach(() => {
    localStorage.clear();
    audio = fakeAudio();
    vi.stubGlobal('AudioContext', audio.AudioContext);
    TestBed.configureTestingModule({ providers: [GameMusic, MarketSounds] });
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.unstubAllGlobals();
  });

  const settle = () => new Promise((resolve) => setTimeout(resolve));

  it('plays through the shared engine and leaves its context open', async () => {
    const game = createEnvironmentInjector(
      [GameMusic, MarketSounds],
      TestBed.inject(EnvironmentInjector),
    );
    const sounds = game.get(MarketSounds);
    sounds.play('till');
    sounds.money(200);
    sounds.money(500, true);
    await settle();
    expect(audio.contexts).toHaveLength(1);
    expect(audio.started().length).toBeGreaterThan(10);
    game.destroy();
    expect(audio.contexts[0].state).toBe('running');
  });

  it('rings small coins higher than big ones', () => {
    expect(clinkLift(10)).toBeGreaterThan(clinkLift(100));
    expect(clinkLift(200)).toBeLessThan(clinkLift(100));
  });

  it('climbs the scale with the streak', async () => {
    const sounds = TestBed.inject(MarketSounds);
    sounds.play('chime', 0);
    await settle();
    const first = audio.frequencies()[0];
    const count = audio.frequencies().length;
    sounds.play('chime', 4);
    await settle();
    expect(audio.frequencies()[count]).toBeGreaterThan(first);
  });

  it('follows the effects switch, and the header button switches all sound', async () => {
    const settings = TestBed.inject(PlaytestStore);
    const sounds = TestBed.inject(MarketSounds);
    expect(sounds.enabled).toBe(true);
    sounds.toggle();
    expect(settings.audio().music).toBe(false);
    expect(settings.audio().effects).toBe(false);
    expect(sounds.enabled).toBe(false);
    sounds.play('till');
    await settle();
    expect(audio.started()).toHaveLength(0);
  });
});
