import { TestBed } from '@angular/core/testing';
import { vi } from 'vite-plus/test';
import { Offline } from '../core/offline/offline';
import { NOTE_MS, OfflineNotice } from './offline-notice';

describe('OfflineNotice', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  function setUp() {
    const fixture = TestBed.createComponent(OfflineNotice);
    const offline = TestBed.inject(Offline);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const note = () => element.querySelector('[role=status]')!.textContent.trim();
    const see = () => fixture.detectChanges();
    return { fixture, offline, element, note, see };
  }

  it('says once that there is no internet, and goes away by itself', async () => {
    const { offline, note, see } = setUp();
    expect(note()).toBe('');
    offline.online.set(false);
    see();
    see();
    expect(note()).toContain('No internet');
    await vi.advanceTimersByTimeAsync(NOTE_MS);
    see();
    expect(note()).toBe('');
  });

  it('waits until a game is over', () => {
    const { fixture, offline, note, see } = setUp();
    fixture.componentRef.setInput('playing', true);
    offline.online.set(false);
    see();
    see();
    expect(note()).toBe('');
    fixture.componentRef.setInput('playing', false);
    see();
    see();
    expect(note()).toContain('No internet');
  });

  it('offers other games when one is not on the device', () => {
    const { offline, element, see } = setUp();
    const leave = vi.spyOn(offline, 'leaveMissing').mockImplementation(() => undefined);
    offline.missing.set(true);
    see();
    const dialog = element.querySelector('ui-coach-dialog')!;
    expect(dialog.textContent).toContain('This one isn’t here yet');
    dialog.querySelector('button')!.click();
    expect(leave).toHaveBeenCalled();
  });
});
