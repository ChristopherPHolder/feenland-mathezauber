import { factor, format, Format, int, LessonPlan, pick, q, Random } from '../formats';
import { Knowledge, knowledgeAt, minusKind, plusKind } from '../knowledge';

/**
 * Chapter 8, pages 151–165: doubling (2 · 43 as 2 · 40 and 2 · 3), even and odd house numbers,
 * halving money and whole tens (half of 90 is 45, 46 : 2 = 40 : 2 + 6 : 2), the 6 and 8 tables
 * as doubles of the 3 and 4 tables with sharing by 6 and 8, then mental story sums with units,
 * patterns and ink blots. The book writes the table second (7 · 6) and doubling as 2 · n.
 */

const known = new Map<number, Knowledge>();
function at(page: number): Knowledge {
  let knowledge = known.get(page);
  if (!knowledge) known.set(page, (knowledge = knowledgeAt(page)));
  return knowledge;
}
/** `a + b` is a kind of plus the class knows by this page. */
const plusFits = (page: number, a: number, b: number) => at(page).plus.includes(plusKind(a, b));
/** `a − b` is a kind of minus the class knows by this page. */
const minusFits = (page: number, a: number, b: number) =>
  a >= b && at(page).minus.includes(minusKind(a, b));

/** A row of four with one gap: `32, 34, □, 38`. Mostly the next one, sometimes inside. */
function row(random: Random, first: number, step: number, inside = true): string {
  const numbers = [0, 1, 2, 3].map((i) => first + i * step);
  const gap = inside ? pick(random, [3, 3, 2, 1]) : 3;
  return numbers.map((n, i) => (i === gap ? '□' : String(n))).join(', ');
}
const rowAnswer = (text: string, first: number, step: number) =>
  first + text.split(', ').indexOf('□') * step;

// ——— Verdoppeln, gerade und ungerade (pages 151–153) ———

/** What the book doubles: 1–10, whole tens to 50, and tens and ones with ones up to 4 (2 · 43). */
const DOUBLES = [
  ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
  ...[20, 30, 40, 50],
  ...[1, 2, 3, 4].flatMap((tens) => [1, 2, 3, 4].map((ones) => tens * 10 + ones)),
];
/** Two-digit numbers the book doubles in two steps: 2 · 43 = 2 · 40 + 2 · 3. */
const SPLIT_DOUBLES = DOUBLES.filter((n) => n > 10 && n % 10 !== 0);
const MONEY_UNITS = ['€', '€', 'c', 'cm', 'kg', 'l', 'm'] as const;

/**
 * A number to double, mostly two-digit as on page 152 (2 · 43), sometimes a whole ten (page 151)
 * and only now and then one digit: 2 · 3 is the 2 table, learnt long ago.
 */
function toDouble(random: Random): number {
  const roll = random();
  if (roll < 0.12) return int(random, 3, 10);
  if (roll < 0.32) return pick(random, [10, 20, 30, 40, 50]);
  return pick(random, SPLIT_DOUBLES);
}

