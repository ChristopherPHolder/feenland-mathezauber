import { format, int, LessonPlan, pick, q, Random } from '../formats';

/**
 * Chapter 2, pages 22–41: Stibitzgeschichten (what was taken?), comparing with > and <, the first
 * times sums from pictures, the 2 times table, bundling in tens, whole tens to 100, and euro
 * amounts. The class knows only the 2 times table here; plus and minus to 100 use whole tens.
 */

/** A row of numbers with one gap, written as a pattern: 8, 10, 12, □. */
function row(numbers: readonly number[], gap: number) {
  return q(numbers.map((n, i) => (i === gap ? '□' : String(n))).join(', '), numbers[gap]!);
}

/** A sum or difference within 20 that comes to `value`: 6 + 3, 14 − 5. */
function termFor(random: Random, value: number): string {
  if (value >= 20 || (random() < 0.5 && value >= 2)) {
    const a = int(random, 1, value - 1);
    return `${a} + ${value - a}`;
  }
  const b = int(random, 1, Math.min(9, 20 - value));
  return `${value + b} − ${b}`;
}

/** Stibitzgeschichten, p. 22: 8 sausages, then only 5, so 8 − □ = 5. */
const UNITS_22 = ['€', 'kg', 'l', 'm'] as const;
export const stibitz: LessonPlan = {
  distinct: 300,
  formats: [
    // Without crossing ten, like the book's 13 − □ = 10 and 19 − □ = 15.
    format((r) => {
      // The book's dogs and thieves take 2 to 5: 8 − □ = 5, 19 − □ = 15.
      const whole = int(r, 5, 20);
      const taken = int(r, 2, Math.min(6, whole - 1));
      if (whole > 10 && whole < 20 && taken > whole % 10) return null;
      if (whole === 20 && taken !== 10 && taken > 5) return null;
      return q(`${whole} − □ = ${whole - taken}`, taken);
    }),
    // Across ten: 14 − □ = 8.
    format((r) => {
      const whole = int(r, 11, 18);
      const taken = int(r, (whole % 10) + 1, 9);
      return q(`${whole} − □ = ${whole - taken}`, taken);
    }, 'medium'),
    // With things: 10 € − □ € = 6 €.
    format((r) => {
      const unit = pick(r, UNITS_22);
      const whole = int(r, 6, 20);
      const taken = int(r, 2, Math.min(5, whole - 1));
      return q(`${whole} ${unit} − □ ${unit} = ${whole - taken} ${unit}`, taken);
    }),
    // Which sign? 14 ○ □ = 17 goes up, so it is a plus.
    format((r) => {
      const start = int(r, 4, 18);
      const more = int(r, 1, Math.min(6, 20 - start));
      return q(`${start} + □ = ${start + more}`, more);
    }),
    // The check: a Minusergänzung is a Minusrechnung, 15 − 4 = □.
    format((r) => {
      const whole = int(r, 6, 20);
      const taken = int(r, 2, Math.min(9, whole - 1));
      return q(`${whole} − ${taken} = □`, whole - taken);
    }),
    // Two snatches: 15 − □ − 2 = 10.
    format((r) => {
      const whole = int(r, 9, 20);
      const first = int(r, 1, 5);
      const second = int(r, 1, 4);
      const left = whole - first - second;
      return left < 1 ? null : q(`${whole} − □ − ${second} = ${left}`, first);
    }, 'hard'),
    // How many were there before? □ − 4 = 11.
    format((r) => {
      const left = int(r, 2, 16);
      const taken = int(r, 2, Math.min(9, 20 - left));
      return q(`□ − ${taken} = ${left}`, left + taken);
    }, 'hard'),
  ],
};

