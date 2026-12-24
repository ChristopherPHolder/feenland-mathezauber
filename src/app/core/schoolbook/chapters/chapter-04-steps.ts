import { format, int, pick, q } from '../formats';
import type { StepPlans } from '../steps';
import {
  check,
  fillUp,
  noCrossing,
  PICTURE_SHARES,
  plusOnes,
  plusTens,
  repeat,
  sharing,
  timesOne,
  timesZero,
  wholeTens,
} from './chapter-04';

/** Chapter 4's practice levels: what each one asks, in book order (see ../steps.ts). */

// Malreihe von 1, p. 69.
const [oneFacts, oneFirst, tablesMixed, timesOrPlus, oneMissing, repeatTables, onesAdded, same] =
  timesOne.formats;

/** p. 69 ex. 3: Ben takes 3-mal 1 Zwieback, 3 · 1 and not 3 + 1 or 3 − 1, the result first. */
const oneWays = format((r) => {
  const n = int(r, 2, 10);
  return pick(r, [q(`□ = ${n} × 1`, n), q(`□ = ${n} + 1`, n + 1), q(`□ = ${n} − 1`, n - 1)]);
});

/** p. 69 ex. 4: Schreibe die Plus- oder die Malaufgabe, 2 + 2 + 2 = 3 · 2. */
const plusToTimes = format((r) => {
  const step = pick(r, [1, 2, 5, 10]);
  const times = int(r, 2, 5);
  return r() < 0.5
    ? q(`${repeat(step, times)} = □`, step * times)
    : q(`${repeat(step, times)} = ${times} × □`, step);
});

// Malreihe von 0, p. 71.
const [zeroFacts, oneAgain, plates, zeroFirst, platesResultFirst, zeroSwap, emptyAndFull] =
  timesZero.formats;

// Plus and minus to 100 without crossing a ten, pp. 72–73.
const [plusSmall, minusSmall, smallMoney, plusSwap, tensAndOnes, packages, sameAmount, twoSteps] =
  noCrossing.formats;

/** p. 72 Einstieg: Elise has 43 € and gets 2 € more. */
const plusMoney = format((r) => {
  const [a, b] = plusOnes(r);
  return q(`${a} € + ${b} € = □ €`, a + b);
});

/** p. 72 ex. 1–2: Einer- und Zehnerrechnung, 74 + 1 is 70 + (4 + 1). */
const plusTensAndOnes = format((r) => {
  const [a, b] = plusOnes(r);
  const tens = a - (a % 10);
  return r() < 0.5
    ? q(`${a} + ${b} = ${tens} + □`, (a % 10) + b)
    : q(`${tens} + ${a % 10} + ${b} = □`, a + b);
});

// Ergänzen to 100, p. 74.
const [fillOnes, toNextTen, fillMoney, fillTensOnes, takeAwayTo, gapFirst] = fillUp.formats;

/** p. 74 ex. 1: the Einerrechnung first, 1 + □ = 6 before 71 + □ = 76. */
const fillSmall = format((r) => {
  const a = int(r, 1, 8);
  const b = int(r, a + 1, 9);
  return q(`${a} + □ = ${b}`, b - a);
});

// Mixed tens plus and minus whole tens, pp. 75–76.
const [
  plusWholeTens,
  minusWholeTens,
  tensMoney,
  tensSwap,
  resultFirst,
  missingTen,
  tensPackages,
  thinkingSlips,
  konrad,
] = wholeTens.formats;

/** p. 75 ex. 2: Konrad's piggy bank, 13 € and 10 € notes. */
const plusTensMoney = format((r) => {
  const [a, b] = plusTens(r);
  return q(`${a} € + ${b} € = □ €`, a + b);
});

// Gerecht verteilen, pp. 79–82.
const [pictureShares, pictureCheck, gatherAgain, tableShares, tableCheck, timesOrShare] =
  sharing.formats;

/** [whole, children, each] a picture shares out by page 79: 2 to 4 children, up to 4 each. */
const SMALL_SHARES: readonly (readonly [number, number, number])[] = [2, 3, 4].flatMap((by) =>
  [1, 2, 3, 4].filter((each) => by * each <= 12).map((each) => [by * each, by, each] as const),
);

/** p. 79 Verteile!: how many each child gets, and how many children share. */
const fairShare = format((r) => {
  const [whole, by, each] = pick(r, SMALL_SHARES);
  return pick(r, [
    q(`${whole} ÷ ${by} = □`, each),
    q(`□ = ${whole} ÷ ${by}`, each),
    q(`${whole} ÷ □ = ${each}`, by),
  ]);
});

