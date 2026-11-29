import { format, int, LessonPlan, pick, q, Random } from '../formats';
import type { Knowledge } from '../knowledge';

/**
 * Chapter 5, pages 85–116: grouping (Aufteilen) and the "weil" check, times and sharing as
 * inverses, neighbour, key and swap facts, the 4 times table and ÷ 4, then filling up to the
 * next ten and to 100. The class knows the tables 0, 1, 2, 5 and 10, and 4 from page 95; there
 * is no 3 times table until page 120.
 */

/** The tables the chapter starts with (pages 85–94). */
const EARLY = [2, 5, 10] as const;
/** The tables once ×4 is in (pages 95–116). */
const WITH_FOUR = [2, 4, 5, 10] as const;

/**
 * 9 × 5 as 10 × 5 − 1 × 5 (page 93) and 9 × 4 from 10 × 4 (page 96) take one group away from a
 * whole ten: 50 − 5, 40 − 4. The book does this here, long before "whole ten minus ones" is a
 * topic of its own (page 137), so the lessons that use it allow that one kind of step.
 */
const oneGroupFromATen = (known: Knowledge): Knowledge => ({
  ...known,
  minus: [...known.minus, 'tens−ones'],
});

/** A row of a times table with one gap: 15, 20, 25, □ or 40, 36, □, 28. */
function tableRow(random: Random, table: number) {
  const length = pick(random, [4, 4, 5]);
  const first = int(random, 0, 11 - length);
  const up = random() < 0.7;
  const factors = Array.from({ length }, (_, i) => first + i);
  const row = (up ? factors : factors.reverse()).map((n) => n * table);
  const gap = pick(random, [length - 1, length - 1, length - 2, 1, 0]);
  return q(row.map((n, i) => (i === gap ? '□' : String(n))).join(', '), row[gap]!);
}

/** n and t for n × t with n from `min` to 10. */
const fact = (random: Random, tables: readonly number[], min = 1) =>
  [int(random, min, 10), pick(random, tables)] as const;

// ---------------------------------------------------------------------------------------------
// Pages 85–88: Aufteilen, Messen, and the check "20 : 5 = 4, weil 4 · 5 = 20".

/** Units and the group sizes that make sense with them: 2 €, 5 € and 10 € notes; 2-l bottles. */
const MEASURES: readonly (readonly [string, readonly number[]])[] = [
  ['€', [2, 5, 10]],
  ['cm', [2, 5, 10]],
  ['l', [2, 5]],
  ['kg', [5, 10]],
];

/** 20 ÷ 5 = □ */
const share = (tables: readonly number[], min = 2) =>
  format((r) => {
    const [n, d] = fact(r, tables, min);
    return q(`${n * d} ÷ ${d} = □`, n);
  });

/** The weil-multiplication: □ × 5 = 20 (the divisor second, as on page 87). */
const because = (tables: readonly number[]) =>
  format((r) => {
    const [n, d] = fact(r, tables, 2);
    return q(`□ × ${d} = ${n * d}`, n);
  });

/** The equals sign on the left: 20 = □ × 5. */
const leftSide = (tables: readonly number[], from?: 'medium' | 'hard') =>
  format((r) => {
    const [n, d] = fact(r, tables, 2);
    return q(`${n * d} = □ × ${d}`, n);
  }, from);

/** How many there were: □ ÷ 2 = 5 (Leni asks how many dumplings Oma cooked). */
const total = (tables: readonly number[], from?: 'medium' | 'hard') =>
  format((r) => {
    const [n, d] = fact(r, tables, 2);
    return q(`□ ÷ ${d} = ${n}`, n * d);
  }, from);

/** The hidden group size: 20 matches make 4 houses, so □ = 5. */
const groupSize = (tables: readonly number[], from?: 'medium' | 'hard') =>
  format((r) => {
    const [n, d] = fact(r, tables, 2);
    return q(`${n * d} ÷ □ = ${n}`, d);
  }, from);

