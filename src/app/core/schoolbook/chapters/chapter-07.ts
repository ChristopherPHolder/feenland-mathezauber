import { format, int, LessonPlan, pick, q, Random } from '../formats';
import { Knowledge, knowledgeAt, minusKind, plusKind } from '../knowledge';

/**
 * Chapter 7, pages 135–150: two-digit plus and minus without crossing, whole tens minus ones and
 * minus two-digit numbers, two-digit plus one-digit across a ten, and weights in kg and dag.
 * Taking away across a ten (43 − 7) still waits until p. 166.
 */

/** Whether a plus or minus step in a chain is taught by the given page. */
const fits = (known: Knowledge) => ({
  plus: (a: number, b: number) => known.plus.includes(plusKind(a, b)),
  minus: (a: number, b: number) => b <= a && known.minus.includes(minusKind(a, b)),
});

// ---------------------------------------------------------------------------------------------
// Gemischte Zehner ± gemischte Zehner ohne Überschreitung (135–136).

/** a + b = c with both two-digit and the ones not passing 9: 43 + 24 = 67. */
function noCarryPair(random: Random, onesFrom = 1): { a: number; b: number; c: number } {
  const ta = int(random, 1, 8);
  const tb = int(random, 1, 9 - ta);
  const oa = int(random, onesFrom, 8);
  const ob = int(random, 1, 9 - oa);
  const a = ta * 10 + oa;
  const b = tb * 10 + ob;
  return { a, b, c: a + b };
}

const plusMixed = format((r) => {
  const { a, b, c } = noCarryPair(r);
  return q(`${a} + ${b} = □`, c);
});
const minusMixed = format((r) => {
  // The result may be a whole ten: 67 − 27 = 40.
  const { a, b, c } = noCarryPair(r, 0);
  return q(`${c} − ${b} = □`, a);
});
/** Frau Müller's purse: 67 € − 24 €, Leon's 39 € − 12 €. */
const euroMixed = format((r) => {
  const { a, b, c } = noCarryPair(r, 0);
  return r() < 0.6 ? q(`${c} € − ${b} € = □ €`, a) : q(`${a} € + ${b} € = □ €`, c);
});
/** Rechenweg tens first: 43 + 20 + 4, 67 − 20 − 4. */
const tensFirst = format((r) => {
  const { a, b, c } = noCarryPair(r);
  const [tens, ones] = [b - (b % 10), b % 10];
  return r() < 0.5 ? q(`${a} + ${tens} + ${ones} = □`, c) : q(`${c} − ${tens} − ${ones} = □`, a);
}, 'medium');
/** Rechenweg ones first: 43 + 4 + 20, 67 − 4 − 20. */
const onesFirst = format((r) => {
  const { a, b, c } = noCarryPair(r);
  const [tens, ones] = [b - (b % 10), b % 10];
  return r() < 0.5 ? q(`${a} + ${ones} + ${tens} = □`, c) : q(`${c} − ${ones} − ${tens} = □`, a);
}, 'medium');
/** Tens and ones apart: 40 + 20 + 3 + 4 = □. */
const placeValue = format((r) => {
  const { a, b, c } = noCarryPair(r);
  return q(`${a - (a % 10)} + ${b - (b % 10)} + ${a % 10} + ${b % 10} = □`, c);
}, 'medium');
const missingAddend = format((r) => {
  const { a, b, c } = noCarryPair(r);
  return r() < 0.5 ? q(`${a} + □ = ${c}`, b) : q(`□ + ${b} = ${c}`, a);
}, 'medium');
const missingSubtrahend = format((r) => {
  const { a, b, c } = noCarryPair(r);
  return q(`${c} − □ = ${a}`, b);
}, 'hard');
/** Rechenpäckchen 54 − 12, 55 − 13: both numbers one more, the same result. */
const sameDifference = format((r) => {
  const { b, c } = noCarryPair(r);
  const more = int(r, 1, 3);
  if ((c % 10) + more > 9 || (b % 10) + more > 9) return null;
  return q(`${c} − ${b} = ${c + more} − □`, b + more);
}, 'hard');

export const mixedNoCrossing: LessonPlan = {
  distinct: 2000,
  formats: [
    plusMixed,
    minusMixed,
    euroMixed,
    tensFirst,
    onesFirst,
    placeValue,
    missingAddend,
    missingSubtrahend,
    sameDifference,
  ],
  // The lesson runs to p. 136, where taking away a two-digit number starts.
  knowledge: () => knowledgeAt(136),
};

// ---------------------------------------------------------------------------------------------
// Reine Zehner minus Einer (137) and minus gemischte Zehner (139).

const at139 = fits(knowledgeAt(139));

