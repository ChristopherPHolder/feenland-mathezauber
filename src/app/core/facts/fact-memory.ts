import { DOCUMENT } from '@angular/common';
import { computed, inject, Service, signal } from '@angular/core';
import { saved } from '../saved';
import { factKey, isChartFact } from './fact-key';
import {
  dayNumber,
  dueFacts,
  type FactBook,
  knowFact,
  missFact,
  parseFacts,
  type StoredFacts,
  storeFacts,
} from './fact-schedule';
import { missedBefore } from './old-facts';

const KEY = 'feenland.facts.v1';

/**
 * The facts this player finds tricky and the ones that sit, shared by every game that asks plain
 * sums. A game reports first tries (`missed`, `known`) and asks what is `due` when it draws its
 * questions; the star chart shows the rest. See docs/facts.md.
 */
@Service()
export class FactMemory {
  private readonly store = saved<StoredFacts>(KEY, (stored) => storeFacts(parseFacts(stored)));
  private readonly state = signal<FactBook>(parseFacts(this.store()));
  readonly facts = this.state.asReadonly();
  /** Facts that turned gold since the last finish card showed them. */
  private readonly fresh = signal<readonly string[]>([]);
  /** Facts missed since the round began; their comebacks are practice, not knowing. */
  private readonly slipped = new Set<string>();
  readonly gold = computed(
    () =>
      Object.entries(this.state()).filter(([key, fact]) => fact.gold && isChartFact(key)).length,
  );

  constructor() {
    this.moveIn();
  }

  /** A game calls this when a round begins: what the last round missed may be known again. */
  startRound() {
    this.slipped.clear();
  }

  /** Slipped on the first try. Tell it the question as the game wrote it. */
  missed(text: string, now = new Date()) {
    const key = factKey(text);
    this.slipped.add(key);
    this.save(missFact(this.state(), key, dayNumber(now)));
  }

  /**
   * Right on the first try, from the child's own head, not after help. A fact this round has
   * missed does not count, in whatever form it comes back (8 × 7 after a slip on 7 × 8).
   */
  known(text: string, now = new Date()) {
    const key = factKey(text);
    if (this.slipped.has(key)) return;
    const before = this.state();
    const after = knowFact(before, key, dayNumber(now));
    if (after === before) return;
    if (after[key]?.gold && !before[key]?.gold) this.fresh.update((keys) => [...keys, key]);
    this.save(after);
  }

  /** The tricky facts (as keys) that may come back now, the longest waiting first. */
  due(now = new Date()): readonly string[] {
    return dueFacts(this.state(), dayNumber(now));
  }

  /** Hands over the facts that just turned gold, once. */
  takeGold(): readonly string[] {
    const keys = this.fresh();
    if (keys.length) this.fresh.set([]);
    return keys;
  }

  private save(book: FactBook) {
    this.state.set(book);
    this.store.set(storeFacts(book));
  }

  /** The castle and the bakery used to keep their own lists; they move in once. */
  private moveIn() {
    const { defaultView } = inject(DOCUMENT);
    try {
      // Reading the property is what throws when the browser blocks storage.
      const storage = defaultView?.localStorage;
      if (!storage || storage.getItem(KEY) !== null) return;
      const day = dayNumber(new Date());
      const book = missedBefore(storage).reduce<FactBook>(
        (all, text) => missFact(all, factKey(text), day),
        {},
      );
      if (Object.keys(book).length) this.save(book);
    } catch {
      /* Storage is blocked: start with an empty book. */
    }
  }
}
