import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { routes } from '../../app.routes';
import { AdventureStore } from '../../core/adventure/adventure-store';
import { SHELF } from '../../core/adventure/games-for-you';
import { LocaleService } from '../../core/locale';
import { worlds } from '../../game-catalog';
import { openRoute } from '../../testing/route-harness';
import { playLabel } from './play-labels';
describe('Home', () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('feenland.locale', 'en');
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
  });
  it('is a short shelf of games, not a list of all of them', async () => {
    const h = await openRoute('/');
    const tiles = h.routeNativeElement?.querySelectorAll('app-for-you li');
    expect(tiles?.length).toBe(SHELF);
    for (const tile of tiles ?? []) expect(tile.textContent).toContain('New');
  });
  it('goes on with the game played last and counts its stars', async () => {
    localStorage.setItem(
      'feenland.play-log.v1',
      JSON.stringify({
        version: 1,
        rounds: [
          ['clock-1', 100, 60, 8, 0, 3],
          ['crocodile-1', 300, 60, 8, 0, 3],
        ],
      }),
    );
    localStorage.setItem(
      'feenland.progress',
      JSON.stringify({
        version: 1,
        mastered: ['clock-1', 'crocodile-1'],
        chapters: [],
        explored: [],
        completed: ['clock-1', 'crocodile-1'],
        stars: { 'clock-1': 3, 'crocodile-1': 3 },
      }),
    );
    const h = await openRoute('/');
    const [first, second, third] = h.routeNativeElement?.querySelectorAll('app-for-you li') ?? [];
    expect(first?.getAttribute('data-game')).toBe('compare-crocodile');
    expect(first?.querySelector('a')?.getAttribute('href')).toBe('/adventure/crocodile-2');
    expect(first?.textContent).toContain('3 of 60 stars');
    expect(first?.textContent).toContain('Keep playing');
    expect(second?.getAttribute('data-game')).toBe('clock-tower');
    expect(third?.textContent).toContain('New');
  });
  it('counts the magic walls stars the way the games map shows them', async () => {
    localStorage.setItem(
      'feenland.number-wall.v1',
      JSON.stringify({
        version: 1,
        ratings: { 1: 3, 2: 1 },
        bestStreak: 0,
        gems: 0,
        pace: 'steady',
      }),
    );
    localStorage.setItem(
      'feenland.play-log.v1',
      JSON.stringify({ version: 1, rounds: [['number-wall', 100, 60, 8, 0, 1]] }),
    );
    const h = await openRoute('/');
    const tile = h.routeNativeElement?.querySelector('[data-game="number-walls"]');
    expect(tile?.textContent).toContain(
      TestBed.inject(LocaleService).t('chapterStars', { n: 4, total: 33 }),
    );
  });
  it("leads into today's adventure and says how far it is", async () => {
    const h = await openRoute('/');
    const adventure = TestBed.inject(AdventureStore);
    const link = h.routeNativeElement?.querySelector('.adventure-actions a.primary');
    expect(link?.getAttribute('href')).toBe('/today');
    expect(link?.textContent).toContain('3 stops and a story');
    const [first, ...others] = adventure.stops();
    adventure.finish(first!.levelId);
    await h.fixture.whenStable();
    expect(link?.textContent).toContain('1 of 3 stops done');
    others.forEach((stop) => adventure.finish(stop.levelId));
    await h.fixture.whenStable();
    expect(link?.textContent).toContain('Read the story');
  });
  it('offers one "All games" button, not a second link beside the games heading', async () => {
    const h = await openRoute('/');
    const toHub = [...(h.routeNativeElement?.querySelectorAll('a') ?? [])].filter(
      (link) => link.getAttribute('href') === '/games',
    );
    expect(toHub.length).toBe(1);
  });
  it('has a verb of its own for every game instead of a plain "Play"', () => {
    for (const chapter of worlds.flatMap((world) => world.chapters))
      expect(playLabel(chapter), chapter.id).not.toBe('play');
  });
  it('counts hatched dragons in the journey, not the old worlds', async () => {
    const h = await openRoute('/');
    const journey = h.routeNativeElement?.querySelector('.journey');
    expect(journey?.textContent).toContain(TestBed.inject(LocaleService).t('dragonsHatched'));
  });
});
