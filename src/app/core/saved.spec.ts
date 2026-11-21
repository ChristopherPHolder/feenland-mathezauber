import { isSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { saved } from './saved';

const KEY = 'feenland.saved-spec';
const parseCount = (stored: unknown) =>
  typeof stored === 'object' && stored && typeof (stored as { n?: unknown }).n === 'number'
    ? { n: (stored as { n: number }).n }
    : { n: 0 };

describe('saved', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
  afterEach(() => vi.restoreAllMocks());

  const create = <T>(make: () => T) => TestBed.runInInjectionContext(make);

  it('starts from parse(null) when nothing is saved', () => {
    const value = create(() => saved(KEY, parseCount));
    expect(value()).toEqual({ n: 0 });
    expect(isSignal(value)).toBe(true);
  });

  it('restores and writes JSON', () => {
    localStorage.setItem(KEY, JSON.stringify({ n: 4 }));
    const value = create(() => saved(KEY, parseCount));
    expect(value()).toEqual({ n: 4 });
    value.update(({ n }) => ({ n: n + 1 }));
    expect(value()).toEqual({ n: 5 });
    expect(JSON.parse(localStorage.getItem(KEY)!)).toEqual({ n: 5 });
  });

  it('hands parse null for a damaged save', () => {
    localStorage.setItem(KEY, '{not json');
    const parse = vi.fn(parseCount);
    create(() => saved(KEY, parse));
    expect(parse).toHaveBeenCalledWith(null);
  });

  it('hands parse null when storage cannot be read', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    expect(create(() => saved(KEY, parseCount))()).toEqual({ n: 0 });
  });

  it('keeps the value for this visit and flags saveFailed when writing fails', () => {
    const value = create(() => saved(KEY, parseCount));
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('full');
    });
    value.set({ n: 2 });
    expect(value()).toEqual({ n: 2 });
    expect(value.saveFailed()).toBe(true);
    setItem.mockRestore();
    value.set({ n: 3 });
    expect(value.saveFailed()).toBe(false);
  });

  it('stores raw text in text format', () => {
    localStorage.setItem(KEY, 'calm');
    const pace = create(() =>
      saved(KEY, (stored) => (stored === 'calm' ? 'calm' : 'normal'), { format: 'text' }),
    );
    expect(pace()).toBe('calm');
    pace.set('normal');
    expect(localStorage.getItem(KEY)).toBe('normal');
  });

  it('can keep a value for this tab only', () => {
    const value = create(() => saved(KEY, parseCount, { area: 'session' }));
    value.set({ n: 1 });
    expect(sessionStorage.getItem(KEY)).toBe('{"n":1}');
    expect(localStorage.getItem(KEY)).toBeNull();
  });
});
