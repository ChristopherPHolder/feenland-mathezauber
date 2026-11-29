import { format, int, pick, q, Random } from '../formats';
import type { LessonStep } from '../steps';
import { keyFactWays } from './chapter-08-steps';
import { chapter9 } from './chapter-09';

/** Chapter 9's practice levels, lesson by lesson in book order (see ../steps.ts). */

/** Rounded to the nearest ten, a five rounds up: 45 ≈ 50. */
const rounded = (n: number) => Math.floor((n + 5) / 10) * 10;

/** A row of four with one gap, mostly the next one: `1, 8, 15, □`. */
function row(random: Random, first: number, step: number) {
  const numbers = [0, 1, 2, 3].map((i) => first + i * step);
  const gap = pick(random, [3, 3, 2, 1]);
  return q(numbers.map((n, i) => (i === gap ? '□' : String(n))).join(', '), numbers[gap]!);
}

// Minusrechnen mit Zehnerunterschreitung, pp. 166–167.
const [
  belowTen,
  zahra,
  belowTenMoney,
  minusNine,
  reiko,
  restAfterTen,
  whatWasTaken,
  whatWasThere,
  oneLessEach,
] = chapter9['zr2-166']!.formats;

// Gemischte Zehner mit Zehnerüberschreitung, pp. 168–169.
const [carry, carryWays, borrow, borrowWays, advantage, advantageWay, advantageGap, carryBlot] =
  chapter9['zr2-168']!.formats;

// Unterschied berechnen, pp. 170–171.
const [threeWays, unitWays, sameTens, closeAcross, wall, justBelow, furtherApart] =
  chapter9['zr2-170']!.formats;

// Malreihe von 9, pp. 174–175.
const [
  nineFacts,
  nineSwap,
  nineShare,
  nineLine,
  nineWhich,
  tenTrick,
  nineFromKey,
  nineFromNeighbour,
  nineFamilies,
] = chapter9['zr2-174']!.formats;

// Malreihe von 7, p. 176.
const [
  sevenFacts,
  sevenSwap,
  sevenSwapFact,
  weeks,
  sevenLine,
  weeksTimes,
  sevenFromNeighbour,
  sevenFromKey,
  sevenWhich,
] = chapter9['zr2-176']!.formats;

// Runden, pp. 177–178.
const [roundNumber, roundUnits, roundPrices, roundedPlus, roundedMinus, threePrices] =
  chapter9['zr2-177']!.formats;

// Mathe-Check 9, pp. 179–180.
const [
  checkBelowTen,
  checkReiko,
  ,
  checkBorrow,
  checkWells,
  checkTables,
  checkWhich,
  checkRound,
  checkRoundedPlus,
  checkWallTop,
  checkWallMiddle,
] = chapter9['zr2-180']!.formats;

