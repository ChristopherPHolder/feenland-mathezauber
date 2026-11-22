import { format, int, LessonPlan, pick, q, Random } from '../formats';
import { Knowledge, knowledgeAt } from '../knowledge';

/**
 * Chapter 3, pages 42–68: the 10 times table, two-digit numbers as tens and ones, the
 * Hunderterfeld, tens plus ones and back to the whole ten, the 5 times table, and lengths in
 * m, dm and cm. Nothing crosses a ten in two-digit numbers yet; 25 + 4 comes in chapter 4.
 */

/** A row of numbers with the gap at `gap`: 30, 40, □, 60. */
function row(numbers: readonly number[], gap: number): string {
  return numbers.map((n, i) => (i === gap ? '□' : String(n))).join(', ');
}

/** Four numbers from `first` in steps of `step`, one of them missing. */
function pattern(random: Random, first: number, step: number, gaps = [0, 1, 2, 3]) {
  const numbers = [0, 1, 2, 3].map((i) => first + i * step);
  const gap = pick(random, gaps);
  return q(row(numbers, gap), numbers[gap]!);
}

/** A two-digit number that is not a whole ten: 11 … 99. */
function mixed(random: Random, min = 11): number {
  for (;;) {
    const n = int(random, min, 99);
    if (n % 10) return n;
  }
}

// ---------------------------------------------------------------------------------------------
// The Hunderterfeld: 1 to 100 in rows of ten. One to the right is one more, one down is ten more.
// A step never wraps a row: right of 40 is the edge, not 41.

type Move = 1 | -1 | 10 | -10;

/** Where `move` takes `n` in the Hunderterfeld, or null at an edge. */
function step(n: number, move: Move): number | null {
  const column = (n - 1) % 10;
  if (move === 1) return column < 9 ? n + 1 : null;
  if (move === -1) return column > 0 ? n - 1 : null;
  const next = n + move;
  return next >= 1 && next <= 100 ? next : null;
}

const sign = (move: Move) => (move > 0 ? `+ ${move}` : `− ${-move}`);

/** A walk through the Hunderterfeld, written as a chain: 32 + 1 + 1 + 1 + 10 = □. */
function walk(random: Random, moves: number): ReturnType<typeof q> | null {
  for (let attempt = 0; attempt < 50; attempt++) {
    const start = int(random, 11, 100);
    let at: number | null = start;
    const path: Move[] = [];
    while (at !== null && path.length < moves) {
      const move = pick(random, [1, -1, 10, -10] as const);
      // Going straight back is no puzzle.
      if (path.at(-1) === -move) continue;
      const next = step(at, move);
      at = next === null || next < 10 ? null : next;
      path.push(move);
    }
    if (at !== null) return q(`${start} ${path.map(sign).join(' ')} = □`, at);
  }
  return null;
}

/**
 * Pages 46–48 and the Kopfnüsse on page 67 move one Einer or one Zehner at a time in the
 * Hunderterfeld (Vorgänger, Nachfolger, Ausschnitte, the Schatzkarte), before the general
 * two-digit sums of chapter 4. These lessons allow those sums; their formats only ever add or
 * take away 1 or 10.
 */
const hundredSquare = (known: Knowledge): Knowledge => ({
  ...known,
  plus: [...known.plus, 'mixed+ones', 'toNextTen', 'mixed+tens'],
  minus: [...known.minus, 'mixed−ones', 'tens−ones', 'mixed−tens'],
});

// ---------------------------------------------------------------------------------------------
// Pages 42–44: the 10 times table, with 10 € notes, and the Sachprobleme.

const timesTen = format((r) => {
  const n = int(r, 1, 10);
  return q(`${n} × 10 = □`, n * 10);
});
const missingTen = format((r) => {
  const n = int(r, 1, 10);
  return q(`□ × 10 = ${n * 10}`, n);
});

