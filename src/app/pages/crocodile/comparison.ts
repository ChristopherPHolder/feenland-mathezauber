import { cleverQuestion } from './clever-snacks';
import {
  type ComparisonSkill,
  type ComparisonStage,
  comparisonStages,
  HALF_OF,
} from './comparison-levels';

// The levels are a file of their own: the menu knows them, the puzzles come with the game.
export * from './comparison-levels';

export type Comparison = '<' | '=' | '>';
export interface Side {
  readonly text: string;
  readonly value: number;
}
export interface ComparisonQuestion {
  readonly left: Side;
  readonly right: Side;
  readonly answer: Comparison;
}
export const TOTAL_STAGES = comparisonStages.length;
export function comparisonStage(id: string | null | undefined): ComparisonStage | undefined {
  const match = /^crocodile-(\d{1,2})$/.exec(id ?? '');
  return match ? comparisonStages.find((stage) => stage.stage === Number(match[1])) : undefined;
}
/** The level after this one in the pond's order, if there is one. */
export function nextComparisonStage(stage: ComparisonStage): ComparisonStage | undefined {
  return comparisonStages[stage.position];
}
export function compare(left: number, right: number): Comparison {
  return left < right ? '<' : left > right ? '>' : '=';
}
/** Three stars for a flawless round; two keep the path open; one always rewards finishing. */
export function roundStars(mistakes: number): 1 | 2 | 3 {
  return mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1;
}
export function isMastered(mistakes: number): boolean {
  return roundStars(mistakes) >= 2;
}
type Random = () => number;
const int = (random: Random, min: number, max: number) =>
  min + Math.floor(random() * (max - min + 1));
const pick = <T>(random: Random, items: readonly T[]): T => items[int(random, 0, items.length - 1)];
function number(value: number): Side {
  return { text: String(value), value };
}
/** Half of an even number up to 40: "½ of 16". */
function half(value: number): Side {
  return { text: `${HALF_OF}${value * 2}`, value };
}
function sum(random: Random, value: number): Side {
  const a = int(random, 1, value - 1);
  return { text: `${a} + ${value - a}`, value };
}
function difference(random: Random, value: number, max: number): Side {
  if (value >= max) return number(value);
  const b = int(random, 1, max - value);
  return { text: `${value + b} − ${b}`, value };
}
/** Sums and differences with a whole-tens partner keep stage six mental, not written, maths. */
function tensSum(random: Random, value: number): Side {
  const tens = int(random, 1, Math.floor(value / 10)) * 10;
  return random() < 0.5
    ? { text: `${tens} + ${value - tens}`, value }
    : { text: `${value - tens} + ${tens}`, value };
}
function tensDifference(random: Random, value: number): Side {
  const tens = int(random, 1, Math.floor((100 - value) / 10)) * 10;
  return { text: `${value + tens} − ${tens}`, value };
}
/** Times-table facts from the 2 to 10 rows; values with none (primes, 1) stay plain numbers. */
function product(
  random: Random,
  value: number,
  rows: readonly number[] = [2, 3, 4, 5, 6, 7, 8, 9, 10],
): Side {
  const factors: number[] = [];
  for (const a of rows) if (value % a === 0 && value / a >= 2 && value / a <= 10) factors.push(a);
  if (!factors.length) return number(value);
  const a = pick(random, factors);
  return { text: `${a} × ${value / a}`, value };
}
/**
 * A sharing fact that is a times-table fact backwards, so it always shares out exactly: 30 ÷ 5
 * from 5 × 6. Sharing by 2 may go up to 40 ÷ 2, the halves the child met one level earlier.
 * Values with none (0, 1, or too big to share) stay plain numbers.
 */