/** Comparing, pp. 23–25: the one number between two others, numbers and sums to 20. */
const UNITS_23 = ['€', 'kg', 'l', 'm', 'min'] as const;
export const comparing: LessonPlan = {
  distinct: 300,
  formats: [
    // kleiner als: 12 < □ < 14.
    format((r) => {
      const n = int(r, 3, 19);
      return q(`${n - 1} < □ < ${n + 1}`, n);
    }),
    // größer als: 9 > □ > 7.
    format((r) => {
      const n = int(r, 3, 19);
      return q(`${n + 1} > □ > ${n - 1}`, n);
    }),
    // With things, like "4 kg sind leichter als 10 kg": 4 kg < □ kg < 6 kg.
    format((r) => {
      const unit = pick(r, UNITS_23);
      const n = int(r, 3, 15);
      return r() < 0.5
        ? q(`${n - 1} ${unit} < □ ${unit} < ${n + 1} ${unit}`, n)
        : q(`${n + 1} ${unit} > □ ${unit} > ${n - 1} ${unit}`, n);
    }),
    // A sum on one side: 7 + 2 < □ < 11, 20 − 7 > □ > 11.
    format((r) => {
      const n = int(r, 3, 18);
      const termLow = r() < 0.5;
      const low = termLow ? termFor(r, n - 1) : String(n - 1);
      const high = termLow ? String(n + 1) : termFor(r, n + 1);
      return r() < 0.5 ? q(`${low} < □ < ${high}`, n) : q(`${high} > □ > ${low}`, n);
    }, 'medium'),
    // Sums on both sides: 6 + 6 < □ < 7 + 7.
    format((r) => {
      const n = int(r, 3, 18);
      return q(`${termFor(r, n - 1)} < □ < ${termFor(r, n + 1)}`, n);
    }, 'hard'),
    // The "=" case: 14 + 5 = □, 20 − 7 = □.
    format((r) => {
      const n = int(r, 11, 20);
      return q(`${termFor(r, n)} = □`, n);
    }),
    // Zahlenrätsel: my number is 3 more than 15.
    format((r) => {
      const base = int(r, 4, 17);
      const by = int(r, 1, 3);
      return r() < 0.6 ? q(`□ = ${base} + ${by}`, base + by) : q(`□ = ${base} − ${by}`, base - by);
    }, 'medium'),
  ],
};

/** Times sums from pictures, pp. 26–30, before any table: products to 20. */
function smallSet(random: Random, minTimes = 1, maxTimes = 6): [number, number] | null {
  const times = int(random, minTimes, maxTimes);
  const size = int(random, 1, 10);
  return times * size > 20 ? null : [times, size];
}
const repeat = (size: number, times: number) =>
  Array.from({ length: times }, () => size).join(' + ');
const UNITS_26 = ['€', 'kg', 'l', 'm'] as const;
export const firstTimes: LessonPlan = {
  distinct: 200,
  knowledge: (known) => ({ ...known, smallProducts: true }),
  formats: [
    // Lege und rechne: 3 · 2 = □.
    format((r) => {
      const set = smallSet(r, 1, 9);
      // The book has a few sets of one (1 · 9, 4 · 1), not one in three.
      if (!set || set[0] * set[1] === 1 || (Math.min(...set) === 1 && r() < 0.7)) return null;
      return q(`${set[0]} × ${set[1]} = □`, set[0] * set[1]);
    }),
    // Plusrechnung: 5 + 5 + 5 + 5 = □.
    format((r) => {
      const set = smallSet(r, 2, 5);
      return set && set[1] > 1 ? q(`${repeat(set[1], set[0])} = □`, set[0] * set[1]) : null;
    }),
    // Wie oft mal? 4 + 4 + 4 = □ × 4.
    format((r) => {
      const set = smallSet(r, 2, 5);
      return set && set[1] > 1 ? q(`${repeat(set[1], set[0])} = □ × ${set[1]}`, set[0]) : null;
    }),
    // Die Menge: 3 × □ = 5 + 5 + 5.
    format((r) => {
      const set = smallSet(r, 2, 5);
      return set && set[1] > 1 ? q(`${set[0]} × □ = ${repeat(set[1], set[0])}`, set[1]) : null;
    }, 'medium'),
    // Tauschaufgabe: rows and columns of the same dots, 3 × 2 = 2 × □.
    format((r) => {
      const set = smallSet(r, 2, 6);
      return set && set[1] > 1 && set[0] !== set[1]
        ? q(`${set[0]} × ${set[1]} = ${set[1]} × □`, set[0])
        : null;
    }, 'medium'),
    // Sachprobleme: a snail creeps 3 m every hour, how far in 2 hours?
    format((r) => {
      const set = smallSet(r, 2, 5);
      const unit = pick(r, UNITS_26);
      return set && set[1] > 1
        ? q(`${set[0]} × ${set[1]} ${unit} = □ ${unit}`, set[0] * set[1])
        : null;
    }, 'medium'),
    // Packs and one more: 3 packs of 2 sausages and 1 single, 3 × 2 + 1 = □.
    format((r) => {
      const set = smallSet(r, 2, 5);
      if (!set || set[1] < 2) return null;
      const extra = int(r, 1, 3);
      const total = set[0] * set[1] + extra;
      return total > 20 ? null : q(`${set[0]} × ${set[1]} + ${extra} = □`, total);
    }, 'hard'),
  ],
};

