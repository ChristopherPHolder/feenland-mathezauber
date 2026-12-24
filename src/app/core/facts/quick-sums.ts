/**
 * Quick sums with four choices, for the games where a right answer is a move: the Dragon Duels
 * and Play together. Every topic comes in three steps (tiers), from a gentle start to a real
 * stretch, and the game moves between them as the child answers. Every question has four
 * choices, exactly one right; the wrong ones are the slips children really make (adding
 * everything for a missing number, the next answer in the times row, changing the ones instead
 * of the tens) and near misses beside the answer.
 */
export type SumKind =
  | 'add10'
  | 'take10'
  | 'plusMinus20'
  | 'doubles'
  | 'tens100'
  | 'plus100'
  | 'times'
  | 'tables'
  | 'share'
  | 'missing'
  | 'mixed';

/** 0 the gentle start, 1 the core of the topic, 2 the stretch. */
export type Tier = 0 | 1 | 2;
export const TOP_TIER: Tier = 2;

export interface QuickSum {
  /** The sum as shown, like "7 + 5" or "7 + ? = 12". */
  readonly text: string;
  readonly answer: number;
  /** Four choices in display order; exactly one equals `answer`. */
  readonly choices: readonly number[];
  /** The same for 3 + 4 and 4 + 3, so a turned-round sum does not count as new. */
  readonly key: string;
  /** The step it was asked at. */
  readonly tier: Tier;
}

export const CHOICES = 4;

export type Random = () => number;

interface Fact {
  readonly text: string;
  readonly answer: number;
  /** Wrong answers a child really gives for this sum, tried before plain near misses. */
  readonly slips?: readonly number[];
}

const int = (random: Random, min: number, max: number) =>
  min + Math.min(max - min, Math.floor(random() * (max - min + 1)));
const pick = <T>(random: Random, items: readonly T[]): T => items[int(random, 0, items.length - 1)];
const either = (random: Random, a: string, b: string) => (random() < 0.5 ? a : b);

/** Adding to ten: 3 + 4 up to 8, then up to ten, then three numbers or the small number first. */
function add10(random: Random, tier: Tier): Fact {
  if (tier === 2 && random() < 0.5) {
    const a = int(random, 1, 4);
    const b = int(random, 1, 4);
    const c = int(random, 2, 10 - a - b);
    const answer = a + b + c;
    return { text: `${a} + ${b} + ${c}`, answer, slips: [a + b, b + c, answer + 1] };
  }
  const sum = tier === 0 ? int(random, 4, 8) : int(random, 7, 10);
  const small = int(random, 2, Math.floor(sum / 2));
  // The stretch puts the small number first, so counting on from the first is slow.
  const first = tier === 2 || random() < 0.5 ? small : sum - small;
  return { text: `${first} + ${sum - first}`, answer: sum };
}

/** Taking away within ten: 6 − 2, then 9 − 4, then a big take-away like 10 − 7. */
function take10(random: Random, tier: Tier): Fact {
  let a: number;
  let b: number;
  if (tier === 0) {
    a = int(random, 4, 7);
    b = int(random, 2, 3);
  } else if (tier === 1) {
    a = int(random, 7, 10);
    b = int(random, 2, 5);
  } else {
    a = int(random, 8, 10);
    b = int(random, Math.ceil(a / 2) + 1, a - 1);
  }
  return { text: `${a} − ${b}`, answer: a - b, slips: [a + b, b] };
}

/** Plus and minus to 20: inside the teens first, then adding across ten, then taking across. */
function plusMinus20(random: Random, tier: Tier): Fact {
  if (tier === 0) {
    const ones = int(random, 1, 6);
    const a = 10 + ones;
    if (random() < 0.5) {
      const b = int(random, 2, 9 - ones);
      return { text: `${a} + ${b}`, answer: a + b };
    }
    const b = int(random, 1, ones);
    return { text: `${a} − ${b}`, answer: a - b };
  }
  if (tier === 1 || random() < 0.3) {
    // Across the ten: 8 + 5 goes to ten first; forgetting the ten gives 3.
    const a = int(random, 5, 9);
    const b = int(random, 11 - a, 9);
    return {
      text: random() < 0.5 ? `${a} + ${b}` : `${b} + ${a}`,
      answer: a + b,
      slips: [a + b - 10, a + b + 10],
    };
  }
  // Taking across the ten: 15 − 7. Taking the smaller digit from the bigger gives 12.
  const ones = int(random, 1, 7);
  const a = 10 + ones;
  const b = int(random, ones + 1, 9);
  return { text: `${a} − ${b}`, answer: a - b, slips: [10 + b - ones, a + b] };
}

