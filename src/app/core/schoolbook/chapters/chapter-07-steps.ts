import { format, int, pick, q, Random } from '../formats';
import { knowledgeAt, plusKind } from '../knowledge';
import type { LessonStep } from '../steps';
import { check, mixedNoCrossing, plusCrossingTen, tensMinus, weights } from './chapter-07';

/** Chapter 7's practice levels, lesson by lesson in book order (see ../steps.ts). */

/** a + b = c with both two-digit and the ones not passing 9: 43 + 24 = 67. */
function noCarryPair(random: Random): { a: number; b: number; c: number } {
  const ta = int(random, 1, 8);
  const tb = int(random, 1, 9 - ta);
  const oa = int(random, 1, 8);
  const ob = int(random, 1, 9 - oa);
  const a = ta * 10 + oa;
  const b = tb * 10 + ob;
  return { a, b, c: a + b };
}

// Plus- und Minusrechnen mit gemischten Zehnern ohne Überschreitung, pp. 135–136.
const [plusMixed, minusMixed, euroMixed, , , placeValue, , missingSubtrahend, sameDifference] =
  mixedNoCrossing.formats;

/** Wähle deine Rechenschritte: 45 + 20 + 3, 45 + 3 + 20, and 45 + 23 = 65 + □. */
const plusInSteps = format((r) => {
  const { a, b, c } = noCarryPair(r);
  const [tens, ones] = [b - (b % 10), b % 10];
  return pick(r, [
    q(`${a} + ${tens} + ${ones} = □`, c),
    q(`${a} + ${ones} + ${tens} = □`, c),
    q(`${a} + ${b} = ${a + tens} + □`, ones),
    q(`${a} + ${b} = ${a} + ${tens} + □`, ones),
  ]);
});

/** Frau Müller's ways: 67 € − 20 € − 4 €, 67 − 4 − 20, and 67 − 24 = 47 − □. */
const minusInSteps = format((r) => {
  const { a, b, c } = noCarryPair(r);
  const [tens, ones] = [b - (b % 10), b % 10];
  const unit = r() < 0.5 ? ' €' : '';
  return pick(r, [
    q(`${c}${unit} − ${tens}${unit} − ${ones}${unit} = □${unit}`, a),
    q(`${c}${unit} − ${ones}${unit} − ${tens}${unit} = □${unit}`, a),
    q(`${c} − ${b} = ${c - tens} − □`, ones),
  ]);
});

// Reine Zehner minus Einer (137) and minus gemischte Zehner (139).
const [tenMinusOnes, tenMinusMixed, euroTenMinus, , tenBelow, twoWays, tenLess] = tensMinus.formats;

/** Platzhalter: 100 − □ = 91, 80 − □ = 73. */
const tenMinusMissingOnes = format((r) => {
  const ten = int(r, 3, 10) * 10;
  const ones = int(r, 1, 9);
  return q(`${ten} − □ = ${ten - ones}`, ones);
});

// Gemischte Zehner plus Einer mit Überschreitung, pp. 140–143.
const [plusCrossing, smallFirst, euroCrossing, nextTenFirst, split, onesThenTens, trick] =
  plusCrossingTen.formats;

/** Wechsle! 3 tens notes and 14 one-euro coins are 44 €; 44 € is 4 notes and 4 €. */
const exchange = format((r) => {
  const notes = int(r, 1, 8);
  const coins = int(r, 11, 19);
  const total = notes * 10 + coins;
  if (total > 99) return null;
  return r() < 0.6
    ? q(`${notes} × 10 € + ${coins} € = □ €`, total)
    : q(`${total} € = □ × 10 € + ${total % 10} €`, Math.floor(total / 10));
});

/** Rechenpäckchen and the + 8, + 6, + 7 flowers: some cross the ten, some do not. */
const packet = format((r) => {
  const b = int(r, 5, 8);
  const a = int(r, 21, 94);
  return a % 10 === 0 || a + b > 99 ? null : q(`${a} + ${b} = □`, a + b);
});

/** Try the trick on + 9 and + 8: 57 + 9, 25 + 8, always across the ten. */
const plusNine = format((r) => {
  const b = r() < 0.65 ? 9 : 8;
  const a = int(r, 12, 89);
  return a % 10 < 11 - b || a + b > 99 ? null : q(`${a} + ${b} = □`, a + b);
});

// Gewichte: Kilogramm und Dekagramm, pp. 144–148.
const [dagToKilo, weightSet, leftover, balance, weightTimes, missingWeight, pumpkin] =
  weights.formats;
const at148 = knowledgeAt(148);

/** Bäcker Brezelhofer's dishes: Kuchen, Palatschinken, Brot, Striezel, Strudel, Kekse. */
const DISHES = [50, 20, 80, 50, 25, 25] as const;

