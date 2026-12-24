import { format, int, pick, q } from '../formats';
import { knowledgeAt, plusKind } from '../knowledge';
import type { StepPlans } from '../steps';
import { check, money, threeTable, time, timesAndSharing } from './chapter-06';

/** Chapter 6's practice levels: what each one asks, in book order (see ../steps.ts). */

// Geld, pp. 117–119.
const [centsToEuro, purseSum, purseToEuro, coinTimes, euros, longPurseToEuro] = money.formats;

/** Notes and euro coins as in Leni's and Selim's purses: a 50 € note down to 1 € coins. */
const EURO_MONEY = [50, 20, 10, 10, 5, 2, 2, 1, 1] as const;
const at117 = knowledgeAt(117);

/** Whole euros in a purse, largest first: 10 € + 5 € + 2 € + 1 € = □ €, no crossing a ten. */
const walletEuros = format((r) => {
  const parts = EURO_MONEY.filter(() => r() < 0.4);
  if (parts.length < 2 || parts.length > 5) return null;
  let total = parts[0]!;
  for (const part of parts.slice(1)) {
    if (!at117.plus.includes(plusKind(total, part))) return null;
    total += part;
  }
  return q(`${parts.map((part) => `${part} €`).join(' + ')} = □ €`, total);
});

// Malreihe von 3, pp. 120–121.
const [timesThree, threeTimes, missingThree, shareThree, , , neighbourThree, jumpsOfThree, towers] =
  threeTable.formats;

/** Tauschaufgaben: 3 × 4 is as much as 4 × 3. */
const swapThree = format((r) => {
  const n = int(r, 0, 10);
  return q(`3 × ${n} = □ × 3`, n);
});

/** Verdoppelungsaufgaben: 4 × 3 is double 2 × 3, 10 × 3 is double 5 × 3. */
const doubleThree = format((r) => {
  const n = int(r, 1, 5);
  return pick(r, [
    q(`2 × ${n} × 3 = □`, 6 * n),
    q(`2 × ${n} × 3 = □ × 3`, 2 * n),
    q(`${2 * n} × 3 = 2 × □ × 3`, n),
  ]);
});

// Gemischte Malrechnungen, Teilen mit Lösungshilfe, Malnehmen und Teilen, pp. 122–125.
const [mixedTimes, mixedShare, mixedMissing, mixedDividend, mixedNeighbour, equalProducts, trees] =
  timesAndSharing.formats;

/** Rechenräder: the wheels share by 4, 3 and 2. */
const wheel = format((r) => {
  const by = pick(r, [4, 3, 2]);
  const n = int(r, 1, 10);
  return q(`${n * by} ÷ ${by} = □`, n);
});

/** In der Autowerkstatt: 2 batteries each time, cars on 4 days, the tip shared by 3. */
const workshop = format((r) => {
  const n = int(r, 1, 10);
  return pick(r, [
    q(`${n} × 2 = □`, n * 2),
    q(`4 × ${n} = □`, n * 4),
    q(`${n * 3} € ÷ 3 = □ €`, n),
  ]);
});

// Zeit, pp. 129–132.
const [toHourInFives, halvesAndQuarters, toHourAnyMinute, , hourMinus, hourAndMinutes] =
  time.formats;

/** The stopwatch: 1 min = 60 s, and seconds to a full minute in 5-second steps (45 s + 15 s). */
const secondsToMinute = format((r) => {
  if (r() < 0.15)
    return pick(r, [
      q('1 min = □ s', 60),
      q('60 s = □ min', 1),
      q('□ s = 1 min', 60),
      q('30 s + 30 s = □ min', 1),
    ]);
  const part = int(r, 1, 11) * 5;
  return pick(r, [
    q(`${part} s + □ s = 1 min`, 60 - part),
    q(`□ s + ${part} s = 1 min`, 60 - part),
    q(`1 min = ${part} s + □ s`, 60 - part),
  ]);
});

// Mathe-Check 6, pp. 133–134.
const [, , , , , , mushroom, unitFacts, toHourAny, chains] = check.formats;

