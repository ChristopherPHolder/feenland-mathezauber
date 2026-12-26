import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vite-plus/test';
import { theatreLevels, TOTAL_STAGES } from './theatre-levels';
import { parseTheatre, TheatreScores } from './theatre-scores';

describe('what the theatre remembers', () => {
  beforeEach(() => localStorage.clear());

  it('starts with an empty foyer', () => {
    const scores = TestBed.inject(TheatreScores);
    expect(scores.posters()).toBe(0);
    expect(scores.wall()).toHaveLength(TOTAL_STAGES);
    // The posters hang as the levels are played, not by their numbers.
    expect(scores.wall().map(({ stage }) => `theatre-${stage}`)).toEqual(
      theatreLevels.map(({ id }) => id),
    );
    expect(scores.wall().every(({ stars }) => stars === 0)).toBe(true);
  });

  it('hangs a poster for a finished level and gilds it for three stars', () => {
    const scores = TestBed.inject(TheatreScores);
    expect(scores.finish('theatre-2', 120, 2)).toEqual({ best: true, poster: 'new' });
    expect(scores.finish('theatre-2', 110, 2)).toEqual({ best: false, poster: null });
    expect(scores.finish('theatre-2', 200, 3)).toEqual({ best: true, poster: 'gold' });
    // A weaker show later takes nothing away.
    expect(scores.finish('theatre-2', 60, 1)).toEqual({ best: false, poster: null });
    expect(scores.best()['theatre-2']).toBe(200);
    expect(scores.wall().find(({ stage }) => stage === 2)!.stars).toBe(3);
    expect(scores.posters()).toBe(1);
  });

  it('reads only what it wrote', () => {
    const empty = { version: 1, best: {}, posters: {} };
    for (const junk of [null, 'x', [], {}, { version: 2, best: { 'theatre-1': 5 } }])
      expect(parseTheatre(junk)).toEqual(empty);
    expect(
      parseTheatre({
        version: 1,
        best: {
          'theatre-1': 50,
          'theatre-21': 9,
          'theatre-20': 70,
          'bridge-1': 9,
          'theatre-3': -1,
          'theatre-4': 'a',
        },
        posters: { 'theatre-1': 3, 'theatre-2': 4, 'theatre-3': 0 },
      }),
    ).toEqual({
      version: 1,
      best: { 'theatre-1': 50, 'theatre-20': 70 },
      posters: { 'theatre-1': 3 },
    });
  });
});
