import type { MessageKey } from '../../core/messages';
import { stagesFrom } from '../../core/level-cards';
import { pick, type Random, randomInt, shuffle } from '../../core/random';
import {
  type Animal,
  ANIMALS,
  cleverNeeds,
  type Hat,
  HATS,
  lettersOf,
  pairsOf,
  type Place,
  placesOf,
  type Pyjamas,
  PYJAMAS,
  type Question,
  type Resident,
  type Single,
  type Thing,
  THINGS,
  worstLeft,
} from './awake-house';
import { awakeLevels } from './awake-levels';

export type Feature = 'animal' | 'hat' | 'glasses' | 'pyjamas' | 'thing';
/** How well the magpie asks. */
export type MagpieMind = 'dozy' | 'careful' | 'clever';
/** On an upside-down night yes means no: with every answer, or with every other one. */
export type Fibs = 'always' | 'turns';

/** One search: a house, and what may be asked about it. */
export interface SearchRules {
  readonly floors: number;
  readonly cols: number;
  /** What the residents differ in; everything else is the same for all of them. */
  readonly features: readonly Feature[];
  /** How many kinds of animals live here. */
  readonly animals: number;
  /** The numbers on the sills: one after the other from the ground floor up, or mixed. */
  readonly numbers: 'none' | 'inOrder' | 'mixed';
  readonly from: number;
  readonly to: number;
  /** All numbers are in the table of this one, and the dial moves in such steps. */
  readonly by: number;
  /** Questions about numbers that lie ready as cards. */
  readonly asks: readonly Single[];
  /** Questions about the place of the window; the house then keeps its shape on every screen. */
  readonly places: readonly Place[];
  /** Two cards make one question: this or that? */
  readonly pairs: boolean;
  /** So many questions go into one letter, and all answers come at the same time. */
  readonly letter: number;
  readonly fibs: Fibs | null;
  /** The child sets the number of "bigger than" itself. */
  readonly dial: boolean;
  /** More questions than somebody clever needs. */
  readonly spare: number;
  /** The magpie looks for its own window at the same time. */
  readonly magpie: MagpieMind | null;
}
export interface AwakeStage {
  readonly stage: number;
  readonly group: MessageKey;
  readonly example: string;
  /** The searches of a round, easy ones first. */
  readonly searches: readonly SearchRules[];
  /** The answer is put into words: who goes to sleep now. */
  readonly helps: boolean;
}
export interface Search {
  readonly floors: number;
  readonly cols: number;
  readonly features: readonly Feature[];
  readonly numbers: SearchRules['numbers'];
  readonly residents: readonly Resident[];
  /** The one who cannot sleep. */
  readonly awake: number;
  /** The cards on the desk. */
  readonly questions: readonly Single[];
  readonly dial: boolean;
  readonly to: number;
  readonly by: number;
  /** The place of the window counts. */
  readonly placed: boolean;
  readonly pairs: boolean;
  readonly letter: number;
  readonly fibs: Fibs | null;
  /** In so many questions the search is a clever one. */
  readonly goal: number;
  readonly magpie: MagpieMind | null;
  /** Whom the magpie looks for. */
  readonly magpieSeeks: number;
}

const over = (n: number): Single => ({ kind: 'over', n });
const table = (n: number): Single => ({ kind: 'table', n });
const ones = (n: number): Single => ({ kind: 'ones', n });
const EVEN: Single = { kind: 'even' };

const search = (floors: number, cols: number, rules: Partial<SearchRules>): SearchRules => ({
  floors,
  cols,
  features: [],
  animals: 5,
  numbers: 'none',
  from: 1,
  to: floors * cols,
  by: 1,
  asks: [],
  places: [],
  pairs: false,
  letter: 0,
  fibs: null,
  dial: false,
  spare: 0,
  magpie: null,
  ...rules,
});
const ALL: readonly Feature[] = ['animal', 'hat', 'glasses', 'pyjamas', 'thing'];
const NUMBERS = { numbers: 'mixed', animals: 1 } as const;
const HOUSE_20 = { ...NUMBERS, to: 20, asks: [EVEN, over(5), over(10), over(15), table(5)] };
const HOUSE_50 = {
  ...NUMBERS,
  to: 50,
  asks: [EVEN, over(10), over(20), over(30), over(40), table(5), table(10), ones(1), ones(7)],
};
const HOUSE_TABLES = {
  ...NUMBERS,
  to: 40,
  asks: [EVEN, over(10), over(20), over(30), table(3), table(4), table(5), table(10)],
};
/** Two digits that have something to do with each other. */
const HOUSE_99 = {
  ...NUMBERS,
  from: 10,
  to: 99,
  asks: [
    { kind: 'inside', is: 'tens' },
    { kind: 'inside', is: 'sum' },
    EVEN,
    over(30),
    over(50),
    over(70),
  ],
} satisfies Partial<SearchRules>;
const STREET = { numbers: 'inOrder', animals: 1, dial: true } as const;

