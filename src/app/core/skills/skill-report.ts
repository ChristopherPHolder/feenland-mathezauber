import type { Level, World } from '../catalog';
import type { LevelSum } from '../play-log';
import { SKILL_IDS, type SkillId, skillOf, starsShowSkill } from './skills';

/** How a skill is going: the child can do it, is getting there, or finds it tricky. */
export type Standing = 'can' | 'almost' | 'tricky';

export interface SkillResult {
  readonly skill: SkillId;
  readonly standing: Standing;
  /** Tasks counted, and how many were right on the first try; both 0 when `fromStars`. */
  readonly tasks: number;
  readonly correct: number;
  /** Judged by best stars, because too few answers were counted. */
  readonly fromStars: boolean;
  /** The played level of this skill that went worst: the one to play next. */
  readonly practise: Level;
}

export interface SkillReport {
  readonly can: readonly SkillResult[];
  readonly almost: readonly SkillResult[];
  /** The trickiest first. */
  readonly tricky: readonly SkillResult[];
  /** Skills played too little to say anything about. */
  readonly early: readonly SkillId[];
  readonly week: { readonly rounds: number; readonly seconds: number; readonly skills: number };
}

export interface PlayedLevels {
  /** The last `REPORT_DAYS` days, per level. */
  readonly recent: readonly LevelSum[];
  /** The last 7 days, per level. */
  readonly week: readonly LevelSum[];
  /** Best stars per level, whenever they were won. */
  readonly stars: Readonly<Record<string, number>>;
}

/** The report looks back this far, so a skill mastered since is not held back by old mistakes. */
export const REPORT_DAYS = 30;
/** Fewer tasks than this say nothing yet: about two rounds of most games. */
export const MIN_TASKS = 10;
/** Without counted answers, stars on this many levels say something. */
export const MIN_STARRED_LEVELS = 2;
/** Right on the first try from this share on: the child can do it, or is getting there. */
const CAN = 0.8;
const ALMOST = 0.55;
/** The same for best stars, on average over the levels. Best stars flatter, so the bar is high. */
const CAN_STARS = 2.5;
const ALMOST_STARS = 1.75;
/** A level with fewer tasks is no safe pick for the level to practise. */
const MIN_LEVEL_TASKS = 3;

interface Evidence {
  tasks: number;
  correct: number;
  readonly levels: { level: Level; tasks: number; share: number }[];
  readonly starred: { level: Level; stars: number }[];
}

const standing = (value: number, can: number, almost: number): Standing =>
  value >= can ? 'can' : value >= almost ? 'almost' : 'tricky';

/** What a child can do, is getting there with and finds tricky, from what they played. */
export function skillReport(catalog: readonly World[], played: PlayedLevels): SkillReport {
  const levels = new Map(
    catalog.flatMap(({ chapters }) =>
      chapters.flatMap((chapter) => chapter.levels.map((level) => [level.id, level] as const)),
    ),
  );
  const skills = new Map<SkillId, Evidence>();
  const evidenceFor = (id: string) => {
    const level = levels.get(id);
    const skill = level && skillOf(level);
    if (!level || !skill) return null;
    const evidence = skills.get(skill) ?? { tasks: 0, correct: 0, levels: [], starred: [] };
    skills.set(skill, evidence);
    return { level, evidence };
  };

  const best = new Map(Object.entries(played.stars));
  for (const sum of played.recent) {
    const found = evidenceFor(sum.level);
    if (!found) continue;
    best.set(sum.level, Math.max(best.get(sum.level) ?? 0, sum.bestStars));
    // Rounds from before the games counted answers have none: they say nothing here.
    const tasks = sum.correct + sum.mistakes;
    if (!tasks) continue;
    found.evidence.tasks += tasks;
    found.evidence.correct += sum.correct;
    found.evidence.levels.push({ level: found.level, tasks, share: sum.correct / tasks });
  }
  for (const [id, stars] of best) {
    const found = stars > 0 ? evidenceFor(id) : null;
    if (found && starsShowSkill(found.level))
      found.evidence.starred.push({ level: found.level, stars });
  }

  const results: SkillResult[] = [];
  const early: SkillId[] = [];
  for (const skill of SKILL_IDS) {
    const evidence = skills.get(skill);
    if (!evidence) continue;
    const result = judge(evidence);
    if (result) results.push({ skill, ...result });
    else early.push(skill);
  }
  const having = (wanted: Standing) => results.filter((result) => result.standing === wanted);
  const share = ({ correct, tasks }: SkillResult) => (tasks ? correct / tasks : ALMOST);
  const weekSkills = played.week.map(({ level }) => {
    const found = levels.get(level);
    return found && skillOf(found);
  });
  return {
    can: having('can'),
    almost: having('almost'),
    tricky: having('tricky').sort((a, b) => share(a) - share(b)),
    early,
    week: {
      rounds: played.week.reduce((sum, { rounds }) => sum + rounds, 0),
      seconds: played.week.reduce((sum, { seconds }) => sum + seconds, 0),
      skills: new Set(weekSkills.filter(Boolean)).size,
    },
  };
}

function judge(evidence: Evidence): Omit<SkillResult, 'skill'> | null {
  const { tasks, correct, levels, starred } = evidence;
  if (tasks >= MIN_TASKS) {
    const sure = levels.filter((entry) => entry.tasks >= MIN_LEVEL_TASKS);
    return {
      standing: standing(correct / tasks, CAN, ALMOST),
      tasks,
      correct,
      fromStars: false,
      practise: lowest(sure.length ? sure : levels, ({ share }) => share).level,
    };
  }
  if (starred.length < MIN_STARRED_LEVELS) return null;
  const mean = starred.reduce((sum, { stars }) => sum + stars, 0) / starred.length;
  return {
    standing: standing(mean, CAN_STARS, ALMOST_STARS),
    tasks: 0,
    correct: 0,
    fromStars: true,
    practise: lowest(starred, ({ stars }) => stars).level,
  };
}

function lowest<T>(items: readonly T[], value: (item: T) => number): T {
  return items.reduce((low, item) => (value(item) < value(low) ? item : low));
}