export const grouping: LessonPlan = {
  distinct: 190,
  formats: [
    share(EARLY, 2),
    because(EARLY),
    // Circle the groups: 5 + 5 + 5 = □ × 5 plates.
    format((r) => {
      const d = pick(r, EARLY);
      const groups = int(r, 2, 5);
      return q(`${Array(groups).fill(d).join(' + ')} = □ × ${d}`, groups);
    }),
    // Messen: how many 5 € notes make 20 €? How many 10-cm pieces from 30 cm?
    format((r) => {
      const [unit, sizes] = pick(r, MEASURES);
      const d = pick(r, sizes);
      const n = int(r, 2, 10);
      return q(`${n * d} ${unit} ÷ ${d} ${unit} = □`, n);
    }, 'medium'),
    // Immer 3 Knödel in eine Schüssel, immer 4 Blumen in eine Vase (p. 85): 9 ÷ 3, 12 ÷ 4.
    format((r) => {
      const d = pick(r, [3, 4]);
      const n = int(r, 2, d === 3 ? 4 : 3);
      return q(`${n * d} ÷ ${d} = □`, n);
    }),
    total(EARLY, 'medium'),
    groupSize(EARLY, 'hard'),
  ],
};

// ---------------------------------------------------------------------------------------------
// Pages 89–90: Umkehraufgaben; one result in the 5 and the 10 table.

/** Results that are in two tables, with both facts: 30 = 6 × 5 = 3 × 10. */
function twoTables(tables: readonly number[]) {
  const pairs: [number, number, number, number][] = [];
  for (const s of tables)
    for (const t of tables)
      for (let a = 1; a <= 10; a++) {
        const b = (a * s) / t;
        if (s !== t && Number.isInteger(b) && b >= 1 && b <= 10) pairs.push([a, s, b, t]);
      }
  return pairs;
}

/** 6 × 5 = □ × 10 or □ × 5 = 3 × 10. */
const sameResult = (tables: readonly number[], from?: 'medium' | 'hard') => {
  const pairs = twoTables(tables);
  return format((r) => {
    const [a, s, b, t] = pick(r, pairs);
    return r() < 0.5 ? q(`${a} × ${s} = □ × ${t}`, b) : q(`□ × ${s} = ${b} × ${t}`, a);
  }, from);
};

export const inverse: LessonPlan = {
  distinct: 300,
  formats: [
    // The Rechenmaschine: ÷ 2 and ÷ 5, then back with × (and ÷ 10 now and then).
    share([2, 5, 2, 5, 10]),
    because([2, 5, 2, 5, 10]),
    // Four divisions for 10 and 20: 10 ÷ □ = 5.
    groupSize(EARLY),
    leftSide(EARLY),
    sameResult(EARLY, 'medium'),
    // Continue the 2, 5 and 10 tables.
    format((r) => tableRow(r, pick(r, EARLY)), 'medium'),
    // 3 cm : 3 and 3 · 1 cm: lengths both ways (with the tables the class knows).
    format((r) => {
      const [n, d] = fact(r, EARLY);
      return r() < 0.5 ? q(`${n} × ${d} cm = □ cm`, n * d) : q(`${n * d} cm ÷ ${d} = □ cm`, n);
    }, 'hard'),
  ],
};

// ---------------------------------------------------------------------------------------------
// Pages 92–94: Nachbaraufgaben, Schlüsselaufgaben, Tauschaufgaben (tables 1, 2, 5, 10).

/** The larger or smaller neighbour as a factor: 5 × 2 + 2 = □ × 2, 8 × 5 − 5 = □ × 5. */
const neighbourFactor = (tables: readonly number[]) =>
  format((r) => {
    const t = pick(r, tables);
    if (r() < 0.5) {
      const n = int(r, 1, 9);
      return q(`${n} × ${t} + ${t} = □ × ${t}`, n + 1);
    }
    const n = int(r, 2, 10);
    return q(`${n} × ${t} − ${t} = □ × ${t}`, n - 1);
  });

/** The neighbour's result from the key fact: 4 × 5 + 5 = □, 6 × 5 = □ + 5. */
const neighbourResult = (tables: readonly number[], from?: 'medium' | 'hard') =>
  format((r) => {
    const t = pick(r, tables);
    switch (int(r, 0, 2)) {
      case 0: {
        const n = int(r, 1, 9);
        return q(`${n} × ${t} + ${t} = □`, (n + 1) * t);
      }
      case 1: {
        const n = int(r, 2, 10);
        return q(`${n} × ${t} − ${t} = □`, (n - 1) * t);
      }
      default: {
        const n = int(r, 2, 10);
        return q(`${n} × ${t} = □ + ${t}`, (n - 1) * t);
      }
    }
  }, from);