export const chapter9Steps: readonly LessonStep[] = [
  // ——— Minusrechnen mit Zehnerunterschreitung, pp. 166–167 ———
  {
    // p. 166, intro and exercise 1: Zahra takes 43 − 7 down to the ten first, 43 − 3 − 4.
    id: 'zr2-166-1',
    pages: '166',
    example: '43 − 3 − 4 = □',
    title: {
      en: 'Below the ten: Zahra’s way',
      de: 'Zehnerunterschreitung: wie Zahra',
      es: 'Bajo la decena: como Zahra',
      fr: 'Sous la dizaine : comme Zahra',
    },
    plan: { distinct: 100, formats: [zahra!, restAfterTen!] },
  },
  {
    // p. 166, intro and exercise 2: 43 € − 7 € with coins, Leni's 64 − 5, 45 − 6, 37 − 8.
    id: 'zr2-166-2',
    pages: '166',
    example: '64 − 5 = □',
    title: {
      en: 'Below the ten: work it out',
      de: 'Zehnerunterschreitung: Rechne wie Leni',
      es: 'Bajo la decena: calcula',
      fr: 'Sous la dizaine : calcule',
    },
    plan: { distinct: 100, formats: [belowTen!, belowTenMoney!] },
  },
  {
    // p. 166, exercises 3–4: Rechenpäckchen 65 − 6, 64 − 5, and make your own to □ − □ = 19.
    id: 'zr2-166-3',
    pages: '166',
    example: '65 − 6 = 64 − □',
    title: {
      en: 'Below the ten: number packs',
      de: 'Zehnerunterschreitung: Rechenpäckchen',
      es: 'Bajo la decena: series',
      fr: 'Sous la dizaine : séries',
    },
    plan: { distinct: 100, formats: [oneLessEach!, whatWasThere!, whatWasTaken!] },
  },
  {
    // p. 167, intro and exercises 1–3: Reiko's 43 − 9 as 43 − 10 + 1, immer minus 9, minus 8.
    id: 'zr2-166-4',
    pages: '167',
    example: '43 − 10 + 1 = □',
    title: {
      en: 'Minus 9 and 8: Reiko’s way',
      de: 'Minus 9 und 8: Rechenvorteil',
      es: 'Menos 9 y 8: el truco',
      fr: 'Moins 9 et 8 : l’astuce',
    },
    plan: { distinct: 100, formats: [reiko!, minusNine!] },
  },

  // ——— Gemischte Zehner mit Zehnerüberschreitung, pp. 168–169 ———
  {
    // p. 168, intro and exercise 1: 24 + 18 instruments, four children's ways, 35 + 16 two ways.
    id: 'zr2-168-1',
    pages: '168',
    example: '24 + 10 + 8 = □',
    title: {
      en: 'Plus across the ten: ways',
      de: 'Plusrechnen: Rechenwege',
      es: 'Sumar pasando la decena: caminos',
      fr: 'Addition avec retenue : méthodes',
    },
    plan: { distinct: 100, formats: [carry!, carryWays!] },
  },
  {
    // p. 168, exercises 2–3: 57 + 15, 38 + 57 … and Welche Ziffer fehlt? 45 + 3□ = 82.
    id: 'zr2-168-2',
    pages: '168',
    example: '45 + 3□ = 82',
    title: {
      en: 'Plus across the ten: blots',
      de: 'Plusrechnen: Welche Ziffer fehlt?',
      es: 'Sumar pasando la decena: manchas',
      fr: 'Addition avec retenue : taches',
    },
    plan: { distinct: 100, formats: [carry!, carryBlot!] },
  },
  {
    // p. 169, intro and exercises 1–2: 72 − 28 on the number line, four ways; 95 − 36, 63 − 25.
    id: 'zr2-168-3',
    pages: '169',
    example: '72 − 8 − 20 = □',
    title: {
      en: 'Minus across the ten: ways',
      de: 'Minusrechnen: Rechenwege',
      es: 'Restar pasando la decena: caminos',
      fr: 'Soustraction avec retenue : méthodes',
    },
    plan: { distinct: 100, formats: [borrow!, borrowWays!] },
  },
  {
    // p. 169, exercise 3: Hier gibt es einen Rechenvorteil! 67 − 39 as 67 − 40 + 1.
    id: 'zr2-168-4',
    pages: '169',
    example: '67 − 40 + 1 = □',
    title: {
      en: 'Minus across the ten: shortcut',
      de: 'Minusrechnen: Rechenvorteil',
      es: 'Restar pasando la decena: truco',
      fr: 'Soustraction avec retenue : astuce',
    },
    plan: { distinct: 100, formats: [advantage!, advantageWay!, advantageGap!] },
  },

  // ——— Unterschied berechnen, pp. 170–171 ———
  {
    // p. 170, intro and exercise 1: 49 cm and 52 cm in three ways, Opa 75 and Oma 69 years.
    id: 'zr2-170-1',
    pages: '170',
    example: '49 + □ = 52',
    title: {
      en: 'Difference: three ways',
      de: 'Unterschied: drei Rechenwege',
      es: 'Diferencia: tres caminos',
      fr: 'Différence : trois méthodes',
    },
    plan: { distinct: 100, formats: [threeWays!] },
  },
  {
    // p. 170, exercises 2–3: Severin 42 kg and Reiko 33 kg, scooters for 52 € and 84 €.
    id: 'zr2-170-2',
    pages: '170',
    example: '84 € − 52 € = □ €',
    title: {
      en: 'Difference: weights and prices',
      de: 'Unterschied: Gewicht und Preis',
      es: 'Diferencia: pesos y precios',
      fr: 'Différence : poids et prix',
    },
    plan: { distinct: 100, formats: [unitWays!, furtherApart!] },
  },
  {
    // p. 171, intro and exercise 1: 79 − 76, the tens are the same, so look at the ones.
    id: 'zr2-170-3',
    pages: '171',
    example: '79 − 76 = □',
    title: {
      en: 'Difference: same tens',
      de: 'Unterschied: gleiche Zehner',
      es: 'Diferencia: mismas decenas',
      fr: 'Différence : mêmes dizaines',
    },
    plan: { distinct: 100, formats: [sameTens!] },
  },
  {
    // p. 171, tip and exercises 2–3: 82 − 79, close across a ten; 31 − □ = 3.
    id: 'zr2-170-4',
    pages: '171',
    example: '82 − 79 = □',
    title: {
      en: 'Difference: close together',
      de: 'Unterschied: knapp beisammen',
      es: 'Diferencia: números cercanos',
      fr: 'Différence : nombres proches',
    },
    plan: { distinct: 100, formats: [closeAcross!, justBelow!] },
  },
  {
    // p. 171, exercise 4: Rechenmauern, 84 on top of 82 and the missing brick.
    id: 'zr2-170-5',
    pages: '171',
    example: '79 + □ = 84',
    title: {
      en: 'Difference: number walls',
      de: 'Unterschied: Rechenmauern',
      es: 'Diferencia: muros de números',
      fr: 'Différence : murs de nombres',
    },
    plan: { distinct: 100, formats: [wall!] },
  },

  // ——— Malreihe von 9, pp. 174–175 ———
  {
    // p. 174, intro: the skittles, Schlüsselaufgaben 1, 2, 5 and 10 · 9, and the facts between.
    id: 'zr2-174-1',
    pages: '174',
    example: '7 × 9 = 5 × 9 + □',
    title: {
      en: 'Nines: key facts',
      de: 'Malreihe 9: Schlüsselaufgaben',
      es: 'El 9: operaciones clave',
      fr: 'Le 9 : calculs clés',
    },
    plan: { distinct: 30, formats: [nineFacts!, nineFromKey!, nineFromNeighbour!] },
  },
  {
    // p. 174, exercises 1–2: the results on the number line, the Tauschaufgabe, sharing by 9.
    id: 'zr2-174-2',
    pages: '174',
    example: '9 × 4 = □',
    title: {
      en: 'Nines: swap and share',
      de: 'Malreihe 9: Tausch- und Teilungsaufgabe',
      es: 'El 9: cambia y reparte',
      fr: 'Le 9 : échange et partage',
    },
    plan: { distinct: 50, formats: [nineLine!, nineSwap!, nineShare!] },
  },
  {
    // p. 175, intro: compare the 10 and 9 tables, the difference is the number of rows.
    id: 'zr2-174-3',
    pages: '175',
    example: '7 × 9 = 70 − □',
    title: {
      en: 'Nines: ten times, less one',
      de: 'Malreihe 9: Vorteil mit der 10',
      es: 'El 9: diez veces menos una',
      fr: 'Le 9 : dix fois moins une',
    },
    plan: { distinct: 30, formats: [nineFacts!, tenTrick!] },
  },
  {
    // p. 175, exercises 1–3: the table on the hundred square, fill the table, 3 numbers that
    // make a times and a sharing fact with 9.
    id: 'zr2-174-4',
    pages: '175',
    example: '□ × 9 = 36',
    title: {
      en: 'Nines: number families',
      de: 'Malreihe 9: Malrechnung und Teilung',
      es: 'El 9: familias de números',
      fr: 'Le 9 : familles de nombres',
    },
    plan: { distinct: 30, formats: [nineWhich!, nineFamilies!] },
  },

  // ——— Malreihe von 7, p. 176 ———
  {
    // p. 176, intro: the calendar page, the dates of one weekday, 1 to 4 weeks in days.
    id: 'zr2-176-1',
    pages: '176',
    example: '1, 8, 15, □',
    title: {
      en: 'Sevens: weeks and days',
      de: 'Malreihe 7: Wochen und Tage',
      es: 'El 7: semanas y días',
      fr: 'Le 7 : semaines et jours',
    },
    plan: {
      distinct: 50,
      formats: [
        weeks!,
        weeksTimes!,
        // The same weekday one week later: 1, 8, 15, 22 on the calendar page.
        format((r) => row(r, int(r, 1, 10), 7)),
        // 2 weeks and 3 days, like Familie Lenz's holiday on page 162.
        format((r) => {
          const w = int(r, 1, 5);
          const days = int(r, 1, 6);
          return q(`${w} × 7 + ${days} = □`, 7 * w + days);
        }),
      ],
    },
  },
  {
    // p. 176, exercise 1: bei der Malreihe von 7 hilft die Tauschaufgabe; 7 · 7 from its neighbours.
    id: 'zr2-176-2',
    pages: '176',
    example: '6 × 7 = 7 × □',
    title: {
      en: 'Sevens: swap facts',
      de: 'Malreihe 7: Tauschaufgaben',
      es: 'El 7: cambia el orden',
      fr: 'Le 7 : échange',
    },
    plan: { distinct: 30, formats: [sevenSwap!, sevenSwapFact!, sevenFromNeighbour!] },
  },
  {
    // p. 176, exercise 2: the results of the 7 table on the number line.
    id: 'zr2-176-3',
    pages: '176',
    example: '21, 28, 35, □',
    title: {
      en: 'Sevens: number line',
      de: 'Malreihe 7: Zahlenstrahl',
      es: 'El 7: recta numérica',
      fr: 'Le 7 : droite numérique',
    },
    plan: { distinct: 40, formats: [sevenLine!, sevenFacts!] },
  },
  {
    // p. 176, exercises 3–4: solve the Schlüsselaufgabe first, then the facts around it.
    id: 'zr2-176-4',
    pages: '176',
    example: '8 × 7 = 10 × 7 − □',
    title: {
      en: 'Sevens: key facts',
      de: 'Malreihe 7: Schlüsselaufgaben',
      es: 'El 7: operaciones clave',
      fr: 'Le 7 : calculs clés',
    },
    plan: { distinct: 30, formats: [sevenFromKey!, keyFactWays(7, 176), sevenWhich!] },
  },

  // ——— Runden von Zahlen, pp. 177–178 ———
  {
    // p. 177, intro and exercise 1: 21 is nearer 20, 25 becomes 30; round 12, 37, 86.
    id: 'zr2-177-1',
    pages: '177',
    example: '37 ≈ □',
    title: {
      en: 'Rounding to tens',
      de: 'Runden: auf Zehner',
      es: 'Redondear a decenas',
      fr: 'Arrondir à la dizaine',
    },
    plan: { distinct: 60, formats: [roundNumber!] },
  },
  {
    // p. 177, exercise 2: round the toy prices and add them, about how much?
    id: 'zr2-177-2',
    pages: '177',
    example: '38 € + 17 € ≈ □ €',
    title: {
      en: 'Rounding: toy prices',
      de: 'Runden: Preise',
      es: 'Redondear: precios',
      fr: 'Arrondir : les prix',
    },
    plan: { distinct: 100, formats: [roundUnits!, roundPrices!] },
  },
  {
    // p. 178, exercises 1–2: which rounded numbers fit 61 + 32 and 81 − 69?
    id: 'zr2-177-3',
    pages: '178',
    example: '61 + 32 ≈ 60 + □',
    title: {
      en: 'Rounding: which fits?',
      de: 'Runden: Was passt zur Aufgabe?',
      es: 'Redondear: ¿qué encaja?',
      fr: 'Arrondir : qu’est-ce qui va ?',
    },
    plan: { distinct: 100, formats: [roundedPlus!, roundedMinus!] },
  },
  {
    // p. 178, exercises 3–4: are 70 € enough for 59 €, 7 € and 19 €? Tasks that round to 50 − 20.
    id: 'zr2-177-4',
    pages: '178',
    example: '59 € + 7 € + 19 € ≈ □ €',
    title: {
      en: 'Rounding: is it enough?',
      de: 'Runden: Reicht das Geld?',
      es: 'Redondear: ¿alcanza?',
      fr: 'Arrondir : est-ce assez ?',
    },
    plan: {
      distinct: 100,
      formats: [
        threePrices!,
        // An exact sum or difference whose result rounds like the rounded numbers: 52 − 19 ≈ 30.
        format((r) => {
          const minus = r() < 0.5;
          const a = int(r, 11, 89);
          const b = int(r, 11, minus ? a - 5 : 99 - a);
          if (a % 10 === 0 || b % 10 === 0 || b < 11) return null;
          const exact = minus ? a - b : a + b;
          const estimate = minus ? rounded(a) - rounded(b) : rounded(a) + rounded(b);
          if (rounded(exact) !== estimate || estimate <= 0 || estimate > 100) return null;
          return q(`${a} ${minus ? '−' : '+'} ${b} ≈ □`, estimate);
        }),
      ],
    },
  },

  // ——— Mathe-Check 9, pp. 179–180 ———
  {
    // p. 179, Rechenmauern: where to start, fill the bricks, try it out.
    id: 'zr2-180-1',
    pages: '179',
    example: '(4 + 3) + (3 + 5) = □',
    title: {
      en: 'Check: number walls',
      de: 'Mathe-Check: Rechenmauern',
      es: 'Repaso: muros de números',
      fr: 'Bilan : murs de nombres',
    },
    plan: { distinct: 100, formats: [checkWallTop!, checkWallMiddle!] },
  },
  {
    // p. 180, exercise 1: Rechne! 45 − 9, 51 − 6, 72 − 8.
    id: 'zr2-180-2',
    pages: '180',
    example: '45 − 9 = □',
    title: {
      en: 'Check: below the ten',
      de: 'Mathe-Check: Zehnerunterschreitung',
      es: 'Repaso: bajo la decena',
      fr: 'Bilan : sous la dizaine',
    },
    plan: { distinct: 100, formats: [checkBelowTen!, checkReiko!] },
  },
  {
    // p. 180, exercises 2–3: 61 − 45 on the number line; wells 53 m and 24 m deep.
    id: 'zr2-180-3',
    pages: '180',
    example: '53 m − 24 m = □ m',
    title: {
      en: 'Check: difference',
      de: 'Mathe-Check: Unterschied',
      es: 'Repaso: diferencia',
      fr: 'Bilan : différence',
    },
    plan: { distinct: 100, formats: [checkBorrow!, checkWells!] },
  },
  {
    // p. 180, exercise 6: the post-its and the drawers, 4 · 9 and 7 · 7.
    id: 'zr2-180-4',
    pages: '180',
    example: '7 × 7 = □',
    title: {
      en: 'Check: sevens and nines',
      de: 'Mathe-Check: Malreihen 7 und 9',
      es: 'Repaso: el 7 y el 9',
      fr: 'Bilan : le 7 et le 9',
    },
    plan: { distinct: 40, formats: [checkTables!, checkWhich!] },
  },
  {
    // p. 180, exercises 7–8: round 21, 37, 12, 86; which task fits 40 + 50?
    id: 'zr2-180-5',
    pages: '180',
    example: '41 + 48 ≈ 40 + □',
    title: {
      en: 'Check: rounding',
      de: 'Mathe-Check: Runden',
      es: 'Repaso: redondear',
      fr: 'Bilan : arrondir',
    },
    plan: { distinct: 60, formats: [checkRound!, checkRoundedPlus!] },
  },
];
