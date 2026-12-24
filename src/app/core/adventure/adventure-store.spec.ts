import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vite-plus/test';
import { FactMemory } from '../facts/fact-memory';
import { AdventureStore, localDay, parseAdventure } from './adventure-store';
import { STORY_PAGES } from './story-length';

const MONDAY = new Date(2026, 11, 21, 9);
const TUESDAY = new Date(2026, 11, 22, 9);

describe('AdventureStore', () => {
  beforeEach(() => localStorage.clear());
  const store = () => TestBed.inject(AdventureStore);
  const ids = () =>
    store()
      .stops()
      .map((stop) => stop.levelId);

  it('keeps the same stops all day and picks new ones the next', () => {
    store().open(MONDAY);
    const monday = ids();
    expect(monday).toHaveLength(3);
    store().open(new Date(2026, 11, 21, 23, 50));
    expect(ids()).toEqual(monday);
    store().open(TUESDAY);
    expect(ids()).not.toEqual(monday);
  });

  it('finds one page with the last stop, and only one a day', () => {
    store().open(MONDAY);
    const [first, second, third] = ids();
    expect(store().finish(second!)).toBe(false);
    expect(store().next()?.levelId).toBe(first);
    expect(store().finish(second!)).toBe(false);
    expect(store().finish('not-a-stop')).toBe(false);
    expect(store().done()).toBe(1);
    store().finish(first!);
    expect(store().finish(third!)).toBe(true);
    expect(store().finished()).toBe(true);
    expect(store().pages()).toBe(1);
    expect(store().finish(third!)).toBe(false);
    expect(store().pages()).toBe(1);
  });

  it('makes a stop of three tricky facts of one table', () => {
    const facts = TestBed.inject(FactMemory);
    for (const fact of ['7 × 8', '4 × 7', '7 × 6']) facts.missed(fact, MONDAY);
    store().open(TUESDAY);
    expect(store().stops().at(-1)).toMatchObject({ levelId: 'practice-30-37', kind: 'tricky' });
  });

  it('makes no stop of only two tricky facts', () => {
    const facts = TestBed.inject(FactMemory);
    for (const fact of ['7 × 8', '4 × 7']) facts.missed(fact, MONDAY);
    store().open(TUESDAY);
    const kinds = store()
      .stops()
      .map((stop) => stop.kind);
    expect(kinds).toHaveLength(3);
    expect(kinds).not.toContain('tricky');
  });

  it('keeps the pages when days pass without playing', () => {
    store().open(MONDAY);
    ids().forEach((id) => store().finish(id));
    store().open(new Date(2027, 2, 1));
    expect(store().pages()).toBe(1);
    expect(store().done()).toBe(0);
  });

  it('stops at the last page', () => {
    localStorage.setItem(
      'feenland.adventure.v1',
      JSON.stringify({ version: 1, day: '', stops: [], pages: STORY_PAGES, recent: [] }),
    );
    store().open(MONDAY);
    expect(ids().map((id) => store().finish(id))).toEqual([false, false, false]);
    expect(store().pages()).toBe(STORY_PAGES);
    expect(store().finished()).toBe(true);
  });

  it('survives a broken save, and one with levels that are gone', () => {
    expect(parseAdventure('nonsense').stops).toEqual([]);
    expect(parseAdventure({ version: 1, pages: 900, stops: [{}, null], recent: [4] })).toEqual({
      version: 1,
      day: '',
      stops: [],
      pages: STORY_PAGES,
      recent: [],
    });
    localStorage.setItem(
      'feenland.adventure.v1',
      JSON.stringify({
        version: 1,
        day: localDay(MONDAY),
        stops: [{ levelId: 'gone-1', kind: 'new', done: false }],
        pages: 2,
        recent: [],
      }),
    );
    store().open(MONDAY);
    expect(ids()).toHaveLength(3);
    expect(ids()).not.toContain('gone-1');
    expect(store().pages()).toBe(2);
  });
});
