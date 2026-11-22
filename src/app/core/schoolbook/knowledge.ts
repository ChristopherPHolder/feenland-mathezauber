/**
 * What a class following the Zahlenreise 2 book has learnt by a given book page. A lesson may
 * only ask what its page allows: the specs check every generated question against this, so a
 * child on the 2 times table never meets 3 × 5, and sums to 100 never cross a ten before the
 * book teaches it.
 */

/** Kinds of addition, by the numbers involved and whether the ones cross a ten. */
export type PlusKind =
  /** Within 20, no crossing: 13 + 4, 7 + 3. */
  | 'to20'
  /** Within 20, across ten: 8 + 5. */
  | 'carry20'
  /** Whole tens: 30 + 40. */
  | 'tens+tens'
  /** Whole tens and ones: 40 + 6. */
  | 'tens+ones'
  /** Two-digit plus one-digit, no crossing: 25 + 4. */
  | 'mixed+ones'
  /** Two-digit plus one-digit landing on the next ten: 57 + 3. */
  | 'toNextTen'
  /** Two-digit plus whole tens: 34 + 20. */
  | 'mixed+tens'
  /** Two-digit plus two-digit, no crossing: 45 + 23. */
  | 'mixed+mixed'
  /** Two two-digit numbers making exactly 100: 64 + 36. */
  | 'to100'
  /** Two two-digit numbers making a full hour, 60: 35 min + 25 min (p. 129). */
  | 'to60'
  /** Two-digit plus one-digit across a ten: 47 + 8. */
  | 'mixed+ones carry'
  /** Two-digit plus two-digit across a ten: 47 + 36. */
  | 'mixed+mixed carry';

/** Kinds of subtraction, by the numbers involved and whether the ones cross a ten. */
export type MinusKind =
  /** Within 20, no crossing: 17 − 4, 9 − 3. */
  | 'to20'
  /** Within 20, across ten: 13 − 6. */
  | 'borrow20'
  /** Whole tens: 70 − 30, 100 − 60. */
  | 'tens−tens'
  /** Back to the whole ten: 46 − 6. */
  | 'mixed−ownOnes'
  /** Down to the ones: 46 − 40. */
  | 'mixed−ownTens'
  /** Two-digit minus one-digit, no crossing: 58 − 7. */
  | 'mixed−ones'
  /** Two-digit minus whole tens: 67 − 30. */
  | 'mixed−tens'
  /** Two-digit minus two-digit, no crossing: 68 − 25. */
  | 'mixed−mixed'
  /** Whole tens minus one-digit: 60 − 7. */
  | 'tens−ones'
  /** Whole tens minus two-digit: 40 − 12, 100 − 43. */
  | 'tens−mixed'
  /** Two-digit minus one-digit across a ten: 43 − 7. */
  | 'mixed−ones borrow'
  /** Two-digit minus two-digit across a ten: 72 − 28. */
  | 'mixed−mixed borrow';

export interface Knowledge {
  /** The largest number a question may show or reach. */
  readonly max: 20 | 100 | 1000;
  readonly plus: readonly PlusKind[];
  readonly minus: readonly MinusKind[];
  /** Times tables learnt (the 2 table is 0 × 2 … 10 × 2, in either order). */
  readonly tables: readonly number[];
  /** Sharing by these numbers, within their tables: 35 ÷ 5. */
  readonly divisors: readonly number[];
  /** Sharing a few things between 2, 3 or 4 children from a picture: 12 ÷ 3, quotients to 4. */
  readonly smallShares: boolean;
  /** Times sums from pictures before the tables: any product up to 20 (4 × 3, 5 × 4). */
  readonly smallProducts: boolean;
  /**
   * Doubling as 2 × n beyond the 2 table: none, two-digit numbers whose ones double without
   * crossing a ten (2 × 43, p. 152), or any number to 50 (2 × 27 for 9 × 6, p. 157).
   */
  readonly doubling: 'none' | 'noCarry' | 'all';
  /** Halving: none, numbers to 20, also whole tens (half of 90), or every even number to 100. */
  readonly halving: 'none' | 'to20' | 'tens' | 'all';
  /** Times facts with a whole ten: 3 × 20 dag, 40 ÷ 2 as 4 tens shared. */
  readonly tensProducts: boolean;
  /**
   * One step in the Hunderterfeld: one more or less, ten more or less (47 + 1, 40 − 1, 47 + 10,
   * 52 − 10), whatever kind of sum that would be on its own.
   */
  readonly hundredSquare: boolean;
  /** Equal coins making one euro, before other whole-ten products: 5 × 20 c, 2 × 50 c. */
  readonly coinsToEuro: boolean;
}

type Change = (known: Knowledge) => Knowledge;
const add =
  <K extends 'plus' | 'minus' | 'tables' | 'divisors'>(key: K, ...items: Knowledge[K]) =>
  (known: Knowledge): Knowledge => ({ ...known, [key]: [...known[key], ...items] });