/** Numbers with gaps between them, most of them small: the middle of the numbers is not half of the biggest. */
const MIXED = { ...NUMBERS, dial: true } as const;

const RULES: readonly (readonly [stage: number, rules: Pick<AwakeStage, 'helps' | 'searches'>])[] =
  [
    // Look closely.
    [
      1,
      {
        helps: true,
        searches: [
          search(2, 3, { features: ['animal', 'hat'], animals: 3, spare: 2 }),
          search(2, 3, { features: ['animal', 'hat'], animals: 3, spare: 1 }),
          search(2, 4, { features: ['animal', 'hat', 'glasses'], animals: 3, spare: 1 }),
        ],
      },
    ],
    [
      2,
      {
        helps: true,
        searches: [
          search(2, 4, { features: ['animal', 'glasses', 'thing'], animals: 3, spare: 1 }),
          search(2, 5, { features: ['animal', 'glasses', 'thing'], animals: 4, spare: 1 }),
          search(3, 4, { features: ['animal', 'glasses', 'thing', 'hat'], animals: 4, spare: 1 }),
        ],
      },
    ],
    [
      3,
      {
        helps: false,
        searches: [
          search(3, 4, { features: ['animal', 'pyjamas', 'hat'], animals: 4, spare: 1 }),
          search(3, 4, { features: ['animal', 'pyjamas', 'thing'], animals: 5, spare: 1 }),
          search(3, 4, { features: ALL, spare: 1 }),
        ],
      },
    ],
    // Ask cleverly.
    [
      4,
      {
        helps: false,
        searches: [
          search(3, 4, { features: ['hat', 'glasses', 'pyjamas'], animals: 1 }),
          search(3, 4, { features: ALL }),
          search(3, 5, { features: ALL }),
        ],
      },
    ],
    [
      5,
      {
        helps: false,
        searches: [
          search(4, 4, { features: ALL, spare: 1 }),
          search(4, 4, { features: ALL }),
          search(4, 4, { features: ALL }),
        ],
      },
    ],
    [
      6,
      {
        helps: false,
        searches: [
          search(4, 4, { features: ALL }),
          search(4, 5, { features: ALL }),
          search(4, 5, { features: ALL }),
        ],
      },
    ],
    // House numbers.
    [
      7,
      {
        helps: true,
        searches: [
          search(2, 4, { ...HOUSE_20, spare: 1 }),
          search(2, 5, { ...HOUSE_20, spare: 1 }),
          search(3, 4, { ...HOUSE_20, spare: 1 }),
        ],
      },
    ],
    [
      8,
      {
        helps: false,
        searches: [
          search(3, 4, { ...HOUSE_50, spare: 1 }),
          search(3, 4, HOUSE_50),
          search(3, 5, HOUSE_50),
        ],
      },
    ],
    [
      9,
      {
        helps: false,
        searches: [
          search(3, 4, { ...HOUSE_TABLES, spare: 1 }),
          search(3, 4, HOUSE_TABLES),
          search(3, 5, HOUSE_TABLES),
        ],
      },
    ],
    // Bigger or smaller.
    [
      10,
      {
        helps: true,
        searches: [search(2, 5, { ...STREET, spare: 1 }), search(4, 5, { ...STREET, spare: 1 })],
      },
    ],
    [
      11,
      {
        helps: false,
        searches: [search(4, 5, STREET), search(5, 10, { ...STREET, spare: 1 })],
      },
    ],
    [
      12,
      {
        helps: false,
        searches: [search(5, 10, STREET), search(10, 10, STREET)],
      },
    ],
    // The race with the magpie.
    [
      13,
      {
        helps: false,
        searches: [
          search(3, 4, { features: ALL, magpie: 'dozy' }),
          search(3, 5, { features: ALL, magpie: 'dozy' }),
          search(4, 4, { features: ALL, magpie: 'careful' }),
        ],
      },
    ],
    [
      14,
      {
        helps: false,
        searches: [
          search(3, 5, { ...HOUSE_50, magpie: 'careful' }),
          search(4, 5, { features: ALL, magpie: 'careful' }),
          search(4, 5, { features: ALL, magpie: 'clever' }),
        ],
      },
    ],
    // Twins: only the place of the window counts.
    [
      15,
      {
        helps: true,
        searches: [
          search(2, 4, { places: ['top', 'left', 'edge'], spare: 1 }),
          search(3, 4, { places: ['top', 'ground', 'left', 'edge'], spare: 1 }),
          search(4, 4, {
            places: ['top', 'ground', 'left', 'edge'],
            features: ['glasses', 'hat'],
            spare: 1,
          }),
        ],
      },
    ],
    // This or that.
    [
      16,
      {
        helps: false,
        searches: [
          search(3, 4, { features: ['animal', 'thing'], pairs: true, spare: 1 }),
          search(4, 4, { features: ['animal', 'pyjamas', 'thing'], pairs: true }),
          search(4, 5, { features: ['animal', 'pyjamas', 'thing'], pairs: true }),
        ],
      },
    ],
    // Inside the numbers.
    [
      17,
      {
        helps: true,
        searches: [
          search(2, 5, { ...HOUSE_99, spare: 1 }),
          search(3, 4, { ...HOUSE_99, spare: 1 }),
          search(3, 5, HOUSE_99),
        ],
      },
    ],
    // The upside-down night.
    [
      18,
      {
        helps: false,
        searches: [
          search(2, 5, {
            features: ['animal', 'hat', 'glasses'],
            animals: 4,
            fibs: 'always',
            spare: 1,
          }),
          search(3, 4, { features: ALL, fibs: 'always', spare: 1 }),
          search(4, 4, { features: ALL, fibs: 'turns', spare: 1 }),
        ],
      },
    ],
    // One letter with all the questions.
    [
      19,
      {
        helps: false,
        searches: [
          search(2, 3, { features: ['hat', 'glasses', 'thing'], letter: 4 }),
          search(2, 4, { features: ['animal', 'hat', 'glasses', 'thing'], animals: 3, letter: 5 }),
          search(3, 4, { features: ['hat', 'glasses', 'pyjamas', 'thing'], letter: 6 }),
        ],
      },
    ],
    // The middle of mixed numbers.
    [
      20,
      {
        helps: false,
        searches: [
          search(2, 5, { ...MIXED, to: 50, spare: 1 }),
          search(3, 4, { ...MIXED, to: 100 }),
          search(4, 4, { ...MIXED, from: 10, to: 990, by: 10 }),
        ],
      },
    ],
  ];
