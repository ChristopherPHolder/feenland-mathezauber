import { format, int, LessonPlan, pick, q, Random } from '../formats';

/**
 * Chapter 1, pages 7–21: numbers to 20 again (with and without crossing ten), sums with units,
 * then the tens to 100 and two-digit numbers as tens and ones. No times tables yet.
 */

/** a + b within `max` whose ones do not cross a ten (13 + 4, not 8 + 5). */
function noCrossPlus(random: Random, max: number): [number, number] {
  for (;;) {
    const a = int(random, 0, max);
    const b = int(random, 0, max - a);
    if ((a % 10) + (b % 10) <= 10 || a + b <= 10) return random() < 0.5 ? [a, b] : [b, a];
  }
}

/** a + b to 20 that crosses ten: 8 + 5, 6 + 9. */
function crossPlus(random: Random): [number, number] {
  const a = int(random, 2, 9);
  const b = int(random, 11 - a, 9);
  return [a, b];
}

/** Within 10: sums, differences and the Zahlenhaus partner (6 = 4 + □). */
const toTen: LessonPlan = {
  distinct: 150,
  formats: [
    format((r) => {
      const a = int(r, 0, 10);
      const b = int(r, a === 0 ? 1 : 0, 10 - a);
      return q(`${a} + ${b} = □`, a + b);
    }),
    format((r) => {
      const a = int(r, 1, 10);
      const b = int(r, 0, a);
      return q(`${a} − ${b} = □`, a - b);
    }),
    // Rechenhaus: the roof number and one partner.
    format((r) => {
      const roof = int(r, 3, 10);
      const a = int(r, 0, roof);
      return r() < 0.5 ? q(`${a} + □ = ${roof}`, roof - a) : q(`□ + ${a} = ${roof}`, roof - a);
    }),
    // Rechenmauer with a bottom brick missing, written as a take-away.
    format((r) => {
      const top = int(r, 3, 10);
      const a = int(r, 1, top);
      return q(`${top} − □ = ${a}`, top - a);
    }, 'medium'),
    // Rechenpäckchen: a chain of three.
    format((r) => {
      const a = int(r, 1, 6);
      const b = int(r, 1, 9 - a);
      const c = int(r, 1, 10 - a - b);
      return q(`${a} + ${b} + ${c} = □`, a + b + c);
    }, 'hard'),
  ],
};

/** Within 20 without crossing ten: 13 + 4, 17 − 5, 15 + □ = 20, 9, 11, 13, 15, □. */
const toTwenty: LessonPlan = {
  distinct: 200,
  formats: [
    format((r) => {
      const a = int(r, 10, 19);
      const b = int(r, 1, Math.max(1, 9 - (a % 10)));
      return a + b > 20
        ? null
        : r() < 0.7
          ? q(`${a} + ${b} = □`, a + b)
          : q(`${b} + ${a} = □`, a + b);
    }),
    format((r) => {
      const a = int(r, 11, 20);
      const b = a === 20 ? 10 : int(r, 1, a % 10);
      return q(`${a} − ${b} = □`, a - b);
    }),
    // Ergänzen: fill up to a number.
    format((r) => {
      const c = int(r, 12, 20);
      const a = int(r, 10, c - 1);
      return q(`${a} + □ = ${c}`, c - a);
    }),
    format((r) => {
      const a = int(r, 11, 20);
      const rest = int(r, 10, a - 1);
      // 20 − □ = 13 would cross ten; 20 − □ = 10 does not.
      return a === 20 && rest !== 10 ? null : q(`${a} − □ = ${rest}`, a - rest);
    }, 'medium'),
    // Zahlenreihen: find the rule and go on.
    format((r) => {
      const step = pick(r, [1, 2, 3, -1, -2, -3]);
      const first = step > 0 ? int(r, 0, 20 - 4 * step) : int(r, -4 * step, 20);
      const row = [0, 1, 2, 3, 4].map((i) => first + i * step);
      const gap = pick(r, [4, 4, 3]);
      return q(row.map((n, i) => (i === gap ? '□' : String(n))).join(', '), row[gap]!);
    }, 'medium'),
    // Three numbers in a row: 13 + 2 + 3.
    format((r) => {
      const a = int(r, 10, 15);
      const b = int(r, 1, 3);
      const c = int(r, 1, 19 - a - b);
      return (a % 10) + b + c > 9 ? null : q(`${a} + ${b} + ${c} = □`, a + b + c);
    }, 'hard'),
  ],
};

