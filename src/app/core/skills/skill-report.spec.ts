import { worlds } from '../../game-catalog';
import type { LevelSum } from '../play-log';
import { MIN_TASKS, type PlayedLevels, skillReport } from './skill-report';
import { SKILL_IDS, skillOf } from './skills';

const sum = (level: string, correct: number, mistakes: number, bestStars = 2): LevelSum => ({
  level,
  rounds: 1,
  seconds: 90,
  correct,
  mistakes,
  bestStars,
});
const report = (played: Partial<PlayedLevels>) =>
  skillReport(worlds, { recent: [], week: [], stars: {}, ...played });
const names = (results: readonly { readonly skill: string }[]) => results.map((r) => r.skill);

const levels = worlds.flatMap((world) => world.chapters).flatMap((chapter) => chapter.levels);
const skill = (id: string) => skillOf(levels.find((level) => level.id === id)!);

describe('skillOf', () => {
  it('knows the skill of every level in the catalog, so nothing played goes missing', () => {
    expect(levels.length).toBeGreaterThan(600);
    expect(levels.filter((level) => !skillOf(level)).map((level) => level.id)).toEqual([]);
  });

  it('uses every skill it names', () => {
    expect(new Set(levels.map(skillOf))).toEqual(new Set(SKILL_IDS));
  });

  it('follows what a level practises, not which game it is in', () => {
    expect(['bakery-4', 'unicorn-race-8', 'practice-30-37', 'dragon-duel-6'].map(skill)).toEqual(
      Array.from({ length: 4 }, () => 'times'),
    );
    expect(skill('practice-30-4')).toBe('plus20');
    expect(skill('practice-30-16')).toBe('plus100');
    expect(skill('clock-5')).toBe('time');
    expect(skill('scales-7')).toBe('weight');
    expect(skill('bridge-2')).toBe('length');
    expect(skill('weaver-4')).toBe('patterns');
    expect(skill('fair-4')).toBe('chance');
    expect(skill('fair-11')).toBe('combinations');
    expect(skill('calendar-12')).toBe('calendar');
    expect(skill('pasture-3')).toBe('area');
    expect(skill('pasture-6')).toBe('perimeter');
    expect(skill('pasture-9')).toBe('areaPerimeter');
  });

  it('knows a school-book lesson and the steps that practise something else', () => {
    expect(skill('zr2-8')).toBe('sums20');
    expect(skill('zr2-8-3')).toBe('missing');
    expect(skill('zr2-8-1')).toBe('sums20');
  });
});

describe('skillReport', () => {
  it('has nothing to say before anything was played', () => {
    expect(report({})).toEqual({
      can: [],
      almost: [],
      tricky: [],
      early: [],
      week: { rounds: 0, seconds: 0, skills: 0 },
    });
  });

  it('sorts skills by how many tasks were right on the first try', () => {
    const { can, almost, tricky } = report({
      recent: [
        sum('clock-1', 9, 1),
        sum('bakery-1', 6, 4),
        sum('market-1', 4, 6),
        sum('garden-1', 1, 9),
      ],
    });
    expect(names(can)).toEqual(['time']);
    expect(names(almost)).toEqual(['times']);
    // The trickiest comes first.
    expect(names(tricky)).toEqual(['order', 'money']);
    expect(can[0]).toMatchObject({ tasks: 10, correct: 9, fromStars: false });
  });

  it('adds up a skill over the games that practise it, and points at the level that went worst', () => {
    const { tricky } = report({
      recent: [
        sum('bakery-1', 5, 2),
        sum('unicorn-race-8', 2, 8),
        // Two tasks are too few to choose a level by.
        sum('practice-30-37', 0, 2),
      ],
    });
    expect(tricky).toHaveLength(1);
    expect(tricky[0]).toMatchObject({ skill: 'times', correct: 7, tasks: 19 });
    expect(tricky[0]!.practise.id).toBe('unicorn-race-8');
  });

  it('says it is too early instead of judging a few tasks', () => {
    const early = report({ recent: [sum('clock-1', 0, MIN_TASKS - 1)] });
    expect(early.early).toEqual(['time']);
    expect([...early.can, ...early.almost, ...early.tricky]).toEqual([]);
  });

  it('goes by the stars where rounds have no counted answers', () => {
    const old = [sum('clock-1', 0, 0, 3), sum('clock-2', 0, 0, 3)];
    const { can, tricky, early } = report({
      recent: old,
      stars: { 'bakery-1': 1, 'bakery-2': 2, 'bakery-3': 1, 'market-1': 3 },
    });
    expect(can).toMatchObject([{ skill: 'time', fromStars: true, tasks: 0 }]);
    expect(tricky).toMatchObject([
      { skill: 'times', fromStars: true, practise: { id: 'bakery-1' } },
    ]);
    // One starred level is not enough.
    expect(early).toEqual(['money']);
  });

  it('trusts counted answers over stars', () => {
    const { can, tricky } = report({
      recent: [sum('clock-1', 3, 9, 1)],
      stars: { 'clock-1': 3, 'clock-2': 3, 'clock-3': 3 },
    });
    expect(can).toEqual([]);
    expect(names(tricky)).toEqual(['time']);
  });

  it('never takes race places, waves or finished walls for right answers', () => {
    const { can, early } = report({
      stars: {
        'unicorn-race-7': 3,
        'unicorn-race-8': 3,
        'number-wall': 3,
        'defend-fairy-castle': 3,
      },
    });
    expect(can).toEqual([]);
    expect(early).toEqual(['missing', 'times', 'mixed']);
  });

  it('counts a lost round’s mistakes, though it won no stars', () => {
    const { tricky } = report({ recent: [sum('dragon-duel-6', 2, 9, 0)] });
    expect(names(tricky)).toEqual(['times']);
  });

  it('sums up the week', () => {
    const { week } = report({
      week: [sum('bakery-1', 7, 0), sum('bakery-2', 7, 0), sum('clock-1', 7, 0)],
    });
    expect(week).toEqual({ rounds: 3, seconds: 270, skills: 2 });
  });

  it('ignores levels it does not know, such as those of a newer app', () => {
    const { early, can } = report({ recent: [sum('moon-7', 20, 0)], stars: { 'moon-8': 3 } });
    expect([early, can]).toEqual([[], []]);
  });
});
