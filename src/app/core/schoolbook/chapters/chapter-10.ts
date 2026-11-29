import { format, int, LessonPlan, pick, q, Random, shuffle } from '../formats';

/**
 * Chapter 10, pages 181–197: every times table with its strategies, ways to calculate two-digit
 * plus and minus, then numbers to 1000. Pages 191–195 only read and write numbers to 1000; no
 * sum in this chapter goes above 100. Symmetry (181) is not a lesson.
 */

/**
 * A times fact from the 2 to 10 tables: [factor, row]. Facts of the small tables alone (2 · 3,
 * 3 · 3) are learnt since Teil 1, so they come seldom; the pages drill 6, 7, 8 and 9.
 */
function fact(r: Random): [number, number] {
  const pair: [number, number] = [int(r, 2, 10), int(r, 2, 10)];
  return pair[0] <= 3 && pair[1] <= 3 && r() < 0.75 ? fact(r) : pair;
}

/** a + b, both two-digit, whose ones cross a ten: 28 + 35, 47 + 36. */
function crossingPlus(r: Random): [number, number] | null {
  const a = int(r, 11, 88);
  // With 0 or 1 ones no one-digit number takes a past the ten (41 + 40 is no crossing).
  if (a % 10 < 2) return null;
  const ones = int(r, 11 - (a % 10), 9);
  const tens = Math.floor((100 - a - ones) / 10);
  return tens < 1 ? null : [a, int(r, 1, tens) * 10 + ones];
}

/** a − b, both two-digit, whose ones cross a ten: 82 − 47, 64 − 19. */
function crossingMinus(r: Random): [number, number] | null {
  const a = int(r, 21, 98);
  if (a % 10 === 0 || a % 10 === 9) return null;
  const ones = int(r, (a % 10) + 1, 9);
  return [a, int(r, 1, Math.floor(a / 10) - 1) * 10 + ones];
}

const tensOf = (n: number) => n - (n % 10);

// ---------------------------------------------------------------------------------------------
// Pages 182–185: Strategien zum Einmaleins, gemischte Mal- und Teilungsrechnungen, Memory.

/** Mal- und Teilungsrechnung: 7 × 8 = □ and 56 ÷ 7 = □. */
const product = format((r) => {
  const [a, b] = fact(r);
  return q(`${a} × ${b} = □`, a * b);
});
const share = format((r) => {
  const [quotient, by] = fact(r);
  return q(`${quotient * by} ÷ ${by} = □`, quotient);
});

/** Tauschaufgabe: 3 × 6 = 6 × □. */
const swap = format((r) => {
  const [a, b] = fact(r);
  if (a === b) return null;
  return r() < 0.5 ? q(`${a} × ${b} = ${b} × □`, a) : q(`${a} × ${b} = □ × ${a}`, b);
});

/** Missing factor, the table with a missing header and the number squares: □ × 7 = 56. */
const missingFactor = format((r) => {
  const [a, b] = fact(r);
  const kind = int(r, 0, 2);
  if (kind === 0) return q(`□ × ${b} = ${a * b}`, a);
  if (kind === 1) return q(`${a} × □ = ${a * b}`, b);
  return q(`${a * b} = □ × ${b}`, a);
});

/** Nachbaraufgabe: 6 × 7 from 5 × 7 + 7, 9 × 8 from 10 × 8 − 8. */
const neighbour = format((r) => {
  const row = int(r, 3, 9);
  const up = r() < 0.5;
  // Up from the row before, but not from 1 × 7: 2 × 7 is a key fact itself.
  const n = up ? int(r, 3, 10) : int(r, 2, 9);
  const near = up ? n - 1 : n + 1;
  const sign = up ? '+' : '−';
  const kind = int(r, 0, 2);
  if (kind === 0) return q(`${near} × ${row} ${sign} ${row} = □`, n * row);
  if (kind === 1) return q(`${n} × ${row} = ${near} × ${row} ${sign} □`, row);
  return q(`${n} × ${row} = □ × ${row} ${sign} ${row}`, near);
}, 'medium');

