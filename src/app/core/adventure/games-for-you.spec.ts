import { describe, expect, it } from 'vite-plus/test';
import { worlds } from '../../game-catalog';
import { emptyProgress } from '../catalog';
import { type GamesForYouInput, gamesForYou, GO_ON, SHELF } from './games-for-you';
import { ageYear, levelYear } from './level-years';

const shelf = (over: Partial<GamesForYouInput> = {}) =>
  gamesForYou({
    catalog: worlds,
    progress: emptyProgress,
    played: [],
    start: ageYear(7),
    today: [],
    seed: '2026-12-25p1',
    ...over,
  });
const withStars = (stars: Record<string, number>) => ({
  ...emptyProgress,
  completed: Object.keys(stars),
  stars,
});
const names = (games: ReturnType<typeof shelf>) => games.map((game) => game.chapter.id);

describe('the games Home shows a child', () => {
  it('fills the shelf with different new games for somebody who has not played yet', () => {
    for (const age of [5, 6, 7, 8, 10, null])
      for (let day = 1; day <= 28; day++) {
        const start = ageYear(age);
        const games = shelf({ start, seed: `2026-12-${day}` });
        expect(new Set(names(games)).size).toBe(SHELF);
        expect(games.every((game) => game.kind === 'new')).toBe(true);
        expect(new Set(games.map((game) => game.world.id)).size).toBeGreaterThanOrEqual(3);
        for (const game of games) {
          expect(game.world.id).not.toBe('school');
          const far = Math.abs(levelYear(game.chapter, game.level) - start);
          expect(far, `${game.level.id} at age ${age}`).toBeLessThan(1.25);
        }
      }
  });

  it('begins a new game at its first level, unless that is far too easy', () => {
    const first = (game: ReturnType<typeof shelf>[number]) => game.level === game.chapter.levels[0];
    expect(shelf({ start: ageYear(6) }).every(first)).toBe(true);
    expect(shelf({ start: ageYear(9) }).some((game) => !first(game))).toBe(true);
  });

  it('starts with the games played last, the newest first, and always has something new', () => {
    const levels = ['crocodile-1', 'clock-1', 'potion-1', 'market-1', 'bridge-1', 'scales-1'];
    const progress = withStars(Object.fromEntries(levels.map((id) => [id, 3])));
    const games = shelf({ progress, played: ['potion-1', 'clock-1', 'potion-1', 'crocodile-1'] });
    expect(names(games).slice(0, 3)).toEqual(['potions', 'clock-tower', 'compare-crocodile']);
    expect(games.map((game) => game.kind)).toEqual([
      ...Array<string>(GO_ON).fill('on'),
      ...Array<string>(SHELF - GO_ON).fill('new'),
    ]);
  });

  it('goes on where it went well and offers a level again where it did not', () => {
    const next = (stars: Record<string, number>, played: string) =>
      shelf({ progress: withStars(stars), played: [played] })[0]?.level.id;
    expect(next({ 'crocodile-1': 3 }, 'crocodile-1')).toBe('crocodile-2');
    expect(next({ 'crocodile-1': 1 }, 'crocodile-1')).toBe('crocodile-1');
    // Played out of order: on from there, not back to the start.
    const [, , , fourth, fifth, sixth] = worlds
      .flatMap((world) => world.chapters)
      .find((chapter) => chapter.id === 'compare-crocodile')!
      .levels.map((level) => level.id);
    expect(next({ [fourth!]: 2, [fifth!]: 3 }, fourth!)).toBe(sixth);
    // A round that was lost is written down too, without stars.
    expect(next({}, 'clock-3')).toBe('clock-3');
  });

  it('shows games to go on with when every game is known', () => {
    const all = worlds
      .flatMap((world) => world.chapters)
      .flatMap((chapter) => chapter.levels.filter((level) => !level.playtest));
    const games = shelf({ progress: withStars(Object.fromEntries(all.map(({ id }) => [id, 3]))) });
    expect(games).toHaveLength(SHELF);
    expect(games.every((game) => game.kind === 'on')).toBe(true);
  });

  it('leaves out as new what today’s adventure offers already', () => {
    const first = names(shelf());
    const others = names(shelf({ today: first.slice(0, 3) }));
    for (const game of first.slice(0, 3)) expect(others).not.toContain(game);
  });

  it('keeps its choice for the day, also after one of the games was played', () => {
    const before = names(shelf());
    expect(names(shelf())).toEqual(before);
    const played = shelf().at(0)!.level.id;
    const after = names(shelf({ progress: withStars({ [played]: 1 }), played: [played] }));
    expect(new Set(after)).toEqual(new Set(before));
    const week = Array.from({ length: 7 }, (_, day) => names(shelf({ seed: `day ${day}` })));
    expect(new Set(week.flat()).size).toBeGreaterThan(SHELF + 3);
  });
});
