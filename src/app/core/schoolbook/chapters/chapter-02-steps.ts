import { format, int, pick, q } from '../formats';
import type { StepPlans } from '../steps';
import {
  bundling,
  check,
  comparing,
  euroTo100,
  firstTimes,
  stibitz,
  tableOfTwo,
  wholeTens,
} from './chapter-02';

/** Chapter 2's practice levels: what each one asks, in book order (see ../steps.ts). */

/** A row of numbers with one gap: 30, 40, □, 60, 70. */
function row(numbers: readonly number[], gap: number) {
  return q(numbers.map((n, i) => (i === gap ? '□' : String(n))).join(', '), numbers[gap]!);
}

/** The same number again and again: 4 + 4 + 4. */
const repeat = (size: number, times: number) =>
  Array.from({ length: times }, () => size).join(' + ');

// Stibitzgeschichten – Minusergänzung, p. 22.
const [snatch, snatchAcross, snatchThings, whichSign, snatchCheck, , before] = stibitz.formats;

// Zahlen vergleichen, pp. 23–25.
const [between, betweenDown, betweenUnits, sumOneSide, sumBothSides, sumEquals, riddle] =
  comparing.formats;

/** "Um 10 € kann man mehr einkaufen als um 5 €", "10 Minuten dauern länger", p. 23. */
const greaterUnits = format((r) => {
  const unit = pick(r, ['€', 'min']);
  const n = int(r, 3, 19);
  return q(`${n + 1} ${unit} > □ ${unit} > ${n - 1} ${unit}`, n);
});

/** "4 kg sind leichter als 10 kg", "4 m sind kürzer als 10 m", p. 24. */
const lessUnits = format((r) => {
  const unit = pick(r, ['kg', 'm', 'l', '€']);
  const n = int(r, 3, 19);
  return q(`${n - 1} ${unit} < □ ${unit} < ${n + 1} ${unit}`, n);
});

// Mal und Malnehmen, pp. 26–30.
const [layAndCount, plusSum, howOftenSet, theSet, swapSets, snail, packs] = firstTimes.formats;

/** Rechne! Was fällt dir auf? p. 29: 2 + 2 + 2 is 3 · 2, and the same dots as 2 · 3. */
const swapPlus = format((r) => {
  const times = int(r, 2, 5);
  const size = int(r, 2, 10);
  if (times * size > 20 || times === size) return null;
  return q(`${repeat(size, times)} = ${size} × □`, times);
});

// Malreihe von 2, pp. 31–32. The lesson's formats, in the order the book's exercises come.
const [facts, which, howOften, numberLine, swap, neighbours, doubling, secondTen, tryIt] =
  tableOfTwo.formats;

// Bündeln, p. 33.
const [packsLoose, howManyPacks, howManyLeft, wholePacks, extraPack, rebundle] = bundling.formats;

// Reine Zehnerzahlen, pp. 34–37.
const [plusTens, minusTens, fromHundred, fillTens, , backFromTen, tensRow, tensEuro] =
  wholeTens.formats;

/** Welche Zahlen sind dargestellt? 3 Z = 30, p. 34: tens to the number and back. */
const tensCount = format((r) => {
  const n = int(r, 1, 10);
  switch (int(r, 0, 3)) {
    case 0:
      return q(`${n} T = □`, n * 10);
    case 1:
      return q(`□ T = ${n * 10}`, n);
    case 2:
      return q(`${n * 10} = □ T`, n);
    default:
      return q(`□ = ${n} T`, n * 10);
  }
});

/** Zehnernachbarn, p. 34: the ten before and the ten after 50 are 40 and 60. */
const tenNeighbours = format((r) => {
  const n = int(r, 1, 9) * 10;
  switch (int(r, 0, 3)) {
    case 0:
      return q(`${n} + 10 = □`, n + 10);
    case 1:
      return n === 10 ? null : q(`${n} − 10 = □`, n - 10);
    case 2:
      return n === 10 ? null : q(`□ + 10 = ${n}`, n - 10);
    default:
      return q(`□ − 10 = ${n}`, n + 10);
  }
});

/** Einerrechnung and Zehnerrechnung, p. 35: 4 + 3 = 7, so 4 T + 3 T = 7 T = 70. */
const tensAsTens = format((r) => {
  const a = int(r, 1, 9);
  const b = int(r, 1, 10 - a);
  return r() < 0.5 ? q(`${a} T + ${b} T = □ T`, a + b) : q(`${a} T + ${b} T = □`, (a + b) * 10);
});

/** Rechenmauern with whole tens, p. 36: three bricks below, the top brick at most 100. */
const tenWall = format((r) => {
  const b = int(r, 1, 4);
  const a = int(r, 1, 9 - 2 * b);
  const c = int(r, 1, 10 - 2 * b - a);
  const [left, middle, right] = [a * 10, b * 10, c * 10];
  const top = left + 2 * middle + right;
  return r() < 0.5
    ? q(`(${left} + ${middle}) + (${middle} + ${right}) = □`, top)
    : q(`(${left} + ${middle}) + □ = ${top}`, middle + right);
});

