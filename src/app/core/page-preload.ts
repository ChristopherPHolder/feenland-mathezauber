import { DOCUMENT } from '@angular/common';
import { inject, Service } from '@angular/core';
import { Router, type Routes, type UrlSegment, type UrlSegmentGroup } from '@angular/router';

/** What a route shell offers so its page can be fetched before it opens. */
interface Shell {
  readonly load?: () => Promise<unknown>;
}

/** How long a pick has to rest before its page is fetched, so stepping past many costs nothing. */
export const REST_MS = 350;

/**
 * Fetches a page's code before the child opens it, so the tap leads to the page and not to a
 * loader. Every route shell names its page in a static `load`. A finger or pointer on any link
 * starts it, and a page that knows what comes next (the game picked on the map, today's next
 * stop) asks with `soon()`. A page that cannot be fetched is left for its own shell to meet.
 */
@Service()
export class PagePreload {
  private readonly document = inject(DOCUMENT);
  private readonly view = this.document.defaultView;
  private readonly router = inject(Router);
  private readonly fetched = new Set<() => Promise<unknown>>();

  /** The app calls it once, at startup. */
  start() {
    // `pointerover` also comes right before a touch, a good while before its click.
    const aim = ({ target }: Event) => {
      const link = target instanceof Element ? target.closest('a[href]') : null;
      if (link instanceof HTMLAnchorElement && link.origin === this.view?.location.origin)
        this.fetch(link.pathname);
    };
    this.document.addEventListener('pointerover', aim, { passive: true });
    this.document.addEventListener('focusin', aim, { passive: true });
  }

  /** Fetches the page at `path` (`/adventure/clock-3`), once per visit. */
  fetch(path: string) {
    const load = shellAt(this.router, path)?.load;
    if (!load || this.fetched.has(load) || !this.allowed()) return;
    this.fetched.add(load);
    load().catch(() => this.fetched.delete(load));
  }

  /** Fetches the page a moment from now, unless the answer is called first. */
  soon(path: string): () => void {
    const timer = this.view?.setTimeout(() => this.fetch(path), REST_MS);
    return () => this.view?.clearTimeout(timer);
  }

  /** Not on a device that saves data, and not without internet, where it could only fail. */
  private allowed() {
    const navigator = this.view?.navigator as
      | (Navigator & { connection?: { saveData?: boolean } })
      | undefined;
    return !!navigator && navigator.onLine !== false && !navigator.connection?.saveData;
  }
}

function shellAt(router: Router, path: string): Shell | undefined {
  const group = router.parseUrl(path).root.children['primary'];
  return find(router.config, group?.segments ?? [], group ?? router.parseUrl('/').root);
}

function find(routes: Routes, segments: UrlSegment[], group: UrlSegmentGroup): Shell | undefined {
  for (const route of routes) {
    if (route.children) {
      const shell = find(route.children, segments, group);
      if (shell) return shell;
    } else if (route.component) {
      const parts = route.path?.split('/').filter(Boolean) ?? [];
      const matches = route.matcher
        ? !!route.matcher(segments, group, route)
        : parts.length === segments.length &&
          parts.every((part, index) => part.startsWith(':') || part === segments[index]!.path);
      if (matches) return route.component as Shell;
    }
  }
  return undefined;
}
