import { format, int, pick, q, Random } from '../formats';
import type { StepPlans } from '../steps';
import { keyFactWays } from './chapter-08-steps';
import { chapter9 } from './chapter-09';

/** Chapter 9's practice levels: what each one asks, in book order (see ../steps.ts). */

/** Rounded to the nearest ten, a five rounds up: 45 ≈ 50. */
const rounded = (n: number) => Math.floor((n + 5) / 10) * 10;

/** A row of four with one gap, mostly the next one: `1, 8, 15, □`. */
function row(random: Random, first: number, step: number) {
  const numbers = [0, 1, 2, 3].map((i) => first + i * step);
  const gap = pick(random, [3, 3, 2, 1]);
  return q(numbers.map((n, i) => (i === gap ? '□' : String(n))).join(', '), numbers[gap]!);
}

// Minusrechnen mit Zehnerunterschreitung, pp. 166–167.
const [
  belowTen,
  zahra,
  belowTenMoney,
  minusNine,
  reiko,
  restAfterTen,
  whatWasTaken,
  whatWasThere,
  oneLessEach,
] = chapter9['zr2-166']!.formats;

// Gemischte Zehner mit Zehnerüberschreitung, pp. 168–169.
const [carry, carryWays, borrow, borrowWays, advantage, advantageWay, advantageGap, carryBlot] =
  chapter9['zr2-168']!.formats;

// Unterschied berechnen, pp. 170–171.
const [threeWays, unitWays, sameTens, closeAcross, wall, justBelow, furtherApart] =
  chapter9['zr2-170']!.formats;

// Malreihe von 9, pp. 174–175.
const [
  nineFacts,
  nineSwap,
  nineShare,
  nineLine,
  nineWhich,
  tenTrick,
  nineFromKey,
  nineFromNeighbour,
  nineFamilies,
] = chapter9['zr2-174']!.formats;

// Malreihe von 7, p. 176.
const [
  sevenFacts,
  sevenSwap,
  sevenSwapFact,
  weeks,
  sevenLine,
  weeksTimes,
  sevenFromNeighbour,
  sevenFromKey,
  sevenWhich,
] = chapter9['zr2-176']!.formats;

// Runden, pp. 177–178.
const [roundNumber, roundUnits, roundPrices, roundedPlus, roundedMinus, threePrices] =
  chapter9['zr2-177']!.formats;

// Mathe-Check 9, pp. 179–180.
const [
  checkBelowTen,
  checkReiko,
  ,
  checkBorrow,
  checkWells,
  checkTables,
  checkWhich,
  checkRound,
  checkRoundedPlus,
  checkWallTop,
  checkWallMiddle,
] = chapter9['zr2-180']!.formats;