/** "Um 5 größer": 6 × 5 = 5 × 5 + □ and 9 × 5 = 10 × 5 − □. */
const neighbourStep = (tables: readonly number[], from?: 'medium' | 'hard') =>
  format((r) => {
    const t = pick(r, tables);
    const n = int(r, 1, 9);
    return r() < 0.5
      ? q(`${n + 1} × ${t} = ${n} × ${t} + □`, t)
      : q(`${n} × ${t} = ${n + 1} × ${t} − □`, t);
  }, from);

/** Page 93: every other fact from the key facts 1, 2, 5 and 10. */
const KEYS: Readonly<Record<number, { sign: '+' | '−'; parts: readonly number[] }>> = {
  3: { sign: '+', parts: [2, 1] },
  4: { sign: '+', parts: [2, 2] },
  6: { sign: '+', parts: [5, 1] },
  7: { sign: '+', parts: [5, 2] },
  8: { sign: '+', parts: [5, 2, 1] },
  9: { sign: '−', parts: [10, 1] },
};

/** 7 × 5 = 5 × 5 + □ × 5, 9 × 5 = 10 × 5 − □, □ × 5 = 5 × 5 + 2 × 5, 5 × 5 + 2 × 5 = □. */
const keyFacts = (tables: readonly number[], from?: 'medium' | 'hard') =>
  format((r) => {
    const n = pick(r, [3, 4, 6, 7, 8, 9]);
    const t = pick(r, tables);
    const { sign, parts } = KEYS[n]!;
    const split = (hide: number, asProduct: boolean) =>
      parts
        .map((p, i) => (i !== hide ? `${p} × ${t}` : asProduct ? '□' : `□ × ${t}`))
        .join(` ${sign} `);
    switch (int(r, 0, 3)) {
      case 0: {
        const hide = int(r, 1, parts.length - 1);
        return q(`${n} × ${t} = ${split(hide, false)}`, parts[hide]!);
      }
      case 1: {
        const hide = parts.length - 1;
        return q(`${n} × ${t} = ${split(hide, true)}`, parts[hide]! * t);
      }
      case 2:
        return q(`□ × ${t} = ${split(-1, false)}`, n);
      default:
        return q(`${split(-1, false)} = □`, n * t);
    }
  }, from);

/**
 * Page 94: 7 × 5 = 5 × □, □ × 10 = 10 × 6. The book swaps 3 · 10 and 3 · 5 too, so 10 · 3 and
 * 5 · 3 come up here, always next to the fact they come from.
 */
const swap = (tables: readonly number[], from?: 'medium' | 'hard') =>
  format((r) => {
    const [n, t] = fact(r, tables, 2);
    if (n === t) return null;
    return r() < 0.5 ? q(`${n} × ${t} = ${t} × □`, n) : q(`□ × ${t} = ${t} × ${n}`, n);
  }, from);

/** The swapped facts on their own: 5 × 7 = □, 2 × 8 = □ (3 only through the swap above). */
const swapped = (tables: readonly number[]) =>
  format((r) => {
    const [n, t] = fact(r, tables, 2);
    return n === t || n === 3 ? null : q(`${t} × ${n} = □`, n * t);
  });

export const neighbours: LessonPlan = {
  distinct: 250,
  knowledge: oneGroupFromATen,
  formats: [
    neighbourFactor(EARLY),
    neighbourResult(EARLY),
    neighbourStep(EARLY, 'medium'),
    keyFacts(EARLY, 'medium'),
    swap(EARLY),
    swapped(EARLY),
  ],
};

// ---------------------------------------------------------------------------------------------
// Pages 95–96: the 4 times table and ÷ 4.

/** Page 96: each fact from a key fact (1, 2, 5, 10 × 4): [key, fact]. */
const FOUR_FROM_KEYS: readonly (readonly [number, number])[] = [
  [1, 2],
  [2, 3],
  [2, 4],
  [5, 4],
  [5, 6],
  [5, 7],
  [10, 9],
  [10, 8],
];

