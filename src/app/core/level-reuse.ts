import { inject, Injector, Service } from '@angular/core';
import { ActivatedRouteSnapshot, BaseRouteReuseStrategy, Router } from '@angular/router';

/**
 * Two levels of a game share a route, so the router keeps the game's component when the level
 * changes. That is right on the start card, where the level row only swaps the card. The browser's
 * Back and Forward can leave a level in the middle of a round though, with an answer still flying
 * and a clock still running: what was to come next would then happen to the new level. So Back and
 * Forward between two levels build the game afresh, as if it had been left and opened again.
 */
@Service()
export class LevelReuse extends BaseRouteReuseStrategy {
  // The router asks for its reuse strategy while it is being made, so it is looked up later.
  private readonly injector = inject(Injector);

  override shouldReuseRoute(future: ActivatedRouteSnapshot, current: ActivatedRouteSnapshot) {
    if (!super.shouldReuseRoute(future, current)) return false;
    if (future.params['id'] === current.params['id']) return true;
    return this.injector.get(Router).currentNavigation()?.trigger !== 'popstate';
  }
}
