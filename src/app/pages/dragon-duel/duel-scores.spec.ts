import { afterEach, describe, expect, it } from 'vite-plus/test';
import { TestBed } from '@angular/core/testing';
import { DuelScores, parseDuelSave, recordDuel } from './duel-scores';

const KEY = 'feenland.duel-scores.v1';
const won = { points: 180, hearts: 2, criticals: 4, stars: 2, rematch: false };

describe('duel scores', () => {
  afterEach(() => localStorage.clear());

  it('reads a save and drops anything damaged or unknown', () => {
    expect(parseDuelSave(null)).toEqual({ best: {}, rematch: {} });
    expect(parseDuelSave({ version: 2, best: {} })).toEqual({ best: {}, rematch: {} });
    expect(
      parseDuelSave({
        version: 1,
        best: {
          'dragon-duel-1': { points: 210, hearts: 3, criticals: 5 },
          'dragon-duel-2': { points: -4, hearts: 1, criticals: 0 },
          'dragon-duel-3': { points: 150, hearts: 7, criticals: 0 },
          'dragon-duel-21': { points: 100, hearts: 0, criticals: 0 },
          'mine-1': { points: 100, hearts: 0, criticals: 0 },
        },
        rematch: { 'dragon-duel-1': 2, 'dragon-duel-4': 5, 'dragon-duel-5': 0 },
      }),
    ).toEqual({
      best: { 'dragon-duel-1': { points: 210, hearts: 3, criticals: 5 } },
      rematch: { 'dragon-duel-1': 2 },
    });
  });

  it('keeps the best duel by points and the best rematch stars', () => {
    let { save, best } = recordDuel({ best: {}, rematch: {} }, 'dragon-duel-2', won);
    expect(best).toBe(true);
    ({ save, best } = recordDuel(save, 'dragon-duel-2', { ...won, points: 150 }));
    expect(best).toBe(false);
    expect(save.best['dragon-duel-2']).toEqual({ points: 180, hearts: 2, criticals: 4 });
    expect(save.rematch).toEqual({});
    ({ save } = recordDuel(save, 'dragon-duel-2', { ...won, rematch: true, stars: 3 }));
    ({ save } = recordDuel(save, 'dragon-duel-2', { ...won, rematch: true, stars: 1 }));
    expect(save.rematch).toEqual({ 'dragon-duel-2': 3 });
  });

  it('saves on the device and gives the hub best points per level', () => {
    const scores = TestBed.inject(DuelScores);
    expect(scores.record('dragon-duel-3', won)).toBe(true);
    expect(scores.best()).toEqual({ 'dragon-duel-3': 180 });
    expect(JSON.parse(localStorage.getItem(KEY)!)).toMatchObject({
      version: 1,
      best: { 'dragon-duel-3': { points: 180 } },
    });
  });
});
