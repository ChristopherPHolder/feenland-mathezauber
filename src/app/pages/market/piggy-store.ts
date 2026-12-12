import { DOCUMENT } from '@angular/common';
import { computed, inject, Service, signal } from '@angular/core';
import { EURO } from './market-money';

const KEY = 'feenland.market-piggy.v1';

/** The big wishes the hero can save for, cheapest first. Prices are whole euros, kept in cents. */
export const WISHES = [
  { id: 'unicorn', price: 20 * EURO, emoji: '🦄' },
  { id: 'skates', price: 30 * EURO, emoji: '🛼' },
  { id: 'telescope', price: 40 * EURO, emoji: '🔭' },
  { id: 'guitar', price: 45 * EURO, emoji: '🎸' },
  { id: 'dollhouse', price: 50 * EURO, emoji: '🏡' },
  { id: 'bike', price: 60 * EURO, emoji: '🚲' },
] as const;
export type WishId = (typeof WISHES)[number]['id'];
export type Wish = (typeof WISHES)[number];
export const WISH_IDS = WISHES.map((wish) => wish.id);

/** The hero's sticker book, in the order the stickers come. After the last it starts again. */
export const STICKERS = ['⭐', '🌈', '🦋', '🌸', '🍓', '🐞', '🌙', '🍄', '🐝', '🌻', '🐢', '🎈'];
/** A sticker costs one euro. */
export const STICKER_PRICE = EURO;
/**
 * What one market visit pays on average, for "about 3 more visits". A finished round pays
 * 1–3 €, so 2 € is the middle.
 */
export const VISIT_POCKET = 2 * EURO;

export interface PiggySave {
  /** Cents in the piggy bank. */
  readonly saved: number;
  /** The wish the hero saves for now, or none yet. */
  readonly wish: WishId | null;
  /** The hero's wish book: every wish they has unwrapped, in order. */
  readonly book: readonly WishId[];
  /** How many stickers are in the sticker book. */
  readonly stickers: number;
  /**
   * The piggy bank the "how much more?" bonus was last won for, as `wish:saved`, so the
   * bonus comes back only once the piggy bank or the wish has changed.
   */
  readonly asked: string | null;
}

export const EMPTY_PIGGY: PiggySave = { saved: 0, wish: null, book: [], stickers: 0, asked: null };

export function wishFor(id: WishId): Wish {
  return WISHES.find((wish) => wish.id === id)!;
}

const isWish = (value: unknown): value is WishId =>
  typeof value === 'string' && (WISH_IDS as readonly string[]).includes(value);
const isCount = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0;

export function parsePiggySave(value: unknown): PiggySave {
  if (!value || typeof value !== 'object' || !('version' in value) || value.version !== 1)
    return EMPTY_PIGGY;
  const raw = value as Partial<Record<keyof PiggySave, unknown>>;
  return {
    saved: isCount(raw.saved) && raw.saved % EURO === 0 ? raw.saved : 0,
    wish: isWish(raw.wish) ? raw.wish : null,
    book: Array.isArray(raw.book) ? raw.book.filter(isWish) : [],
    stickers: isCount(raw.stickers) ? raw.stickers : 0,
    asked: typeof raw.asked === 'string' ? raw.asked : null,
  };
}

/** Pocket money for a finished round: one euro per star. */
export function pocketFor(stars: number): number {
  return Math.min(3, Math.max(1, Math.round(stars))) * EURO;
}

/**
 * How many more market visits until the wish, counted at an average visit's pocket money.
 * The child sees visits, never the amount still missing.
 */
export function visitsLeft(saved: number, price: number): number {
  return Math.max(0, Math.ceil((price - saved) / VISIT_POCKET));
}

/** How full the jar is, 0 to 1. */
export function jarFill(saved: number, price: number): number {
  return price > 0 ? Math.min(1, saved / price) : 0;
}

export type MoreResult = 'ok' | 'price' | 'saved' | 'off';
/**
 * "How much more do you need?", typed in whole euros. Typing the whole price or what is
 * already in the piggy bank gets its own help.
 */
export function checkMore(saved: number, price: number, euros: number): MoreResult {
  const cents = euros * EURO;
  if (cents === price - saved) return 'ok';
  if (cents === price) return 'price';
  if (cents === saved) return 'saved';
  return 'off';
}

/** The hero's piggy bank, their wish, their wish book and their sticker book, kept on the device. */
@Service()
export class PiggyStore {
  private readonly document = inject(DOCUMENT);
  private readonly save = signal<PiggySave>(this.restore());
  readonly saved = computed(() => this.save().saved);
  readonly wish = computed(() => {
    const id = this.save().wish;
    return id ? wishFor(id) : null;
  });
  readonly book = computed(() => this.save().book);
  readonly stickers = computed(() => this.save().stickers);
  /** The piggy bank holds enough for the wish. */
  readonly ready = computed(() => {
    const wish = this.wish();
    return !!wish && this.saved() >= wish.price;
  });
  readonly visits = computed(() => {
    const wish = this.wish();
    return wish ? visitsLeft(this.saved(), wish.price) : 0;
  });
  /** The "how much more?" bonus is there to win for this piggy bank and wish. */
  readonly askable = computed(
    () => !!this.wish() && !this.ready() && this.save().asked !== this.askKey(),
  );

  /** Pocket money goes into the piggy bank. Returns the amount. */
  earn(cents: number): number {
    if (cents <= 0) return 0;
    this.write({ ...this.save(), saved: this.save().saved + cents });
    return cents;
  }

  /** One euro comes out for a sticker. False when the piggy bank is empty. */
  buySticker(): boolean {
    const save = this.save();
    if (save.saved < STICKER_PRICE) return false;
    this.write({ ...save, saved: save.saved - STICKER_PRICE, stickers: save.stickers + 1 });
    return true;
  }

  pickWish(id: WishId) {
    this.write({ ...this.save(), wish: id });
  }

  /** Answers "how much more?". A right answer wins a bonus sticker, once per piggy bank. */
  answerMore(euros: number): { result: MoreResult; bonus: boolean } {
    const wish = this.wish();
    if (!wish || this.ready()) return { result: 'off', bonus: false };
    const result = checkMore(this.saved(), wish.price, euros);
    const bonus = result === 'ok' && this.askable();
    if (bonus)
      this.write({ ...this.save(), stickers: this.save().stickers + 1, asked: this.askKey() });
    return { result, bonus };
  }

  /** The wish is bought: it goes into the wish book and the next wish is still to pick. */
  unwrap(): Wish | null {
    const wish = this.wish();
    if (!wish || !this.ready()) return null;
    const save = this.save();
    this.write({
      ...save,
      saved: save.saved - wish.price,
      wish: null,
      book: [...save.book, wish.id],
      asked: null,
    });
    return wish;
  }

  private askKey() {
    return `${this.save().wish}:${this.save().saved}`;
  }

  private write(save: PiggySave) {
    this.save.set(save);
    try {
      this.document.defaultView?.localStorage.setItem(KEY, JSON.stringify({ version: 1, ...save }));
    } catch {
      /* The piggy bank keeps its coins for this visit. */
    }
  }

  private restore(): PiggySave {
    try {
      return parsePiggySave(
        JSON.parse(this.document.defaultView?.localStorage.getItem(KEY) ?? 'null'),
      );
    } catch {
      return EMPTY_PIGGY;
    }
  }
}
