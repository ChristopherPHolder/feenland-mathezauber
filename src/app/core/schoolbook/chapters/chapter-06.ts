import { factor, format, Format, int, LessonPlan, pick, q, Random } from '../formats';
import { knowledgeAt, minusKind, plusKind } from '../knowledge';

/**
 * Chapter 6, pages 117–134: cents and euros, the 3 times table, every table learnt so far mixed
 * with sharing, and time (hours, minutes, seconds). Plus and minus stay as in chapter 5: no
 * crossing a ten except Ergänzen auf 100 (and, from p. 129, to the full hour: 35 min + 25 min),
 * so every chain below checks its steps.
 */

/** Plus and minus as on page 117; only the hour complements of p. 129 come later. */
const known = knowledgeAt(117);
const plusFits = (a: number, b: number) => known.plus.includes(plusKind(a, b));
const minusFits = (a: number, b: number) => b <= a && known.minus.includes(minusKind(a, b));

/** Running totals of a list all fit: 50 + 20 + 5 + 2 is 70, 75, 77. */
function chainFits(parts: readonly number[]): boolean {
  let total = parts[0]!;
  for (const part of parts.slice(1)) {
    if (!plusFits(total, part)) return false;
    total += part;
  }
  return true;
}

// ---------------------------------------------------------------------------------------------
// Geld (117–119): 1 € = 100 c, cents missing to a euro, purses, coins times a count.

/** Cent coins, the bigger ones more often so a purse is worth counting. */
const COINS = [50, 50, 20, 20, 20, 10, 10, 10, 5, 5, 2, 2, 1] as const;

/** `fewest` to `most` coins, largest first, as a purse is counted: 50 c, 20 c, 5 c, 2 c. */
function purse(random: Random, most: number, fewest = 2): number[] | null {
  const count = int(random, fewest, most);
  const coins = Array.from({ length: count }, () => pick(random, COINS)).sort((a, b) => b - a);
  const sum = total(coins);
  // Not 5 c + 1 c, not 20 c + 20 c, and below a euro.
  if (sum < 15 || sum >= 100 || coins.every((coin) => coin === coins[0])) return null;
  return chainFits(coins) ? coins : null;
}
const cents = (coins: readonly number[]) => coins.map((coin) => `${coin} c`).join(' + ');
const total = (coins: readonly number[]) => coins.reduce((a, b) => a + b, 0);

/** Wie viele Cent fehlen auf 1 Euro? 45 c + □ c = 1 €, and 1 € = 100 c itself. */
const centsToEuro = format((r) => {
  if (r() < 0.08) return pick(r, [q('1 € = □ c', 100), q('□ € = 100 c', 1), q('□ c = 1 €', 100)]);
  const part = int(r, 1, 99);
  return pick(r, [
    q(`${part} c + □ c = 1 €`, 100 - part),
    q(`□ c + ${part} c = 1 €`, 100 - part),
    q(`1 € = ${part} c + □ c`, 100 - part),
  ]);
});

/** What is in the purse: 50 c + 20 c + 5 c + 2 c = □ c. */
const purseSum = format((r) => {
  const coins = purse(r, 4);
  return coins ? q(`${cents(coins)} = □ c`, total(coins)) : null;
});

/** Which coins are missing to a euro: 50 c + 20 c + □ c = 1 €; on hard rounds 3 or 4 coins. */
function purseToEuroOf(fewest: number, most: number) {
  return (r: Random) => {
    const coins = purse(r, most, fewest);
    if (!coins) return null;
    const sum = total(coins);
    return plusFits(sum, 100 - sum) ? q(`${cents(coins)} + □ c = 1 €`, 100 - sum) : null;
  };
}
const purseToEuro = format(purseToEuroOf(2, 3), 'medium');
const longPurseToEuro = format(purseToEuroOf(3, 4), 'hard');

/**
 * Coins times a count, as on p. 117: 10 × 10 c, 5 × 20 c and 2 × 50 c make a euro, and the 2 c,
 * 5 c and 10 c coins go along their tables. Other whole-ten products (4 × 20 c) wait for p. 147.
 */
const coinTimes = format((r) => {
  if (r() < 0.35) {
    const [count, coin] = pick(r, [
      [10, 10],
      [5, 20],
      [2, 50],
    ] as const);
    return pick(r, [
      q(`□ × ${coin} c = 1 €`, count),
      q(`1 € = □ × ${coin} c`, count),
      q(`${count} × ${coin} c = □ c`, 100),
    ]);
  }
  const coin = pick(r, [2, 5, 10]);
  const count = int(r, 2, 10);
  return r() < 0.5
    ? q(`${count} × ${coin} c = □ c`, count * coin)
    : q(`□ × ${coin} c = ${count * coin} c`, count);
}, 'medium');

