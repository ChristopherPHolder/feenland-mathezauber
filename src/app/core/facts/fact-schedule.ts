import { isChartFact } from './fact-key';

/**
 * When a fact comes back. Every right answer on a day it was due moves it one step on, and the
 * wait grows: the next day, three days, a week, and then it is gold. Answers in between change
 * nothing, so ten right answers in one round are one step.
 */
export interface FactState {
  /** Right answers so far, on different visits, since it was last tricky. */
  readonly step: number;
  /** The day it is due, counted in days (`dayNumber`). */
  readonly due: number;
  /** It was tricky once and has not turned gold since: games bring it back on purpose. */
  readonly tricky: boolean;
  /** It turned gold. Gold never fades, even when the fact slips again. */
  readonly gold: boolean;
}

export type FactBook = Readonly<Record<string, FactState>>;

/** Days to wait after reaching each step; step 0 is due at once, in the next round. */
export const GAPS = [0, 1, 3, 7] as const;
/** The step that turns a fact to gold. */
export const GOLD_STEP = GAPS.length;
/** A fact that was right the first time it was ever asked starts here, not at the beginning. */
const FIRST_RIGHT = 2;
/** Tricky facts beyond the chart (47 + 5) that are kept, the longest waiting first to go. */
export const EXTRA_LIMIT = 40;

/** The number of the day where the child is, so "tomorrow" starts at their midnight. */
export function dayNumber(now: Date): number {
  return Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86_400_000);
}

/** A slip, in any game: the fact is due again at once. */
export function missFact(book: FactBook, key: string, day: number): FactBook {
  const gold = book[key]?.gold ?? false;
  return trimmed({ ...book, [key]: { step: 0, due: day, tricky: true, gold } });
}

/** Right on the first try. Returns the same book when it was not due yet. */
export function knowFact(book: FactBook, key: string, day: number): FactBook {
  const fact = book[key];
  if (!fact) {
    // Only the chart keeps facts that were never tricky; other sums have no star to light.
    if (!isChartFact(key)) return book;
    const first = { step: FIRST_RIGHT, due: day + GAPS[FIRST_RIGHT], tricky: false, gold: false };
    return { ...book, [key]: first };
  }
  if (fact.due > day || fact.step >= GOLD_STEP) return book;
  const step = fact.step + 1;
  if (step < GOLD_STEP) return { ...book, [key]: { ...fact, step, due: day + GAPS[step] } };
  if (!isChartFact(key))
    return Object.fromEntries(Object.entries(book).filter(([other]) => other !== key));
  return { ...book, [key]: { step, due: day, tricky: false, gold: true } };
}

/** The tricky facts that may come back today, the ones that wait longest first. */
export function dueFacts(book: FactBook, day: number): readonly string[] {
  return Object.entries(book)
    .filter(([, fact]) => fact.tricky && fact.due <= day)
    .sort(([, a], [, b]) => a.due - b.due || a.step - b.step)
    .map(([key]) => key);
}

function trimmed(book: FactBook): FactBook {
  const extra = Object.entries(book).filter(([key]) => !isChartFact(key));
  if (extra.length <= EXTRA_LIMIT) return book;
  const [oldest] = extra.sort(([, a], [, b]) => a.due - b.due)[0];
  return Object.fromEntries(Object.entries(book).filter(([key]) => key !== oldest));
}

/** Stored as short rows, so a full chart stays around 10 kB: step, day due, tricky, gold. */
type Row = readonly [step: number, due: number, tricky: 0 | 1, gold: 0 | 1];
export interface StoredFacts {
  readonly version: 1;
  readonly facts: Readonly<Record<string, Row>>;
}

export function storeFacts(book: FactBook): StoredFacts {
  const facts = Object.entries(book).map(([key, fact]): [string, Row] => [
    key,
    [fact.step, fact.due, fact.tricky ? 1 : 0, fact.gold ? 1 : 0],
  ]);
  return { version: 1, facts: Object.fromEntries(facts) };
}

export function parseFacts(stored: unknown): FactBook {
  if (!stored || typeof stored !== 'object') return {};
  const { version, facts } = stored as Record<string, unknown>;
  if (version !== 1 || !facts || typeof facts !== 'object' || Array.isArray(facts)) return {};
  const book: Record<string, FactState> = {};
  for (const [key, row] of Object.entries(facts)) {
    if (!key || key.length > 40 || !Array.isArray(row)) continue;
    const [step, due, tricky, gold] = row as unknown[];
    if (!isCount(step) || step > GOLD_STEP || !isCount(due)) continue;
    book[key] = { step, due, tricky: tricky === 1, gold: gold === 1 };
  }
  return book;
}

const isCount = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0;
