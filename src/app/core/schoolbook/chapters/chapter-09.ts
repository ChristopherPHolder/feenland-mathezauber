import { factor, format, int, LessonPlan, pick, q, Random } from '../formats';

/**
 * Chapter 9, pages 166–180: minus across a ten (43 − 7, and −9 as −10 + 1), two-digit plus and
 * minus across a ten in several ways, the difference between two numbers, the 9 and 7 tables,
 * rounding to tens with estimates, and Mathe-Check 9 with the Rechenmauern of page 179.
 */

const tensOf = (n: number) => n - (n % 10);

/** Rounded to the nearest ten, a five rounds up: 45 ≈ 50. */
const rounded = (n: number) => Math.floor((n + 5) / 10) * 10;

/** A row of five numbers with one gap: 18, 27, 36, □, 54. */
function row(random: Random, numbers: readonly number[]) {
  const gap = pick(random, [4, 4, 3, 2]);
  return q(numbers.map((n, i) => (i === gap ? '□' : String(n))).join(', '), numbers[gap]!);
}

/** Two-digit minus one-digit that goes below the ten: 43 − 7, sometimes 13 − 5. */
function belowTen(random: Random, smallest = 3): [number, number] {
  for (;;) {
    const a = random() < 0.08 ? int(random, 11, 18) : int(random, 21, 98);
    const ones = a % 10;
    if (ones === 0 || ones === 9) continue;
    return [a, int(random, Math.max(smallest, ones + 1), 9)];
  }
}

/** Two mixed tens (no whole tens) whose ones cross a ten: 47 + 36, 24 + 18. */
function carryPair(random: Random): [number, number] {
  for (;;) {
    const a = int(random, 11, 88);
    const b = int(random, 11, 88);
    const ones = (a % 10) + (b % 10);
    if (a % 10 === 0 || b % 10 === 0 || ones < 10 || a + b > 99) continue;
    // The book always goes past the ten (24 + 18); landing on it (24 + 16) only now and then.
    if (ones === 10 && random() < 0.7) continue;
    return [a, b];
  }
}

/** Two mixed tens, the second one's ones bigger: 72 − 28 borrows a ten. */
function borrowPair(random: Random): [number, number] {
  for (;;) {
    const a = int(random, 21, 98);
    const b = int(random, 11, a - 2);
    if (a % 10 === 0 || b % 10 <= a % 10) continue;
    return [a, b];
  }
}

/** Minus across the ten, with Zahra's steps and Reiko's −10 + 1 (pages 166–167). */
const belowTheTen: LessonPlan = {
  distinct: 300,
  formats: [
    format((r) => {
      const [a, b] = belowTen(r);
      return q(`${a} − ${b} = □`, a - b);
    }),
    // Zahra: first down to the ten, then the rest. 43 − 3 − 4.
    format((r) => {
      const [a, b] = belowTen(r);
      return a < 21 ? null : q(`${a} − ${a % 10} − ${b - (a % 10)} = □`, a - b);
    }),
    format((r) => {
      const [a, b] = belowTen(r);
      return q(`${a} € − ${b} € = □ €`, a - b);
    }),
    // Immer minus 9, immer minus 8.
    format((r) => {
      const [a, b] = belowTen(r, 8);
      return a < 21 ? null : q(`${a} − ${b} = □`, a - b);
    }),
    // Reiko's way: minus 9 is minus 10 plus 1, minus 8 is minus 10 plus 2.
    format((r) => {
      const [a, b] = belowTen(r, 8);
      return a < 21 ? null : q(`${a} − 10 + ${10 - b} = □`, a - b);
    }),
    // What is left to take after the ten: 43 − 7 = 40 − □.
    format((r) => {
      const [a, b] = belowTen(r);
      return a < 21 ? null : q(`${a} − ${b} = ${tensOf(a)} − □`, b - (a % 10));
    }, 'medium'),
    format((r) => {
      const [a, b] = belowTen(r);
      return q(`${a} − □ = ${a - b}`, b);
    }, 'medium'),
    format((r) => {
      const [a, b] = belowTen(r);
      return q(`□ − ${b} = ${a - b}`, a);
    }, 'hard'),
    // Rechenpäckchen: both numbers one less, the same result. 65 − 6 = 64 − □.
    format((r) => {
      const [a, b] = belowTen(r, 4);
      return a < 21 ? null : q(`${a} − ${b} = ${a - 1} − □`, b - 1);
    }, 'hard'),
  ],
};

