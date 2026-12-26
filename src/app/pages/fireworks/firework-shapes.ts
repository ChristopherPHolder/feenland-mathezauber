/**
 * The shapes in the firework book: one per level. They are drawn as decorative bursts of sparks
 * along an outline (in the grand finale, the show and the book), never as something to count.
 */
export const BOOK_SHAPES = [
  'ring',
  'heart',
  'star',
  'flower',
  'moon',
  'clover',
  'butterfly',
  'diamond',
  'spiral',
  'crown',
  'snowflake',
  'sun',
  'drop',
  'cloud',
  'ribbon',
  'leaf',
  'fish',
  'mushroom',
  'cat',
  'rocket',
] as const;

export type BookShape = (typeof BOOK_SHAPES)[number];