/** Schlüsselaufgaben 1 ×, 2 ×, 5 ×, 10 ×: 7 × 8 = 5 × 8 + 2 × 8, 9 × 4 = 10 × 4 − 1 × 4. */
const KEYS: readonly (readonly [number, number, '+' | '−', number])[] = [
  [3, 2, '+', 1],
  [4, 5, '−', 1],
  [6, 5, '+', 1],
  [7, 5, '+', 2],
  [8, 10, '−', 2],
  [9, 10, '−', 1],
  [4, 2, '+', 2],
];
const keyFacts = format((r) => {
  const [n, key, sign, rest] = pick(r, KEYS);
  const row = int(r, 3, 9);
  return r() < 0.6
    ? q(`${key} × ${row} ${sign} ${rest} × ${row} = □`, n * row)
    : q(`${n} × ${row} = ${key} × ${row} ${sign} □ × ${row}`, rest);
}, 'medium');

/** Umkehraufgabe with the divisor missing, as in the number squares: 63 ÷ □ = 9. */
const missingDivisor = format((r) => {
  const [quotient, by] = fact(r);
  return q(`${quotient * by} ÷ □ = ${quotient}`, by);
}, 'medium');

/** Das Doppelte von … and die Hälfte von …: 4 × 8 + 4 × 8 = □ × 8, 8 × 7 = 2 × □. */
const doubleHalf = format((r) => {
  const half = int(r, 2, 5);
  const row = int(r, 3, 10);
  const kind = int(r, 0, 2);
  if (kind === 0) return q(`${half} × ${row} + ${half} × ${row} = □ × ${row}`, 2 * half);
  if (kind === 1) return q(`Half of (${2 * half} × ${row}) = □ × ${row}`, half);
  return q(`${2 * half} × ${row} = 2 × □`, half * row);
}, 'hard');

/** Von 1 bis 1: a chain of times and sharing steps, 9 × 2 ÷ 3 × 4 = □. */
const chain = format((r) => {
  const [a, b] = fact(r);
  const by = pick(
    r,
    [2, 3, 4, 5, 6, 7, 8, 9, 10].filter(
      (d) => d !== a && d !== b && (a * b) % d === 0 && (a * b) / d <= 10,
    ),
  );
  if (by === undefined) return null;
  const middle = (a * b) / by;
  if (middle === 1 || r() < 0.4) return q(`${a} × ${b} ÷ ${by} = □`, middle);
  const last = int(r, 2, 10);
  return q(`${a} × ${b} ÷ ${by} × ${last} = □`, middle * last);
}, 'hard');

/** Rechenbaum: two facts at the top, their results multiplied: (63 ÷ 9) × (3 × 2) = □. */
function branch(r: Random, value: number): string {
  const pairs = [2, 3, 4, 5].filter((a) => value % a === 0 && value / a >= 2);
  if (pairs.length && r() < 0.4) {
    const a = pick(r, pairs);
    return `(${a} × ${value / a})`;
  }
  const by = int(r, 2, 10);
  return `(${value * by} ÷ ${by})`;
}
const tree = format((r) => {
  const [a, b] = fact(r);
  return q(`${branch(r, a)} × ${branch(r, b)} = □`, a * b);
}, 'hard');

export const strategies: LessonPlan = {
  distinct: 1300,
  formats: [
    product,
    share,
    swap,
    missingFactor,
    neighbour,
    keyFacts,
    missingDivisor,
    doubleHalf,
    chain,
    tree,
  ],
};

// ---------------------------------------------------------------------------------------------
// Pages 186–190: Rechenwege beschreiben, Lösungen begründen, Sachprobleme.

/** Hilfsaufgabe for minus: 64 − 19 is 64 − 20 + 1. */
const helperMinus = format((r) => {
  const take = int(r, 1, 2);
  const tens = int(r, 2, 8) * 10;
  const b = tens - take;
  const a = int(r, tens + 5, 99);
  if (a % 10 >= b % 10 || a % 10 === 0) return null;
  const kind = int(r, 0, 2);
  if (kind === 0) return q(`${a} − ${tens} + ${take} = □`, a - b);
  if (kind === 1) return q(`${a} − ${b} = ${a} − ${tens} + □`, take);
  return q(`${a} − ${b} = □ + ${take}`, a - tens);
});

