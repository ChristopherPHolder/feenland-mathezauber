import { format, int, pick, q } from '../formats';
import type { LessonStep } from '../steps';
import {
  check,
  hundredSquareLesson,
  lengths,
  plusMinusTo100,
  tableOfFive,
  tableOfTen,
  tensAndOnes,
} from './chapter-03';

/** Chapter 3's practice levels, lesson by lesson in book order (see ../steps.ts). */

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

export const chapter3Steps: readonly LessonStep[] = [
  // ---------------------------------------------------------------- Malreihe von 10, pp. 42–44
  {
    // p. 42 Einstieg and ex. 1: Reiko adds 10 + 10 + …, Severin multiplies; 10 € notes.
    id: 'zr2-42-1',
    pages: '42',
    example: '10 + 10 + 10 = □ × 10',
    title: {
      en: 'Tens: add and multiply',
      de: 'Malreihe 10: Plus und Mal',
      es: 'El 10: suma y multiplica',
      fr: 'Le 10 : ajoute et multiplie',
    },
    plan: { distinct: 30, formats: [reikoAdds!, timesTen!, tenEuro!] },
  },
  {
    // p. 42 ex. 1: the gaps in front, □ · 10 = 70 and □ · □ = 40.
    id: 'zr2-42-2',
    pages: '42',
    example: '□ × 10 = 70',
    title: {
      en: 'Tens: how many tens?',
      de: 'Malreihe 10: Wie oft 10?',
      es: 'El 10: ¿cuántas veces?',
      fr: 'Le 10 : combien de fois ?',
    },
    plan: { distinct: 30, formats: [missingTen!, tenEuro!, tensAsTimes!] },
  },
  {
    // p. 42 ex. 2: the results of the 10 table on the number line, one ten more, the one between.
    id: 'zr2-42-3',
    pages: '42',
    example: '30, 40, □, 60',
    title: {
      en: 'Tens: on the number line',
      de: 'Malreihe 10: Zahlenstrahl',
      es: 'El 10: en la recta',
      fr: 'Le 10 : sur la droite',
    },
    plan: { distinct: 30, formats: [tensLine!, oneTenMore!, betweenTens!] },
  },
  {
    // p. 43 ex. 1–2 and p. 44 ex. 1, 3, 5, 7: 8 mal 2 Kinder, glasses in twos, Krapfen, plates.
    id: 'zr2-42-4',
    pages: '43–44',
    example: '8 × 2 + 1 = □',
    title: {
      en: 'Stories: times sums',
      de: 'Sachprobleme: Malrechnungen',
      es: 'Problemas: multiplicaciones',
      fr: 'Problèmes : multiplications',
    },
    plan: { distinct: 30, formats: [twoGlasses!, twosAndOne, timesTen!] },
  },
  {
    // p. 44 ex. 2 and 4: a story for 70 − 30, a plus story with 50 € and 20 €.
    id: 'zr2-42-5',
    pages: '44',
    example: '50 € + 20 € = □ €',
    title: {
      en: 'Stories: whole tens',
      de: 'Sachprobleme: Reine Zehner',
      es: 'Problemas: decenas',
      fr: 'Problèmes : dizaines',
    },
    plan: { distinct: 30, formats: [tensPlusMinus!] },
  },

  // ---------------------------------------------------- Gemischte Zehnerzahlen, pp. 45–46
  {
    // p. 45 Einstieg and ex. 1: Z E, 53 is 5 Zehner and 3 Einer.
    id: 'zr2-45-1',
    pages: '45',
    example: '5 T 3 O = □',
    title: {
      en: 'Tens and ones: T O',
      de: 'Zehner und Einer: Z E',
      es: 'Decenas y unidades: D U',
      fr: 'Dizaines et unités : D U',
    },
    plan: { distinct: 30, formats: [tensOnes!, tensOf!] },
  },
  {
    // p. 45 ex. 2: draw the number with tens and ones, 70 + 8, and back.
    id: 'zr2-45-2',
    pages: '45',
    example: '70 + 8 = □',
    title: {
      en: 'Tens and ones: draw',
      de: 'Zehner und Einer: Zeichne',
      es: 'Decenas y unidades: dibuja',
      fr: 'Dizaines et unités : dessine',
    },
    plan: { distinct: 30, formats: [tensPlusOnes!, onesOf!, putBack!] },
  },
  {
    // p. 46 ex. 2–4: numbers on the Zahlenstrahl, in order, < or >, 69 and 96.
    id: 'zr2-45-3',
    pages: '46',
    example: '56 < □ < 58',
    title: {
      en: 'Number line: in order',
      de: 'Zahlenstrahl: Ordne die Zahlen',
      es: 'Recta: ordena',
      fr: 'Droite : range',
    },
    plan: { distinct: 30, formats: [between!, digitSwap!] },
  },
  {
    // p. 46 ex. 5: the smaller and the larger Einernachbar.
    id: 'zr2-45-4',
    pages: '46',
    example: '66, 67, 68, □',
    title: {
      en: 'Number line: neighbours',
      de: 'Zahlenstrahl: Einernachbarn',
      es: 'Recta: vecinos',
      fr: 'Droite : voisins',
    },
    plan: { distinct: 30, formats: [onesNeighbours!, between!] },
  },

  // ------------------------------------------------------------- Hunderterfeld, pp. 47–48
  {
    // p. 47 Einstieg and ex. 1: the missing numbers in the Hunderterfeld, rows and columns.
    id: 'zr2-47-1',
    pages: '47',
    example: '8, 18, 28, □',
    title: {
      en: 'Hundred square: gaps',
      de: 'Hunderterfeld: Fehlende Zahlen',
      es: 'Tabla del 100: huecos',
      fr: 'Tableau de 100 : trous',
    },
    plan: { distinct: 30, formats: [squareRow!, squareColumn!] },
  },
  {
    // p. 47 ex. 2–3: Einerstelle and Zehnerstelle, from 45 to 52, two digits make two numbers.
    id: 'zr2-47-2',
    pages: '47',
    example: '9 T 7 O = □',
    title: {
      en: 'Hundred square: digits',
      de: 'Hunderterfeld: Einer und Zehner',
      es: 'Tabla del 100: cifras',
      fr: 'Tableau de 100 : chiffres',
    },
    plan: { distinct: 30, formats: [squareTensOnes!, squareBetween!, digitSwap!] },
  },
  {
    // p. 48 ex. 1: Vorgänger and Nachfolger, the number one before or after.
    id: 'zr2-47-3',
    pages: '48',
    example: '97 + 1 = □',
    title: {
      en: 'Hundred square: before, after',
      de: 'Hunderterfeld: Vorgänger, Nachfolger',
      es: 'Tabla del 100: antes y después',
      fr: 'Tableau de 100 : avant, après',
    },
    plan: { distinct: 30, formats: [squareNeighbours!, whereFrom!] },
  },
  {
    // p. 48 ex. 2–3: Ausschnitte, one row up or down and a few steps through the field.
    id: 'zr2-47-4',
    pages: '48',
    example: '62 + 10 + 1 = □',
    title: {
      en: 'Hundred square: pieces',
      de: 'Hunderterfeld: Ausschnitte',
      es: 'Tabla del 100: recortes',
      fr: 'Tableau de 100 : morceaux',
    },
    plan: { distinct: 30, formats: [rowsAboveBelow!, walkTwo!, walkThree!] },
  },

  // ------------------------------------------------------ Plus and minus to 100, pp. 49–50
  {
    // p. 49 Einstieg and ex. 1–2: 40 + 6, reine Zehner plus Einer, the Tauschaufgabe 7 + 60.
    id: 'zr2-49-1',
    pages: '49',
    example: '7 + 60 = □',
    title: {
      en: 'Plus: tens and ones',
      de: 'Plusrechnen: Zehner plus Einer',
      es: 'Suma: decenas y unidades',
      fr: 'Addition : dizaines et unités',
    },
    // Page 49 only: nothing is taken away yet.
    plan: { distinct: 30, knowledge: (known) => known, formats: [plusOnes!, swapOnes!] },
  },
  {
    // p. 49 ex. 3–4: how many ones are missing from 30 to 39; Samir pays 83 €.
    id: 'zr2-49-2',
    pages: '49',
    example: '30 + □ = 39',
    title: {
      en: 'Plus: missing ones',
      de: 'Plusrechnen: Ergänzen',
      es: 'Suma: completa',
      fr: 'Addition : complète',
    },
    plan: { distinct: 30, knowledge: (known) => known, formats: [onesMissing!, samir!] },
  },
  {
    // p. 50 Einstieg, ex. 1 and 4: Rechne weg oder ergänze, 65 − 5, 24 − □ = 20, □ − 5 = 60.
    id: 'zr2-49-3',
    pages: '50',
    example: '65 − 5 = □',
    title: {
      en: 'Minus: back to the ten',
      de: 'Minusrechnen: Zum reinen Zehner',
      es: 'Resta: a la decena',
      fr: 'Soustraction : à la dizaine',
    },
    plan: { distinct: 30, formats: [backToTen!, takeOnesAway!, before!] },
  },
  {
    // p. 50 ex. 3: long sums, 47 − 7 + 5, 87 − 7 + □ = 84.
    id: 'zr2-49-4',
    pages: '50',
    example: '47 − 7 + 5 = □',
    title: {
      en: 'Minus: long sums',
      de: 'Minusrechnen: Lange Rechnungen',
      es: 'Resta: cuentas largas',
      fr: 'Soustraction : longs calculs',
    },
    plan: { distinct: 30, formats: [chains!, chainsBack!] },
  },

  // ----------------------------------------------------------------- Malreihe von 5, p. 60
  {
    // p. 60 Einstieg and ex. 1: hopping in fives on the number line, counting hands, one hand more.
    id: 'zr2-60-1',
    pages: '60',
    example: '5 + 5 + 5 = □ × 5',
    title: {
      en: 'Fives: hands and jumps',
      de: 'Malreihe 5: Hände und Sprünge',
      es: 'El 5: manos y saltos',
      fr: 'Le 5 : mains et sauts',
    },
    plan: { distinct: 30, formats: [fiveJumps!, hands!, oneHandMore!] },
  },
  {
    // p. 60 ex. 1: 1 · 5, 2 · 5, … with the hands, and 5 € coins.
    id: 'zr2-60-2',
    pages: '60',
    example: '7 × 5 = □',
    title: {
      en: 'Fives: the facts',
      de: 'Malreihe 5: Rechne',
      es: 'El 5: multiplica',
      fr: 'Le 5 : calcule',
    },
    plan: { distinct: 30, formats: [timesFive!, fiveTimes!, fiveEuro!] },
  },
  {
    // p. 60 ex. 2: Wie oft mal 5? □ · 5 = 30, also with 5 € coins.
    id: 'zr2-60-3',
    pages: '60',
    example: '□ × 5 = 30',
    title: {
      en: 'Fives: how many fives?',
      de: 'Malreihe 5: Wie oft mal 5?',
      es: 'El 5: ¿cuántas veces?',
      fr: 'Le 5 : combien de fois ?',
    },
    plan: { distinct: 30, formats: [missingFive!, fivesAsTimes!, fiveEuro!] },
  },
  {
    // p. 60 ex. 3: the results the 2, 5 and 10 tables share.
    id: 'zr2-60-4',
    pages: '60',
    example: '4 × 5 = □ × 10',
    title: {
      en: 'Fives: 2, 5 and 10',
      de: 'Malreihe 5: 2er, 5er, 10er',
      es: 'El 5: el 2, 5 y 10',
      fr: 'Le 5 : le 2, 5 et 10',
    },
    plan: { distinct: 30, formats: [sameResult, sameInTables!, twoAndTen!] },
  },

  // ------------------------------------------------------------------ Längenmaße, pp. 61–66
  {
    // p. 62 ex. 1–2: measure Strecken with the ruler, two of them together.
    id: 'zr2-61-1',
    pages: '62',
    example: '6 cm + 8 cm = □ cm',
    title: {
      en: 'Lengths: measure lines',
      de: 'Längen: Strecken messen',
      es: 'Longitudes: mide',
      fr: 'Longueurs : mesure',
    },
    plan: { distinct: 30, formats: [twoLines!] },
  },
  {
    // p. 63 Einstieg: Leni's and Zahra's distances to the Zielkugel, added up.
    id: 'zr2-61-2',
    pages: '63',
    example: '3 cm + 5 cm + 2 cm + 4 cm = □ cm',
    title: {
      en: 'Lengths: all together',
      de: 'Längen: Zähle zusammen',
      es: 'Longitudes: en total',
      fr: 'Longueurs : en tout',
    },
    plan: { distinct: 30, formats: [distances] },
  },
  {
    // p. 64 ex. 3–4: 1 m = 100 cm, how many cm are missing to a metre, where the flags stand.
    id: 'zr2-61-3',
    pages: '64',
    example: '30 cm + 50 cm + □ cm = 1 m',
    title: {
      en: 'Metre: what is missing?',
      de: 'Meter: Wie viele cm fehlen?',
      es: 'Metro: ¿cuánto falta?',
      fr: 'Mètre : combien manque-t-il ?',
    },
    plan: { distinct: 30, formats: [toMetre!, metreHouse] },
  },
  {
    // p. 64 ex. 2: Leni's scarf, 30 cm + 20 cm + 40 cm + 5 cm.
    id: 'zr2-61-4',
    pages: '64',
    example: '30 cm + 20 cm + 40 cm + 5 cm = □ cm',
    title: {
      en: 'Metre: Leni’s scarf',
      de: 'Meter: Lenis Schal',
      es: 'Metro: la bufanda',
      fr: 'Mètre : l’écharpe',
    },
    plan: { distinct: 30, formats: [scarf!] },
  },
  {
    // p. 65 ex. 2–3: how often the 10-cm-Lineal fits, on the Meterstab too.
    id: 'zr2-61-5',
    pages: '65',
    example: '□ × 10 cm = 1 m',
    title: {
      en: 'The 10 cm ruler',
      de: 'Das 10-cm-Lineal',
      es: 'La regla de 10 cm',
      fr: 'La règle de 10 cm',
    },
    plan: { distinct: 30, formats: [tenCmRuler!, rulersToMetre] },
  },
  {
    // p. 66 Einstieg and ex. 1: 10 cm sind 1 dm; lengthen the lines to 1 dm.
    id: 'zr2-61-6',
    pages: '66',
    example: '7 cm + □ cm = 1 dm',
    title: {
      en: 'Decimetre: 10 cm',
      de: 'Dezimeter: 10 cm sind 1 dm',
      es: 'Decímetro: 10 cm',
      fr: 'Décimètre : 10 cm',
    },
    plan: { distinct: 30, formats: [metreFacts!, toDm!, dmToCm!] },
  },
  {
    // p. 66 ex. 3–4: Setze > oder <, Wandle um: 2 dm 8 cm = □ cm.
    id: 'zr2-61-7',
    pages: '66',
    example: '2 dm 8 cm = □ cm',
    title: {
      en: 'Decimetre: convert',
      de: 'Dezimeter: Wandle um',
      es: 'Decímetro: convierte',
      fr: 'Décimètre : convertis',
    },
    plan: { distinct: 30, formats: [dmAndCm!, backToDm!, compareLengths!] },
  },

  // ---------------------------------------------------- Kopfnüsse and Mathe-Check 3, pp. 67–68
  {
    // p. 67 ex. 1: the number 3 rows above 74, 4 rows below 47.
    id: 'zr2-68-1',
    pages: '67',
    example: '74 − 10 − 10 − 10 = □',
    title: {
      en: 'Check: rows up and down',
      de: 'Kopfnüsse: Zeilen im Hunderterfeld',
      es: 'Repaso: filas',
      fr: 'Bilan : lignes',
    },
    plan: { distinct: 30, formats: [rowsAway!, checkRows!] },
  },
  {
    // p. 67 ex. 2–3 and p. 68 ex. 4: Ausschnitte and the Schatzkarte, 32 → → → ↓.
    id: 'zr2-68-2',
    pages: '67',
    example: '32 + 1 + 1 + 1 + 10 = □',
    title: {
      en: 'Check: treasure map',
      de: 'Kopfnüsse: Schatzkarte',
      es: 'Repaso: mapa del tesoro',
      fr: 'Bilan : carte au trésor',
    },
    plan: { distinct: 30, formats: [treasureMap!] },
  },
  {
    // p. 68 ex. 1: Setze >, < oder =, 4 dm and 8 cm, 10 cm and 1 dm.
    id: 'zr2-68-3',
    pages: '68',
    example: '4 dm = □ cm',
    title: {
      en: 'Check: lengths',
      de: 'Mathe-Check: Längen',
      es: 'Repaso: longitudes',
      fr: 'Bilan : longueurs',
    },
    plan: { distinct: 30, formats: [checkDm!, checkDmAndCm!, checkCompare!] },
  },
  {
    // p. 68 ex. 2–3: vierundsiebzig, 6 + 70, 30 + □ = 39.
    id: 'zr2-68-4',
    pages: '68',
    example: '6 + 70 = □',
    title: {
      en: 'Check: tens and ones',
      de: 'Mathe-Check: Zehner und Einer',
      es: 'Repaso: decenas y unidades',
      fr: 'Bilan : dizaines et unités',
    },
    plan: { distinct: 30, formats: [checkTensOnes!, checkSwap!, checkOnesMissing!] },
  },
  {
    // p. 68 ex. 3: 43 − 3, 5 · 5, 8 · 5, 9 · 10.
    id: 'zr2-68-5',
    pages: '68',
    example: '43 − 3 = □',
    title: {
      en: 'Check: work it out',
      de: 'Mathe-Check: Rechne!',
      es: 'Repaso: calcula',
      fr: 'Bilan : calcule',
    },
    plan: { distinct: 30, formats: [checkBackToTen!, checkFive!, checkTen!] },
  },
  {
    // p. 68 ex. 5: the cinema, 10 children at 5 € each.
    id: 'zr2-68-6',
    pages: '68',
    example: '10 × 5 € = □ €',
    title: {
      en: 'Check: the cinema',
      de: 'Mathe-Check: Kino',
      es: 'Repaso: el cine',
      fr: 'Bilan : le cinéma',
    },
    plan: { distinct: 30, formats: [cinema!, checkMissingFive!, checkFive!] },
  },
];