/** What the rest of his kilo of flour is: 1 kg = 50 dag + 25 dag + □ dag. */
const bakerFlour = format((r) => {
  const count = int(r, 1, 3);
  const chosen = new Set<number>();
  while (chosen.size < count) chosen.add(int(r, 0, DISHES.length - 1));
  const parts = [...chosen].map((index) => DISHES[index]!);
  let used = parts[0]!;
  for (const part of parts.slice(1)) {
    if (!at148.plus.includes(plusKind(used, part))) return null;
    used += part;
  }
  if (used >= 100 || !at148.plus.includes(plusKind(used, 100 - used))) return null;
  const shown = parts.map((part) => `${part} dag`).join(' + ');
  return r() < 0.5
    ? q(`1 kg = ${shown} + □ dag`, 100 - used)
    : q(`${shown} + □ dag = 1 kg`, 100 - used);
});

/** Two Gugelhupfe need everything twice: 30 dag + 30 dag, 2 × 6 dag. */
const recipeDouble = format((r) => {
  if (r() < 0.3) {
    const n = pick(r, [2, 3, 4, 5, 6, 8, 10, 20, 30, 40, 50]);
    return q(`2 × ${n} dag = □ dag`, 2 * n);
  }
  const n = pick(r, [4, 5, 6, 8, 10, 11, 12, 13, 14, 20, 21, 22, 23, 24, 30, 31, 32, 33, 40, 50]);
  return q(`${n} dag + ${n} dag = □ dag`, 2 * n);
});

// Mathe-Check 7, pp. 149–150.
const [, , , , , , flourSack, , logicalWeights] = check.formats;

/** 1 kg − 26 dag = □ dag. */
const kiloMinus = format((r) => {
  const part = int(r, 1, 99);
  return q(`1 kg − ${part} dag = □ dag`, 100 - part);
});