/** Mixed tens plus and minus across a ten, the book's four ways each (pages 168–169). */
const acrossTwoDigit: LessonPlan = {
  distinct: 300,
  knowledge: (known) => ({ ...known, minus: [...known.minus, 'mixed−mixed borrow'] }),
  formats: [
    format((r) => {
      const [a, b] = carryPair(r);
      return q(`${a} + ${b} = □`, a + b);
    }),
    // 24 + 18 as the orchestra children work it out.
    format((r) => {
      const [a, b] = carryPair(r);
      const way = pick(r, [
        `${a} + ${tensOf(b)} + ${b % 10}`,
        `${a} + ${b % 10} + ${tensOf(b)}`,
        `${tensOf(a)} + ${tensOf(b)} + ${a % 10} + ${b % 10}`,
        `${b} + ${tensOf(a)} + ${a % 10}`,
      ]);
      return q(`${way} = □`, a + b);
    }),
    format((r) => {
      const [a, b] = borrowPair(r);
      return q(`${a} − ${b} = □`, a - b);
    }),
    // 72 − 28: ones first, tens first, or down to the ten on the way.
    format((r) => {
      const [a, b] = borrowPair(r);
      const way = pick(r, [
        `${a} − ${b % 10} − ${tensOf(b)}`,
        `${a} − ${tensOf(b)} − ${b % 10}`,
        `${a} − ${a % 10} − ${tensOf(b)} − ${(b % 10) - (a % 10)}`,
      ]);
      return q(`${way} = □`, a - b);
    }, 'medium'),
    // Hier gibt es einen Rechenvorteil: 67 − 39 as 67 − 40 + 1.
    format((r) => {
      const [a, b] = borrowPair(r);
      return b % 10 < 8 ? null : q(`${a} − ${b} = □`, a - b);
    }),
    format((r) => {
      const [a, b] = borrowPair(r);
      const up = tensOf(b) + 10;
      return b % 10 < 8 || up > a ? null : q(`${a} − ${up} + ${up - b} = □`, a - b);
    }, 'medium'),
    format((r) => {
      const [a, b] = borrowPair(r);
      const up = tensOf(b) + 10;
      return b % 10 < 8 || up > a ? null : q(`${a} − ${b} = ${a} − ${up} + □`, up - b);
    }, 'medium'),
    // Welche Ziffer fehlt? 45 + 3□ = 82, 36 + □8 = 64, □7 + 49 = 76.
    format((r) => {
      const [a, b] = carryPair(r);
      const shown = pick(r, [
        [`${a} + ${Math.floor(b / 10)}□ = ${a + b}`, b % 10],
        [`${a} + □${b % 10} = ${a + b}`, Math.floor(b / 10)],
        [`□${a % 10} + ${b} = ${a + b}`, Math.floor(a / 10)],
      ] as const);
      return q(shown[0], shown[1]);
    }, 'hard'),
  ],
};

/** How far apart two numbers are: 49 + □ = 52, 52 − □ = 49, 52 − 49 = □. */
function threeWays(a: number, b: number, unit = '') {
  const u = unit ? ` ${unit}` : '';
  return [
    q(`${a}${u} + □${u} = ${b}${u}`, b - a),
    q(`${b}${u} − □${u} = ${a}${u}`, b - a),
    q(`${b}${u} − ${a}${u} = □${u}`, b - a),
  ];
}