function quotient(
  random: Random,
  value: number,
  divisors: readonly number[] = [2, 3, 4, 5, 6, 7, 8, 9, 10],
): Side {
  const fits = divisors.filter(
    (d) => value >= 2 && (value <= 10 || (d === 2 && value <= 20)) && value * d <= 100,
  );
  if (!fits.length) return number(value);
  const d = pick(random, fits);
  return { text: `${value * d} ÷ ${d}`, value };
}
/** A times or a sharing fact for `value`, whichever exists; a plain number when neither does. */
function tableFact(random: Random, value: number): Side {
  const facts = [product(random, value), quotient(random, value)].filter((fact) =>
    fact.text.includes(' '),
  );
  return facts.length ? pick(random, facts) : number(value);
}
function side(random: Random, skill: ComparisonSkill, position: 'left' | 'right', value: number) {
  switch (skill) {
    case 'sums10':
    case 'sums':
      return position === 'left' && value >= 2 ? sum(random, value) : number(value);
    case 'differences10':
      return position === 'left' && value <= 9 ? difference(random, value, 10) : number(value);
    case 'differences':
      return position === 'left' && value <= 19 ? difference(random, value, 20) : number(value);
    case 'twoSides': {
      const kinds = [
        ...(value >= 2 ? ['sum'] : []),
        ...(value <= 19 ? ['difference'] : []),
      ] as const;
      return pick(random, kinds) === 'sum' ? sum(random, value) : difference(random, value, 20);
    }
    case 'mixed': {
      const kinds = [
        'number',
        ...(value >= 10 ? ['tensSum'] : []),
        ...(value <= 90 ? ['tensDifference'] : []),
      ] as const;
      const kind = pick(random, kinds);
      return kind === 'tensSum'
        ? tensSum(random, value)
        : kind === 'tensDifference'
          ? tensDifference(random, value)
          : number(value);
    }
    case 'twoSides100': {
      // Both sides are sums or differences with a whole-tens partner, so both need working out.
      const kinds = [
        ...(value >= 10 ? ['tensSum'] : []),
        ...(value <= 90 ? ['tensDifference'] : []),
      ] as const;
      if (!kinds.length) return number(value);
      return pick(random, kinds) === 'tensSum'
        ? tensSum(random, value)
        : tensDifference(random, value);
    }
    case 'easyTimes':
      return position === 'left' ? product(random, value, [2, 5, 10]) : number(value);
    case 'times':
    case 'times100':
      return position === 'left' || random() < 0.6 ? product(random, value) : number(value);
    case 'halves':
      return position === 'left' ? half(value) : number(value);
    case 'share':
      return position === 'left' ? quotient(random, value, [2, 5, 10]) : number(value);
    case 'timesOrShare':
      return position === 'left' || random() < 0.6 ? tableFact(random, value) : number(value);
    default:
      return number(value);
  }
}
/**
 * The biggest plain number a sharing level puts beside a side. Its sums use numbers up to 100, but
 * what they share out to stays small, so a partner up to 100 would give the answer away.
 */
