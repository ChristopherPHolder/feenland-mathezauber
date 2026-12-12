import { DOCUMENT } from '@angular/common';
import {
  ApplicationConfig,
  ErrorHandler,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import {
  provideRouter,
  withInMemoryScrolling,
  withNavigationErrorHandler,
  withViewTransitions,
} from '@angular/router';
import { routes } from './app.routes';
import { SavesSync } from './core/accounts/saves-sync';
import { UsageAnalytics } from './core/analytics/usage-analytics';
import { WORLD_CATALOG } from './core/catalog';
import { provideLevelBests, worlds } from './game-catalog';
import { pageTransition } from './core/page-transition';
import { isMissingChunk, reloadFresh, StaleBuildErrorHandler } from './core/stale-build';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    { provide: WORLD_CATALOG, useValue: worlds },
    provideLevelBests(),
    // A tab left open across a deploy loads the next page afresh instead of showing nothing.
    { provide: ErrorHandler, useClass: StaleBuildErrorHandler },
    // Anonymous, banner-free usage statistics (docs/analytics.md).
    provideAppInitializer(() => inject(UsageAnalytics).start()),
    // A linked player's saves and play history follow them (docs/architecture/players.md).
    provideAppInitializer(() => inject(SavesSync).start()),
    provideRouter(
      routes,
      withInMemoryScrolling({ scrollPositionRestoration: 'enabled', anchorScrolling: 'enabled' }),
      withViewTransitions({ skipInitialTransition: true, onViewTransitionCreated: pageTransition }),
      withNavigationErrorHandler(({ error, url }) => {
        if (isMissingChunk(error)) reloadFresh(inject(DOCUMENT), Date.now(), url);
      }),
    ),
  ],
};
