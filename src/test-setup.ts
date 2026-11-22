// Vitest loads this before every spec file: it starts Angular's TestBed on the browser testing
// platform (jsdom stands in for the browser) and clears the testing module after each test.
import { getTestBed, TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { afterEach, beforeEach } from 'vite-plus/test';
import { WORLD_CATALOG } from './app/core/catalog';
import { provideLevelBests, worlds } from './app/game-catalog';

// The app provides the game catalog in app.config.ts; specs get the same one from the platform,
// so any TestBed can inject it unless a spec provides its own.
getTestBed().initTestEnvironment(
  BrowserTestingModule,
  platformBrowserTesting([{ provide: WORLD_CATALOG, useValue: worlds }]),
);
// Root services such as the score stores can't live on the platform, so each test module gets them.
beforeEach(() => TestBed.configureTestingModule({ providers: [provideLevelBests()] }));
afterEach(() => getTestBed().resetTestingModule());
