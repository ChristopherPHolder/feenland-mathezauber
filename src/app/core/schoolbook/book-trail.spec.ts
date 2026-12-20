import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { routes } from '../../app.routes';
import { worlds } from '../../game-catalog';
import { navigate, openRoute } from '../../testing/route-harness';
import { WORLD_CATALOG } from '../catalog';
import { CompletionService } from '../completion';
import { bookChapters, BookStop } from './book-stops';
import { BookTrail } from './book-trail';

describe('Book trail', () => {
  const chapter1 = bookChapters(worlds).get(1)!;
  let router: Router;
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter(routes), { provide: WORLD_CATALOG, useValue: worlds }],
    });
    router = TestBed.inject(Router);
  });
  const url = (stop: BookStop) =>
    router.serializeUrl(router.createUrlTree([...stop.link], { queryParams: stop.query ?? {} }));
  const go = (target: string) => router.navigateByUrl(target);
  /** The game records a finished round, as every game's finish card does. */
  const finish = (stop: BookStop) => {
    const levelId = stop.id.startsWith('zr2-link-number-wall')
      ? 'number-wall'
      : stop.id.replace(/^zr2-link-/, '');
    expect(
      TestBed.inject(CompletionService).finish({
        levelId,
        completed: true,
        mastered: false,
        stars: 2,
      }),
    ).toBe(true);
  };

  it('lists the stops in the order the book page shows its cards', async () => {
    const h = await openRoute('/book');
    const panels = [...h.routeNativeElement!.querySelectorAll('#zahlenreise-2 .topic-panel')];
    const chapters = [...bookChapters(worlds).values()];
    expect(panels).toHaveLength(chapters.length);
    panels.forEach((panel, index) =>
      expect([...panel.querySelectorAll('ol a')].map((link) => link.id)).toEqual(
        chapters[index]!.map((stop) => stop.id),
      ),
    );
  }, 20_000);

  it('leads every way back from a book game to the book, on the card played', async () => {
    await go('/book');
    await go(url(chapter1[2]!));
    const trail = TestBed.inject(BookTrail);
    expect(trail.stop()?.id).toBe(chapter1[2]!.id);
    expect(trail.back()?.fragment).toBe(chapter1[2]!.id);
    await go('/games#meadow');
    expect(router.url).toBe(`/book#${chapter1[2]!.id}`);
    // Back on the book page, the trail is over until the next card.
    expect(trail.stop()).toBeUndefined();
  });

  it('leads on to the next card of the chapter once the round is finished', async () => {
    await go('/book');
    await go(url(chapter1[0]!));
    // Before the round ends, no other level takes the card's place.
    await go('/adventure/crocodile-6');
    expect(router.url).toBe(url(chapter1[0]!));
    expect(TestBed.inject(BookTrail).stop()?.id).toBe(chapter1[0]!.id);
    finish(chapter1[0]!);
    // The game's own "next level" goes to the book's next card instead.
    await go('/adventure/crocodile-7');
    expect(router.url).toBe(url(chapter1[1]!));
    const trail = TestBed.inject(BookTrail);
    expect(trail.stop()?.id).toBe(chapter1[1]!.id);
    expect(trail.finished()).toBe(false);
    expect(trail.onward()?.link).toEqual(chapter1[2]!.link);
    // A link straight to the next card (the winnings' "Next in the book") follows the chapter.
    await go(url(chapter1[2]!));
    expect(trail.stop()?.id).toBe(chapter1[2]!.id);
  });

  it("sends a finished round past later cards to the next one, not the game's own next level", async () => {
    await go('/book');
    await go(url(chapter1[0]!));
    finish(chapter1[0]!);
    // A later card of the chapter, as a game's own "next level" can be, skips nothing.
    await go(url(chapter1[3]!));
    expect(router.url).toBe(url(chapter1[1]!));
    expect(TestBed.inject(BookTrail).stop()?.id).toBe(chapter1[1]!.id);
  });

  it('follows the walls from one book level to the next by the query alone', async () => {
    const chapter9 = bookChapters(worlds).get(9)!;
    const index = chapter9.findIndex((stop) => stop.id === 'zr2-link-number-wall-4');
    expect(chapter9[index + 1]?.id).toBe('zr2-link-number-wall-10');
    await go('/book');
    await go(url(chapter9[index]!));
    await go(url(chapter9[index + 1]!));
    expect(router.url).toBe('/adventure/number-wall?level=10');
    expect(TestBed.inject(BookTrail).stop()?.id).toBe('zr2-link-number-wall-10');
  });

  it('keeps a book card on its level: no picker, and no other level before the round ends', async () => {
    const h = await openRoute('/games');
    await navigate(h, '/adventure/garden-1');
    expect(h.routeNativeElement?.querySelector('ui-level-row')).not.toBeNull();
    await navigate(h, '/book');
    await navigate(h, '/adventure/garden-1');
    expect(TestBed.inject(BookTrail).stop()?.id).toBe('zr2-link-garden-1');
    expect(h.routeNativeElement?.querySelector('ui-level-row')).toBeNull();
    // A harder level of the same game, or of another game, stays on the card.
    await navigate(h, '/adventure/garden-13');
    expect(router.url).toBe('/adventure/garden-1');
    await navigate(h, '/adventure/meadow-12');
    expect(router.url).toBe('/adventure/garden-1');
    // Leaving the book gives the pickers back.
    await navigate(h, '/');
    await navigate(h, '/adventure/garden-1');
    expect(h.routeNativeElement?.querySelector('ui-level-row')).not.toBeNull();
  }, 20_000);

  it("hides the race's own track list on a book card", async () => {
    // Past the Stable, which opens by itself on a first visit.
    localStorage.setItem(
      'feenland.unicorn-race.v1',
      JSON.stringify({ version: 2, records: {}, sparkles: 0, pace: 'normal', stableSeen: true }),
    );
    const h = await openRoute('/book');
    await navigate(h, '/adventure/unicorn-race-7');
    expect(TestBed.inject(BookTrail).stop()?.id).toBe('zr2-link-unicorn-race-7');
    expect(h.routeNativeElement?.querySelector('.races')).toBeNull();
    await navigate(h, '/');
    await navigate(h, '/adventure/unicorn-race-7');
    expect(h.routeNativeElement?.querySelector('.races')).not.toBeNull();
  }, 20_000);

  it('returns to the book after the last card of a chapter', async () => {
    const last = chapter1.at(-1)!;
    await go('/book');
    await go(url(last));
    const trail = TestBed.inject(BookTrail);
    expect(trail.next()).toBeUndefined();
    expect(trail.onward()).toEqual({ link: ['/book'], query: null, fragment: last.id });
    finish(last);
    await go('/adventure/crocodile-7');
    expect(router.url).toBe(`/book#${last.id}`);
  });

  it('leaves games opened from the hub alone', async () => {
    await go('/games');
    await go(url(chapter1[0]!));
    expect(TestBed.inject(BookTrail).stop()).toBeUndefined();
    finish(chapter1[0]!);
    await go('/adventure/crocodile-7');
    expect(router.url).toBe('/adventure/crocodile-7');
    await go('/games#compare-crocodile');
    expect(router.url).toBe('/games#compare-crocodile');
  });

  it('ends the trail when the child leaves the games', async () => {
    await go('/book');
    await go(url(chapter1[0]!));
    await go('/');
    expect(TestBed.inject(BookTrail).stop()).toBeUndefined();
    await go(url(chapter1[0]!));
    await go('/games');
    expect(router.url).toBe('/games');
  });
});