/** Doubles and near doubles: 3 + 3 to 6 + 6, then 8 + 8 and 5 + 6, then 7 + 8 and 7 + 9. */
function doubles(random: Random, tier: Tier): Fact {
  if (tier === 0) {
    const a = int(random, 3, 6);
    return { text: `${a} + ${a}`, answer: a + a, slips: [a + a + 1, a + 1] };
  }
  const near = (a: number, gap: number): Fact => {
    const b = a + gap;
    return {
      text: random() < 0.5 ? `${a} + ${b}` : `${b} + ${a}`,
      answer: a + b,
      slips: [a + a, b + b],
    };
  };
  if (tier === 1) {
    if (random() < 0.45) {
      const a = int(random, 6, 10);
      return { text: `${a} + ${a}`, answer: a + a, slips: [a + a - 2, a + a + 2] };
    }
    return near(int(random, 3, 6), 1);
  }
  const a = int(random, 6, 9);
  return near(a, a < 9 && random() < 0.35 ? 2 : 1);
}

/** Tens to 100: 30 + 40, then 34 + 20, then 83 − 50 and 47 + 40. */
function tens100(random: Random, tier: Tier): Fact {
  if (tier === 0) {
    if (random() < 0.55) {
      const a = int(random, 1, 8) * 10;
      const b = int(random, 1, 9 - a / 10) * 10;
      return { text: `${a} + ${b}`, answer: a + b, slips: [(a + b) / 10] };
    }
    const a = int(random, 3, 10) * 10;
    const b = int(random, 1, a / 10 - 1) * 10;
    return { text: `${a} − ${b}`, answer: a - b, slips: [(a - b) / 10] };
  }
  const ones = int(random, 1, 9);
  // Changing the ones instead of the tens: 34 + 20 makes 36.
  if (tier === 1 || random() < 0.4) {
    const a = int(random, 1, tier === 1 ? 5 : 6) * 10 + ones;
    const b = int(random, 1, Math.min(tier === 1 ? 3 : 5, Math.floor((100 - a) / 10))) * 10;
    return { text: `${a} + ${b}`, answer: a + b, slips: [a + b / 10, a + b - 10, a + b + 10] };
  }
  const a = int(random, 4, 9) * 10 + ones;
  const b = int(random, 2, Math.floor(a / 10) - 1) * 10;
  return { text: `${a} − ${b}`, answer: a - b, slips: [a - b / 10, a - b + 10, a - b - 10] };
}

/** The 2, 5 and 10 times tables: twos and tens first, then fives, then the big end of all three. */
function times(random: Random, tier: Tier): Fact {
  const row =
    tier === 0
      ? pick(random, [2, 10])
      : tier === 1
        ? pick(random, [5, 5, 2, 10])
        : pick(random, [2, 5, 10]);
  const other =
    tier === 0
      ? int(random, 2, 6)
      : tier === 1
        ? int(random, row === 5 ? 2 : 6, 10)
        : int(random, 6, 10);
  const text = either(random, `${row} × ${other}`, `${other} × ${row}`);
  const answer = row * other;
  // The next or last answer in the row, or adding instead of multiplying.
  return { text, answer, slips: [answer + row, answer - row, row + other] };
}