/** 7 × 4 = 5 × 4 + □, □ × 4 = 10 × 4 − 1 × 4, 2 × 4 + 1 × 4 = □. */
const fourFromKeys = (from?: 'medium' | 'hard') =>
  format((r) => {
    const [key, n] = pick(r, FOUR_FROM_KEYS);
    const sign = n > key ? '+' : '−';
    const groups = Math.abs(n - key);
    const rest = `${groups} × 4`;
    switch (int(r, 0, 2)) {
      case 0:
        return q(`${n} × 4 = ${key} × 4 ${sign} □`, groups * 4);
      case 1:
        return q(`□ × 4 = ${key} × 4 ${sign} ${rest}`, n);
      default:
        return q(`${key} × 4 ${sign} ${rest} = □`, n * 4);
    }
  }, from);

/** One more or one less group of 4: 6 × 4 + 4 = □ × 4. 28 + 4 and 32 − 4 cross a ten. */
const fourNeighbour = (from?: 'medium' | 'hard') =>
  format((r) => {
    if (r() < 0.5) {
      const n = int(r, 1, 9);
      return n === 7 ? null : q(`${n} × 4 + 4 = □ × 4`, n + 1);
    }
    const n = int(r, 2, 10);
    return n === 8 ? null : q(`${n} × 4 − 4 = □ × 4`, n - 1);
  }, from);

export const fourTable: LessonPlan = {
  distinct: 150,
  // Page 96 teaches ÷ 4 inside this lesson, and 9 × 4 from 10 × 4.
  knowledge: (known) => oneGroupFromATen({ ...known, divisors: [...known.divisors, 4] }),
  formats: [
    // Legs of the farm animals: 6 × 4 = □.
    format((r) => {
      const n = int(r, 0, 10);
      return q(`${n} × 4 = □`, n * 4);
    }),
    // Key facts by swapping: 4 × 5 = □, 4 × 5 = □ × 4 (never 4 × 3: no 3 table yet).
    format((r) => {
      const n = pick(r, [1, 2, 5, 10, 1, 2, 5, 10, 6, 7, 8, 9]);
      return r() < 0.5 ? q(`4 × ${n} = □`, n * 4) : q(`4 × ${n} = □ × 4`, n);
    }),
    // Jumps of 4 on the number line.
    format((r) => tableRow(r, 4)),
    fourFromKeys(),
    fourNeighbour('medium'),
    share([4]),
    because([4]),
    leftSide([4], 'medium'),
    // Herr Holzwurm's table, tables from legs and legs from tables.
    total([4], 'medium'),
  ],
};

// ---------------------------------------------------------------------------------------------
// Pages 97–100: the tables 0, 1, 2, 4, 5 and 10 mixed, times and sharing.

/** Page 98: two products two apart, so one number fits between them: 3 × 4 < □ < 7 × 2. */
function betweenProducts() {
  const products: [number, number][] = [];
  for (const t of WITH_FOUR) for (let n = 1; n <= 10; n++) products.push([n, t]);
  const pairs: [[number, number], [number, number]][] = [];
  for (const low of products)
    for (const high of products)
      if (high[0] * high[1] - low[0] * low[1] === 2 && low[1] !== high[1]) pairs.push([low, high]);
  return pairs;
}
const BETWEEN = betweenProducts();

/** Page 97: Verdoppelungsaufgaben, double the first factor, or ·2 doubled is ·4. */
const doubling = (from?: 'medium' | 'hard') =>
  format((r) => {
    switch (int(r, 0, 2)) {
      case 0: {
        // □ × 2 = 3 × 2 + 3 × 2 (only sums the class can add: 6 + 6, 20 + 20, not 12 + 12).
        const t = pick(r, [2, 4]);
        const n = int(r, 1, 5);
        if (n * t > 10 && (n * t) % 10 !== 0) return null;
        return q(`□ × ${t} = ${n} × ${t} + ${n} × ${t}`, 2 * n);
      }
      case 1: {
        // 3 × 4 = □ × 2: four is two twos.
        const n = int(r, 1, 5);
        return r() < 0.5 ? q(`${n} × 4 = □ × 2`, 2 * n) : q(`□ × 4 = ${2 * n} × 2`, n);
      }
      default: {
        // 4 × 4 is double 2 × 4: 4 × 4 = 2 × □.
        const t = pick(r, [2, 4, 5]);
        const n = int(r, 2, t === 2 ? 5 : 2);
        return q(`${2 * n} × ${t} = 2 × □`, n * t);
      }
    }
  }, from);

