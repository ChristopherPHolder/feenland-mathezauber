import { Format, format, int, pick, q } from '../formats';
import type { LessonStep } from '../steps';
import {
  check,
  fourTable,
  grouping,
  inverse,
  mixedTables,
  neighbours,
  nextTen,
  toHundred,
} from './chapter-05';

/** Chapter 5's practice levels, lesson by lesson in book order (see ../steps.ts). */

/**
 * A lesson format on every round: a practice level that is all about the format a lesson keeps
 * for medium or hard rounds asks it from the first round on.
 */
const always = ({ make }: Format): Format => ({ make });

/** The key facts of a table: 1, 2, 5 and 10 times (page 93). */
const KEYS = [1, 2, 5, 10] as const;

// Aufteilen, pp. 85–88. The lesson's formats, in the order the book's exercises come.
const [groupShare, groupBecause, circle, measures, dumplings, howMany, groupSize] =
  grouping.formats;

// Umkehraufgaben, pp. 89–90.
const [inverseShare, inverseBecause, inverseGroupSize, leftSide, sameResult, tableRow, lengths] =
  inverse.formats;

/** Page 89, exercise 2: the four divisions of 10 and 20, and their times facts. */
const tenAndTwenty = format((r) => {
  const whole = pick(r, [10, 20]);
  const by = pick(r, [2, 5, 10]);
  const each = whole / by;
  switch (int(r, 0, 3)) {
    case 0:
      return q(`${whole} ÷ ${by} = □`, each);
    case 1:
      return q(`${whole} ÷ □ = ${each}`, by);
    case 2:
      return q(`□ × ${by} = ${whole}`, each);
    default:
      return q(`${each} × □ = ${whole}`, by);
  }
});

/** Page 90: the divisions to a result of the 5 and the 10 table, 30 ÷ 5 and 30 ÷ 10. */
const fiveAndTen = format((r) => {
  const whole = 10 * int(r, 1, 5);
  const by = whole <= 20 ? pick(r, [2, 5, 10]) : pick(r, [5, 10]);
  return r() < 0.6 ? q(`${whole} ÷ ${by} = □`, whole / by) : q(`${whole} ÷ □ = ${whole / by}`, by);
});

// Nachbaraufgaben, Schlüsselaufgaben, Tauschaufgaben, pp. 92–94.
const [neighbourFactor, neighbourResult, , keyFacts, swap, swapped] = neighbours.formats;

/** Page 92, exercise 1: the larger neighbour, 2 more in the 2 table: 7 × 2 + 2 = □. */
const largerNeighbour = format((r) => {
  const t = pick(r, KEYS);
  const n = int(r, 1, 9);
  switch (int(r, 0, 2)) {
    case 0:
      return q(`${n} × ${t} + ${t} = □`, (n + 1) * t);
    case 1:
      return q(`${n} × ${t} + ${t} = □ × ${t}`, n + 1);
    default:
      return q(`${n + 1} × ${t} = ${n} × ${t} + □`, t);
  }
});

/** Page 92, exercise 2: the smaller neighbour, 5 fewer in the 5 table: 8 × 5 − 5 = □. */
const smallerNeighbour = format((r) => {
  const t = pick(r, KEYS);
  const n = int(r, 2, 10);
  switch (int(r, 0, 2)) {
    case 0:
      return q(`${n} × ${t} − ${t} = □`, (n - 1) * t);
    case 1:
      return q(`${n} × ${t} − ${t} = □ × ${t}`, n - 1);
    default:
      return q(`${n - 1} × ${t} = ${n} × ${t} − □`, t);
  }
});

/** Page 93: the key facts themselves, 1, 2, 5 and 10 times 2, 5 and 10. */
const keyFact = format((r) => {
  const key = pick(r, KEYS);
  const t = pick(r, [2, 5, 10]);
  return q(`${key} × ${t} = □`, key * t);
});

// Malreihe von 4, pp. 95–96.
const [legs, fourKeysBySwap, fourRow, fourFromKeys, fourNeighbour, , , , fourTotal] =
  fourTable.formats;