export const chapter6Steps: StepPlans = {
  // p. 117, the box and exercises 1–2: 1 € = 100 c, 10-cent and 20-cent coins making a euro.
  'zr2-117-1': { distinct: 50, formats: [coinTimes!] },
  // p. 117, exercises 3–4: how many cents are missing to a euro? 50 c + 5 c, 45 c, 18 c.
  'zr2-117-2': { distinct: 200, formats: [centsToEuro!] },
  // p. 118, the box and exercise 2: notes and coins in a purse, written down as one amount.
  'zr2-117-3': { distinct: 60, formats: [purseSum!, walletEuros] },
  // p. 119, exercises 3–5: can David buy it, how much is missing, who has enough euros?
  'zr2-117-4': { distinct: 100, formats: [purseToEuro!, longPurseToEuro!, euros!] },
  // p. 120, the box, exercises 1 and 3: Luzie's beads and clover leaves, 3er-Sprünge to 30.
  'zr2-120-1': { distinct: 40, formats: [timesThree!, jumpsOfThree!] },
  // p. 120, exercises 2 and 4: Tauschaufgaben (3 × 2 and 2 × 3), Verdoppelungsaufgaben.
  'zr2-120-2': { distinct: 30, formats: [threeTimes!, swapThree, doubleThree] },
  // p. 121, exercises 1 and 3: solve the Schlüsselaufgabe first; blue and green cube towers.
  'zr2-120-3': { distinct: 40, formats: [neighbourThree!, towers!] },
  // p. 121, exercise 4: 7 × 3 = □, □ × 3 = 21, 27 ÷ 3 = □.
  'zr2-120-4': { distinct: 30, formats: [timesThree!, missingThree!, shareThree!] },
  // p. 122, exercises 1 and 5: Rechenpäckchen through every table so far, 0 × 4 and 8 × 3.
  'zr2-122-1': { distinct: 80, formats: [mixedTimes!] },
  // p. 122, exercises 2–3: Nachbaraufgaben, 9 × 2 from 10 × 2, 4 × 4 and 6 × 4 from 5 × 4.
  'zr2-122-2': { distinct: 100, formats: [mixedNeighbour!, mixedTimes!] },
  // p. 122, exercise 4: the same result in two tables, 6 × 5 = □ × 3, □ × 4 = 8 × 3.
  'zr2-122-3': { distinct: 80, formats: [equalProducts!, mixedMissing!] },
  // p. 123, exercises 1–3: Zahra checks sharing with times, □ ÷ 4 = 9 because 9 × 4 = 36.
  'zr2-122-4': { distinct: 80, formats: [mixedShare!, mixedDividend!] },
  // p. 124, exercises 1–2: the sharing mushrooms (÷ 2, ÷ 4, ÷ 3, ÷ 5) and Rechenbäume.
  'zr2-122-5': { distinct: 100, formats: [mixedShare!, trees!] },
  // p. 125, exercises 1–3: Rechenräder ÷ 4, ÷ 3, ÷ 2, and the sums of the Autowerkstatt.
  'zr2-122-6': { distinct: 50, formats: [wheel, workshop] },
  // p. 129, the box and exercise 4: 1 h = 60 min, 40 min + □ min = 1 h in 5-minute steps.
  'zr2-129-1': { distinct: 30, formats: [toHourInFives!] },
  // p. 129, exercises 2 and 4: 51 min and 58 min to the hour, the 90-minute football match.
  'zr2-129-2': { distinct: 100, formats: [toHourAnyMinute!, hourAndMinutes!] },
  // pp. 130–131, the boxes: a half hour is 30 min, a quarter 15 min; minutes since and until.
  'zr2-129-3': { distinct: 40, formats: [halvesAndQuarters!, hourMinus!, toHourInFives!] },
  // p. 132, exercises 4–5: the stopwatch's second hand, 1 min = 60 s.
  'zr2-129-4': { distinct: 30, formats: [secondsToMinute] },
  // p. 133, exercises 1–2: Kryptogramme, 2 × 4 is the dog, the dog − 3 is the cat.
  'zr2-134-1': { distinct: 100, formats: [chains!] },
  // p. 134, exercise 1: what the three purses hold.
  'zr2-134-2': { distinct: 50, formats: [purseSum!] },
  // p. 134, exercise 2: 7 × 3 = □, □ × 3 = 12, 24 ÷ 3 = □.
  'zr2-134-3': { distinct: 30, formats: [timesThree!, missingThree!, shareThree!] },
  // p. 134, exercise 4: the ÷ 4 mushroom and a Rechenbaum.
  'zr2-134-4': { distinct: 60, formats: [mushroom!, trees!] },
  // p. 134, exercise 5: how many minutes in an hour, how many seconds in a minute.
  'zr2-134-5': { distinct: 60, formats: [unitFacts!, toHourAny!] },
};