/** Hilfsaufgabe for plus: 47 + 19 is 47 + 20 − 1. */
const helperPlus = format((r) => {
  const take = int(r, 1, 2);
  const tens = int(r, 2, 7) * 10;
  const b = tens - take;
  const a = int(r, 12, 100 - tens);
  if (a % 10 === 0 || (a % 10) + (b % 10) <= 10) return null;
  return r() < 0.6
    ? q(`${a} + ${tens} − ${take} = □`, a + b)
    : q(`${a} + ${b} = ${a} + ${tens} − □`, take);
}, 'medium');

/** Zehner plus Zehner, Einer plus Einer: 28 + 35 is 50 + 13. */
const tensAndOnesApart = format((r) => {
  const pair = crossingPlus(r);
  if (!pair) return null;
  const [a, b] = pair;
  const tens = tensOf(a) + tensOf(b);
  const ones = (a % 10) + (b % 10);
  const kind = int(r, 0, 2);
  if (kind === 0) return q(`${a} + ${b} = ${tens} + □`, ones);
  if (kind === 1) return q(`${a} + ${b} = □ + ${ones}`, tens);
  return q(`${tensOf(a)} + ${tensOf(b)} + ${a % 10} + ${b % 10} = □`, a + b);
});

/** Schrittweise: first the tens, then the ones. 82 − 47 is 82 − 40 − 7. */
const stepwise = format((r) => {
  const minus = r() < 0.6;
  const pair = minus ? crossingMinus(r) : crossingPlus(r);
  if (!pair) return null;
  const [a, b] = pair;
  const sign = minus ? '−' : '+';
  const half = minus ? a - tensOf(b) : a + tensOf(b);
  return r() < 0.5
    ? q(`${a} ${sign} ${tensOf(b)} ${sign} ${b % 10} = □`, minus ? a - b : a + b)
    : q(`${a} ${sign} ${b} = □ ${sign} ${b % 10}`, half);
}, 'medium');

/** The sums themselves, across a ten: 57 − 48, 28 + 35. */
const twoDigit = format((r) => {
  if (r() < 0.5) {
    const pair = crossingPlus(r);
    return pair && q(`${pair[0]} + ${pair[1]} = □`, pair[0] + pair[1]);
  }
  const pair = crossingMinus(r);
  return pair && q(`${pair[0]} − ${pair[1]} = □`, pair[0] - pair[1]);
});

/** Ergänzen as a way to take away: 57 − 48 by 48 + □ = 57. */
const fillUp = format((r) => {
  const pair = crossingMinus(r);
  return pair && q(`${pair[1]} + □ = ${pair[0]}`, pair[0] - pair[1]);
}, 'medium');

/** Rechenpäckchen: one more here, one less there, the same sum. 26 + 36 = 27 + □. */
const samePacket = format((r) => {
  const a = int(r, 15, 60);
  const b = int(r, 15, 100 - a);
  const step = int(r, 1, 3);
  if (b - step < 11) return null;
  return q(`${a} + ${b} = ${a + step} + □`, b - step);
}, 'hard');

/** From a whole ten, where a ten too many slips in: 100 − 24 = □, 90 − □ = 65. */
const fromWholeTen = format((r) => {
  const whole = int(r, 5, 10) * 10;
  const b = int(r, 11, whole - 11);
  if (b % 10 === 0) return null;
  return r() < 0.6 ? q(`${whole} − ${b} = □`, whole - b) : q(`${whole} − □ = ${whole - b}`, b);
});

