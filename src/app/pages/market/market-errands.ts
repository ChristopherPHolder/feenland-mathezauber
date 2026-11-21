import { DOCUMENT } from '@angular/common';
import { inject, Service, signal } from '@angular/core';
import { Customer, GoodId } from './market-levels';
import { Denomination, EURO, total } from './market-money';

/** Olli's three shelves in the free shop. */
export const SHELVES = ['treatShelf', 'giftShelf', 'toyShelf'] as const;
export type ShelfId = (typeof SHELVES)[number];

export const SHELF_STOCK: Readonly<Record<ShelfId, readonly GoodId[]>> = {
  treatShelf: ['apple', 'cookie', 'cupcake', 'honey'],
  giftShelf: ['flower', 'ribbon', 'book', 'wand'],
  toyShelf: ['ball', 'teddy', 'kite', 'dragon'],
};

/** Whole-euro shelf prices in the free shop, in cents. */
const SHOP_PRICES: Readonly<Record<GoodId, number>> = {
  apple: 2 * EURO,
  cookie: 3 * EURO,
  flower: 4 * EURO,
  cupcake: 5 * EURO,
  ribbon: 5 * EURO,
  honey: 7 * EURO,
  ball: 8 * EURO,
  book: 10 * EURO,
  teddy: 12 * EURO,
  wand: 15 * EURO,
  kite: 20 * EURO,
  dragon: 20 * EURO,
};

export const shopPrice = (good: GoodId) => SHOP_PRICES[good];

export const shelfOf = (good: GoodId) =>
  SHELVES.find((shelf) => SHELF_STOCK[shelf].includes(good))!;

/**
 * One line of a friend's picture list: a number of one treat, any treat up to a unit price
 * (the child picks which), or any present from the gift shelf that still fits in the purse.
 */
export type ErrandLine =
  | { readonly kind: 'good'; readonly good: GoodId; readonly count: number }
  | { readonly kind: 'treat'; readonly upTo: number }
  | { readonly kind: 'present' };

export const ERRAND_IDS = ['bruno', 'pip', 'rosa', 'moss'] as const;
export type ErrandId = (typeof ERRAND_IDS)[number];

export interface Errand {
  readonly id: ErrandId;
  /** Friends keep their names in every language. */
  readonly name: string;
  readonly friend: Customer;
  readonly purse: readonly Denomination[];
  readonly lines: readonly ErrandLine[];
}

export const FRIEND_EMOJI: Readonly<Record<Customer, string>> = {
  fox: '🦊',
  rabbit: '🐰',
  hedgehog: '🦔',
  squirrel: '🐿️',
};

/** The birthday friend Moss buys a present for. */
export const PRESENT_FOR = 'Fern';

const TWENTY: readonly Denomination[] = [1000, 500, 200, 200, 100];
const TEN: readonly Denomination[] = [500, 200, 200, 100];

export const ERRANDS: readonly Errand[] = [
  {
    id: 'bruno',
    name: 'Bruno',
    friend: 'hedgehog',
    purse: TWENTY,
    lines: [
      { kind: 'good', good: 'cookie', count: 2 },
      { kind: 'good', good: 'honey', count: 1 },
    ],
  },
  {
    id: 'pip',
    name: 'Pip',
    friend: 'squirrel',
    purse: TWENTY,
    lines: [
      { kind: 'good', good: 'apple', count: 3 },
      { kind: 'good', good: 'ribbon', count: 1 },
    ],
  },
  {
    id: 'rosa',
    name: 'Rosa',
    friend: 'fox',
    purse: TEN,
    lines: [
      { kind: 'good', good: 'flower', count: 1 },
      { kind: 'treat', upTo: 5 * EURO },
    ],
  },
  {
    id: 'moss',
    name: 'Moss',
    friend: 'rabbit',
    purse: TWENTY,
    lines: [{ kind: 'good', good: 'cupcake', count: 2 }, { kind: 'present' }],
  },
];

export const errandById = (id: ErrandId) => ERRANDS.find((errand) => errand.id === id)!;

