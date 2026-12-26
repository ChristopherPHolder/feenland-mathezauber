import type { Chapter, Level, World } from '../catalog';
import { findLevel } from '../catalog';
import { adventureLevels } from '../adventure/level-years';
import { childYear } from '../adventure/plan-adventure';
import type { PlayedLevels, SkillReport, Standing } from './skill-report';
import { type SkillId, skillOf } from './skills';

/** Every skill of the report in six areas, each in the order a child meets them. */
export const SKILL_AREAS = {
  numbers: ['amounts', 'compare', 'steps', 'order', 'place', 'bigNumbers', 'aboutNumbers'],
  sums: [
    'ten',
    'plus20',
    'minus20',
    'sums20',
    'plus100',
    'minus100',
    'sums100',
    'missing',
    'doubles',
    'times',
    'share',
    'longTimes',
    'longShare',
    'mixed',
    'stories',
  ],
  everyday: [
    'money',
    'investing',
    'codes',
    'time',
    'calendar',
    'length',
    'weight',
    'area',
    'perimeter',
    'areaPerimeter',
    'fractions',
  ],
  shapes: ['shapes', 'fitting', 'patterns', 'coordinates', 'data', 'chance', 'combinations'],
  thinking: [
    'routes',
    'networks',
    'foresight',
    'logic',
    'deduction',
    'features',
    'rules',
    'machines',
    'memory',
  ],
  world: [
    'spelling',
    'reading',
    'planets',
    'geography',
    'nature',
    'body',
    'electricity',
    'light',
    'gears',
    'floating',
    'history',
  ],
} as const satisfies Readonly<Record<string, readonly SkillId[]>>;
export type SkillAreaId = keyof typeof SKILL_AREAS;

/** How a skill is going, or that it was played too little to say, or never. */
export type SkillState = Standing | 'early' | 'new';

export interface SkillArea {
  readonly id: SkillAreaId;
  readonly skills: readonly { readonly skill: SkillId; readonly state: SkillState }[];
  /** Skills that were played at all. */
  readonly tried: number;
  /** A level of a skill the child has not tried, as hard as what they can do; null without one. */
  readonly next: { readonly chapter: Chapter; readonly level: Level } | null;
}

/** A skill that starts this much above the child, in school years, can wait. */
const TOO_HARD = 0.8;
/** Within this much of the child, what schools teach first comes first. */
const EASIER = 1.2;
const HARDER = 0.3;

/**
 * Everything there is to learn, and how each skill is going: what a report of the played skills
 * leaves out is what the child has not met yet. `start` is the school year their age suggests.
 */
export function skillMap(
  catalog: readonly World[],
  report: SkillReport,
  played: PlayedLevels,
  start: number,
): readonly SkillArea[] {
  const states = new Map<SkillId, SkillState>(report.early.map((skill) => [skill, 'early']));
  for (const { skill, standing } of [...report.can, ...report.almost, ...report.tricky])
    states.set(skill, standing);

  const levels = adventureLevels(catalog);
  const stars = { ...played.stars };
  for (const { level, bestStars } of played.recent)
    stars[level] = Math.max(stars[level] ?? 0, bestStars);
  const year = childYear({ levels, stars, start });
  const bySkill = new Map<SkillId, { id: string; year: number }[]>();
  for (const { id, year } of levels) {
    const found = findLevel(catalog, id);
    const skill = found && skillOf(found.level);
    if (skill) bySkill.set(skill, [...(bySkill.get(skill) ?? []), { id, year }]);
  }

  return Object.entries(SKILL_AREAS).map(([id, ids]) => {
    const skills = ids.map((skill) => ({ skill, state: states.get(skill) ?? ('new' as const) }));
    // The easiest level of each: a new skill starts where its game explains it.
    const steps = skills
      .filter(({ state }) => state === 'new')
      .flatMap(({ skill }) => {
        const [first, ...rest] = bySkill.get(skill) ?? [];
        return first ? [rest.reduce((low, level) => (level.year < low.year ? level : low), first)] : []; // prettier-ignore
      })
      .filter((step) => step.year <= year + TOO_HARD);
    const step =
      steps.find((step) => step.year >= year - EASIER && step.year <= year + HARDER) ??
      [...steps].sort((a, b) => Math.abs(a.year - year) - Math.abs(b.year - year))[0];
    const found = step && findLevel(catalog, step.id);
    return {
      id: id as SkillAreaId,
      skills,
      tried: skills.filter(({ state }) => state !== 'new').length,
      next: found ? { chapter: found.chapter, level: found.level } : null,
    };
  });
}
