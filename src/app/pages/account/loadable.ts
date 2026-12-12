import { effect, inject, PendingTasks, signal, untracked } from '@angular/core';

/** A request's answer as signals, the way the grown-up pages show it. */
export interface Loadable<T> {
  readonly value: () => T | undefined;
  readonly error: () => unknown;
  readonly isLoading: () => boolean;
  hasValue(): boolean;
  /** Asks again with the same parameters. */
  reload(): void;
}

/**
 * Loads `loader(params)` whenever `params()` changes (nothing while it is `undefined`), keeping
 * the last answer while the next one loads. A small stand-in for Angular's `resource()`, which
 * would grow the app's first download for every visitor.
 */
export function loadable<P, T>(options: {
  params?: () => P | undefined;
  loader: (request: { params: P }) => Promise<T>;
}): Loadable<T> {
  const value = signal<T | undefined>(undefined);
  const error = signal<unknown>(undefined);
  const isLoading = signal(false);
  const asked = signal(0);
  // Pending requests keep the app unstable, so tests (and anything awaiting stability) wait.
  const pending = inject(PendingTasks);
  let latest = 0;
  effect(() => {
    asked();
    const params = options.params ? options.params() : (null as P);
    if (params === undefined) return;
    const request = ++latest;
    untracked(() => {
      isLoading.set(true);
      error.set(undefined);
    });
    pending.run(() =>
      options.loader({ params }).then(
        (answer) => {
          if (request !== latest) return;
          value.set(answer);
          isLoading.set(false);
        },
        (failure: unknown) => {
          if (request !== latest) return;
          error.set(failure);
          isLoading.set(false);
        },
      ),
    );
  });
  return {
    value: value.asReadonly(),
    error: error.asReadonly(),
    isLoading: isLoading.asReadonly(),
    hasValue: () => value() !== undefined,
    reload: () => asked.update((count) => count + 1),
  };
}
