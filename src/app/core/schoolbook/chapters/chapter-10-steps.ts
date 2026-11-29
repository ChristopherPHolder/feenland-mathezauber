import { format, int, q } from '../formats';
import type { LessonStep } from '../steps';
import { check, strategies, toThousand, waysToCalculate } from './chapter-10';

/** Chapter 10's practice levels, lesson by lesson in book order (see ../steps.ts). */

// Strategien zum Einmaleins, Mal- und Teilungsrechnungen, pp. 182–185.
const [
  product,
  share,
  swap,
  missingFactor,
  neighbour,
  keyFacts,
  missingDivisor,
  doubleHalf,
  chain,
  tree,
] = strategies.formats;

/**
 * Memory einmal anders (p. 185): two cards belong together when they have the same result, like
 * 8 Zehn-Euro-Scheine and 8 × 10, or 56 ÷ 7 and 32 ÷ 4. 8 × 3 = □ × 4, 56 ÷ 7 = □ ÷ 4.
 */
const sameResult = format((r) => {
  const kind = int(r, 0, 2);
  if (kind === 0) {
    const notes = int(r, 2, 10);
    return q(`${notes} × 10 € = □ €`, notes * 10);
  }
  if (kind === 1) {
    const [a, b, by] = [int(r, 2, 10), int(r, 2, 10), int(r, 2, 10)];
    // Another fact with the same result, not the swap fact: 8 × 3 = 6 × 4.
    if (by === a || by === b || (a * b) % by !== 0 || (a * b) / by > 10) return null;
    return q(`${a} × ${b} = □ × ${by}`, (a * b) / by);
  }
  const [quotient, by, other] = [int(r, 2, 10), int(r, 2, 10), int(r, 2, 10)];
  return other === by ? null : q(`${quotient * by} ÷ ${by} = □ ÷ ${other}`, quotient * other);
});

// Rechenwege, Lösungen begründen, Sachprobleme, pp. 186–190.
const [
  helperMinus,
  helperPlus,
  tensAndOnesApart,
  stepwise,
  twoDigit,
  fillUp,
  samePacket,
  fromWholeTen,
  stories,
] = waysToCalculate.formats;

/** Die Tauschaufgabe zu 2 + 67 = 69 (p. 187): 2 + 67 = 67 + □. */
const plusSwap = format((r) => {
  const small = r() < 0.7 ? int(r, 2, 9) : int(r, 11, 30);
  const big = int(r, 21, 100 - small);
  return r() < 0.5
    ? q(`${small} + ${big} = ${big} + □`, small)
    : q(`${small} + ${big} = □ + ${small}`, big);
});

/** Auf dem Bauernhof (p. 188): the sheep, apples, potatoes, eggs, horns and lettuces. */
const farm = format((r) => {
  const kind = int(r, 0, 5);
  if (kind === 0) {
    // 28 white and 14 black sheep.
    const white = int(r, 11, 69);
    const black = int(r, 11, 100 - white);
    return black < 11 ? null : q(`${white} + ${black} = □`, white + black);
  }
  if (kind === 1) {
    // Isa picks 7 apples, Sam 3 times as many.
    const [times, apples] = [int(r, 2, 4), int(r, 3, 10)];
    return q(`${times} × ${apples} = □`, times * apples);
  }
  if (kind === 2) {
    // Three times 5 kg of potatoes.
    const bags = int(r, 2, 10);
    return q(`${bags} × 5 kg = □ kg`, bags * 5);
  }
  if (kind === 3) {
    // 54 eggs in boxes of 6.
    const boxes = int(r, 2, 10);
    return q(`${boxes * 6} ÷ 6 = □`, boxes);
  }
  if (kind === 4) {
    // 18 horns: how many cows?
    const cows = int(r, 3, 10);
    return q(`${cows * 2} ÷ 2 = □`, cows);
  }
  // Half of the 20 lettuces were nibbled.
  const half = int(r, 5, 20);
  return q(`Half of ${half * 2} = □`, half);
});

/** Rechengeschichten (p. 190): the magician's mice, CDs at 10 €, two cinema tickets, glasses. */
const storyMaker = format((r) => {
  const kind = int(r, 0, 3);
  if (kind === 0) {
    // 42 mice, 23 run away.
    const mice = int(r, 31, 99);
    const away = int(r, 11, mice - 11);
    return away % 10 === 0 ? null : q(`${mice} − ${away} = □`, mice - away);
  }
  if (kind === 1) {
    const cds = int(r, 2, 10);
    return q(`${cds} × 10 € = □ €`, cds * 10);
  }
  if (kind === 2) {
    // Two cinema tickets: what does one cost?
    const ticket = int(r, 3, 12);
    return q(`${ticket * 2} € ÷ 2 = □ €`, ticket);
  }
  // Marie sets 6 times two glasses on the table.
  const times = int(r, 2, 10);
  return q(`${times} × 2 = □`, times * 2);
});