export const awakeStages = stagesFrom<AwakeStage>(
  awakeLevels,
  RULES.map(([stage, rules]) => ({ stage, ...rules })),
);
/** The place of a level in the game, counted from 1. */
export const placeOf = (stage: number): number =>
  awakeStages.findIndex((one) => one.stage === stage) + 1;
export const awakeStage = (id: string | null | undefined): AwakeStage | undefined =>
  awakeStages.find(({ stage }) => id === `awake-${stage}`);

// ---- Making a search ---------------------------------------------------------------------------------

/** The cards of a house: one for every feature that differs, and those about numbers. */
export function questionsOf(rules: SearchRules): readonly Single[] {
  const has = (feature: Feature) => rules.features.includes(feature);
  return [
    ...(has('animal')
      ? ANIMALS.slice(0, rules.animals).map((is): Single => ({ kind: 'animal', is }))
      : []),
    ...(has('hat') ? (['cap', 'crown'] as const).map((is): Single => ({ kind: 'hat', is })) : []),
    ...(has('glasses') ? [{ kind: 'glasses' } as const] : []),
    ...(has('pyjamas') ? PYJAMAS.map((is): Single => ({ kind: 'pyjamas', is })) : []),
    ...(has('thing') ? THINGS.map((is): Single => ({ kind: 'thing', is })) : []),
    ...rules.places.map((is): Single => ({ kind: 'place', is })),
    ...rules.asks,
  ];
}
/** Every number the dial can be set to, as a question. */
export const dialQuestions = (to: number, by = 1): readonly Question[] =>
  Array.from({ length: Math.ceil(to / by) - 1 }, (_, n) => over((n + 1) * by));
/** Everything that can be asked in a house: its cards, two of them together, or the dial. */
export const asksOf = ({
  dial,
  to,
  by,
  pairs,
  questions,
}: Pick<Search, 'dial' | 'to' | 'by' | 'pairs' | 'questions'>): readonly Question[] =>
  dial ? dialQuestions(to, by) : pairs ? pairsOf(questions) : questions;

