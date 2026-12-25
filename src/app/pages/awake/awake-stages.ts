import { pick, type Random, randomInt, shuffle } from '../../core/random';
import {
  type Animal,
  ANIMALS,
  cleverNeeds,
  type Hat,
  HATS,
  type Pyjamas,
  PYJAMAS,
  type Question,
  type Resident,
  type Thing,
  THINGS,
  worstLeft,
} from './awake-house';

export type Feature = 'animal' | 'hat' | 'glasses' | 'pyjamas' | 'thing';
/** How well the magpie asks. */
export type MagpieMind = 'dozy' | 'careful' | 'clever';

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
  readonly to: number;
  /** Questions about numbers that lie ready as cards. */
  readonly asks: readonly Question[];
  /** The child sets the number of "bigger than" itself. */
  readonly dial: boolean;
  /** More questions than somebody clever needs. */
  readonly spare: number;
  /** The magpie looks for its own window at the same time. */
  readonly magpie: MagpieMind | null;
}
export interface AwakeStage {
  readonly stage: number;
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
  readonly questions: readonly Question[];
  readonly dial: boolean;
  readonly to: number;
  /** In so many questions the search is a clever one. */
  readonly goal: number;
  readonly magpie: MagpieMind | null;
  /** Whom the magpie looks for. */
  readonly magpieSeeks: number;
}

const over = (n: number): Question => ({ kind: 'over', n });
const table = (n: number): Question => ({ kind: 'table', n });
const ones = (n: number): Question => ({ kind: 'ones', n });
const EVEN: Question = { kind: 'even' };