/** Sachprobleme from the farm and the school fête, as their sums. */
const stories = format((r) => {
  const kind = int(r, 0, 4);
  if (kind === 0) {
    // 4 pieces of cake at 3 €.
    const [n, price] = fact(r);
    return q(`${n} × ${price} € = □ €`, n * price);
  }
  if (kind === 1) {
    // 18 € for rolls at 2 € each.
    const [n, price] = fact(r);
    return q(`${n * price} € ÷ ${price} € = □`, n);
  }
  if (kind === 2) {
    // 100 l in the tank, 14 l used.
    const used = int(r, 11, 89);
    return used % 10 === 0 ? null : q(`100 l − ${used} l = □ l`, 100 - used);
  }
  if (kind === 3) {
    // Three times 5 kg of potatoes.
    const [n, kg] = fact(r);
    return q(`${n} × ${kg} kg = □ kg`, n * kg);
  }
  // Half of 64 rolls: halve the tens and the ones.
  const whole = int(r, 11, 49) * 2;
  return whole % 10 === 0 ? null : q(`Half of ${whole} = □`, whole / 2);
}, 'medium');

export const waysToCalculate: LessonPlan = {
  distinct: 2200,
  formats: [
    helperMinus,
    helperPlus,
    tensAndOnesApart,
    stepwise,
    twoDigit,
    fillUp,
    samePacket,
    fromWholeTen,
    stories,
  ],
};

// ---------------------------------------------------------------------------------------------
// Pages 191–195: Orientierung im Zahlenraum bis 1000. Reading and writing only.

/** A three-digit number's digits. */
const digits = (n: number) => [Math.floor(n / 100), Math.floor(n / 10) % 10, n % 10] as const;

/** A three-digit number with no zero: 532, 393. */
const plainNumber = (r: Random) => int(r, 1, 9) * 100 + int(r, 1, 9) * 10 + int(r, 1, 9);

/** A three-digit number with a zero in the tens or the ones: 108, 510, 805. */
function zeroNumber(r: Random): number {
  const h = int(r, 1, 9);
  return r() < 0.5 ? h * 100 + int(r, 1, 9) : h * 100 + int(r, 1, 9) * 10;
}

/** Stellenwert-Tafel to number: 5 H 4 T 3 O = □. */
const placeToNumber = format((r) => {
  const n = plainNumber(r);
  const [h, t, o] = digits(n);
  return q(`${h} H ${t} T ${o} O = □`, n);
});

/** With a zero or a missing place: 8 H 0 T 5 O = □, 3 H 7 T = □. */
const placeWithZero = format((r) => {
  const n = zeroNumber(r);
  const [h, t, o] = digits(n);
  if (r() < 0.5) return q(`${h} H ${t} T ${o} O = □`, n);
  return t === 0 ? q(`${h} H ${o} O = □`, n) : q(`${h} H ${t} T = □`, n);
}, 'medium');

/** Hunderterplatten and Zehnerstangen: 8 H = □, □ H = 300, 2 H 6 T = □. */
const blocks = format((r) => {
  const h = int(r, 1, 9);
  const kind = int(r, 0, 2);
  if (kind === 0) return q(`${h} H = □`, h * 100);
  if (kind === 1) return q(`□ H = ${h * 100}`, h);
  const t = int(r, 1, 9);
  return q(`□ = ${h} H ${t} T`, h * 100 + t * 10);
});

/** Expanded form, as with the money purses: 300 + 20 + 6 = □, 543 = 500 + 40 + □. */
const expanded = format((r) => {
  const n = plainNumber(r);
  const [h, t, o] = digits(n);
  const parts = [h * 100, t * 10, o];
  const unit = r() < 0.3 ? ' €' : '';
  const gap = int(r, 0, 3);
  if (gap === 3) return q(`${parts.map((p) => `${p}${unit}`).join(' + ')} = □${unit}`, n);
  const shown = parts.map((p, i) => (i === gap ? `□${unit}` : `${p}${unit}`)).join(' + ');
  return q(`${n}${unit} = ${shown}`, parts[gap]!);
});

/** Expanded form with a zero: 708 = 700 + □, 510 = □ + 10. */
const expandedWithZero = format((r) => {
  const n = zeroNumber(r);
  const hundreds = n - (n % 100);
  const rest = n % 100;
  return r() < 0.5 ? q(`${n} = ${hundreds} + □`, rest) : q(`${n} = □ + ${rest}`, hundreds);
}, 'medium');

