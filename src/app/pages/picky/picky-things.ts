import { type ToyId, type ToyNames, TOYS } from '../../shared/toys/toy-list';

/** What is surely true of everything that can be on the table (`shared/toys`). */
export const TASTES = [
  'red',
  'yellow',
  'green',
  'blue',
  'wheels',
  'flies',
  'water',
  'animal',
  'food',
  'fruit',
  'round',
  'light',
  'music',
  'wear',
  'cold',
  'legs',
] as const;
export type PlainTaste = (typeof TASTES)[number];
/** What somebody can also not want at all, and then everything else is good. */
export const NOTS = [
  'red',
  'yellow',
  'green',
  'blue',
  'wheels',
  'flies',
  'animal',
  'food',
  'music',
  'wear',
] as const satisfies readonly PlainTaste[];
/**
 * What somebody may like: a kind of thing, everything but one kind, one of two kinds, a word that
 * begins with a letter, or a word with so many letters.
 */
export type Taste =
  | PlainTaste
  | `not:${PlainTaste}`
  | `either:${PlainTaste}/${PlainTaste}`
  | `letter:${string}`
  | `long:${number}`;
/** The two kinds of a taste that is one or the other. */
export const halvesOf = (taste: Taste): readonly PlainTaste[] =>
  taste.startsWith('either:') ? (taste.slice(7).split('/') as PlainTaste[]) : [];

interface Facts {
  readonly yes: readonly PlainTaste[];
  /** Somebody could argue about it, so nothing ever hangs on it. */
  readonly maybe?: readonly PlainTaste[];
}
const FACTS = {
  firetruck: { yes: ['red', 'wheels'], maybe: ['light', 'music'] },
  bus: { yes: ['yellow', 'wheels'], maybe: ['light'] },
  tractor: { yes: ['green', 'wheels'], maybe: ['light'] },
  bike: { yes: ['blue', 'wheels'], maybe: ['light'] },
  scooter: { yes: ['wheels'], maybe: ['red'] },
  train: { yes: ['wheels'], maybe: ['light', 'blue'] },
  ladybird: { yes: ['red', 'animal', 'flies'], maybe: ['round'] },
  canary: { yes: ['yellow', 'animal', 'flies'], maybe: ['music'] },
  butterfly: { yes: ['blue', 'animal', 'flies'] },
  parrot: { yes: ['green', 'animal', 'flies'] },
  plane: { yes: ['flies'], maybe: ['wheels', 'light'] },
  helicopter: { yes: ['flies'], maybe: ['light', 'red', 'yellow'] },
  kite: { yes: ['flies'], maybe: ['red', 'blue'] },
  balloon: { yes: ['flies'], maybe: ['round', 'light', 'red', 'blue'] },
  strawberry: { yes: ['red', 'food', 'fruit'] },
  cherries: { yes: ['red', 'food', 'fruit'], maybe: ['round'] },
  tomato: { yes: ['red', 'food'], maybe: ['round', 'fruit'] },
  apple: { yes: ['red', 'food', 'fruit'], maybe: ['round'] },
  lemon: { yes: ['yellow', 'food', 'fruit'], maybe: ['round'] },
  banana: { yes: ['yellow', 'food', 'fruit'] },
  cheese: { yes: ['yellow', 'food'], maybe: ['round', 'cold'] },
  pear: { yes: ['green', 'food', 'fruit'], maybe: ['round'] },
  cucumber: { yes: ['green', 'food'], maybe: ['fruit', 'cold'] },
  blueberries: { yes: ['blue', 'food', 'fruit'], maybe: ['round'] },
  orange: { yes: ['food', 'fruit', 'round'], maybe: ['red', 'yellow'] },
  icecream: { yes: ['food', 'cold'], maybe: ['fruit', 'round', 'red'] },
  sun: { yes: ['yellow', 'light'], maybe: ['round', 'flies'] },
  frog: { yes: ['green', 'animal', 'legs'], maybe: ['water', 'music', 'cold'] },
  crocodile: { yes: ['green', 'animal', 'legs'], maybe: ['water', 'cold'] },
  whale: { yes: ['blue', 'animal', 'water'], maybe: ['music'] },
  octopus: { yes: ['animal', 'water'], maybe: ['legs', 'round', 'cold', 'blue'] },
  goldfish: { yes: ['animal', 'water'], maybe: ['red', 'yellow', 'cold'] },
  jellyfish: { yes: ['animal', 'water'], maybe: ['round', 'light', 'cold', 'red'] },
  seahorse: { yes: ['yellow', 'animal', 'water'], maybe: ['cold'] },
  dog: { yes: ['animal', 'legs'] },
  elephant: { yes: ['animal', 'legs'], maybe: ['music', 'blue'] },
  cow: { yes: ['animal', 'legs'] },
  table: { yes: ['legs'] },
  chair: { yes: ['legs'], maybe: ['red'] },
  candle: { yes: ['light'] },
  lamp: { yes: ['light'], maybe: ['legs', 'yellow', 'round'] },
  torch: { yes: ['light'], maybe: ['round', 'red', 'yellow'] },
  lighthouse: { yes: ['light'], maybe: ['blue', 'round'] },
  drum: { yes: ['music'], maybe: ['red', 'round'] },
  guitar: { yes: ['music'], maybe: ['yellow'] },
  trumpet: { yes: ['music'], maybe: ['yellow'] },
  piano: { yes: ['music'], maybe: ['legs', 'wheels'] },
  xylophone: { yes: ['music'], maybe: ['red', 'yellow', 'green', 'blue', 'legs'] },
  football: { yes: ['round'], maybe: ['flies'] },
  globe: { yes: ['round'], maybe: ['blue', 'green', 'light', 'water'] },
  beachball: { yes: ['round'], maybe: ['red', 'flies', 'water'] },
  wool: { yes: ['round'], maybe: ['wear', 'blue'] },
  snowman: { yes: ['cold'], maybe: ['round', 'wear'] },
  icecube: { yes: ['cold'], maybe: ['blue', 'water', 'food'] },
  igloo: { yes: ['cold'], maybe: ['round', 'blue'] },
  snowflake: { yes: ['cold'], maybe: ['blue', 'flies', 'water'] },
  jeans: { yes: ['blue', 'wear'], maybe: ['legs'] },
  scarf: { yes: ['red', 'wear'] },
  shirt: { yes: ['green', 'wear'] },
  boots: { yes: ['yellow', 'wear'] },
  hat: { yes: ['wear'], maybe: ['round', 'blue'] },
  socks: { yes: ['blue', 'wear'] },
  leaf: { yes: ['green'], maybe: ['flies', 'food', 'legs'] },
} as const satisfies Readonly<Record<ToyId, Facts>>;

