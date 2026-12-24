/**
 * Who travels on the Riddle Express and what they bring along. Every animal has a shape and a
 * thing it wears that nobody else has, so nobody has to go by colour.
 */
export const ANIMALS = ['fox', 'bear', 'owl', 'mouse', 'frog', 'rabbit', 'penguin', 'pig'] as const;
export type Animal = (typeof ANIMALS)[number];

export const LUGGAGE = ['ball', 'umbrella', 'cake', 'drum', 'guitar'] as const;
export type Luggage = (typeof LUGGAGE)[number];

/** In the overtaking riddle the child itself runs along. */
export type You = 'you';

/** Whatever a clue can speak of. */
export type Thing = Animal | Luggage | You;

export const isAnimal = (thing: string): thing is Animal =>
  (ANIMALS as readonly string[]).includes(thing);
export const isLuggage = (thing: string): thing is Luggage =>
  (LUGGAGE as readonly string[]).includes(thing);
