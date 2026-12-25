/**
 * The toy things that several games show: their picture sheet (`public/images/picky-things.webp`,
 * made by `scripts/picky-things.cjs`), and in `toy-names.ts` a word for each in every language.
 * The order is the order of the pictures, so new things go at the end.
 */
export const TOYS = [
  'firetruck',
  'bus',
  'tractor',
  'bike',
  'scooter',
  'train',
  'ladybird',
  'canary',
  'butterfly',
  'parrot',
  'plane',
  'helicopter',
  'kite',
  'balloon',
  'strawberry',
  'cherries',
  'tomato',
  'apple',
  'lemon',
  'banana',
  'cheese',
  'pear',
  'cucumber',
  'blueberries',
  'orange',
  'icecream',
  'sun',
  'frog',
  'crocodile',
  'whale',
  'octopus',
  'goldfish',
  'jellyfish',
  'seahorse',
  'dog',
  'elephant',
  'cow',
  'table',
  'chair',
  'candle',
  'lamp',
  'torch',
  'lighthouse',
  'drum',
  'guitar',
  'trumpet',
  'piano',
  'xylophone',
  'football',
  'globe',
  'beachball',
  'wool',
  'snowman',
  'icecube',
  'igloo',
  'snowflake',
  'jeans',
  'scarf',
  'shirt',
  'boots',
  'hat',
  'socks',
  'leaf',
] as const;
export type ToyId = (typeof TOYS)[number];
export type ToyNames = Readonly<Record<ToyId, string>>;

export const SHEET_COLUMNS = 9;
export const SHEET_ROWS = Math.ceil(TOYS.length / SHEET_COLUMNS);
export const SHEET_URL = 'images/picky-things.webp';
/** Where a thing's picture lies on the sheet, as column and row. */
export const sheetPlace = (id: ToyId): readonly [column: number, row: number] => {
  const n = TOYS.indexOf(id);
  return [n % SHEET_COLUMNS, Math.floor(n / SHEET_COLUMNS)];
};
