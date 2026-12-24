import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { routes } from '../../app.routes';
import { AdventureStore } from '../../core/adventure/adventure-store';
import { LocaleService } from '../../core/locale';
import { openRoute } from '../../testing/route-harness';
describe('Home game cards', () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('feenland.locale', 'en');
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
  });
  it('counts the magic walls levels and stars the way the games hub shows them', async () => {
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
    const h = await openRoute('/');
    const card = h.routeNativeElement?.querySelector('[data-game="number-walls"]');
    const i = TestBed.inject(LocaleService);
    expect(card?.textContent).toContain(i.t('chapterStars', { n: 4, total: 33 }));
    expect(card?.textContent).toContain(i.t('allLevelsCount', { n: 11 }));
  });
  it('counts catalog levels for the other games', async () => {
    const h = await openRoute('/');
    const card = h.routeNativeElement?.querySelector('[data-game="compare-crocodile"]');
    expect(card?.textContent).toContain(
      TestBed.inject(LocaleService).t('chapterStars', { n: 0, total: 51 }),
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
  it('gives every game card its own verb instead of a plain "Play"', async () => {
    const h = await openRoute('/');
    const play = TestBed.inject(LocaleService).t('play');
    const buttons = [...(h.routeNativeElement?.querySelectorAll('a.game-link') ?? [])];
    expect(buttons.length).toBeGreaterThan(15);
    for (const button of buttons) expect(button.textContent?.trim()).not.toBe(play);
  });
  it('counts hatched dragons in the journey, not the old worlds', async () => {
    const h = await openRoute('/');
    const journey = h.routeNativeElement?.querySelector('.journey');
    expect(journey?.textContent).toContain(TestBed.inject(LocaleService).t('dragonsHatched'));
  });
});