const search = (floors: number, cols: number, rules: Partial<SearchRules>): SearchRules => ({
  floors,
  cols,
  features: [],
  animals: 5,
  numbers: 'none',
  to: floors * cols,
  asks: [],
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
const STREET = { numbers: 'inOrder', animals: 1, dial: true } as const;

export const awakeStages: readonly AwakeStage[] = [
  // Look closely.
  {
    helps: true,
    searches: [
      search(2, 3, { features: ['animal', 'hat'], animals: 3, spare: 2 }),
      search(2, 3, { features: ['animal', 'hat'], animals: 3, spare: 1 }),
      search(2, 4, { features: ['animal', 'hat', 'glasses'], animals: 3, spare: 1 }),
    ],
  },
  {
    helps: true,
    searches: [
      search(2, 4, { features: ['animal', 'glasses', 'thing'], animals: 3, spare: 1 }),
      search(2, 5, { features: ['animal', 'glasses', 'thing'], animals: 4, spare: 1 }),
      search(3, 4, { features: ['animal', 'glasses', 'thing', 'hat'], animals: 4, spare: 1 }),
    ],
  },
  {
    helps: false,
    searches: [
      search(3, 4, { features: ['animal', 'pyjamas', 'hat'], animals: 4, spare: 1 }),
      search(3, 4, { features: ['animal', 'pyjamas', 'thing'], animals: 5, spare: 1 }),
      search(3, 4, { features: ALL, spare: 1 }),
    ],
  },
  // Ask cleverly.
  {
    helps: false,
    searches: [
      search(3, 4, { features: ['hat', 'glasses', 'pyjamas'], animals: 1 }),
      search(3, 4, { features: ALL }),
      search(3, 5, { features: ALL }),
    ],
  },
  {
    helps: false,
    searches: [
      search(4, 4, { features: ALL, spare: 1 }),
      search(4, 4, { features: ALL }),
      search(4, 4, { features: ALL }),
    ],
  },
  {
    helps: false,
    searches: [
      search(4, 4, { features: ALL }),
      search(4, 5, { features: ALL }),
      search(4, 5, { features: ALL }),
    ],
  },
  // House numbers.
  {
    helps: true,
    searches: [
      search(2, 4, { ...HOUSE_20, spare: 1 }),
      search(2, 5, { ...HOUSE_20, spare: 1 }),
      search(3, 4, { ...HOUSE_20, spare: 1 }),
    ],
  },
  {
    helps: false,
    searches: [
      search(3, 4, { ...HOUSE_50, spare: 1 }),
      search(3, 4, HOUSE_50),
      search(3, 5, HOUSE_50),
    ],
  },
  {
    helps: false,
    searches: [
      search(3, 4, { ...HOUSE_TABLES, spare: 1 }),
      search(3, 4, HOUSE_TABLES),
      search(3, 5, HOUSE_TABLES),
    ],
  },
  // Bigger or smaller.
  {
    helps: true,
    searches: [search(2, 5, { ...STREET, spare: 1 }), search(4, 5, { ...STREET, spare: 1 })],
  },
  {
    helps: false,
    searches: [search(4, 5, STREET), search(5, 10, { ...STREET, spare: 1 })],
  },
  {
    helps: false,
    searches: [search(5, 10, STREET), search(10, 10, STREET)],
  },
  // The race with the magpie.
  {
    helps: false,
    searches: [
      search(3, 4, { features: ALL, magpie: 'dozy' }),
      search(3, 5, { features: ALL, magpie: 'dozy' }),
      search(4, 4, { features: ALL, magpie: 'careful' }),
    ],
  },
  {
    helps: false,
    searches: [
      search(3, 5, { ...HOUSE_50, magpie: 'careful' }),
      search(4, 5, { features: ALL, magpie: 'careful' }),
      search(4, 5, { features: ALL, magpie: 'clever' }),
    ],
  },
].map((stage, index) => ({ stage: index + 1, ...stage }));
export const awakeStage = (id: string | null | undefined): AwakeStage | undefined =>
  awakeStages.find(({ stage }) => id === `awake-${stage}`);

// ---- Making a search ---------------------------------------------------------------------------------

/** The cards of a house: one for every feature that differs, and those about numbers. */
export function questionsOf(rules: SearchRules): readonly Question[] {
  const has = (feature: Feature) => rules.features.includes(feature);
  return [
    ...(has('animal')
      ? ANIMALS.slice(0, rules.animals).map((is): Question => ({ kind: 'animal', is }))
      : []),
    ...(has('hat') ? (['cap', 'crown'] as const).map((is): Question => ({ kind: 'hat', is })) : []),
    ...(has('glasses') ? [{ kind: 'glasses' } as const] : []),
    ...(has('pyjamas') ? PYJAMAS.map((is): Question => ({ kind: 'pyjamas', is })) : []),
    ...(has('thing') ? THINGS.map((is): Question => ({ kind: 'thing', is })) : []),
    ...rules.asks,
  ];
}
/** Every number the dial can be set to, as a question. */
export const dialQuestions = (to: number): readonly Question[] =>
  Array.from({ length: to - 1 }, (_, n) => over(n + 1));

function anyHouse(rules: SearchRules, random: Random): readonly Resident[] {
  const { floors, cols, features, animals, numbers, to } = rules;
  const count = floors * cols;
  const has = (feature: Feature) => features.includes(feature);
  // Everybody is the same animal where animals do not matter, a different one in every search.
  const same = pick(random, ANIMALS);
  const plain = {
    pyjamas: pick(random, PYJAMAS),
    thing: pick(random, THINGS),
  };
  const places =
    numbers === 'mixed'
      ? shuffle(
          random,
          Array.from({ length: to }, (_, n) => n + 1),
        )
      : Array.from({ length: count }, (_, n) => n + 1);
  return Array.from({ length: count }, (_, id) => ({
    id,
    animal: (has('animal') ? pick(random, ANIMALS.slice(0, animals)) : same) as Animal,
    hat: (has('hat') ? pick(random, HATS) : 'none') as Hat,
    glasses: has('glasses') && random() < 0.5,
    pyjamas: (has('pyjamas') ? pick(random, PYJAMAS) : plain.pyjamas) as Pyjamas,
    thing: (has('thing') ? pick(random, THINGS) : plain.thing) as Thing,
    n: places[id]!,
  }));
}

/** A house after these rules, in which everybody can be found with the questions there are. */
export function openSearch(rules: SearchRules, random: Random = Math.random): Search {
  const questions = questionsOf(rules);
  const all = rules.dial ? dialQuestions(rules.to) : questions;
  // Halving a house of twelve takes four questions; where the cards do not halve well, one more.
  const least = Math.ceil(Math.log2(rules.floors * rules.cols));
  let found: { residents: readonly Resident[]; needs: number } | null = null;
  for (let tries = 0; tries < 3000; tries++) {
    const residents = anyHouse(rules, random);
    const needs = cleverNeeds(residents, all);
    if (needs === null || (found && needs >= found.needs)) continue;
    // Every card tells somebody apart, so none lies there for nothing.
    if (questions.some((question) => worstLeft(residents, question) === residents.length)) continue;
    found = { residents, needs };
    if (needs <= least + 1) break;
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
    goal: needs + rules.spare,
    magpie: rules.magpie,
    magpieSeeks: (awake + randomInt(random, 1, residents.length - 1)) % residents.length,
  };
}
