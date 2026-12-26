// The rules of Who Is Still Awake?: who lives in the house, what can be asked about them, and how
// many questions somebody clever needs. Nothing here knows about pictures.

export const ANIMALS = ['bear', 'fox', 'frog', 'cat', 'bunny'] as const;
export const HATS = ['none', 'cap', 'crown'] as const;
export const PYJAMAS = ['stripes', 'dots', 'stars'] as const;
export const THINGS = ['teddy', 'mug', 'book'] as const;
export type Animal = (typeof ANIMALS)[number];
export type Hat = (typeof HATS)[number];
export type Pyjamas = (typeof PYJAMAS)[number];
export type Thing = (typeof THINGS)[number];
/** Where in the house: on the top or the ground floor, in the left half, in the first or last window. */
export const PLACES = ['top', 'ground', 'left', 'edge'] as const;
export type Place = (typeof PLACES)[number];
/** What two digits have to do with each other: more tens than ones, or more than 9 together. */
export type Inside = 'tens' | 'sum';

/** Somebody in a window. The number is on the sill. */
export interface Resident {
  readonly id: number;
  readonly animal: Animal;
  readonly hat: Hat;
  readonly glasses: boolean;
  readonly pyjamas: Pyjamas;
  readonly thing: Thing;
  readonly n: number;
  /** Everything that is true of the place of the window, in a house where that is asked. */
  readonly places?: readonly Place[];
}

/** A question about one thing, as it lies on a card. */
export type Single =
  | { readonly kind: 'animal'; readonly is: Animal }
  | { readonly kind: 'hat'; readonly is: Exclude<Hat, 'none'> }
  | { readonly kind: 'glasses' }
  | { readonly kind: 'pyjamas'; readonly is: Pyjamas }
  | { readonly kind: 'thing'; readonly is: Thing }
  /** Is the number bigger than this one? */
  | { readonly kind: 'over'; readonly n: number }
  | { readonly kind: 'even' }
  /** Is it in the times table of this number? */
  | { readonly kind: 'table'; readonly n: number }
  /** Is this its last digit? */
  | { readonly kind: 'ones'; readonly n: number }
  /** Is the window there? */
  | { readonly kind: 'place'; readonly is: Place }
  /** Is that true of its two digits? */
  | { readonly kind: 'inside'; readonly is: Inside }
  /** Is it this very window? */
  | { readonly kind: 'guess'; readonly id: number };
/** A question that can be answered with yes or no: one thing, or one of two. */
export type Question = Single | { readonly kind: 'either'; readonly of: readonly [Single, Single] };

/** The one or two cards a question is made of. */
export const cardsOf = (question: Question): readonly Single[] =>
  question.kind === 'either' ? question.of : [question];

/** One name for every question, to tell them apart. */
export function questionId(question: Question): string {
  // Whichever of the two came first.
  if (question.kind === 'either') return question.of.map(questionId).sort().join('+');
  if ('is' in question) return `${question.kind}-${question.is}`;
  if ('n' in question) return `${question.kind}-${question.n}`;
  return 'id' in question ? `guess-${question.id}` : question.kind;
}

/** Would this resident call yes? */
export function saysYes(resident: Resident, question: Question): boolean {
  switch (question.kind) {
    case 'animal':
      return resident.animal === question.is;
    case 'hat':
      return resident.hat === question.is;
    case 'glasses':
      return resident.glasses;
    case 'pyjamas':
      return resident.pyjamas === question.is;
    case 'thing':
      return resident.thing === question.is;
    case 'over':
      return resident.n > question.n;
    case 'even':
      return resident.n % 2 === 0;
    case 'table':
      return resident.n % question.n === 0;
    case 'ones':
      return resident.n % 10 === question.n;
    case 'place':
      return !!resident.places?.includes(question.is);
    case 'inside': {
      const [tens, ones] = [Math.floor(resident.n / 10), resident.n % 10];
      return question.is === 'tens' ? tens > ones : tens + ones > 9;
    }
    case 'guess':
      return resident.id === question.id;
    case 'either':
      return question.of.some((one) => saysYes(resident, one));
  }
}

/** What is true of the place of a window, counted from the ground floor on the left. */
export function placesOf(id: number, floors: number, cols: number): readonly Place[] {
  const [up, across] = [Math.floor(id / cols), id % cols];
  const holds: Readonly<Record<Place, boolean>> = {
    top: up === floors - 1,
    ground: up === 0,
    left: across < cols / 2,
    edge: across === 0 || across === cols - 1,
  };
  return PLACES.filter((place) => holds[place]);
}

/** Every pair of cards, asked as one question, and every card alone. */
export const pairsOf = (cards: readonly Single[]): readonly Question[] => [
  ...cards,
  ...cards.flatMap((a, n) =>
    cards.slice(n + 1).map((b): Question => ({ kind: 'either', of: [a, b] })),
  ),
];

/** Those who are left after an answer. */
export const leftAfter = (
  residents: readonly Resident[],
  question: Question,
  yes: boolean,
): readonly Resident[] => residents.filter((resident) => saysYes(resident, question) === yes);

/** The bigger group a question can leave: the smaller, the better the question. */
export function worstLeft(residents: readonly Resident[], question: Question): number {
  const yes = residents.filter((resident) => saysYes(resident, question)).length;
  return Math.max(yes, residents.length - yes);
}

/** The question that halves best; null when no question tells anybody apart. */
export function bestQuestion(
  residents: readonly Resident[],
  questions: readonly Question[],
): Question | null {
  let best: Question | null = null;
  let least = residents.length;
  for (const question of questions) {
    const left = worstLeft(residents, question);
    if (left < least) [best, least] = [question, left];
  }
  return best;
}

/**
 * How many questions somebody needs who always halves as well as possible, with bad luck. Null when
 * two residents answer everything alike.
 */
export function cleverNeeds(
  residents: readonly Resident[],
  questions: readonly Question[],
): number | null {
  if (residents.length <= 1) return 0;
  const best = bestQuestion(residents, questions);
  if (!best) return null;
  const sides = [true, false].map((yes) => cleverNeeds(leftAfter(residents, best, yes), questions));
  return sides.some((side) => side === null) ? null : 1 + Math.max(sides[0]!, sides[1]!);
}

/** How many cannot be told from somebody else, however these questions are answered. */
export function alike(residents: readonly Resident[], questions: readonly Question[]): number {
  const groups = new Map<string, number>();
  for (const resident of residents) {
    const key = questions.map((question) => +saysYes(resident, question)).join('');
    groups.set(key, (groups.get(key) ?? 0) + 1);
  }
  return [...groups.values()].reduce((sum, size) => sum + (size > 1 ? size : 0), 0);
}
/** How many choices of so many questions tell everybody apart, all asked at the same time. */
export function lettersOf(
  residents: readonly Resident[],
  questions: readonly Question[],
  size: number,
  from = 0,
  chosen: readonly Question[] = [],
): number {
  if (chosen.length === size) return alike(residents, chosen) ? 0 : 1;
  let count = 0;
  for (let n = from; n <= questions.length - (size - chosen.length); n++)
    count += lettersOf(residents, questions, size, n + 1, [...chosen, questions[n]!]);
  return count;
}