const doubling: LessonPlan = {
  distinct: 600,
  formats: [
    // Das Doppelte: 2 · 43.
    format((r) => {
      const n = toDouble(r);
      return q(`2 × ${n} = □`, 2 * n);
    }),
    // A Doppel-Rechengeschichte with money or a measure: 2 · 23 €.
    format((r) => {
      const n = toDouble(r);
      const unit = pick(r, MONEY_UNITS);
      return q(`2 × ${n} ${unit} = □ ${unit}`, 2 * n);
    }),
    // The Plusrechnung to a doubling: 34 + 34.
    format((r) => {
      const n = toDouble(r);
      return q(`${n} + ${n} = □`, 2 * n);
    }),
    // Rechenpäckchen: □ · □ = 60, written with the 2.
    format((r) => {
      const n = toDouble(r);
      return r() < 0.5 ? q(`2 × □ = ${2 * n}`, n) : q(`${2 * n} = 2 × □`, n);
    }, 'medium'),
    // Zahra's way: 2 · 34 is 34 + 34.
    format((r) => {
      const n = toDouble(r);
      return q(`2 × ${n} = ${n} + □`, n);
    }, 'medium'),
    // Two ways: double the tens, double the ones, add.
    format((r) => {
      const n = pick(r, SPLIT_DOUBLES);
      const tens = n - (n % 10);
      const ones = n % 10;
      return pick(r, [
        q(`2 × ${n} = 2 × ${tens} + □`, 2 * ones),
        q(`2 × ${n} = □ + ${2 * ones}`, 2 * tens),
        q(`2 × ${n} = 2 × □ + ${2 * ones}`, tens),
        q(`2 × ${n} = ${2 * tens} + 2 × □`, ones),
      ]);
    }, 'medium'),
    // House numbers: the even side and the odd side of the street, going on by 2.
    format((r) => {
      const first = int(r, 0, 92);
      const text = row(r, first, 2);
      return q(text, rowAnswer(text, first, 2));
    }),
    // Back down the street: 47, 45, 43, □.
    format((r) => {
      const first = int(r, 7, 99);
      const text = row(r, first, -2);
      return q(text, rowAnswer(text, first, -2));
    }, 'medium'),
    // Two even numbers or two odd numbers make an even sum: 12 + 14, 23 + 15.
    format((r) => {
      const a = int(r, 11, 78);
      const b = int(r, 11, 98 - a);
      return a % 2 !== b % 2 || !plusFits(151, a, b) || a % 10 === 0 || b % 10 === 0
        ? null
        : q(`${a} + ${b} = □`, a + b);
    }, 'hard'),
  ],
};

// ——— Halbieren (pages 154–156) ———

const EVEN_TO_100 = Array.from({ length: 50 }, (_, i) => 2 * (i + 1));
const WHOLE_TENS = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
/** What page 154 halves with coins: 2 € to 20 €. */
const EVEN_TO_20 = [2, 4, 6, 8, 10, 12, 14, 16, 18, 20];
/** Two-digit even numbers that are not whole tens: 46, 38, 52. */
const MIXED_EVEN = EVEN_TO_100.filter((n) => n > 10 && n % 10 !== 0);
/** Half of one big unit, in the small one. */
const HALF_OF_ONE = [
  q('Half of 1 € = □ c', 50),
  q('Half of 1 kg = □ dag', 50),
  q('Half of 1 m = □ cm', 50),
  q('Half of 1 h = □ min', 30),
];