// Orientierung im Zahlenraum bis 1000, pp. 191–195.
const [
  placeToNumber,
  placeWithZero,
  blocks,
  expanded,
  expandedWithZero,
  digitInPlace,
  ,
  scattered,
] = toThousand.formats;

/** Wie viele Einerwürfel sind es? (p. 192): 4 Zehnerstangen are 40, 4 T = □, □ T = 40. */
const tenBars = format((r) => {
  const bars = int(r, 1, 9);
  return r() < 0.5 ? q(`${bars} T = □`, bars * 10) : q(`□ T = ${bars * 10}`, bars);
});

/** Finde die Rechnungen (p. 194): count the 100-, 10- and 1-euro notes and coins. */
const notes = format((r) => {
  const [h, t, o] = [int(r, 1, 9), int(r, 1, 9), int(r, 1, 9)];
  return q(`${h} × 100 € + ${t} × 10 € + ${o} × 1 € = □ €`, h * 100 + t * 10 + o);
}, 'medium');

/** The small numbers in the Stellenwert-Tafel (p. 195): 4 T 8 O = □, 64 = □ T 4 O. */
const smallPlaces = format((r) => {
  const [t, o] = [int(r, 1, 9), int(r, 1, 9)];
  const kind = int(r, 0, 2);
  if (kind === 0) return q(`${t} T ${o} O = □`, t * 10 + o);
  if (kind === 1) return q(`${t * 10 + o} = □ T ${o} O`, t);
  return q(`${t * 10 + o} = ${t} T □ O`, o);
});

// Kopfnüsse and Mathe-Check 10, pp. 196–197.
const [
  checkProduct,
  ,
  checkNeighbour,
  checkKeyFacts,
  ,
  ,
  checkStories,
  checkPlaceToNumber,
  checkPlaceWithZero,
  checkBlocks,
  ,
  doubleRiddle,
  halfRiddle,
  growing,
] = check.formats;

