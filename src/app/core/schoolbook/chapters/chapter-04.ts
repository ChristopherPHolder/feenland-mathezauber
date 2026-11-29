import { format, int, LessonPlan, pick, q, Random } from '../formats';

/**
 * Chapter 4, pages 69–84: the 1 and 0 tables, plus and minus to 100 without crossing a ten (ones,
 * filling up, whole tens), and the first sharing with the division sign. Tables known by now:
 * 2, 10, 5, 1 and 0.
 */

/** Repeated addition: 1 + 1 + 1 for 3 ones. */
export const repeat = (n: number, times: number) =>
  Array.from({ length: times }, () => n).join(' + ');

/** Ones from 1 to `max`, seldom 1: + 1 and − 1 alone make dull rounds. */
function onesUpTo(random: Random, max: number): number {
  return max >= 2 && random() < 0.85 ? int(random, 2, max) : int(random, 1, max);
}

/** 25 + 4: a two-digit number plus ones that stay below the next ten. */
export function plusOnes(random: Random): [number, number] {
  // Mostly 21–97, now and then a teen like 12 + 6 as in the +6 table.
  const a = int(random, random() < 0.15 ? 1 : 2, 9) * 10 + int(random, 1, 7);
  return [a, onesUpTo(random, 9 - (a % 10))];
}

/** 76 − 2: a two-digit number minus fewer ones than it has. */
function minusOnes(random: Random): [number, number] {
  const a = int(random, 2, 9) * 10 + int(random, 3, 9);
  return [a, onesUpTo(random, (a % 10) - 1)];
}

/** 34 + 20: a two-digit number with ones, plus whole tens, at most 99. */
export function plusTens(random: Random): [number, number] {
  const a = int(random, 1, 8) * 10 + int(random, 1, 9);
  return [a, int(random, 1, 9 - Math.floor(a / 10)) * 10];
}

/** 67 − 30: a two-digit number with ones, minus whole tens that leave at least one ten. */
function minusTens(random: Random): [number, number] {
  const a = int(random, 2, 9) * 10 + int(random, 1, 9);
  return [a, int(random, 1, Math.floor(a / 10) - 1) * 10];
}

/** 7 × 1 and the 1 table among the tables the class knows (p. 69). */
export const timesOne: LessonPlan = {
  distinct: 100,
  formats: [
    // 1 Lege: 3 · 1, 8 · 1, 10 · 1.
    format((r) => {
      const n = int(r, 1, 10);
      return q(`${n} × 1 = □`, n);
    }),
    // The other way round, as in ex. 6: 1 · 5, 1 · 2.
    format((r) => {
      const n = int(r, 2, 10);
      return r() < 0.5 ? q(`1 × ${n} = □`, n) : q(`□ = ${n} × 1`, n);
    }),
    // 6 Which facts are in the 1 table: the 1, 2, 5 and 10 tables mixed.
    format((r) => {
      const table = pick(r, [1, 2, 5, 10]);
      const n = int(r, 2, 10);
      return q(`${n} × ${table} = □`, n * table);
    }),
    // 2/3 Times or plus: 3 · 1 is not 3 + 1.
    format((r) => {
      const n = int(r, 2, 9);
      const kind = pick(r, ['times', 'times', 'plus', 'minus'] as const);
      if (kind === 'plus') return q(`${n} + 1 = □`, n + 1);
      if (kind === 'minus') return q(`${n} − 1 = □`, n - 1);
      return q(`${n} × 1 = □`, n);
    }),
    // Reverse: which number times 1 makes 7?
    format((r) => {
      const n = int(r, 2, 10);
      return r() < 0.5 ? q(`□ × 1 = ${n}`, n) : q(`${n} = □ × 1`, n);
    }, 'medium'),
    // 4 also 2 + 2 + 2 = 3 · 2, and the same with 5 and 10.
    format((r) => {
      const step = pick(r, [2, 5, 10]);
      const times = int(r, 2, 5);
      return q(`${repeat(step, times)} = □ × ${step}`, times);
    }, 'medium'),
    // 4 Plus to times: 1 + 1 + 1 + 1 = 4 · 1.
    format((r) => {
      const times = int(r, 3, 6);
      return r() < 0.5
        ? q(`${repeat(1, times)} = □ × 1`, times)
        : q(`${repeat(1, times)} = □`, times);
    }, 'medium'),
    // Same amount: 6 · 1 = 3 · 2, 10 · 1 = 2 · 5.
    format((r) => {
      const table = pick(r, [2, 2, 5, 10]);
      const times = int(r, 1, Math.floor(10 / table));
      const product = times * table;
      return r() < 0.5
        ? q(`${product} × 1 = □ × ${table}`, times)
        : q(`□ × 1 = ${times} × ${table}`, product);
    }, 'hard'),
  ],
};