/** Malreihe von 2, pp. 31–32: the facts, their results, doubling and neighbour facts. */
const two = (random: Random) => int(random, 1, 10);
export const tableOfTwo: LessonPlan = {
  distinct: 150,
  formats: [
    format((r) => {
      const n = two(r);
      return q(`${n} × 2 = □`, n * 2);
    }),
    // Welche Malrechnung mit 2 passt zum Ergebnis?
    format((r) => {
      const n = two(r);
      return r() < 0.5 ? q(`□ × 2 = ${n * 2}`, n) : q(`${n * 2} = □ × 2`, n);
    }),
    // Wie oft mal die Menge 2? 2 + 2 + 2 = □ × 2.
    format((r) => {
      const n = int(r, 2, 6);
      return q(`${repeat(2, n)} = □ × 2`, n);
    }),
    // Ergebniszahlen on the number line, up or down.
    format((r) => {
      const up = r() < 0.6;
      const start = up ? int(r, 0, 6) * 2 : int(r, 4, 10) * 2;
      const numbers = [0, 1, 2, 3, 4].map((i) => start + (up ? i : -i) * 2);
      return row(numbers, pick(r, [4, 4, 3, 2]));
    }),
    // Tauschaufgabe: 2 × 7 = □ × 2, or 2 × 7 = □.
    format((r) => {
      const n = two(r);
      return r() < 0.5 ? q(`2 × ${n} = □ × 2`, n) : q(`2 × ${n} = □`, n * 2);
    }, 'medium'),
    // Nachbaraufgaben: one more or one fewer 2 than the key fact.
    format((r) => {
      const n = int(r, 2, 9);
      switch (int(r, 0, 3)) {
        case 0:
          return q(`${n} × 2 + 2 = □ × 2`, n + 1);
        case 1:
          return q(`${n} × 2 − 2 = □ × 2`, n - 1);
        case 2:
          return q(`${n + 1} × 2 = □ + 2`, n * 2);
        default:
          return q(`${n - 1} × 2 = □ − 2`, n * 2);
      }
    }, 'medium'),
    // Verdoppelungsaufgaben: 3 × 2 doubled is 6 × 2.
    format((r) => {
      const n = int(r, 1, 5);
      return r() < 0.5
        ? q(`${n} × 2 + ${n} × 2 = □ × 2`, n * 2)
        : q(`${n} × 2 + ${n} × 2 = □`, n * 4);
    }, 'medium'),
    // The second ten: 7 × 2 is 2 × 2 and 10 more.
    format((r) => {
      const n = int(r, 1, 5);
      return r() < 0.5 ? q(`□ × 2 = ${n} × 2 + 10`, n + 5) : q(`${n + 5} × 2 = □ + 10`, n * 2);
    }, 'hard'),
    // Probiert! □ × 2 + 1 = 19.
    format((r) => {
      const n = int(r, 3, 9);
      const extra = int(r, 1, Math.min(3, 20 - n * 2));
      return q(`□ × 2 + ${extra} = ${n * 2 + extra}`, n);
    }, 'hard'),
  ],
};

