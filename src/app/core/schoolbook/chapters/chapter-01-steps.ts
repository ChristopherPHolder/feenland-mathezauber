import { format, int, pick, q } from '../formats';
import type { StepPlans } from '../steps';
import {
  acrossTen,
  bothWays,
  check,
  inTens,
  tensAndOnes,
  toTen,
  toTwenty,
  withUnits,
} from './chapter-01';

/** Chapter 1's practice levels: what each one asks, in book order (see ../steps.ts). */

/** A row of numbers with one gap: 30, 40, □, 60, 70. */
function row(numbers: readonly number[], gap: number) {
  return q(numbers.map((n, i) => (i === gap ? '□' : String(n))).join(', '), numbers[gap]!);
}

// Rechnen bis 10, pp. 7–8. Page 7 is a tally chart of the class; the sums are on page 8.
const [plusTen, minusTen, house, wallGap] = toTen.formats;

/** Rechenmauer, p. 8: the two bottom bricks make the top one, 6 + 3 = □. */
const wallTop = format((r) => {
  const a = int(r, 1, 9);
  const b = int(r, 1, 10 - a);
  return q(`${a} + ${b} = □`, a + b);
});

/** Tabellen, p. 8: the same + 3 or − 4 to every number of the row. */
const table = format((r) => {
  const by = int(r, 2, 5);
  if (r() < 0.5) {
    const a = int(r, 1, 10 - by);
    return q(`${a} + ${by} = □`, a + by);
  }
  const a = int(r, by, 10);
  return q(`${a} − ${by} = □`, a - by);
});

// Rechnen im Zahlenraum bis 20, pp. 9–10, without crossing ten.
const [plusTwenty, minusTwenty, fillTwenty, gapTwenty, numberRows, chainTwenty] = toTwenty.formats;

/** "Gib von 16 … weg", "20 minus 6 minus 4", p. 9: two take-aways that stay in one ten. */
const minusChain = format((r) => {
  const whole = int(r, 5, 19);
  const room = whole > 10 ? whole % 10 : whole - 1;
  if (room < 2) return null;
  const b = int(r, 1, room - 1);
  const c = int(r, 1, room - b);
  return q(`${whole} − ${b} − ${c} = □`, whole - b - c);
});

/** Rechenblumen, p. 10: the middle number plus or minus each petal, 11 + 8, 19 − 4. */
const flower = format((r) => {
  const middle = int(r, 11, 19);
  if (r() < 0.5) {
    const petal = int(r, 1, 20 - middle);
    return q(`${middle} + ${petal} = □`, middle + petal);
  }
  const petal = int(r, 1, middle % 10);
  return q(`${middle} − ${petal} = □`, middle - petal);
});

// Rechnen mit Größen, pp. 12–13. Page 12 names the units (kg, €, m, h, l) and asks whether
// statements like "Mama ist 3 m groß" can be true: no sums, so the steps start on page 13.
const [unitPlus, unitMinus, unitDouble, unitHalf, halfBack] = withUnits.formats;
const UNITS = ['kg', 'm', 'l', '€'] as const;

/** "Nach der Wanderpause wiegt er 7 kg", p. 13: 9 kg − □ kg = 7 kg, without crossing ten. */
const unitGap = format((r) => {
  const unit = pick(r, UNITS);
  const whole = int(r, 3, 19);
  const left = whole > 10 ? int(r, 10, whole - 1) : int(r, 1, whole - 1);
  return q(`${whole} ${unit} − □ ${unit} = ${left} ${unit}`, whole - left);
});

// Über 10 / Unter 10, pp. 14–15: crossing ten both ways with the book's strategies.
const [crossPlus, crossMinus, split, backToTen, , fillAcross, minusFill] = acrossTen.formats;

/** Denke ans Verdoppeln, p. 14: 7 + 7, and its Nachbaraufgabe 7 + 8 or 8 + 7. */
const nearDoubles = format((r) => {
  const n = int(r, 2, 10);
  if (n === 10 || r() < 0.4) return q(`${n} + ${n} = □`, 2 * n);
  return r() < 0.5 ? q(`${n} + ${n + 1} = □`, 2 * n + 1) : q(`${n + 1} + ${n} = □`, 2 * n + 1);
});