/** So many numbers, one of them big and most of them small. */
function smallOnes(count: number, { to, by }: SearchRules, random: Random): readonly number[] {
  const most = Math.floor(to / by);
  const found = new Set([randomInt(random, Math.ceil(most * 0.9), most)]);
  while (found.size < count) found.add(1 + Math.floor(random() ** 2.2 * most * 0.9));
  return shuffle(
    random,
    [...found].map((n) => n * by),
  );
}
function anyHouse(rules: SearchRules, random: Random): readonly Resident[] {
  const { floors, cols, features, animals, numbers, from, to, by } = rules;
  const count = floors * cols;
  const has = (feature: Feature) => features.includes(feature);
  // Everybody is the same animal where animals do not matter, a different one in every search.
  const same = pick(random, ANIMALS);
  const plain = {
    pyjamas: pick(random, PYJAMAS),
    thing: pick(random, THINGS),
  };
  const plates =
    numbers === 'mixed'
      ? rules.dial
        ? smallOnes(count, rules, random)
        : shuffle(
            random,
            Array.from({ length: Math.floor((to - from) / by) + 1 }, (_, n) => from + n * by),
          )
      : Array.from({ length: count }, (_, n) => n + 1);
  const one = (id: number): Resident => ({
    id,
    animal: (has('animal') ? pick(random, ANIMALS.slice(0, animals)) : same) as Animal,
    hat: (has('hat') ? pick(random, HATS) : 'none') as Hat,
    glasses: has('glasses') && random() < 0.5,
    pyjamas: (has('pyjamas') ? pick(random, PYJAMAS) : plain.pyjamas) as Pyjamas,
    thing: (has('thing') ? pick(random, THINGS) : plain.thing) as Thing,
    n: plates[id]!,
    ...(rules.places.length && { places: placesOf(id, floors, cols) }),
  });
  if (!rules.pairs) return Array.from({ length: count }, (_, id) => one(id));
  // So many of so few looks are seldom all different by chance: nobody moves in twice.
  const seen = new Set<string>();
  return Array.from({ length: count }, (_, id) => {
    for (;;) {
      const next = one(id);
      const key = [next.animal, next.hat, next.glasses, next.pyjamas, next.thing].join();
      if (seen.has(key)) continue;
      seen.add(key);
      return next;
    }
  });
}

/** How many ways there are to take so many of these cards. */
export const choices = (cards: number, taken: number): number =>
  taken ? (choices(cards - 1, taken - 1) * cards) / taken : 1;
/** Whether the house is one for what is new in its level. */
function suits(
  { pairs, letter, dial, numbers, to }: SearchRules,
  residents: readonly Resident[],
  questions: readonly Question[],
  needs: number,
): boolean {
  // Two cards at once save a question, or nobody would take the trouble.
  if (pairs) return (cleverNeeds(residents, questions) ?? Infinity) > needs;
  // Half of the biggest number is a poor question: the child has to look at the numbers.
  if (dial && numbers === 'mixed')
    return worstLeft(residents, over(to / 2)) >= residents.length * 0.7;
  if (!letter) return true;
  // Many letters find everybody, but not just any.
  const share = lettersOf(residents, questions, letter) / choices(questions.length, letter);
  return share >= 0.3 && share <= 0.75;
}

/** A house after these rules, in which everybody can be found with the questions there are. */
export function openSearch(rules: SearchRules, random: Random = Math.random): Search {
  const questions = questionsOf(rules);
  const all = asksOf({ ...rules, questions });
  // Halving a house of twelve takes four questions; where the cards do not halve well, one more.
  const least = Math.ceil(Math.log2(rules.floors * rules.cols));
  let found: { residents: readonly Resident[]; needs: number } | null = null;
  for (let tries = 0; tries < 3000; tries++) {
    const residents = anyHouse(rules, random);
    const needs = cleverNeeds(residents, all);
    if (needs === null || (found && needs >= found.needs)) continue;
    // Every card tells somebody apart, so none lies there for nothing.
    if (questions.some((question) => worstLeft(residents, question) === residents.length)) continue;
    if (!suits(rules, residents, questions, needs)) continue;
    found = { residents, needs };
    if (rules.letter || needs <= least + (rules.pairs || rules.dial ? 0 : 1)) break;
  }
  const { residents, needs } = found!;
  const awake = randomInt(random, 0, residents.length - 1);
  return {
    floors: rules.floors,
    cols: rules.cols,
    features: rules.features,
    numbers: rules.numbers,
    residents,
    awake,
    questions,
    dial: rules.dial,
    to: rules.to,
    by: rules.by,
    placed: !!rules.places.length,
    pairs: rules.pairs,
    letter: rules.letter,
    fibs: rules.fibs,
    goal: rules.letter || needs + rules.spare,
    magpie: rules.magpie,
    magpieSeeks: (awake + randomInt(random, 1, residents.length - 1)) % residents.length,
  };
}
