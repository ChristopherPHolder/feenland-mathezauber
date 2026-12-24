import { format, int, pick, q } from '../formats';
import type { StepPlans } from '../steps';
import {
  check,
  hundredSquareLesson,
  lengths,
  plusMinusTo100,
  tableOfFive,
  tableOfTen,
  tensAndOnes,
} from './chapter-03';

/** Chapter 3's practice levels: what each one asks, in book order (see ../steps.ts). */

// Malreihe von 10 and Sachprobleme, pp. 42–44.
const [
  timesTen,
  missingTen,
  tenEuro,
  reikoAdds,
  tensLine,
  ,
  tensAsTimes,
  oneTenMore,
  betweenTens,
  twoGlasses,
  tensPlusMinus,
] = tableOfTen.formats;

/** p. 43: 8 mal 2 Kinder und ihre Lehrerin (8 × 2 + 1); one child of them jumps in (− 1). */
const twosAndOne = format((r) => {
  const n = int(r, 2, 9);
  return r() < 0.5 ? q(`${n} × 2 + 1 = □`, n * 2 + 1) : q(`${n} × 2 − 1 = □`, n * 2 - 1);
});

// Gemischte Zehnerzahlen, pp. 45–46.
const [tensOnes, tensOf, tensPlusOnes, between, onesNeighbours, onesOf, digitSwap, putBack] =
  tensAndOnes.formats;

// Hunderterfeld, pp. 47–48.
const [
  squareNeighbours,
  rowsAboveBelow,
  squareRow,
  squareColumn,
  squareBetween,
  squareTensOnes,
  whereFrom,
  walkTwo,
  walkThree,
] = hundredSquareLesson.formats;

// Plus and minus to 100, pp. 49–50.
const [
  plusOnes,
  swapOnes,
  onesMissing,
  backToTen,
  takeOnesAway,
  samir,
  before,
  ,
  chains,
  chainsBack,
] = plusMinusTo100.formats;

// Malreihe von 5, p. 60.
const [
  timesFive,
  missingFive,
  fiveEuro,
  fiveJumps,
  hands,
  twoAndTen,
  fiveTimes,
  fivesAsTimes,
  sameInTables,
  oneHandMore,
] = tableOfFive.formats;

/** p. 60 ex. 3: results in the 2, 5 and 10 tables at once, 4 × 5 = □ × 10. */
const sameResult = format((r) => {
  const [a, b] = pick(r, [
    [5, 10],
    [10, 5],
    [2, 5],
    [5, 2],
    [2, 10],
    [10, 2],
  ] as const);
  const n = int(r, 1, 10);
  const other = (n * a) / b;
  if (!Number.isInteger(other) || other < 1 || other > 10) return null;
  return r() < 0.5 ? q(`${n} × ${a} = □ × ${b}`, other) : q(`□ × ${b} = ${n} × ${a}`, other);
});

// Längenmaße, pp. 61–66.
const [
  metreFacts,
  dmToCm,
  dmAndCm,
  toMetre,
  toDm,
  twoLines,
  backToDm,
  scarf,
  tenCmRuler,
  ,
  compareLengths,
] = lengths.formats;

/** p. 63: Leni's and Zahra's distances to the yellow ball, measured and added up. */
const distances = format((r) => {
  const parts = Array.from({ length: int(r, 3, 4) }, () => int(r, 1, 7));
  const total = parts.reduce((sum, part) => sum + part, 0);
  return total > 20 ? null : q(`${parts.map((part) => `${part} cm`).join(' + ')} = □ cm`, total);
});

/** p. 64 ex. 3: the houses, 30 cm and 50 cm, how many cm are missing to a metre? */
const metreHouse = format((r) => {
  const a = int(r, 1, 8);
  const b = int(r, 1, 9 - a);
  return q(`${a * 10} cm + ${b * 10} cm + □ cm = 1 m`, 100 - (a + b) * 10);
});

/** p. 65 ex. 3: the 10-cm-Lineal along the Meterstab, 6 × 10 cm and how far to the metre. */
const rulersToMetre = format((r) => {
  const n = int(r, 1, 9);
  return r() < 0.5
    ? q(`${n} × 10 cm + □ cm = 1 m`, 100 - n * 10)
    : q(`□ × 10 cm + ${100 - n * 10} cm = 1 m`, n);
});