const halving: LessonPlan = {
  distinct: 450,
  // Page 154 halves to 20; pages 155 and 156 go on to whole tens and every even number. Easy
  // rounds keep to pages 154–155, medium rounds add the mixed tens of page 156.
  knowledge: () => knowledgeAt(156),
  formats: [
    // Zahra halves the money: 8 €, and with a changed 10-€ note 70 €.
    format((r) => {
      const whole = r() < 0.6 ? pick(r, EVEN_TO_20) : pick(r, WHOLE_TENS);
      const unit = pick(r, ['€', '€', 'c']);
      return q(`Half of ${whole} ${unit} = □ ${unit}`, whole / 2);
    }),
    // Whole tens, changing a 10-€ note when the tens are odd: 90 : 2.
    format((r) => {
      const whole = pick(r, WHOLE_TENS);
      return r() < 0.5 ? q(`${whole} ÷ 2 = □`, whole / 2) : q(`Half of ${whole} = □`, whole / 2);
    }),
    // Rechenpäckchen with mixed tens: 38 : 2, 52 : 2, 56 : 2, and 64 € with money.
    format((r) => {
      const whole = pick(r, MIXED_EVEN);
      const shown = pick(r, [
        `${whole} ÷ 2 = □`,
        `Half of ${whole} = □`,
        `Half of ${whole} € = □ €`,
      ]);
      return q(shown, whole / 2);
    }, 'medium'),
    // "Die Hälfte einer Zahl ist 15. Wie heißt die Zahl?"
    format((r) => {
      const half = r() < 0.5 ? pick(r, [5, 10, 15, 20, 25, 30, 35, 40, 45, 50]) : int(r, 6, 49);
      return r() < 0.5 ? q(`Half of □ = ${half}`, 2 * half) : q(`□ ÷ 2 = ${half}`, 2 * half);
    }, 'medium'),
    // Two steps: 46 : 2 = 40 : 2 + 6 : 2.
    format((r) => {
      const whole = pick(r, MIXED_EVEN);
      const tens = whole - (whole % 10);
      const ones = whole % 10;
      return pick(r, [
        q(`${whole} ÷ 2 = ${tens} ÷ 2 + □`, ones / 2),
        q(`${whole} ÷ 2 = □ + ${ones / 2}`, tens / 2),
        q(`${whole} ÷ 2 = □ ÷ 2 + ${ones} ÷ 2`, tens),
        q(`${whole} ÷ 2 = ${tens} ÷ 2 + □ ÷ 2`, ones),
      ]);
    }, 'medium'),
    // Half of a measure: half of 1 kg, half of 60 dag, half of 1 h.
    format((r) => {
      if (r() < 0.3) return pick(r, HALF_OF_ONE);
      const unit = pick(r, ['dag', 'cm', 'l', 'kg', 'm']);
      const whole = pick(
        r,
        EVEN_TO_100.filter((n) => n > 20),
      );
      return q(`Half of ${whole} ${unit} = □ ${unit}`, whole / 2);
    }, 'medium'),
    // Halving undoes doubling: 2 · □ = 86, as far as page 152 doubles (ones up to 4).
    format((r) => {
      const half = pick(r, SPLIT_DOUBLES);
      return r() < 0.5 ? q(`2 × □ = ${2 * half}`, half) : q(`${2 * half} = 2 × □`, half);
    }, 'hard'),
  ],
};

// ——— Malreihen von 6 und 8 (pages 157–161) ———

const KEYS = [1, 2, 5, 10];

/**
 * The formats of a new times table, the way pages 157–160 teach it: key facts and their
 * neighbours, the double of the half table (6 = 2 · 3, 8 = 2 · 4), swap and reverse facts,
 * sharing, the number line and the cube rods.
 */
