// Vitest loads this before every spec file: it starts Angular's TestBed on the browser testing
// platform (jsdom stands in for the browser) and clears the testing module after each test.
import { getTestBed, TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { afterEach, beforeEach } from 'vite-plus/test';
import { WORLD_CATALOG } from './app/core/catalog';
import { addMessages, locales } from './app/core/messages';
import { translations } from './app/core/messages/all';
import { provideLevelBests, worlds } from './app/game-catalog';
import { freshProfile, REGISTRY_KEY, writeRegistry } from './app/core/players/player-storage';
import { Players } from './app/core/players/players';
import { seeded } from './app/core/random';

// The app downloads one language at a time; specs have them all, so `select` works at once.
for (const locale of locales) addMessages(locale, translations[locale]);

// The app provides the game catalog in app.config.ts; specs get the same one from the platform,
// so any TestBed can inject it unless a spec provides its own.
getTestBed().initTestEnvironment(
  BrowserTestingModule,
  platformBrowserTesting([{ provide: WORLD_CATALOG, useValue: worlds }]),
);
// Root services such as the score stores can't live on the platform, so each test module gets them.
// Someone is always playing in specs, as in the app once the start screen has been passed
// (issue #514); a spec about the start screens provides `Players` itself.
beforeEach(() =>
  TestBed.configureTestingModule({
    providers: [provideLevelBests(), { provide: Players, useFactory: playingPlayers }],
  }),
);
afterEach(() => getTestBed().resetTestingModule());
// Rounds are built with `Math.random`. Every spec starts with the same numbers, so it plays the same
// round each time: a round that comes up once in a hundred runs stopped a deploy now and then.
beforeEach(() => {
  Math.random = seeded(1);
});

function playingPlayers() {
  if (!localStorage.getItem(REGISTRY_KEY)) {
    writeRegistry(localStorage, {
      version: 2,
      active: 'test-player',
      players: [freshProfile('test-player', 0, { name: 'Mia' })],
      trialAvatar: null,
    });
  }
  return new Players();
}