/** Bündeln, p. 33: always 10 in a pack, how many packs and how many left over? */
export const bundling: LessonPlan = {
  distinct: 300,
  formats: [
    format((r) => {
      const packs = int(r, 1, 9);
      const loose = int(r, 0, 9);
      return q(`${packs} T ${loose} O = □`, packs * 10 + loose);
    }),
    format((r) => {
      const packs = int(r, 1, 9);
      const loose = int(r, 1, 9);
      const n = packs * 10 + loose;
      return r() < 0.5 ? q(`${n} = □ T ${loose} O`, packs) : q(`□ T ${loose} O = ${n}`, packs);
    }),
    format((r) => {
      const packs = int(r, 1, 9);
      const loose = int(r, 1, 9);
      const n = packs * 10 + loose;
      return r() < 0.5 ? q(`${n} = ${packs} T □ O`, loose) : q(`${packs} T □ O = ${n}`, loose);
    }, 'medium'),
    // Whole packs: 40 single rolls make 4 packs.
    format((r) => {
      const packs = int(r, 1, 10);
      return r() < 0.5 ? q(`${packs * 10} O = □ T`, packs) : q(`${packs} T = □ O`, packs * 10);
    }, 'medium'),
    // Enough left over for another pack: 3 T 14 O = □.
    format((r) => {
      const packs = int(r, 1, 8);
      const loose = int(r, 10, 19);
      return q(`${packs} T ${loose} O = □`, packs * 10 + loose);
    }, 'medium'),
    // Bundle them again: 2 T 13 O = □ T 3 O.
    format((r) => {
      const packs = int(r, 1, 8);
      const loose = int(r, 10, 19);
      return q(`${packs} T ${loose} O = □ T ${loose - 10} O`, packs + 1);
    }, 'hard'),
  ],
};

/** A whole ten from `min` to `max` tens: 30, 70. */
const tens = (random: Random, min: number, max: number) => int(random, min, max) * 10;

/** Whole tens, pp. 34–37: 50 + 20, 100 − 30, Ergänzen to 100, and 5 T + 2 T. */
export const wholeTens: LessonPlan = {
  distinct: 300,
  formats: [
    format((r) => {
      const a = tens(r, 1, 9);
      const b = tens(r, 1, 10 - a / 10);
      return q(`${a} + ${b} = □`, a + b);
    }),
    format((r) => {
      const a = tens(r, 2, 10);
      const b = tens(r, 1, a / 10 - 1);
      return q(`${a} − ${b} = □`, a - b);
    }),
    // Von 100 weg.
    format((r) => {
      const b = tens(r, 1, 9);
      return r() < 0.6 ? q(`100 − ${b} = □`, 100 - b) : q(`100 − □ = ${100 - b}`, b);
    }),
    // Ergänze! 30 + □ = 70, 70 + □ = 100.
    format((r) => {
      const a = tens(r, 1, 9);
      const total = r() < 0.4 ? 100 : tens(r, a / 10 + 1, 10);
      return q(`${a} + □ = ${total}`, total - a);
    }),
    // Einerrechnung → Zehnerrechnung: 5 T + 2 T = □ T.
    format((r) => {
      const a = int(r, 1, 9);
      if (r() < 0.5) {
        const b = int(r, 1, 10 - a);
        return q(`${a} T + ${b} T = □ T`, a + b);
      }
      const whole = int(r, 2, 10);
      const b = int(r, 1, whole - 1);
      return q(`${whole} T − ${b} T = □ T`, whole - b);
    }),
    // Back from a ten: 80 − □ = 50.
    format((r) => {
      const a = tens(r, 2, 10);
      const left = tens(r, 1, a / 10 - 1);
      return q(`${a} − □ = ${left}`, a - left);
    }, 'medium'),
    // Rechenpäckchen as a row: 100, 90, 80, □.
    format((r) => {
      const step = pick(r, [10, 10, 20]);
      const down = r() < 0.6;
      const start = down
        ? 100 - tens(r, 0, 10 - (4 * step) / 10)
        : tens(r, 0, 10 - (4 * step) / 10);
      const numbers = [0, 1, 2, 3, 4].map((i) => start + (down ? -i : i) * step);
      return row(numbers, pick(r, [4, 4, 3, 2]));
    }, 'medium'),
    // With euro, as in "Titus hat 50 € gespart": 50 € − 10 € = □ €.
    format((r) => {
      const a = tens(r, 2, 10);
      const b = tens(r, 1, a / 10 - 1);
      return r() < 0.5 ? q(`${a} € − ${b} € = □ €`, a - b) : q(`${b} € + □ € = ${a} €`, a - b);
    }, 'medium'),
    // Three tens in a row: 100 − 30 − 20 = □, 20 + 30 + 40 = □.
    format((r) => {
      if (r() < 0.5) {
        const b = tens(r, 1, 7);
        const c = tens(r, 1, 9 - b / 10);
        return q(`100 − ${b} − ${c} = □`, 100 - b - c);
      }
      const a = tens(r, 1, 7);
      const b = tens(r, 1, 8 - a / 10);
      const c = tens(r, 1, 10 - a / 10 - b / 10);
      return q(`${a} + ${b} + ${c} = □`, a + b + c);
    }, 'hard'),
  ],
};

