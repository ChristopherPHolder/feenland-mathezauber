import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vite-plus/test';
import { fairStages } from './fair-stages';
import { FairScores, parseFair, partOfLevel } from './fair-scores';
import { FAIR_PARTS } from './fair-things';

const KEY = 'feenland.fair.v1';

describe('the lights of the fair', () => {
  beforeEach(() => localStorage.clear());

  it('has one part for every level', () => {
    expect(FAIR_PARTS).toHaveLength(fairStages.length);
    expect(new Set(fairStages.map(({ stage }) => partOfLevel(`fair-${stage}`))).size).toBe(20);
  });

  it('lights a part with the first finished round and keeps the best score', () => {
    const scores = TestBed.inject(FairScores);
    expect(scores.lit()).toEqual([]);
    expect(scores.finish('fair-3', 90)).toEqual({ best: true, first: true });
    expect(scores.finish('fair-3', 70)).toEqual({ best: false, first: false });
    expect(scores.finish('fair-3', 120)).toEqual({ best: true, first: false });
    expect(scores.finish('fair-1', 40).first).toBe(true);
    expect(scores.lit()).toEqual([partOfLevel('fair-1'), partOfLevel('fair-3')]);
    expect(parseFair(JSON.parse(localStorage.getItem(KEY)!)).best).toEqual({
      'fair-1': 40,
      'fair-3': 120,
    });
  });

  it('lists the lights in the order the levels are played', () => {
    const scores = TestBed.inject(FairScores);
    for (const id of ['fair-3', 'fair-13', 'fair-20', 'fair-2']) scores.finish(id, 10);
    expect(scores.lit()).toEqual(['fair-2', 'fair-13', 'fair-3', 'fair-20'].map(partOfLevel));
  });

  it('drops what it cannot read', () => {
    for (const broken of [null, 3, 'x', [], {}, { version: 2, best: { 'fair-1': 3 } }])
      expect(parseFair(broken).best).toEqual({});
    expect(
      parseFair({
        version: 1,
        best: { 'fair-1': 10, 'fair-21': 5, 'fair-2': -1, 'fair-4': 'a', other: 2 },
      }).best,
    ).toEqual({ 'fair-1': 10 });
  });
});
