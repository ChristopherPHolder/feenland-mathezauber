import { DOCUMENT } from '@angular/common';
import { inject, Service } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { canonicalUrl } from './site';

/**
 * Keeps `<link rel="canonical">` on the scoluna.com address of the page that is showing, so a
 * page reached through the old host or with extra query text still counts as Scoluna's own.
 */
@Service()
export class CanonicalLink {
  private readonly document = inject(DOCUMENT);
  private readonly router = inject(Router);

  start() {
    this.router.events.subscribe((event) => {
      if (event instanceof NavigationEnd) this.set(canonicalUrl(event.urlAfterRedirects));
    });
  }

  private set(href: string) {
    let link = this.document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = this.document.createElement('link');
      link.rel = 'canonical';
      this.document.head.append(link);
    }
    link.href = href;
  }
}
