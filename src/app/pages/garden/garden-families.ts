import { pick, randomInt, type Random } from '../../core/random';

/**
 * Number families: Momo names a rule and the child lights every stone that fits. On the hundred
 * square each family makes a picture (the ones a column, the tens a row, equal sums a slanted
 * line), and seeing it is what the turns are for.
 *
 * Pure: which families there are, who belongs to them and how one is dealt.
 */

/**
 * - `ones`: all numbers with 7 ones;
 * - `tens`: all numbers with 3 tens (30 lies at the end of the row above the others);
 * - `twins`: both digits the same;
 * - `sum`: tens and ones together make 7;
 * - `between`: all numbers between 37 and 43, over the end of a row.
 */
export type FamilyKind = 'ones' | 'tens' | 'twins' | 'sum' | 'between';

export interface FamilyRule {
  readonly kinds: readonly FamilyKind[];
  /** The numbers on show from the start, as on a find turn. */
  readonly rulers: 'frame' | 'corners';
  /** One member glows from the start, so a rule never heard before can be seen. */
  readonly example: boolean;
}

export interface Family {
  readonly kind: FamilyKind;
  /** The digit of `ones` and `tens`, the total of `sum`; 0 for the others. */
  readonly value: number;
  /** `between`: the numbers on either side, which do not belong. */
  readonly ends?: readonly [number, number];
  /** Every stone of the family, in counting order. */
  readonly members: readonly number[];
  /** The members that glow from the start. */
  readonly start: readonly number[];
}

const NUMBERS = Array.from({ length: 100 }, (_, index) => index + 1);
const tensOf = (stone: number) => Math.floor(stone / 10);
const onesOf = (stone: number) => stone % 10;

/** Who belongs to a family. */
export function familyMembers(
  kind: FamilyKind,
  value: number,
  ends?: readonly [number, number],
): number[] {
  return NUMBERS.filter((stone) => {
    switch (kind) {
      case 'ones':
        return onesOf(stone) === value;
      case 'tens':
        return tensOf(stone) === value;
      case 'twins':
        return stone < 100 && tensOf(stone) === onesOf(stone);
      case 'sum':
        return stone < 100 && tensOf(stone) + onesOf(stone) === value;
      case 'between':
        return !!ends && stone > ends[0] && stone < ends[1];
    }
  });
}

/** Two families of a round are never the same one. */
export const familyKey = ({ kind, value, ends }: Family) => `${kind}-${ends?.join('-') ?? value}`;

/** Deals a family that is not in `taken`; the kind gives way when all of its families were. */
export function dealFamily(
  rule: FamilyRule,
  rulers: readonly number[],
  taken: ReadonlySet<string>,
  kind: FamilyKind,
  random: Random,
): Family {
  for (let attempt = 0; ; attempt++) {
    const now = attempt < 60 ? kind : pick(random, rule.kinds);
    // 1 ten or 1 one: the whole family could be on show in the ruler column.
    const value =
      now === 'ones' || now === 'tens'
        ? randomInt(random, 2, 9)
        : now === 'sum'
          ? randomInt(random, 5, 9)
          : 0;
    let ends: [number, number] | undefined;
    if (now === 'between') {
      // It always runs over the end of a row, where counting on needs a thought.
      const from = randomInt(random, 1, 8) * 10 + randomInt(random, 5, 8);
      ends = [from, from + randomInt(random, 6, 9)];
    }
    const members = familyMembers(now, value, ends);
    const shown = members.filter((stone) => rulers.includes(stone));
    const start =
      rule.example && now !== 'between' && !shown.length ? [pick(random, members)] : shown;
    const family: Family = { kind: now, value, ...(ends && { ends }), members, start };
    if (taken.has(familyKey(family)) && attempt < 500) continue;
    return family;
  }
}

/**
 * The family drawn as a pattern a child can read without words: "▢7" for 7 ones, "3▢" for
 * 3 tens, "▢ + ▢ = 7", "37 … 43". The twins show the one that glows.
 */
export function familySign({ kind, value, ends, start }: Family): string {
  switch (kind) {
    case 'ones':
      return `▢${value}`;
    case 'tens':
      return `${value}▢`;
    case 'sum':
      return `▢ + ▢ = ${value}`;
    case 'twins':
      return `${start[0] ?? 11} …`;
    case 'between':
      return `${ends![0]} … ${ends![1]}`;
  }
}