/** Vorteilhaftes Rechnen mit 9, p. 14: 5 + 10 and then 5 + 9. */
const plusNine = format((r) => {
  const a = int(r, 1, 10);
  return r() < 0.5 ? q(`${a} + 10 = □`, a + 10) : q(`${a} + 9 = □`, a + 9);
});

/** Rechne immer minus 5 and minus 9 as minus 10, p. 15: 12 − 5, 15 − 10, 15 − 9. */
const minusFive = format((r) => {
  const a = int(r, 6, 20);
  return q(`${a} − 5 = □`, a - 5);
});
const minusNine = format((r) => {
  const a = int(r, 10, 20);
  return r() < 0.5 ? q(`${a} − 10 = □`, a - 10) : q(`${a} − 9 = □`, a - 9);
});

// Über und unter 10, p. 16.
const [, , houseFifteen, cleverTen, cancel, twoDown] = bothWays.formats;

/** Rechenhaus to 11–15, p. 16, the floor's first number missing: □ + 6 = 13. */
const houseLeft = format((r) => {
  const roof = int(r, 11, 15);
  const a = int(r, roof - 9, 9);
  return q(`□ + ${a} = ${roof}`, roof - a);
});

/** Geschickt rechnen, p. 16: the last two numbers make ten, 8 + 4 + 6. */
const tenLater = format((r) => {
  const a = int(r, 1, 9);
  const b = int(r, 1, 9);
  return q(`${a} + ${b} + ${10 - b} = □`, a + 10);
});

/** Schreibt Minusrechnungen, das Ergebnis kleiner als 10, p. 16: 14 − □ = 6. */
const belowTen = format((r) => {
  const whole = int(r, 11, 18);
  const result = int(r, whole - 9, 9);
  return q(`${whole} − □ = ${result}`, whole - result);
});

// In Zehnerschritten bis 100, p. 18.
const [tenRows, tensToNumber, numberToTens] = inTens.formats;

/** 6 Z – sechzig – 60, p. 18: the number from its tens or the tens in the number. */
const tensEqual = format((r) => {
  const n = int(r, 1, 10);
  return r() < 0.5 ? q(`${n * 10} = □ T`, n) : q(`□ = ${n} T`, n * 10);
});

/** Ergänze den Zahlenstrahl in Zehnerschritten, p. 18: up from 0 or a ten, a gap anywhere. */
const tensUp = format((r) => {
  const start = int(r, 0, 6) * 10;
  return row(
    [0, 1, 2, 3, 4].map((i) => start + i * 10),
    int(r, 0, 4),
  );
});
const tensDown = format((r) => {
  const start = int(r, 4, 10) * 10;
  return row(
    [0, 1, 2, 3, 4].map((i) => start - i * 10),
    int(r, 0, 4),
  );
});

// Gemischte Zehnerzahlen lesen und schreiben, p. 19.
const [tensOnes, howManyTens, howManyOnes] = tensAndOnes.formats;

/** Schreibe die Zahlen auf, p. 19: "vierundachtzig" says the ones first, the number is 84. */
const fromWords = format((r) => {
  const tens = int(r, 1, 9);
  const ones = int(r, 1, 9);
  return tens === ones ? null : q(`□ = ${tens} T ${ones} O`, tens * 10 + ones);
});

// Mathe-Check 1, p. 21.
const [, , checkPlus, checkMinus, , change, tables, roofTen] = check.formats;

/** Herr Schneider pays with a 20-euro note, p. 21: what comes back, or what is still missing. */
const changeBack = format((r) => {
  const note = pick(r, [20, 20, 10]);
  const price = int(r, 1, note - 1);
  return r() < 0.5
    ? q(`${note} € − ${price} € = □ €`, note - price)
    : q(`${price} € + □ € = ${note} €`, note - price);
});