const tableOfTen: LessonPlan = {
  distinct: 220,
  formats: [
    timesTen,
    missingTen,
    // 10 € notes: 6 × 10 € and how many notes make 40 €.
    format((r) => {
      const n = int(r, 1, 10);
      return r() < 0.5 ? q(`${n} × 10 € = □ €`, n * 10) : q(`□ × 10 € = ${n * 10} €`, n);
    }),
    // Reiko adds, Severin multiplies.
    format((r) => {
      const n = int(r, 2, 6);
      const tens = Array.from({ length: n }, () => '10').join(' + ');
      return r() < 0.5 ? q(`${tens} = □ × 10`, n) : q(`${tens} = □`, n * 10);
    }),
    // The results of the 10 table on the number line.
    format((r) => {
      const up = r() < 0.6;
      const first = up ? int(r, 0, 7) * 10 : int(r, 3, 10) * 10;
      return pattern(r, first, up ? 10 : -10, [1, 2, 3, 3]);
    }),
    format((r) => {
      const n = int(r, 1, 10);
      return q(`10 × ${n} = □`, n * 10);
    }, 'medium'),
    format((r) => {
      const n = int(r, 1, 10);
      return q(`${n * 10} = □ × 10`, n);
    }, 'medium'),
    // One more ten, one ten less.
    format((r) => {
      const n = int(r, 2, 9);
      return r() < 0.5 ? q(`${n} × 10 + 10 = □ × 10`, n + 1) : q(`${n} × 10 − 10 = □`, n * 10 - 10);
    }, 'medium'),
    // The fact between two others.
    format((r) => {
      const n = int(r, 1, 8);
      return q(`${n} × 10 < □ × 10 < ${n + 2} × 10`, n + 1);
    }, 'hard'),
    // Page 44: 8 boxes of 2 glasses, 9 Doppelpackungen.
    format((r) => {
      const n = int(r, 2, 10);
      return q(`${n} × 2 = □`, n * 2);
    }),
    // Page 44: 70 − 30 and 50 € + 20 €.
    format((r) => {
      const a = int(r, 2, 9);
      const b = int(r, 1, a - 1);
      const unit = r() < 0.5 ? ' €' : '';
      return r() < 0.5
        ? q(`${a * 10}${unit} − ${b * 10}${unit} = □${unit}`, (a - b) * 10)
        : q(`${(a - b) * 10}${unit} + ${b * 10}${unit} = □${unit}`, a * 10);
    }),
  ],
};

// ---------------------------------------------------------------------------------------------
// Pages 45–46: tens and ones, the number line, Einernachbarn.

const tensOnes = format((r) => {
  const n = int(r, 11, 99);
  return q(`${Math.floor(n / 10)} T ${n % 10} O = □`, n);
});
const tensPlusOnes = format((r) => {
  const tens = int(r, 2, 9) * 10;
  const ones = int(r, 1, 9);
  return q(`${tens} + ${ones} = □`, tens + ones);
});
const between = format((r) => {
  const n = int(r, 12, 99);
  return q(`${n - 1} < □ < ${n + 1}`, n);
});

const tensAndOnes: LessonPlan = {
  distinct: 600,
  formats: [
    tensOnes,
    format((r) => {
      const n = mixed(r);
      return q(`${n} = □ T ${n % 10} O`, Math.floor(n / 10));
    }),
    tensPlusOnes,
    between,
    // Einernachbarn in a row: □, 41, 42, 43 or 65, 66, 67, □.
    format((r) => {
      const up = r() < 0.6;
      const first = up ? int(r, 11, 96) : int(r, 14, 99);
      return pattern(r, first, up ? 1 : -1, [0, 3, 3]);
    }),
    format((r) => {
      const n = mixed(r);
      return q(`${n} = ${Math.floor(n / 10)} T □ O`, n % 10);
    }, 'medium'),
    // Zahlendreher: 58 and 85 have the same digits.
    format((r) => {
      const a = int(r, 1, 9);
      const b = int(r, 1, 9);
      return a === b ? null : q(`□ T ${a} O = ${b * 10 + a}`, b);
    }, 'medium'),
    // The tens and the ones put back together: 5 T 3 O = 50 + □.
    format((r) => {
      const n = mixed(r, 21);
      const tens = n - (n % 10);
      return r() < 0.5
        ? q(`${tens / 10} T ${n % 10} O = ${tens} + □`, n % 10)
        : q(`${tens / 10} T ${n % 10} O = □ + ${n % 10}`, tens);
    }, 'hard'),
  ],
};

// ---------------------------------------------------------------------------------------------
// Pages 47–48: the Hunderterfeld, Vorgänger and Nachfolger, Ausschnitte.

/** One step in the Hunderterfeld: 47 + 1, 47 − 1, 47 + 10, 47 − 10. */
function oneStep(moves: readonly Move[]) {
  return format((r) => {
    const move = pick(r, moves);
    const n = int(r, 11, 100);
    const to = step(n, move);
    return to === null || to < 10 ? null : q(`${n} ${sign(move)} = □`, to);
  });
}

