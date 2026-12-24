import { describe, expect, it } from 'vite-plus/test';
import { worlds } from '../../game-catalog';
import { seeded } from '../random';
import { adventureLevels, ageYear } from './level-years';
import { childYear, planAdventure, type PlanInput, STRETCH } from './plan-adventure';

const levels = adventureLevels(worlds);
const find = (id: string) => levels.find((level) => level.id === id)!;

function plan(over: Partial<PlanInput> = {}, seed = 1) {
  const stars = over.stars ?? {};
  return planAdventure({
    levels,
    stars,
    completed: new Set(Object.keys(stars)),
    start: ageYear(7),
    recent: [],
    random: seeded(seed),
    ...over,
  });
}

describe('planning the adventure', () => {
  it('is three stops in three different games, whoever plays', () => {
    const all = Object.fromEntries(levels.map((level) => [level.id, 3]));
    const some = Object.fromEntries(
      levels
        .filter((_, index) => index % 5 === 0)
        .map((level, index) => [level.id, 1 + (index % 3)]),
    );
    for (const stars of [{}, some, all])
      for (let seed = 1; seed <= 40; seed++)
        for (const age of [5, 7, 10, null]) {
          const stops = plan({ stars, start: ageYear(age) }, seed);
          expect(stops).toHaveLength(3);
          expect(new Set(stops.map((stop) => find(stop.levelId).game)).size).toBe(3);
        }
  });

  it('ends with the level that brings back what is due, but not two days running', () => {
    const tricky = 'practice-30-37';
    const { game } = find(tricky);
    for (let seed = 1; seed <= 20; seed++) {
      const stops = plan({ tricky }, seed);
      expect(stops[2]).toEqual({ levelId: tricky, kind: 'tricky' });
      expect(stops.filter((stop) => find(stop.levelId).game === game)).toHaveLength(1);
      const next = plan({ tricky, recent: [game, 'scales', 'mine'] }, seed);
      expect(next.map((stop) => stop.kind)).not.toContain('tricky');
    }
  });

  it('never sends a new child to something far too hard', () => {
    for (let seed = 1; seed <= 60; seed++)
      for (const age of [5, 6, 7, 8, null]) {
        const start = ageYear(age);
        for (const stop of plan({ start }, seed))
          expect(find(stop.levelId).year).toBeLessThanOrEqual(start + STRETCH);
      }
  });

  it('warms up with something won, brings something new, then goes for more stars', () => {
    const stars = { 'clock-1': 3, 'clock-2': 3, 'crocodile-1': 3, 'market-1': 1 };
    const [warmup, fresh, again] = plan({ stars });
    expect(warmup!.kind).toBe('warmup');
    expect(stars).toHaveProperty([warmup!.levelId], 3);
    expect(fresh!.kind).toBe('new');
    expect(stars).not.toHaveProperty([fresh!.levelId]);
    expect(again).toEqual({ levelId: 'market-1', kind: 'again' });
  });

  it('lets the games of the last days rest', () => {
    const first = plan({}, 3).map((stop) => find(stop.levelId).game);
    const second = plan({ recent: first }, 3).map((stop) => find(stop.levelId).game);
    expect(second.filter((game) => first.includes(game))).toEqual([]);
  });

  it('comes past many games over two weeks', () => {
    const met = new Set<string>();
    let recent: string[] = [];
    const stars: Record<string, number> = {};
    for (let day = 1; day <= 14; day++) {
      const stops = plan({ stars: { ...stars }, recent }, day);
      const games = stops.map((stop) => find(stop.levelId).game);
      games.forEach((game) => met.add(game));
      for (const stop of stops) stars[stop.levelId] = Math.max(2, stars[stop.levelId] ?? 0);
      recent = [...new Set([...games, ...recent])].slice(0, 12);
    }
    expect(met.size).toBeGreaterThanOrEqual(12);
  });

  it('plans the same day for the same child', () => {
    expect(plan({}, 9)).toEqual(plan({}, 9));
  });

  it('moves on with three things done well, not with one lucky level', () => {
    const hard = levels.filter((level) => level.year > 2.6).slice(0, 3);
    const stars = (count: number) =>
      Object.fromEntries(hard.slice(0, count).map((level) => [level.id, 3]));
    expect(childYear({ levels, stars: stars(1), start: 1.2 })).toBe(1.2);
    expect(childYear({ levels, stars: stars(3), start: 1.2 })).toBeGreaterThan(2.6);
  });
});