/** Plus and minus to 100: 36 + 7 and 42 − 5 across a ten, then 34 + 25, then 47 + 28 and 62 − 37. */
function plus100(random: Random, tier: Tier): Fact {
  const plus = random() < 0.5;
  if (tier === 0) {
    const tens = int(random, 2, 8) * 10;
    const b = int(random, 3, 9);
    if (plus) {
      const a = tens + int(random, 11 - b, 9);
      return { text: `${a} + ${b}`, answer: a + b, slips: [a + b - 10] };
    }
    const a = tens + int(random, 1, b - 1);
    return { text: `${a} − ${b}`, answer: a - b, slips: [a - b + 10] };
  }
  const ones = int(random, 1, 8);
  if (tier === 1) {
    const a = int(random, 2, 5) * 10 + ones;
    const b = int(random, 1, 4) * 10;
    const more = plus ? int(random, 1, 9 - ones) : int(random, 1, ones);
    return plus
      ? { text: `${a} + ${b + more}`, answer: a + b + more, slips: [a + b, a + b + more + 10] }
      : {
          text: `${a + 40} − ${b + more}`,
          answer: a + 40 - b - more,
          slips: [a + 40 - b, a + 30 - b - more],
        };
  }
  // Across the ten with two tens numbers: the ten that is carried is the one children lose.
  if (plus) {
    const a = int(random, 1, 5) * 10 + ones + 1;
    const b = int(random, 1, 3) * 10 + int(random, 10 - ones, 9);
    return { text: `${a} + ${b}`, answer: a + b, slips: [a + b - 10, a + b + 10] };
  }
  const a = int(random, 5, 9) * 10 + ones;
  const b = int(random, 1, 3) * 10 + int(random, ones + 1, 9);
  return { text: `${a} − ${b}`, answer: a - b, slips: [a - b + 10, a - b - 10] };
}

/** The rows of the bigger tables, step by step. */
const TABLE_ROWS: Readonly<Record<Tier, readonly number[]>> = {
  0: [3, 4],
  1: [3, 4, 6, 9],
  2: [6, 7, 8, 9],
};

/** The bigger times tables: threes and fours, then sixes and nines, then 7 × 8. */
function tables(random: Random, tier: Tier): Fact {
  const row = pick(random, TABLE_ROWS[tier]);
  const other = tier === 0 ? int(random, 2, 6) : int(random, 3, 9);
  const answer = row * other;
  return {
    text: either(random, `${row} × ${other}`, `${other} × ${row}`),
    answer,
    slips: [answer + row, answer - row, answer + other, answer - other],
  };
}

/** Sharing: 12 ÷ 2 and 30 ÷ 5, then threes and fours, then 56 ÷ 7. */
function share(random: Random, tier: Tier): Fact {
  const by = pick(random, tier === 0 ? [2, 5, 10] : tier === 1 ? [3, 4, 5] : [6, 7, 8, 9]);
  const answer = tier === 0 ? int(random, 2, 8) : int(random, 3, 9);
  return { text: `${by * answer} ÷ ${by}`, answer, slips: [answer + 1, answer - 1, by] };
}

/** A hidden number: 3 + ? = 8, then 7 + ? = 15 or ? + 6 = 14, then 15 − ? = 9 or ? − 4 = 9. */
function missing(random: Random, tier: Tier): Fact {
  if (tier === 0) {
    const sum = int(random, 5, 10);
    const a = int(random, 1, sum - 2);
    return { text: `${a} + ? = ${sum}`, answer: sum - a, slips: [sum + a, sum] };
  }
  if (tier === 1) {
    const sum = int(random, 11, 18);
    const a = int(random, sum - 9, 9);
    return random() < 0.5
      ? { text: `${a} + ? = ${sum}`, answer: sum - a, slips: [sum + a, sum] }
      : { text: `? + ${a} = ${sum}`, answer: sum - a, slips: [sum + a, sum] };
  }
  if (random() < 0.6) {
    const a = int(random, 11, 20);
    const b = int(random, 3, 9);
    return { text: `${a} − ? = ${a - b}`, answer: b, slips: [a + (a - b), a - b] };
  }
  const b = int(random, 3, 9);
  const left = int(random, 4, 11);
  return { text: `? − ${b} = ${left}`, answer: left + b, slips: [left - b, left] };
}

