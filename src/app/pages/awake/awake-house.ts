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

/** Somebody in a window. The number is on the sill. */
export interface Resident {
  readonly id: number;
  readonly animal: Animal;
  readonly hat: Hat;
  readonly glasses: boolean;
  readonly pyjamas: Pyjamas;
  readonly thing: Thing;
  readonly n: number;
}

/** A question that can be answered with yes or no. */
export type Question =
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
  /** Is it this very window? */
  | { readonly kind: 'guess'; readonly id: number };

/** One name for every question, to tell them apart. */
export function questionId(question: Question): string {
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
    case 'guess':
      return resident.id === question.id;
  }
}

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
