import type { LessonStep } from '../steps';
import { tableOfTwo } from './chapter-02';

/** Chapter 2's practice levels, lesson by lesson in book order (see ../steps.ts). */

// Malreihe von 2, pp. 31–32. The lesson's formats, in the order the book's exercises come.
const [facts, which, howOften, numberLine, swap, neighbours, doubling, secondTen, tryIt] =
  tableOfTwo.formats;

export const chapter2Steps: readonly LessonStep[] = [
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
];
