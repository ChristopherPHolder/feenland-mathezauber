import { format, Format, int, pick, q } from '../formats';
import { knowledgeAt, minusKind, plusKind } from '../knowledge';
import type { LessonStep } from '../steps';
import { chapter8 } from './chapter-08';

/** Chapter 8's practice levels, lesson by lesson in book order (see ../steps.ts). */

/**
 * The other ways to write a fact from its Schlüsselaufgabe, as the key pictures on pages 157, 159
 * and 176 show it: 3 and 4 from 2, 4, 6 and 7 from 5, 8 and 9 from 10. `7 × 6 = □ + 12` (the key
 * fact's result), `7 × 6 = 5 × 6 + □ × 6` (how many more rows) and `7 × 6 = □ × 6 + 12` (which
 * key fact). Only sums and differences the class can work out by `page`.
 */
export function keyFactWays(table: number, page: number): Format {
  const known = knowledgeAt(page);
  return format((r) => {
    const [n, key] = pick(r, [
      [3, 2],
      [4, 2],
      [4, 5],
      [6, 5],
      [7, 5],
      [8, 10],
      [9, 10],
    ] as const);
    const keyProduct = key * table;
    const gap = Math.abs(n - key) * table;
    const up = n > key;
    const fits = up
      ? known.plus.includes(plusKind(keyProduct, gap))
      : known.minus.includes(minusKind(keyProduct, gap));
    if (!fits) return null;
    const sign = up ? '+' : '−';
    return pick(r, [
      q(`${n} × ${table} = □ ${sign} ${gap}`, keyProduct),
      q(`${n} × ${table} = ${key} × ${table} ${sign} □ × ${table}`, Math.abs(n - key)),
      q(`${n} × ${table} = □ × ${table} ${sign} ${gap}`, key),
    ]);
  });
}

/** Whole numbers the class doubles on page 151: 1 to 10 and whole tens to 50. */
const FIRST_DOUBLES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 20, 30, 40, 50];
/** Even numbers from 12 to 98, as Mathe-Check 8 halves them: 14, 66, 38. */
const EVEN_TWO_DIGIT = Array.from({ length: 44 }, (_, i) => 12 + 2 * i);

// Verdoppeln, pp. 151–153.
const [double, doubleMoney, , doubledFrom, , doubleTwoWays, houses, housesDown, evenSums] =
  chapter8['zr2-151']!.formats;

// Halbieren, pp. 154–156.
const [halfMoney, halfTens, halfMixed, , halfTwoSteps] = chapter8['zr2-154']!.formats;

// Malreihe von 6, pp. 157–158, and von 8, pp. 159–161: the same formats in the same order.
const [
  sixFacts,
  sixSwap,
  sixWhich,
  sixNeighbours,
  ,
  sixDoubleThree,
  ,
  sixShare,
  sixShareBack,
  sixLine,
] = chapter8['zr2-157']!.formats;
const [
  eightFacts,
  ,
  ,
  eightNeighbours,
  ,
  eightDoubleFour,
  eightHalfTable,
  eightShare,
  eightShareBack,
  eightLine,
  eightRods,
  sixAgain,
  sixMeetsEight,
  equalGroups,
] = chapter8['zr2-159']!.formats;

// Kopfrechnen, Muster, Klecksaufgaben, pp. 162–164.
const [
  change,
  leftOver,
  shorter,
  olderSteps,
  timesAndMore,
  sameForEach,
  pattern,
  plusBlot,
  minusBlot,
  timesBlot,
  missingNumber,
  twoBlots,
] = chapter8['zr2-162']!.formats;

// Mathe-Check 8, p. 165.
const [checkTwoWays, checkDoubleMoney, checkOddHouses, , checkTimes, checkShare, checkWhich] =
  chapter8['zr2-165']!.formats;

