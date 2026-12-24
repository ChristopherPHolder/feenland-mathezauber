import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vite-plus/test';
import { routes } from '../../app.routes';
import { AdventureStore, localDay } from '../../core/adventure/adventure-store';
import { STORY_PAGES } from '../../core/adventure/story-length';
import { locales } from '../../core/messages';
import { worlds } from '../../game-catalog';
import { navigate, openRoute } from '../../testing/route-harness';
import { STORY } from './story';

const STOPS = ['clock-1', 'bridge-2', 'crocodile-9'];
function save(done: number, pages: number) {
  localStorage.setItem(
    'feenland.adventure.v1',
    JSON.stringify({
      version: 1,
      day: localDay(new Date()),
      pages,
      recent: [],
      stops: STOPS.map((levelId, index) => ({ levelId, kind: 'new', done: index < done })),
    }),
  );
}

describe("Today's adventure", () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    localStorage.setItem('feenland.locale', 'en');
    localStorage.setItem('feenland.calm-motion', 'true');
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
  });
  const open = async (url = '/today') => {
    const h = await openRoute(url);
    return { h, page: h.routeNativeElement! };
  };
  const play = (page: HTMLElement) => page.querySelector('.panel a.button')?.getAttribute('href');

  it('starts at the first open stop, and every stop can be played', async () => {
    save(1, 0);
    const { h, page } = await open();
    expect(page.querySelectorAll('.stop')).toHaveLength(4);
    expect(page.querySelectorAll('.stop.is-done')).toHaveLength(1);
    expect(play(page)).toBe('/adventure/bridge-2');
    page.querySelectorAll<HTMLButtonElement>('.stop')[2]!.click();
    await h.fixture.whenStable();
    expect(play(page)).toBe('/adventure/crocodile-9');
    page.querySelectorAll<HTMLButtonElement>('.stop')[0]!.click();
    await h.fixture.whenStable();
    expect(play(page)).toBe('/adventure/clock-1');
  }, 20_000);

  it('says how to find a page before there is one', async () => {
    save(0, 0);
    const { h, page } = await open();
    page.querySelectorAll<HTMLButtonElement>('.stop')[3]!.click();
    await h.fixture.whenStable();
    expect(page.querySelector('.panel')?.textContent).toContain('Finish all three stops');
    expect(play(page)).toBeUndefined();
  }, 20_000);

  it('leads to the new page when all stops are done', async () => {
    save(3, 2);
    const { h, page } = await open();
    expect(play(page)).toBe('/today?page=2');
    await navigate(h, '/today?page=2');
    expect(page.querySelector('.words')?.textContent).toBe(STORY[1]!.text.en);
    expect(page.querySelector('.is-next')).toBeNull();
    expect(page.querySelector('.waits')).toBeTruthy();
    const back = page.querySelector<HTMLAnchorElement>('.step')!;
    back.focus();
    back.click();
    await h.fixture.whenStable();
    expect(page.querySelector('.words')?.textContent).toBe(STORY[0]!.text.en);
    expect(TestBed.inject(Router).url).toBe('/today?page=1');
    // The arrow back is gone on page 1: a keyboard goes on from the heading.
    expect(document.activeElement?.tagName).toBe('H1');
  }, 20_000);

  it('never opens a page that was not found yet', async () => {
    save(0, 2);
    const { h, page } = await open('/today?page=9');
    expect(page.querySelector('.words')?.textContent).toBe(STORY[1]!.text.en);
    save(0, 0);
    for (const odd of ['0', '-1', 'x', '1.5']) {
      await navigate(h, `/today?page=${odd}`);
      expect(page.querySelector('.words')).toBeNull();
    }
  }, 20_000);

  it('picks the stops itself on a new day', async () => {
    const { page } = await open();
    expect(page.querySelectorAll('.stop')).toHaveLength(4);
    expect(TestBed.inject(AdventureStore).stops()).toHaveLength(3);
  }, 20_000);
});

describe('The sleeping moon', () => {
  const games = worlds.filter((world) => world.id !== 'school').flatMap((world) => world.chapters);
  it('has a picture and words in every language on every page', () => {
    expect(STORY).toHaveLength(STORY_PAGES);
    for (const { scene, text } of STORY) {
      expect([...games.map((game) => game.id), 'book', 'sea']).toContain(scene.place);
      for (const locale of locales) {
        expect(text[locale].length).toBeGreaterThan(20);
        // Short enough for the panel of a phone.
        expect(text[locale].length).toBeLessThanOrEqual(150);
      }
    }
  });

  it('gathers all seven lights before the moon wakes', () => {
    const wakes = STORY.findIndex((page) => page.scene.moon);
    expect(STORY[wakes]!.scene.lights).toBe(7);
    const lights = STORY.slice(0, wakes + 1).map((page) => page.scene.lights);
    expect(lights).toEqual([...lights].sort((a, b) => a - b));
  });
});