function tableFormats(table: 6 | 8, page: number): { facts: Format[]; more: Format[] } {
  const half = table / 2;
  const facts: Format[] = [
    // Löse die Malreihe: 7 · 6.
    format((r) => {
      const n = factor(r);
      return q(`${n} × ${table} = □`, n * table);
    }),
    // The Tauschaufgabe: 6 · 7.
    format((r) => {
      const n = factor(r, 1);
      return q(`${table} × ${n} = □`, n * table);
    }),
    // "24 = ___ · 6" and its swap.
    format((r) => {
      const n = factor(r, 1);
      const product = n * table;
      return pick(r, [
        q(`□ × ${table} = ${product}`, n),
        q(`${product} = □ × ${table}`, n),
        q(`${product} = ${table} × □`, n),
      ]);
    }, 'medium'),
  ];
  const more: Format[] = [
    // Nachbaraufgaben from a key fact: 6 · 6 = 5 · 6 + 6, 8 · 6 = 10 · 6 − 12.
    format((r) => {
      const key = pick(r, [2, 5, 10]);
      const n = key + pick(r, [-2, -1, 1, 2]);
      if (n < 1 || n > 10 || KEYS.includes(n)) return null;
      const keyProduct = key * table;
      const gap = Math.abs(n - key) * table;
      if (n > key)
        return plusFits(page, keyProduct, gap)
          ? q(`${n} × ${table} = ${key} × ${table} + □`, gap)
          : null;
      return minusFits(page, keyProduct, gap)
        ? q(`${n} × ${table} = ${key} × ${table} − □`, gap)
        : null;
    }),
    // One row more or less than the key fact: 6 · 6 = □ + 6.
    format((r) => {
      const key = pick(r, KEYS);
      const up = r() < 0.5;
      const n = up ? key + 1 : key - 1;
      if (n < 1 || n > 10 || KEYS.includes(n)) return null;
      const keyProduct = key * table;
      return up
        ? plusFits(page, keyProduct, table)
          ? q(`${n} × ${table} = □ + ${table}`, keyProduct)
          : null
        : minusFits(page, keyProduct, table)
          ? q(`${n} × ${table} = □ − ${table}`, keyProduct)
          : null;
    }, 'medium'),
    // Verdopple die Malreihe von 3 (4): 8 · 6 = 2 · 24.
    format((r) => {
      const n = int(r, 2, 10);
      return q(`${n} × ${table} = 2 × □`, n * half);
    }, 'medium'),
    // Every second result of the half table: 4 · 6 = 8 · 3, 6 · 4 = 3 · 8.
    format((r) => {
      const n = int(r, 2, 5);
      return r() < 0.5
        ? q(`${n} × ${table} = □ × ${half}`, 2 * n)
        : q(`${2 * n} × ${half} = □ × ${table}`, n);
    }, 'medium'),
    // Teilen: the beetles' (spiders') legs back to animals, 42 : 6.
    format((r) => {
      const n = factor(r, 1);
      return q(`${n * table} ÷ ${table} = □`, n);
    }),
    // How many legs for □ : 6 = 4 beetles.
    format((r) => {
      const n = factor(r, 1);
      return q(`□ ÷ ${table} = ${n}`, n * table);
    }, 'hard'),
    // The number line in jumps of 6 (8), forwards and back.
    format((r) => {
      const up = r() < 0.65;
      const first = (up ? int(r, 0, 7) : int(r, 3, 10)) * table;
      const step = up ? table : -table;
      const text = row(r, first, step);
      return q(text, rowAnswer(text, first, step));
    }),
    // Cube rods as on pages 158 and 160: 2 · 6 + 1 · 6, 5 · 6 + 1 · 6, 5 · 6 + 2 · 6.
    format((r) => {
      const [blue, green] = pick(r, [
        [2, 1],
        [5, 1],
        [5, 2],
      ] as const);
      const a = blue * table;
      const b = green * table;
      if (!plusFits(page, a, b)) return null;
      return r() < 0.5
        ? q(`${blue} × ${table} + ${green} × ${table} = □`, a + b)
        : q(`${blue} × ${table} + ${green} × ${table} = □ × ${table}`, blue + green);
    }, 'hard'),
  ];
  return { facts, more };
}

const six = tableFormats(6, 157);
const eight = tableFormats(8, 159);

/** Results the 6 and 4 tables share: 12, 24, 36. */
const SIX_AND_FOUR = [
  [2, 3],
  [4, 6],
  [6, 9],
] as const;
/** Results the 6 and 8 tables share: 24 and 48. */
const SIX_AND_EIGHT = [
  [4, 3],
  [8, 6],
] as const;

const timesSix: LessonPlan = {
  distinct: 150,
  // Page 158 already shares by 6: 18 : 6 = 3 and the beetles' legs.
  knowledge: (k) => ({ ...k, divisors: [...k.divisors, 6] }),
  formats: [
    ...six.facts,
    ...six.more,
    // Gemeinsame Ergebniszahlen der Malreihen von 6 und 4: 4 · 6 = 6 · 4.
    format((r) => {
      const [sixes, fours] = pick(r, SIX_AND_FOUR);
      return r() < 0.5 ? q(`${sixes} × 6 = □ × 4`, fours) : q(`${fours} × 4 = □ × 6`, sixes);
    }, 'hard'),
  ],
};

