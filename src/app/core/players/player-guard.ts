import { inject } from '@angular/core';
import { CanActivateChildFn, Router } from '@angular/router';
import { Players } from './players';

/**
 * Pages anyone may open before choosing who plays: the start screens, the privacy page, the
 * grown-up pages, which a parent or teacher reaches without a player of their own on the device,
 * the owner's usage dashboard, and the page that brings progress over from the old address.
 */
const OPEN = ['/start', '/privacy', '/account', '/admin', '/move'];

/** A `next` query value that is a path inside the app, or `/`. */
export function safeNext(next: unknown): string {
  return typeof next === 'string' && next.startsWith('/') && !next.startsWith('//') ? next : '/';
}

/**
 * The app never drops straight into play: until someone has chosen to play as a player, as a
 * guest or just to try (issue #514), every page leads to the start screen, which then carries
 * on to the page that was asked for. Saves from before players existed wait there too: the
 * child chooses to log in, have a grown-up make an account, or keep playing as a guest, and
 * only that last choice asks for a name.
 */
export const playerGuard: CanActivateChildFn = (_route, state) => {
  const url = state.url;
  const open = OPEN.some(
    (path) =>
      url.startsWith(path) && (url.length === path.length || '/?#'.includes(url[path.length])),
  );
  if (open) return true;
  const players = inject(Players);
  const router = inject(Router);
  const next = url === '/' ? {} : { next: url };
  if (players.active() === null || players.needsSetUp())
    return router.createUrlTree(['/start'], { queryParams: next });
  return true;
};