/** Book page → what that page adds, in the order Zahlenreise 2 teaches it. */
const timeline: readonly (readonly [number, Change])[] = [
  // "Die Hälfte von 18 m": halving within 20, worked out by taking away.
  [13, (known) => ({ ...known, halving: 'to20' })],
  [14, add('plus', 'carry20')],
  [14, add('minus', 'borrow20')],
  [18, (known) => ({ ...known, max: 100 })],
  [31, add('tables', 2)],
  [34, add('plus', 'tens+tens')],
  [34, add('minus', 'tens−tens')],
  [42, add('tables', 10)],
  [45, add('plus', 'tens+ones')],
  // Vorgänger and Nachfolger, the Ausschnitte (down is ten more), pages 47–48 and 67.
  [47, (known) => ({ ...known, hundredSquare: true })],
  [50, add('minus', 'mixed−ownOnes', 'mixed−ownTens')],
  [60, add('tables', 5)],
  [69, add('tables', 1)],
  [71, add('tables', 0)],
  [72, add('plus', 'mixed+ones')],
  [73, add('minus', 'mixed−ones')],
  [74, add('plus', 'toNextTen')],
  [75, add('plus', 'mixed+tens')],
  [76, add('minus', 'mixed−tens')],
  [79, (known) => ({ ...known, smallShares: true })],
  [81, add('divisors', 2, 5, 10)],
  [95, add('tables', 4)],
  [96, add('divisors', 4)],
  [113, add('plus', 'to100')],
  // "Wie viele 10-Cent-Münzen sind so viel wert wie 1 Euro?", 5 × 20 c: page 117.
  [117, (known) => ({ ...known, coinsToEuro: true })],
  [120, add('tables', 3)],
  [120, add('divisors', 3)],
  // "Wie viele Minuten fehlen auf eine Stunde?" 51 min + 9 min, 35 min + 25 min = 1 h.
  [129, add('plus', 'to60')],
  [135, add('plus', 'mixed+mixed')],
  [136, add('minus', 'mixed−mixed')],
  [137, add('minus', 'tens−ones')],
  [139, add('minus', 'tens−mixed')],
  [140, add('plus', 'mixed+ones carry')],
  [147, (known) => ({ ...known, tensProducts: true })],
  // Page 152 doubles 41, 22, 34, 13: the ones never cross a ten.
  [151, (known) => ({ ...known, doubling: 'noCarry' })],
  [154, (known) => ({ ...known, halving: 'to20' })],
  [155, (known) => ({ ...known, halving: 'tens' })],
  [156, (known) => ({ ...known, halving: 'all' })],
  [157, add('tables', 6)],
  // "Verdopple die Rechnungen der Malreihe von 3": 9 × 3 = 27, so 9 × 6 is double 27.
  [157, (known) => ({ ...known, doubling: 'all' })],
  // "18 : 6 = 3" and the beetles' legs back to beetles, page 158.
  [158, add('divisors', 6)],
  [159, add('tables', 8)],
  // "56 : 8 = 7" and the spiders' legs back to spiders, page 160.
  [160, add('divisors', 8)],
  [166, add('minus', 'mixed−ones borrow')],
  [168, add('plus', 'mixed+mixed carry')],
  [169, add('minus', 'mixed−mixed borrow')],
  [174, add('tables', 9)],
  [174, add('divisors', 9)],
  [176, add('tables', 7)],
  [182, add('divisors', 7)],
  [191, (known) => ({ ...known, max: 1000 })],
];

const start: Knowledge = {
  max: 20,
  plus: ['to20'],
  minus: ['to20'],
  tables: [],
  divisors: [],
  smallShares: false,
  smallProducts: false,
  doubling: 'none',
  halving: 'none',
  tensProducts: false,
  hundredSquare: false,
  coinsToEuro: false,
};

/** Everything taught on or before this book page. */
export function knowledgeAt(page: number): Knowledge {
  return timeline
    .filter(([from]) => from <= page)
    .reduce((known, [, change]) => change(known), start);
}

/** The kind of `a + b`, with the larger number first or not. */
export function plusKind(a: number, b: number): PlusKind {
  const [x, y] = a >= b ? [a, b] : [b, a];
  const sum = x + y;
  const ones = (x % 10) + (y % 10);
  // 8 + 5 crosses ten; 7 + 3 and 15 + 5 only land on it.
  if (sum <= 20) return ones > 10 ? 'carry20' : 'to20';
  if (x % 10 === 0 && y % 10 === 0) return 'tens+tens';
  if (y < 10) {
    if (x % 10 === 0) return 'tens+ones';
    if (ones < 10) return 'mixed+ones';
    return ones === 10 ? 'toNextTen' : 'mixed+ones carry';
  }
  if (x % 10 === 0 || y % 10 === 0) return 'mixed+tens';
  if (sum === 100) return 'to100';
  if (sum === 60) return 'to60';
  return ones < 10 ? 'mixed+mixed' : 'mixed+mixed carry';
}

/** The kind of `a − b` (a ≥ b). */
export function minusKind(a: number, b: number): MinusKind {
  if (a <= 20) return a > 10 && b % 10 > a % 10 ? 'borrow20' : 'to20';
  if (a % 10 === 0 && b % 10 === 0) return 'tens−tens';
  if (b < 10) {
    if (a % 10 === 0) return 'tens−ones';
    if (b === a % 10) return 'mixed−ownOnes';
    return b < a % 10 ? 'mixed−ones' : 'mixed−ones borrow';
  }
  if (b % 10 === 0) return b === a - (a % 10) ? 'mixed−ownTens' : 'mixed−tens';
  if (a % 10 === 0) return 'tens−mixed';
  return b % 10 <= a % 10 ? 'mixed−mixed' : 'mixed−mixed borrow';
}