/** Circus prices for a grown-up and a child, the book's 20 € and 10 € first. */
const PRICES = [
  [20, 10],
  [20, 10],
  [30, 10],
  [30, 20],
  [40, 20],
] as const;
/** A family's entrance: grown-ups first, then children, at most 100 €. */
function entrance(random: Random) {
  const [adult, child] = pick(random, PRICES);
  const adults = int(random, 0, 4);
  const children = int(random, 0, 5);
  const items = [
    ...Array.from({ length: adults }, () => adult),
    ...Array.from({ length: children }, () => child),
  ];
  const total = items.reduce((sum, n) => sum + n, 0);
  return items.length < 2 || items.length > 6 || total > 100 ? null : { items, total };
}
const euros = (items: readonly (number | string)[], unit = '€') =>
  items.map((n) => `${n} ${unit}`).join(' + ');

/** Exact payment with 50, 20 and 10 € notes, biggest first: 50 + 20 + 10. */
function notes(random: Random): number[] | null {
  const count = int(random, 2, 4);
  const paid = Array.from({ length: count }, () => pick(random, [50, 20, 20, 10, 10])).sort(
    (a, b) => b - a,
  );
  return paid.reduce((sum, n) => sum + n, 0) > 100 ? null : paid;
}

/** Picture values, p. 38: a pineapple is 1 kg, tomatoes 10 kg, oranges 20 kg, potatoes 50 kg. */
const PICTURES = [
  { unit: 'kg', big: [10, 20, 50] },
  { unit: 'l', big: [10, 50] },
] as const;
function pictures(random: Random) {
  const { unit, big } = pick(random, PICTURES);
  const count = int(random, 1, 3);
  const items = Array.from({ length: count }, () => pick(random, big)).sort((a, b) => b - a);
  return { unit, items, total: items.reduce((sum, n) => sum + n, 0) };
}