// Kopfnüsse and Mathe-Check 3, pp. 67–68.
const [
  checkFive,
  checkTen,
  checkTensOnes,
  checkSwap,
  checkBackToTen,
  checkOnesMissing,
  checkDm,
  checkRows,
  cinema,
  checkMissingFive,
  ,
  checkDmAndCm,
  rowsAway,
  checkCompare,
  treasureMap,
] = check.formats;

export const chapter3Steps: StepPlans = {
  // ---------------------------------------------------------------- Malreihe von 10, pp. 42–44
  // p. 42 Einstieg and ex. 1: Reiko adds 10 + 10 + …, Severin multiplies; 10 € notes.
  'zr2-42-1': { distinct: 30, formats: [reikoAdds!, timesTen!, tenEuro!] },
  // p. 42 ex. 1: the gaps in front, □ · 10 = 70 and □ · □ = 40.
  'zr2-42-2': { distinct: 30, formats: [missingTen!, tenEuro!, tensAsTimes!] },
  // p. 42 ex. 2: the results of the 10 table on the number line, one ten more, the one between.
  'zr2-42-3': { distinct: 30, formats: [tensLine!, oneTenMore!, betweenTens!] },
  // p. 43 ex. 1–2 and p. 44 ex. 1, 3, 5, 7: 8 mal 2 Kinder, glasses in twos, Krapfen, plates.
  'zr2-42-4': { distinct: 30, formats: [twoGlasses!, twosAndOne, timesTen!] },
  // p. 44 ex. 2 and 4: a story for 70 − 30, a plus story with 50 € and 20 €.
  'zr2-42-5': { distinct: 30, formats: [tensPlusMinus!] },

  // ---------------------------------------------------- Gemischte Zehnerzahlen, pp. 45–46
  // p. 45 Einstieg and ex. 1: Z E, 53 is 5 Zehner and 3 Einer.
  'zr2-45-1': { distinct: 30, formats: [tensOnes!, tensOf!] },
  // p. 45 ex. 2: draw the number with tens and ones, 70 + 8, and back.
  'zr2-45-2': { distinct: 30, formats: [tensPlusOnes!, onesOf!, putBack!] },
  // p. 46 ex. 2–4: numbers on the Zahlenstrahl, in order, < or >, 69 and 96.
  'zr2-45-3': { distinct: 30, formats: [between!, digitSwap!] },
  // p. 46 ex. 5: the smaller and the larger Einernachbar.
  'zr2-45-4': { distinct: 30, formats: [onesNeighbours!, between!] },

  // ------------------------------------------------------------- Hunderterfeld, pp. 47–48
  // p. 47 Einstieg and ex. 1: the missing numbers in the Hunderterfeld, rows and columns.
  'zr2-47-1': { distinct: 30, formats: [squareRow!, squareColumn!] },
  // p. 47 ex. 2–3: Einerstelle and Zehnerstelle, from 45 to 52, two digits make two numbers.
  'zr2-47-2': { distinct: 30, formats: [squareTensOnes!, squareBetween!, digitSwap!] },
  // p. 48 ex. 1: Vorgänger and Nachfolger, the number one before or after.
  'zr2-47-3': { distinct: 30, formats: [squareNeighbours!, whereFrom!] },
  // p. 48 ex. 2–3: Ausschnitte, one row up or down and a few steps through the field.
  'zr2-47-4': { distinct: 30, formats: [rowsAboveBelow!, walkTwo!, walkThree!] },

  // ------------------------------------------------------ Plus and minus to 100, pp. 49–50
  // p. 49 Einstieg and ex. 1–2: 40 + 6, reine Zehner plus Einer, the Tauschaufgabe 7 + 60.
  // Page 49 only: nothing is taken away yet.
  'zr2-49-1': { distinct: 30, knowledge: (known) => known, formats: [plusOnes!, swapOnes!] },
  // p. 49 ex. 3–4: how many ones are missing from 30 to 39; Samir pays 83 €.
  'zr2-49-2': { distinct: 30, knowledge: (known) => known, formats: [onesMissing!, samir!] },
  // p. 50 Einstieg, ex. 1 and 4: Rechne weg oder ergänze, 65 − 5, 24 − □ = 20, □ − 5 = 60.
  'zr2-49-3': { distinct: 30, formats: [backToTen!, takeOnesAway!, before!] },
  // p. 50 ex. 3: long sums, 47 − 7 + 5, 87 − 7 + □ = 84.
  'zr2-49-4': { distinct: 30, formats: [chains!, chainsBack!] },

  // ----------------------------------------------------------------- Malreihe von 5, p. 60
  // p. 60 Einstieg and ex. 1: hopping in fives on the number line, counting hands, one hand more.
  'zr2-60-1': { distinct: 30, formats: [fiveJumps!, hands!, oneHandMore!] },
  // p. 60 ex. 1: 1 · 5, 2 · 5, … with the hands, and 5 € coins.
  'zr2-60-2': { distinct: 30, formats: [timesFive!, fiveTimes!, fiveEuro!] },
  // p. 60 ex. 2: Wie oft mal 5? □ · 5 = 30, also with 5 € coins.
  'zr2-60-3': { distinct: 30, formats: [missingFive!, fivesAsTimes!, fiveEuro!] },
  // p. 60 ex. 3: the results the 2, 5 and 10 tables share.
  'zr2-60-4': { distinct: 30, formats: [sameResult, sameInTables!, twoAndTen!] },

  // ------------------------------------------------------------------ Längenmaße, pp. 61–66
  // p. 62 ex. 1–2: measure Strecken with the ruler, two of them together.
  'zr2-61-1': { distinct: 30, formats: [twoLines!] },
  // p. 63 Einstieg: Leni's and Zahra's distances to the Zielkugel, added up.
  'zr2-61-2': { distinct: 30, formats: [distances] },
  // p. 64 ex. 3–4: 1 m = 100 cm, how many cm are missing to a metre, where the flags stand.
  'zr2-61-3': { distinct: 30, formats: [toMetre!, metreHouse] },
  // p. 64 ex. 2: Leni's scarf, 30 cm + 20 cm + 40 cm + 5 cm.
  'zr2-61-4': { distinct: 30, formats: [scarf!] },
  // p. 65 ex. 2–3: how often the 10-cm-Lineal fits, on the Meterstab too.
  'zr2-61-5': { distinct: 30, formats: [tenCmRuler!, rulersToMetre] },
  // p. 66 Einstieg and ex. 1: 10 cm sind 1 dm; lengthen the lines to 1 dm.
  'zr2-61-6': { distinct: 30, formats: [metreFacts!, toDm!, dmToCm!] },
  // p. 66 ex. 3–4: Setze > oder <, Wandle um: 2 dm 8 cm = □ cm.
  'zr2-61-7': { distinct: 30, formats: [dmAndCm!, backToDm!, compareLengths!] },

  // ---------------------------------------------------- Kopfnüsse and Mathe-Check 3, pp. 67–68
  // p. 67 ex. 1: the number 3 rows above 74, 4 rows below 47.
  'zr2-68-1': { distinct: 30, formats: [rowsAway!, checkRows!] },
  // p. 67 ex. 2–3 and p. 68 ex. 4: Ausschnitte and the Schatzkarte, 32 → → → ↓.
  'zr2-68-2': { distinct: 30, formats: [treasureMap!] },
  // p. 68 ex. 1: Setze >, < oder =, 4 dm and 8 cm, 10 cm and 1 dm.
  'zr2-68-3': { distinct: 30, formats: [checkDm!, checkDmAndCm!, checkCompare!] },
  // p. 68 ex. 2–3: vierundsiebzig, 6 + 70, 30 + □ = 39.
  'zr2-68-4': { distinct: 30, formats: [checkTensOnes!, checkSwap!, checkOnesMissing!] },
  // p. 68 ex. 3: 43 − 3, 5 · 5, 8 · 5, 9 · 10.
  'zr2-68-5': { distinct: 30, formats: [checkBackToTen!, checkFive!, checkTen!] },
  // p. 68 ex. 5: the cinema, 10 children at 5 € each.
  'zr2-68-6': { distinct: 30, formats: [cinema!, checkMissingFive!, checkFive!] },
};