const neighbours = oneStep([1, -1]);
const rowsAboveBelow = oneStep([10, -10]);

const hundredSquareLesson: LessonPlan = {
  distinct: 1200,
  knowledge: hundredSquare,
  formats: [
    neighbours,
    rowsAboveBelow,
    // A row of the Hunderterfeld: 45, 46, 47, □.
    format((r) => {
      const up = r() < 0.6;
      return pattern(r, up ? int(r, 11, 97) : int(r, 14, 100), up ? 1 : -1);
    }),
    // A column: 8, 18, 28, □ or □, 62, 52, 42.
    format((r) => {
      const up = r() < 0.6;
      return pattern(r, up ? int(r, 1, 70) : int(r, 31, 100), up ? 10 : -10);
    }),
    between,
    // The number with 4 Zehner in the second column.
    tensOnes,
    // Where did it start? □ + 10 = 58, □ − 1 = 57.
    format((r) => {
      const move = pick(r, [1, -1, 10, -10] as const);
      const n = int(r, 11, 100);
      const to = step(n, move);
      return to === null || to < 10 ? null : q(`□ ${sign(move)} = ${to}`, n);
    }, 'medium'),
    // Two steps in an Ausschnitt: 62 + 10 + 1.
    format((r) => walk(r, 2), 'medium'),
    format((r) => walk(r, 3), 'hard'),
  ],
};

// ---------------------------------------------------------------------------------------------
// Pages 49–50: tens plus ones, the Tauschaufgabe, back to the whole ten.

const swapTensOnes = format((r) => {
  const tens = int(r, 2, 9) * 10;
  const ones = int(r, 1, 9);
  return q(`${ones} + ${tens} = □`, tens + ones);
});
const onesMissing = format((r) => {
  const tens = int(r, 2, 9) * 10;
  const ones = int(r, 1, 9);
  return q(`${tens} + □ = ${tens + ones}`, ones);
});
const backToTen = format((r) => {
  const n = mixed(r);
  return q(`${n} − ${n % 10} = □`, n - (n % 10));
});

const plusMinusTo100: LessonPlan = {
  distinct: 900,
  // The lesson covers both pages: page 50 takes the ones away back to the whole ten.
  knowledge: () => knowledgeAt(50),
  formats: [
    tensPlusOnes,
    swapTensOnes,
    onesMissing,
    backToTen,
    // Rechne weg oder ergänze: 65 − □ = 60.
    format((r) => {
      const n = mixed(r);
      return q(`${n} − □ = ${n - (n % 10)}`, n % 10);
    }),
    // Samir pays 83 € with 10 € notes and 1 € coins.
    format((r) => {
      const n = mixed(r, 21);
      const notes = Math.floor(n / 10);
      return r() < 0.6
        ? q(`${notes} × 10 € + ${n % 10} € = □ €`, n)
        : q(`□ × 10 € + ${n % 10} € = ${n} €`, notes);
    }, 'medium'),
    // What was there before: □ + 6 = 46, □ − 5 = 60.
    format((r) => {
      const n = mixed(r, 21);
      const ones = n % 10;
      return r() < 0.5 ? q(`□ + ${ones} = ${n}`, n - ones) : q(`□ − ${ones} = ${n - ones}`, n);
    }, 'medium'),
    // Down to the ones: 46 − 40.
    format((r) => {
      const n = mixed(r, 21);
      return q(`${n} − ${n - (n % 10)} = □`, n % 10);
    }, 'medium'),
    // Chains: 47 − 7 + 5, 87 − 7 + □ = 84, 50 + 6 − □ = 50.
    format((r) => {
      const n = mixed(r, 21);
      const ten = n - (n % 10);
      const more = int(r, 1, 9);
      const kind = int(r, 0, 2);
      if (kind === 0) return q(`${n} − ${n % 10} + ${more} = □`, ten + more);
      if (kind === 1) return q(`${n} − ${n % 10} + □ = ${ten + more}`, more);
      return q(`${ten} + ${n % 10} − □ = ${ten}`, n % 10);
    }, 'medium'),
    // Rechenpäckchen: 12, 23, 34, □ and 99, 77, 55, □.
    format((r) => {
      const step = pick(r, [11, 22, -11, -22]);
      const first = step > 0 ? int(r, 1, 99 - 3 * step) : int(r, -3 * step + 1, 99);
      return pattern(r, first, step, [2, 3, 3]);
    }, 'hard'),
  ],
};

