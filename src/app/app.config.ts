import { DOCUMENT } from '@angular/common';
import {
  ApplicationConfig,
  ErrorHandler,
  inject,
  Injector,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import {
  provideRouter,
  RouteReuseStrategy,
  withInMemoryScrolling,
  withNavigationErrorHandler,
  withViewTransitions,
} from '@angular/router';
import { routes } from './app.routes';
import { UsageAnalytics } from './core/analytics/usage-analytics';
import { CanonicalLink } from './core/site/canonical-link';
import { LevelReuse } from './core/level-reuse';
import { MoveNotice } from './core/site/move-notice';
import { Offline } from './core/offline/offline';
import { Players } from './core/players/players';
import { WORLD_CATALOG } from './core/catalog';
import { GAME_COLLECTIONS } from './core/collections';
import { provideLevelBests, worlds } from './game-catalog';
import { PagePreload } from './core/page-preload';
import { pageTransition } from './core/page-transition';
import { isMissingChunk, reloadFresh, StaleBuildErrorHandler } from './core/stale-build';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    { provide: WORLD_CATALOG, useValue: worlds },
    provideLevelBests(),
    // Downloads with the treasures page, not with the start.
    {
      provide: GAME_COLLECTIONS,
      useValue: () => import('./game-collections').then((m) => m.gameCollections),
    },
    // A tab left open across a deploy loads the next page afresh instead of showing nothing.
    { provide: ErrorHandler, useClass: StaleBuildErrorHandler },
    // Anonymous, banner-free usage statistics (docs/analytics.md).
    provideAppInitializer(() => inject(UsageAnalytics).start()),
    // Every page names its scoluna.com address as canonical, whichever host served it.
    provideAppInitializer(() => inject(CanonicalLink).start()),
    // A finger on a link already fetches the page behind it.
    provideAppInitializer(() => inject(PagePreload).start()),
    // On the old address, the notice that Scoluna moved waits for a safe page (issue #597).
    provideAppInitializer(() => inject(MoveNotice).start()),
    // Games this device has opened also work without internet (docs/architecture/offline.md).
    provideAppInitializer(() => inject(Offline).start()),
    // A linked player's saves and play history follow them (docs/architecture/players.md); the
    // sync code loads only for them.
    provideAppInitializer(() => {
      const injector = inject(Injector);
      if (!inject(Players).current()?.account) return;
      void import('./core/accounts/saves-sync').then(({ SavesSync }) =>
        injector.get(SavesSync).start(),
      );
    }),
    // Back or Forward to another level starts that game afresh, whatever was still going on.
    { provide: RouteReuseStrategy, useExisting: LevelReuse },
    provideRouter(
      routes,
      withInMemoryScrolling({ scrollPositionRestoration: 'enabled', anchorScrolling: 'enabled' }),
      withViewTransitions({ skipInitialTransition: true, onViewTransitionCreated: pageTransition }),
      withNavigationErrorHandler(({ error, url }) => {
        if (isMissingChunk(error) && !reloadFresh(inject(DOCUMENT), Date.now(), url))
          inject(Offline).missing.set(true);
      }),
    ),
  ],
};