const PARTNER_TOP: Partial<Record<ComparisonSkill, number>> = {
  halves: 24,
  share: 12,
  timesOrShare: 24,
};
/** A partner for `value` that is close enough to need real looking, never a giveaway. */
function partner(random: Random, config: ComparisonStage, value: number, bigger: boolean): number {
  const top = PARTNER_TOP[config.skill] ?? config.max;
  const low = bigger ? value + 1 : 0;
  const high = bigger ? top : value - 1;
  if (low > high) return -1;
  const choices: number[] = [];
  const close = bigger
    ? Math.min(high, value + int(random, 1, 3))
    : Math.max(low, value - int(random, 1, 3));
  choices.push(close, close, int(random, low, high));
  if (config.skill === 'halves' && bigger && value >= 2)
    // The trap of forgetting to halve: ½ of 16 ○ 10 looks like 16 against 10, but 8 is smaller.
    choices.push(int(random, value + 1, value * 2 - 1));
  if (top >= 100) {
    // The digit swap a child falls for: 47 and 74, or 408 and 480.
    const hundreds = Math.floor(value / 100) * 100;
    const rest = value % 100;
    const swapped = hundreds + (rest % 10) * 10 + Math.floor(rest / 10);
    if (swapped >= low && swapped <= high && swapped !== value) choices.push(swapped, swapped);
    const sameTens = Math.floor(value / 10) * 10 + int(random, 0, 9);
    if (sameTens >= low && sameTens <= high) choices.push(sameTens);
  }
  if (config.max === 1000) {
    const sameHundreds = Math.floor(value / 100) * 100 + int(random, 0, 99);
    if (sameHundreds >= low && sameHundreds <= high) choices.push(sameHundreds, sameHundreds);
  }
  return pick(random, choices);
}
function question(
  random: Random,
  config: ComparisonStage,
  answer: Comparison,
): ComparisonQuestion | undefined {
  const clever = cleverQuestion(random, config.skill, answer);
  if (clever) return clever;
  const [low, high] = {
    numbers10: [0, 10],
    numbers20: [0, 20],
    numbers100: [0, 100],
    numbers1000: [100, 999],
    sums10: [2, 10],
    sums: [2, 20],
    differences10: [0, 9],
    differences: [0, 19],
    twoSides: [1, 19],
    mixed: [0, 100],
    twoSides100: [10, 90],
    easyTimes: [4, 100],
    times: [4, 30],
    times100: [4, 100],
    halves: [2, 20],
    share: [2, 10],
    timesOrShare: [4, 20],
    leaf: [0, 0],
    units: [0, 0],
    clever: [0, 0],
  }[config.skill];
  const leftValue = int(random, low, high);
  const rightValue =
    answer === '=' ? leftValue : partner(random, config, leftValue, answer === '<');
  if (rightValue < 0) return undefined;
  const left = side(random, config.skill, 'left', leftValue);
  const right = side(random, config.skill, 'right', rightValue);
  if (config.skill === 'mixed' && !left.text.includes(' ') && !right.text.includes(' '))
    return undefined;
  const timesSkill =
    config.skill === 'times' || config.skill === 'times100' || config.skill === 'easyTimes';
  if (timesSkill && (!left.text.includes('×') || left.text === right.text)) return undefined;
  if (config.skill === 'twoSides100' && (!left.text.includes(' ') || !right.text.includes(' ')))
    return undefined;
  if (config.skill === 'share' && !left.text.includes('÷')) return undefined;
  // Every snack in the mixed level has a sharing fact, on one side or both.
  if (
    config.skill === 'timesOrShare' &&
    (!left.text.includes(' ') ||
      !`${left.text}${right.text}`.includes('÷') ||
      left.text === right.text)
  )
    return undefined;
  return { left, right, answer: compare(left.value, right.value) };
}
export function createComparisonRound(
  config: ComparisonStage,
  random: Random = Math.random,
): readonly ComparisonQuestion[] {
  const length = config.snacks;
  const plainNumbers = config.skill.startsWith('numbers');
  const equals =
    config.skill === 'clever'
      ? 4
      : plainNumbers || config.max === 100 || config.skill === 'leaf'
        ? 2
        : 3;
  const less = Math.floor((length - equals) / 2);
  const plan: Comparison[] = [
    ...Array<Comparison>(equals).fill('='),
    ...Array<Comparison>(less).fill('<'),
    ...Array<Comparison>(length - equals - less).fill('>'),
  ];
  for (let i = plan.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [plan[i], plan[j]] = [plan[j]!, plan[i]!];
  }
  const round: ComparisonQuestion[] = [];
  const seen = new Set<string>();
  for (const answer of plan) {
    let next: ComparisonQuestion | undefined;
    for (let attempt = 0; attempt < 60 && !next; attempt++) {
      const candidate = question(random, config, answer);
      const key = candidate && `${candidate.left.text}|${candidate.right.text}`;
      if (candidate && candidate.answer === answer && key && !seen.has(key)) {
        seen.add(key);
        next = candidate;
      }
    }
    round.push(
      next ?? {
        left: number(answer === '<' ? 1 : 2),
        right: number(answer === '>' ? 1 : 2),
        answer,
      },
    );
  }
  return round;
}
