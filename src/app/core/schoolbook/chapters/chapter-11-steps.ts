import type { LessonStep } from '../steps';
import { fit1, fit2, fit3 } from './chapter-11';

/** Chapter 11's practice levels, lesson by lesson in book order (see ../steps.ts). */

// Fit für die 3. Klasse, Teil 1, pp. 198–199. The lesson's knowledge (sums to 100) applies.
const [plus1, minus1, timesWithOne1, share1, rounding, onTheLine, purse] = fit1.formats;

// Teil 2, pp. 200–201.
const [plus2, minus2, product2, share2, lengths, hundredSquare, weeksAndPairs, namedPlaces] =
  fit2.formats;

// Teil 3, pp. 202–203.
const [plus3, minus3, timesWithOne3, share3, riddles, fillings, weighing, writeNumbers] =
  fit3.formats;

export const chapter11Steps: readonly LessonStep[] = [
  {
    // p. 198, exercises 1–2: Wie heißen die Zahlen? on the line to 100, and Runde! 47 ≈ □.
    id: 'zr2-198-1',
    pages: '198',
    example: '47 ≈ □',
    title: {
      en: 'Number line, rounding',
      de: 'Zahlenstrahl und Runden',
      es: 'Recta y redondeo',
      fr: 'Droite et arrondi',
    },
    plan: { distinct: 100, formats: [onTheLine!, rounding!] },
  },
  {
    // p. 198, exercise 3, the first two columns: 25 + 13, 46 + 27, 80 − 12, 68 − 29.
    id: 'zr2-198-2',
    pages: '198',
    example: '46 + 27 = □',
    title: {
      en: 'Plus and minus',
      de: 'Rechne! Plus und Minus',
      es: 'Sumar y restar',
      fr: 'Additions et soustractions',
    },
    plan: { distinct: 100, formats: [plus1!, minus1!] },
  },
  {
    // p. 198, exercise 3 and p. 199, exercise 4, the times and sharing columns: 4 × 5, 24 ÷ 6,
    // 1 × 9, 14 ÷ 7.
    id: 'zr2-198-3',
    pages: '198–199',
    example: '24 ÷ 6 = □',
    title: {
      en: 'Times and sharing',
      de: 'Rechne! Mal und geteilt',
      es: 'Multiplicar y dividir',
      fr: 'Multiplier et diviser',
    },
    plan: { distinct: 100, formats: [timesWithOne1!, share1!] },
  },
  {
    // p. 199, exercise 5: Im Geldtascherl sind …? Count the notes and coins.
    id: 'zr2-198-4',
    pages: '199',
    example: '20 € + 20 € + 5 € + 1 € = □ €',
    title: {
      en: 'What is in the purse?',
      de: 'Im Geldtascherl sind …',
      es: '¿Qué hay en el monedero?',
      fr: 'Dans le porte-monnaie',
    },
    plan: { distinct: 60, formats: [purse!] },
  },
  {
    // p. 200, exercises 1 and 5: Hanna cuts 90 cm off 1 m of string, an hour has 60 min;
    // p. 201, exercise 5: 1 m = □ cm, 1 dm = □ cm.
    id: 'zr2-200-1',
    pages: '200–201',
    example: '1 m − 90 cm = □ cm',
    title: {
      en: 'Lengths and time',
      de: 'Längen und Zeit',
      es: 'Longitudes y tiempo',
      fr: 'Longueurs et temps',
    },
    plan: { distinct: 60, formats: [lengths!] },
  },
  {
    // p. 200, exercise 2: Leonie's 7 pairs of socks; p. 201, exercise 2: days in 9 weeks.
    id: 'zr2-200-2',
    pages: '200–201',
    example: '7 × 2 = □',
    title: {
      en: 'Socks and weeks',
      de: 'Socken und Wochen',
      es: 'Calcetines y semanas',
      fr: 'Chaussettes et semaines',
    },
    plan: { distinct: 30, formats: [weeksAndPairs!] },
  },
  {
    // p. 200, exercise 3: Ausschnitte aus dem Hunderterfeld, the numbers around 95, 28, 44, 63.
    id: 'zr2-200-3',
    pages: '200',
    example: '44 − 10 = □',
    title: {
      en: 'Hundred square',
      de: 'Ausschnitte aus dem Hunderterfeld',
      es: 'Trozos de la tabla del 100',
      fr: 'Morceaux du tableau de 100',
    },
    plan: { distinct: 100, formats: [hundredSquare!] },
  },
  {
    // p. 200, exercise 4, the first two columns: 44 + 31, 87 + 11, 40 − 31, 74 − 29.
    id: 'zr2-200-4',
    pages: '200',
    example: '74 − 29 = □',
    title: {
      en: 'Plus and minus',
      de: 'Rechne! Plus und Minus',
      es: 'Sumar y restar',
      fr: 'Additions et soustractions',
    },
    plan: { distinct: 100, formats: [plus2!, minus2!] },
  },
  {
    // p. 201, exercise 4, the times and sharing columns: 4 × 7, 3 × 9, 81 ÷ 9, 70 ÷ 10.
    id: 'zr2-200-5',
    pages: '201',
    example: '81 ÷ 9 = □',
    title: {
      en: 'Times and sharing',
      de: 'Rechne! Mal und geteilt',
      es: 'Multiplicar y dividir',
      fr: 'Multiplier et diviser',
    },
    plan: { distinct: 100, formats: [product2!, share2!] },
  },
  {
    // p. 201, exercise 6: Wie heißen die Zahlen? 5 E 4 Z → 45, 3 H 7 Z → 370.
    id: 'zr2-200-6',
    pages: '201',
    example: '5 O + 4 T = □',
    title: {
      en: 'Name the numbers',
      de: 'Wie heißen die Zahlen?',
      es: '¿Qué números son?',
      fr: 'Quels sont les nombres ?',
    },
    plan: { distinct: 100, formats: [namedPlaces!] },
  },
  {
    // p. 202, exercises 3 and 6: how often a 3 l watering can fills from 30 l; Zahlenrätsel,
    // times 9 gives 81, which number divided by 7 gives 5.
    id: 'zr2-202-1',
    pages: '202',
    example: '30 l ÷ 3 l = □',
    title: {
      en: 'Watering can, riddles',
      de: 'Gießkanne und Zahlenrätsel',
      es: 'Regadera y adivinanzas',
      fr: 'Arrosoir et devinettes',
    },
    plan: { distinct: 100, formats: [fillings!, riddles!] },
  },
  {
    // p. 202, exercise 4: Schreibe die Zahlen auf! siebenunddreißig, achthundertfünfzig.
    id: 'zr2-202-2',
    pages: '202',
    example: '8 H 5 T 0 O = □',
    title: {
      en: 'Write the numbers',
      de: 'Schreibe die Zahlen auf!',
      es: 'Escribe los números',
      fr: 'Écris les nombres',
    },
    plan: { distinct: 100, formats: [writeNumbers!] },
  },
  {
    // p. 203, exercise 1, the first two columns: 36 + 13, 23 + 28, 60 − 35, 98 − 80.
    id: 'zr2-202-3',
    pages: '203',
    example: '60 − 35 = □',
    title: {
      en: 'Plus and minus',
      de: 'Rechne! Plus und Minus',
      es: 'Sumar y restar',
      fr: 'Additions et soustractions',
    },
    plan: { distinct: 100, formats: [plus3!, minus3!] },
  },
  {
    // p. 203, exercise 1, the times and sharing columns: 1 × 6, 8 × 8, 20 ÷ 5, 64 ÷ 8.
    id: 'zr2-202-4',
    pages: '203',
    example: '64 ÷ 8 = □',
    title: {
      en: 'Times and sharing',
      de: 'Rechne! Mal und geteilt',
      es: 'Multiplicar y dividir',
      fr: 'Multiplier et diviser',
    },
    plan: { distinct: 100, formats: [timesWithOne3!, share3!] },
  },
  {
    // p. 203, exercise 2: how heavy is the tin (50, 20, 1, 1, 1 dag), 84 dag + □ dag = 1 kg.
    id: 'zr2-202-5',
    pages: '203',
    example: '84 dag + □ dag = 1 kg',
    title: {
      en: 'Weighing: dag and kg',
      de: 'Wiegen: dag und kg',
      es: 'Pesar: dag y kg',
      fr: 'Peser : dag et kg',
    },
    plan: { distinct: 100, formats: [weighing!] },
  },
];
