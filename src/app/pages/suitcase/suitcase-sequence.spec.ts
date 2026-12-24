import {
  createEnvironmentInjector,
  EnvironmentInjector,
  runInInjectionContext,
} from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { type Sequence, sequence } from './suitcase-sequence';

describe('a scripted scene', () => {
  let script: Sequence;
  let injector: EnvironmentInjector;
  let log: string[];
  const beat = (name: string, after: number) => ({ after, run: () => void log.push(name) });
  beforeEach(() => {
    vi.useFakeTimers();
    log = [];
    injector = createEnvironmentInjector(
      [],
      TestBed.inject(EnvironmentInjector),
    ) as EnvironmentInjector;
    script = runInInjectionContext(injector, () => sequence());
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('plays its beats one after another', () => {
    script.play([beat('hat', 100), beat('ball', 200)]);
    vi.advanceTimersByTime(99);
    expect(log).toEqual([]);
    vi.advanceTimersByTime(1);
    expect(log).toEqual(['hat']);
    vi.advanceTimersByTime(200);
    expect(log).toEqual(['hat', 'ball']);
  });

  it('waits while held and carries on with the time that was left', () => {
    script.play([beat('hat', 100)]);
    vi.advanceTimersByTime(60);
    script.hold('coach');
    script.hold('other');
    vi.advanceTimersByTime(5000);
    script.release('coach');
    vi.advanceTimersByTime(5000);
    expect(log).toEqual([]);
    script.release('other');
    vi.advanceTimersByTime(39);
    expect(log).toEqual([]);
    vi.advanceTimersByTime(1);
    expect(log).toEqual(['hat']);
  });

  it('never plays the list to a hidden tab', () => {
    const state = vi.spyOn(document, 'visibilityState', 'get');
    script.play([beat('hat', 100)]);
    state.mockReturnValue('hidden');
    document.dispatchEvent(new Event('visibilitychange'));
    vi.advanceTimersByTime(1000);
    expect(log).toEqual([]);
    state.mockReturnValue('visible');
    document.dispatchEvent(new Event('visibilitychange'));
    vi.advanceTimersByTime(100);
    expect(log).toEqual(['hat']);
  });

  it('lets a beat play the next scene, and stops when the game is left', () => {
    script.play([
      { after: 10, run: () => script.play([beat('new', 10), beat('later', 10)]) },
      beat('old', 10),
    ]);
    vi.advanceTimersByTime(20);
    expect(log).toEqual(['new']);
    injector.destroy();
    vi.advanceTimersByTime(1000);
    expect(log).toEqual(['new']);
  });
});
