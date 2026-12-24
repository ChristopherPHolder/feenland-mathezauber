import { TestBed } from '@angular/core/testing';
import { vi } from 'vite-plus/test';
import { Offline } from '../../core/offline/offline';
import { OfflineSettings } from './offline-settings';

describe('OfflineSettings', () => {
  function setUp() {
    const offline = TestBed.inject(Offline);
    const check = vi.spyOn(offline, 'check').mockResolvedValue();
    const takeAll = vi.spyOn(offline, 'takeAll').mockImplementation(async (on) => {
      offline.all.set(on);
      offline.packing.set(on);
    });
    const fixture = TestBed.createComponent(OfflineSettings);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const state = () => {
      fixture.detectChanges();
      return element.querySelector('.state')!.textContent;
    };
    return { offline, check, takeAll, element, state };
  }

  it('asks what is stored, takes every game along and says how far it is', () => {
    const { offline, check, takeAll, element, state } = setUp();
    expect(check).toHaveBeenCalled();
    expect(state()).toBe('');
    element.querySelector<HTMLInputElement>('[role=switch]')!.click();
    expect(takeAll).toHaveBeenCalledWith(true);
    expect(state()).toContain('Packing');
    offline.progress.set({ done: 47, total: 157 });
    // Steps of ten: a screen reader is not read every file.
    expect(state()).toBe('Packing: 40 of 157');
    expect(element.querySelector('progress')!.value).toBe(47);
    offline.ready.set(true);
    expect(state()).toContain('Ready for the journey');
    expect(element.querySelector('progress')).toBeNull();
  });

  it('says when the rest is still to come', () => {
    const { offline, state } = setUp();
    offline.all.set(true);
    expect(state()).toContain('Not everything is packed yet');
  });
});
