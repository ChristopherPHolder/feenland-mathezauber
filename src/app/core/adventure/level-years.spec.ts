import { describe, expect, it } from 'vite-plus/test';
import { worlds } from '../../game-catalog';
import { adventureLevels, ageYear, RATED_GAMES } from './level-years';

const games = worlds.filter((world) => world.id !== 'school').flatMap((world) => world.chapters);

describe('how hard every level is', () => {
  it('rates every game of the catalog, and none that is gone', () => {
    const missing = games.map((game) => game.id).filter((id) => !RATED_GAMES.includes(id));
    // A new game needs a row in SPANS, or the adventure guesses.
    expect(missing).toEqual([]);
    expect(RATED_GAMES.filter((id) => !games.some((game) => game.id === id))).toEqual([]);
  });

  it('leaves out the school book and games with levels of their own', () => {
    const levels = adventureLevels(worlds);
    expect(levels.length).toBeGreaterThan(100);
    expect(levels.some((level) => level.id.startsWith('zr2-'))).toBe(false);
    expect(new Set(levels.map((level) => level.id)).size).toBe(levels.length);
    expect(levels.some((level) => level.game === 'number-walls')).toBe(false);
  });

  it('gets harder along a game, and starts older children further on', () => {
    const clock = adventureLevels(worlds).filter((level) => level.game === 'clock-tower');
    expect(clock.map((level) => level.year)).toEqual(
      [...clock.map((level) => level.year)].sort((a, b) => a - b),
    );
    expect(ageYear(5)).toBeLessThan(ageYear(7));
    expect(ageYear(7)).toBeLessThan(ageYear(9));
    expect(ageYear(null)).toBeLessThan(2);
  });
});