export type ThingId = ToyId;
export const THINGS: readonly ThingId[] = TOYS;

/** The first letter of a word, without its accent. */
export const firstLetter = (name: string): string =>
  name.normalize('NFD').charAt(0).toLocaleUpperCase('en');
export type Names = ToyNames;
/** How many letters a word has. Null: it is two words, or somebody could count it in another way. */
export const lettersIn = (name: string): number | null => {
  const word = name.normalize('NFC');
  return /^\p{L}+$/u.test(word) && !/[œæ]/i.test(word) ? word.length : null;
};

function fact(id: ThingId, taste: PlainTaste): boolean | null {
  const { yes, maybe = [] }: Facts = FACTS[id];
  if (yes.includes(taste)) return true;
  // Some people eat some animals.
  if (taste === 'food' && yes.includes('animal')) return null;
  return maybe.includes(taste) ? null : false;
}
/** Every fact, looked up thousands of times until a table is a good one. */
const KNOWN: ReadonlyMap<Taste, ReadonlyMap<ThingId, boolean | null>> = new Map(
  TASTES.map((taste) => [taste, new Map(THINGS.map((id) => [id, fact(id, taste)]))]),
);

/** Whether this is true of a thing. Null: nobody could say for sure. */
export function isIt(id: ThingId, taste: Taste, names: Names): boolean | null {
  const plain = KNOWN.get(taste)?.get(id);
  if (plain !== undefined) return plain;
  if (taste.startsWith('letter:')) return firstLetter(names[id]) === taste.slice(7);
  if (taste.startsWith('long:')) {
    const count = lettersIn(names[id]);
    return count === null ? null : count === Number(taste.slice(5));
  }
  if (taste.startsWith('not:')) {
    const is = isIt(id, taste.slice(4) as PlainTaste, names);
    return is === null ? null : !is;
  }
  const halves = halvesOf(taste).map((half) => isIt(id, half, names));
  return halves.includes(true) ? true : halves.includes(null) ? null : false;
}

/** What a monster likes: a thing has to be all of it. */
export type Rule = readonly Taste[];
export const ruleKey = (rule: Rule): string => [...rule].sort().join('+');
export function likes(rule: Rule, id: ThingId, names: Names): boolean | null {
  let liked: boolean | null = true;
  for (const taste of rule) {
    const is = isIt(id, taste, names);
    if (is === false) return false;
    if (is === null) liked = null;
  }
  return liked;
}
