import { format, int, pick, q } from '../formats';
import type { LessonStep } from '../steps';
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

/** Chapter 2's practice levels, lesson by lesson in book order (see ../steps.ts). */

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

export const chapter2Steps: readonly LessonStep[] = [
  {
    // p. 22, the sausage story and exercise 1: 8 − □ = 5, 7 − □ = 5, 13 − □ = 10, 15 − □ = 11.
    id: 'zr2-22-1',
    pages: '22',
    example: '8 − □ = 5',
    title: {
      en: 'Snatch stories: how many?',
      de: 'Stibitzgeschichten: wie viele?',
      es: 'Historias de robos: ¿cuántos?',
      fr: 'Chapardages : combien ?',
    },
    plan: { distinct: 30, formats: [snatch!] },
  },
  {
    // p. 22, the "R: … A: …" of exercise 1 and Tamsin's 10 € in exercise 2: things and money,
    // and the Minusrechnung that checks a Minusergänzung.
    id: 'zr2-22-2',
    pages: '22',
    example: '10 € − □ € = 6 €',
    title: {
      en: 'Snatch stories: with things',
      de: 'Stibitzgeschichten mit Dingen',
      es: 'Historias de robos: con cosas',
      fr: 'Chapardages : avec des objets',
    },
    plan: { distinct: 30, formats: [snatchThings!, snatchCheck!] },
  },
  {
    // p. 22, exercises 2–3: Finde die passenden Rechenzeichen, 20 ○ □ = 15 but 14 ○ □ = 17.
    id: 'zr2-22-3',
    pages: '22',
    example: '14 + □ = 17',
    title: {
      en: 'Snatch stories: plus or minus?',
      de: 'Stibitzgeschichten: plus oder minus?',
      es: 'Historias de robos: ¿más o menos?',
      fr: 'Chapardages : plus ou moins ?',
    },
    plan: { distinct: 30, formats: [whichSign!, snatch!] },
  },
  {
    // p. 22, exercise 2 ("Gestern lagen 19 Kekse … heute nur noch 15") taken further: what was
    // taken across ten, and how many there were before.
    id: 'zr2-22-4',
    pages: '22',
    example: '14 − □ = 8',
    title: {
      en: 'Snatch stories: across ten',
      de: 'Stibitzgeschichten über 10',
      es: 'Historias de robos: pasar del 10',
      fr: 'Chapardages : passer 10',
    },
    plan: { distinct: 30, formats: [snatchAcross!, before!] },
  },
  {
    // p. 23, exercises 1–3: größer als, 10 € buys more than 5 €, 10 minutes last longer.
    id: 'zr2-23-1',
    pages: '23',
    example: '9 > □ > 7',
    title: {
      en: 'Comparing: greater than',
      de: 'Vergleichen: größer als',
      es: 'Comparar: mayor que',
      fr: 'Comparer : plus grand que',
    },
    plan: { distinct: 30, formats: [betweenDown!, greaterUnits] },
  },
  {
    // p. 24, exercises 1–4: kleiner als, 4 kg are lighter than 10 kg, 4 m shorter than 10 m.
    id: 'zr2-23-2',
    pages: '24',
    example: '4 kg < □ kg < 6 kg',
    title: {
      en: 'Comparing: less than',
      de: 'Vergleichen: kleiner als',
      es: 'Comparar: menor que',
      fr: 'Comparer : plus petit que',
    },
    plan: { distinct: 30, formats: [between!, lessUnits] },
  },
  {
    // p. 25, exercises 1–2: Setze > oder < ein, numbers to 20 and things (1 m, 6 m, 2 m).
    id: 'zr2-23-3',
    pages: '25',
    example: '12 < □ < 14',
    title: {
      en: 'Comparing: greater or less',
      de: 'Vergleichen: größer oder kleiner',
      es: 'Comparar: mayor o menor',
      fr: 'Comparer : plus grand ou plus petit',
    },
    plan: { distinct: 30, formats: [between!, betweenDown!, betweenUnits!] },
  },
  {
    // p. 25, exercises 3–4: >, < oder =, 7 + 2 < 10, 20 − 7 = 13, and the Rechenpäckchen.
    id: 'zr2-23-4',
    pages: '25',
    example: '7 + 2 < □ < 11',
    title: {
      en: 'Comparing sums',
      de: 'Vergleichen: Rechnungen',
      es: 'Comparar cuentas',
      fr: 'Comparer des calculs',
    },
    plan: { distinct: 30, formats: [sumOneSide!, sumBothSides!, sumEquals!] },
  },
  {
    // p. 25, exercise 5: Zahlenrätsel, "Meine Zahl ist um 3 größer als 15".
    id: 'zr2-23-5',
    pages: '25',
    example: '□ = 15 + 3',
    title: {
      en: 'Number riddles',
      de: 'Zahlenrätsel',
      es: 'Adivinanzas de números',
      fr: 'Devinettes de nombres',
    },
    plan: { distinct: 30, formats: [riddle!] },
  },
  {
    // pp. 26–27: Wie oft mal? Then Malnehmen, "Wie oft mal die Menge?" and the Menge in each Mal.
    id: 'zr2-26-1',
    pages: '26–27',
    example: '4 + 4 + 4 = □ × 4',
    title: {
      en: 'Times: how often?',
      de: 'Mal: wie oft mal die Menge?',
      es: 'Por: ¿cuántas veces?',
      fr: 'Fois : combien de fois ?',
    },
    plan: { distinct: 30, formats: [howOftenSet!, theSet!] },
  },
  {
    // p. 28, exercises 1–2: Lege und rechne, 3 · 2 = □, and the muffins on the plates.
    id: 'zr2-26-2',
    pages: '28',
    example: '3 × 2 = □',
    title: {
      en: 'Times: lay and count',
      de: 'Malrechnungen: Lege und rechne',
      es: 'Por: coloca y cuenta',
      fr: 'Fois : pose et compte',
    },
    plan: { distinct: 30, formats: [layAndCount!] },
  },
  {
    // p. 29, the eggs and exercise 1: the Plusrechnung 5 + 5 + 5 + 5 and the Malrechnung 4 · 5.
    id: 'zr2-26-3',
    pages: '29',
    example: '5 + 5 + 5 + 5 = □',
    title: {
      en: 'Times: plus and times',
      de: 'Plus- und Malrechnungen',
      es: 'Por: sumas y multiplicaciones',
      fr: 'Fois : plus et fois',
    },
    plan: { distinct: 30, formats: [plusSum!, layAndCount!] },
  },
  {
    // p. 29, exercise 2: Rechne! Was fällt dir auf? 3 · 2 and 2 · 3, the Tauschaufgabe.
    id: 'zr2-26-4',
    pages: '29',
    example: '3 × 2 = 2 × □',
    title: {
      en: 'Times: swap facts',
      de: 'Mal: Tauschaufgaben',
      es: 'Por: cambia el orden',
      fr: 'Fois : on échange',
    },
    plan: { distinct: 30, formats: [swapSets!, swapPlus] },
  },
  {
    // p. 30, Sachprobleme: the snail creeps 3 m an hour, 2 cars' tyres, the box of sausages.
    id: 'zr2-26-5',
    pages: '30',
    example: '2 × 3 m = □ m',
    title: {
      en: 'Times: word problems',
      de: 'Mal: Sachprobleme',
      es: 'Por: problemas',
      fr: 'Fois : problèmes',
    },
    plan: { distinct: 30, formats: [snail!, packs!] },
  },
  {
    // p. 31, exercises 1–3: lay and count the twos, the results on the number line, how often 2.
    id: 'zr2-31-1',
    pages: '31',
    example: '6 × 2 = □',
    title: {
      en: 'Twos: lay and count',
      de: 'Malreihe 2: Lege und rechne',
      es: 'El 2: coloca y cuenta',
      fr: 'Le 2 : pose et compte',
    },
    plan: { distinct: 30, formats: [facts!, numberLine!, howOften!] },
  },
  {
    // p. 31, exercise 4 and the swap facts: doubling a fact, 2 × 7 = □ × 2, the second ten.
    id: 'zr2-31-2',
    pages: '31',
    example: '3 × 2 + 3 × 2 = □ × 2',
    title: {
      en: 'Twos: double and swap',
      de: 'Malreihe 2: Verdoppeln und tauschen',
      es: 'El 2: dobla y cambia',
      fr: 'Le 2 : double et échange',
    },
    plan: { distinct: 30, formats: [doubling!, swap!, secondTen!] },
  },
  {
    // p. 32, exercise 2: Nachbaraufgaben, one more or one fewer 2 than a fact you know.
    id: 'zr2-31-3',
    pages: '32',
    example: '6 × 2 + 2 = □ × 2',
    title: {
      en: 'Twos: neighbour facts',
      de: 'Malreihe 2: Nachbaraufgaben',
      es: 'El 2: operaciones vecinas',
      fr: 'Le 2 : calculs voisins',
    },
    plan: { distinct: 30, formats: [neighbours!, facts!] },
  },
  {
    // p. 32, exercises 3 and 5: which times fact gives 14? Probiert! □ × 2 + 1 = 19.
    id: 'zr2-31-4',
    pages: '32',
    example: '□ × 2 = 14',
    title: {
      en: 'Twos: which fact?',
      de: 'Malreihe 2: Welche Malrechnung?',
      es: 'El 2: ¿qué multiplicación?',
      fr: 'Le 2 : quelle multiplication ?',
    },
    plan: { distinct: 30, formats: [which!, tryIt!] },
  },
  {
    // p. 33, the toilet rolls: 5 packs of 10 and 4 left over, so the number is 54.
    id: 'zr2-33-1',
    pages: '33',
    example: '5 T 4 O = □',
    title: {
      en: 'Bundling: packs and left over',
      de: 'Bündeln: Packungen und übrig',
      es: 'Agrupar: paquetes y sueltos',
      fr: 'Grouper : paquets et restes',
    },
    plan: { distinct: 30, formats: [packsLoose!] },
  },
  {
    // p. 33, exercise 1: always 10 in a pack, how many packs are there?
    id: 'zr2-33-2',
    pages: '33',
    example: '54 = □ T 4 O',
    title: {
      en: 'Bundling: how many packs?',
      de: 'Bündeln: wie viele Packungen?',
      es: 'Agrupar: ¿cuántos paquetes?',
      fr: 'Grouper : combien de paquets ?',
    },
    plan: { distinct: 30, formats: [howManyPacks!] },
  },
  {
    // p. 33, exercise 1: how many are left over after packing?
    id: 'zr2-33-3',
    pages: '33',
    example: '54 = 5 T □ O',
    title: {
      en: 'Bundling: how many left?',
      de: 'Bündeln: wie viele bleiben übrig?',
      es: 'Agrupar: ¿cuántos sobran?',
      fr: 'Grouper : combien en reste-t-il ?',
    },
    plan: { distinct: 30, formats: [howManyLeft!] },
  },
  {
    // p. 33, exercise 1: whole packs only (40 rolls are 4 packs), and loose ones for another pack.
    id: 'zr2-33-4',
    pages: '33',
    example: '40 O = □ T',
    title: {
      en: 'Bundling: full packs',
      de: 'Bündeln: volle Packungen',
      es: 'Agrupar: paquetes llenos',
      fr: 'Grouper : paquets pleins',
    },
    plan: { distinct: 30, formats: [wholePacks!, extraPack!] },
  },
  {
    // p. 33, exercise 1: pack the loose ones again, 2 packs and 13 rolls are 3 packs and 3.
    id: 'zr2-33-5',
    pages: '33',
    example: '2 T 13 O = □ T 3 O',
    title: {
      en: 'Bundling: pack again',
      de: 'Bündeln: neu bündeln',
      es: 'Agrupar: vuelve a agrupar',
      fr: 'Grouper : regrouper',
    },
    plan: { distinct: 30, formats: [rebundle!] },
  },
  {
    // p. 34, exercises 1–2: Welche Zahlen sind dargestellt? 3 Z = 30; draw fünfzig, neunzig.
    id: 'zr2-34-1',
    pages: '34',
    example: '3 T = □',
    title: {
      en: 'Whole tens: how many tens?',
      de: 'Reine Zehner: wie viele Zehner?',
      es: 'Decenas: ¿cuántas hay?',
      fr: 'Dizaines : combien ?',
    },
    plan: { distinct: 30, formats: [tensCount] },
  },
  {
    // p. 34, exercise 4: Suche den kleineren und größeren Zehnernachbarn von 50, 60, 90, 40.
    id: 'zr2-34-2',
    pages: '34',
    example: '50 + 10 = □',
    title: {
      en: 'Whole tens: neighbours',
      de: 'Reine Zehner: Zehnernachbarn',
      es: 'Decenas: vecinas',
      fr: 'Dizaines : voisines',
    },
    plan: { distinct: 30, formats: [tenNeighbours] },
  },
  {
    // p. 35: Einerrechnung and Zehnerrechnung, 40 + 10, 70 + 20 in the Hunderterfeld.
    id: 'zr2-34-3',
    pages: '35',
    example: '4 T + 3 T = □ T',
    title: {
      en: 'Whole tens: plus',
      de: 'Plusrechnen mit reinen Zehnern',
      es: 'Decenas: sumar',
      fr: 'Dizaines : additionner',
    },
    plan: { distinct: 30, formats: [plusTens!, tensAsTens] },
  },
  {
    // p. 36, exercises 2–3: Von 100 weg, the Rechenpäckchen 100 − 10, 90 − 10, 80 − 10.
    id: 'zr2-34-4',
    pages: '36',
    example: '100 − 30 = □',
    title: {
      en: 'Whole tens: from 100',
      de: 'Von 100 weg',
      es: 'Decenas: desde 100',
      fr: 'Dizaines : depuis 100',
    },
    plan: { distinct: 30, formats: [fromHundred!, tensRow!] },
  },
  {
    // p. 36, exercise 4: Rechenmauern with whole tens and 100 at the top. Probiere!
    id: 'zr2-34-5',
    pages: '36',
    example: '(50 + 10) + (10 + 30) = □',
    title: {
      en: 'Whole tens: number walls',
      de: 'Reine Zehner: Rechenmauern',
      es: 'Decenas: muros de números',
      fr: 'Dizaines : murs de nombres',
    },
    plan: { distinct: 30, formats: [tenWall] },
  },
  {
    // p. 37, exercises 1–2: "Titus hat 50 € gespart" and minus 10 €; 100 − 30, 80 − 40.
    id: 'zr2-34-6',
    pages: '37',
    example: '50 € − 10 € = □ €',
    title: {
      en: 'Whole tens: minus',
      de: 'Minusrechnen mit reinen Zehnern',
      es: 'Decenas: restar',
      fr: 'Dizaines : soustraire',
    },
    plan: { distinct: 30, formats: [tensEuro!, minusTens!] },
  },
  {
    // p. 37, exercises 4–5: Ergänze! 30 + □ = 70, 50 + □ = 100; and back, 100 − □ = 50.
    id: 'zr2-34-7',
    pages: '37',
    example: '30 + □ = 70',
    title: {
      en: 'Whole tens: fill up',
      de: 'Reine Zehner: Ergänzen',
      es: 'Decenas: completa',
      fr: 'Dizaines : compléter',
    },
    plan: { distinct: 30, formats: [fillTens!, backFromTen!] },
  },
  {
    // p. 38, exercises 1–2: Schaubilder, a picture for 1, 10, 20 or 50 kg and 1, 10 or 50 l.
    id: 'zr2-39-1',
    pages: '38',
    example: '10 kg + 20 kg + 20 kg = □ kg',
    title: {
      en: 'Picture values: kg and l',
      de: 'Schaubilder: Kilogramm und Liter',
      es: 'Pictogramas: kg y l',
      fr: 'Pictogrammes : kg et l',
    },
    plan: { distinct: 30, formats: [bigPictures!, picturesOnes!] },
  },
  {
    // p. 39, exercise 1: Auf in den Zirkus! Grown-ups 20 €, children 10 €: the family pays.
    id: 'zr2-39-2',
    pages: '39',
    example: '20 € + 10 € + 10 € = □ €',
    title: {
      en: 'Euros: circus tickets',
      de: 'Euro: Eintritt im Zirkus',
      es: 'Euros: entradas del circo',
      fr: 'Euros : billets de cirque',
    },
    plan: { distinct: 30, formats: [entrance!] },
  },
  {
    // p. 39, exercise 2: pay exactly with 50, 20 and 10 € notes.
    id: 'zr2-39-3',
    pages: '39',
    example: '50 € + □ € + 10 € = 80 €',
    title: {
      en: 'Euros: pay exactly',
      de: 'Euro: genau bezahlen',
      es: 'Euros: paga justo',
      fr: 'Euros : payer juste',
    },
    plan: { distinct: 30, formats: [exactNotes!] },
  },
  {
    // p. 39, exercise 3: Wie viel Geld bekommt jede Familie zurück? 100 − 70, 50 − 30, and
    // 50 € paid with three 20-euro notes.
    id: 'zr2-39-4',
    pages: '39',
    example: '100 € − 70 € = □ €',
    title: {
      en: 'Euros: change',
      de: 'Euro: Wechselgeld',
      es: 'Euros: el cambio',
      fr: 'Euros : la monnaie',
    },
    plan: { distinct: 30, formats: [changeBack!, whatCost!, severalNotes!] },
  },
  {
    // p. 41, exercise 1: Trage die fehlenden Zahlen ein, the tens from 0 to 100.
    id: 'zr2-41-1',
    pages: '41',
    example: '30, 40, □, 60, 70',
    title: {
      en: 'Check 2: tens on the line',
      de: 'Mathe-Check 2: Zahlenstrahl',
      es: 'Repaso 2: recta numérica',
      fr: 'Bilan 2 : droite numérique',
    },
    plan: { distinct: 30, formats: [line!, tensLine] },
  },
  {
    // p. 41, exercise 2: Gestern 12 Äpfel, heute nur noch 8.
    id: 'zr2-41-2',
    pages: '41',
    example: '12 − □ = 8',
    title: {
      en: 'Check 2: snatch stories',
      de: 'Mathe-Check 2: Stibitzgeschichten',
      es: 'Repaso 2: historias de robos',
      fr: 'Bilan 2 : chapardages',
    },
    plan: { distinct: 30, formats: [checkSnatch!, checkSnatchAcross!] },
  },
  {
    // p. 41, exercises 3 and 7: Welche Malrechnung mit 2 passt? 18 = □ · 2; 7 horses' ears.
    id: 'zr2-41-3',
    pages: '41',
    example: '18 = □ × 2',
    title: {
      en: 'Check 2: twos',
      de: 'Mathe-Check 2: Malreihe 2',
      es: 'Repaso 2: el 2',
      fr: 'Bilan 2 : le 2',
    },
    plan: { distinct: 30, formats: [checkFacts!, checkWhich!] },
  },
  {
    // p. 41, exercise 4: Eintritt beim Ritterfest, grown-ups 20 €, children 10 €.
    id: 'zr2-41-4',
    pages: '41',
    example: '20 € + 20 € + 10 € + 10 € = □ €',
    title: {
      en: 'Check 2: tickets',
      de: 'Mathe-Check 2: Eintritt',
      es: 'Repaso 2: entradas',
      fr: 'Bilan 2 : les billets',
    },
    plan: { distinct: 30, formats: [checkEntrance!] },
  },
  {
    // p. 41, exercise 5: Setze > oder < ein, 5 · 2 and 11, 9 · 2 and 20.
    id: 'zr2-41-5',
    pages: '41',
    example: '5 × 2 < □ < 6 × 2',
    title: {
      en: 'Check 2: greater or less',
      de: 'Mathe-Check 2: größer oder kleiner',
      es: 'Repaso 2: mayor o menor',
      fr: 'Bilan 2 : plus grand ou plus petit',
    },
    plan: { distinct: 30, formats: [compareFacts!, factsBetween] },
  },
  {
    // p. 41, exercise 6: Rechenpäckchen, 100 − 10, 0 + □ = 100, 100 − □ = 80.
    id: 'zr2-41-6',
    pages: '41',
    example: '100 − □ = 80',
    title: {
      en: 'Check 2: to and from 100',
      de: 'Mathe-Check 2: Rechenpäckchen',
      es: 'Repaso 2: hasta y desde 100',
      fr: 'Bilan 2 : vers et depuis 100',
    },
    plan: { distinct: 30, formats: [checkFromHundred!, checkToHundred!, gapToHundred] },
  },
];
