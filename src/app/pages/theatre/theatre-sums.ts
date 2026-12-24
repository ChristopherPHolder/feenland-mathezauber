/** Sums as the theatre writes them, and the five things that can happen in a story. */

export type Op = '+' | '−' | '×' | '÷';

/** 9 + 4 − 3: worked out from left to right. Times and sharing only ever stand alone. */
export interface Sum {
  readonly nums: readonly number[];
  readonly ops: readonly Op[];
}

export const sum = (first: number, op: Op, second: number): Sum => ({
  nums: [first, second],
  ops: [op],
});

export function sumValue({ nums, ops }: Sum): number {
  return ops.reduce((value, op, index) => {
    const next = nums[index + 1]!;
    if (op === '+') return value + next;
    if (op === '−') return value - next;
    return op === '×' ? value * next : value / next;
  }, nums[0]!);
}

/** The sum in the sky's form ("7 + 5", "3 × 4"): the key for a spec and for `FactMemory`. */
export function sumKey({ nums, ops }: Sum): string {
  return nums.map((n, index) => (index ? `${ops[index - 1]} ${n}` : `${n}`)).join(' ');
}

/** The sum as a child of this language writes it: 3 · 4 and 12 : 3 in German. */
export function sumText(sum: Sum, signs: { readonly times: string; readonly share: string }) {
  return sumKey(sum).replaceAll('×', signs.times).replaceAll('÷', signs.share);
}

/** What happens in a story. Stories are sorted by this, never by a word in them. */
export const HAPPENINGS = ['together', 'away', 'compare', 'groups', 'share'] as const;
export type Happening = (typeof HAPPENINGS)[number];

/** The plan a child picks: one thing that happens, or two in a row. */
export type Plan = Happening | `${'together' | 'away'}-${'together' | 'away'}`;

/** How a play is built: what happens, and which part of it nobody knows yet. */
export type PlayShape =
  | 'join'
  | 'parts'
  | 'away'
  | 'gone'
  | 'beforeAway'
  | 'beforeJoin'
  | 'came'
  | 'diff'
  | 'more'
  | 'less'
  | 'groups'
  | 'sharing'
  | 'pack'
  | 'two'
  | 'extra';