/** A product in a table the class knows by page 160, as `P = □ × f` (40 matches in groups). */
const FACTOR_TABLES = [2, 3, 4, 5, 6, 8, 10];

const timesEight: LessonPlan = {
  distinct: 200,
  // Pages 160–161 share by 8: 56 : 8 = 7 and the spiders' legs.
  knowledge: (k) => ({ ...k, divisors: [...k.divisors, 8] }),
  formats: [
    ...eight.facts,
    ...eight.more,
    // The 6 table again, page 161: 18 bottles in 6-packs, 5 carriers of 8.
    format((r) => {
      const n = factor(r, 1);
      return pick(r, [q(`${n} × 6 = □`, 6 * n), q(`${6 * n} ÷ 6 = □`, n)]);
    }),
    // The 6 and 8 tables meet at 24 and 48.
    format((r) => {
      const [sixes, eights] = pick(r, SIX_AND_EIGHT);
      return r() < 0.5 ? q(`${sixes} × 6 = □ × 8`, eights) : q(`${eights} × 8 = □ × 6`, sixes);
    }, 'hard'),
    // Equal groups with nothing left over: 40 = □ · 5, 48 = 6 · □.
    format((r) => {
      const table = pick(r, [6, 8]);
      const product = int(r, 2, 10) * table;
      const by = pick(r, FACTOR_TABLES);
      const other = product / by;
      if (!Number.isInteger(other) || other > 10 || other < 2) return null;
      return r() < 0.5 ? q(`${product} = □ × ${by}`, other) : q(`${product} = ${by} × □`, other);
    }, 'medium'),
  ],
};

// ——— Kopfrechnen, Muster, Klecksaufgaben (pages 162–164) ———

const KOPF = 162;
/** The tables known by page 162, for products and sharing in stories and ink blots. */
const TABLES_162 = [2, 3, 4, 5, 6, 8, 10];

/** A two-digit sum the class can work out by page 162: no crossing, or a one-digit number across. */
function knownSum(random: Random): [number, number] | null {
  const a = int(random, 11, 89);
  const b = random() < 0.65 ? int(random, 11, 99 - a) : int(random, 2, 9);
  if (a + b > 99 || !plusFits(KOPF, a, b) || a % 10 === 0 || b % 10 === 0) return null;
  return [a, b];
}
/** A two-digit difference without crossing a ten (68 − 25), as pages 135–139 teach it. */
function knownDifference(random: Random): [number, number] | null {
  const a = int(random, 23, 99);
  const b = int(random, 11, a - 11);
  if (a % 10 === 0 || b % 10 === 0 || !minusFits(KOPF, a, b)) return null;
  return [a, b];
}
/** Hide one digit of a two-digit number: `2□` or `□3`, with the digit as the answer. */
function blot(random: Random, n: number): [string, number] {
  return random() < 0.5 ? [`${Math.floor(n / 10)}□`, n % 10] : [`□${n % 10}`, Math.floor(n / 10)];
}

