import { Service } from '@angular/core';

/**
 * Tells whoever listens that a save was written on this device, so the saves sync
 * (core/accounts/saves-sync.ts) can send it soon. Saves themselves never wait for it.
 */
@Service()
export class SaveWrites {
  private listener?: (key: string) => void;

  listen(listener: (key: string) => void) {
    this.listener = listener;
  }

  written(key: string) {
    try {
      this.listener?.(key);
    } catch {
      /* Syncing never gets in the way of saving. */
    }
  }
}
