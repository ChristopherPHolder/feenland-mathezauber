import type { ComparisonSkill } from './comparison';

/** A rule the child can use after a wrong pick. None of them ever names a worked-out value. */
export type RuleHint =
  | 'ruleBigger'
  | 'ruleCountUp'
  | 'ruleTens'
  | 'ruleWorkOut'
  | 'ruleTimes'
  | 'ruleHalf'
  | 'ruleShare'
  | 'ruleLeaf'
  | 'ruleUnits'
  | 'ruleClever';

/** The levels with a rule of their own. */
const CLEVER_RULES: Partial<Record<ComparisonSkill, readonly RuleHint[]>> = {
  leaf: ['ruleLeaf', 'ruleBigger'],
  units: ['ruleUnits', 'ruleBigger'],
  clever: ['ruleClever', 'ruleWorkOut', 'ruleBigger'],
};

/**
 * Which rule Kiki shows after the child's `attempts`-th wrong pick on a snack. It depends only on
 * the level and on whether the snack has sums in it, never on the right answer, so the hint
 * cannot give away whether the sides are equal. The first try reminds the child of the step that
 * comes first; the second offers a different way to see it.
 */
export function ruleHint(skill: ComparisonSkill, needsMaths: boolean, attempts: number): RuleHint {
  if (skill in CLEVER_RULES && !(skill === 'leaf' && needsMaths)) {
    const own = CLEVER_RULES[skill]!;
    return own[Math.max(0, attempts - 1) % own.length]!;
  }
  const times = skill === 'times' || skill === 'times100' || skill === 'easyTimes';
  const small = skill === 'numbers10' || skill === 'numbers20';
  const rules: readonly RuleHint[] = needsMaths
    ? skill === 'halves'
      ? ['ruleHalf', 'ruleBigger']
      : skill === 'share'
        ? ['ruleShare', 'ruleBigger']
        : skill === 'timesOrShare'
          ? ['ruleShare', 'ruleTimes', 'ruleBigger']
          : [times ? 'ruleTimes' : 'ruleWorkOut', 'ruleBigger']
    : small
      ? ['ruleBigger', 'ruleCountUp']
      : ['ruleBigger', 'ruleTens'];
  return rules[Math.max(0, attempts - 1) % rules.length]!;
}

/**
 * The level skill whose rules fit a school-book snack, read from its sides in the book's
 * English form: halving, sharing, times tables, or sums and differences.
 */
export function lessonSkill(text: string): ComparisonSkill {
  if (text.includes('Half of')) return 'halves';
  const times = text.includes('×');
  const share = text.includes('÷');
  return times && share ? 'timesOrShare' : share ? 'share' : times ? 'times' : 'mixed';
}