const kopfrechnen: LessonPlan = {
  distinct: 1500,
  formats: [
    // Rückgeld: Mama pays 43 € with a 50-€ note.
    format((r) => {
      const note = pick(r, [10, 20, 50, 50, 100]);
      const price = int(r, note === 10 ? 2 : 11, note - 1);
      return price % 10 === 0 || !minusFits(KOPF, note, price)
        ? null
        : q(`${note} € − ${price} € = □ €`, note - price);
    }),
    // Übrig bleiben: 1 kg flour, 35 dag for the cake; and 1 m, 1 h the same way.
    format((r) => {
      const [whole, part, unit, wholeIn] = pick(r, [
        ['1 kg', int(r, 11, 89), 'dag', 100],
        ['1 m', int(r, 11, 89), 'cm', 100],
        ['1 h', pick(r, [10, 15, 20, 30, 40, 45, 50]), 'min', 60],
      ] as const);
      return q(`${whole} − ${part} ${unit} = □ ${unit}`, wholeIn - part);
    }),
    // Kürzer: Mama's trousers are 98 cm, Tom's are 35 cm shorter.
    format((r) => {
      const pair = knownDifference(r);
      const unit = pick(r, ['cm', 'cm', '€', 'kg', 'l']);
      return pair
        ? q(`${pair[0]} ${unit} − ${pair[1]} ${unit} = □ ${unit}`, pair[0] - pair[1])
        : null;
    }),
    // Older and more steps: 32 + 5 years, 17 + 12 steps.
    format((r) => {
      const pair = knownSum(r);
      return pair ? q(`${pair[0]} + ${pair[1]} = □`, pair[0] + pair[1]) : null;
    }),
    // "4-mal so alt", then "5 Jahre älter": 4 · 8 + 5.
    format((r) => {
      const table = pick(r, TABLES_162);
      const n = int(r, 2, 10);
      const product = n * table;
      const more = int(r, 1, 9);
      if (product < 10 || product + more > 99 || !plusFits(KOPF, product, more)) return null;
      return r() < 0.5
        ? q(`${n} × ${table} = □`, product)
        : q(`${n} × ${table} + ${more} = □`, product + more);
    }),
    // Für jeden gleich viele: 12 Jausenbrote for 4.
    format((r) => {
      const by = pick(r, [2, 3, 4, 5, 6, 8]);
      const each = int(r, 2, 10);
      const unit = pick(r, ['', '', ' €', ' kg', ' l']);
      return q(`${each * by}${unit} ÷ ${by} = □${unit}`, each);
    }, 'medium'),
    // Muster fortsetzen: 54, 58, 62, □, and down by tens or along a table.
    format((r) => {
      const up = r() < 0.7;
      const step = up ? int(r, 2, 10) : pick(r, [10, ...TABLES_162]);
      if (up) {
        const first = int(r, 1, 99 - 3 * step);
        const numbers = [0, 1, 2].map((i) => first + i * step);
        if (!numbers.every((n) => plusFits(KOPF, n, step))) return null;
        const text = row(r, first, step);
        return q(text, rowAnswer(text, first, step));
      }
      // Down only by whole tens (73, 63, 53) or back along a table (48, 42, 36).
      const first = step === 10 ? int(r, 40, 99) : int(r, 4, 10) * step;
      const text = row(r, first, -step);
      return q(text, rowAnswer(text, first, -step));
    }, 'medium'),
    // Welche Ziffer fehlt? 45 + 2□ = 68, 45 + 23 = 6□.
    format((r) => {
      const pair = knownSum(r);
      if (!pair || pair[1] < 10) return null;
      const [a, b] = pair;
      const sum = a + b;
      const where = int(r, 0, 2);
      if (where === 0) {
        const [hidden, digit] = blot(r, b);
        return q(`${a} + ${hidden} = ${sum}`, digit);
      }
      if (where === 1) {
        const [hidden, digit] = blot(r, a);
        return q(`${hidden} + ${b} = ${sum}`, digit);
      }
      const [hidden, digit] = blot(r, sum);
      return q(`${a} + ${b} = ${hidden}`, digit);
    }, 'medium'),
    // A blot in a take-away: 86 − 2□ = 63.
    format((r) => {
      const pair = knownDifference(r);
      if (!pair) return null;
      const [a, b] = pair;
      const where = int(r, 0, 2);
      if (where === 0) {
        const [hidden, digit] = blot(r, b);
        return q(`${a} − ${hidden} = ${a - b}`, digit);
      }
      if (where === 1) {
        const [hidden, digit] = blot(r, a);
        return q(`${hidden} − ${b} = ${a - b}`, digit);
      }
      // The difference may be one digit (47 − 41 = 6); only a two-digit one has a blot.
      if (a - b < 10) return null;
      const [hidden, digit] = blot(r, a - b);
      return q(`${a} − ${b} = ${hidden}`, digit);
    }, 'hard'),
    // A blot in a times or sharing fact: 8 · 4 = 3□, 6□ : 8 = 8.
    format((r) => {
      const table = pick(r, TABLES_162);
      const n = int(r, 2, 10);
      const product = n * table;
      if (product < 10 || product > 99) return null;
      const [hidden, digit] = blot(r, product);
      return r() < 0.5
        ? q(`${n} × ${table} = ${hidden}`, digit)
        : q(`${hidden} ÷ ${table} = ${n}`, digit);
    }, 'medium'),
    // Welche Zahl fehlt? 63 + □ = 71, □ ÷ 8 = 7, □ · 6 = 48.
    format((r) => {
      const kind = int(r, 0, 3);
      if (kind === 0) {
        const pair = knownSum(r);
        return pair ? q(`${pair[0]} + □ = ${pair[0] + pair[1]}`, pair[1]) : null;
      }
      if (kind === 1) {
        const pair = knownDifference(r);
        return pair ? q(`□ − ${pair[1]} = ${pair[0] - pair[1]}`, pair[0]) : null;
      }
      const table = pick(r, [3, 4, 5, 6, 8]);
      const n = int(r, 2, 10);
      return kind === 2 ? q(`□ ÷ ${table} = ${n}`, n * table) : q(`□ × ${table} = ${n * table}`, n);
    }, 'medium'),
    // 11 − □ = □ · 3, one blot at a time.
    format((r) => {
      const start = int(r, 10, 20);
      const by = pick(r, [2, 3, 4, 5]);
      const times = int(r, 1, Math.floor((start - 1) / by));
      const rest = start - times * by;
      return r() < 0.5
        ? q(`${start} − □ = ${times} × ${by}`, rest)
        : q(`${start} − ${rest} = □ × ${by}`, times);
    }, 'hard'),
  ],
};