/** The difference, three ways, and counting up when the numbers are close (pages 170–171). */
const difference: LessonPlan = {
  distinct: 250,
  formats: [
    format((r) => {
      const a = int(r, 11, 85);
      const b = a + int(r, 3, 19);
      return b > 99 ? null : pick(r, threeWays(a, b));
    }),
    // Birth sizes, ages, weights and prices (80 € and 90 € are no difference to work out).
    format((r) => {
      const a = int(r, 12, 80);
      const b = a + int(r, 3, 32);
      if (b > 99 || (a % 10 === 0 && b % 10 === 0)) return null;
      return pick(r, threeWays(a, b, pick(r, ['cm', 'kg', '€'])));
    }),
    // Die Zehner sind gleich: 79 − 76.
    format((r) => {
      const tens = int(r, 1, 9) * 10;
      const low = int(r, 1, 7);
      const high = int(r, low + 2, 9);
      return q(`${tens + high} − ${tens + low} = □`, high - low);
    }),
    // Close together across a ten: 82 − 79, count up 79 → 80 → 82.
    format((r) => {
      const next = int(r, 2, 9) * 10;
      const a = next - int(r, 1, 4);
      const b = next + int(r, 1, 4);
      const [countUp, , takeAway] = threeWays(a, b);
      return b - a > 6 ? null : pick(r, [countUp!, takeAway!, takeAway!]);
    }),
    // Rechenmauer: the top and the left brick, the right one is the difference.
    format((r) => {
      const a = int(r, 2, 9) * 10 - int(r, 1, 5);
      const b = a + int(r, 2, 6);
      return b > 99 ? null : q(`${a} + □ = ${b}`, b - a);
    }),
    // 31 − □ = 3: which number is just below?
    format((r) => {
      const left = int(r, 2, 5);
      const b = int(r, 2, 9) * 10 + int(r, 1, left - 1);
      return q(`${b} − □ = ${left}`, b - left);
    }, 'medium'),
    // Further apart: Leni's scooter for 52 € and Zahra's for 84 €.
    format((r) => {
      const a = int(r, 11, 70);
      const b = a + int(r, 20, 40);
      if (b > 99 || a % 10 === 0 || b % 10 === 0) return null;
      return pick(r, threeWays(a, b, pick(r, ['', '', '€', 'kg'])));
    }, 'hard'),
  ],
};

/** The 9 table, its swap and share facts, and 7 × 9 as 70 − 7 (pages 174–175). */
const nineTimes: LessonPlan = {
  distinct: 120,
  formats: [
    format((r) => {
      const n = factor(r);
      return q(`${n} × 9 = □`, n * 9);
    }),
    format((r) => {
      const n = factor(r, 1);
      return q(`9 × ${n} = □`, n * 9);
    }),
    format((r) => {
      const n = factor(r, 1);
      return q(`${n * 9} ÷ 9 = □`, n);
    }),
    format((r) => row(r, rowOf(r, 9))),
    format((r) => {
      const n = factor(r, 1);
      return q(`□ × 9 = ${n * 9}`, n);
    }, 'medium'),
    // The 10 trick: 7 × 9 is 7 tens take away 7.
    format((r) => {
      const n = int(r, 2, 10);
      return pick(r, [
        q(`${n} × 9 = ${n * 10} − □`, n),
        q(`${n} × 10 − ${n} = □`, n * 9),
        q(`${n} × 10 − ${n} × 9 = □`, n),
      ]);
    }, 'medium'),
    // From a key fact or a neighbour: 7 × 9 = 5 × 9 + □, 6 × 9 = □ × 9 + 9.
    format((r) => fromKeyFact(r, 9), 'medium'),
    format((r) => fromNeighbour(r, 9), 'medium'),
    // Number families: 36, 9, 4 make 4 × 9 and 36 ÷ 9.
    format((r) => {
      const n = pick(r, [2, 3, 4, 5, 6, 8, 9, 10]);
      return pick(r, [
        q(`${n * 9} ÷ □ = ${n}`, 9),
        q(`${n * 9} ÷ □ = 9`, n),
        q(`□ ÷ 9 = ${n}`, n * 9),
      ]);
    }, 'hard'),
  ],
};

