import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vite-plus/test';
import { routes } from '../../app.routes';
import { AdventureStore, localDay } from '../../core/adventure/adventure-store';
import { STORIES } from '../../core/adventure/story-length';
import { locales } from '../../core/messages';
import { worlds } from '../../game-catalog';
import { navigate, openRoute } from '../../testing/route-harness';
import { SLEEPING_MOON } from './sleeping-moon';
import { CLOUD_THINGS, STORY, type StoryPage, storyPage } from './story';
import { LITTLE_CLOUD } from './little-cloud';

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
    expect(page.querySelector('.words')?.textContent).toBe(SLEEPING_MOON[1]!.text.en);
    expect(page.querySelector('.is-next')).toBeNull();
    expect(page.querySelector('.waits')).toBeTruthy();
    const back = page.querySelector<HTMLAnchorElement>('.step')!;
    back.focus();
    back.click();
    await h.fixture.whenStable();
    expect(page.querySelector('.words')?.textContent).toBe(SLEEPING_MOON[0]!.text.en);
    expect(TestBed.inject(Router).url).toBe('/today?page=1');
    // The arrow back is gone on page 1: a keyboard goes on from the heading.
    expect(document.activeElement?.tagName).toBe('H1');
  }, 20_000);

  it('ends a story, promises the next one, and keeps the old one to read again', async () => {
    save(3, 24);
    const { page } = await open('/today?page=24');
    expect(page.querySelector('.end')).toBeTruthy();
    expect(page.querySelector('.waits')?.textContent).toContain('A new story begins');
    save(1, 24);
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
    const later = await open();
    const trail = later.page;
    expect(trail.querySelector('.is-story')?.textContent).toContain('The little cloud');
    trail.querySelector<HTMLButtonElement>('.is-story')!.click();
    await later.h.fixture.whenStable();
    const again = trail.querySelector<HTMLAnchorElement>('.panel a.ui-pill')!;
    expect(again.textContent).toContain('The sleeping moon');
    expect(again.getAttribute('href')).toBe('/today?page=1');
  }, 20_000);

  it('counts the pages of the second story from one', async () => {
    save(3, 26);
    const { page } = await open('/today?page=25');
    expect(page.querySelector('h1')?.textContent).toBe('The little cloud');
    expect(page.querySelector('.number')?.textContent).toContain('Page 1 of 24');
    expect(page.querySelector('.is-next')?.getAttribute('href')).toBe('/today?page=26');
    expect(page.querySelectorAll('.step')).toHaveLength(1);
  }, 20_000);

  it('never opens a page that was not found yet', async () => {
    save(0, 2);
    const { h, page } = await open('/today?page=9');
    expect(page.querySelector('.words')?.textContent).toBe(SLEEPING_MOON[1]!.text.en);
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

describe('The stories', () => {
  const games = worlds.filter((world) => world.id !== 'school').flatMap((world) => world.chapters);
  it.each(STORIES)('$id has a picture and words in every language on every page', (story) => {
    const pages: readonly StoryPage[] = STORY[story.id];
    expect(pages).toHaveLength(story.pages);
    for (const { scene, text } of pages) {
      expect([...games.map((game) => game.id), 'book', 'sea']).toContain(scene.place);
      for (const locale of locales) {
        expect(text[locale].length).toBeGreaterThan(20);
        // Short enough for the panel of a phone.
        expect(text[locale].length).toBeLessThanOrEqual(150);
      }
    }
  });

  it('follow each other in one count', () => {
    expect(storyPage(24).text.en).toBe(SLEEPING_MOON[23]!.text.en);
    expect(storyPage(25).text.en).toBe(LITTLE_CLOUD[0]!.text.en);
    expect(storyPage(999).text.en).toBe(LITTLE_CLOUD.at(-1)!.text.en);
  });

  it('gathers all seven lights before the moon wakes', () => {
    const wakes = SLEEPING_MOON.findIndex((page) => page.scene.moon);
    expect(SLEEPING_MOON[wakes]!.scene.lights).toBe(7);
    const lights = SLEEPING_MOON.slice(0, wakes + 1).map((page) => page.scene.lights);
    expect(lights).toEqual([...lights].sort((a, b) => a - b));
  });

  it('gives every thing in the cloud back once, and the cloud rises without it', () => {
    const clouds = LITTLE_CLOUD.map((page) => page.scene.cloud!);
    expect(
      clouds.map((cloud) => cloud.gives).filter((thing) => thing && thing !== 'balloon'),
    ).toEqual([...CLOUD_THINGS]);
    clouds.forEach((cloud, index) => {
      const before = clouds[index - 1]?.things ?? CLOUD_THINGS.length;
      const thing = cloud.gives && cloud.gives !== 'balloon' ? cloud.gives : undefined;
      expect(cloud.things).toBe(before - (thing ? 1 : 0));
      if (!thing) return;
      expect(CLOUD_THINGS[CLOUD_THINGS.length - cloud.things - 1]).toBe(thing);
      expect(cloud.lift).toBeGreaterThan(clouds[index - 1]!.lift);
    });
  });
});
