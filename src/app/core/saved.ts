import { DOCUMENT } from '@angular/common';
import { inject, Signal, signal } from '@angular/core';
import { SaveWrites } from './save-writes';

/**
 * A value kept on this device under one storage key, read once when it is created and written
 * on every change. Reading never throws: a missing, damaged or unreadable save goes through
 * `parse` as `null`, so `parse` alone decides what a fresh value looks like. Writing never
 * throws either: when storage is full or blocked, the value lives on for this visit and
 * `saveFailed` turns true until a later write succeeds.
 */
export interface Saved<T> extends Signal<T> {
  set(value: T): void;
  update(change: (value: T) => T): void;
  /** The last write did not reach device storage. */
  readonly saveFailed: Signal<boolean>;
}

export interface SavedOptions {
  /** `session` keeps the value for this tab only. Defaults to `local`. */
  readonly area?: 'local' | 'session';
  /**
   * `json` (the default) stores `JSON.stringify(value)` and hands `parse` the decoded value.
   * `text` stores `String(value)` and hands `parse` the raw string, for saves that predate JSON.
   */
  readonly format?: 'json' | 'text';
}

/**
 * Creates a saved value. Call it in an injection context, typically a service field:
 *
 * ```ts
 * private readonly state = saved('feenland.bakery.v1', parseBakery);
 * ```
 */
export function saved<T>(
  key: string,
  parse: (stored: unknown) => T,
  { area = 'local', format = 'json' }: SavedOptions = {},
): Saved<T> {
  const view = inject(DOCUMENT).defaultView;
  const writes = area === 'local' ? inject(SaveWrites) : null;
  const storage = (): Storage | undefined =>
    area === 'local' ? view?.localStorage : view?.sessionStorage;

  const read = (): unknown => {
    try {
      const text = storage()?.getItem(key) ?? null;
      return format === 'text' || text === null ? text : JSON.parse(text);
    } catch {
      return null;
    }
  };

  const state = signal(parse(read()));
  const saveFailed = signal(false);
  const set = (value: T) => {
    state.set(value);
    try {
      storage()?.setItem(key, format === 'text' ? String(value) : JSON.stringify(value));
      saveFailed.set(false);
      writes?.written(key);
    } catch {
      saveFailed.set(true);
    }
  };

  return Object.assign(state.asReadonly(), {
    set,
    update: (change: (value: T) => T) => set(change(state())),
    saveFailed: saveFailed.asReadonly(),
  });
}