/** Five numbers in a row of a times table, going up or down: 18, 27, 36, 45, 54. */
function rowOf(random: Random, table: number): number[] {
  const first = int(random, 0, 6);
  const up = [0, 1, 2, 3, 4].map((i) => (first + i) * table);
  return random() < 0.7 ? up : up.reverse();
}

/** n × table from the nearest key fact (1×, 2×, 5×, 10×): 7 × 9 = 5 × 9 + □. */
function fromKeyFact(random: Random, table: number) {
  const n = pick(random, [3, 4, 6, 7, 8, 9]);
  const key = { 3: 2, 4: random() < 0.5 ? 5 : 2, 6: 5, 7: 5, 8: 10, 9: 10 }[n]!;
  return key < n
    ? q(`${n} × ${table} = ${key} × ${table} + □`, (n - key) * table)
    : q(`${n} × ${table} = ${key} × ${table} − □`, (key - n) * table);
}

/** n × table from the fact one before or after: 7 × 7 = □ × 7 + 7, 7 × 7 = □ − 7. */
function fromNeighbour(random: Random, table: number) {
  const n = int(random, 2, 9);
  return random() < 0.5
    ? q(`${n} × ${table} = □ × ${table} + ${table}`, n - 1)
    : q(`${n} × ${table} = □ − ${table}`, (n + 1) * table);
}

/** The 7 table through the swap facts, 7 × 7 from its neighbours, weeks of 7 days (page 176). */
const sevenTimes: LessonPlan = {
  distinct: 90,
  formats: [
    format((r) => {
      const n = factor(r);
      return q(`${n} × 7 = □`, n * 7);
    }),
    format((r) => {
      const n = factor(r, 1);
      return n === 7 ? null : q(`7 × ${n} = □`, n * 7);
    }),
    // Bei der Malreihe von 7 hilft die Tauschaufgabe; 7 × 7 has none, it comes from its neighbours.
    format((r) => {
      const n = int(r, 2, 10);
      return n === 7 ? null : q(`${n} × 7 = 7 × □`, n);
    }),
    // Weeks: 3 weeks have 7 + 7 + 7 days.
    format((r) => {
      const weeks = int(r, 2, 5);
      return q(`${Array(weeks).fill(7).join(' + ')} = □`, weeks * 7);
    }),
    format((r) => row(r, rowOf(r, 7))),
    format((r) => {
      const weeks = int(r, 2, 5);
      return q(`${Array(weeks).fill(7).join(' + ')} = □ × 7`, weeks);
    }, 'medium'),
    format((r) => fromNeighbour(r, 7), 'medium'),
    format((r) => fromKeyFact(r, 7), 'medium'),
    // Like the ink blot on page 164: ■ · 7 = 49.
    format((r) => {
      const n = factor(r, 1);
      return q(`□ × 7 = ${n * 7}`, n);
    }, 'medium'),
  ],
};

/** Two numbers whose estimate is the same whether you round first or round the result. */
function estimable(random: Random, op: '+' | '−'): [number, number] | null {
  const a = int(random, 11, 89);
  const b = int(random, 11, op === '+' ? 99 - a : a - 5);
  if (a % 10 === 0 || b % 10 === 0 || b < 11) return null;
  const exact = op === '+' ? a + b : a - b;
  const estimate = op === '+' ? rounded(a) + rounded(b) : rounded(a) - rounded(b);
  return rounded(exact) === estimate && estimate > 0 && estimate <= 100 ? [a, b] : null;
}

