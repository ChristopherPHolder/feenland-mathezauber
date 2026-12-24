import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vite-plus/test';
import { ALL_STAMPS, parsePost, PostScores, SERIES } from './post-scores';
import { VILLAGERS } from './post-village';

describe('what the post remembers', () => {
  beforeEach(() => localStorage.clear());

  it('starts with an empty album', () => {
    const scores = TestBed.inject(PostScores);
    expect(scores.stamps()).toBe(0);
    expect(scores.album()).toEqual(VILLAGERS.map((who) => ({ who, count: 0 })));
    expect(ALL_STAMPS).toBe(40);
  });

  it('gives the stamps of a series one after the other, until it is complete', () => {
    const scores = TestBed.inject(PostScores);
    for (let nr = 0; nr < SERIES; nr++) expect(scores.collect('fox')).toEqual({ who: 'fox', nr });
    expect(scores.collect('fox')).toBeNull();
    expect(scores.collect('owl')).toEqual({ who: 'owl', nr: 0 });
    expect(scores.stamps()).toBe(SERIES + 1);
  });

  it('keeps the best points of each level', () => {
    const scores = TestBed.inject(PostScores);
    expect(scores.finish('post-2', 120)).toBe(true);
    expect(scores.finish('post-2', 110)).toBe(false);
    expect(scores.finish('post-2', 120)).toBe(false);
    expect(scores.finish('post-14', 90)).toBe(true);
    expect(scores.best()).toEqual({ 'post-2': 120, 'post-14': 90 });
  });

  it('reads only what it wrote', () => {
    const empty = { version: 1, best: {}, album: {} };
    for (const junk of [null, 'x', [], {}, { version: 2, best: { 'post-1': 5 } }])
      expect(parsePost(junk)).toEqual(empty);
    expect(
      parsePost({
        version: 1,
        best: { 'post-1': 50, 'post-15': 9, 'theatre-1': 9, 'post-3': -1, 'post-4': 'a' },
        album: { fox: 5, owl: 6, dragon: 1, bear: 2 },
      }),
    ).toEqual({ version: 1, best: { 'post-1': 50 }, album: { fox: 5, bear: 2 } });
  });
});
