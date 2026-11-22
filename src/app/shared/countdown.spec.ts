import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { countdown } from './countdown';

@Component({ template: '' })
class Host {
  ended = 0;
  readonly timer = countdown(() => this.ended++);
}

describe('countdown', () => {
  let hidden = false;
  beforeEach(() => {
    vi.useFakeTimers();
    hidden = false;
    vi.spyOn(document, 'hidden', 'get').mockImplementation(() => hidden);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  const mount = () => TestBed.createComponent(Host).componentInstance;
  const setHidden = (value: boolean) => {
    hidden = value;
    document.dispatchEvent(new Event('visibilitychange'));
  };

  it('counts down in whole seconds and ends once', () => {
    const host = mount();
    host.timer.start(3);
    expect(host.timer.total()).toBe(3);
    expect(host.timer.secondsLeft()).toBe(3);
    expect(host.timer.share()).toBe(1);
    vi.advanceTimersByTime(1250);
    expect(host.timer.secondsLeft()).toBe(2);
    expect(host.timer.share()).toBeCloseTo(0.583, 2);
    vi.advanceTimersByTime(2000);
    expect(host.timer.secondsLeft()).toBe(0);
    expect(host.ended).toBe(1);
    vi.advanceTimersByTime(5000);
    expect(host.ended).toBe(1);
  });

  it('says whether it is counting right now', () => {
    const host = mount();
    expect(host.timer.running()).toBe(false);
    host.timer.start(3);
    expect(host.timer.running()).toBe(true);
    host.timer.hold('film');
    expect(host.timer.running()).toBe(false);
    host.timer.release('film');
    expect(host.timer.running()).toBe(true);
    vi.advanceTimersByTime(3500);
    expect(host.timer.running()).toBe(false);
    host.timer.start(3);
    host.timer.stop();
    expect(host.timer.running()).toBe(false);
  });

  it('holds while the tab is hidden', () => {
    const host = mount();
    host.timer.start(2);
    vi.advanceTimersByTime(1000);
    setHidden(true);
    vi.advanceTimersByTime(10_000);
    expect(host.ended).toBe(0);
    setHidden(false);
    expect(host.timer.secondsLeft()).toBe(1);
    vi.advanceTimersByTime(1000);
    expect(host.ended).toBe(1);
  });

  it('holds until every reason is released', () => {
    const host = mount();
    host.timer.start(2);
    host.timer.hold('coach');
    host.timer.hold('pause');
    vi.advanceTimersByTime(5000);
    host.timer.release('coach');
    vi.advanceTimersByTime(5000);
    expect(host.ended).toBe(0);
    host.timer.release('pause');
    vi.advanceTimersByTime(2000);
    expect(host.ended).toBe(1);
  });

  it('starts held when the tab is hidden, and a hold from before still applies', () => {
    const host = mount();
    host.timer.hold('coach');
    host.timer.start(1);
    vi.advanceTimersByTime(5000);
    expect(host.timer.secondsLeft()).toBe(1);
    host.timer.release('coach');
    vi.advanceTimersByTime(1000);
    expect(host.ended).toBe(1);
  });

  it('stops without ending, and clears', () => {
    const host = mount();
    host.timer.start(1);
    host.timer.stop();
    vi.advanceTimersByTime(5000);
    expect(host.ended).toBe(0);
    expect(host.timer.total()).toBe(1);
    host.timer.release('anything');
    vi.advanceTimersByTime(5000);
    expect(host.ended).toBe(0);
    host.timer.clear();
    expect(host.timer.total()).toBe(0);
    expect(host.timer.share()).toBe(0);
  });

  it('treats 0 seconds as no timer', () => {
    const host = mount();
    host.timer.start(0);
    vi.advanceTimersByTime(1000);
    expect(host.ended).toBe(0);
    expect(host.timer.total()).toBe(0);
  });

  it('stops when the game leaves', () => {
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.timer.start(1);
    fixture.destroy();
    vi.advanceTimersByTime(5000);
    expect(fixture.componentInstance.ended).toBe(0);
  });
});
