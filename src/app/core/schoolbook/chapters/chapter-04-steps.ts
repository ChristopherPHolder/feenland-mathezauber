import { format, int, pick, q } from '../formats';
import type { LessonStep } from '../steps';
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

/** Chapter 4's practice levels, lesson by lesson in book order (see ../steps.ts). */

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

export const chapter4Steps: readonly LessonStep[] = [
  // ------------------------------------------------------------------ Malreihe von 1, p. 69
  {
    // p. 69 Einstieg, ex. 1 and 5: Reiko takes 6-mal 1 Radieschen; lay 3 · 1, 8 · 1; Rechenbäume.
    id: 'zr2-69-1',
    pages: '69',
    example: '8 × 1 = □',
    title: {
      en: 'Ones: lay and work out',
      de: 'Malreihe 1: Lege und rechne',
      es: 'El 1: coloca y calcula',
      fr: 'Le 1 : pose et calcule',
    },
    plan: { distinct: 30, formats: [oneFacts!, oneFirst!, oneMissing!] },
  },
  {
    // p. 69 ex. 2–3: which story fits 7 · 1, and 3 · 1 is not 3 + 1 or 3 − 1.
    id: 'zr2-69-2',
    pages: '69',
    example: '□ = 3 × 1',
    title: {
      en: 'Ones: times or plus?',
      de: 'Malreihe 1: Mal oder Plus?',
      es: 'El 1: ¿por o más?',
      fr: 'Le 1 : fois ou plus ?',
    },
    plan: { distinct: 30, formats: [timesOrPlus!, oneWays] },
  },
  {
    // p. 69 ex. 4: Schreibe die Plus- oder die Malaufgabe, 1 + 1 + 1 + 1 + 1 and 2 + 2 + 2.
    id: 'zr2-69-3',
    pages: '69',
    example: '2 + 2 + 2 = 3 × □',
    title: {
      en: 'Ones: plus to times',
      de: 'Malreihe 1: Plus- und Malaufgabe',
      es: 'El 1: de suma a por',
      fr: 'Le 1 : de plus à fois',
    },
    plan: { distinct: 30, formats: [plusToTimes, repeatTables!, onesAdded!] },
  },
  {
    // p. 69 ex. 6: find the 1 table among 2 · 1, 1 · 5, 3 · 10, 9 · 1.
    id: 'zr2-69-4',
    pages: '69',
    example: '3 × 10 = □',
    title: {
      en: 'Ones: among the tables',
      de: 'Malreihe 1: Kreise ein',
      es: 'El 1: entre las tablas',
      fr: 'Le 1 : parmi les tables',
    },
    plan: { distinct: 30, formats: [tablesMixed!, same!] },
  },

  // ------------------------------------------------------------------ Malreihe von 0, p. 71
  {
    // p. 71 Einstieg, ex. 1–2: 8 mal 0 Salzstangerl, Mama takes 4-mal nothing; 8 · 0, □ = 5 · 0.
    id: 'zr2-71-1',
    pages: '71',
    example: '□ = 5 × 0',
    title: {
      en: 'Zeros: nothing at all',
      de: 'Malreihe 0: Nichts genommen',
      es: 'El 0: nada',
      fr: 'Le 0 : rien du tout',
    },
    plan: { distinct: 30, formats: [zeroFacts!, zeroFirst!] },
  },
  {
    // p. 71 ex. 2: □ = 1 · 0 next to the 1 table of p. 69, and the swap 0 · 6 = 6 · □.
    id: 'zr2-71-2',
    pages: '71',
    example: '□ × 1 = 6',
    title: {
      en: 'Zeros: with the ones',
      de: 'Malreihe 0: Mit der Malreihe 1',
      es: 'El 0: con el 1',
      fr: 'Le 0 : avec le 1',
    },
    plan: { distinct: 30, formats: [oneAgain!, zeroSwap!] },
  },
  {
    // p. 71 ex. 3: Wie viel liegt auf dem Teller? Empty plates, 5 plates with 2 cherries.
    id: 'zr2-71-3',
    pages: '71',
    example: '5 × 2 = □',
    title: {
      en: 'Zeros: on the plates',
      de: 'Malreihe 0: Auf dem Teller',
      es: 'El 0: en los platos',
      fr: 'Le 0 : dans les assiettes',
    },
    plan: { distinct: 30, formats: [plates!, platesResultFirst!] },
  },
  {
    // p. 71 ex. 3: the empty and the full plates together.
    id: 'zr2-71-4',
    pages: '71',
    example: '3 × 0 + 4 × 2 = □',
    title: {
      en: 'Zeros: empty and full',
      de: 'Malreihe 0: Leer und voll',
      es: 'El 0: vacíos y llenos',
      fr: 'Le 0 : vides et pleines',
    },
    plan: { distinct: 30, formats: [emptyAndFull!] },
  },

  // ----------------------------------------- Plus and minus without crossing a ten, pp. 72–73
  {
    // p. 72 Einstieg, ex. 1–2: 43 € + 2 €; Einer- und Zehnerrechnung, 4 + 1 and 74 + 1.
    id: 'zr2-72-1',
    pages: '72',
    example: '71 + 6 = 70 + □',
    title: {
      en: 'Plus: ones and tens',
      de: 'Plusrechnen: Einer- und Zehnerrechnung',
      es: 'Suma: unidades y decenas',
      fr: 'Addition : unités et dizaines',
    },
    // Page 72 only: no minus with two-digit numbers yet.
    plan: { distinct: 30, knowledge: (known) => known, formats: [plusMoney, plusTensAndOnes] },
  },
  {
    // p. 72 ex. 3–4 and 6: Rechne! 23 + 6, the + 6 table, the Tauschaufgabe 2 + 87.
    id: 'zr2-72-2',
    pages: '72',
    example: '2 + 87 = □',
    title: {
      en: 'Plus: work it out',
      de: 'Plusrechnen: Rechne!',
      es: 'Suma: calcula',
      fr: 'Addition : calcule',
    },
    plan: { distinct: 30, knowledge: (known) => known, formats: [plusSmall!, plusSwap!] },
  },
  {
    // p. 73 Einstieg, ex. 1–2: 37 € − 5 €; Einer- und Zehnerrechnung, 6 − 2 and 76 − 2.
    id: 'zr2-72-3',
    pages: '73',
    example: '85 − 3 = □',
    title: {
      en: 'Minus: ones and tens',
      de: 'Minusrechnen: Einer- und Zehnerrechnung',
      es: 'Resta: unidades y decenas',
      fr: 'Soustraction : unités et dizaines',
    },
    plan: { distinct: 30, formats: [minusSmall!, smallMoney!, tensAndOnes!] },
  },
  {
    // p. 73 ex. 3–5: Rechenpäckchen 39 − 4, 49 − 5; who has the same; the schoolbag.
    id: 'zr2-72-4',
    pages: '73',
    example: '49 − 5 = □',
    title: {
      en: 'Minus: compare results',
      de: 'Minusrechnen: Rechenpäckchen',
      es: 'Resta: compara',
      fr: 'Soustraction : compare',
    },
    plan: { distinct: 30, formats: [packages!, sameAmount!, twoSteps!] },
  },

  // ------------------------------------------------------------------- Ergänzungen, p. 74
  {
    // p. 74 Einstieg and ex. 1: Severin's steps, 6 + □ = 9 first, then 46 + □ = 49.
    id: 'zr2-74-1',
    pages: '74',
    example: '6 + □ = 9',
    title: {
      en: 'Fill up: the ones first',
      de: 'Ergänzen: Einerrechnung',
      es: 'Completa: las unidades',
      fr: 'Complète : les unités',
    },
    plan: { distinct: 30, formats: [fillSmall, fillTensOnes!] },
  },
  {
    // p. 74 ex. 2: Rechne! 82 + □ = 89, 47 + □ = 48.
    id: 'zr2-74-2',
    pages: '74',
    example: '82 + □ = 89',
    title: {
      en: 'Fill up: work it out',
      de: 'Ergänzen: Rechne!',
      es: 'Completa: calcula',
      fr: 'Complète : calcule',
    },
    plan: { distinct: 30, formats: [fillOnes!, fillMoney!] },
  },
  {
    // p. 74 ex. 3: Rechenpäckchen 31 + □ = 40, 42 + □ = 50, 53 + □ = 60.
    id: 'zr2-74-3',
    pages: '74',
    example: '42 + □ = 50',
    title: {
      en: 'Fill up: to the ten',
      de: 'Ergänzen: Bis zum Zehner',
      es: 'Completa: hasta la decena',
      fr: 'Complète : jusqu’à la dizaine',
    },
    plan: { distinct: 30, formats: [toNextTen!] },
  },
  {
    // p. 74 ex. 3: 41 + □ = 49, 42 + □ = 49, solved the other way: 49 − □ = 41, □ + 7 = 49.
    id: 'zr2-74-4',
    pages: '74',
    example: '49 − □ = 45',
    title: {
      en: 'Fill up: other way round',
      de: 'Ergänzen: Andersherum',
      es: 'Completa: al revés',
      fr: 'Complète : à l’envers',
    },
    plan: { distinct: 30, formats: [takeAwayTo!, gapFirst!] },
  },

  // -------------------------------------------- Gemischte Zehner und reine Zehner, pp. 75–76
  {
    // p. 75 Einstieg and ex. 1: 57 + 10, 34 + 10, 54 + 20.
    id: 'zr2-75-1',
    pages: '75',
    example: '54 + 20 = □',
    title: {
      en: 'Plus tens: work it out',
      de: 'Plus reine Zehner: Rechne!',
      es: 'Más decenas: calcula',
      fr: 'Plus dizaines : calcule',
    },
    // Page 75 only: whole tens are not taken away yet.
    plan: { distinct: 30, knowledge: (known) => known, formats: [plusWholeTens!] },
  },
  {
    // p. 75 ex. 2: Konrad has 13 € and gets 10 € every week.
    id: 'zr2-75-2',
    pages: '75',
    example: '13 € + 10 € + 10 € = □ €',
    title: {
      en: 'Plus tens: Konrad saves',
      de: 'Plus reine Zehner: Sparschwein',
      es: 'Más decenas: la hucha',
      fr: 'Plus dizaines : la tirelire',
    },
    plan: { distinct: 30, knowledge: (known) => known, formats: [plusTensMoney, konrad!] },
  },
  {
    // p. 75 ex. 3–4: Rechenpäckchen 32 + 10, 42 + 10, 52 …; the Tauschaufgabe 10 + 25.
    id: 'zr2-75-3',
    pages: '75',
    example: '20 + 27 = □',
    title: {
      en: 'Plus tens: swap',
      de: 'Plus reine Zehner: Tauschaufgabe',
      es: 'Más decenas: cambia',
      fr: 'Plus dizaines : échange',
    },
    plan: { distinct: 30, knowledge: (known) => known, formats: [tensSwap!, tensPackages!] },
  },
  {
    // p. 76 Einstieg, ex. 1 and 3: 68 − 30 with 10 € and 1 €, 67 − 30, □ = 68 − 30.
    id: 'zr2-75-4',
    pages: '76',
    example: '68 − 30 = □',
    title: {
      en: 'Minus tens: work it out',
      de: 'Minus reine Zehner: Rechne!',
      es: 'Menos decenas: calcula',
      fr: 'Moins dizaines : calcule',
    },
    plan: { distinct: 30, formats: [minusWholeTens!, tensMoney!, resultFirst!] },
  },
  {
    // p. 76 ex. 3–4: 71 − □ = 41, and the Denkfehler in 67 − 30.
    id: 'zr2-75-5',
    pages: '76',
    example: '71 − □ = 41',
    title: {
      en: 'Minus tens: thinking slips',
      de: 'Minus reine Zehner: Denkfehler',
      es: 'Menos decenas: errores',
      fr: 'Moins dizaines : erreurs',
    },
    plan: { distinct: 30, formats: [missingTen!, thinkingSlips!] },
  },

  // ------------------------------------------------------------ Gerecht verteilen, pp. 79–82
  {
    // p. 79 Einstieg and ex. 1: Verteile! 6 apples for 2, 8 pears for 4, 12 Krapfen for 3.
    id: 'zr2-79-1',
    pages: '79',
    example: '12 ÷ 3 = □',
    title: {
      en: 'Sharing: fair shares',
      de: 'Gerecht verteilen: Verteile!',
      es: 'Repartir: a partes iguales',
      fr: 'Partager : parts égales',
    },
    // Page 79 only: shares from pictures, no division sign facts or times sums for them yet.
    plan: { distinct: 30, knowledge: (known) => known, formats: [fairShare] },
  },
  {
    // p. 80 ex. 1–3: Umkehraufgaben, Oma gathers the flowers, 4 children with 2 marbles each.
    id: 'zr2-79-2',
    pages: '80',
    example: '4 × 2 = □',
    title: {
      en: 'Sharing: gather back',
      de: 'Verteilen: Umkehraufgaben',
      es: 'Repartir: al revés',
      fr: 'Partager : à l’envers',
    },
    // Page 80 gathers the shares in again with a times sum; the division sign is on page 81.
    plan: {
      distinct: 30,
      knowledge: (known) => ({ ...known, smallProducts: true }),
      formats: [gatherAgain!, gatherBack],
    },
  },
  {
    // p. 81 Einstieg, ex. 1–2: the Teilungszeichen, 8 : 2, 12 : 2, 9 : 3, 6 cars for 2 boys.
    id: 'zr2-79-3',
    pages: '81',
    example: '8 ÷ 2 = □',
    title: {
      en: 'Sharing: the ÷ sign',
      de: 'Teilungszeichen: geteilt durch',
      es: 'Repartir: el signo ÷',
      fr: 'Partager : le signe ÷',
    },
    plan: { distinct: 30, formats: [pictureShares!, tableShares!] },
  },
  {
    // p. 81 ex. 3: · or :? 9 bones for 3 dogs, Mia buys 4 ice creams at 2 €.
    id: 'zr2-79-4',
    pages: '81',
    example: '4 × 2 € = □ €',
    title: {
      en: 'Sharing: × or ÷?',
      de: 'Teilungszeichen: Mal oder geteilt?',
      es: 'Repartir: ¿× o ÷?',
      fr: 'Partager : × ou ÷ ?',
    },
    plan: { distinct: 30, formats: [timesOrShareStory, timesOrShare!] },
  },
  {
    // p. 82 Einstieg, ex. 1–2: Teilungsrechnung and Malrechnung, 15 : 5 = 3 because 5 · 3 = 15.
    id: 'zr2-79-5',
    pages: '82',
    example: '5 × □ = 15',
    title: {
      en: 'Sharing: times checks it',
      de: 'Teilungsaufgaben: Malrechnung',
      es: 'Repartir: comprueba',
      fr: 'Partager : vérifie',
    },
    plan: { distinct: 30, formats: [pictureCheck!, tableCheck!] },
  },

  // ------------------------------------------------------------------- Mathe-Check 4, p. 84
  {
    // p. 84 ex. 1: Pia's diagram, hours of sunshine on two days together.
    id: 'zr2-84-1',
    pages: '84',
    example: '4 h + 5 h = □ h',
    title: {
      en: 'Check: the diagram',
      de: 'Mathe-Check: Diagramm',
      es: 'Repaso: el diagrama',
      fr: 'Bilan : le diagramme',
    },
    plan: { distinct: 30, formats: [sunHours] },
  },
  {
    // p. 84 ex. 2: Finde die passende Malrechnung, 6-mal nichts, 4-mal fünf Fischstäbchen.
    id: 'zr2-84-2',
    pages: '84',
    example: '4 × 5 = □',
    title: {
      en: 'Check: times stories',
      de: 'Mathe-Check: Malrechnungen',
      es: 'Repaso: multiplicaciones',
      fr: 'Bilan : multiplications',
    },
    plan: { distinct: 30, formats: [storyTimes!] },
  },
  {
    // p. 84 ex. 3: 55 + 3, 86 − 4, 63 + □ = 66.
    id: 'zr2-84-3',
    pages: '84',
    example: '86 − 4 = □',
    title: {
      en: 'Check: plus and minus ones',
      de: 'Mathe-Check: Einer',
      es: 'Repaso: unidades',
      fr: 'Bilan : unités',
    },
    plan: { distinct: 30, formats: [checkPlusOnes!, checkMinusOnes!, checkFill!] },
  },
  {
    // p. 84 ex. 3: 52 + 30, 76 − 20, 91 − □ = 41.
    id: 'zr2-84-4',
    pages: '84',
    example: '76 − 20 = □',
    title: {
      en: 'Check: plus and minus tens',
      de: 'Mathe-Check: Reine Zehner',
      es: 'Repaso: decenas',
      fr: 'Bilan : dizaines',
    },
    plan: { distinct: 30, formats: [checkPlusTens!, checkMinusTens!, checkMissingTen!] },
  },
  {
    // p. 84 ex. 4: Löse mit der Tauschaufgabe, 4 + 65, 17 + 40.
    id: 'zr2-84-5',
    pages: '84',
    example: '4 + 65 = □',
    title: {
      en: 'Check: swap it',
      de: 'Mathe-Check: Tauschaufgabe',
      es: 'Repaso: cambia el orden',
      fr: 'Bilan : échange',
    },
    plan: { distinct: 30, formats: [checkSwap!] },
  },
  {
    // p. 84 ex. 5–6: Verteile! 12 apples for three children, 12 : 3.
    id: 'zr2-84-6',
    pages: '84',
    example: '12 ÷ 3 = □',
    title: {
      en: 'Check: sharing',
      de: 'Mathe-Check: Verteilen',
      es: 'Repaso: repartir',
      fr: 'Bilan : partager',
    },
    plan: { distinct: 30, formats: [checkShares!, checkTableShares!] },
  },
];