/** Whether a good may fill a line: the named treat, a treat cheap enough, or any present. */
export function fits(line: ErrandLine, good: GoodId): boolean {
  if (line.kind === 'good') return line.good === good;
  if (line.kind === 'treat') return shelfOf(good) === 'treatShelf' && shopPrice(good) <= line.upTo;
  return shelfOf(good) === 'giftShelf';
}

export const lineCount = (line: ErrandLine) => (line.kind === 'good' ? line.count : 1);

export interface LineState {
  readonly line: ErrandLine;
  readonly need: number;
  /** How many in the basket count for this line (never more than it needs). */
  readonly have: number;
  /** What fills the line: the named good, or the treat or present the child chose. */
  readonly good: GoodId | null;
  readonly done: boolean;
}

export interface ErrandCheck {
  readonly lines: readonly LineState[];
  /** Goods in the basket the list has no room for, one entry per extra one. */
  readonly extras: readonly GoodId[];
  /** Every line is ticked off and nothing else is in the basket. */
  readonly complete: boolean;
}

/**
 * Ticks the list off against the basket. Named goods fill their own lines first; a free
 * choice takes the first good that fits; whatever is left over is extra.
 */
export function checkErrand(errand: Errand, basket: readonly GoodId[]): ErrandCheck {
  const left = [...basket];
  const take = (good: GoodId) => {
    const at = left.indexOf(good);
    if (at < 0) return false;
    left.splice(at, 1);
    return true;
  };
  const named = errand.lines.map((line) => {
    if (line.kind !== 'good') return null;
    let have = 0;
    while (have < line.count && take(line.good)) have++;
    return have;
  });
  const lines = errand.lines.map((line, index): LineState => {
    const need = lineCount(line);
    if (line.kind === 'good') {
      const have = named[index]!;
      return { line, need, have, good: line.good, done: have === need };
    }
    const good = left.find((candidate) => fits(line, candidate)) ?? null;
    if (good) take(good);
    return { line, need, have: good ? 1 : 0, good, done: !!good };
  });
  return { lines, extras: left, complete: left.length === 0 && lines.every((line) => line.done) };
}

/** Every way the child may fill the list: one basket per choice of treat or present. */
export function errandBaskets(errand: Errand): GoodId[][] {
  return errand.lines.reduce<GoodId[][]>(
    (baskets, line) => {
      const options =
        line.kind === 'good'
          ? [Array.from({ length: line.count }, () => line.good)]
          : SHELVES.flatMap((shelf) => SHELF_STOCK[shelf])
              .filter((good) => fits(line, good))
              .map((good) => [good]);
      return baskets.flatMap((basket) => options.map((option) => [...basket, ...option]));
    },
    [[]],
  );
}

export const basketCost = (basket: readonly GoodId[]) =>
  basket.reduce((sum, good) => sum + shopPrice(good), 0);

export const purseOf = (errand: Errand) => total(errand.purse);

const KEY = 'feenland.market-errands.v1';

export function parseErrandStickers(value: unknown): readonly ErrandId[] {
  if (!value || typeof value !== 'object' || !('version' in value) || value.version !== 1)
    return [];
  const done = (value as { done?: unknown }).done;
  return Array.isArray(done) ? ERRAND_IDS.filter((id) => (done as unknown[]).includes(id)) : [];
}

/** The stickers on the errand cards: every errand done on this device. */
@Service()
export class ErrandStickers {
  private readonly document = inject(DOCUMENT);
  private readonly stored = signal<readonly ErrandId[]>(this.restore());
  readonly done = this.stored.asReadonly();

  mark(id: ErrandId) {
    if (this.stored().includes(id)) return;
    this.stored.update((done) =>
      ERRAND_IDS.filter((entry) => entry === id || done.includes(entry)),
    );
    try {
      this.document.defaultView?.localStorage.setItem(
        KEY,
        JSON.stringify({ version: 1, done: this.stored() }),
      );
    } catch {
      /* The sticker stays for this visit. */
    }
  }

  private restore(): readonly ErrandId[] {
    try {
      return parseErrandStickers(
        JSON.parse(this.document.defaultView?.localStorage.getItem(KEY) ?? 'null'),
      );
    } catch {
      return [];
    }
  }
}
