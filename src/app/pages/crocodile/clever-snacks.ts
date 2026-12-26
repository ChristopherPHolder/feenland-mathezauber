import type { Comparison, ComparisonQuestion, Side } from './comparison';
import type { ComparisonSkill } from './comparison-levels';

type Random = () => number;
const int = (random: Random, min: number, max: number) =>
  min + Math.floor(random() * (max - min + 1));
const pick = <T>(random: Random, items: readonly T[]): T =>
  items[int(random, 0, items.length - 1)]!;

/** A leaf that fell on a digit. A number never starts with 0, so a hidden first digit is no 0. */
export const LEAF = '🍃';
/** Keeps a number and its unit on one tile. */
const NBSP = '\u00a0';

/** The smallest and the biggest number that can be under the leaves. */
export function leafRange(text: string): readonly [low: number, high: number] {
  const digits = [...text];
  const fill = (first: string, other: string) =>
    Number(digits.map((d, index) => (d === LEAF ? (index ? other : first) : d)).join(''));
  return [fill('1', '0'), fill('9', '9')];
}

/** A number with some digits under leaves; `hidden` lists their places from the left. */
function leafed(random: Random, digits: string, hidden: readonly number[]): Side {
  const shown = [...digits].map((d, index) => (hidden.includes(index) ? LEAF : d)).join('');
  const [low, high] = leafRange(shown);
  let value = int(random, low, high);
  // Only the leaf's own digit is free.
  value = Number(
    [...String(value)].map((d, index) => (hidden.includes(index) ? d : digits[index])).join(''),
  );
  return { text: shown, value };
}

/**
 * One digit lies under a leaf, and still only one side can be bigger: more tens, more hundreds or
 * more places decide. The big side comes first.
 */
function leafPair(random: Random): readonly [Side, Side] {
  const digit = (low = 0, high = 9) => String(int(random, low, high));
  switch (int(random, 0, 5)) {
    // 5🍃 against 48: the tens decide, however big the ones are.
    case 0:
    case 1: {
      const tens = int(random, 2, 9);
      const small = `${tens - 1}${digit(5, 9)}`;
      return random() < 0.5
        ? [leafed(random, `${tens}0`, [1]), { text: small, value: Number(small) }]
        : [{ text: `${tens}${digit(0, 4)}`, value: 0 }, leafed(random, small, [1])];
    }
    // 6🍃 against 5🍃.
    case 2: {
      const tens = int(random, 2, 9);
      return [leafed(random, `${tens}0`, [1]), leafed(random, `${tens - 1}0`, [1])];
    }
    // 🍃3 against 9: two places are more than one.
    case 3: {
      const ones = int(random, 0, 4);
      const small = digit(ones + 3, 9);
      return [leafed(random, `1${ones}`, [0]), { text: small, value: Number(small) }];
    }
    // 1🍃4 against 98, or 🍃12 against 97.
    case 4: {
      const small = `9${digit(3, 9)}`;
      const big = `1${digit(0, 3)}${digit(0, 5)}`;
      return [leafed(random, big, [int(random, 0, 1)]), { text: small, value: Number(small) }];
    }
    // 47🍃 against 469, or 5🍃2 against 498.
    default: {
      const hundreds = int(random, 2, 8);
      if (random() < 0.5) {
        const small = `${hundreds}9${digit(5, 9)}`;
        return [
          leafed(random, `${hundreds + 1}0${digit(0, 4)}`, [1]),
          { text: small, value: Number(small) },
        ];
      }
      const tens = int(random, 2, 9);
      const small = `${hundreds}${tens - 1}${digit(6, 9)}`;
      return [leafed(random, `${hundreds}${tens}0`, [2]), { text: small, value: Number(small) }];
    }
  }
}