// ——— Mathe-Check 8 (page 165) ———

const check: LessonPlan = {
  distinct: 400,
  formats: [
    // Double 42 € in two ways.
    doubling.formats[5]!,
    format((r) => {
      const n = pick(r, SPLIT_DOUBLES);
      return q(`2 × ${n} € = □ €`, 2 * n);
    }),
    // The odd house numbers from 41 on.
    format((r) => {
      const first = 2 * int(r, 0, 46) + 1;
      const text = row(r, first, 2);
      return q(text, rowAnswer(text, first, 2));
    }),
    // Halve 48 € with money.
    format((r) => {
      const whole = pick(r, MIXED_EVEN);
      return r() < 0.5
        ? q(`Half of ${whole} € = □ €`, whole / 2)
        : q(`${whole} ÷ 2 = □`, whole / 2);
    }),
    // Rechne: 7 · 6, 5 · 8.
    format((r) => {
      const table = pick(r, [6, 8]);
      const n = factor(r, 1);
      return q(`${n} × ${table} = □`, n * table);
    }),
    // 36 : 6, 48 : 8.
    format((r) => {
      const table = pick(r, [6, 8]);
      const n = factor(r, 1);
      return q(`${n * table} ÷ ${table} = □`, n);
    }),
    // ___ · 8 = 32.
    format((r) => {
      const table = pick(r, [6, 8]);
      const n = factor(r, 1);
      return q(`□ × ${table} = ${n * table}`, n);
    }, 'medium'),
    // The doubling link and the neighbour facts.
    six.more[2]!,
    eight.more[2]!,
    halving.formats[4]!,
  ],
};

export const chapter8: Readonly<Record<string, LessonPlan>> = {
  'zr2-151': doubling,
  'zr2-154': halving,
  'zr2-157': timesSix,
  'zr2-159': timesEight,
  'zr2-162': kopfrechnen,
  'zr2-165': check,
};