export const mixedTables: LessonPlan = {
  distinct: 400,
  formats: [
    // Trainiere: 7 × 4 = □, □ × 5 = 45, 36 = □ × 4.
    format((r) => {
      const [n, t] = fact(r, WITH_FOUR);
      return q(`${n} × ${t} = □`, n * t);
    }),
    because(WITH_FOUR),
    leftSide(WITH_FOUR),
    // The race cars: the first number is on the car, 6 × □ = 24.
    format((r) => {
      const [car, t] = fact(r, WITH_FOUR);
      return q(`${car} × □ = ${car * t}`, t);
    }),
    // Page 99: dividing tables for 2 and 4, 5 and 10.
    share(WITH_FOUR),
    // The circus: 8 rows with nobody, 10 poodles with 1 ball each.
    format((r) => {
      const n = int(r, 2, 10);
      const t = pick(r, [0, 1]);
      return r() < 0.7 || n === 3 ? q(`${n} × ${t} = □`, n * t) : q(`${t} × ${n} = □`, n * t);
    }),
    doubling('medium'),
    // Order the results: which table is it?
    format((r) => tableRow(r, pick(r, WITH_FOUR)), 'medium'),
    // Fact families and "4 Malrechnungen mit dem Ergebnis 20".
    sameResult(WITH_FOUR, 'medium'),
    groupSize(WITH_FOUR, 'medium'),
    // Riddles: "Wenn ich meine Zahl durch 4 teile, kommt 8 heraus."
    total(WITH_FOUR, 'hard'),
    format((r) => {
      const [[a, s], [b, t]] = pick(r, BETWEEN);
      return q(`${a} × ${s} < □ < ${b} × ${t}`, a * s + 1);
    }, 'hard'),
  ],
};

// ---------------------------------------------------------------------------------------------
// Page 112: Auf den nächsten Zehner.

/** A two-digit number that is not a whole ten, the gap to its next ten, and that ten. */
function toTen(random: Random, min = 11, max = 99) {
  for (;;) {
    const n = int(random, min, max);
    if (n % 10 !== 0) return { n, gap: 10 - (n % 10), ten: n + 10 - (n % 10) };
  }
}

/** 57 + □ = 60, now and then from the ten-strip: 7 + □ = 10. */
const fillTen = format((r) => {
  const { n, gap, ten } = r() < 0.15 ? toTen(r, 1, 9) : toTen(r);
  return q(`${n} + □ = ${ten}`, gap);
});

/** Ink blots: □7 + 3 = 50 and 3□ + 8 = 40 ("8 ones are missing to the next ten"). */
const inkToTen = (from?: 'medium' | 'hard') =>
  format((r) => {
    const { n, gap, ten } = toTen(r);
    const tens = Math.floor(n / 10);
    return r() < 0.5
      ? q(`□${n % 10} + ${gap} = ${ten}`, tens)
      : q(`${tens}□ + ${gap} = ${ten}`, n % 10);
  }, from);

export const nextTen: LessonPlan = {
  distinct: 500,
  formats: [
    fillTen,
    // Which is the next ten? 83 + 7 = □.
    format((r) => {
      const { n, gap, ten } = toTen(r);
      return q(`${n} + ${gap} = □`, ten);
    }),
    // Rechenhaus: the roof is the ten.
    format((r) => {
      const { n, gap, ten } = toTen(r);
      return q(`${ten} = ${n} + □`, gap);
    }),
    format((r) => {
      const { n, gap, ten } = toTen(r);
      return q(`□ + ${gap} = ${ten}`, n);
    }, 'medium'),
    inkToTen('medium'),
    // On past the ten: 47 + 3 + 5 = □ or 47 + 3 + 20 = □.
    format((r) => {
      const { n, gap, ten } = toTen(r, 11, 89);
      const more = r() < 0.6 ? int(r, 1, 9) : 10 * int(r, 1, (100 - ten) / 10);
      return ten + more > 100 ? null : q(`${n} + ${gap} + ${more} = □`, ten + more);
    }, 'hard'),
  ],
};

