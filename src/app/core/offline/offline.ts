import { DOCUMENT } from '@angular/common';
import { inject, InjectionToken, isDevMode, Service, signal } from '@angular/core';
import { LEGACY_HOSTS } from '../site/site';

const WORKER = '/offline-worker.js';
/** The first page and its game come first; storing them for later waits. */
export const START_DELAY_MS = 5000;

/** A local dev server has no list of files, so nothing is stored there. */
export const OFFLINE_ALLOWED = new InjectionToken<boolean>('OFFLINE_ALLOWED', {
  factory: () => !isDevMode(),
});

/** What the worker tells the page (public/offline-worker.js). */
type WorkerMessage =
  | { readonly type: 'state'; readonly all: boolean; readonly ready: boolean }
  | { readonly type: 'progress'; readonly done: number; readonly total: number };

/**
 * The page's side of playing without internet (docs/architecture/offline.md, issue #640). It
 * starts the offline worker, asks it to bring the newest build to the device once per start, and
 * knows whether there is internet.
 */
@Service()
export class Offline {
  private readonly document = inject(DOCUMENT);
  private readonly view = this.document.defaultView;
  /** Whether this browser and address can store the app. */
  readonly supported =
    inject(OFFLINE_ALLOWED) &&
    !!this.view &&
    'serviceWorker' in this.view.navigator &&
    !LEGACY_HOSTS.includes(this.view.location.hostname);
  readonly online = signal(this.view?.navigator.onLine !== false);
  /** A page the child opened is not on this device and could not be fetched. */
  readonly missing = signal(false);
  /** A grown-up asked for every game. */
  readonly all = signal(false);
  /** Every game is on this device. */
  readonly ready = signal(false);
  /** The worker is busy with a wish of `takeAll()`. */
  readonly packing = signal(false);
  readonly progress = signal<{ readonly done: number; readonly total: number } | null>(null);
  private worker?: Promise<ServiceWorker | null>;

  /** The app calls it once, at startup. */
  start() {
    this.view?.addEventListener('offline', () => this.online.set(false));
    this.view?.addEventListener('online', () => {
      this.online.set(true);
      void this.refresh();
    });
    if (this.supported) this.view?.setTimeout(() => void this.refresh(), START_DELAY_MS);
  }

  /** Takes every game along, or goes back to the games this device has opened. */
  async takeAll(on: boolean) {
    this.all.set(on);
    this.ready.set(false);
    this.packing.set(on);
    this.progress.set(null);
    // Asks the browser not to clear the games when space runs low; it may say no.
    if (on) void this.view?.navigator.storage?.persist?.().catch(() => false);
    (await this.running())?.postMessage({ type: 'take-all', on });
  }

  /** Asks the worker how much is stored; the answer arrives in the signals above. */
  async check() {
    (await this.running())?.postMessage({ type: 'state' });
  }

  /** Opens the games afresh: a page that failed to load cannot be tried again in this visit. */
  leaveMissing() {
    this.view?.location.assign('/games');
  }

  private async refresh() {
    const worker = await this.running();
    if (!worker || !this.view) return;
    const { origin } = this.view.location;
    const files = this.view.performance
      .getEntriesByType('resource')
      .map(({ name }) => new URL(name, origin))
      .filter((url) => url.origin === origin)
      .map((url) => url.pathname);
    const { connection } = this.view.navigator as Navigator & {
      connection?: { saveData?: boolean };
    };
    worker.postMessage({ type: 'refresh', files, saveData: connection?.saveData === true });
  }

  private running(): Promise<ServiceWorker | null> {
    return (this.worker ??= this.register());
  }

  private async register(): Promise<ServiceWorker | null> {
    if (!this.supported || !this.view) return null;
    const { serviceWorker } = this.view.navigator;
    try {
      serviceWorker.addEventListener('message', ({ data }: MessageEvent<WorkerMessage>) =>
        this.hear(data),
      );
      await serviceWorker.register(WORKER, { updateViaCache: 'none' });
      return (await serviceWorker.ready).active;
    } catch {
      // A private window or a full disk: the app works as before, with internet.
      return null;
    }
  }

  private hear(message: WorkerMessage) {
    if (message.type === 'progress') {
      this.progress.set({ done: message.done, total: message.total });
    } else if (message.type === 'state') {
      this.all.set(message.all);
      this.ready.set(message.ready);
      this.packing.set(false);
      this.progress.set(null);
    }
  }
}