/** p. 80 Umkehraufgaben: the shares gathered in again, 4 children with 2 marbles each. */
const gatherBack = format((r) => {
  if (r() < 0.35) {
    const [whole, by, each] = pick(r, SMALL_SHARES);
    return q(`□ ÷ ${by} = ${each}`, whole);
  }
  const by = int(r, 2, 4);
  const each = int(r, 2, 5);
  // Oma puts the bunches in the vase one after another: 4 + 4 + 4.
  return pick(r, [
    q(`${by} × ${each} = □`, by * each),
    q(`${each} × ${by} = □`, by * each),
    q(`${repeat(each, by)} = □`, by * each),
  ]);
});

/** p. 81 ex. 3: · or :? 9 bones for 3 dogs; 4 ice creams at 2 € each. */
const timesOrShareStory = format((r) => {
  if (r() < 0.5) {
    const [whole, by, each] = pick(r, PICTURE_SHARES);
    return q(`${whole} ÷ ${by} = □`, each);
  }
  const price = pick(r, [2, 5, 10]);
  const n = int(r, 2, 10);
  return q(`${n} × ${price} € = □ €`, n * price);
});

// Mathe-Check 4, p. 84.
const [
  storyTimes,
  checkPlusOnes,
  checkMinusOnes,
  checkPlusTens,
  checkMinusTens,
  checkFill,
  checkSwap,
  checkMissingTen,
  checkShares,
  checkTableShares,
] = check.formats;

/** p. 84 ex. 1: Pia's hours of sunshine, Wednesday and Thursday together. */
const sunHours = format((r) => {
  const a = int(r, 1, 7);
  const b = int(r, 1, 7);
  return q(`${a} h + ${b} h = □ h`, a + b);
});