/** Whole euros to 100: 45 € + 30 € = □ €, 100 € = 64 € + □ €, 80 € − 35 €. */
const euros = format((r) => {
  const kind = int(r, 0, 2);
  if (kind === 0) {
    const a = int(r, 11, 89);
    const b = r() < 0.5 ? int(r, 1, 9) * 10 : int(r, 1, 9);
    return a + b <= 100 && plusFits(a, b) ? q(`${a} € + ${b} € = □ €`, a + b) : null;
  }
  if (kind === 1) {
    const a = int(r, 11, 99);
    return plusFits(a, 100 - a) ? q(`100 € = ${a} € + □ €`, 100 - a) : null;
  }
  const a = int(r, 21, 99);
  const b = r() < 0.5 ? int(r, 1, Math.floor(a / 10)) * 10 : int(r, 1, 9);
  return b < a && minusFits(a, b) ? q(`${a} € − ${b} € = □ €`, a - b) : null;
}, 'medium');

export const money: LessonPlan = {
  distinct: 500,
  formats: [centsToEuro, purseSum, purseToEuro, coinTimes, euros, longPurseToEuro],
};

// ---------------------------------------------------------------------------------------------
// Malreihe von 3 (120–121).

const timesThree = format((r) => {
  const n = factor(r);
  return q(`${n} × 3 = □`, n * 3);
});
// Tauschaufgaben: 3 × 5 is 5 × 3.
const threeTimes = format((r) => {
  const n = factor(r, 1);
  return q(`3 × ${n} = □`, n * 3);
});
const missingThree = format((r) => {
  const n = factor(r);
  return q(`□ × 3 = ${n * 3}`, n);
});
const shareThree = format((r) => {
  const n = factor(r);
  return q(`${n * 3} ÷ 3 = □`, n);
});
const missingThreeRight = format((r) => {
  const n = factor(r, 1);
  return q(`${n * 3} = □ × 3`, n);
}, 'medium');
const dividendThree = format((r) => {
  const n = factor(r, 1);
  return q(`□ ÷ 3 = ${n}`, n * 3);
}, 'medium');

/**
 * Neighbours of the key facts as p. 121 groups them: 0 from 1, 3 from 2, 4 and 6 from 5, 9 from
 * 10. Never one key fact from another (2 × 3 from 1 × 3 + 3).
 */
const NEIGHBOURS = [
  [1, 0],
  [2, 3],
  [5, 4],
  [5, 6],
  [10, 9],
] as const;

/** Löse zuerst die Schlüsselaufgabe: 5 × 3 + 3 = □, 6 × 3 = □ × 3 + 3. */
function neighbour(table: number): Format {
  return format((r) => {
    const [key, next] = pick(r, NEIGHBOURS);
    const up = next > key;
    const keyValue = key * table;
    if (up ? !plusFits(keyValue, table) : !minusFits(keyValue, table)) return null;
    const sign = up ? '+' : '−';
    return pick(r, [
      q(`${key} × ${table} ${sign} ${table} = □`, next * table),
      q(`${next} × ${table} = □ × ${table} ${sign} ${table}`, key),
      q(`${next} × ${table} = ${key} × ${table} ${sign} □`, table),
    ]);
  }, 'medium');
}

/** 3er-Sprünge on the number line: 9, 12, 15, □ and 30, 27, 24, □. */
const jumpsOfThree = format((r) => {
  const up = r() < 0.6;
  const start = up ? int(r, 0, 6) * 3 : int(r, 4, 10) * 3;
  const row = [0, 1, 2, 3, 4].map((i) => start + (up ? i : -i) * 3);
  const gap = pick(r, [4, 4, 3, 2]);
  return q(row.map((n, i) => (i === gap ? '□' : String(n))).join(', '), row[gap]!);
}, 'medium');

/** Cube towers: 5 blue and 2 green towers of 3 are 7 towers, 5 × 3 + 2 × 3 = □ × 3. */
const towers = format((r) => {
  const a = int(r, 1, 8);
  const b = int(r, 1, 10 - a);
  if (!plusFits(a * 3, b * 3)) return null;
  return r() < 0.5
    ? q(`${a} × 3 + ${b} × 3 = □ × 3`, a + b)
    : q(`${a} × 3 + ${b} × 3 = □`, (a + b) * 3);
}, 'hard');

export const threeTable: LessonPlan = {
  distinct: 150,
  formats: [
    timesThree,
    threeTimes,
    missingThree,
    shareThree,
    missingThreeRight,
    dividendThree,
    neighbour(3),
    jumpsOfThree,
    towers,
  ],
};

// ---------------------------------------------------------------------------------------------
// Gemischte Malrechnungen, Teilen mit Lösungshilfe, Malnehmen und Teilen (122–125).

