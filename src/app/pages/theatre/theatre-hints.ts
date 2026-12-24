import { type Story, type Told } from './theatre-rounds';
import type { TheatreMessageKey } from './theatre-messages';
import { playOf } from './theatre-plays';
import { type Sum, sumValue } from './theatre-sums';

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
    case 'two':
      return 'hintTwo';
    case 'extra':
      return play.base === 'join' ? 'hintTogether' : 'hintAway';
  }
}

/** A way to work the sum out, for after an answer that was off. */
export function answerHint({ sum, answer }: Story): TheatreMessageKey {
  const [first, second] = sum.nums as [number, number];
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
