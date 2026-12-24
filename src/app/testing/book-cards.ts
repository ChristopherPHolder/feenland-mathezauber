import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { routes } from '../app.routes';
import { WORLD_CATALOG } from '../core/catalog';
import { bookChapters, BookStop } from '../core/schoolbook/book-stops';
import { BookTrail } from '../core/schoolbook/book-trail';
import { worlds } from '../game-catalog';
import { navigate, openRoute } from './route-harness';

/** Levels to jump to: at least one of them is never a card of the chapter being played. */
const ELSEWHERE = [
  '/adventure/meadow-12',
  '/adventure/garden-13',
  '/adventure/unicorn-race-22',
  '/adventure/crocodile-17',
];

/**
 * Stands in for the book's page between two cards. Drawing its 389 levels again before every
 * card took most of these specs' time, and only the address matters here: the page itself has
 * its own specs (`pages/games/games.spec.ts`).
 */
@Component({ selector: 'app-blank-book', template: '' })
class BlankBook {}

const quickRoutes = routes.map((parent) => ({
  ...parent,
  children: parent.children!.map((route) =>
    route.path === 'book' ? { ...route, component: BlankBook } : route,
  ),
}));

/**
 * Opens every card of the given school-book chapters from `/book`, as a child would. The game
 * it plays must offer no other level on its start screen, and no way to another level may take
 * the card's place before the round ends (issue #584). The chapters are spread over a few spec
 * files (`core/schoolbook/book-cards-*.spec.ts`) so they run side by side.
 */
export function describeBookCards(only: readonly number[]) {
  const chapters = bookChapters(worlds);

  describe(`Book cards of chapters ${only.join(', ')} keep their level`, () => {
    beforeEach(() => {
      // jsdom has no dialogs; the castle's pause dialog closes when the page changes.
      HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
        this.open = true;
      };
      HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
        this.open = false;
      };
      localStorage.clear();
      sessionStorage.clear();
      // Past the race's Stable, which opens by itself on a first visit.
      localStorage.setItem(
        'feenland.unicorn-race.v1',
        JSON.stringify({ version: 2, records: {}, sparkles: 0, pace: 'normal', stableSeen: true }),
      );
      TestBed.configureTestingModule({
        providers: [provideRouter(quickRoutes), { provide: WORLD_CATALOG, useValue: worlds }],
      });
    });

    for (const chapter of only) {
      const stops = chapters.get(chapter) ?? [];
      it(`chapter ${chapter}: ${stops.length} cards offer no other level`, async () => {
        expect(stops.length).toBeGreaterThan(0);
        const h = await openRoute('/book');
        const router = TestBed.inject(Router);
        const trail = TestBed.inject(BookTrail);
        const cardUrls = new Set(stops.map((stop) => urlOf(router, stop)));
        const target = ELSEWHERE.find((url) => !cardUrls.has(url))!;
        const problems: string[] = [];
        for (const stop of stops) {
          const url = urlOf(router, stop);
          await navigate(h, '/book');
          await navigate(h, url);
          const page = h.routeNativeElement!;
          if (router.url !== url) problems.push(`${stop.id}: opened ${router.url}, not ${url}`);
          if (trail.stop()?.id !== stop.id) problems.push(`${stop.id}: not played as a book card`);
          if (page.querySelector('ui-level-row')) problems.push(`${stop.id}: shows the level row`);
          if (page.querySelector('.races')) problems.push(`${stop.id}: shows the race tracks`);
          if (page.querySelector('.level-picker'))
            problems.push(`${stop.id}: shows a level picker`);
          if (page.querySelector('[data-difficulty]'))
            problems.push(`${stop.id}: offers a difficulty to pick`);
          if (page.querySelector('app-duel-book'))
            problems.push(`${stop.id}: shows the sprite book`);
          if (page.querySelector('.level-switch'))
            problems.push(`${stop.id}: offers to choose another level`);
          // Any link to another level or lesson on the screen is a way to change the level.
          for (const link of page.querySelectorAll<HTMLAnchorElement>('a[href]')) {
            const href = link.getAttribute('href')!;
            // Lumi's room is the market's treehouse, not a level; its way back is the card.
            if (href.startsWith('/adventure/market-room?')) continue;
            if (/^\/(adventure|lesson)\//.test(href) && href !== url)
              problems.push(`${stop.id}: links to ${href}`);
          }
          await navigate(h, target);
          if (router.url !== url) problems.push(`${stop.id}: ${target} led to ${router.url}`);
        }
        expect(problems).toEqual([]);
      }, 120_000);
    }

    const market = [...chapters.values()]
      .flat()
      .find((stop) => stop.id.startsWith('zr2-link-market-'));
    if (market && only.includes(market.chapter))
      it("keeps the market's card through a visit to Lumi's room", async () => {
        const h = await openRoute('/book');
        const router = TestBed.inject(Router);
        const url = urlOf(router, market);
        await navigate(h, url);
        const room = h.routeNativeElement!.querySelector('a[href^="/adventure/market-room"]');
        expect(room).not.toBeNull();
        await navigate(h, room!.getAttribute('href')!);
        expect(TestBed.inject(BookTrail).stop()?.id).toBe(market.id);
        await navigate(h, url);
        expect(router.url).toBe(url);
        expect(TestBed.inject(BookTrail).stop()?.id).toBe(market.id);
      }, 20_000);
  });
}

function urlOf(router: Router, stop: BookStop): string {
  return router.serializeUrl(
    router.createUrlTree([...stop.link], { queryParams: stop.query ?? {} }),
  );
}