/** The tables learnt by p. 122; the 1 table less often, it is no challenge. */
const TABLES = [1, 2, 3, 4, 5, 10] as const;
const tableOf = (random: Random) => (random() < 0.06 ? 1 : pick(random, [2, 3, 4, 5, 10]));
const DIVISORS = [2, 3, 4, 5, 10] as const;

/** Rechenpäckchen: 8 × 4 = □, now and then with 0 (0 × 4 = 0 and 4 × 0 = 0). */
const mixedTimes = format((r) => {
  const table = r() < 0.05 ? 0 : tableOf(r);
  const n = factor(r, table === 0 ? 1 : 0);
  return r() < 0.5 ? q(`${n} × ${table} = □`, n * table) : q(`${table} × ${n} = □`, n * table);
});

/** Rechenräder: 32 ÷ 4 = □. */
const mixedShare = format((r) => {
  const by = pick(r, DIVISORS);
  const n = factor(r);
  return q(`${n * by} ÷ ${by} = □`, n);
});

/** Rechenhäuser read backwards: □ × 3 = 18, 4 × □ = 20. */
const mixedMissing = format((r) => {
  const table = tableOf(r);
  const n = factor(r, 1);
  return r() < 0.5 ? q(`□ × ${table} = ${n * table}`, n) : q(`${n} × □ = ${n * table}`, table);
});

/** Teilen mit Lösungshilfe: □ ÷ 4 = 9, because 9 × 4 = 36. */
const mixedDividend = format((r) => {
  const by = pick(r, DIVISORS);
  const n = factor(r, 1);
  return q(`□ ÷ ${by} = ${n}`, n * by);
}, 'medium');

/** Nachbaraufgaben across the tables, and 9 × t from 10 × t where the step fits. */
const mixedNeighbour = format((r) => {
  const table = pick(r, [2, 3, 4, 5, 10]);
  if (r() < 0.15) {
    // 9 × 2 = 10 × 2 − □: only 20 − 2 and 100 − 10 stay within what is taught.
    return minusFits(10 * table, table) ? q(`9 × ${table} = 10 × ${table} − □`, table) : null;
  }
  return neighbour(table).make(r);
}, 'medium');

/** Gleiche Ergebnisse: 6 × 5 = □ × 3, □ × 4 = 8 × 3. */
const equalProducts = format((r) => {
  const [a, b] = [pick(r, TABLES), pick(r, TABLES)];
  const n = int(r, 1, 10);
  const product = n * a;
  if (a === b || product % b !== 0 || product / b > 10) return null;
  const m = product / b;
  return pick(r, [
    q(`${n} × ${a} = □ × ${b}`, m),
    q(`□ × ${b} = ${n} × ${a}`, m),
    q(`${n} × ${a} = ${b} × □`, m),
  ]);
}, 'medium');

/** Rechenbäume in two steps: 36 ÷ 4 × 3 = □ and 6 × 4 ÷ 3 = □. */
const trees = format((r) => {
  if (r() < 0.5) {
    const by = pick(r, DIVISORS);
    const n = int(r, 1, 10);
    const table = pick(r, [2, 3, 4, 5, 10]);
    // 18 ÷ 3 × 3 only goes back to 18.
    return table === by ? null : q(`${n * by} ÷ ${by} × ${table} = □`, n * table);
  }
  const table = pick(r, TABLES);
  const n = int(r, 2, 10);
  const by = pick(r, DIVISORS);
  const product = n * table;
  return product % by !== 0 || product / by > 10 || by === table || by === n
    ? null
    : q(`${n} × ${table} ÷ ${by} = □`, product / by);
}, 'hard');

export const timesAndSharing: LessonPlan = {
  distinct: 480,
  formats: [
    mixedTimes,
    mixedShare,
    mixedMissing,
    mixedDividend,
    mixedNeighbour,
    equalProducts,
    trees,
  ],
};

// ---------------------------------------------------------------------------------------------
// Zeit (129–132): 1 h = 60 min, minutes to the full hour, half and quarter hours, 1 min = 60 s.

const unitFacts = format((r) =>
  pick(r, [
    q('1 h = □ min', 60),
    q('60 min = □ h', 1),
    q('□ min = 1 h', 60),
    q('1 min = □ s', 60),
    q('60 s = □ min', 1),
    q('□ s = 1 min', 60),
  ]),
);

/** Wie viele Minuten fehlen auf eine Stunde? (or seconds on a minute) */
function toFull(random: Random, unit: 'min' | 's', part: number) {
  const whole = unit === 'min' ? '1 h' : '1 min';
  return pick(random, [
    q(`${part} ${unit} + □ ${unit} = ${whole}`, 60 - part),
    q(`□ ${unit} + ${part} ${unit} = ${whole}`, 60 - part),
    q(`${whole} = ${part} ${unit} + □ ${unit}`, 60 - part),
  ]);
}
/**
 * Easy rounds: 5-minute steps, like the clock's numbers (40, 35, 55 min), and now and then the
 * fact itself (1 h = 60 min), which on its own would come round every other question.
 */
