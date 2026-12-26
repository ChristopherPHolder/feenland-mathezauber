import { type Card, cardsIn, isClosing, type Token } from './post-village';

/**
 * The route on the desk and where the child is working in it. `mark` is the card they tapped:
 * the tools act on it and new cards go in right behind it. Without a mark cards go to the end.
 */
export interface Desk {
  readonly route: readonly Token[];
  readonly mark: number | null;
}
/** What the pile offers: a card, or the loop card, which comes with both of its ends. */
export type PileCard = Card | 'loop';

export const emptyDesk: Desk = { route: [], mark: null };

/** The place a card tapped in the pile goes to. */
export const gapOf = ({ route, mark }: Desk) => (mark === null ? route.length : mark + 1);

const insert = (route: readonly Token[], at: number, tokens: readonly Token[]) => [
  ...route.slice(0, at),
  ...tokens,
  ...route.slice(at),
];

/** Is there room (and, for the loop card, is it still in the pile)? */
export const canAdd = ({ route }: Desk, card: PileCard, most: number) =>
  cardsIn(route) < most && (card !== 'loop' || !route.includes('open'));

/** Puts a card in at `at`, or where the child is working. */
export function add(desk: Desk, card: PileCard, most: number, at = gapOf(desk)): Desk {
  if (!canAdd(desk, card, most)) return desk;
  const { route, mark } = desk;
  // Behind the loop card's first end is inside the loop, where its cards belong.
  if (card === 'loop') return { route: insert(route, at, ['open', 'close']), mark: at };
  const next = insert(route, at, [card]);
  // At the very end the mark is not needed; in the middle the next card goes on from here.
  return { route: next, mark: mark === null && at === route.length ? null : at };
}

/** Takes the marked card out, or the last one. The loop card leaves what was inside it. */
export function takeOut({ route, mark }: Desk): Desk {
  const at = mark ?? route.length - 1;
  const token = route[at];
  if (token === undefined) return { route, mark };
  if (token === 'open' || isClosing(token)) {
    const next = route.filter((one) => one !== 'open' && !isClosing(one));
    const open = route.indexOf('open');
    return { route: next, mark: mark === null || !next.length || open === 0 ? null : open - 1 };
  }
  const next = route.filter((_, index) => index !== at);
  return { route: next, mark: mark === null || at === 0 ? null : at - 1 };
}

/** Can the marked card (or the last one) go one place that way? */
export function canShift({ route, mark }: Desk, by: -1 | 1): boolean {
  const at = mark ?? route.length - 1;
  const other = at + by;
  if (at < 0 || other < 0 || other >= route.length) return false;
  // The two ends of the loop card never pass each other.
  return (
    !(route[at] === 'open' && route[other] === 'close') &&
    !(route[at] === 'close' && route[other] === 'open')
  );
}

/** Moves the marked card (or the last one) one place; it stays marked. */
export function shift(desk: Desk, by: -1 | 1): Desk {
  if (!canShift(desk, by)) return desk;
  const { route } = desk;
  const at = desk.mark ?? route.length - 1;
  const next = [...route];
  [next[at], next[at + by]] = [next[at + by]!, next[at]!];
  return { route: next, mark: at + by };
}

/** Drops the card from place `from` into the gap before place `to` (0 to the length). */
export function drop({ route, mark }: Desk, from: number, to: number): Desk {
  if (to === from || to === from + 1) return { route, mark };
  const token = route[from]!;
  const rest = route.filter((_, index) => index !== from);
  const at = to > from ? to - 1 : to;
  const next = insert(rest, at, [token]);
  if (next.indexOf('open') > next.indexOf('close')) return { route, mark };
  return { route: next, mark: at };
}

/** Puts another card in the marked place. */
export function swap({ route, mark }: Desk, card: Card): Desk {
  if (mark === null) return { route, mark };
  return { route: route.map((one, index) => (index === mark ? card : one)), mark };
}

/** Marks a card, or lets go of it when it was marked already. */
export const markAt = ({ route, mark }: Desk, at: number): Desk => ({
  route,
  mark: mark === at ? null : at,
});

/** Is this place between the two ends of the loop card? */
export const inLoop = (route: readonly Token[], at: number) => {
  const open = route.indexOf('open');
  return open >= 0 && at > open && at < route.findIndex(isClosing);
};