export const chapter8Steps: readonly LessonStep[] = [
  // ——— Verdoppeln, pp. 151–153 ———
  {
    // p. 151, exercises 1, 3 and 5: das Doppelte of 3 pencils, 1 roll and 5 €, the Rechenpäckchen
    // 2 · 10, 2 · 20, □ · □ = 60, and Zahra's Plusrechnung to 2 · 10.
    id: 'zr2-151-1',
    pages: '151',
    example: '2 × 20 = □',
    title: {
      en: 'Doubling: the double',
      de: 'Verdoppeln: das Doppelte',
      es: 'Doblar: el doble',
      fr: 'Doubler : le double',
    },
    plan: {
      distinct: 40,
      formats: [
        format((r) => {
          const n = pick(r, FIRST_DOUBLES);
          return q(`2 × ${n} = □`, 2 * n);
        }),
        format((r) => {
          const n = pick(r, FIRST_DOUBLES);
          return q(`${n} + ${n} = □`, 2 * n);
        }),
        format((r) => {
          const n = pick(r, FIRST_DOUBLES);
          return r() < 0.5 ? q(`2 × □ = ${2 * n}`, n) : q(`${2 * n} = 2 × □`, n);
        }),
      ],
    },
  },
  {
    // p. 152, exercises 1–2: double 23 and 41, 30, 22, 34 … in two ways, tens and ones apart.
    id: 'zr2-151-2',
    pages: '152',
    example: '2 × 43 = 2 × 40 + □',
    title: {
      en: 'Doubling: tens and ones',
      de: 'Verdoppeln: gemischte Zehner',
      es: 'Doblar: decenas y unidades',
      fr: 'Doubler : dizaines et unités',
    },
    plan: { distinct: 60, formats: [double!, doubleTwoWays!] },
  },
  {
    // p. 152, exercise 3: a Rechengeschichte with euros to 2 · 43 = 86, and back to the 43.
    id: 'zr2-151-3',
    pages: '152',
    example: '2 × 43 € = □ €',
    title: {
      en: 'Doubling: money stories',
      de: 'Verdoppeln: Rechengeschichten mit Euro',
      es: 'Doblar: historias con dinero',
      fr: 'Doubler : histoires d’argent',
    },
    plan: { distinct: 60, formats: [doubleMoney!, doubledFrom!] },
  },
  {
    // p. 153, intro and exercises 1–2: go on with the even and the odd house numbers, up and down.
    id: 'zr2-151-4',
    pages: '153',
    example: '32, 34, 36, □',
    title: {
      en: 'Even and odd house numbers',
      de: 'Gerade und ungerade Hausnummern',
      es: 'Números de casa pares e impares',
      fr: 'Numéros pairs et impairs',
    },
    plan: { distinct: 100, formats: [houses!, housesDown!] },
  },
  {
    // p. 153, exercise 3: two numbers whose sum is even, 12 + 14 or 23 + 15.
    id: 'zr2-151-5',
    pages: '153',
    example: '23 + 15 = □',
    title: {
      en: 'Even sums',
      de: 'Gerade Ergebnisse: Probiere!',
      es: 'Sumas pares',
      fr: 'Sommes paires',
    },
    plan: { distinct: 50, formats: [evenSums!] },
  },

  // ——— Halbieren, pp. 154–156 ———
  {
    // p. 154, intro: Zahra halves 2 € to 10 € with the ruler; even amounts share out fairly.
    id: 'zr2-154-1',
    pages: '154',
    example: 'Half of 8 € = □ €',
    title: {
      en: 'Halving: money to 20',
      de: 'Halbieren: Geld bis 20',
      es: 'Mitad: dinero hasta 20',
      fr: 'Moitié : argent jusqu’à 20',
    },
    plan: {
      distinct: 40,
      knowledge: () => knowledgeAt(154),
      formats: [
        format((r) => {
          const whole = 2 * int(r, 1, 10);
          const unit = pick(r, ['€', '€', 'c']);
          return q(`Half of ${whole} ${unit} = □ ${unit}`, whole / 2);
        }),
        format((r) => {
          const whole = 2 * int(r, 1, 10);
          return r() < 0.5
            ? q(`Half of ${whole} = □`, whole / 2)
            : q(`${whole} ÷ 2 = □`, whole / 2);
        }),
      ],
    },
  },
  {
    // p. 155, intro and exercises 1–2: change a 10-€ note to halve 30 €, 50, 70 and 90 : 2.
    id: 'zr2-154-2',
    pages: '155',
    example: '90 ÷ 2 = □',
    title: {
      en: 'Halving whole tens',
      de: 'Halbieren von reinen Zehnern',
      es: 'Mitad de decenas',
      fr: 'Moitié des dizaines',
    },
    plan: { distinct: 40, knowledge: () => knowledgeAt(155), formats: [halfTens!, halfMoney!] },
  },
  {
    // p. 155, exercise 3: "Die Hälfte einer Zahl ist 15. Wie heißt die Zahl?"
    id: 'zr2-154-3',
    pages: '155',
    example: 'Half of □ = 15',
    title: {
      en: 'Halving: which number?',
      de: 'Halbieren: Wie heißt die Zahl?',
      es: 'Mitad: ¿qué número?',
      fr: 'Moitié : quel nombre ?',
    },
    plan: {
      distinct: 40,
      knowledge: () => knowledgeAt(155),
      formats: [
        halfTens!,
        format((r) => {
          const half = 5 * int(r, 1, 10);
          return pick(r, [
            q(`Half of □ = ${half}`, 2 * half),
            q(`□ ÷ 2 = ${half}`, 2 * half),
            q(`Half of □ € = ${half} €`, 2 * half),
          ]);
        }),
      ],
    },
  },
  {
    // p. 156, intro and exercises 1–2: halve 46 € as 40 : 2 and 6 : 2, 64 and 32 with money, the
    // Rechenpäckchen 38 : 2, 52 : 2, 56 : 2.
    id: 'zr2-154-4',
    pages: '156',
    example: '46 ÷ 2 = 40 ÷ 2 + □',
    title: {
      en: 'Halving mixed tens',
      de: 'Halbieren von gemischten Zehnern',
      es: 'Mitad de números mixtos',
      fr: 'Moitié des nombres mixtes',
    },
    plan: { distinct: 100, formats: [halfMixed!, halfTwoSteps!] },
  },

  // ——— Malreihe von 6, pp. 157–158 ———
  {
    // p. 157, intro: the Schlüsselaufgaben 1, 2, 5 and 10 · 6, and the other facts from them.
    id: 'zr2-157-1',
    pages: '157',
    example: '6 × 6 = 5 × 6 + □',
    title: {
      en: 'Sixes: key facts',
      de: 'Malreihe 6: Schlüsselaufgaben',
      es: 'El 6: operaciones clave',
      fr: 'Le 6 : calculs clés',
    },
    plan: { distinct: 30, formats: [sixFacts!, sixNeighbours!, keyFactWays(6, 157)] },
  },
  {
    // p. 157, exercises 1–2: the results on the number line, and the 3 table doubled.
    id: 'zr2-157-2',
    pages: '157',
    example: '8 × 6 = 2 × □',
    title: {
      en: 'Sixes: double the threes',
      de: 'Malreihe 6: Malreihe 3 verdoppeln',
      es: 'El 6: dobla el 3',
      fr: 'Le 6 : double du 3',
    },
    plan: { distinct: 40, formats: [sixLine!, sixDoubleThree!] },
  },
  {
    // p. 157, exercise 3: a times fact of 6 for 24, 30, 12, 18, and its Tauschaufgabe.
    id: 'zr2-157-3',
    pages: '157',
    example: '24 = □ × 6',
    title: {
      en: 'Sixes: which fact?',
      de: 'Malreihe 6: Tauschaufgaben',
      es: 'El 6: ¿qué multiplicación?',
      fr: 'Le 6 : quelle multiplication ?',
    },
    plan: { distinct: 30, formats: [sixWhich!, sixSwap!] },
  },
  {
    // p. 158, exercises 2 and 4: a beetle has 6 legs, the table both ways, and sharing by 6.
    id: 'zr2-157-4',
    pages: '158',
    example: '42 ÷ 6 = □',
    title: {
      en: 'Sixes: beetle legs',
      de: 'Malreihe 6: Käferbeine teilen',
      es: 'El 6: patas de escarabajo',
      fr: 'Le 6 : pattes de scarabée',
    },
    plan: { distinct: 30, formats: [sixFacts!, sixShare!, sixShareBack!] },
  },

  // ——— Malreihe von 8, pp. 159–161 ———
  {
    // p. 159, intro: the pizzas, Schlüsselaufgaben 1, 2, 5 and 10 · 8, and the facts between.
    id: 'zr2-159-1',
    pages: '159',
    example: '9 × 8 = 10 × 8 − □',
    title: {
      en: 'Eights: key facts',
      de: 'Malreihe 8: Schlüsselaufgaben',
      es: 'El 8: operaciones clave',
      fr: 'Le 8 : calculs clés',
    },
    plan: { distinct: 30, formats: [eightFacts!, eightNeighbours!, keyFactWays(8, 159)] },
  },
  {
    // p. 159, exercises 1–2: the results on the number line, and the 4 table doubled.
    id: 'zr2-159-2',
    pages: '159',
    example: '6 × 8 = 2 × □',
    title: {
      en: 'Eights: double the fours',
      de: 'Malreihe 8: Malreihe 4 verdoppeln',
      es: 'El 8: dobla el 4',
      fr: 'Le 8 : double du 4',
    },
    plan: { distinct: 40, formats: [eightLine!, eightDoubleFour!, eightHalfTable!] },
  },
  {
    // p. 160, exercises 2 and 4: a spider has 8 legs, the table both ways, and sharing by 8.
    id: 'zr2-159-3',
    pages: '160',
    example: '56 ÷ 8 = □',
    title: {
      en: 'Eights: spider legs',
      de: 'Malreihe 8: Spinnenbeine teilen',
      es: 'El 8: patas de araña',
      fr: 'Le 8 : pattes d’araignée',
    },
    plan: { distinct: 30, formats: [eightFacts!, eightShare!, eightShareBack!] },
  },
  {
    // p. 160, exercises 3 and 5: the cube rods 2 · 8 + 1 · 8, and 40 matches in equal groups.
    id: 'zr2-159-4',
    pages: '160',
    example: '40 = □ × 5',
    title: {
      en: 'Eights: equal groups',
      de: 'Malreihe 8: gleich große Mengen',
      es: 'El 8: grupos iguales',
      fr: 'Le 8 : groupes égaux',
    },
    plan: { distinct: 40, formats: [eightRods!, equalGroups!] },
  },
  {
    // p. 161: 18 bottles in 6-packs, a crate of 8 carried 5 times; where the 6 and 8 tables meet.
    id: 'zr2-159-5',
    pages: '161',
    example: '18 ÷ 6 = □',
    title: {
      en: 'Sixes and eights: bottles',
      de: 'Teilen und Malnehmen mit 6 und 8',
      es: 'El 6 y el 8: botellas',
      fr: 'Le 6 et le 8 : bouteilles',
    },
    plan: { distinct: 30, formats: [sixAgain!, eightFacts!, sixMeetsEight!] },
  },

  // ——— Kopfrechnen, Muster, Klecksaufgaben, pp. 162–164 ———
  {
    // p. 162: Familie Lenz with euros and measures, change from 50 €, 1 kg flour less 35 dag,
    // trousers 35 cm shorter.
    id: 'zr2-162-1',
    pages: '162',
    example: '50 € − 43 € = □ €',
    title: {
      en: 'Mental maths: money and measures',
      de: 'Kopfrechnen: Geld und Maße',
      es: 'Cálculo mental: dinero y medidas',
      fr: 'Calcul mental : argent et mesures',
    },
    plan: { distinct: 100, formats: [change!, leftOver!, shorter!] },
  },
  {
    // p. 162: Familie Lenz's ages (4-mal so alt, 5 Jahre älter), 17 and 10 steps, 12 sandwiches
    // shared fairly.
    id: 'zr2-162-2',
    pages: '162',
    example: '4 × 8 + 5 = □',
    title: {
      en: 'Mental maths: family stories',
      de: 'Kopfrechnen: Familie Lenz',
      es: 'Cálculo mental: la familia',
      fr: 'Calcul mental : la famille',
    },
    plan: { distinct: 100, formats: [olderSteps!, timesAndMore!, sameForEach!] },
  },
  {
    // p. 163, exercises 2–4: go on with a pattern, here a row of numbers.
    id: 'zr2-162-3',
    pages: '163',
    example: '54, 58, 62, □',
    title: {
      en: 'Patterns: go on',
      de: 'Muster fortsetzen',
      es: 'Continúa la serie',
      fr: 'Continue la suite',
    },
    plan: { distinct: 100, formats: [pattern!] },
  },
  {
    // p. 164, intro and exercise 1: Welche Ziffer fehlt? 45 + 2□ = 68, 97 − □8 = 79, 8 · 4 = 3□.
    id: 'zr2-162-4',
    pages: '164',
    example: '45 + 2□ = 68',
    title: {
      en: 'Ink blots: which digit?',
      de: 'Klecksaufgaben: Welche Ziffer fehlt?',
      es: 'Manchas: ¿qué cifra?',
      fr: 'Taches : quel chiffre ?',
    },
    plan: { distinct: 100, formats: [plusBlot!, minusBlot!, timesBlot!] },
  },
  {
    // p. 164, exercises 2 and 4: Welche Zahl fehlt? 63 + □ = 71, □ : 8 = 7, and 11 − □ = □ · 3.
    id: 'zr2-162-5',
    pages: '164',
    example: '63 + □ = 71',
    title: {
      en: 'Ink blots: which number?',
      de: 'Klecksaufgaben: Welche Zahl fehlt?',
      es: 'Manchas: ¿qué número?',
      fr: 'Taches : quel nombre ?',
    },
    plan: { distinct: 100, formats: [missingNumber!, twoBlots!] },
  },

  // ——— Mathe-Check 8, p. 165 ———
  {
    // Exercise 1: double 42 € and write both ways.
    id: 'zr2-165-1',
    pages: '165',
    example: '2 × 42 € = □ €',
    title: {
      en: 'Check: doubling',
      de: 'Mathe-Check: Verdoppeln',
      es: 'Repaso: doblar',
      fr: 'Bilan : doubler',
    },
    plan: { distinct: 50, formats: [checkDoubleMoney!, checkTwoWays!] },
  },
  {
    // Exercise 2: go on with the odd house numbers from 41.
    id: 'zr2-165-2',
    pages: '165',
    example: '41, 43, 45, □',
    title: {
      en: 'Check: odd house numbers',
      de: 'Mathe-Check: ungerade Hausnummern',
      es: 'Repaso: números impares',
      fr: 'Bilan : numéros impairs',
    },
    plan: { distinct: 100, formats: [checkOddHouses!] },
  },
  {
    // Exercise 3: even numbers can be halved, 14, 66, 38, 74, 82, 28, 12.
    id: 'zr2-165-3',
    pages: '165',
    example: 'Half of 66 = □',
    title: {
      en: 'Check: halving',
      de: 'Mathe-Check: Halbieren',
      es: 'Repaso: la mitad',
      fr: 'Bilan : la moitié',
    },
    plan: {
      distinct: 80,
      formats: [
        format((r) => {
          const whole = pick(r, EVEN_TWO_DIGIT);
          return r() < 0.5
            ? q(`Half of ${whole} = □`, whole / 2)
            : q(`${whole} ÷ 2 = □`, whole / 2);
        }),
      ],
    },
  },
  {
    // Exercise 4: lay 48 with money and halve it, tens and ones apart.
    id: 'zr2-165-4',
    pages: '165',
    example: 'Half of 48 € = □ €',
    title: {
      en: 'Check: halving money',
      de: 'Mathe-Check: Geld halbieren',
      es: 'Repaso: mitad del dinero',
      fr: 'Bilan : moitié de l’argent',
    },
    plan: {
      distinct: 80,
      formats: [
        format((r) => {
          const whole = pick(r, EVEN_TWO_DIGIT);
          return r() < 0.5
            ? q(`Half of ${whole} € = □ €`, whole / 2)
            : q(`${whole} € ÷ 2 = □ €`, whole / 2);
        }),
        halfTwoSteps!,
      ],
    },
  },
  {
    // Exercise 5: Rechne! 7 · 6, 36 : 6, ___ · 8 = 32.
    id: 'zr2-165-5',
    pages: '165',
    example: '□ × 8 = 32',
    title: {
      en: 'Check: sixes and eights',
      de: 'Mathe-Check: Malreihen 6 und 8',
      es: 'Repaso: el 6 y el 8',
      fr: 'Bilan : le 6 et le 8',
    },
    plan: { distinct: 50, formats: [checkTimes!, checkShare!, checkWhich!] },
  },
];