/** Sums with kg, m, l, € and h to 20, and doubling and halving (the Hälfte of 18 m). */
const UNITS = ['kg', 'm', 'l', '€', 'h'] as const;
const withUnits: LessonPlan = {
  distinct: 200,
  formats: [
    format((r) => {
      const unit = pick(r, UNITS);
      const [a, b] = noCrossPlus(r, 20);
      return a === 0 || b === 0 ? null : q(`${a} ${unit} + ${b} ${unit} = □ ${unit}`, a + b);
    }),
    format((r) => {
      const unit = pick(r, UNITS);
      const a = int(r, 6, 20);
      // No crossing yet: 17 − 5 or 20 − 10, never 20 − 7.
      const b = a === 20 ? 10 : a > 10 ? int(r, 1, a % 10) : int(r, 1, a - 1);
      return q(`${a} ${unit} − ${b} ${unit} = □ ${unit}`, a - b);
    }),
    // Das Doppelte: 4 m + 4 m.
    format((r) => {
      const unit = pick(r, UNITS);
      const a = pick(r, [1, 2, 3, 4, 5, 10]);
      return q(`${a} ${unit} + ${a} ${unit} = □ ${unit}`, a * 2);
    }, 'medium'),
    // Die Hälfte: half of 18 m.
    format((r) => {
      const unit = pick(r, UNITS);
      const whole = pick(r, [2, 4, 6, 8, 10, 12, 14, 16, 18, 20]);
      return q(`Half of ${whole} ${unit} = □ ${unit}`, whole / 2);
    }, 'medium'),
    // What was there before: □ kg − 5 kg = 10 kg.
    format((r) => {
      const unit = pick(r, UNITS);
      const [a, b] = noCrossPlus(r, 20);
      // The take-away must not cross ten either: □ − 3 = 17 would be 20 − 3.
      return a === 0 || b === 0 || a + b < 10 || (a + b) % 10 < b % 10
        ? null
        : q(`□ ${unit} − ${b} ${unit} = ${a} ${unit}`, a + b);
    }, 'hard'),
  ],
};

/** Across ten both ways, with the book's strategies: split to ten, near doubles, +9 as +10 − 1. */
const acrossTen: LessonPlan = {
  distinct: 150,
  formats: [
    format((r) => {
      const [a, b] = crossPlus(r);
      return q(`${a} + ${b} = □`, a + b);
    }),
    format((r) => {
      const [a, b] = crossPlus(r);
      return q(`${a + b} − ${b} = □`, a);
    }),
    // Zerlegen: 8 + 2 + 5 on the way to 15.
    format((r) => {
      const [a, b] = crossPlus(r);
      return q(`${a} + ${10 - a} + ${a + b - 10} = □`, a + b);
    }, 'medium'),
    // Back to ten first: 12 − 2 − 3.
    format((r) => {
      const [a, b] = crossPlus(r);
      const whole = a + b;
      return q(`${whole} − ${whole - 10} − ${10 - a} = □`, a);
    }, 'medium'),
    // Ergänzen across ten: 8 + □ = 13.
    format((r) => {
      const [a, b] = crossPlus(r);
      return r() < 0.5 ? q(`${a} + □ = ${a + b}`, b) : q(`□ + ${b} = ${a + b}`, a);
    }),
    // Minusergänzung: 13 − □ = 6.
    format((r) => {
      const [a, b] = crossPlus(r);
      return q(`${a + b} − □ = ${a}`, b);
    }, 'hard'),
  ],
};