// Rechnen bis 100 mit Euro, pp. 38–39.
const [entrance, exactNotes, changeBack, , bigPictures, picturesOnes, whatCost, severalNotes] =
  euroTo100.formats;

// Mathe-Check 2, p. 41.
const [
  line,
  checkSnatch,
  checkSnatchAcross,
  checkFacts,
  checkWhich,
  checkEntrance,
  compareFacts,
  checkFromHundred,
  checkToHundred,
] = check.formats;

/** Trage die fehlenden Zahlen ein, p. 41: the tens on the number line, a gap anywhere. */
const tensLine = format((r) => {
  const start = int(r, 0, 6) * 10;
  return row(
    [0, 1, 2, 3, 4].map((i) => start + i * 10),
    int(r, 0, 4),
  );
});

/** Setze > oder < ein, p. 41: the number between two neighbouring facts, 5 · 2 and 6 · 2. */
const factsBetween = format((r) => {
  const n = int(r, 0, 9);
  return r() < 0.5
    ? q(`${n} × 2 < □ < ${n + 1} × 2`, 2 * n + 1)
    : q(`${n + 1} × 2 > □ > ${n} × 2`, 2 * n + 1);
});

/** Rechenpäckchen, p. 41: 0 + □ = 100, 20 + □ = 100, also with the gap in front. */
const gapToHundred = format((r) => {
  const a = int(r, 0, 9) * 10;
  return q(`□ + ${a} = 100`, 100 - a);
});

