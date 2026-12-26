import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vite-plus/test';
import { diveStages } from './dive-levels';
import { CREATURE_IDS, creatureOf } from './dive-creatures';
import { DiveScores, parseDive } from './dive-scores';

describe('what the logbook keeps', () => {
  beforeEach(() => localStorage.clear());

  it('has an animal of its own for every level', () => {
    const all = diveStages.map(({ stage }) => creatureOf(stage));
    expect(new Set(all).size).toBe(diveStages.length);
    expect(all).toHaveLength(CREATURE_IDS.length);
  });

  it('keeps the best points, and every animal once', () => {
    const scores = TestBed.inject(DiveScores);
    expect(scores.finish(3, 120)).toEqual({ best: true, first: true });
    expect(scores.finish(3, 80)).toEqual({ best: false, first: false });
    expect(scores.finish(3, 140)).toEqual({ best: true, first: false });
    expect(scores.best()).toEqual({ 'dive-3': 140 });
    expect(scores.creatures()).toEqual([creatureOf(3)]);
    // By the number in the id, not by the place in the list.
    scores.finish(17, 60);
    expect(scores.best()).toEqual({ 'dive-3': 140, 'dive-17': 60 });
    expect(scores.creatures()).toEqual([creatureOf(3), 'pufferfish']);
  });

  it('reads only what it can trust', () => {
    const empty = { version: 1, best: {}, creatures: [] };
    for (const junk of [null, 'x', [], { version: 2, best: { 'dive-1': 5 } }, { version: 1 }])
      expect(parseDive(junk)).toEqual(empty);
    expect(
      parseDive({
        version: 1,
        best: { 'dive-1': 50, 'dive-99': 5, 'dive-2': -1, 'dive-3': 'x' },
        creatures: ['ray', 'ray', 'nobody', 7],
      }),
    ).toEqual({ version: 1, best: { 'dive-1': 50 }, creatures: ['ray'] });
  });
});