/** Mixed across ten: Rechenhäuser to 11–15, clever chains like 7 + 8 + 3 and 13 − 6 − 3. */
const bothWays: LessonPlan = {
  distinct: 200,
  formats: [
    ...acrossTen.formats.slice(0, 2),
    // Rechenhaus with a roof from 11 to 15.
    format((r) => {
      const roof = int(r, 11, 15);
      const a = int(r, roof - 9, 9);
      return q(`${a} + □ = ${roof}`, roof - a);
    }),
    // Clever order: two numbers make ten.
    format((r) => {
      const a = int(r, 1, 9);
      const b = int(r, 2, 9);
      return q(`${a} + ${b} + ${10 - a} = □`, 10 + b);
    }, 'medium'),
    // A number and its partner cancel: 8 + 7 − 8.
    format((r) => {
      const a = int(r, 2, 9);
      const b = int(r, 11 - a, 9);
      return q(`${a} + ${b} − ${a} = □`, b);
    }, 'medium'),
    // Two steps down: 13 − 6 − 3.
    format((r) => {
      const whole = int(r, 11, 18);
      const b = int(r, (whole % 10) + 1, 9);
      const c = int(r, 1, whole - b - 1);
      return q(`${whole} − ${b} − ${c} = □`, whole - b - c);
    }, 'hard'),
  ],
};

/** Counting in tens to 100: 40, 50, 60, □ and 7 T = □. */
const inTens: LessonPlan = {
  distinct: 60,
  formats: [
    format((r) => {
      const up = r() < 0.6;
      const start = up ? int(r, 0, 6) * 10 : int(r, 4, 10) * 10;
      const row = [0, 1, 2, 3, 4].map((i) => start + (up ? i : -i) * 10);
      const gap = pick(r, [4, 4, 3, 2]);
      return q(row.map((n, i) => (i === gap ? '□' : String(n))).join(', '), row[gap]!);
    }),
    format((r) => {
      const tens = int(r, 1, 10);
      return q(`${tens} T = □`, tens * 10);
    }),
    format((r) => {
      const tens = int(r, 1, 10);
      return q(`□ T = ${tens * 10}`, tens);
    }, 'medium'),
  ],
};

/** Tens and ones: 4 T 6 O = □, 46 = □ T 6 O, and counting on in ones. */
const tensAndOnes: LessonPlan = {
  distinct: 200,
  formats: [
    format((r) => {
      const n = int(r, 11, 99);
      return q(`${Math.floor(n / 10)} T ${n % 10} O = □`, n);
    }),
    format((r) => {
      const n = int(r, 11, 99);
      return n % 10 === 0 ? null : q(`${n} = □ T ${n % 10} O`, Math.floor(n / 10));
    }),
    format((r) => {
      const n = int(r, 11, 99);
      return n % 10 === 0 ? null : q(`${n} = ${Math.floor(n / 10)} T □ O`, n % 10);
    }, 'medium'),
    format((r) => {
      const start = int(r, 20, 95);
      const up = r() < 0.6;
      const row = [0, 1, 2, 3, 4].map((i) => start + (up ? i : -i));
      return row.some((n) => n > 99) ? null : q(`${row.slice(0, 4).join(', ')}, □`, row[4]!);
    }, 'medium'),
  ],
};

/** Mathe-Check 1: a bit of everything in the chapter. */
const check: LessonPlan = {
  distinct: 300,
  formats: [
    toTwenty.formats[0]!,
    toTwenty.formats[1]!,
    acrossTen.formats[0]!,
    acrossTen.formats[1]!,
    bothWays.formats[2]!,
    // Change from a 20 € note.
    format((r) => {
      const price = int(r, 11, 19);
      return q(`20 € − ${price} € = □ €`, 20 - price);
    }, 'medium'),
    // Tables: +4 and −5.
    format((r) => {
      const step = pick(r, [4, 5, 6]);
      const a = int(r, 10, 20 - step);
      return q(`${a} + ${step} = □`, a + step);
    }),
    tensAndOnes.formats[0]!,
  ],
};

export const chapter1: Readonly<Record<string, LessonPlan>> = {
  'zr2-8': toTen,
  'zr2-9': toTwenty,
  'zr2-13': withUnits,
  'zr2-14': acrossTen,
  'zr2-16': bothWays,
  'zr2-18': inTens,
  'zr2-19': tensAndOnes,
  'zr2-21': check,
};
