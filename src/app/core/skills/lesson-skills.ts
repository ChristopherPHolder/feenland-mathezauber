import type { SkillId } from './skills';

/**
 * What each lesson of the school book practises, by the page in its id (`zr2-31`). A lesson's
 * practice steps (`zr2-31-2`) follow it unless they are listed with a skill of their own.
 */
const LESSONS: Readonly<Record<number, readonly [SkillId, Readonly<Record<number, SkillId>>?]>> = {
  8: ['sums20', { 3: 'missing' }],
  9: ['sums20', { 2: 'missing', 4: 'steps' }],
  13: ['sums20', { 1: 'plus20', 2: 'minus20', 3: 'doubles', 4: 'missing' }],
  14: ['sums20', { 1: 'plus20', 2: 'plus20', 3: 'minus20', 4: 'minus20', 5: 'missing' }],
  16: ['sums20', { 1: 'missing', 2: 'plus20', 4: 'plus20', 5: 'minus20' }],
  18: ['steps', { 1: 'place' }],
  19: ['place'],
  21: ['sums20', { 2: 'money', 3: 'plus20' }],
  22: ['missing'],
  23: ['compare', { 5: 'sums20' }],
  26: ['times'],
  31: ['times'],
  33: ['place'],
  34: ['sums100', { 1: 'place', 3: 'plus100', 5: 'plus100', 7: 'missing' }],
  39: ['money', { 1: 'plus100' }],
  41: ['mixed', { 1: 'steps', 2: 'missing', 3: 'times', 4: 'money', 5: 'times', 6: 'missing' }],
  42: ['times', { 5: 'sums100' }],
  45: ['place', { 3: 'order', 4: 'order' }],
  47: ['order'],
  49: ['sums100', { 1: 'plus100', 2: 'missing', 3: 'minus100' }],
  60: ['times'],
  61: ['length'],
  68: ['mixed', { 1: 'order', 2: 'order', 3: 'length', 4: 'place', 6: 'times' }],
  69: ['times'],
  71: ['times'],
  72: ['sums100', { 1: 'plus100', 2: 'plus100', 3: 'minus100', 4: 'minus100' }],
  74: ['missing'],
  75: ['sums100', { 1: 'plus100', 2: 'plus100', 3: 'plus100', 4: 'minus100' }],
  79: ['share', { 2: 'times' }],
  84: ['mixed', { 1: 'plus20', 2: 'times', 3: 'sums100', 4: 'sums100', 5: 'plus100', 6: 'share' }],
  85: ['share'],
  89: ['share'],
  92: ['times'],
  95: ['times', { 4: 'share' }],
  97: ['times', { 6: 'share' }],
  112: ['missing', { 2: 'plus100' }],
  113: ['missing', { 4: 'money' }],
  116: [
    'mixed',
    { 1: 'missing', 2: 'share', 3: 'share', 4: 'times', 5: 'steps', 6: 'missing', 7: 'missing' },
  ],
  117: ['money'],
  120: ['times', { 4: 'share' }],
  122: ['share', { 1: 'times', 2: 'times', 3: 'times' }],
  129: ['time'],
  134: ['mixed', { 2: 'money', 3: 'times', 4: 'share', 5: 'time' }],
  135: ['sums100', { 1: 'plus100', 2: 'plus100', 4: 'minus100' }],
  137: ['minus100'],
  140: ['plus100', { 1: 'money' }],
  144: ['weight'],
  150: ['sums100', { 2: 'plus100', 3: 'weight', 4: 'minus100', 5: 'minus100', 6: 'plus100' }],
  151: ['doubles', { 4: 'steps', 5: 'plus100' }],
  154: ['doubles'],
  157: ['times'],
  159: ['times'],
  162: ['mixed', { 1: 'sums100', 3: 'steps', 4: 'missing', 5: 'missing' }],
  165: ['mixed', { 1: 'doubles', 2: 'steps', 3: 'doubles', 4: 'doubles', 5: 'times' }],
  166: ['minus100'],
  168: ['sums100', { 1: 'plus100', 2: 'plus100', 3: 'minus100', 4: 'minus100' }],
  170: ['minus100', { 1: 'missing', 5: 'missing' }],
  174: ['times'],
  176: ['times'],
  177: ['order'],
  180: ['mixed', { 1: 'plus100', 2: 'minus100', 3: 'minus100', 4: 'times', 5: 'order' }],
  182: ['times', { 3: 'mixed', 5: 'share', 6: 'share' }],
  186: ['sums100', { 5: 'mixed', 6: 'times' }],
  191: ['place'],
  197: ['mixed', { 2: 'steps', 3: 'times', 5: 'place' }],
  198: ['mixed', { 1: 'order', 2: 'sums100', 3: 'share', 4: 'money' }],
  200: ['mixed', { 1: 'length', 2: 'times', 3: 'order', 4: 'sums100', 5: 'share', 6: 'place' }],
  202: ['mixed', { 1: 'share', 2: 'place', 3: 'sums100', 4: 'share', 5: 'weight' }],
};

/** The skill of a school-book lesson or one of its steps; null for any other level. */
export function lessonSkill(levelId: string): SkillId | null {
  const [, page, step] = /^zr2-(\d+)(?:-(\d+))?$/.exec(levelId) ?? [];
  const lesson = page === undefined ? undefined : LESSONS[Number(page)];
  if (!lesson) return null;
  const [skill, steps] = lesson;
  return (step === undefined ? undefined : steps?.[Number(step)]) ?? skill;
}
