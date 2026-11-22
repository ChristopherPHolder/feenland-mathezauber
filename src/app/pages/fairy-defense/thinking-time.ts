import type { Pace, Skill } from '../../core/practice';

/** Stages that ask for a fact to be recalled rather than worked out in steps. */
const RECALL: readonly Skill[] = [
  'makeTen',
  'times',
  'missingFactor',
  'halves',
  'division',
  'timesSharing',
];

/**
 * Seconds a creature waits for a spell. Working out 47 + □ = 52 takes steps, so those stages
 * keep a long ring; a times fact, a half or a bond to ten is recalled, and fluency means
 * recalling it in a few seconds, so those rings are shorter. Relaxed has no ring at all.
 */
export function thinkingSeconds(pace: Pace, skill?: Skill): number {
  const recall = !!skill && RECALL.includes(skill);
  if (pace === 'quick') return recall ? 12 : 20;
  return recall ? 20 : 45;
}

/**
 * Seconds within which a right first try counts as a lightning spell: the first third of the
 * ring. Relaxed has no ring, so it uses the Steady one; lightning is a bonus and never changes
 * the stars, so a child who takes their time loses nothing.
 */
export function lightningSeconds(pace: Pace, skill?: Skill): number {
  return thinkingSeconds(pace, skill) / 3;
}
