import { Service } from '@angular/core';
import { saved } from '../../core/saved';

const KEY = 'feenland.castle-tricky.v1';
/** Missed facts kept per stage, newest first. */
export const TRICKY_LIMIT = 6;

/** Missed facts per castle stage, by question text: `{ "practice-30-38": ["7 × 8 = □"] }`. */
export type TrickyRecord = Readonly<Record<string, readonly string[]>>;

export function parseTricky(value: unknown): TrickyRecord {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const record: Record<string, readonly string[]> = {};
  for (const [stage, facts] of Object.entries(value))
    if (/^practice-30-\d{1,2}$/.test(stage) && Array.isArray(facts)) {
      const kept = [
        ...new Set(
          facts.filter((fact): fact is string => typeof fact === 'string' && fact.length < 40),
        ),
      ].slice(0, TRICKY_LIMIT);
      if (kept.length) record[stage] = kept;
    }
  return record;
}

/** Remembers a miss: the fact moves to the front, the oldest drops off past the limit. */
export function rememberMiss(record: TrickyRecord, stage: string, fact: string): TrickyRecord {
  const facts = [fact, ...(record[stage] ?? []).filter((kept) => kept !== fact)];
  return { ...record, [stage]: facts.slice(0, TRICKY_LIMIT) };
}

/** A fact answered on the first try is known again and stops coming back. */
export function forgetFact(record: TrickyRecord, stage: string, fact: string): TrickyRecord {
  if (!record[stage]?.includes(fact)) return record;
  const facts = record[stage].filter((kept) => kept !== fact);
  return facts.length
    ? { ...record, [stage]: facts }
    : Object.fromEntries(Object.entries(record).filter(([key]) => key !== stage));
}

/**
 * The facts a child missed on each castle stage, so the next round of that stage brings them
 * back first. Saved on this device only.
 */
@Service()
export class TrickyFacts {
  private readonly state = saved(KEY, parseTricky);
  facts(stage: string): readonly string[] {
    return this.state()[stage] ?? [];
  }
  missed(stage: string, fact: string) {
    this.state.update((record) => rememberMiss(record, stage, fact));
  }
  known(stage: string, fact: string) {
    const next = forgetFact(this.state(), stage, fact);
    if (next !== this.state()) this.state.set(next);
  }
}
