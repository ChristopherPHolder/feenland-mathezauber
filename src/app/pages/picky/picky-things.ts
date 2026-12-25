/**
 * Everything that can be on the table, and what is surely true of it. The order is the order of the
 * picture sheet (`public/images/picky-things.webp`), so new things go at the end.
 */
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
/** What somebody may like: a kind of thing, or a word that begins with a letter. */
export type Taste = PlainTaste | `letter:${string}`;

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
} as const satisfies Readonly<Record<string, Facts>>;

export type ThingId = keyof typeof FACTS;
export const THINGS = Object.keys(FACTS) as readonly ThingId[];

/** The first letter of a word, without its accent. */
export const firstLetter = (name: string): string =>
  name.normalize('NFD').charAt(0).toLocaleUpperCase('en');
export type Names = Readonly<Record<ThingId, string>>;

/** Whether this is true of a thing. Null: nobody could say for sure. */
export function isIt(id: ThingId, taste: Taste, names: Names): boolean | null {
  if (taste.startsWith('letter:')) return firstLetter(names[id]) === taste.slice(7);
  const { yes, maybe = [] }: Facts = FACTS[id];
  const plain = taste as PlainTaste;
  if (yes.includes(plain)) return true;
  // Some people eat some animals.
  if (plain === 'food' && yes.includes('animal')) return null;
  return maybe.includes(plain) ? null : false;
}

/** What a monster likes: a thing has to be all of it. */
export type Rule = readonly Taste[];
export const ruleKey = (rule: Rule): string => [...rule].sort().join('+');
export function likes(rule: Rule, id: ThingId, names: Names): boolean | null {
  const all = rule.map((taste) => isIt(id, taste, names));
  return all.includes(false) ? false : all.includes(null) ? null : true;
}

// ---- Pictures ---------------------------------------------------------------------------------------

export const SHEET_COLUMNS = 9;
export const SHEET_ROWS = Math.ceil(THINGS.length / SHEET_COLUMNS);
export const SHEET_URL = 'images/picky-things.webp';
/** Where a thing's picture lies on the sheet, as column and row. */
export const sheetPlace = (id: ThingId): readonly [column: number, row: number] => {
  const n = THINGS.indexOf(id);
  return [n % SHEET_COLUMNS, Math.floor(n / SHEET_COLUMNS)];
};