export const chapter4Steps: StepPlans = {
  // ------------------------------------------------------------------ Malreihe von 1, p. 69
  // p. 69 Einstieg, ex. 1 and 5: Reiko takes 6-mal 1 Radieschen; lay 3 · 1, 8 · 1; Rechenbäume.
  'zr2-69-1': { distinct: 30, formats: [oneFacts!, oneFirst!, oneMissing!] },
  // p. 69 ex. 2–3: which story fits 7 · 1, and 3 · 1 is not 3 + 1 or 3 − 1.
  'zr2-69-2': { distinct: 30, formats: [timesOrPlus!, oneWays] },
  // p. 69 ex. 4: Schreibe die Plus- oder die Malaufgabe, 1 + 1 + 1 + 1 + 1 and 2 + 2 + 2.
  'zr2-69-3': { distinct: 30, formats: [plusToTimes, repeatTables!, onesAdded!] },
  // p. 69 ex. 6: find the 1 table among 2 · 1, 1 · 5, 3 · 10, 9 · 1.
  'zr2-69-4': { distinct: 30, formats: [tablesMixed!, same!] },

  // ------------------------------------------------------------------ Malreihe von 0, p. 71
  // p. 71 Einstieg, ex. 1–2: 8 mal 0 Salzstangerl, Mama takes 4-mal nothing; 8 · 0, □ = 5 · 0.
  'zr2-71-1': { distinct: 30, formats: [zeroFacts!, zeroFirst!] },
  // p. 71 ex. 2: □ = 1 · 0 next to the 1 table of p. 69, and the swap 0 · 6 = 6 · □.
  'zr2-71-2': { distinct: 30, formats: [oneAgain!, zeroSwap!] },
  // p. 71 ex. 3: Wie viel liegt auf dem Teller? Empty plates, 5 plates with 2 cherries.
  'zr2-71-3': { distinct: 30, formats: [plates!, platesResultFirst!] },
  // p. 71 ex. 3: the empty and the full plates together.
  'zr2-71-4': { distinct: 30, formats: [emptyAndFull!] },

  // ----------------------------------------- Plus and minus without crossing a ten, pp. 72–73
  // p. 72 Einstieg, ex. 1–2: 43 € + 2 €; Einer- und Zehnerrechnung, 4 + 1 and 74 + 1.
  // Page 72 only: no minus with two-digit numbers yet.
  'zr2-72-1': { distinct: 30, knowledge: (known) => known, formats: [plusMoney, plusTensAndOnes] },
  // p. 72 ex. 3–4 and 6: Rechne! 23 + 6, the + 6 table, the Tauschaufgabe 2 + 87.
  'zr2-72-2': { distinct: 30, knowledge: (known) => known, formats: [plusSmall!, plusSwap!] },
  // p. 73 Einstieg, ex. 1–2: 37 € − 5 €; Einer- und Zehnerrechnung, 6 − 2 and 76 − 2.
  'zr2-72-3': { distinct: 30, formats: [minusSmall!, smallMoney!, tensAndOnes!] },
  // p. 73 ex. 3–5: Rechenpäckchen 39 − 4, 49 − 5; who has the same; the schoolbag.
  'zr2-72-4': { distinct: 30, formats: [packages!, sameAmount!, twoSteps!] },

  // ------------------------------------------------------------------- Ergänzungen, p. 74
  // p. 74 Einstieg and ex. 1: Severin's steps, 6 + □ = 9 first, then 46 + □ = 49.
  'zr2-74-1': { distinct: 30, formats: [fillSmall, fillTensOnes!] },
  // p. 74 ex. 2: Rechne! 82 + □ = 89, 47 + □ = 48.
  'zr2-74-2': { distinct: 30, formats: [fillOnes!, fillMoney!] },
  // p. 74 ex. 3: Rechenpäckchen 31 + □ = 40, 42 + □ = 50, 53 + □ = 60.
  'zr2-74-3': { distinct: 30, formats: [toNextTen!] },
  // p. 74 ex. 3: 41 + □ = 49, 42 + □ = 49, solved the other way: 49 − □ = 41, □ + 7 = 49.
  'zr2-74-4': { distinct: 30, formats: [takeAwayTo!, gapFirst!] },

  // -------------------------------------------- Gemischte Zehner und reine Zehner, pp. 75–76
  // p. 75 Einstieg and ex. 1: 57 + 10, 34 + 10, 54 + 20.
  // Page 75 only: whole tens are not taken away yet.
  'zr2-75-1': { distinct: 30, knowledge: (known) => known, formats: [plusWholeTens!] },
  // p. 75 ex. 2: Konrad has 13 € and gets 10 € every week.
  'zr2-75-2': { distinct: 30, knowledge: (known) => known, formats: [plusTensMoney, konrad!] },
  // p. 75 ex. 3–4: Rechenpäckchen 32 + 10, 42 + 10, 52 …; the Tauschaufgabe 10 + 25.
  'zr2-75-3': { distinct: 30, knowledge: (known) => known, formats: [tensSwap!, tensPackages!] },
  // p. 76 Einstieg, ex. 1 and 3: 68 − 30 with 10 € and 1 €, 67 − 30, □ = 68 − 30.
  'zr2-75-4': { distinct: 30, formats: [minusWholeTens!, tensMoney!, resultFirst!] },
  // p. 76 ex. 3–4: 71 − □ = 41, and the Denkfehler in 67 − 30.
  'zr2-75-5': { distinct: 30, formats: [missingTen!, thinkingSlips!] },

  // ------------------------------------------------------------ Gerecht verteilen, pp. 79–82
  // p. 79 Einstieg and ex. 1: Verteile! 6 apples for 2, 8 pears for 4, 12 Krapfen for 3.
  // Page 79 only: shares from pictures, no division sign facts or times sums for them yet.
  'zr2-79-1': { distinct: 30, knowledge: (known) => known, formats: [fairShare] },
  // p. 80 ex. 1–3: Umkehraufgaben, Oma gathers the flowers, 4 children with 2 marbles each.
  // Page 80 gathers the shares in again with a times sum; the division sign is on page 81.
  'zr2-79-2': {
    distinct: 30,
    knowledge: (known) => ({ ...known, smallProducts: true }),
    formats: [gatherAgain!, gatherBack],
  },
  // p. 81 Einstieg, ex. 1–2: the Teilungszeichen, 8 : 2, 12 : 2, 9 : 3, 6 cars for 2 boys.
  'zr2-79-3': { distinct: 30, formats: [pictureShares!, tableShares!] },
  // p. 81 ex. 3: · or :? 9 bones for 3 dogs, Mia buys 4 ice creams at 2 €.
  'zr2-79-4': { distinct: 30, formats: [timesOrShareStory, timesOrShare!] },
  // p. 82 Einstieg, ex. 1–2: Teilungsrechnung and Malrechnung, 15 : 5 = 3 because 5 · 3 = 15.
  'zr2-79-5': { distinct: 30, formats: [pictureCheck!, tableCheck!] },

  // ------------------------------------------------------------------- Mathe-Check 4, p. 84
  // p. 84 ex. 1: Pia's diagram, hours of sunshine on two days together.
  'zr2-84-1': { distinct: 30, formats: [sunHours] },
  // p. 84 ex. 2: Finde die passende Malrechnung, 6-mal nichts, 4-mal fünf Fischstäbchen.
  'zr2-84-2': { distinct: 30, formats: [storyTimes!] },
  // p. 84 ex. 3: 55 + 3, 86 − 4, 63 + □ = 66.
  'zr2-84-3': { distinct: 30, formats: [checkPlusOnes!, checkMinusOnes!, checkFill!] },
  // p. 84 ex. 3: 52 + 30, 76 − 20, 91 − □ = 41.
  'zr2-84-4': { distinct: 30, formats: [checkPlusTens!, checkMinusTens!, checkMissingTen!] },
  // p. 84 ex. 4: Löse mit der Tauschaufgabe, 4 + 65, 17 + 40.
  'zr2-84-5': { distinct: 30, formats: [checkSwap!] },
  // p. 84 ex. 5–6: Verteile! 12 apples for three children, 12 : 3.
  'zr2-84-6': { distinct: 30, formats: [checkShares!, checkTableShares!] },
};