/** 8 × 0 and the 0 table next to the ones the class knows (p. 71). */
export const timesZero: LessonPlan = {
  distinct: 150,
  formats: [
    // 2 Rechne: 8 · 0 = __, __ = 5 · 0.
    format((r) => {
      const n = int(r, 1, 10);
      return r() < 0.5 ? q(`${n} × 0 = □`, 0) : q(`□ = ${n} × 0`, 0);
    }),
    // The 1 table again, the gap anywhere: □ · 1 = 6.
    format((r) => {
      const n = int(r, 2, 10);
      return pick(r, [q(`${n} × 1 = □`, n), q(`□ × 1 = ${n}`, n), q(`□ = ${n} × 1`, n)]);
    }),
    // 3 Plates: 3 empty plates, 5 plates with 2 cherries, 1 plate with 1 slice.
    format((r) => {
      const table = pick(r, [0, 1, 2, 5, 10]);
      const n = int(r, 1, 10);
      return q(`${n} × ${table} = □`, n * table);
    }),
    // Nothing, taken a few times, the other way round: 0 · 6; and only one number works: □ · 5 = 0.
    format((r) => {
      const n = int(r, 1, 10);
      const table = pick(r, [1, 2, 5, 10]);
      return pick(r, [q(`0 × ${n} = □`, 0), q(`□ × ${table} = 0`, 0), q(`${table} × □ = 0`, 0)]);
    }, 'medium'),
    // The full plates with the result first, as in "___ = 5 · 0": □ = 5 · 2.
    format((r) => {
      const table = pick(r, [2, 5, 10]);
      const n = int(r, 2, 10);
      return q(`□ = ${n} × ${table}`, n * table);
    }, 'medium'),
    // Swap facts: 0 · 6 = 6 · □, 5 · 1 = 1 · □.
    format((r) => {
      const n = int(r, 2, 10);
      return r() < 0.5 ? q(`0 × ${n} = ${n} × □`, 0) : q(`${n} × 1 = 1 × □`, n);
    }, 'medium'),
    // Empty plates and full plates together: 3 · 0 + 4 · 2.
    format((r) => {
      const empty = int(r, 1, 9);
      const table = pick(r, [1, 2, 2, 5, 10]);
      const full = int(r, 1, table === 1 ? 9 : 10);
      const product = full * table;
      // Within 20 or whole tens: 0 + 35 would be a two-digit sum the class has not met yet.
      if (product > 20 && product % 10 !== 0) return null;
      return r() < 0.5
        ? q(`${empty} × 0 + ${full} × ${table} = □`, product)
        : q(`${full} × ${table} + ${empty} × 0 = □`, product);
    }, 'hard'),
  ],
};

