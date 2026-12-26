/**
 * The treats on Olli's shelves, each with the prices it may carry (whole euros). On cent levels
 * the small ones go on offer: see CENT_GOODS.
 */
export const GOODS = [
  { id: 'apple', from: 1, to: 3 },
  { id: 'cookie', from: 1, to: 3 },
  { id: 'flower', from: 1, to: 4 },
  { id: 'cupcake', from: 2, to: 5 },
  { id: 'ribbon', from: 2, to: 5 },
  { id: 'honey', from: 3, to: 7 },
  { id: 'ball', from: 4, to: 8 },
  { id: 'book', from: 5, to: 10 },
  { id: 'teddy', from: 6, to: 12 },
  { id: 'wand', from: 8, to: 15 },
  { id: 'kite', from: 10, to: 20 },
  { id: 'dragon', from: 12, to: 20 },
] as const;
/** What the small treats cost on the levels with cents, in cents: bakery prices. */
export const CENT_GOODS = [
  { id: 'cookie', from: 1, to: 250 },
  { id: 'apple', from: 1, to: 250 },
  { id: 'flower', from: 1, to: 350 },
  { id: 'ribbon', from: 1, to: 480 },
  { id: 'cupcake', from: 101, to: 480 },
  { id: 'honey', from: 250, to: 900 },
  { id: 'ball', from: 400, to: 1000 },
] as const;
export type GoodId = (typeof GOODS)[number]['id'];
export const GOOD_IDS: readonly GoodId[] = GOODS.map((good) => good.id);