export const chapter10Steps: readonly LessonStep[] = [
  {
    // p. 182, exercise 1: Tauschaufgabe 3 × 6 ↔ 6 × 3 and Nachbaraufgabe 6 × 7 ↔ 5 × 7 + 7.
    id: 'zr2-182-1',
    pages: '182',
    example: '6 × 7 = 5 × 7 + □',
    title: {
      en: 'Swap and neighbour facts',
      de: 'Tausch- und Nachbaraufgaben',
      es: 'Cambiar y vecinas',
      fr: 'Échange et calculs voisins',
    },
    plan: { distinct: 100, formats: [swap!, neighbour!] },
  },
  {
    // p. 182, exercise 1: Schlüsselaufgaben 1 ×, 2 ×, 5 ×, 10 × (7 × 8 = 5 × 8 + 2 × 8), then
    // das Doppelte von 5 × 9 and die Hälfte von 8 × 7.
    id: 'zr2-182-2',
    pages: '182',
    example: '5 × 8 + 2 × 8 = □',
    title: {
      en: 'Key facts, double, half',
      de: 'Schlüsselaufgaben, Doppelte, Hälfte',
      es: 'Claves, doble y mitad',
      fr: 'Calculs clés, double, moitié',
    },
    plan: { distinct: 100, formats: [keyFacts!, doubleHalf!] },
  },
  {
    // p. 183, exercises 1–2: Von 1 bis 1, chains of times and sharing steps, and Rechenbäume.
    id: 'zr2-182-3',
    pages: '183',
    example: '9 × 2 ÷ 3 × 4 = □',
    title: {
      en: 'From 1 to 1, number trees',
      de: 'Von 1 bis 1, Rechenbäume',
      es: 'Del 1 al 1, árboles',
      fr: 'De 1 à 1, arbres de calcul',
    },
    plan: { distinct: 100, formats: [chain!, tree!] },
  },
  {
    // p. 183, exercise 3, the Zahlenrätsel squares; p. 184, exercises 1–2: how many equal jumps
    // to 56, the table with missing headers.
    id: 'zr2-182-4',
    pages: '183–184',
    example: '□ × 7 = 56',
    title: {
      en: 'Missing numbers',
      de: 'Zahlenrätsel: Was fehlt?',
      es: '¿Qué número falta?',
      fr: 'Quel nombre manque ?',
    },
    plan: { distinct: 100, formats: [missingFactor!, missingDivisor!] },
  },
  {
    // p. 184, exercise 3: the matching sharing fact to each times fact, 7 × 8 and 56 ÷ 8.
    id: 'zr2-182-5',
    pages: '184',
    example: '56 ÷ 8 = □',
    title: {
      en: 'Times and sharing',
      de: 'Mal- und Teilungsrechnungen',
      es: 'Multiplicar y dividir',
      fr: 'Multiplier et diviser',
    },
    plan: { distinct: 100, formats: [product!, share!] },
  },
  {
    // p. 185, Memory einmal anders: pairs of cards with the same result, the ten-euro notes.
    id: 'zr2-182-6',
    pages: '185',
    example: '8 × 3 = □ × 4',
    title: {
      en: 'Memory: same result',
      de: 'Memory: gleiches Ergebnis',
      es: 'Memory: mismo resultado',
      fr: 'Memory : même résultat',
    },
    plan: { distinct: 80, formats: [sameResult] },
  },
  {
    // p. 186, exercise 1: 64 − 19, first 20 away from 64, then 1 back.
    id: 'zr2-186-1',
    pages: '186',
    example: '64 − 20 + 1 = □',
    title: {
      en: 'Ways: helper sums',
      de: 'Rechenwege: Hilfsaufgaben',
      es: 'Caminos: cuenta de ayuda',
      fr: 'Chemins : calcul d’aide',
    },
    plan: { distinct: 100, formats: [helperMinus!, helperPlus!] },
  },
  {
    // p. 186, exercise 1: 28 + 35 as 20 + 30 and 8 + 5; 82 − 47 as 82 − 40, then − 7.
    id: 'zr2-186-2',
    pages: '186',
    example: '28 + 35 = 50 + □',
    title: {
      en: 'Ways: tens, then ones',
      de: 'Rechenwege: Zehner und Einer',
      es: 'Caminos: decenas y unidades',
      fr: 'Chemins : dizaines et unités',
    },
    plan: { distinct: 100, formats: [tensAndOnesApart!, stepwise!] },
  },
  {
    // p. 186, exercise 2: 57 − 48, your own way, as by Ergänzen 48 + □ = 57.
    id: 'zr2-186-3',
    pages: '186',
    example: '48 + □ = 57',
    title: {
      en: 'Ways: fill up',
      de: 'Rechenwege: Ergänzen',
      es: 'Caminos: completar',
      fr: 'Chemins : compléter',
    },
    plan: { distinct: 100, formats: [twoDigit!, fillUp!] },
  },
  {
    // p. 187, exercises 2–4: Severin's 100 − 24 with a ten too many, the swap fact of
    // 2 + 67 = 69, the Rechenpäckchen 25 + 37, 26 + 36, … that stays 62.
    id: 'zr2-186-4',
    pages: '187',
    example: '100 − 24 = □',
    title: {
      en: 'Check the answers',
      de: 'Lösungen begründen',
      es: 'Comprueba la solución',
      fr: 'Vérifie la solution',
    },
    plan: { distinct: 100, formats: [fromWholeTen!, plusSwap, samePacket!] },
  },
  {
    // p. 188, Auf dem Bauernhof: 28 + 14 sheep, 3 times 7 apples, 3 × 5 kg of potatoes,
    // 54 eggs in boxes of 6, 18 horns, half of 20 lettuces.
    id: 'zr2-186-5',
    pages: '188',
    example: '28 + 14 = □',
    title: {
      en: 'On the farm',
      de: 'Sachprobleme: Bauernhof',
      es: 'En la granja',
      fr: 'À la ferme',
    },
    plan: { distinct: 80, formats: [farm] },
  },
  {
    // p. 189, exercises 1–5: check the school fête's answers (half of 64 rolls, 4 cakes at
    // 3 €); p. 190, exercises 1–6: 42 mice, 23 run off, 5 CDs at 10 €, two cinema tickets.
    id: 'zr2-186-6',
    pages: '189–190',
    example: '42 − 23 = □',
    title: {
      en: 'Story problems',
      de: 'Sachprobleme: Rechengeschichten',
      es: 'Problemas con historia',
      fr: 'Problèmes à histoire',
    },
    plan: { distinct: 100, formats: [stories!, storyMaker] },
  },
  {
    // p. 191, big numbers around us (700, 300, 800); p. 192, exercise 1: how many unit cubes
    // in 4 Zehnerstangen, in 8 Hunderterplatten.
    id: 'zr2-191-1',
    pages: '191–192',
    example: '8 H = □',
    title: {
      en: 'Hundreds and tens',
      de: 'Hunderter und Zehner',
      es: 'Centenas y decenas',
      fr: 'Centaines et dizaines',
    },
    plan: { distinct: 80, formats: [blocks!, tenBars] },
  },
  {
    // p. 192, exercise 2 and p. 193, exercise 1: blocks lying about, into the Stellenwert-Tafel.
    id: 'zr2-191-2',
    pages: '192–193',
    example: '2 H 5 T 3 O = □',
    title: {
      en: 'Place value chart',
      de: 'Stellenwert-Tafel',
      es: 'Tabla de valores',
      fr: 'Tableau des positions',
    },
    plan: { distinct: 100, formats: [placeToNumber!, scattered!] },
  },
  {
    // p. 194, exercise 1: Finde die Rechnungen, the 100-, 10- and 1-euro notes, 300 + 20 + 6.
    id: 'zr2-191-3',
    pages: '194',
    example: '300 € + 20 € + 6 € = □ €',
    title: {
      en: 'Euros to 1000',
      de: 'Geldbeträge bis 1000',
      es: 'Euros hasta 1000',
      fr: 'Euros jusqu’à 1000',
    },
    plan: { distinct: 100, formats: [expanded!, notes] },
  },
  {
    // p. 194, exercise 2: draw 108 €; p. 195, exercises 1–2: 830, 102, 400, 510 in the table.
    id: 'zr2-191-4',
    pages: '194–195',
    example: '8 H 0 T 5 O = □',
    title: {
      en: 'Numbers with a zero',
      de: 'Zahlen mit Null',
      es: 'Números con cero',
      fr: 'Nombres avec un zéro',
    },
    plan: { distinct: 100, formats: [expandedWithZero!, placeWithZero!] },
  },
  {
    // p. 195, exercises 2–3: Zahlenrätsel, 721 has □ H, □ Z and □ E; 64 and 48 in the table.
    id: 'zr2-191-5',
    pages: '195',
    example: '721 = 7 H □ T 1 O',
    title: {
      en: 'Number riddles',
      de: 'Zahlenrätsel: Stellenwert',
      es: 'Adivina el número',
      fr: 'Devine le nombre',
    },
    plan: { distinct: 100, formats: [digitInPlace!, smallPlaces] },
  },
  {
    // p. 196, exercise 1: 5 less than double 19, 2 less than half of 50.
    id: 'zr2-197-1',
    pages: '196',
    example: '2 × 19 − 5 = □',
    title: {
      en: 'Brain teasers',
      de: 'Kopfnüsse: Zahlenrätsel',
      es: 'Rompecabezas',
      fr: 'Casse-tête',
    },
    plan: { distinct: 100, formats: [doubleRiddle!, halfRiddle!] },
  },
  {
    // p. 196, exercise 2: continue the growing squares, 8, 12, 16, □.
    id: 'zr2-197-2',
    pages: '196',
    example: '8, 12, 16, □',
    title: {
      en: 'Continue the pattern',
      de: 'Kopfnüsse: Setze die Reihe fort',
      es: 'Sigue la serie',
      fr: 'Continue la suite',
    },
    plan: { distinct: 30, formats: [growing!] },
  },
  {
    // p. 197, exercise 2: the Lösungshilfen for the Einmaleins, neighbour and key facts.
    id: 'zr2-197-3',
    pages: '197',
    example: '9 × 8 = 10 × 8 − □',
    title: {
      en: 'Times helpers',
      de: 'Lösungshilfen fürs Einmaleins',
      es: 'Ayudas para multiplicar',
      fr: 'Aides pour multiplier',
    },
    plan: { distinct: 100, formats: [checkProduct!, checkNeighbour!, checkKeyFacts!] },
  },
  {
    // p. 197, exercise 3: a piece of cake at 3 €, Ben sold 8: what went wrong?
    id: 'zr2-197-4',
    pages: '197',
    example: '8 × 3 € = □ €',
    title: {
      en: 'Story problems',
      de: 'Sachaufgaben',
      es: 'Problemas',
      fr: 'Problèmes',
    },
    plan: { distinct: 100, formats: [checkStories!] },
  },
  {
    // p. 197, exercises 4–6: 2 Hunderterplatten, draw 543, 280 and 701, read and write numbers.
    id: 'zr2-197-5',
    pages: '197',
    example: '7 H 0 T 1 O = □',
    title: {
      en: 'Numbers to 1000',
      de: 'Zahlen bis 1000',
      es: 'Números hasta 1000',
      fr: 'Nombres jusqu’à 1000',
    },
    plan: { distinct: 100, formats: [checkBlocks!, checkPlaceToNumber!, checkPlaceWithZero!] },
  },
];