/** 25 + 4 and 76 − 2 by analogy with the small sum (pp. 72–73). */
export const noCrossing: LessonPlan = {
  distinct: 400,
  // Page 73 is part of the lesson: minus within the ten.
  knowledge: (known) => ({ ...known, minus: [...known.minus, 'mixed−ones'] }),
  formats: [
    // p. 72 ex. 3: 23 + 6, 71 + 5, 85 + 2.
    format((r) => {
      const [a, b] = plusOnes(r);
      return q(`${a} + ${b} = □`, a + b);
    }),
    // p. 73 ex. 2 and the schoolbag: 85 − 3, 69 − 4.
    format((r) => {
      const [a, b] = minusOnes(r);
      return q(`${a} − ${b} = □`, a - b);
    }),
    // With money: 43 € + 2 €, 37 € − 5 €.
    format((r) => {
      if (r() < 0.5) {
        const [a, b] = plusOnes(r);
        return q(`${a} € + ${b} € = □ €`, a + b);
      }
      const [a, b] = minusOnes(r);
      return q(`${a} € − ${b} € = □ €`, a - b);
    }),
    // p. 72 ex. 6 Tauschaufgabe: 2 + 87.
    format((r) => {
      const [a, b] = plusOnes(r);
      return q(`${b} + ${a} = □`, a + b);
    }, 'medium'),
    // Einer- und Zehnerrechnung: 25 + 4 is 20 + (5 + 4); 76 − 2 is 70 + (6 − 2).
    format((r) => {
      if (r() < 0.5) {
        const [a, b] = plusOnes(r);
        const tens = a - (a % 10);
        return r() < 0.5
          ? q(`${a} + ${b} = ${tens} + □`, (a % 10) + b)
          : q(`${tens} + ${a % 10} + ${b} = □`, a + b);
      }
      const [a, b] = minusOnes(r);
      return q(`${a} − ${b} = ${a - (a % 10)} + □`, (a % 10) - b);
    }, 'medium'),
    // p. 73 ex. 3 Rechenpäckchen: 39 − 4, 49 − 5, 59 − 6 (ten more, one more).
    format((r) => {
      const ones = int(r, 5, 9);
      const first = int(r, 1, ones - 4);
      const row = int(r, 0, 3);
      const a = (int(r, 2, 5) + row) * 10 + ones;
      const b = first + row;
      return b >= ones ? null : q(`${a} − ${b} = □`, a - b);
    }, 'medium'),
    // p. 73 ex. 4 Gleich viel: Omar 57 − 5 and Eric 56 − 4.
    format((r) => {
      const plus = r() < 0.4;
      const [a, b] = plus ? plusOnes(r) : minusOnes(r);
      const result = plus ? a + b : a - b;
      const c = a - (a % 10) + int(r, 1, 9);
      const d = plus ? result - c : c - result;
      if (c === a || d < 1 || d > 9) return null;
      if (plus && (c % 10) + d > 9) return null;
      if (!plus && d >= c % 10) return null;
      return plus ? q(`${a} + ${b} = ${c} + □`, d) : q(`${a} − ${b} = ${c} − □`, d);
    }, 'hard'),
    // Two steps that stay inside the ten: 43 + 2 + 3, 48 − 3 − 2.
    format((r) => {
      const tens = int(r, 2, 9) * 10;
      const first = int(r, 1, 7);
      if (r() < 0.5) {
        const b = int(r, 1, 8 - first);
        const c = int(r, 1, 9 - first - b);
        return q(`${tens + first} + ${b} + ${c} = □`, tens + first + b + c);
      }
      const start = int(r, 4, 9);
      const b = int(r, 1, start - 3);
      const c = int(r, 1, start - b - 1);
      return q(`${tens + start} − ${b} − ${c} = □`, tens + start - b - c);
    }, 'hard'),
  ],
};

/** 46 + □ = 49 and 31 + □ = 40 (p. 74). */
export const fillUp: LessonPlan = {
  distinct: 300,
  formats: [
    // 2 Rechne: 82 + __ = 89, 70 + __ = 79, 47 + __ = 48 (the gap first, so it is seldom 1).
    format((r) => {
      const gap = onesUpTo(r, 9);
      const a = int(r, 2, 9) * 10 + int(r, 0, 9 - gap);
      return q(`${a} + □ = ${a + gap}`, gap);
    }),
    // 3 Rechenpäckchen: 31 + __ = 40, 42 + __ = 50, up to the next whole ten.
    format((r) => {
      const tens = int(r, 2, 9) * 10;
      const ones = int(r, 1, 9);
      return q(`${tens + ones} + □ = ${tens + 10}`, 10 - ones);
    }),
    // With money: 43 € + __ € = 48 €.
    format((r) => {
      const gap = onesUpTo(r, 8);
      const a = int(r, 1, 9) * 10 + int(r, 1, 9 - gap);
      return q(`${a} € + □ € = ${a + gap} €`, gap);
    }),
    // Intro: the Einerrechnung solves it, 46 + __ = 40 + 9.
    format((r) => {
      const tens = int(r, 2, 9) * 10;
      const ones = int(r, 1, 7);
      const target = int(r, ones + 1, 9);
      return q(`${tens + ones} + □ = ${tens} + ${target}`, target - ones);
    }, 'medium'),
    // Taking away to a number: 49 − __ = 45.
    format((r) => {
      const a = int(r, 2, 9) * 10 + int(r, 2, 9);
      const rest = a - onesUpTo(r, (a % 10) - 1);
      return q(`${a} − □ = ${rest}`, a - rest);
    }, 'medium'),
    // The gap in front: __ + 4 = 49.
    format((r) => {
      const total = int(r, 2, 9) * 10 + int(r, 2, 9);
      const b = onesUpTo(r, (total % 10) - 1);
      return q(`□ + ${b} = ${total}`, total - b);
    }, 'hard'),
  ],
};

