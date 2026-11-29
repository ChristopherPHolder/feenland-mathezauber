import { factor, format, int, LessonPlan, pick, q, Random } from '../formats';
import { product, share } from './chapter-10';

/**
 * Fit für die 3. Klasse, pages 198–203: the whole year mixed, one lesson per double page. Every
 * calculation stays within 100, as in the book; only place value reads numbers to 1000.
 */

/** Two-digit plus two-digit to 100, with or without crossing a ten: 25 + 13, 29 + 52. */
const plus = format((r) => {
  const a = int(r, 11, 89);
  const b = int(r, 11, 100 - a);
  return b < 11 || a % 10 === 0 || b % 10 === 0 ? null : q(`${a} + ${b} = □`, a + b);
});

/** Two-digit minus two-digit, with or without crossing a ten: 68 − 29, 90 − 25, 98 − 80. */
const minus = format((r) => {
  const a = int(r, 30, 100);
  const b = int(r, 11, a - 11);
  return b % 10 === 0 && a % 10 === 0 ? null : q(`${a} − ${b} = □`, a - b);
});

/** Times facts with the 1 now and then, as on the pages: 9 × 1, 1 × 6, 8 × 8. */
const timesWithOne = format((r) => {
  const a = factor(r, 1);
  const b = factor(r, 1);
  return a === 1 && b === 1 ? null : q(`${a} × ${b} = □`, a * b);
});

/** A missing number in a two-digit sum: □ + 27 = 73, □ − 29 = 39. */
const missingStart = format((r) => {
  const a = int(r, 11, 60);
  const b = int(r, 11, 100 - a);
  if (b < 11) return null;
  return r() < 0.5 ? q(`□ + ${b} = ${a + b}`, a) : q(`□ − ${b} = ${a}`, a + b);
}, 'hard');

// ---------------------------------------------------------------------------------------------
// Pages 198–199: number line, rounding, the four operations, comparing, money.

/** Runde! 47 ≈ □. */
const rounding = format((r) => {
  const n = int(r, 11, 99);
  return n % 10 === 0 ? null : q(`${n} ≈ □`, Math.floor((n + 5) / 10) * 10);
});

/** The number between two neighbours on the line from 0 to 100: 57 < □ < 59. */
const onTheLine = format((r) => {
  const n = int(r, 11, 99);
  return q(`${n - 1} < □ < ${n + 1}`, n);
}, 'medium');

/** What is in the purse: 20 € + 20 € + 5 € + 1 € = □ €. */
const PURSE = [50, 20, 20, 10, 10, 5, 2, 1, 1] as const;
const purse = format((r) => {
  const count = int(r, 3, 4);
  const coins = Array.from({ length: count }, () => pick(r, PURSE)).sort((a, b) => b - a);
  const total = coins.reduce((sum, coin) => sum + coin, 0);
  return total > 100 || total < 15
    ? null
    : q(`${coins.map((c) => `${c} €`).join(' + ')} = □ €`, total);
}, 'medium');

export const fit1: LessonPlan = {
  distinct: 1300,
  knowledge: (known) => ({ ...known, max: 100 }),
  formats: [plus, minus, timesWithOne, share, rounding, onTheLine, purse, missingStart],
};

// ---------------------------------------------------------------------------------------------
// Pages 200–201: lengths, the hundred square, times in stories, place value.

/** A string 1 m long, 90 cm cut off: 1 m − 90 cm = □ cm; 1 m = □ dm; 1 h = □ min. */
const lengths = format((r) => {
  const kind = int(r, 0, 3);
  if (kind === 0) {
    const cut = int(r, 1, 9) * 10 + pick(r, [0, 0, int(r, 1, 9)]);
    return q(`1 m − ${cut} cm = □ cm`, 100 - cut);
  }
  if (kind === 1) {
    const dm = int(r, 1, 10);
    return r() < 0.5 ? q(`${dm} dm = □ cm`, dm * 10) : q(`□ dm = ${dm * 10} cm`, dm);
  }
  if (kind === 2) return pick(r, [q('1 m = □ cm', 100), q('1 m = □ dm', 10), q('1 h = □ min', 60)]);
  // 1 m is 100 cm: what is missing to a metre.
  const have = int(r, 11, 89);
  return have % 10 === 0 ? null : q(`${have} cm + □ cm = 1 m`, 100 - have);
});