// ---------------------------------------------------------------------------------------------
// Pages 113–114: Ergänzen auf 100, in two steps and with Wiffzack's tip.

/** A number from 1 to 99 that is not a whole ten. */
function notATen(random: Random, min = 1, max = 99) {
  for (;;) {
    const n = int(random, min, max);
    if (n % 10 !== 0) return n;
  }
}

/** 64 + □ = 100 and 100 = 46 + □. */
const fillHundred = format((r) => {
  const n = notATen(r);
  return r() < 0.6 ? q(`${n} + □ = 100`, 100 - n) : q(`100 = ${n} + □`, 100 - n);
});

/** First to the next ten, then to 100: 56 + 4 + □ = 100, 56 + □ + 40 = 100. */
const twoSteps = (from?: 'medium' | 'hard') =>
  format((r) => {
    const { n, gap, ten } = toTen(r, 1, 89);
    return r() < 0.6
      ? q(`${n} + ${gap} + □ = 100`, 100 - ten)
      : q(`${n} + □ + ${100 - ten} = 100`, gap);
  }, from);

export const toHundred: LessonPlan = {
  distinct: 500,
  formats: [
    fillHundred,
    format((r) => {
      const n = notATen(r);
      return q(`□ + ${n} = 100`, 100 - n);
    }),
    twoSteps('medium'),
    // Change from a 100 € note.
    format((r) => {
      const price = notATen(r, 11, 99);
      return r() < 0.6
        ? q(`${price} € + □ € = 100 €`, 100 - price)
        : q(`100 € = ${price} € + □ €`, 100 - price);
    }, 'medium'),
    // Wiffzack's tip as ink blots: the tens make 9, the ones make 10.
    format((r) => {
      const a = notATen(r, 11, 89);
      const b = 100 - a;
      const digits = [Math.floor(a / 10), a % 10, Math.floor(b / 10), b % 10];
      const hide = int(r, 0, 3);
      const shown = digits.map((d, i) => (i === hide ? '□' : String(d)));
      return q(`${shown[0]}${shown[1]} + ${shown[2]}${shown[3]} = 100`, digits[hide]!);
    }, 'hard'),
  ],
};

// ---------------------------------------------------------------------------------------------
// Pages 115–116: Kopfnüsse (the train) and Mathe-Check 5.

/**
 * Page 115: carriages with 13, 7 and 6 people, 30 in all; how many sit in the last one? The
 * first two make 20 (or the whole train stays within 20), so no step crosses a ten past 20.
 */
const train = format((r) => {
  const first = int(r, 10, 15);
  if (r() < 0.6) {
    const third = int(r, 1, 9);
    return q(`${first} + ${20 - first} + ${third} + □ = 30`, 10 - third);
  }
  const second = int(r, 1, 17 - first);
  const third = int(r, 1, 18 - first - second);
  return q(`${first} + ${second} + ${third} + □ = 20`, 20 - first - second - third);
});

export const check: LessonPlan = {
  distinct: 500,
  knowledge: oneGroupFromATen,
  formats: [
    // Aufteilen and Verteilen: 10 Semmeln je 2, 12 Muffins for 4 children.
    share(WITH_FOUR, 2),
    because(WITH_FOUR),
    // The neighbours of the key facts 5 × 4, 5 × 2 and 10 × 5.
    format((r) => {
      const t = pick(r, WITH_FOUR);
      const key = pick(r, [2, 5, 10]);
      const up = key === 10 ? false : r() < 0.5;
      return q(`${key} × ${t} ${up ? '+' : '−'} ${t} = □ × ${t}`, up ? key + 1 : key - 1);
    }),
    // Which number fits the table? 15, 20, 25, □.
    format((r) => tableRow(r, pick(r, [4, 5])), 'medium'),
    fillTen,
    fillHundred,
    twoSteps('medium'),
    train,
    fourFromKeys('hard'),
  ],
};

export const chapter5: Readonly<Record<string, LessonPlan>> = {
  'zr2-85': grouping,
  'zr2-89': inverse,
  'zr2-92': neighbours,
  'zr2-95': fourTable,
  'zr2-97': mixedTables,
  'zr2-112': nextTen,
  'zr2-113': toHundred,
  'zr2-116': check,
};