/** Pictograms and euro to 100, pp. 38–39: entrance, paying exactly, change. */
export const euroTo100: LessonPlan = {
  distinct: 220,
  // p. 38 adds a few 1-kg pictures to a whole ten: 20 kg + 7 kg = 27 kg, 50 l + 5 l = 55 l.
  knowledge: (known) => ({ ...known, plus: [...known.plus, 'tens+ones'] }),
  formats: [
    // Wie viel bezahlen die Familien für den Eintritt?
    format((r) => {
      const family = entrance(r);
      return family ? q(`${euros(family.items)} = □ €`, family.total) : null;
    }),
    // Genau bezahlen: which note is missing? 50 € + □ € + 10 € = 80 €.
    format((r) => {
      const paid = notes(r);
      if (!paid) return null;
      const gap = int(r, 0, paid.length - 1);
      const total = paid.reduce((sum, n) => sum + n, 0);
      return q(`${euros(paid.map((n, i) => (i === gap ? '□' : n)))} = ${total} €`, paid[gap]!);
    }),
    // Wie viel Geld bekommt die Familie zurück? 100 € − 70 € = □ €.
    format((r) => {
      const note = pick(r, [100, 100, 50]);
      const price = tens(r, 1, note / 10 - 1);
      return q(`${note} € − ${price} € = □ €`, note - price);
    }),
    // "Es müssten 100 € sein!": 50 € + □ € = 100 €.
    format((r) => {
      const has = tens(r, 1, 9);
      const goal = r() < 0.5 ? 100 : tens(r, has / 10 + 1, 10);
      return q(`${has} € + □ € = ${goal} €`, goal - has);
    }),
    // Wie viele Kilogramm? Big pictures only: 10 kg + 20 kg + 20 kg = □ kg.
    format((r) => {
      const { unit, items, total } = pictures(r);
      return items.length < 2 || total > 100 ? null : q(`${euros(items, unit)} = □ ${unit}`, total);
    }),
    // With a few 1-kg pictures: 20 kg + 7 kg = □ kg, 50 l + 5 l = □ l.
    format((r) => {
      const { unit, items, total } = pictures(r);
      const ones = int(r, 1, 9);
      return total + ones > 99 || items.length > 2
        ? null
        : q(`${euros([...items, ones], unit)} = □ ${unit}`, total + ones);
    }, 'medium'),
    // What did it cost? 100 € − □ € = 30 €.
    format((r) => {
      const note = pick(r, [100, 50]);
      const price = tens(r, 1, note / 10 - 1);
      return q(`${note} € − □ € = ${note - price} €`, price);
    }, 'medium'),
    // Paid with several notes: 20 € + 20 € + 20 € − 50 € = □ €.
    format((r) => {
      const paid = notes(r);
      if (!paid) return null;
      const total = paid.reduce((sum, n) => sum + n, 0);
      // The last note is needed, or the family would not hand it over.
      const lowest = (total - paid.at(-1)!) / 10 + 1;
      if (lowest > total / 10 - 1) return null;
      const price = tens(r, lowest, total / 10 - 1);
      return q(`${euros(paid)} − ${price} € = □ €`, total - price);
    }, 'hard'),
  ],
};

/** Mathe-Check 2, p. 41: the chapter mixed. */
export const check: LessonPlan = {
  distinct: 400,
  formats: [
    // The tens on the number line.
    format((r) => {
      const start = tens(r, 0, 6);
      return row(
        [0, 1, 2, 3, 4].map((i) => start + i * 10),
        pick(r, [4, 3, 2, 1]),
      );
    }),
    // Gestern 12 Äpfel, heute nur noch 8.
    stibitz.formats[0]!,
    stibitz.formats[1]!,
    tableOfTwo.formats[0]!,
    tableOfTwo.formats[1]!,
    euroTo100.formats[0]!,
    // Setze > oder < ein: 5 × 2 and 11.
    format((r) => {
      const n = two(r);
      return r() < 0.5
        ? q(`${n} × 2 < □ < ${n * 2 + 2}`, n * 2 + 1)
        : q(`${n} × 2 > □ > ${n * 2 - 2}`, n * 2 - 1);
    }, 'medium'),
    wholeTens.formats[2]!,
    // Rechenpäckchen: 0 + □ = 100, 20 + □ = 100.
    format((r) => {
      const a = tens(r, 0, 9);
      return q(`${a} + □ = 100`, 100 - a);
    }),
    wholeTens.formats[0]!,
    wholeTens.formats[1]!,
    bundling.formats[0]!,
    comparing.formats[3]!,
  ],
};

export const chapter2: Readonly<Record<string, LessonPlan>> = {
  'zr2-22': stibitz,
  'zr2-23': comparing,
  'zr2-26': firstTimes,
  'zr2-31': tableOfTwo,
  'zr2-33': bundling,
  'zr2-34': wholeTens,
  'zr2-39': euroTo100,
  'zr2-41': check,
};