/** Ausschnitte aus dem Hunderterfeld: the numbers above, below, left and right. */
const hundredSquare = format((r) => {
  const n = int(r, 12, 89);
  if (n % 10 === 0 || n % 10 === 1) return null;
  const [sign, step] = pick(r, [
    ['−', 10],
    ['+', 10],
    ['−', 1],
    ['+', 1],
  ] as const);
  return r() < 0.6
    ? q(`${n} ${sign} ${step} = □`, sign === '+' ? n + step : n - step)
    : q(`□ ${sign} ${step} = ${n}`, sign === '+' ? n - step : n + step);
});

/** Pairs of socks and weeks: 7 × 2 = □, 9 × 7 = □, □ × 7 = 63. */
const weeksAndPairs = format((r) => {
  const n = int(r, 2, 10);
  const per = pick(r, [2, 7]);
  return r() < 0.6 ? q(`${n} × ${per} = □`, n * per) : q(`□ × ${per} = ${n * per}`, n);
}, 'medium');

/** Wie heißen die Zahlen? 3 H 7 T = □, 4 T 5 O = □, out of order: 5 O + 4 T = □. */
const namedPlaces = format((r) => {
  const kind = int(r, 0, 2);
  if (kind === 0) {
    const h = int(r, 1, 9);
    const t = int(r, 1, 9);
    return q(`${h} H ${t} T = □`, h * 100 + t * 10);
  }
  const t = int(r, 1, 9);
  const o = int(r, 1, 9);
  return kind === 1 ? q(`${t} T ${o} O = □`, t * 10 + o) : q(`${o} O + ${t} T = □`, t * 10 + o);
}, 'medium');

export const fit2: LessonPlan = {
  distinct: 1500,
  formats: [
    plus,
    minus,
    product,
    share,
    lengths,
    hundredSquare,
    weeksAndPairs,
    namedPlaces,
    missingStart,
  ],
};

// ---------------------------------------------------------------------------------------------
// Pages 202–203: riddles, litres and weights, writing numbers.

/** Zahlenrätsel: mal 9 gibt 81 (□ × 9 = 81); durch 7 gibt 5 (□ ÷ 7 = 5). */
const riddles = format((r) => {
  const n = int(r, 2, 10);
  const by = int(r, 3, 10);
  return r() < 0.5 ? q(`□ × ${by} = ${n * by}`, n) : q(`□ ÷ ${by} = ${n}`, n * by);
}, 'medium');

/** How often a 3 l can fills from 30 l: 30 l ÷ 3 l = □. */
const fillings = format((r) => {
  const [n, can] = [int(r, 2, 10), int(r, 2, 10)];
  return q(`${n * can} l ÷ ${can} l = □`, n);
}, 'medium');

/**
 * Weighing in dag and kg: 84 dag + □ dag = 1 kg, 1 kg − 40 dag = □ dag, the weights. The weights
 * come from one set, as on the scales of page 203 (50, 20, 1, 1 and 1 dag for the tin): never
 * four 20-dag weights.
 */
const WEIGHTS = [50, 20, 20, 10, 5, 2, 1, 1, 1] as const;
function weights(r: Random): number[] | null {
  const set = WEIGHTS.filter(() => r() < 0.45);
  return set.length < 3 || set.length > 5 ? null : set;
}
const weighing = format((r) => {
  const kind = int(r, 0, 2);
  if (kind === 0) {
    const have = int(r, 11, 99);
    return have % 10 === 0 ? null : q(`${have} dag + □ dag = 1 kg`, 100 - have);
  }
  if (kind === 1) {
    const take = int(r, 1, 9) * 10 + pick(r, [0, int(r, 1, 9)]);
    return q(`1 kg − ${take} dag = □ dag`, 100 - take);
  }
  const set = weights(r);
  if (!set) return null;
  const total = set.reduce((sum, w) => sum + w, 0);
  return total > 100 ? null : q(`${set.map((w) => `${w} dag`).join(' + ')} = □ dag`, total);
}, 'medium');

/** Schreibe die Zahlen auf: siebenunddreißig, achthundertfünfzig. */
const writeNumbers = format((r) => {
  const h = int(r, 1, 9);
  const t = int(r, 1, 9);
  const o = int(r, 0, 9);
  return r() < 0.5
    ? q(`${t} T ${o} O = □`, t * 10 + o)
    : q(`${h} H ${t} T ${o} O = □`, h * 100 + t * 10 + o);
});

export const fit3: LessonPlan = {
  distinct: 1300,
  formats: [
    plus,
    minus,
    timesWithOne,
    share,
    riddles,
    fillings,
    weighing,
    writeNumbers,
    missingStart,
  ],
};

export const chapter11: Readonly<Record<string, LessonPlan>> = {
  'zr2-198': fit1,
  'zr2-200': fit2,
  'zr2-202': fit3,
};