// ---------------------------------------------------------------------------------------------
// Page 60: the 5 times table with hands and jumps on the number line.

const timesFive = format((r) => {
  const n = int(r, 1, 10);
  return q(`${n} × 5 = □`, n * 5);
});
const missingFive = format((r) => {
  const n = int(r, 0, 10);
  return q(`□ × 5 = ${n * 5}`, n);
});
const fiveEuro = format((r) => {
  const n = int(r, 2, 10);
  return r() < 0.5 ? q(`${n} × 5 € = □ €`, n * 5) : q(`□ × 5 € = ${n * 5} €`, n);
});

const tableOfFive: LessonPlan = {
  distinct: 140,
  formats: [
    timesFive,
    missingFive,
    fiveEuro,
    // Jumps of 5 on the number line.
    format((r) => {
      const up = r() < 0.6;
      const first = up ? int(r, 0, 7) * 5 : int(r, 3, 10) * 5;
      return pattern(r, first, up ? 5 : -5);
    }),
    // Counting hands: 5 + 5 + 5 = □ × 5.
    format((r) => {
      const n = int(r, 2, 5);
      const fives = Array.from({ length: n }, () => '5').join(' + ');
      return r() < 0.5 ? q(`${fives} = □ × 5`, n) : q(`${fives} = □`, n * 5);
    }),
    // The 2 and 10 tables still count.
    format((r) => {
      const n = int(r, 2, 10);
      return r() < 0.5 ? q(`${n} × 2 = □`, n * 2) : q(`${n} × 10 = □`, n * 10);
    }),
    format((r) => {
      const n = int(r, 1, 10);
      return q(`5 × ${n} = □`, n * 5);
    }, 'medium'),
    format((r) => {
      const n = int(r, 1, 10);
      return q(`${n * 5} = □ × 5`, n);
    }, 'medium'),
    // Results in the 2, 5 and 10 tables: 6 × 5 = 3 × 10.
    format((r) => {
      const tens = int(r, 1, 5);
      const kind = int(r, 0, 2);
      if (kind === 0) return q(`□ × 5 = ${tens} × 10`, tens * 2);
      if (kind === 1) return q(`□ × 10 = ${tens * 2} × 5`, tens);
      return tens > 2 ? null : q(`□ × 5 = ${tens * 5} × 2`, tens * 2);
    }, 'medium'),
    // One hand more or less, where the sum stays easy: 4 × 5 + 5, 7 × 5 − 5.
    format((r) => {
      const n = pick(r, [2, 4, 6, 8]);
      return r() < 0.5 ? q(`${n} × 5 + 5 = □ × 5`, n + 1) : q(`${n + 1} × 5 − 5 = □ × 5`, n);
    }, 'hard'),
  ],
};

// ---------------------------------------------------------------------------------------------
// Pages 61–66: m, dm and cm. 1 m = 100 cm, 1 dm = 10 cm, nothing longer than a metre.

const metreFacts = format((r) =>
  pick(r, [
    q('1 m = □ cm', 100),
    q('1 m = □ dm', 10),
    q('1 dm = □ cm', 10),
    q('□ cm = 1 m', 100),
    q('□ dm = 1 m', 10),
    q('□ cm = 1 dm', 10),
  ]),
);
const dmToCm = format((r) => {
  const d = int(r, 2, 9);
  return r() < 0.5 ? q(`${d} dm = □ cm`, d * 10) : q(`${d * 10} cm = □ dm`, d);
});
const dmAndCm = format((r) => {
  const d = int(r, 1, 9);
  const c = int(r, 1, 9);
  return q(`${d} dm ${c} cm = □ cm`, d * 10 + c);
});
const toMetre = format((r) => {
  const part = int(r, 1, 9) * 10;
  const kind = int(r, 0, 3);
  if (kind === 0) return q(`${part} cm + □ cm = 1 m`, 100 - part);
  if (kind === 1) return q(`1 m = ${part} cm + □ cm`, 100 - part);
  if (kind === 2) return q(`1 m − ${part} cm = □ cm`, 100 - part);
  return q(`□ cm + ${part} cm = 1 m`, 100 - part);
});
const betweenUnits = format((r) => {
  const d = int(r, 1, 9);
  if (r() < 0.5) {
    // 75 cm < □ dm < 85 cm
    const low = d * 10 - int(r, 1, 9);
    const high = d * 10 + int(r, 1, 9);
    return high >= 100 ? null : q(`${low} cm < □ dm < ${high} cm`, d);
  }
  // 3 dm < □ cm < 32 cm
  return q(`${d} dm < □ cm < ${d * 10 + 2} cm`, d * 10 + 1);
}, 'hard');

