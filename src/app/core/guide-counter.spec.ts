import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import { guideCounter, guideMayRingChoices } from './guide-counter';

const counter = (key: string) => TestBed.runInInjectionContext(() => guideCounter(key));

describe('guideCounter', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('counts finished turns per key on the device', () => {
    const market = counter('test.market-guided');
    const other = counter('test.other-guided');
    expect(market.count()).toBe(0);
    expect(market.add()).toBe(1);
    expect(market.add()).toBe(2);
    expect(counter('test.market-guided').count()).toBe(2);
    expect(other.count()).toBe(0);
  });

  it('keeps counting for this visit when device storage refuses writes', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });
    const guide = counter('test.full-guided');
    expect(guide.add()).toBe(1);
    expect(guide.add()).toBe(2);
    expect(guide.count()).toBe(2);
  });
});

describe('guideMayRingChoices', () => {
  it('lets the halo ring the choices only until one has been tried', () => {
    expect(guideMayRingChoices([])).toBe(true);
    expect(guideMayRingChoices([3])).toBe(false);
    expect(guideMayRingChoices(['left', 'right'])).toBe(false);
  });
});