/** Page 95, exercise 2: the key facts of 4 by swapping: 5 × 4 = 4 × □, 4 × 5 = 5 × □. */
const fourSwap = format((r) => {
  const n = pick(r, [1, 2, 5, 10, 1, 2, 5, 10, 6, 7, 8, 9]);
  switch (int(r, 0, 2)) {
    case 0:
      return q(`${n} × 4 = 4 × □`, n);
    case 1:
      return q(`□ × 4 = 4 × ${n}`, n);
    default:
      return q(`4 × ${n} = ${n} × □`, 4);
  }
});

/** Page 96, exercise 3: 24 ÷ 4 = □, weil □ × 4 = 24; 24 = □ × 4; 6 × □ = 24. */
const fourBecause = format((r) => {
  const n = int(r, 1, 10);
  switch (int(r, 0, 3)) {
    case 0:
      return q(`${4 * n} ÷ 4 = □`, n);
    case 1:
      return q(`□ × 4 = ${4 * n}`, n);
    case 2:
      return q(`${4 * n} = □ × 4`, n);
    default:
      return q(`${n} × □ = ${4 * n}`, 4);
  }
});

// Gemischte Malreihen, pp. 97–100.
const [
  trainiere,
  mixedBecause,
  mixedLeftSide,
  raceCars,
  mixedShare,
  circus,
  doubling,
  mixedRow,
  mixedSameResult,
  mixedGroupSize,
  riddle,
  between,
] = mixedTables.formats;

// Auf den nächsten Zehner, p. 112.
const [fillTen, whichTen, numberHouse, houseStart, inkToTen] = nextTen.formats;

// Ergänzen auf 100, pp. 113–114.
const [fillHundred, startHundred, twoSteps, change, wiffzack] = toHundred.formats;

/** Page 114, exercise 3: the snorkel mask costs seven 5-euro notes; change from 100 €. */
const notesChange = format((r) => {
  const note = pick(r, [2, 5, 10]);
  const count = int(r, 2, note === 10 ? 9 : 10);
  return q(`${count} × ${note} € + □ € = 100 €`, 100 - count * note);
});

// Kopfnüsse and Mathe-Check 5, pp. 115–116.
const [
  checkShare,
  checkBecause,
  checkNeighbour,
  checkRow,
  checkFillTen,
  checkFillHundred,
  checkTwoSteps,
  checkTrain,
] = check.formats;

/** Page 116, exercise 4: the key fact's neighbour as a result: 5 × 4 + 4 = □. */
const keyNeighbour = format((r) => {
  const t = pick(r, [2, 4, 5, 10]);
  const [key, up] = pick(r, [
    [1, true],
    [2, true],
    [2, false],
    [5, true],
    [5, false],
    [10, false],
  ] as const);
  return q(`${key} × ${t} ${up ? '+' : '−'} ${t} = □`, (up ? key + 1 : key - 1) * t);
});

