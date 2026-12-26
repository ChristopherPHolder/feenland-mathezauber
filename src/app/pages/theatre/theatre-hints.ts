import { type Story, type Told } from './theatre-rounds';
import type { TheatreMessageKey } from './theatre-messages';
import { playOf } from './theatre-plays';
import { type Plan, type Sum, sumValue } from './theatre-sums';

/**
 * What to say after a sum that does not fit. The slip itself picks the hint: taking the bigger
 * number away from the smaller one, using the number nobody needs, or the wrong thing for what
 * happens in the story. No hint ever names the sum, its sign or the answer.
 */
export function sumHint(story: Told, picked: Sum): TheatreMessageKey {
  const { a, b, x } = story.numbers;
  if (sumValue(picked) < 0) return 'hintOrder';
  if (x !== undefined && picked.nums.includes(x) && x !== a && x !== b) return 'hintSpare';
  const play = playOf(story.play);
  switch (play.shape) {
    case 'join':
    case 'parts':
    case 'both':
      return 'hintTogether';
    case 'away':
      return 'hintAway';
    case 'gone':
    case 'came':
      return 'hintMissing';
    case 'beforeAway':
    case 'beforeJoin':
      return 'hintBefore';
    case 'diff':
      return 'hintDiff';
    case 'more':
    case 'less':
      return 'hintWedge';
    case 'groups':
      return 'hintGroups';
    case 'sharing':
    case 'pack':
      return 'hintShare';
    case 'times':
    case 'part':
      return 'hintTimes';
    case 'restOver':
    case 'restEach':
    case 'restAll':
      return 'hintRest';
    case 'two':
      return 'hintTwo';
    case 'mix':
      return 'hintMix';
    case 'gap':
    case 'extra':
      return play.base === 'join' ? 'hintTogether' : 'hintAway';
  }
}

/** After a plan that does not fit: is a number missing, or is every one of them there? */
export function planHint(story: Story, picked: Plan): TheatreMessageKey {
  if (story.plan === 'unknown') return 'hintGap';
  return picked === 'unknown' ? 'hintKnown' : 'hintPlan';
}

/** A way to work the sum out, for after an answer that was off. */
export function answerHint({ sum, answer }: Story, typed: number): TheatreMessageKey {
  const [first, second] = sum.nums as [number, number];
  const value = sumValue(sum);
  if (!Number.isInteger(value)) {
    // Worked out well, and then the answer to one of the other questions.
    const others = [Math.floor(value), Math.ceil(value), first % second];
    return others.includes(typed) ? 'hintOther' : 'helpRest';
  }
  if (sum.ops.length > 1) return 'helpSteps';
  switch (sum.ops[0]!) {
    case '×':
      return 'helpTimes';
    case '÷':
      return 'helpShare';
    case '+':
      return answer <= 10 ? 'helpSmall' : answer > 20 ? 'helpTens' : 'helpAdd';
    case '−':
      return first > 20
        ? 'helpTens'
        : first > 10 && second > first - 10 && answer < 10
          ? 'helpTake'
          : 'helpSmall';
  }
}