export const chapter9Steps: StepPlans = {
  // ——— Minusrechnen mit Zehnerunterschreitung, pp. 166–167 ———
  // p. 166, intro and exercise 1: Zahra takes 43 − 7 down to the ten first, 43 − 3 − 4.
  'zr2-166-1': { distinct: 100, formats: [zahra!, restAfterTen!] },
  // p. 166, intro and exercise 2: 43 € − 7 € with coins, Leni's 64 − 5, 45 − 6, 37 − 8.
  'zr2-166-2': { distinct: 100, formats: [belowTen!, belowTenMoney!] },
  // p. 166, exercises 3–4: Rechenpäckchen 65 − 6, 64 − 5, and make your own to □ − □ = 19.
  'zr2-166-3': { distinct: 100, formats: [oneLessEach!, whatWasThere!, whatWasTaken!] },
  // p. 167, intro and exercises 1–3: Reiko's 43 − 9 as 43 − 10 + 1, immer minus 9, minus 8.
  'zr2-166-4': { distinct: 100, formats: [reiko!, minusNine!] },

  // ——— Gemischte Zehner mit Zehnerüberschreitung, pp. 168–169 ———
  // p. 168, intro and exercise 1: 24 + 18 instruments, four children's ways, 35 + 16 two ways.
  'zr2-168-1': { distinct: 100, formats: [carry!, carryWays!] },
  // p. 168, exercises 2–3: 57 + 15, 38 + 57 … and Welche Ziffer fehlt? 45 + 3□ = 82.
  'zr2-168-2': { distinct: 100, formats: [carry!, carryBlot!] },
  // p. 169, intro and exercises 1–2: 72 − 28 on the number line, four ways; 95 − 36, 63 − 25.
  'zr2-168-3': { distinct: 100, formats: [borrow!, borrowWays!] },
  // p. 169, exercise 3: Hier gibt es einen Rechenvorteil! 67 − 39 as 67 − 40 + 1.
  'zr2-168-4': { distinct: 100, formats: [advantage!, advantageWay!, advantageGap!] },

  // ——— Unterschied berechnen, pp. 170–171 ———
  // p. 170, intro and exercise 1: 49 cm and 52 cm in three ways, Opa 75 and Oma 69 years.
  'zr2-170-1': { distinct: 100, formats: [threeWays!] },
  // p. 170, exercises 2–3: Severin 42 kg and Reiko 33 kg, scooters for 52 € and 84 €.
  'zr2-170-2': { distinct: 100, formats: [unitWays!, furtherApart!] },
  // p. 171, intro and exercise 1: 79 − 76, the tens are the same, so look at the ones.
  'zr2-170-3': { distinct: 100, formats: [sameTens!] },
  // p. 171, tip and exercises 2–3: 82 − 79, close across a ten; 31 − □ = 3.
  'zr2-170-4': { distinct: 100, formats: [closeAcross!, justBelow!] },
  // p. 171, exercise 4: Rechenmauern, 84 on top of 82 and the missing brick.
  'zr2-170-5': { distinct: 100, formats: [wall!] },

  // ——— Malreihe von 9, pp. 174–175 ———
  // p. 174, intro: the skittles, Schlüsselaufgaben 1, 2, 5 and 10 · 9, and the facts between.
  'zr2-174-1': { distinct: 30, formats: [nineFacts!, nineFromKey!, nineFromNeighbour!] },
  // p. 174, exercises 1–2: the results on the number line, the Tauschaufgabe, sharing by 9.
  'zr2-174-2': { distinct: 50, formats: [nineLine!, nineSwap!, nineShare!] },
  // p. 175, intro: compare the 10 and 9 tables, the difference is the number of rows.
  'zr2-174-3': { distinct: 30, formats: [nineFacts!, tenTrick!] },
  // p. 175, exercises 1–3: the table on the hundred square, fill the table, 3 numbers that
  // make a times and a sharing fact with 9.
  'zr2-174-4': { distinct: 30, formats: [nineWhich!, nineFamilies!] },

  // ——— Malreihe von 7, p. 176 ———
  // p. 176, intro: the calendar page, the dates of one weekday, 1 to 4 weeks in days.
  'zr2-176-1': {
    distinct: 50,
    formats: [
      weeks!,
      weeksTimes!,
      // The same weekday one week later: 1, 8, 15, 22 on the calendar page.
      format((r) => row(r, int(r, 1, 10), 7)),
      // 2 weeks and 3 days, like Familie Lenz's holiday on page 162.
      format((r) => {
        const w = int(r, 1, 5);
        const days = int(r, 1, 6);
        return q(`${w} × 7 + ${days} = □`, 7 * w + days);
      }),
    ],
  },
  // p. 176, exercise 1: bei der Malreihe von 7 hilft die Tauschaufgabe; 7 · 7 from its neighbours.
  'zr2-176-2': { distinct: 30, formats: [sevenSwap!, sevenSwapFact!, sevenFromNeighbour!] },
  // p. 176, exercise 2: the results of the 7 table on the number line.
  'zr2-176-3': { distinct: 40, formats: [sevenLine!, sevenFacts!] },
  // p. 176, exercises 3–4: solve the Schlüsselaufgabe first, then the facts around it.
  'zr2-176-4': { distinct: 30, formats: [sevenFromKey!, keyFactWays(7, 176), sevenWhich!] },

  // ——— Runden von Zahlen, pp. 177–178 ———
  // p. 177, intro and exercise 1: 21 is nearer 20, 25 becomes 30; round 12, 37, 86.
  'zr2-177-1': { distinct: 60, formats: [roundNumber!] },
  // p. 177, exercise 2: round the toy prices and add them, about how much?
  'zr2-177-2': { distinct: 100, formats: [roundUnits!, roundPrices!] },
  // p. 178, exercises 1–2: which rounded numbers fit 61 + 32 and 81 − 69?
  'zr2-177-3': { distinct: 100, formats: [roundedPlus!, roundedMinus!] },
  // p. 178, exercises 3–4: are 70 € enough for 59 €, 7 € and 19 €? Tasks that round to 50 − 20.
  'zr2-177-4': {
    distinct: 100,
    formats: [
      threePrices!,
      // An exact sum or difference whose result rounds like the rounded numbers: 52 − 19 ≈ 30.
      format((r) => {
        const minus = r() < 0.5;
        const a = int(r, 11, 89);
        const b = int(r, 11, minus ? a - 5 : 99 - a);
        if (a % 10 === 0 || b % 10 === 0 || b < 11) return null;
        const exact = minus ? a - b : a + b;
        const estimate = minus ? rounded(a) - rounded(b) : rounded(a) + rounded(b);
        if (rounded(exact) !== estimate || estimate <= 0 || estimate > 100) return null;
        return q(`${a} ${minus ? '−' : '+'} ${b} ≈ □`, estimate);
      }),
    ],
  },

  // ——— Mathe-Check 9, pp. 179–180 ———
  // p. 179, Rechenmauern: where to start, fill the bricks, try it out.
  'zr2-180-1': { distinct: 100, formats: [checkWallTop!, checkWallMiddle!] },
  // p. 180, exercise 1: Rechne! 45 − 9, 51 − 6, 72 − 8.
  'zr2-180-2': { distinct: 100, formats: [checkBelowTen!, checkReiko!] },
  // p. 180, exercises 2–3: 61 − 45 on the number line; wells 53 m and 24 m deep.
  'zr2-180-3': { distinct: 100, formats: [checkBorrow!, checkWells!] },
  // p. 180, exercise 6: the post-its and the drawers, 4 · 9 and 7 · 7.
  'zr2-180-4': { distinct: 40, formats: [checkTables!, checkWhich!] },
  // p. 180, exercises 7–8: round 21, 37, 12, 86; which task fits 40 + 50?
  'zr2-180-5': { distinct: 60, formats: [checkRound!, checkRoundedPlus!] },
};