/** A whole ten from 30 to 100. */
const wholeTen = (random: Random) => int(random, 3, 10) * 10;
/** A two-digit number below `ten` that is not a whole ten: 40 − 12, 100 − 43. */
const mixedBelow = (random: Random, ten: number) => {
  const n = int(random, 11, ten - 1);
  return n % 10 === 0 ? null : n;
};

const tenMinusOnes = format((r) => {
  const ten = wholeTen(r);
  const ones = int(r, 1, 9);
  return q(`${ten} − ${ones} = □`, ten - ones);
});
const tenMinusMixed = format((r) => {
  const ten = wholeTen(r);
  const n = mixedBelow(r, ten);
  return n ? q(`${ten} − ${n} = □`, ten - n) : null;
});
/** Karolina's theatre ticket: 40 € − 12 €. */
const euroTenMinus = format((r) => {
  const ten = wholeTen(r);
  const n = r() < 0.3 ? int(r, 1, 9) : mixedBelow(r, ten);
  return n ? q(`${ten} € − ${n} € = □ €`, ten - n) : null;
});
/** Platzhalter: 100 − □ = 91, 50 − □ = 34. */
const tenMinusMissing = format((r) => {
  const ten = wholeTen(r);
  const n = r() < 0.5 ? int(r, 1, 9) : mixedBelow(r, ten);
  return n ? q(`${ten} − □ = ${ten - n}`, n) : null;
}, 'medium');
/** To the ten below: 60 − 3 = 50 + □. */
const tenBelow = format((r) => {
  const ten = wholeTen(r);
  const ones = int(r, 1, 9);
  return q(`${ten} − ${ones} = ${ten - 10} + □`, 10 - ones);
}, 'medium');
/** Both ways from p. 139: 40 − 10 − 2 and 40 − 2 − 10. */
const twoWays = format((r) => {
  const ten = wholeTen(r);
  const n = mixedBelow(r, ten);
  if (!n) return null;
  const [tens, ones] = [n - (n % 10), n % 10];
  const steps = r() < 0.5 ? [tens, ones] : [ones, tens];
  return at139.minus(ten, steps[0]!) && at139.minus(ten - steps[0]!, steps[1]!)
    ? q(`${ten} − ${steps[0]} − ${steps[1]} = □`, ten - n)
    : null;
}, 'medium');
/** Rechenpäckchen 80 − 51, 70 − 41: both ten less, the same result. */
const tenLess = format((r) => {
  const ten = int(r, 4, 10) * 10;
  const n = mixedBelow(r, ten);
  if (!n || n < 21) return null;
  return q(`${ten} − ${n} = ${ten - 10} − □`, n - 10);
}, 'hard');
/** The starting number: □ − 7 = 53. */
const tenStart = format((r) => {
  const ten = wholeTen(r);
  const n = r() < 0.5 ? int(r, 1, 9) : mixedBelow(r, ten);
  return n ? q(`□ − ${n} = ${ten - n}`, ten) : null;
}, 'hard');

export const tensMinus: LessonPlan = {
  distinct: 1200,
  formats: [
    tenMinusOnes,
    tenMinusMixed,
    euroTenMinus,
    tenMinusMissing,
    tenBelow,
    twoWays,
    tenLess,
    tenStart,
  ],
  // The lesson runs to p. 139, where whole tens minus two-digit numbers start.
  knowledge: () => knowledgeAt(139),
};

// ---------------------------------------------------------------------------------------------
// Gemischte Zehner plus Einer mit Überschreitung (140–143).

const at140 = fits(knowledgeAt(140));

/** a + b across a ten, a two-digit, b one-digit, result below 100: 47 + 8. */
function crossing(random: Random): [number, number] | null {
  const a = int(random, 12, 98);
  const ones = a % 10;
  if (ones < 2) return null;
  const b = int(random, 11 - ones, 9);
  return a + b > 99 ? null : [a, b];
}

