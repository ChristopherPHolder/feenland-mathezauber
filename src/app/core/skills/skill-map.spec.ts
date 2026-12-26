import { worlds } from '../../game-catalog';
import { ageYear, adventureLevels } from '../adventure/level-years';
import type { LevelSum } from '../play-log';
import { SKILL_AREAS, skillMap } from './skill-map';
import { type PlayedLevels, skillReport } from './skill-report';
import { SKILL_IDS, skillOf } from './skills';

const sum = (level: string, correct: number, mistakes: number, bestStars = 2): LevelSum => ({
  level,
  rounds: 1,
  seconds: 90,
  correct,
  mistakes,
  bestStars,
});
const map = (age: number | null, some: Partial<PlayedLevels> = {}) => {
  const played = { recent: [], week: [], stars: {}, ...some };
  return skillMap(worlds, skillReport(worlds, played), played, ageYear(age));
};
const stateOf = (areas: ReturnType<typeof map>, wanted: string) =>
  areas.flatMap(({ skills }) => skills).find(({ skill }) => skill === wanted)?.state;
const years = new Map(adventureLevels(worlds).map(({ id, year }) => [id, year]));

describe('skillMap', () => {
  it('has every skill in exactly one area', () => {
    const all = Object.values(SKILL_AREAS).flat();
    expect([...all].sort()).toEqual([...SKILL_IDS].sort());
  });

  it('shows a child who has played nothing everything as new, with a level for each area', () => {
    for (const age of [6, 8, 10, null]) {
      const areas = map(age);
      expect(areas).toHaveLength(6);
      for (const { skills, tried, next, id } of areas) {
        expect(tried, id).toBe(0);
        expect(
          skills.every(({ state }) => state === 'new'),
          id,
        ).toBe(true);
        expect(next, `${id} at ${age}`).not.toBeNull();
      }
    }
  });

  it('says how the played skills are going', () => {
    const areas = map(7, {
      recent: [
        sum('clock-1', 9, 1),
        sum('bakery-1', 6, 4),
        sum('market-1', 4, 6),
        sum('volt-1', 2, 1),
      ],
    });
    expect(
      ['time', 'times', 'money', 'electricity', 'nature'].map((s) => stateOf(areas, s)),
    ).toEqual(['can', 'almost', 'tricky', 'early', 'new']);
    expect(areas.map(({ id, tried }) => [id, tried])).toContainEqual(['everyday', 2]);
  });

  it('suggests only skills nobody has tried, and nothing far too hard', () => {
    const recent = [sum('dive-1', 9, 1), sum('volt-1', 9, 1), sum('planets-1', 5, 5)];
    for (const age of [6, 8]) {
      const areas = map(age, { recent });
      for (const { skills, next } of areas) {
        if (!next) continue;
        const skill = skillOf(next.level);
        expect(skills.find((entry) => entry.skill === skill)?.state).toBe('new');
        expect(years.get(next.level.id)!).toBeLessThanOrEqual(ageYear(age) + 1.6);
      }
    }
  });

  it('goes in the order schools teach things', () => {
    // Six is where pairs that make ten and seeing amounts come first.
    const next = Object.fromEntries(
      map(6).map(({ id, next }) => [id, next && skillOf(next.level)]),
    );
    expect(next).toMatchObject({ numbers: 'amounts', sums: 'ten' });
  });

  it('has nothing left to suggest in an area where everything was tried', () => {
    const levels = [
      'popup-1',
      'planets-1',
      'globe-1',
      'wild-1',
      'xray-1',
      'volt-1',
      'ray-1',
      'cog-1',
      'tub-1',
      'museum-1',
      'hotel-1',
    ];
    const recent = levels.map((id) => sum(id, 9, 1, 3));
    const world = map(8, { recent }).find(({ id }) => id === 'world')!;
    expect(world.tried).toBe(world.skills.length);
    expect(world.next).toBeNull();
  });
});