/** 34 + 20, 67 − 30 and the swap 20 + 27 = 27 + 20 (pp. 75–76). */
export const wholeTens: LessonPlan = {
  distinct: 400,
  // Page 76 is part of the lesson: minus whole tens.
  knowledge: (known) => ({ ...known, minus: [...known.minus, 'mixed−tens'] }),
  formats: [
    // p. 75 ex. 1: 34 + 10, 54 + 20, 14 + 50.
    format((r) => {
      const [a, b] = plusTens(r);
      return q(`${a} + ${b} = □`, a + b);
    }),
    // p. 76 ex. 3: 34 − 10, 97 − 40.
    format((r) => {
      const [a, b] = minusTens(r);
      return q(`${a} − ${b} = □`, a - b);
    }),
    // With 10 € notes: 57 € + 20 €, 68 € − 30 €.
    format((r) => {
      if (r() < 0.5) {
        const [a, b] = plusTens(r);
        return q(`${a} € + ${b} € = □ €`, a + b);
      }
      const [a, b] = minusTens(r);
      return q(`${a} € − ${b} € = □ €`, a - b);
    }),
    // p. 75 ex. 4 Tauschaufgabe: 20 + 27, 17 + 70.
    format((r) => {
      const [a, b] = plusTens(r);
      return r() < 0.7 ? q(`${b} + ${a} = □`, a + b) : q(`${b} + ${a} = ${a} + □`, b);
    }),
    // p. 76 ex. 3 result first: __ = 68 − 30.
    format((r) => {
      const [a, b] = minusTens(r);
      return q(`□ = ${a} − ${b}`, a - b);
    }, 'medium'),
    // p. 76 ex. 3 the missing ten: 71 − __ = 41; and on the way up, 34 + __ = 54.
    format((r) => {
      if (r() < 0.5) {
        const [a, b] = minusTens(r);
        return q(`${a} − □ = ${a - b}`, b);
      }
      const [a, b] = plusTens(r);
      return q(`${a} + □ = ${a + b}`, b);
    }, 'medium'),
    // p. 75 ex. 3 Rechenpäckchen: 32, 42, 52, … and 79, 69, 59, …
    format((r) => {
      const step = pick(r, [10, 10, 20, -10, -10, -20]);
      const ones = int(r, 1, 9);
      const span = Math.abs(step) * 3;
      const startTens =
        step > 0 ? int(r, 1, Math.floor((90 - span) / 10)) : int(r, 1 + span / 10, 9);
      const row = [0, 1, 2, 3].map((i) => startTens * 10 + ones + i * step);
      return q(`${row.slice(0, 3).join(', ')}, □`, row[3]!);
    }, 'medium'),
    // p. 76 ex. 4 Denkfehler: 67 − 30 is not 67 − 3 and not 67 + 30.
    format((r) => {
      const digit = int(r, 1, 5);
      const ones = int(r, digit + 1, 9);
      const tens = int(r, digit + 1, 9);
      const a = tens * 10 + ones;
      const kind = pick(r, ['tens', 'tens', 'ones', 'plus'] as const);
      if (kind === 'ones') return q(`${a} − ${digit} = □`, a - digit);
      if (kind === 'plus')
        return a + digit * 10 > 99 ? null : q(`${a} + ${digit * 10} = □`, a + digit * 10);
      return q(`${a} − ${digit * 10} = □`, a - digit * 10);
    }, 'medium'),
    // p. 75 ex. 2: Konrad has 13 € and gets 10 € every week.
    format((r) => {
      const weeks = int(r, 2, 4);
      const start = int(r, 1, 9 - weeks) * 10 + int(r, 1, 9);
      if (start + weeks * 10 > 99) return null;
      return q(
        `${start} € + ${Array.from({ length: weeks }, () => '10 €').join(' + ')} = □ €`,
        start + weeks * 10,
      );
    }, 'hard'),
    // Up and back down: 45 + 30 − 20.
    format((r) => {
      const [a, b] = plusTens(r);
      const c = int(r, 1, Math.floor((a + b) / 10) - 1) * 10;
      return c === b ? null : q(`${a} + ${b} − ${c} = □`, a + b - c);
    }, 'hard'),
  ],
};

/** [whole, children, each] for sharing a picture fairly between 2, 3 or 4 children (p. 79). */
export const PICTURE_SHARES: readonly (readonly [number, number, number])[] = [
  ...[2, 3, 4, 5, 6].map((each) => [each * 2, 2, each] as const),
  ...[2, 3, 4].map((each) => [each * 3, 3, each] as const),
  ...[2, 3].map((each) => [each * 4, 4, each] as const),
  // p. 82: 10 presents and 15 tickets for 5 children.
  [10, 5, 2],
  [15, 5, 3],
];

/** [whole, by, each] from the 2, 5 and 10 tables, once the sign is there (pp. 81–82). */
const TABLE_SHARES: readonly (readonly [number, number, number])[] = [2, 5, 10].flatMap((by) =>
  [2, 3, 4, 5, 6, 7, 8, 9, 10].map((each) => [each * by, by, each] as const),
);