/** Rounding to tens and estimating sums and differences (pages 177–178). */
const UNITS = ['€', 'cm', 'kg', 'm'] as const;
const rounding: LessonPlan = {
  distinct: 200,
  formats: [
    format((r) => {
      const n = int(r, 11, 99);
      return n % 10 === 0 ? null : q(`${n} ≈ □`, rounded(n));
    }),
    // Prices on the toy shelf, lengths and weights, the card game for 7 €.
    format((r) => {
      const n = r() < 0.1 ? int(r, 5, 9) : int(r, 11, 99);
      const unit = pick(r, UNITS);
      return n % 10 === 0 ? null : q(`${n} ${unit} ≈ □ ${unit}`, rounded(n));
    }),
    // About how much? Round the two prices and add them.
    format((r) => {
      const a = int(r, 5, 60);
      const b = int(r, 5, 95 - a);
      const estimate = rounded(a) + rounded(b);
      return a % 10 === 0 || b % 10 === 0 || rounded(a + b) !== estimate
        ? null
        : q(`${a} € + ${b} € ≈ □ €`, estimate);
    }, 'medium'),
    // Which rounded numbers fit the task? 61 + 32 ≈ 60 + □.
    format((r) => {
      const pair = estimable(r, '+');
      if (!pair) return null;
      const [a, b] = pair;
      return r() < 0.5
        ? q(`${a} + ${b} ≈ ${rounded(a)} + □`, rounded(b))
        : q(`${a} + ${b} ≈ □ + ${rounded(b)}`, rounded(a));
    }, 'medium'),
    format((r) => {
      const pair = estimable(r, '−');
      if (!pair) return null;
      const [a, b] = pair;
      return r() < 0.5
        ? q(`${a} − ${b} ≈ ${rounded(a)} − □`, rounded(b))
        : q(`${a} − ${b} ≈ □ − ${rounded(b)}`, rounded(a));
    }, 'medium'),
    // Fridolin's racket, balls and shorts: are 70 € enough?
    format((r) => {
      const a = int(r, 5, 59);
      const b = int(r, 5, 39);
      const c = int(r, 5, 99 - a - b);
      const estimate = rounded(a) + rounded(b) + rounded(c);
      return [a, b, c].some((n) => n % 10 === 0) ||
        a + b + c > 99 ||
        rounded(a + b + c) !== estimate
        ? null
        : q(`${a} € + ${b} € + ${c} € ≈ □ €`, estimate);
    }, 'hard'),
  ],
};

/** Mathe-Check 9: the whole chapter, and the Rechenmauern of page 179 as sums. */
const check: LessonPlan = {
  distinct: 300,
  formats: [
    belowTheTen.formats[0]!,
    belowTheTen.formats[4]!,
    acrossTwoDigit.formats[0]!,
    acrossTwoDigit.formats[2]!,
    // Two wells, 53 m and 24 m deep: how much deeper?
    format((r) => {
      const [b, a] = borrowPair(r);
      return q(`${b} m − ${a} m = □ m`, b - a);
    }, 'medium'),
    // Post-its and drawers: 4 × 9 and 7 × 7.
    format((r) => {
      const table = pick(r, [7, 9]);
      const n = int(r, 2, 10);
      return r() < 0.5 ? q(`${n} × ${table} = □`, n * table) : q(`${table} × ${n} = □`, n * table);
    }),
    format((r) => {
      const table = pick(r, [7, 9]);
      const n = int(r, 2, 10);
      return q(`□ × ${table} = ${n * table}`, n);
    }, 'medium'),
    rounding.formats[0]!,
    rounding.formats[3]!,
    // Rechenmauer: the top brick from the bottom row.
    format((r) => {
      const [a, b, c] = [int(r, 1, 15), int(r, 1, 15), int(r, 1, 15)];
      return q(`(${a} + ${b}) + (${b} + ${c}) = □`, a + 2 * b + c);
    }, 'medium'),
    // Rechenmauer: a middle brick from the top and the other middle brick.
    format((r) => {
      const [a, b, c] = [int(r, 1, 15), int(r, 1, 15), int(r, 1, 15)];
      return q(`(${a} + ${b}) + □ = ${a + 2 * b + c}`, b + c);
    }, 'hard'),
  ],
};

export const chapter9: Readonly<Record<string, LessonPlan>> = {
  'zr2-166': belowTheTen,
  'zr2-168': acrossTwoDigit,
  'zr2-170': difference,
  'zr2-174': nineTimes,
  'zr2-176': sevenTimes,
  'zr2-177': rounding,
  'zr2-180': check,
};
