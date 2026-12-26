import { DOCUMENT } from '@angular/common';
import { computed, inject, InjectionToken, Service, signal } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { guestsOf } from '../accounts/guest-saves';
import { readRegistry } from '../players/player-storage';
import { canonicalUrl, LEGACY_HOSTS, SITE_ORIGIN } from './site';

/**
 * The one shared day the old address stops working: a full month after the notice went up on
 * 20 December 2026. Shown to families in their own language; the old Worker is switched off by
 * hand after it, never automatically (docs/brand.md).
 */
export const RETIREMENT_DATE = Date.UTC(2027, 0, 21);

/** "Remind me later" hides the notice for a day. */
export const REMIND_AFTER_MS = 24 * 60 * 60 * 1000;

/** The host name this page was served from; specs pretend to be on the old address. */
export const SITE_HOSTNAME = new InjectionToken<string>('SITE_HOSTNAME', {
  factory: () => inject(DOCUMENT).location?.hostname ?? '',
});

/** A device key, so it never moves with a player and never syncs. */
export const LATER_KEY = 'feenland.device.move-notice-later';

/**
 * Pages where the notice may appear: home, the start screen and the games hub. It never
 * interrupts a game, a login, a sign-up or the grown-up pages.
 */
const SAFE_PAGES = new Set(['/', '/start', '/games']);

/** The "We've moved" notice, shown only on the old address (issue #597). */
@Service()
export class MoveNotice {
  private readonly document = inject(DOCUMENT);
  private readonly router = inject(Router);
  /** Whether this page came from the old address; everything else here is idle when not. */
  readonly legacy = LEGACY_HOSTS.includes(inject(SITE_HOSTNAME));
  private readonly page = signal('');
  private readonly laterUntil = signal(this.readLater());
  private readonly opened = signal(false);
  /** Counts the taps on the footer's link; the notice takes the focus after each. */
  readonly asked = signal(0);
  readonly visible = computed(
    () =>
      this.legacy &&
      (this.opened() || (SAFE_PAGES.has(this.page()) && Date.now() >= this.laterUntil())),
  );

  start() {
    if (!this.legacy) return;
    this.router.events.subscribe((event) => {
      if (event instanceof NavigationEnd) {
        this.page.set(event.urlAfterRedirects.split(/[?#]/)[0] || '/');
      }
    });
  }

  /** The footer's link opens the notice on any page, whatever "later" said. */
  open() {
    this.opened.set(true);
    this.asked.update((times) => times + 1);
  }

  later(now = Date.now()) {
    const until = now + REMIND_AFTER_MS;
    this.opened.set(false);
    this.asked.set(0);
    this.laterUntil.set(until);
    try {
      this.storage()?.setItem(LATER_KEY, String(until));
    } catch {
      /* Without storage the notice simply comes back on the next start. */
    }
  }

  /** Whether a guest is here, who could also be kept in a grown-up's account. */
  hasGuests(): boolean {
    return guestsOf(readRegistry(this.storage())?.players ?? []).length > 0;
  }

  /** The page that is showing, at the new address. */
  newAddress(): string {
    return canonicalUrl(this.page() || '/');
  }

  /**
   * Packs everything this address holds and opens scoluna.com/move with it. Nothing here is
   * deleted. Resolves false when packing failed and the page stays.
   */
  async keepProgress(): Promise<boolean> {
    const local = this.storage();
    if (!local) return false;
    try {
      const { encodeMove, packForMove } = await import('./move-package');
      const text = await encodeMove(packForMove(local));
      this.document.location.assign(`${SITE_ORIGIN}/move#${text}`);
      return true;
    } catch {
      return false;
    }
  }

  private readLater(): number {
    try {
      return Number(this.storage()?.getItem(LATER_KEY)) || 0;
    } catch {
      return 0;
    }
  }

  storage(): Storage | undefined {
    try {
      return this.document.defaultView?.localStorage;
    } catch {
      return undefined;
    }
  }
}