/** How many hundreds, tens or ones: 721 = 7 H □ T 1 O. Zeros too: 508 = 5 H □ T 8 O. */
const digitInPlace = format((r) => {
  const n = r() < 0.7 ? plainNumber(r) : zeroNumber(r);
  const [h, t, o] = digits(n);
  const place = int(r, 0, 2);
  const shown = [h, t, o].map((d, i) => (i === place ? '□' : String(d)));
  return q(`${n} = ${shown[0]} H ${shown[1]} T ${shown[2]} O`, [h, t, o][place]!);
}, 'medium');

/** Neighbours on the number line, by ones, tens and hundreds: 542 < □ < 544, 530, 540, 550, □. */
const neighbours = format((r) => {
  const step = pick(r, [1, 10, 100]);
  if (step === 1 && r() < 0.4) {
    const n = int(r, 101, 999);
    return q(`${n - 1} < □ < ${n + 1}`, n);
  }
  const up = r() < 0.7;
  const start = step === 100 ? int(r, 1, 6) * 100 + pick(r, [0, int(r, 1, 99)]) : int(r, 100, 970);
  const row = [0, 1, 2, 3].map((i) => (up ? start + i * step : start + (3 - i) * step));
  if (row.some((n) => n < 100 || n > 1000)) return null;
  const gap = pick(r, [3, 3, 2, 1, 0]);
  return q(row.map((n, i) => (i === gap ? '□' : String(n))).join(', '), row[gap]!);
}, 'medium');

/** Blocks or money lying about, not in order: 3 O + 2 H + 6 T = □. */
const scattered = format((r) => {
  const n = r() < 0.8 ? plainNumber(r) : zeroNumber(r);
  const [h, t, o] = digits(n);
  const parts = [`${h} H`, `${t} T`, `${o} O`].filter((part) => !part.startsWith('0 '));
  const order = shuffle(r, parts);
  if (order.join() === parts.join()) return null;
  return q(`${order.join(' + ')} = □`, n);
}, 'hard');

export const toThousand: LessonPlan = {
  distinct: 2000,
  formats: [
    placeToNumber,
    placeWithZero,
    blocks,
    expanded,
    expandedWithZero,
    digitInPlace,
    neighbours,
    scattered,
  ],
};

// ---------------------------------------------------------------------------------------------
// Pages 196–197: Kopfnüsse and Mathe-Check 10.

/** "Meine Zahl ist um 5 kleiner als das Doppelte von 19": 2 × 19 − 5 = □. */
const doubleRiddle = format((r) => {
  const n = int(r, 11, 45);
  const by = int(r, 1, 9);
  return r() < 0.6 ? q(`2 × ${n} − ${by} = □`, 2 * n - by) : q(`2 × ${n} + ${by} = □`, 2 * n + by);
}, 'medium');

/** "Meine Zahl ist um 2 kleiner als die Hälfte von 50": Half of 50 − 2 = □. */
const halfRiddle = format((r) => {
  const whole = int(r, 11, 50) * 2;
  const by = int(r, 1, 9);
  const half = whole / 2;
  return r() < 0.6 && half > by
    ? q(`(Half of ${whole}) − ${by} = □`, half - by)
    : q(`(Half of ${whole}) + ${by} = □`, half + by);
}, 'medium');

/** Growing squares, 8, 12, 16, □: rows of a times table going on. */
const growing = format((r) => {
  // 8, 12, 16 on page 196; going on in twos (2, 4, 6, 8) is no riddle.
  const step = int(r, 3, 9);
  const first = int(r, 1, 7);
  const row = [0, 1, 2, 3].map((i) => (first + i) * step);
  return q(`${row.slice(0, 3).join(', ')}, □`, row[3]!);
});

export const check: LessonPlan = {
  distinct: 2400,
  formats: [
    product,
    share,
    neighbour,
    keyFacts,
    helperMinus,
    twoDigit,
    stories,
    placeToNumber,
    placeWithZero,
    blocks,
    digitInPlace,
    doubleRiddle,
    halfRiddle,
    growing,
  ],
};

export const chapter10: Readonly<Record<string, LessonPlan>> = {
  'zr2-182': strategies,
  'zr2-186': waysToCalculate,
  'zr2-191': toThousand,
  'zr2-197': check,
};

/** Shared with chapter 11, which reviews the whole year. */
export { product, share };
