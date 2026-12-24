import type { StepPlans } from '../steps';
import { fit1, fit2, fit3 } from './chapter-11';

/** Chapter 11's practice levels: what each one asks, in book order (see ../steps.ts). */

// Fit für die 3. Klasse, Teil 1, pp. 198–199. The lesson's knowledge (sums to 100) applies.
const [plus1, minus1, timesWithOne1, share1, rounding, onTheLine, purse] = fit1.formats;

// Teil 2, pp. 200–201.
const [plus2, minus2, product2, share2, lengths, hundredSquare, weeksAndPairs, namedPlaces] =
  fit2.formats;

// Teil 3, pp. 202–203.
const [plus3, minus3, timesWithOne3, share3, riddles, fillings, weighing, writeNumbers] =
  fit3.formats;

export const chapter11Steps: StepPlans = {
  // p. 198, exercises 1–2: Wie heißen die Zahlen? on the line to 100, and Runde! 47 ≈ □.
  'zr2-198-1': { distinct: 100, formats: [onTheLine!, rounding!] },
  // p. 198, exercise 3, the first two columns: 25 + 13, 46 + 27, 80 − 12, 68 − 29.
  'zr2-198-2': { distinct: 100, formats: [plus1!, minus1!] },
  // p. 198, exercise 3 and p. 199, exercise 4, the times and sharing columns: 4 × 5, 24 ÷ 6,
  // 1 × 9, 14 ÷ 7.
  'zr2-198-3': { distinct: 100, formats: [timesWithOne1!, share1!] },
  // p. 199, exercise 5: Im Geldtascherl sind …? Count the notes and coins.
  'zr2-198-4': { distinct: 60, formats: [purse!] },
  // p. 200, exercises 1 and 5: Hanna cuts 90 cm off 1 m of string, an hour has 60 min;
  // p. 201, exercise 5: 1 m = □ cm, 1 dm = □ cm.
  'zr2-200-1': { distinct: 60, formats: [lengths!] },
  // p. 200, exercise 2: Leonie's 7 pairs of socks; p. 201, exercise 2: days in 9 weeks.
  'zr2-200-2': { distinct: 30, formats: [weeksAndPairs!] },
  // p. 200, exercise 3: Ausschnitte aus dem Hunderterfeld, the numbers around 95, 28, 44, 63.
  'zr2-200-3': { distinct: 100, formats: [hundredSquare!] },
  // p. 200, exercise 4, the first two columns: 44 + 31, 87 + 11, 40 − 31, 74 − 29.
  'zr2-200-4': { distinct: 100, formats: [plus2!, minus2!] },
  // p. 201, exercise 4, the times and sharing columns: 4 × 7, 3 × 9, 81 ÷ 9, 70 ÷ 10.
  'zr2-200-5': { distinct: 100, formats: [product2!, share2!] },
  // p. 201, exercise 6: Wie heißen die Zahlen? 5 E 4 Z → 45, 3 H 7 Z → 370.
  'zr2-200-6': { distinct: 100, formats: [namedPlaces!] },
  // p. 202, exercises 3 and 6: how often a 3 l watering can fills from 30 l; Zahlenrätsel,
  // times 9 gives 81, which number divided by 7 gives 5.
  'zr2-202-1': { distinct: 100, formats: [fillings!, riddles!] },
  // p. 202, exercise 4: Schreibe die Zahlen auf! siebenunddreißig, achthundertfünfzig.
  'zr2-202-2': { distinct: 100, formats: [writeNumbers!] },
  // p. 203, exercise 1, the first two columns: 36 + 13, 23 + 28, 60 − 35, 98 − 80.
  'zr2-202-3': { distinct: 100, formats: [plus3!, minus3!] },
  // p. 203, exercise 1, the times and sharing columns: 1 × 6, 8 × 8, 20 ÷ 5, 64 ÷ 8.
  'zr2-202-4': { distinct: 100, formats: [timesWithOne3!, share3!] },
  // p. 203, exercise 2: how heavy is the tin (50, 20, 1, 1, 1 dag), 84 dag + □ dag = 1 kg.
  'zr2-202-5': { distinct: 100, formats: [weighing!] },
};