const toHourInFives = format((r) =>
  r() < 0.15 ? unitFacts.make(r) : toFull(r, 'min', int(r, 1, 11) * 5),
);
/** Any minute, like 51 min or 58 min on p. 129: complements to 60 (`to60` in the knowledge). */
const toHourAnyMinute = format((r) => toFull(r, 'min', int(r, 1, 59)), 'medium');
/** Seconds to a minute in 5-second steps, as on the stopwatch of p. 132. */
const toMinute = format((r) => toFull(r, 's', int(r, 1, 11) * 5), 'medium');

/**
 * Halbe Stunde and Viertelstunde (pp. 130–131). Not 15 min + 15 min: two-digit sums landing on a
 * ten (15 + 15) are only taught on p. 168; complements to the hour (45 + 15) are p. 129.
 */
const halvesAndQuarters = format((r) =>
  pick(r, [
    q('30 min + 30 min = □ h', 1),
    q('1 h = 30 min + □ min', 30),
    q('□ min + 30 min = 1 h', 30),
    q('1 h = 15 min + □ min', 45),
    q('1 h = 45 min + □ min', 15),
    q('1 h = □ min + 15 min', 45),
    q('30 min + 15 min = □ min', 45),
    q('45 min = 30 min + □ min', 15),
    q('45 min + 15 min = □ h', 1),
    q('1 h = 30 min + 15 min + □ min', 15),
    q('30 min + 15 min + 15 min = □ h', 1),
    q('30 s + 30 s = □ min', 1),
  ]),
);

/** 1 h − 20 min = □ min, in whole tens (60 − 45 is taught on p. 139). */
const hourMinus = format((r) => {
  const part = int(r, 1, 5) * 10;
  return r() < 0.7
    ? q(`1 h − ${part} min = □ min`, 60 - part)
    : q(`1 min − ${part} s = □ s`, 60 - part);
}, 'medium');

/** An hour and some minutes: 1 h 30 min = □ min (the 90-minute football match). */
const hourAndMinutes = format((r) => {
  const part = int(r, 1, 8) * 5;
  const unit = r() < 0.8 ? 'min' : 's';
  const big = unit === 'min' ? 'h' : 'min';
  return pick(r, [
    q(`1 ${big} ${part} ${unit} = □ ${unit}`, 60 + part),
    q(`${60 + part} ${unit} = 1 ${big} □ ${unit}`, part),
    q(`□ ${unit} = 1 ${big} ${part} ${unit}`, 60 + part),
  ]);
}, 'hard');

export const time: LessonPlan = {
  distinct: 250,
  formats: [toHourInFives, halvesAndQuarters, toHourAnyMinute, toMinute, hourMinus, hourAndMinutes],
};

// ---------------------------------------------------------------------------------------------
// Mathe-Check 6 (133–134), with the Kryptogramme of p. 133 as chains.

/** Minutes to the hour, as on p. 129: 40 + 20, 35 + 25, 58 + 2. */
const toHourAny = format((r) => toFull(r, 'min', int(r, 1, 59)));

/** Kryptogramm chains: 2 × 4 = dog, dog − 3 = cat: 2 × 4 − 3 = □. */
const chains = format((r) => {
  const table = pick(r, [2, 3, 4, 5]);
  const n = int(r, 1, 10);
  const product = n * table;
  const c = int(r, 1, 9);
  if (r() < 0.5)
    return minusFits(product, c) && c < product
      ? q(`${n} × ${table} − ${c} = □`, product - c)
      : null;
  return plusFits(product, c) ? q(`${n} × ${table} + ${c} = □`, product + c) : null;
}, 'hard');

/** The :4 mushroom: 32 ÷ 4 = □ and □ ÷ 4 = 9. */
const mushroom = format((r) => {
  const n = factor(r, 1);
  return r() < 0.5 ? q(`${n * 4} ÷ 4 = □`, n) : q(`□ ÷ 4 = ${n}`, n * 4);
}, 'medium');

export const check: LessonPlan = {
  distinct: 600,
  formats: [
    centsToEuro,
    purseSum,
    timesThree,
    missingThree,
    shareThree,
    mixedTimes,
    mushroom,
    unitFacts,
    toHourAny,
    chains,
  ],
};

export const chapter6: Readonly<Record<string, LessonPlan>> = {
  'zr2-117': money,
  'zr2-120': threeTable,
  'zr2-122': timesAndSharing,
  'zr2-129': time,
  'zr2-134': check,
};