export const chapter2Steps: StepPlans = {
  // p. 22, the sausage story and exercise 1: 8 − □ = 5, 7 − □ = 5, 13 − □ = 10, 15 − □ = 11.
  'zr2-22-1': { distinct: 30, formats: [snatch!] },
  // p. 22, the "R: … A: …" of exercise 1 and Tamsin's 10 € in exercise 2: things and money,
  // and the Minusrechnung that checks a Minusergänzung.
  'zr2-22-2': { distinct: 30, formats: [snatchThings!, snatchCheck!] },
  // p. 22, exercises 2–3: Finde die passenden Rechenzeichen, 20 ○ □ = 15 but 14 ○ □ = 17.
  'zr2-22-3': { distinct: 30, formats: [whichSign!, snatch!] },
  // p. 22, exercise 2 ("Gestern lagen 19 Kekse … heute nur noch 15") taken further: what was
  // taken across ten, and how many there were before.
  'zr2-22-4': { distinct: 30, formats: [snatchAcross!, before!] },
  // p. 23, exercises 1–3: größer als, 10 € buys more than 5 €, 10 minutes last longer.
  'zr2-23-1': { distinct: 30, formats: [betweenDown!, greaterUnits] },
  // p. 24, exercises 1–4: kleiner als, 4 kg are lighter than 10 kg, 4 m shorter than 10 m.
  'zr2-23-2': { distinct: 30, formats: [between!, lessUnits] },
  // p. 25, exercises 1–2: Setze > oder < ein, numbers to 20 and things (1 m, 6 m, 2 m).
  'zr2-23-3': { distinct: 30, formats: [between!, betweenDown!, betweenUnits!] },
  // p. 25, exercises 3–4: >, < oder =, 7 + 2 < 10, 20 − 7 = 13, and the Rechenpäckchen.
  'zr2-23-4': { distinct: 30, formats: [sumOneSide!, sumBothSides!, sumEquals!] },
  // p. 25, exercise 5: Zahlenrätsel, "Meine Zahl ist um 3 größer als 15".
  'zr2-23-5': { distinct: 30, formats: [riddle!] },
  // pp. 26–27: Wie oft mal? Then Malnehmen, "Wie oft mal die Menge?" and the Menge in each Mal.
  'zr2-26-1': { distinct: 30, formats: [howOftenSet!, theSet!] },
  // p. 28, exercises 1–2: Lege und rechne, 3 · 2 = □, and the muffins on the plates.
  'zr2-26-2': { distinct: 30, formats: [layAndCount!] },
  // p. 29, the eggs and exercise 1: the Plusrechnung 5 + 5 + 5 + 5 and the Malrechnung 4 · 5.
  'zr2-26-3': { distinct: 30, formats: [plusSum!, layAndCount!] },
  // p. 29, exercise 2: Rechne! Was fällt dir auf? 3 · 2 and 2 · 3, the Tauschaufgabe.
  'zr2-26-4': { distinct: 30, formats: [swapSets!, swapPlus] },
  // p. 30, Sachprobleme: the snail creeps 3 m an hour, 2 cars' tyres, the box of sausages.
  'zr2-26-5': { distinct: 30, formats: [snail!, packs!] },
  // p. 31, exercises 1–3: lay and count the twos, the results on the number line, how often 2.
  'zr2-31-1': { distinct: 30, formats: [facts!, numberLine!, howOften!] },
  // p. 31, exercise 4 and the swap facts: doubling a fact, 2 × 7 = □ × 2, the second ten.
  'zr2-31-2': { distinct: 30, formats: [doubling!, swap!, secondTen!] },
  // p. 32, exercise 2: Nachbaraufgaben, one more or one fewer 2 than a fact you know.
  'zr2-31-3': { distinct: 30, formats: [neighbours!, facts!] },
  // p. 32, exercises 3 and 5: which times fact gives 14? Probiert! □ × 2 + 1 = 19.
  'zr2-31-4': { distinct: 30, formats: [which!, tryIt!] },
  // p. 33, the toilet rolls: 5 packs of 10 and 4 left over, so the number is 54.
  'zr2-33-1': { distinct: 30, formats: [packsLoose!] },
  // p. 33, exercise 1: always 10 in a pack, how many packs are there?
  'zr2-33-2': { distinct: 30, formats: [howManyPacks!] },
  // p. 33, exercise 1: how many are left over after packing?
  'zr2-33-3': { distinct: 30, formats: [howManyLeft!] },
  // p. 33, exercise 1: whole packs only (40 rolls are 4 packs), and loose ones for another pack.
  'zr2-33-4': { distinct: 30, formats: [wholePacks!, extraPack!] },
  // p. 33, exercise 1: pack the loose ones again, 2 packs and 13 rolls are 3 packs and 3.
  'zr2-33-5': { distinct: 30, formats: [rebundle!] },
  // p. 34, exercises 1–2: Welche Zahlen sind dargestellt? 3 Z = 30; draw fünfzig, neunzig.
  'zr2-34-1': { distinct: 30, formats: [tensCount] },
  // p. 34, exercise 4: Suche den kleineren und größeren Zehnernachbarn von 50, 60, 90, 40.
  'zr2-34-2': { distinct: 30, formats: [tenNeighbours] },
  // p. 35: Einerrechnung and Zehnerrechnung, 40 + 10, 70 + 20 in the Hunderterfeld.
  'zr2-34-3': { distinct: 30, formats: [plusTens!, tensAsTens] },
  // p. 36, exercises 2–3: Von 100 weg, the Rechenpäckchen 100 − 10, 90 − 10, 80 − 10.
  'zr2-34-4': { distinct: 30, formats: [fromHundred!, tensRow!] },
  // p. 36, exercise 4: Rechenmauern with whole tens and 100 at the top. Probiere!
  'zr2-34-5': { distinct: 30, formats: [tenWall] },
  // p. 37, exercises 1–2: "Titus hat 50 € gespart" and minus 10 €; 100 − 30, 80 − 40.
  'zr2-34-6': { distinct: 30, formats: [tensEuro!, minusTens!] },
  // p. 37, exercises 4–5: Ergänze! 30 + □ = 70, 50 + □ = 100; and back, 100 − □ = 50.
  'zr2-34-7': { distinct: 30, formats: [fillTens!, backFromTen!] },
  // p. 38, exercises 1–2: Schaubilder, a picture for 1, 10, 20 or 50 kg and 1, 10 or 50 l.
  'zr2-39-1': { distinct: 30, formats: [bigPictures!, picturesOnes!] },
  // p. 39, exercise 1: Auf in den Zirkus! Grown-ups 20 €, children 10 €: the family pays.
  'zr2-39-2': { distinct: 30, formats: [entrance!] },
  // p. 39, exercise 2: pay exactly with 50, 20 and 10 € notes.
  'zr2-39-3': { distinct: 30, formats: [exactNotes!] },
  // p. 39, exercise 3: Wie viel Geld bekommt jede Familie zurück? 100 − 70, 50 − 30, and
  // 50 € paid with three 20-euro notes.
  'zr2-39-4': { distinct: 30, formats: [changeBack!, whatCost!, severalNotes!] },
  // p. 41, exercise 1: Trage die fehlenden Zahlen ein, the tens from 0 to 100.
  'zr2-41-1': { distinct: 30, formats: [line!, tensLine] },
  // p. 41, exercise 2: Gestern 12 Äpfel, heute nur noch 8.
  'zr2-41-2': { distinct: 30, formats: [checkSnatch!, checkSnatchAcross!] },
  // p. 41, exercises 3 and 7: Welche Malrechnung mit 2 passt? 18 = □ · 2; 7 horses' ears.
  'zr2-41-3': { distinct: 30, formats: [checkFacts!, checkWhich!] },
  // p. 41, exercise 4: Eintritt beim Ritterfest, grown-ups 20 €, children 10 €.
  'zr2-41-4': { distinct: 30, formats: [checkEntrance!] },
  // p. 41, exercise 5: Setze > oder < ein, 5 · 2 and 11, 9 · 2 and 20.
  'zr2-41-5': { distinct: 30, formats: [compareFacts!, factsBetween] },
  // p. 41, exercise 6: Rechenpäckchen, 100 − 10, 0 + □ = 100, 100 − □ = 80.
  'zr2-41-6': { distinct: 30, formats: [checkFromHundred!, checkToHundred!, gapToHundred] },
};
