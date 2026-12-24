/**
 * Everything that can go in the suitcase. The order is the order of the picture sheet
 * (`public/images/suitcase-things.webp`), so new kinds go at the end; see `thingPicture`.
 */
export const KINDS = [
  'shirt',
  'toothbrush',
  'teddy',
  'book',
  'ball',
  'sunhat',
  'sunglasses',
  'bucket',
  'ring',
  'umbrella',
  'camera',
  'torch',
  'sleepingbag',
  'compass',
  'boots',
  'map',
  'scarf',
  'mittens',
  'hat',
  'sled',
  'flask',
  'crown',
  'wand',
  'apple',
  'guitar',
  'rocket',
  'robot',
  'telescope',
  'clock',
  'duck',
  'banana',
  'key',
  'gift',
  'drum',
  'socks',
] as const;
export type Kind = (typeof KINDS)[number];

/** The colours of a look-alike: a red scarf and a blue scarf. */
export const TINTS = ['red', 'blue', 'yellow', 'green'] as const;
export type Tint = (typeof TINTS)[number];

/** Kinds that come in every tint. */
export const TINTED = [
  'shirt',
  'book',
  'ball',
  'umbrella',
  'boots',
  'scarf',
  'mittens',
  'hat',
  'gift',
  'socks',
] as const satisfies readonly Kind[];
export type TintedKind = (typeof TINTED)[number];

/** One thing on the shelf. Its id is the kind, or kind and tint for a look-alike. */
export interface Thing {
  readonly id: string;
  readonly kind: Kind;
  /** Null for a thing that comes in one colour only on this shelf. */
  readonly tint: Tint | null;
}

export function thing(kind: Kind, tint: Tint | null = null): Thing {
  return { id: tint ? `${kind}-${tint}` : kind, kind, tint };
}

// ---- Pictures ------------------------------------------------------------------------------------

/** Pictures side by side on the sheet. */
export const SHEET_COLUMNS = 10;
/** Every picture on the sheet, in order: each kind in its own colours, then the look-alikes. */
export const SHEET: readonly Thing[] = [
  ...KINDS.map((kind) => thing(kind)),
  ...TINTED.flatMap((kind) => TINTS.map((tint) => thing(kind, tint))),
];
export const SHEET_ROWS = Math.ceil(SHEET.length / SHEET_COLUMNS);
export const SHEET_URL = 'images/suitcase-things.webp';

const PLACES = new Map(SHEET.map((one, index) => [one.id, index]));

/** Where a thing's picture lies on the sheet, as a CSS `background-position`. */
export function thingPicture(id: string): string {
  const index = PLACES.get(id) ?? 0;
  const column = index % SHEET_COLUMNS;
  const row = Math.floor(index / SHEET_COLUMNS);
  return `${(column / (SHEET_COLUMNS - 1)) * 100}% ${(row / (SHEET_ROWS - 1)) * 100}%`;
}