/** Tabellen, p. 21: + 4 to 13, 11, 16 and − 5 from 20, 18, 15, with other numbers too. */
const tablesTwenty = format((r) => {
  if (r() < 0.5) {
    const by = pick(r, [3, 4, 5, 6]);
    const a = int(r, 10, 20 - by);
    return q(`${a} + ${by} = □`, a + by);
  }
  const by = pick(r, [4, 5, 6]);
  const a = int(r, 11, 20);
  return q(`${a} − ${by} = □`, a - by);
});

export const chapter1Steps: StepPlans = {
  // p. 8, exercise 1: Rechenmauern, the top brick from the two below or a missing brick.
  'zr2-8-1': { distinct: 30, formats: [wallTop, wallGap!] },
  // p. 8, exercise 2: Rechenpäckchen, 4 + 2, 5 + 2 and 10 − 4, 9 − 5.
  'zr2-8-2': { distinct: 30, formats: [plusTen!, minusTen!] },
  // p. 8, exercise 3: Rechenhäuser with the roofs 6 to 10, one partner on each floor.
  'zr2-8-3': { distinct: 30, formats: [house!] },
  // p. 8, exercise 4: Tabellen, + 3 to 4, 1, 5, 2, 7 and − 4 from 10, 5, 6, 8, 7.
  'zr2-8-4': { distinct: 30, formats: [table] },
  // p. 9, exercise 1 (first two columns) and p. 10, exercise 1: 17 + 2, 14 − 3.
  'zr2-9-1': { distinct: 30, formats: [plusTwenty!, minusTwenty!] },
  // p. 9, exercise 1 (third column): 15 + □ = 20, 13 + □ = 16, and the take-away gap.
  'zr2-9-2': { distinct: 30, formats: [fillTwenty!, gapTwenty!] },
  // p. 9, exercise 3: Suche die Zahlen, "Gib zu 13 zwei dazu", "20 minus 6 minus 4".
  'zr2-9-3': { distinct: 30, formats: [chainTwenty!, minusChain] },
  // p. 9, exercise 4: Zahlenreihen, find the rule and go on (9, 11, 13, 15 and 20, 17, 14, 11).
  'zr2-9-4': { distinct: 30, formats: [numberRows!] },
  // p. 10, exercises 2 and 4: arrows (15 + 4 → □) and Rechenblumen around 11 +, 20 −, 19 −.
  'zr2-9-5': { distinct: 30, formats: [flower] },
  // p. 13, exercise 1: "Maria verlängert die Schnur um 2 m". (Leon's 9 kg + 3 kg crosses ten,
  // which page 14 teaches, so the sums here stay inside a ten.)
  'zr2-13-1': { distinct: 30, formats: [unitPlus!] },
  // p. 13, exercise 1: "4 l weniger im Fass", "5 kg weniger Kartoffeln".
  'zr2-13-2': { distinct: 30, formats: [unitMinus!] },
  // p. 13, exercise 1 and the speech bubble: die Hälfte vom Gartenschlauch, doppelt so viele
  // Zwiebeln; "Das Doppelte von 4 ist 8, die Hälfte von 8 ist 4".
  'zr2-13-3': { distinct: 30, formats: [unitDouble!, unitHalf!] },
  // p. 13, exercise 2: which picture? "Die Hälfte davon sind 5 kg" (10 kg Zwiebeln),
  // "Nach der Wanderpause wiegt er 7 kg" (9 kg Gepäck).
  'zr2-13-4': { distinct: 30, formats: [unitGap, halfBack!] },
  // p. 14, the 8 + 7 picture and exercises 1–2: fingers and Zerlegen, 8 + 2 + 5.
  'zr2-14-1': { distinct: 30, formats: [crossPlus!, split!] },
  // p. 14, exercises 3–4: Denke ans Verdoppeln (7 + 7, 7 + 8) and plus 9 as plus 10 (5 + 9).
  'zr2-14-2': { distinct: 30, formats: [nearDoubles, plusNine] },
  // p. 15, the 12 − 5 picture and exercise 2: Rechne wie Zahra, 16 − 6 − 2.
  'zr2-14-3': { distinct: 30, formats: [crossMinus!, backToTen!] },
  // p. 15, exercises 1 and 3: Rechne immer minus 5; minus 9 compared with minus 10.
  'zr2-14-4': { distinct: 30, formats: [minusFive, minusNine] },
  // p. 15, exercises 4–5: the Plusrechnung for a Minusrechnung (□ + 6 = 12), 16 − □ = 7.
  'zr2-14-5': { distinct: 30, formats: [fillAcross!, minusFill!] },
  // p. 16, exercise 1: Rechenhäuser with the roofs 11 to 15.
  'zr2-16-1': { distinct: 30, formats: [houseFifteen!, houseLeft] },
  // p. 16, exercise 2 (first column): geschickt rechnen, 7 + 8 + 3 and 8 + 4 + 6.
  'zr2-16-2': { distinct: 30, formats: [cleverTen!, tenLater] },
  // p. 16, exercise 2 (second and third columns): 13 − 6 − 3 and 8 + 7 − 8.
  'zr2-16-3': { distinct: 30, formats: [twoDown!, cancel!] },
  // p. 16, exercise 3: Richtig oder falsch? 9 + 3 = 13, 8 + 5 = 13: work them out.
  'zr2-16-4': { distinct: 30, formats: [bothWays.formats[0]!] },
  // p. 16, exercise 4: Minusrechnungen from 14, 13, 16, 15, 18, 17 with a result below 10.
  'zr2-16-5': { distinct: 30, formats: [bothWays.formats[1]!, belowTen] },
  // p. 18, exercise 1: Wie viele Zehner sind es? 4 Z – vierzig – 40, 10 Z – hundert – 100.
  'zr2-18-1': { distinct: 30, formats: [tensToNumber!, numberToTens!, tensEqual] },
  // p. 18, exercise 2: Ergänze den Zahlenstrahl in Zehnerschritten, from 0 up to 100.
  'zr2-18-2': { distinct: 30, formats: [tensUp] },
  // p. 18, exercise 2: the same number line read back from 100 (the boxes left of 70).
  'zr2-18-3': { distinct: 30, formats: [tensDown] },
  // p. 18, exercises 1–2 together: the tens as a number and their place on the number line.
  'zr2-18-4': { distinct: 30, formats: [tenRows!, tensEqual] },
  // p. 19, exercise 1: 5 ten-euro notes and 4 coins, 4 Zehnerstangen and 8: die Zahl heißt.
  'zr2-19-1': { distinct: 30, formats: [tensOnes!] },
  // p. 19, exercise 2: Zahra has 33 € in her piggy bank. How many ten-euro notes to draw?
  'zr2-19-2': { distinct: 30, formats: [howManyTens!] },
  // p. 19, exercise 2: Reiko has 42 €. How many one-euro coins to draw?
  'zr2-19-3': { distinct: 30, formats: [howManyOnes!] },
  // p. 19, exercise 3: Schreibe die Zahlen auf, vierundachtzig, achtundneunzig: tens first.
  'zr2-19-4': { distinct: 30, formats: [fromWords] },
  // p. 21, exercise 1: Rechenmauern and Rechenhäuser with the roof 10.
  'zr2-21-1': { distinct: 30, formats: [roofTen!, wallTop] },
  // p. 21, exercise 2: Herr Schneider pays 14 € with a 20-euro note. What does he get back?
  'zr2-21-2': { distinct: 30, formats: [change!, changeBack] },
  // p. 21, exercise 3: Tabellen, + 4 to 13, 11, 16 and − 5 from 20, 18, 15.
  'zr2-21-3': { distinct: 30, formats: [tables!, tablesTwenty] },
  // p. 21, exercise 5: arrows across ten, 4 + 7, 8 + 6, 13 − 6, 14 − 8.
  'zr2-21-4': { distinct: 30, formats: [checkPlus!, checkMinus!] },
};