const lengths: LessonPlan = {
  distinct: 700,
  formats: [
    metreFacts,
    dmToCm,
    dmAndCm,
    toMetre,
    // Lengthen a line to 1 dm.
    format((r) => {
      const c = int(r, 1, 9);
      return q(`${c} cm + □ cm = 1 dm`, 10 - c);
    }),
    // Two measured Strecken together, or the difference.
    format((r) => {
      const a = int(r, 2, 13);
      const b = int(r, 1, Math.min(13, 20 - a));
      return r() < 0.7
        ? q(`${a} cm + ${b} cm = □ cm`, a + b)
        : a === b
          ? null
          : q(`${Math.max(a, b)} cm − ${Math.min(a, b)} cm = □ cm`, Math.abs(a - b));
    }),
    // Back to cm and dm: 28 cm = □ dm 8 cm.
    format((r) => {
      const d = int(r, 1, 9);
      const c = int(r, 1, 9);
      return r() < 0.5
        ? q(`${d * 10 + c} cm = □ dm ${c} cm`, d)
        : q(`${d * 10 + c} cm = ${d} dm □ cm`, c);
    }, 'medium'),
    // Leni's scarf: 30 cm + 20 cm + 40 cm + 5 cm.
    format((r) => {
      const a = int(r, 1, 5);
      const b = int(r, 1, 8 - a);
      const c = int(r, 1, 9 - a - b);
      const d = int(r, 1, 9);
      return q(`${a * 10} cm + ${b * 10} cm + ${c * 10} cm + ${d} cm = □ cm`, (a + b + c) * 10 + d);
    }, 'medium'),
    // The 10 cm ruler fits 10 times on the Meterstab.
    format((r) => {
      const n = int(r, 2, 10);
      return n === 10
        ? q('□ × 10 cm = 1 m', 10)
        : r() < 0.5
          ? q(`□ × 10 cm = ${n * 10} cm`, n)
          : q(`${n} × 10 cm = □ cm`, n * 10);
    }, 'medium'),
    // Metres in dm: 4 dm + □ dm = 1 m.
    format((r) => {
      const d = int(r, 1, 9);
      return q(`${d} dm + □ dm = 1 m`, 10 - d);
    }, 'medium'),
    betweenUnits,
  ],
};

// ---------------------------------------------------------------------------------------------
// Pages 67–68: Kopfnüsse in the Hunderterfeld and Mathe-Check 3.

const check: LessonPlan = {
  distinct: 1000,
  knowledge: hundredSquare,
  formats: [
    timesFive,
    timesTen,
    tensOnes,
    swapTensOnes,
    backToTen,
    onesMissing,
    dmToCm,
    rowsAboveBelow,
    // The cinema: 10 children at 5 € each.
    fiveEuro,
    missingFive,
    toMetre,
    dmAndCm,
    // 3 rows above 74, 4 rows below 47.
    format((r) => {
      const rows = int(r, 2, 4);
      const down = r() < 0.5;
      const n = down ? int(r, 11, 100 - rows * 10) : int(r, rows * 10 + 10, 100);
      const steps = Array.from({ length: rows }, () => (down ? '+ 10' : '− 10')).join(' ');
      return q(`${n} ${steps} = □`, down ? n + rows * 10 : n - rows * 10);
    }, 'medium'),
    // 9 cm, 1 dm, 1 m: 35 cm < □ dm < 45 cm.
    betweenUnits,
    // The Schatzkarte: 32 → → → ↓.
    format((r) => walk(r, int(r, 3, 4)), 'hard'),
  ],
};

export const chapter3: Readonly<Record<string, LessonPlan>> = {
  'zr2-42': tableOfTen,
  'zr2-45': tensAndOnes,
  'zr2-47': hundredSquareLesson,
  'zr2-49': plusMinusTo100,
  'zr2-60': tableOfFive,
  'zr2-61': lengths,
  'zr2-68': check,
};