export const chapter7Steps: readonly LessonStep[] = [
  {
    // p. 135, the box and exercise 1: 43 + 24 tens and ones apart, then choose your own way.
    id: 'zr2-135-1',
    pages: '135',
    example: '43 + 24 = □',
    title: {
      en: 'Plus: choose your way',
      de: 'Plusrechnen: Wähle deinen Rechenweg',
      es: 'Suma: elige tu camino',
      fr: 'Addition : choisis ton chemin',
    },
    plan: {
      distinct: 200,
      formats: [plusMixed!, placeValue!],
      knowledge: () => knowledgeAt(135),
    },
  },
  {
    // p. 135, exercise 2: Rechenschritte, 45 → + 20 → + 3, or the ones first.
    id: 'zr2-135-2',
    pages: '135',
    example: '45 + 20 + 3 = □',
    title: {
      en: 'Plus in steps',
      de: 'Plusrechnen: Rechenschritte',
      es: 'Suma por pasos',
      fr: 'Addition par étapes',
    },
    plan: { distinct: 200, formats: [plusInSteps], knowledge: () => knowledgeAt(135) },
  },
  {
    // p. 136, the box and exercises 1–2: Frau Müller's 67 € − 24 €, Leon's 39 € − 12 €.
    id: 'zr2-135-3',
    pages: '136',
    example: '67 € − 20 € − 4 € = □ €',
    title: {
      en: 'Minus with euros',
      de: 'Minusrechnen: Geldtasche',
      es: 'Resta con euros',
      fr: 'Soustraction en euros',
    },
    plan: { distinct: 200, formats: [euroMixed!, minusInSteps] },
  },
  {
    // p. 136, exercises 3–4: Rechenpäckchen 54 − 12, 55 − 13; choose the number that fits.
    id: 'zr2-135-4',
    pages: '136',
    example: '54 − 12 = □',
    title: {
      en: 'Minus: packets',
      de: 'Minusrechnen: Rechenpäckchen',
      es: 'Resta: series',
      fr: 'Soustraction : séries',
    },
    plan: { distinct: 200, formats: [minusMixed!, sameDifference!, missingSubtrahend!] },
  },
  {
    // p. 137, the box and exercises 1–2: Reiko's 50 − 3, 60 − 7 on the number line.
    id: 'zr2-137-1',
    pages: '137',
    example: '60 − 7 = □',
    title: {
      en: 'Tens minus ones',
      de: 'Reine Zehner minus Einer',
      es: 'Decenas menos unidades',
      fr: 'Dizaines moins unités',
    },
    plan: { distinct: 60, formats: [tenMinusOnes!], knowledge: () => knowledgeAt(137) },
  },
  {
    // p. 137, exercise 3: Platzhalter, 100 − □ = 91, 60 − 3 = 50 + □.
    id: 'zr2-137-2',
    pages: '137',
    example: '100 − □ = 91',
    title: {
      en: 'Tens minus ones: gaps',
      de: 'Zehner minus Einer: Platzhalter',
      es: 'Decenas menos unidades: huecos',
      fr: 'Dizaines moins unités : trous',
    },
    plan: {
      distinct: 100,
      formats: [tenMinusMissingOnes, tenBelow!],
      knowledge: () => knowledgeAt(137),
    },
  },
  {
    // p. 139, the box and exercise 1: Karolina's 40 € − 12 €, both ways (40 − 10 − 2).
    id: 'zr2-137-3',
    pages: '139',
    example: '40 € − 12 € = □ €',
    title: {
      en: 'Tens minus: both ways',
      de: 'Zehner minus gemischte Zehner',
      es: 'Decenas menos: dos caminos',
      fr: 'Dizaines moins : deux chemins',
    },
    plan: { distinct: 200, formats: [euroTenMinus!, twoWays!] },
  },
  {
    // p. 139, exercises 2–3: Rechne! 90 − 16, and Rechenpäckchen 80 − 51, 70 − 41.
    id: 'zr2-137-4',
    pages: '139',
    example: '70 − 14 = □',
    title: {
      en: 'Tens minus: packets',
      de: 'Zehner minus: Rechenpäckchen',
      es: 'Decenas menos: series',
      fr: 'Dizaines moins : séries',
    },
    plan: { distinct: 200, formats: [tenMinusMixed!, tenLess!] },
  },
  {
    // p. 140, the box and exercises 1–2: change ten 1-euro coins for a note, 48 € + 5 €.
    id: 'zr2-140-1',
    pages: '140',
    example: '3 × 10 € + 14 € = □ €',
    title: {
      en: 'Across a ten: swap for a note',
      de: 'Zehnerüberschreitung: Wechsle!',
      es: 'Pasar la decena: cambia',
      fr: 'Passer la dizaine : échange',
    },
    plan: { distinct: 100, formats: [exchange, euroCrossing!] },
  },
  {
    // p. 141, the box and exercise 1: Reiko and Leni, Einer + Einer + Zehner (7 + 5 + 30).
    id: 'zr2-140-2',
    pages: '141',
    example: '7 + 5 + 30 = □',
    title: {
      en: 'Across a ten: ones first',
      de: 'Zehnerüberschreitung: Einer + Einer + Zehner',
      es: 'Pasar la decena: unidades primero',
      fr: 'Passer la dizaine : unités d’abord',
    },
    plan: { distinct: 100, formats: [onesThenTens!, smallFirst!] },
  },
  {
    // p. 141, exercises 2–3: like Zahra, first to the next ten; 8 is split into 3 and 5.
    id: 'zr2-140-3',
    pages: '141',
    example: '37 + 3 + 2 = □',
    title: {
      en: 'Across a ten: to the next ten',
      de: 'Zehnerüberschreitung: Auf den nächsten Zehner',
      es: 'Pasar la decena: hasta la decena',
      fr: 'Passer la dizaine : jusqu’à la dizaine',
    },
    plan: { distinct: 100, formats: [nextTenFirst!, split!] },
  },
  {
    // p. 142, exercises 1–4: choose your way, Rechenpäckchen 43 + 5, 44 + 5, the + 8 flowers.
    id: 'zr2-140-4',
    pages: '142',
    example: '56 + 8 = □',
    title: {
      en: 'Across a ten: packets',
      de: 'Zehnerüberschreitung: Rechenpäckchen',
      es: 'Pasar la decena: series',
      fr: 'Passer la dizaine : séries',
    },
    plan: { distinct: 200, formats: [plusCrossing!, packet] },
  },
  {
    // p. 143, the box and exercises 1–3: Wiffzack's trick, 16 + 9 is 16 + 10 − 1; 25 + 8.
    id: 'zr2-140-5',
    pages: '143',
    example: '16 + 10 − 1 = □',
    title: {
      en: 'The trick for + 9',
      de: 'Rechenvorteil: + 9 und + 8',
      es: 'El truco del + 9',
      fr: 'L’astuce du + 9',
    },
    plan: { distinct: 100, formats: [trick!, plusNine] },
  },
  {
    // p. 145, the box and exercise 1: 50 dag + 50 dag = 1 kg; tally the weights for 82 dag.
    id: 'zr2-144-1',
    pages: '145',
    example: '50 dag + 20 dag + 10 dag + 2 dag = □ dag',
    title: {
      en: 'Weights: the weight set',
      de: 'Gewicht: Strichliste',
      es: 'Pesos: las pesas',
      fr: 'Masses : les poids',
    },
    plan: { distinct: 50, formats: [weightSet!, missingWeight!] },
  },
  {
    // p. 146, the box and exercise 1: 1 kg = 100 dag; how many dag are missing to a kg?
    id: 'zr2-144-2',
    pages: '146',
    example: '72 dag + □ dag = 1 kg',
    title: {
      en: 'Weights: dag to a kilo',
      de: 'Gewicht: Ergänzen auf 1 kg',
      es: 'Pesos: dag hasta 1 kg',
      fr: 'Masses : dag jusqu’à 1 kg',
    },
    plan: { distinct: 200, formats: [dagToKilo!] },
  },
  {
    // p. 146, exercises 2–3: the baker's kilo of flour, three ways; weights that balance.
    id: 'zr2-144-3',
    pages: '146',
    example: '1 kg = 50 dag + 25 dag + □ dag',
    title: {
      en: 'Weights: balance the scales',
      de: 'Gewicht: Gleichgewicht',
      es: 'Pesos: equilibra la balanza',
      fr: 'Masses : équilibre la balance',
    },
    plan: { distinct: 60, formats: [bakerFlour, balance!] },
  },
  {
    // p. 147, the box and exercises 1–2: apricots of 5 dag, carrots, eggs, plums; the pumpkin.
    id: 'zr2-144-4',
    pages: '147',
    example: '5 × 5 dag = □ dag',
    title: {
      en: 'Calculating with weights',
      de: 'Mit Gewichten rechnen',
      es: 'Calcular con pesos',
      fr: 'Calculer avec des masses',
    },
    plan: { distinct: 60, formats: [weightTimes!, pumpkin!] },
  },
  {
    // p. 148, exercises 2–3: Severin's Gugelhupf, what is left, and everything twice.
    id: 'zr2-144-5',
    pages: '148',
    example: '100 dag − 25 dag = □ dag',
    title: {
      en: 'Weights: baking a Gugelhupf',
      de: 'Sachprobleme: Gugelhupf',
      es: 'Pesos: hornear un bizcocho',
      fr: 'Masses : cuire un kouglof',
    },
    plan: { distinct: 100, formats: [leftover!, recipeDouble] },
  },
  {
    // p. 149, exercise 2: Logicals, Ayla is 3 kg lighter than Annika.
    id: 'zr2-150-1',
    pages: '149',
    example: '□ kg + 3 kg = 34 kg',
    title: {
      en: 'Logic puzzles: weights',
      de: 'Kopfnüsse: Logicals',
      es: 'Acertijos: pesos',
      fr: 'Énigmes : masses',
    },
    plan: { distinct: 30, formats: [logicalWeights!] },
  },
  {
    // p. 150, exercise 1: 34 + 21, 43 + 42, 72 + 14.
    id: 'zr2-150-2',
    pages: '150',
    example: '34 + 21 = □',
    title: {
      en: 'Check: plus',
      de: 'Mathe-Check: Plusrechnen',
      es: 'Repaso: suma',
      fr: 'Bilan : addition',
    },
    plan: { distinct: 200, formats: [plusMixed!] },
  },
  {
    // p. 150, exercises 2 and 6: 60 dag + □ = 1 kg, 1 kg − 26 dag, Lilo's sack of 80 dag.
    id: 'zr2-150-3',
    pages: '150',
    example: '60 dag + □ dag = 1 kg',
    title: {
      en: 'Check: weights',
      de: 'Mathe-Check: Gewichte',
      es: 'Repaso: pesos',
      fr: 'Bilan : masses',
    },
    plan: { distinct: 200, formats: [dagToKilo!, kiloMinus, flourSack!] },
  },
  {
    // p. 150, exercise 3: 56 − 22, 94 − 52, 87 − 61.
    id: 'zr2-150-4',
    pages: '150',
    example: '56 − 22 = □',
    title: {
      en: 'Check: minus',
      de: 'Mathe-Check: Minusrechnen',
      es: 'Repaso: resta',
      fr: 'Bilan : soustraction',
    },
    plan: { distinct: 200, formats: [minusMixed!] },
  },
  {
    // p. 150, exercise 4: 70 − 5, 80 − 6, 40 − 37, 90 − 54.
    id: 'zr2-150-5',
    pages: '150',
    example: '40 − 27 = □',
    title: {
      en: 'Check: tens minus',
      de: 'Mathe-Check: Zehner minus',
      es: 'Repaso: decenas menos',
      fr: 'Bilan : dizaines moins',
    },
    plan: { distinct: 200, formats: [tenMinusOnes!, tenMinusMixed!] },
  },
  {
    // p. 150, exercise 8: 48 + 7, 56 + 5, 79 + 4 across a ten.
    id: 'zr2-150-6',
    pages: '150',
    example: '48 + 7 = □',
    title: {
      en: 'Check: across a ten',
      de: 'Mathe-Check: Zehnerüberschreitung',
      es: 'Repaso: pasar la decena',
      fr: 'Bilan : passer la dizaine',
    },
    plan: { distinct: 200, formats: [plusCrossing!, split!] },
  },
];
