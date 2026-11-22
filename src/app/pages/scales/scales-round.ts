import { type Random } from '../../core/random';
import { againTask, sameSidesTask, type ScalesStage, type Task } from './scales-levels';

/**
 * Where a line in the round came from: one of the seven recipe lines, a missed line coming
 * back with new numbers, or the extra "same on both sides" line after two "=" slips.
 */
export type LineKind = 'line' | 'again' | 'same';

/** The lines of one round, in the order they are cooked; the feast dish is always last. */
export interface RoundPlan {
  readonly tasks: readonly Task[];
  readonly kinds: readonly LineKind[];
}

/** At most this many missed lines come back in a round, so it stays a short visit. */
export const MAX_AGAIN = 2;
/** A missed line comes back after this many other lines, or just before the feast. */
export const AGAIN_GAP = 2;

export function startPlan(tasks: readonly Task[]): RoundPlan {
  return { tasks, kinds: tasks.map(() => 'line') };
}

/** The feast dish's place: the last line of the round. */
export const feastAt = (plan: RoundPlan) => plan.tasks.length - 1;

/** Puts `task` into the plan at `at`, but never after the feast dish. */
function insert(plan: RoundPlan, at: number, task: Task, kind: LineKind): RoundPlan {
  const place = Math.min(at, feastAt(plan));
  return {
    tasks: [...plan.tasks.slice(0, place), task, ...plan.tasks.slice(place)],
    kinds: [...plan.kinds.slice(0, place), kind, ...plan.kinds.slice(place)],
  };
}

/**
 * Line `at` went wrong first time (or the soup bubbled over): unless it was the feast, a
 * comeback line or the round already has its comebacks, a fresh line of the same kind comes
 * back a couple of lines later, before the feast. Returns the plan unchanged otherwise.
 */
export function bringBack(
  plan: RoundPlan,
  stage: ScalesStage,
  at: number,
  random: Random = Math.random,
): RoundPlan {
  if (at >= feastAt(plan) || plan.kinds[at] !== 'line') return plan;
  if (plan.kinds.filter((kind) => kind === 'again').length >= MAX_AGAIN) return plan;
  // Made as the same recipe line as the one missed, so it is just as hard.
  const index = plan.kinds.slice(0, at).filter((kind) => kind === 'line').length;
  const task = againTask(stage, plan.tasks[at], index, plan.tasks, random);
  return task ? insert(plan, at + 1 + AGAIN_GAP, task, 'again') : plan;
}

/**
 * Two "=" slips in a round: one extra line with weights on both sides, right after line `at`.
 * Once per round, and never after the feast.
 */
export function addSameSides(plan: RoundPlan, at: number, random: Random = Math.random): RoundPlan {
  if (at >= feastAt(plan) || plan.kinds.includes('same')) return plan;
  const task = sameSidesTask(plan.tasks[at], plan.tasks, random);
  return task ? insert(plan, at + 1, task, 'same') : plan;
}