interface Units {
  readonly big: string;
  readonly small: string;
  readonly factor: number;
  readonly most: number;
  /** The small units go up in these steps. */
  readonly step: number;
}
const UNITS: readonly Units[] = [
  { big: 'm', small: 'cm', factor: 100, most: 6, step: 10 },
  { big: 'cm', small: 'mm', factor: 10, most: 12, step: 1 },
  { big: 'kg', small: 'g', factor: 1000, most: 3, step: 100 },
  { big: 'h', small: 'min', factor: 60, most: 3, step: 10 },
];

/** 2 m against 150 cm: the bigger number is often the smaller side. */
function unitsPair(random: Random, answer: Comparison): readonly [Side, Side] {
  const { big, small, factor, most, step } = pick(random, UNITS);
  const count = int(random, 1, most);
  const value = count * factor;
  let other = value;
  if (answer !== '=') {
    const away = step * int(random, 1, 4);
    other = answer === '<' ? value + away : value - away;
    // 3 m against 30 cm: one nought short.
    if (answer === '>' && factor >= 100 && random() < 0.35) other = value / 10;
    if (other < step) other = value - step;
  }
  return [
    { text: `${count}${NBSP}${big}`, value },
    { text: `${other}${NBSP}${small}`, value: other },
  ];
}

const plus = (a: number, b: number): Side => ({ text: `${a} + ${b}`, value: a + b });
const minus = (a: number, b: number): Side => ({ text: `${a} − ${b}`, value: a - b });
const times = (a: number, b: number): Side => ({ text: `${a} × ${b}`, value: a * b });

/** Nearly the same sum twice: only one thing differs, so looking is quicker than working out. */
function cleverPair(random: Random, answer: Comparison): readonly [Side, Side] {
  const a = int(random, 26, 58);
  const b = int(random, 13, 24);
  if (answer === '=') {
    const same = pick(random, [
      [plus(a, b), plus(b, a)],
      [plus(a, b), plus(a + 1, b - 1)],
      [minus(a, b), minus(a + 1, b + 1)],
      [times((a % 5) + 5, (b % 6) + 3), times((b % 6) + 3, (a % 5) + 5)],
    ] as const);
    // 8 × 8 turned round is nothing new.
    return same[0].text === same[1].text ? cleverPair(random, answer) : same;
  }
  // The big side first.
  const pair = pick(random, [
    [plus(a + 1, b), plus(a, b)],
    [plus(b, a + 2), plus(b, a)],
    // Taking away more leaves less.
    [minus(a, b), minus(a, b + 1)],
    [minus(a, b - 2), minus(a, b)],
    [minus(a + 1, b), minus(a, b)],
    [times((a % 5) + 5, (b % 6) + 3), times((a % 5) + 4, (b % 6) + 3)],
  ] as const);
  return answer === '>' ? pair : [pair[1], pair[0]];
}

/** The snacks that ask for a clever look; other skills are not made here. */
export function cleverQuestion(
  random: Random,
  skill: ComparisonSkill,
  answer: Comparison,
): ComparisonQuestion | undefined {
  let pair: readonly [Side, Side];
  if (skill === 'leaf') {
    if (answer === '=') {
      const [tens, ones] = [int(random, 2, 9) * 10, int(random, 1, 9)];
      const whole = { text: String(tens + ones), value: tens + ones };
      pair = random() < 0.5 ? [plus(tens, ones), whole] : [whole, plus(tens, ones)];
    } else {
      const [big, small] = leafPair(random).map((side) =>
        side.text.includes(LEAF) ? side : { ...side, value: Number(side.text) },
      ) as [Side, Side];
      pair = answer === '>' ? [big, small] : [small, big];
    }
  } else if (skill === 'units') {
    // Which side has the big unit is chance too.
    if (random() < 0.5) pair = unitsPair(random, answer);
    else {
      const turned = answer === '<' ? '>' : answer === '>' ? '<' : '=';
      const [big, small] = unitsPair(random, turned);
      pair = [small, big];
    }
  } else if (skill === 'clever') pair = cleverPair(random, answer);
  else return undefined;
  return { left: pair[0], right: pair[1], answer };
}
