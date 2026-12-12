import { inject } from '@angular/core';
import { CanActivateChildFn, Router } from '@angular/router';
import { Players } from './players';

/**
 * Pages anyone may open before choosing who plays: the start screens, the privacy page and the
 * grown-up pages, which a parent or teacher reaches without a player of their own on the device.
 */
const OPEN = ['/start', '/privacy', '/account'];

/** A `next` query value that is a path inside the app, or `/`. */
export function safeNext(next: unknown): string {
  return typeof next === 'string' && next.startsWith('/') && !next.startsWith('//') ? next : '/';
}

/**
 * The app never drops straight into play: until someone has chosen to play as a player, as a
 * guest or just to try (issue #514), every page leads to the start screen, which then carries
 * on to the page that was asked for. A player made from older saves picks a name first.
 */
export const playerGuard: CanActivateChildFn = (_route, state) => {
  const url = state.url;
  if (OPEN.some((path) => url === path || url.startsWith(path + '/') || url.startsWith(path + '?')))
    return true;
  const players = inject(Players);
  const router = inject(Router);
  const next = url === '/' ? {} : { next: url };
  if (players.active() === null) return router.createUrlTree(['/start'], { queryParams: next });
  if (players.needsSetUp())
    return router.createUrlTree(['/start/new'], { queryParams: { ...next, setup: 1 } });
  return true;
};
