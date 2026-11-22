import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { demoFilm } from './demo-film';

@Component({ template: '' })
class Host {
  durations = [100, 200, 300];
  readonly film = demoFilm(() => this.durations);
}

@Component({ template: '' })
class Still {
  readonly film = demoFilm(() => [100, 100], { autoplay: false });
}

describe('demoFilm', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  const mount = <T>(type: new () => T) => {
    const fixture = TestBed.createComponent(type);
    fixture.detectChanges();
    return fixture;
  };

  it('starts once rendered and steps through its shots, resting on the last', () => {
    const { film } = mount(Host).componentInstance;
    expect(film.playing()).toBe(true);
    expect(film.step()).toBe(0);
    vi.advanceTimersByTime(99);
    expect(film.step()).toBe(0);
    vi.advanceTimersByTime(1);
    expect(film.step()).toBe(1);
    vi.advanceTimersByTime(200);
    expect(film.step()).toBe(2);
    expect(film.playing()).toBe(false);
    vi.advanceTimersByTime(1000);
    expect(film.step()).toBe(2);
  });

  it('pauses, resumes, and replays from the start once it has ended', () => {
    const { film } = mount(Host).componentInstance;
    vi.advanceTimersByTime(100);
    film.toggle();
    expect(film.playing()).toBe(false);
    vi.advanceTimersByTime(1000);
    expect(film.step()).toBe(1);
    film.toggle();
    vi.advanceTimersByTime(200);
    expect(film.step()).toBe(2);
    film.toggle();
    expect(film.step()).toBe(0);
    expect(film.playing()).toBe(true);
  });

  it('replays from a given shot', () => {
    const { film } = mount(Host).componentInstance;
    film.replayFrom(1);
    expect(film.step()).toBe(1);
    vi.advanceTimersByTime(200);
    expect(film.step()).toBe(2);
  });

  it('can wait for the child to press play', () => {
    const { film } = mount(Still).componentInstance;
    expect(film.playing()).toBe(false);
    film.play();
    vi.advanceTimersByTime(100);
    expect(film.step()).toBe(1);
  });

  it('stops when the game leaves', () => {
    const fixture = mount(Host);
    const { film } = fixture.componentInstance;
    fixture.destroy();
    vi.advanceTimersByTime(1000);
    expect(film.step()).toBe(0);
  });
});
