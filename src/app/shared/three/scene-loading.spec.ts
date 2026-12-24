import { Component, inject, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { countdown } from '../countdown';
import { SceneLoading, whenSceneShows } from './scene-loading';

@Component({ template: '' })
class Game {
  readonly scenes = inject(SceneLoading);
  readonly whenSceneShows = whenSceneShows();
  readonly timer = countdown(() => this.ended.set(true));
  readonly ended = signal(false);
}

function game() {
  const fixture = TestBed.createComponent(Game);
  fixture.detectChanges();
  return { fixture, game: fixture.componentInstance };
}

describe('SceneLoading', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('is active until every scene that began has shown', () => {
    const scenes = TestBed.inject(SceneLoading);
    const first = scenes.begin();
    const second = scenes.begin();
    first();
    first();
    expect(scenes.active()).toBe(true);
    second();
    expect(scenes.active()).toBe(false);
  });

  it('holds a round timer while a scene loads', () => {
    vi.useFakeTimers();
    const { fixture, game: host } = game();
    host.timer.start(5);
    const shows = host.scenes.begin();
    fixture.detectChanges();
    vi.advanceTimersByTime(10_000);
    expect(host.ended()).toBe(false);
    expect(host.timer.secondsLeft()).toBe(5);
    shows();
    fixture.detectChanges();
    vi.advanceTimersByTime(5000);
    expect(host.ended()).toBe(true);
  });

  it('starts a round at once where there is no 3D', () => {
    const run = vi.fn();
    game().game.whenSceneShows(run);
    expect(run).toHaveBeenCalledTimes(1);
  });

  it('starts a round when its scene shows, and only the latest one', async () => {
    vi.stubGlobal('WebGL2RenderingContext', class {});
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({} as RenderingContext);
    const { fixture, game: host } = game();
    const shows = host.scenes.begin();
    const [old, run] = [vi.fn(), vi.fn()];
    host.whenSceneShows(old);
    host.whenSceneShows(run);
    await fixture.whenStable();
    expect(run).not.toHaveBeenCalled();
    shows();
    await fixture.whenStable();
    expect(run).toHaveBeenCalledTimes(1);
    expect(old).not.toHaveBeenCalled();
  });

  it('drops a waiting start when it is cancelled', async () => {
    vi.stubGlobal('WebGL2RenderingContext', class {});
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({} as RenderingContext);
    const { fixture, game: host } = game();
    const shows = host.scenes.begin();
    const run = vi.fn();
    host.whenSceneShows(run);
    await fixture.whenStable();
    host.whenSceneShows.cancel();
    shows();
    await fixture.whenStable();
    expect(run).not.toHaveBeenCalled();
    host.whenSceneShows(run);
    await fixture.whenStable();
    expect(run).toHaveBeenCalledTimes(1);
  });
});
