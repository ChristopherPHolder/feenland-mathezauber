import { Service, signal } from '@angular/core';
import type { PictureSequence } from '../../core/accounts/grown-up-api';

/**
 * Picture passwords the server just sent (a kid was added or reset). The server never sends
 * them again, so they are kept here, in memory only, until the page is closed: long enough to
 * print the login cards, and never written to storage.
 */
@Service()
export class FreshPictures {
  private readonly known = signal<ReadonlyMap<string, PictureSequence>>(new Map());

  readonly all = this.known.asReadonly();

  of(kidId: string): PictureSequence | null {
    return this.known().get(kidId) ?? null;
  }

  remember(kidId: string, pictures: PictureSequence) {
    this.known.update((known) => new Map(known).set(kidId, pictures));
  }

  forget(kidId: string) {
    this.known.update((known) => {
      const next = new Map(known);
      next.delete(kidId);
      return next;
    });
  }
}