export const chapter5Steps: readonly LessonStep[] = [
  // Aufteilen, pp. 85–88.
  {
    // p. 85, exercises 1–4: always 5 strawberries on a plate, 4 flowers in a vase, 3 dumplings
    // in a bowl, 2 pears in a basket; circle the groups and count the plates.
    id: 'zr2-85-1',
    pages: '85',
    example: '5 + 5 = □ × 5',
    title: {
      en: 'Grouping: circle the groups',
      de: 'Aufteilen: Kreise die Menge ein',
      es: 'Repartir: rodea los grupos',
      fr: 'Partager : entoure les groupes',
    },
    plan: { distinct: 30, formats: [circle!, dumplings!, groupShare!] },
  },
  {
    // p. 86, Messen: Herr Duftig packs 15 Krapfen 5 to a bag, 20 Schnecken 2 to a pack, 20
    // breads 10 to a tray: R: 15 : 5 = 3.
    id: 'zr2-85-2',
    pages: '86',
    example: '15 ÷ 5 = □',
    title: {
      en: 'Grouping: measuring',
      de: 'Messen: Wie viele Packungen?',
      es: 'Medir: ¿cuántos paquetes?',
      fr: 'Mesurer : combien de paquets ?',
    },
    plan: { distinct: 30, formats: [groupShare!, always(measures!)] },
  },
  {
    // p. 87, the intro and exercises 1–2: 10 : 2 = 5, weil 5 · 2 = 10; Leni asks how many
    // dumplings Oma cooked; 45 dumplings, 5 on each plate, and the weil-multiplication.
    id: 'zr2-85-3',
    pages: '87',
    example: '□ × 2 = 10',
    title: {
      en: 'Grouping: the times check',
      de: 'Messungsaufgabe: weil-Rechnung',
      es: 'Repartir: la prueba con ×',
      fr: 'Partager : la preuve par ×',
    },
    plan: { distinct: 30, formats: [groupBecause!, always(howMany!)] },
  },
  {
    // p. 88, the intro and exercises 1–3: 20 matches, 5 to a figure: 20 : □ = □, weil □ · 5 =
    // 20; 18 children make pairs; 15 bricks make towers of five.
    id: 'zr2-85-4',
    pages: '88',
    example: '20 ÷ □ = 4',
    title: {
      en: 'Grouping: figures and pairs',
      de: 'Messungsaufgaben: Figuren legen',
      es: 'Repartir: figuras y parejas',
      fr: 'Partager : figures et paires',
    },
    plan: { distinct: 30, formats: [always(groupSize!), groupBecause!] },
  },

  // Umkehraufgaben, pp. 89–90.
  {
    // p. 89, the intro and exercise 1: 3 cm : 3 = 1 cm and 3 · 1 cm; the tables ÷ 2 and · 2,
    // ÷ 5 and · 5 side by side, each division with its Umkehraufgabe.
    id: 'zr2-89-1',
    pages: '89',
    example: '14 ÷ 2 = □',
    title: {
      en: 'Inverse sums: ÷ and ×',
      de: 'Umkehraufgaben: Teilen und Malnehmen',
      es: 'Operaciones inversas: ÷ y ×',
      fr: 'Calculs inverses : ÷ et ×',
    },
    plan: { distinct: 30, formats: [inverseShare!, inverseBecause!, always(lengths!)] },
  },
  {
    // p. 89, exercise 2: four divisions for 10 and for 20 (10 : 5, 10 : □ …) and the times
    // fact that goes with each.
    id: 'zr2-89-2',
    pages: '89',
    example: '10 ÷ □ = 2',
    title: {
      en: 'Four divisions of 10 and 20',
      de: 'Vier Teilungsrechnungen',
      es: 'Cuatro divisiones de 10 y 20',
      fr: 'Quatre divisions de 10 et 20',
    },
    plan: { distinct: 30, formats: [tenAndTwenty, inverseGroupSize!] },
  },
  {
    // p. 90, the intro and exercise 1 (left): 30 = 6 · 5 and 30 = 3 · 10; results with two
    // times facts, □ = 10, □ = 20 … □ = 50.
    id: 'zr2-89-3',
    pages: '90',
    example: '6 × 5 = □ × 10',
    title: {
      en: 'One result, two tables',
      de: 'Eine Zahl, zwei Malreihen',
      es: 'Un resultado, dos tablas',
      fr: 'Un résultat, deux tables',
    },
    plan: { distinct: 30, formats: [always(sameResult!), leftSide!] },
  },
  {
    // p. 90, exercises 1–2: continue the 5 and the 10 table, the divisions to their facts, and
    // the results the 2, 5 and 10 tables share.
    id: 'zr2-89-4',
    pages: '90',
    example: '30 ÷ 10 = □',
    title: {
      en: 'Tables of 5 and 10: go on',
      de: 'Malreihen fortsetzen und teilen',
      es: 'Tablas del 5 y del 10',
      fr: 'Tables de 5 et de 10',
    },
    plan: { distinct: 30, formats: [always(tableRow!), fiveAndTen] },
  },

  // Nachbaraufgaben, Schlüsselaufgaben, Tauschaufgaben, pp. 92–94.
  {
    // p. 92, the intro and exercise 1: the larger neighbour's result is 2 larger: 2 · 2 = □,
    // 3 · 2 = □; 7 · 2, 4 · 2, 1 · 2.
    id: 'zr2-92-1',
    pages: '92',
    example: '7 × 2 + 2 = □',
    title: {
      en: 'Neighbour facts: one more',
      de: 'Nachbaraufgaben: die größere',
      es: 'Vecinas: la mayor',
      fr: 'Calculs voisins : le suivant',
    },
    plan: { distinct: 30, formats: [largerNeighbour] },
  },
  {
    // p. 92, exercise 2: the smaller neighbour of 8 · 5, 3 · 5, 10 · 5, 5 · 5 is 5 smaller.
    id: 'zr2-92-2',
    pages: '92',
    example: '8 × 5 − 5 = □',
    title: {
      en: 'Neighbour facts: one fewer',
      de: 'Nachbaraufgaben: die kleinere',
      es: 'Vecinas: la menor',
      fr: 'Calculs voisins : le précédent',
    },
    plan: { distinct: 30, formats: [smallerNeighbour] },
  },
  {
    // p. 92, exercise 3: both neighbours of 8 · 1, 4 · 5, 9 · 2, 5 · 10.
    id: 'zr2-92-3',
    pages: '92',
    example: '4 × 5 + 5 = □ × 5',
    title: {
      en: 'Neighbour facts: both sides',
      de: 'Nachbaraufgaben: beide finden',
      es: 'Vecinas: las dos',
      fr: 'Calculs voisins : les deux',
    },
    plan: { distinct: 30, formats: [neighbourFactor!, neighbourResult!] },
  },
  {
    // p. 93, the intro and exercise 1: the Schlüsselaufgaben 1, 2, 5 and 10 times, and every
    // other fact split into them: 7 · 5 = 5 · 5 + 2 · 5, 9 · 5 = 10 · 5 − 1 · 5.
    id: 'zr2-92-4',
    pages: '93',
    example: '7 × 5 = 5 × 5 + □ × 5',
    title: {
      en: 'Key facts: split it up',
      de: 'Schlüsselaufgaben: Zerlege!',
      es: 'Operaciones clave: descompón',
      fr: 'Calculs clés : décompose',
    },
    plan: { distinct: 30, formats: [keyFact, always(keyFacts!)] },
  },
  {
    // p. 94, the intro and exercises 1–2: 7 · 5 and its Tauschaufgabe 5 · 7 on the
    // Hunderterfeld: 6 · 2, 3 · 10, 9 · 5, 4 · 10 swapped.
    id: 'zr2-92-5',
    pages: '94',
    example: '7 × 5 = 5 × □',
    title: {
      en: 'Swap facts',
      de: 'Tauschaufgaben',
      es: 'Operaciones intercambiadas',
      fr: 'Calculs échangés',
    },
    plan: { distinct: 30, formats: [swap!, swapped!] },
  },

  // Malreihe von 4, pp. 95–96.
  {
    // p. 95, exercises 1 and 3: every farm animal has 4 legs (1 · 4, 2 · 4 …), and the results
    // of the 4 table on the number line from 0 to 40.
    id: 'zr2-95-1',
    pages: '95',
    example: '6 × 4 = □',
    title: {
      en: 'Fours: legs and jumps',
      de: 'Malreihe 4: Beine zählen',
      es: 'El 4: patas y saltos',
      fr: 'Le 4 : pattes et sauts',
    },
    plan: { distinct: 30, formats: [legs!, fourRow!] },
  },
  {
    // p. 95, exercise 2: the key facts of the 4 table by swapping: 4 · 1 and 1 · 4, 4 · 2 and
    // 2 · 4, 4 · 5, 4 · 10.
    id: 'zr2-95-2',
    pages: '95',
    example: '4 × 5 = □ × 4',
    title: {
      en: 'Fours: key facts by swapping',
      de: 'Malreihe 4: Schlüsselaufgaben',
      es: 'El 4: claves intercambiadas',
      fr: 'Le 4 : calculs clés échangés',
    },
    plan: { distinct: 30, formats: [fourKeysBySwap!, fourSwap] },
  },
  {
    // p. 96, exercise 1: "Löse zuerst die Schlüsselaufgabe!" 0 · 4 to 10 · 4, each from the key
    // fact next to it: 6 · 4 = 5 · 4 + 4.
    id: 'zr2-95-3',
    pages: '96',
    example: '7 × 4 = 5 × 4 + □',
    title: {
      en: 'Fours: from the key facts',
      de: 'Malreihe 4: Nachbaraufgaben',
      es: 'El 4: desde las claves',
      fr: 'Le 4 : depuis les calculs clés',
    },
    plan: { distinct: 30, formats: [fourFromKeys!, fourNeighbour!] },
  },
  {
    // p. 96, exercises 3–4: 16 : 4 = □, weil □ · 4 = 16; Herr Holzwurm's 24 table legs make 6
    // tables, and his table of tables and legs.
    id: 'zr2-95-4',
    pages: '96',
    example: '24 ÷ 4 = □',
    title: {
      en: 'Sharing by 4',
      de: 'Teilen durch 4',
      es: 'Dividir entre 4',
      fr: 'Diviser par 4',
    },
    plan: { distinct: 30, formats: [fourBecause, always(fourTotal!)] },
  },

  // Gemischte Malreihen, pp. 97–100 (page 100 only asks which questions a story can answer).
  {
    // p. 97, exercises 1–2: Verdoppelungsaufgaben, 1 · 2 and 2 · 2, 2 · 4 and 4 · 4; then
    // Trainiere: 7 · 4, 8 · 2, 8 · 4.
    id: 'zr2-97-1',
    pages: '97',
    example: '4 × 4 = 2 × □',
    title: {
      en: 'Mixed tables: doubling',
      de: 'Verdoppelungsaufgaben',
      es: 'Tablas mezcladas: doblar',
      fr: 'Tables mêlées : doubler',
    },
    plan: { distinct: 30, formats: [always(doubling!), trainiere!] },
  },
  {
    // p. 97, exercise 2: Trainiere, □ · 5 = 45, □ · 2 = 18, 20 = □ · 5, 36 = □ · 4.
    id: 'zr2-97-2',
    pages: '97',
    example: '□ × 5 = 45',
    title: {
      en: 'Mixed tables: find the factor',
      de: 'Gemischte Malreihen: Trainiere',
      es: 'Tablas mezcladas: busca el factor',
      fr: 'Tables mêlées : trouve le facteur',
    },
    plan: { distinct: 30, formats: [mixedBecause!, mixedLeftSide!] },
  },
  {
    // p. 97, exercise 4: the first number is on the race car; try which table fits: □ = 14
    // with car 7, □ = 24 with car 6.
    id: 'zr2-97-3',
    pages: '97',
    example: '6 × □ = 24',
    title: {
      en: 'Mixed tables: race cars',
      de: 'Rennautos: Probiere!',
      es: 'Tablas mezcladas: coches',
      fr: 'Tables mêlées : voitures',
    },
    plan: { distinct: 30, formats: [raceCars!] },
  },
  {
    // p. 98, the intro and exercises 1 and 4: put a table's results in order and name the
    // table; Leni's circus essay, 10 poodles with 1 ball each, 8 rows with nobody.
    id: 'zr2-97-4',
    pages: '98',
    example: '10 × 1 = □',
    title: {
      en: 'Which table? The circus',
      de: 'Welche Malreihe? Im Zirkus',
      es: '¿Qué tabla? El circo',
      fr: 'Quelle table ? Le cirque',
    },
    plan: { distinct: 30, formats: [always(mixedRow!), circus!] },
  },
  {
    // p. 98, exercises 2–3: four times facts with the result 20, and a fact of the 4 table to
    // compare: 4 · 5 < □ · □, 9 · 4 > □ · □.
    id: 'zr2-97-5',
    pages: '98',
    example: '3 × 4 < □ < 7 × 2',
    title: {
      en: 'Compare times facts',
      de: 'Malrechnungen vergleichen',
      es: 'Compara multiplicaciones',
      fr: 'Compare les multiplications',
    },
    plan: { distinct: 30, formats: [always(mixedSameResult!), always(between!)] },
  },
  {
    // p. 99, exercises 1–4: dividing tables for 2 and 4, 5 and 10; three sums belong together;
    // riddles ("Wenn ich meine Zahl durch 4 teile, kommt 8 heraus") and the times table to fill.
    id: 'zr2-97-6',
    pages: '99',
    example: '□ ÷ 4 = 8',
    title: {
      en: 'Times and sharing riddles',
      de: 'Mal- und Teilungsrechnungen',
      es: 'Acertijos de × y ÷',
      fr: 'Devinettes de × et ÷',
    },
    plan: {
      distinct: 30,
      formats: [mixedShare!, always(riddle!), always(mixedGroupSize!)],
    },
  },

  // Auf den nächsten Zehner, p. 112.
  {
    // p. 112, the intro and exercise 1: how much is missing to the next ten? 7 + □ = 10,
    // 57 + □ = 60, 75 + □ on the Hunderterfeld.
    id: 'zr2-112-1',
    pages: '112',
    example: '57 + □ = 60',
    title: {
      en: 'Next ten: how many more?',
      de: 'Nächster Zehner: Wie viel fehlt?',
      es: 'Decena: ¿cuánto falta?',
      fr: 'Dizaine : combien manque-t-il ?',
    },
    plan: { distinct: 30, formats: [fillTen!] },
  },
  {
    // p. 112, exercise 2: "Wie heißt der nächste Zehner?" 83 → 90, 52, 79, 48, 31, 16, 65.
    id: 'zr2-112-2',
    pages: '112',
    example: '83 + 7 = □',
    title: {
      en: 'Next ten: which ten?',
      de: 'Wie heißt der nächste Zehner?',
      es: 'Decena: ¿cuál es?',
      fr: 'Dizaine : laquelle ?',
    },
    plan: { distinct: 30, formats: [whichTen!] },
  },
  {
    // p. 112, exercise 3: Rechenhäuser with the ten on the roof: 70 over 63, 69, 65, 61.
    id: 'zr2-112-3',
    pages: '112',
    example: '70 = 63 + □',
    title: {
      en: 'Next ten: number houses',
      de: 'Rechenhäuser',
      es: 'Decena: casas de números',
      fr: 'Dizaine : maisons de calcul',
    },
    plan: { distinct: 30, formats: [numberHouse!, always(houseStart!)] },
  },
  {
    // p. 112, exercise 4: two-digit numbers that are always 8 ones from the next ten.
    id: 'zr2-112-4',
    pages: '112',
    example: '□2 + 8 = 30',
    title: {
      en: 'Next ten: ink blots',
      de: 'Nächster Zehner: Klecksrechnungen',
      es: 'Decena: manchas de tinta',
      fr: 'Dizaine : taches d’encre',
    },
    plan: { distinct: 30, formats: [always(inkToTen!)] },
  },

  // Ergänzen auf 100, pp. 113–114.
  {
    // p. 113, the intro and exercise 1: Leni's book, 56 pages read: first to the next ten,
    // then to 100. Rechne in zwei Schritten: 48, 62, 24.
    id: 'zr2-113-1',
    pages: '113',
    example: '56 + 4 + □ = 100',
    title: {
      en: 'To 100 in two steps',
      de: 'Ergänzen auf 100: zwei Schritte',
      es: 'Hasta 100 en dos pasos',
      fr: 'Jusqu’à 100 en deux étapes',
    },
    plan: { distinct: 30, formats: [always(twoSteps!)] },
  },
  {
    // p. 113, exercises 2–3: Ergänze! 21 + □ = 100, 100 = 46 + □; right or wrong, 69 + 41.
    id: 'zr2-113-2',
    pages: '113',
    example: '21 + □ = 100',
    title: {
      en: 'Make 100',
      de: 'Ergänze auf 100!',
      es: 'Completa hasta 100',
      fr: 'Complète jusqu’à 100',
    },
    plan: { distinct: 30, formats: [fillHundred!, startHundred!] },
  },
  {
    // p. 114, Wiffzack's tip and exercises 1–2: the tens make 9 and the ones make 10:
    // 68 + 32 = 100, 41 + 59; why 51 + 59 is wrong.
    id: 'zr2-113-3',
    pages: '114',
    example: '68 + 3□ = 100',
    title: {
      en: 'Wiffzack’s tip',
      de: 'Wiffzacks Tipp',
      es: 'El truco de Wiffzack',
      fr: 'L’astuce de Wiffzack',
    },
    plan: { distinct: 30, formats: [always(wiffzack!)] },
  },
  {
    // p. 114, exercise 3: you pay with a 100-euro note; the swim ring costs 57 €, the snorkel
    // mask seven 5-euro notes. How much change?
    id: 'zr2-113-4',
    pages: '114',
    example: '57 € + □ € = 100 €',
    title: {
      en: 'Change from 100 €',
      de: 'Rückgeld von 100 €',
      es: 'El cambio de 100 €',
      fr: 'La monnaie sur 100 €',
    },
    plan: { distinct: 30, formats: [always(change!), notesChange] },
  },

  // Kopfnüsse and Mathe-Check 5, pp. 115–116.
  {
    // p. 115, exercise 1: the train with 13, 7 and 6 people; 30 in all, how many in the blue
    // carriage?
    id: 'zr2-116-1',
    pages: '115',
    example: '13 + 7 + 6 + □ = 30',
    title: {
      en: 'Brain teaser: the train',
      de: 'Kopfnüsse: Im Zug',
      es: 'Acertijo: el tren',
      fr: 'Casse-tête : le train',
    },
    plan: { distinct: 30, formats: [checkTrain!] },
  },
  {
    // p. 116, exercises 1–2: Kati puts 10 rolls in bags of 2; 4 children share 12 muffins.
    id: 'zr2-116-2',
    pages: '116',
    example: '12 ÷ 4 = □',
    title: {
      en: 'Check: grouping and sharing',
      de: 'Aufteilen und Verteilen',
      es: 'Repaso: repartir',
      fr: 'Bilan : partager',
    },
    plan: { distinct: 30, formats: [checkShare!] },
  },
  {
    // p. 116, exercise 3: find the times fact to 12 : 2 and 50 : 10.
    id: 'zr2-116-3',
    pages: '116',
    example: '□ × 2 = 12',
    title: {
      en: 'Check: the inverse sum',
      de: 'Zur Teilung die Malrechnung',
      es: 'Repaso: la operación inversa',
      fr: 'Bilan : le calcul inverse',
    },
    plan: { distinct: 30, formats: [checkBecause!] },
  },
  {
    // p. 116, exercise 4: the neighbour facts of the key facts 5 · 4, 5 · 2 and 10 · 5.
    id: 'zr2-116-4',
    pages: '116',
    example: '5 × 4 + 4 = □',
    title: {
      en: 'Check: neighbours of key facts',
      de: 'Zur Schlüsselaufgabe die Nachbaraufgabe',
      es: 'Repaso: vecinas de las claves',
      fr: 'Bilan : voisins des calculs clés',
    },
    plan: { distinct: 30, formats: [checkNeighbour!, keyNeighbour] },
  },
  {
    // p. 116, exercise 6: which number does not fit? 15 30 22 25 35 40; 16 4 32 11 36 28.
    id: 'zr2-116-5',
    pages: '116',
    example: '15, 20, 25, □',
    title: {
      en: 'Check: which number fits?',
      de: 'Welche Zahl passt?',
      es: 'Repaso: ¿qué número va?',
      fr: 'Bilan : quel nombre va ?',
    },
    plan: { distinct: 30, formats: [always(checkRow!)] },
  },
  {
    // p. 116, exercise 7: find the next ten of 76, 35 and 47.
    id: 'zr2-116-6',
    pages: '116',
    example: '76 + □ = 80',
    title: {
      en: 'Check: the next ten',
      de: 'Suche den nächsten Zehner!',
      es: 'Repaso: la decena siguiente',
      fr: 'Bilan : la dizaine suivante',
    },
    plan: { distinct: 30, formats: [checkFillTen!] },
  },
  {
    // p. 116, exercise 8: in two steps to 100, 37 + □ = 100.
    id: 'zr2-116-7',
    pages: '116',
    example: '37 + 3 + □ = 100',
    title: {
      en: 'Check: two steps to 100',
      de: 'In zwei Schritten auf 100',
      es: 'Repaso: hasta 100 en dos pasos',
      fr: 'Bilan : jusqu’à 100 en deux étapes',
    },
    plan: { distinct: 30, formats: [always(checkTwoSteps!), checkFillHundred!] },
  },
];