const SKILLS: Readonly<Record<Exclude<SumKind, 'mixed'>, (random: Random, tier: Tier) => Fact>> = {
  add10,
  take10,
  plusMinus20,
  doubles,
  tens100,
  plus100,
  times,
  tables,
  share,
  missing,
};

function fact(skill: SumKind, tier: Tier, random: Random): Fact {
  if (skill !== 'mixed') return SKILLS[skill](random, tier);
  // The boss asks a bit of everything, leaning on the later sprites.
  return pick(random, [plusMinus20, doubles, tens100, times, times, missing, missing])(
    random,
    tier,
  );
}

/** The same key for a sum and its turned-round twin: "3 + 4" and "4 + 3" are one fact. */
export function sumKey(text: string): string {
  const parts = text.split(' ');
  if (parts.length === 3 && (parts[1] === '+' || parts[1] === '×')) {
    const [a, b] = [parts[0], parts[2]].sort();
    return `${a} ${parts[1]} ${b}`;
  }
  return text;
}

/** The slips first (up to two), then near misses: off by one or two, a ten or five when big. */
function distractors(random: Random, fact: Fact): number[] {
  const { answer } = fact;
  const valid = (value: number) =>
    Number.isInteger(value) && value >= 0 && value <= 100 && value !== answer;
  const chosen: number[] = [];
  const slips = [...new Set(fact.slips ?? [])].filter(valid);
  while (chosen.length < 2 && slips.length)
    chosen.push(slips.splice(int(random, 0, slips.length - 1), 1)[0]);
  const big = answer >= 20 || fact.text.includes('×');
  const offsets = big ? [1, -1, 2, -2, 10, -10] : [1, -1, 2, -2, 3, -3];
  const near = offsets
    .map((offset) => answer + offset)
    .filter((v) => valid(v) && !chosen.includes(v));
  const swapped = Number(String(answer).split('').reverse().join(''));
  if (valid(swapped) && swapped >= 10 && answer % 10 !== 0 && !chosen.includes(swapped))
    near.push(swapped);
  while (chosen.length < CHOICES - 1 && near.length)
    chosen.push(near.splice(int(random, 0, near.length - 1), 1)[0]);
  let filler = answer + 4;
  while (chosen.length < CHOICES - 1) {
    if (!chosen.includes(filler)) chosen.push(filler);
    filler++;
  }
  return chosen;
}

function shuffle<T>(random: Random, items: readonly T[]): T[] {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index--) {
    const other = int(random, 0, index);
    [copy[index], copy[other]] = [copy[other], copy[index]];
  }
  return copy;
}

/**
 * One question at `tier` with four shuffled choices, avoiding the sums in `avoid` (by key,
 * so a turned-round sum counts as the same).
 */
export function quickSum(
  skill: SumKind,
  tier: Tier = 0,
  random: Random = Math.random,
  avoid: readonly string[] = [],
): QuickSum {
  let next = fact(skill, tier, random);
  for (let tries = 0; tries < 24 && avoid.includes(sumKey(next.text)); tries++)
    next = fact(skill, tier, random);
  // A small step may not have enough sums to skip them all: at least never repeat the last two.
  const last = avoid.slice(-2);
  for (let tries = 0; tries < 24 && last.includes(sumKey(next.text)); tries++)
    next = fact(skill, tier, random);
  return {
    text: next.text,
    answer: next.answer,
    key: sumKey(next.text),
    tier,
    choices: shuffle(random, [next.answer, ...distractors(random, next)]),
  };
}

/** The same sum again with its choices in a new order, for a missed sum coming back. */
export function reshuffled(question: QuickSum, random: Random = Math.random): QuickSum {
  let choices = shuffle(random, question.choices);
  for (let tries = 0; tries < 4 && choices.every((v, i) => v === question.choices[i]); tries++)
    choices = shuffle(random, question.choices);
  return { ...question, choices };
}

/** The sum with its question mark: "7 + 5 = ?", or as it is when a number is hidden. */
export function shownSum(text: string): string {
  return text.includes('?') ? text : `${text} = ?`;
}