/** Fair sharing, undoing it with a times sum, the division sign (pp. 79–82). */
export const sharing: LessonPlan = {
  distinct: 140,
  // The lesson runs to page 82: page 81 brings the sign and sharing by 2, 5 and 10, and page 80
  // gathers the shares back in with a times sum like 3 · 4 = 12.
  knowledge: (known) => ({
    ...known,
    divisors: [...known.divisors, 2, 5, 10],
    smallProducts: true,
  }),
  formats: [
    // p. 79 Verteile! and p. 81: 12 : 3, 8 : 4, 6 : 2.
    format((r) => {
      const [whole, by, each] = pick(r, PICTURE_SHARES);
      return q(`${whole} ÷ ${by} = □`, each);
    }),
    // p. 82 Teilungsrechnung ↕ Malrechnung: 15 : 5 = 3 because 5 · 3 = 15.
    format((r) => {
      const [whole, by, each] = pick(r, PICTURE_SHARES);
      return q(`${by} × □ = ${whole}`, each);
    }),
    // p. 80 Oma gathers the flowers again: 3 children with 4 each.
    format((r) => {
      const [whole, by, each] = pick(r, PICTURE_SHARES);
      return q(`${by} × ${each} = □`, whole);
    }),
    // p. 81–82 the sign with the 2, 5 and 10 tables: 14 : 2, 35 : 5, 60 : 10.
    format((r) => {
      const [whole, by, each] = pick(r, TABLE_SHARES);
      return r() < 0.7 ? q(`${whole} ÷ ${by} = □`, each) : q(`□ = ${whole} ÷ ${by}`, each);
    }, 'medium'),
    format((r) => {
      const [whole, by, each] = pick(r, TABLE_SHARES);
      return q(`${by} × □ = ${whole}`, each);
    }, 'medium'),
    // p. 81 ex. 3 · or : — sharing next to its times sum: 35 : 5 and 5 · 7.
    format((r) => {
      const [whole, by, each] = pick(r, TABLE_SHARES);
      return r() < 0.5 ? q(`${by} × ${each} = □`, whole) : q(`${whole} ÷ ${by} = □`, each);
    }, 'medium'),
    // p. 80 How many were there? Each of 4 children got 2.
    format((r) => {
      const [whole, by, each] = pick(r, r() < 0.5 ? PICTURE_SHARES : TABLE_SHARES);
      return q(`□ ÷ ${by} = ${each}`, whole);
    }, 'hard'),
  ],
};

/** Mathe-Check 4 (p. 84): the chapter mixed. */
export const check: LessonPlan = {
  distinct: 400,
  formats: [
    // 2 Story to times sum: 6 · 0, 4 · 5, 5 · 1.
    format((r) => {
      const table = pick(r, [0, 1, 5, 5, 2, 10]);
      const n = int(r, 2, 10);
      return q(`${n} × ${table} = □`, n * table);
    }),
    // 3 Rechne: 55 + 3, 86 − 4.
    noCrossing.formats[0]!,
    noCrossing.formats[1]!,
    // 3 Rechne: 52 + 30, 76 − 20.
    wholeTens.formats[0]!,
    wholeTens.formats[1]!,
    // 3 Rechne: 63 + __ = 66, 27 + __ = 29.
    fillUp.formats[0]!,
    // 4 Tausch: 4 + 65, 17 + 40.
    format((r) => {
      if (r() < 0.5) {
        const [a, b] = plusOnes(r);
        return q(`${b} + ${a} = □`, a + b);
      }
      const [a, b] = plusTens(r);
      return q(`${b} + ${a} = □`, a + b);
    }, 'medium'),
    // 3 Rechne: 91 − __ = 41.
    wholeTens.formats[5]!,
    // 5/6 Verteile: 12 : 3.
    sharing.formats[0]!,
    // Division with the tables and its check: 15 : 5, 5 · __ = 15.
    format((r) => {
      const [whole, by, each] = pick(r, TABLE_SHARES);
      return r() < 0.6 ? q(`${whole} ÷ ${by} = □`, each) : q(`${by} × □ = ${whole}`, each);
    }, 'medium'),
  ],
};

export const chapter4: Readonly<Record<string, LessonPlan>> = {
  'zr2-69': timesOne,
  'zr2-71': timesZero,
  'zr2-72': noCrossing,
  'zr2-74': fillUp,
  'zr2-75': wholeTens,
  'zr2-79': sharing,
  'zr2-84': check,
};