const plusCrossing = format((r) => {
  const pair = crossing(r);
  return pair ? q(`${pair[0]} + ${pair[1]} = □`, pair[0] + pair[1]) : null;
});
/** Leni starts with the small number: 5 + 37. */
const smallFirst = format((r) => {
  const pair = crossing(r);
  return pair ? q(`${pair[1]} + ${pair[0]} = □`, pair[0] + pair[1]) : null;
});
/** Wechsle: 48 € + 5 €. */
const euroCrossing = format((r) => {
  const pair = crossing(r);
  return pair ? q(`${pair[0]} € + ${pair[1]} € = □ €`, pair[0] + pair[1]) : null;
});
/** Zahra goes to the next ten first: 37 + 3 + 2. */
const nextTenFirst = format((r) => {
  const pair = crossing(r);
  if (!pair) return null;
  const [a, b] = pair;
  const fill = 10 - (a % 10);
  return q(`${a} + ${fill} + ${b - fill} = □`, a + b);
});
/** The split: 47 + 8 = 47 + 3 + □, 37 + 5 = 40 + □. */
const split = format((r) => {
  const pair = crossing(r);
  if (!pair) return null;
  const [a, b] = pair;
  const fill = 10 - (a % 10);
  return r() < 0.5
    ? q(`${a} + ${b} = ${a} + ${fill} + □`, b - fill)
    : q(`${a} + ${b} = ${a + fill} + □`, b - fill);
}, 'medium');
/** Reiko adds the ones first: 7 + 5 + 30. */
const onesThenTens = format((r) => {
  const pair = crossing(r);
  if (!pair) return null;
  const [a, b] = pair;
  return q(`${a % 10} + ${b} + ${a - (a % 10)} = □`, a + b);
}, 'medium');
/** The trick for + 9 and + 8: 16 + 10 − 1, 25 + 10 − 2. */
const trick = format((r) => {
  const take = r() < 0.65 ? 1 : 2;
  const a = int(r, 12, 89);
  // + 9 and + 8 across the ten; 41 + 10 − 2 would take away across a ten.
  if (a % 10 < 1 + take || !at140.minus(a + 10, take)) return null;
  return q(`${a} + 10 − ${take} = □`, a + 10 - take);
}, 'medium');

/**
 * The Zerlegungshilfe of p. 141 the other way round: which part of 8 takes 47 to the next ten?
 * 47 + 8 = 47 + □ + 5, 47 + 8 = □ + 5. (A missing addend across a ten, 47 + □ = 55, is counting
 * up, taught with the difference on p. 170.)
 */
const fillFirst = format((r) => {
  const pair = crossing(r);
  if (!pair) return null;
  const [a, b] = pair;
  const fill = 10 - (a % 10);
  return r() < 0.6
    ? q(`${a} + ${b} = ${a} + □ + ${b - fill}`, fill)
    : q(`${a} + ${b} = □ + ${b - fill}`, a + fill);
}, 'hard');

export const plusCrossingTen: LessonPlan = {
  distinct: 950,
  formats: [
    plusCrossing,
    smallFirst,
    euroCrossing,
    nextTenFirst,
    split,
    onesThenTens,
    trick,
    fillFirst,
  ],
};

// ---------------------------------------------------------------------------------------------
// Gewichte: Kilogramm und Dekagramm (144–148).

const at148 = fits(knowledgeAt(148));
/** A set of weights as at school: 50, 20, 20, 10, 5, 2, 2 and 1 dag. */
const WEIGHTS = [50, 20, 20, 10, 5, 2, 2, 1] as const;

/** Wie viele dag fehlen auf ein kg? 72 dag + □ dag = 1 kg, and 1 kg = 100 dag itself. */
const dagToKilo = format((r) => {
  if (r() < 0.1)
    return pick(r, [
      q('1 kg = □ dag', 100),
      q('□ dag = 1 kg', 100),
      q('100 dag = □ kg', 1),
      q('□ kg = 100 dag', 1),
      q('50 dag + 50 dag = □ kg', 1),
    ]);
  const part = int(r, 1, 99);
  return pick(r, [
    q(`${part} dag + □ dag = 1 kg`, 100 - part),
    q(`□ dag + ${part} dag = 1 kg`, 100 - part),
    q(`1 kg = ${part} dag + □ dag`, 100 - part),
  ]);
});

/** Some weights from the set, largest first, whose running total never crosses a ten. */
function weighed(random: Random): { parts: number[]; total: number } | null {
  const parts = WEIGHTS.filter(() => random() < 0.45);
  if (parts.length < 2 || parts.length > 5) return null;
  let total = parts[0]!;
  for (const part of parts.slice(1)) {
    if (!at148.plus(total, part)) return null;
    total += part;
  }
  return total > 100 || total < 10 ? null : { parts, total };
}

/** Weights from the set on the scales: 50 dag + 20 dag + 10 dag + 2 dag = □ dag. */
const weightSet = format((r) => {
  const set = weighed(r);
  return set && q(`${set.parts.map((part) => `${part} dag`).join(' + ')} = □ dag`, set.total);
});

/** Which weight is missing? The tally of p. 145: 82 dag = 50 dag + 20 dag + □ dag + 2 dag. */
const missingWeight = format((r) => {
  const set = weighed(r);
  // Three or four weights: with five the sum no longer fits two lines on a phone.
  if (!set || set.parts.length < 3 || set.parts.length > 4) return null;
  const gap = int(r, 0, set.parts.length - 1);
  const shown = set.parts.map((part, i) => (i === gap ? '□ dag' : `${part} dag`)).join(' + ');
  return q(`${set.total} dag = ${shown}`, set.parts[gap]!);
}, 'medium');

/** 1 kg − 26 dag, and what is left of the Gugelhupf flour: 50 dag − 30 dag. */
const leftover = format((r) => {
  if (r() < 0.5) {
    const part = int(r, 1, 99);
    return q(`1 kg − ${part} dag = □ dag`, 100 - part);
  }
  const whole = int(r, 2, 9) * 10 + (r() < 0.3 ? int(r, 1, 9) : 0);
  const part = int(r, 1, whole - 1);
  return at148.minus(whole, part) ? q(`${whole} dag − ${part} dag = □ dag`, whole - part) : null;
}, 'medium');

/** Balances: 20 dag + 50 dag = 30 dag + □ dag. */
const balance = format((r) => {
  const a = int(r, 1, 10) * 5;
  const b = int(r, 1, 10) * 5;
  const c = int(r, 1, 10) * 5;
  const total = a + b;
  if (total > 100 || c >= total || c === a || c === b) return null;
  return at148.plus(a, b) && at148.plus(c, total - c)
    ? q(`${a} dag + ${b} dag = ${c} dag + □ dag`, total - c)
    : null;
}, 'medium');

/** Mit Gewichten rechnen: 5 apricots of 5 dag, 4 radishes weigh 12 dag, carrots of 20 dag. */
const weightTimes = format((r) => {
  const kind = int(r, 0, 3);
  if (kind === 3) {
    // Whole tens on p. 147: 3 × 20 dag, 2 × 50 dag.
    const each = pick(r, [20, 20, 50]);
    const n = int(r, 2, each === 50 ? 2 : 5);
    return q(`${n} × ${each} dag = □ dag`, n * each);
  }
  const each = pick(r, [2, 3, 4, 5, 10]);
  const n = int(r, 2, 10);
  if (kind === 0) return q(`${n} × ${each} dag = □ dag`, n * each);
  if (kind === 1) return q(`□ × ${each} dag = ${n * each} dag`, n);
  const by = pick(r, [2, 3, 4, 5, 10]);
  return q(`${by * each} dag ÷ ${by} = □ dag`, each);
}, 'medium');

/** The pumpkin chain: 1 kg = 2 bunches of grapes, 1 bunch = 5 tomatoes, 2 tomatoes = 1 apple. */
const pumpkin = format(
  (r) =>
    pick(r, [
      q('1 kg = 2 × □ dag', 50),
      q('1 kg = 5 × □ dag', 20),
      q('1 kg = 10 × □ dag', 10),
      q('1 kg = □ × 50 dag', 2),
      q('1 kg = □ × 20 dag', 5),
      q('1 kg ÷ 2 = □ dag', 50),
      q('1 kg ÷ 5 = □ dag', 20),
      q('1 kg ÷ 10 = □ dag', 10),
      q('50 dag = 5 × □ dag', 10),
      q('50 dag ÷ 5 = □ dag', 10),
      q('20 dag = 2 × □ dag', 10),
      q('40 dag = 2 × □ dag', 20),
      q('2 × 10 dag = □ dag', 20),
      q('2 × 50 dag = □ kg', 1),
      q('5 × 20 dag = □ kg', 1),
    ]),
  'hard',
);

export const weights: LessonPlan = {
  distinct: 650,
  formats: [dagToKilo, weightSet, leftover, balance, weightTimes, missingWeight, pumpkin],
  // The lesson runs to p. 148; multiplying whole-ten weights (3 × 20 dag) starts on p. 147.
  knowledge: () => knowledgeAt(148),
};

// ---------------------------------------------------------------------------------------------
// Mathe-Check 7 (149–150), with the weights of the p. 149 Logical.

/** Ayla is 3 kg lighter than Annika: □ kg + 3 kg = 34 kg, 34 kg − 3 kg = □ kg. */
const logicalWeights = format((r) => {
  const heavier = int(r, 25, 40);
  const less = int(r, 1, 9);
  if (less > heavier % 10) return null;
  return r() < 0.5
    ? q(`□ kg + ${less} kg = ${heavier} kg`, heavier - less)
    : q(`${heavier} kg − ${less} kg = □ kg`, heavier - less);
}, 'hard');

/** Lilo's flour sack: 80 dag − 45 dag. */
const flourSack = format((r) => {
  const sack = int(r, 3, 10) * 10;
  const taken = mixedBelow(r, sack);
  return taken ? q(`${sack} dag − ${taken} dag = □ dag`, sack - taken) : null;
}, 'medium');

export const check: LessonPlan = {
  distinct: 1500,
  formats: [
    plusMixed,
    minusMixed,
    tenMinusOnes,
    tenMinusMixed,
    plusCrossing,
    dagToKilo,
    flourSack,
    split,
    logicalWeights,
  ],
};

export const chapter7: Readonly<Record<string, LessonPlan>> = {
  'zr2-135': mixedNoCrossing,
  'zr2-137': tensMinus,
  'zr2-140': plusCrossingTen,
  'zr2-144': weights,
  'zr2-150': check,
};
