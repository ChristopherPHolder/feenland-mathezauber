import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { routes } from '../../app.routes';
import { emptyProgress, WORLD_CATALOG } from '../../core/catalog';
import { worlds } from '../../game-catalog';
import { LocaleService } from '../../core/locale';
import { ProgressService } from '../../core/progress';
import { lessonGameLink, suggestedGame } from '../../core/schoolbook/lesson-games';
import { navigate, openRoute } from '../../testing/route-harness';
const everyLevel = worlds.flatMap((world) => world.chapters).flatMap((chapter) => chapter.levels);
describe('Games hub', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
    HTMLDialogElement.prototype.showModal = function () {
      this.open = true;
    };
    HTMLDialogElement.prototype.close = function () {
      this.open = false;
    };
  });
  it('lists every game and level as a direct play link for a brand-new player', async () => {
    const h = await openRoute('/games');
    const page = h.routeNativeElement!;
    const games = worlds.filter((world) => world.id !== 'school');
    for (const chapter of games.flatMap((world) => world.chapters))
      expect(page.querySelector(`section#${chapter.id}`), chapter.id).toBeTruthy();
    // One pass over the page's links: a selector per level is slow on a page of 700 of them.
    const links = new Map(
      [...page.querySelectorAll('a[id]')].map((link) => [link.id, link.getAttribute('href') ?? '']),
    );
    for (const level of games.flatMap((world) => world.chapters).flatMap((c) => c.levels))
      expect(links.get(level.id)?.startsWith(`/adventure/${level.id}`), level.id).toBe(true);
    // The school book has a page of its own and is not on the hub.
    expect(page.querySelector('section#zahlenreise-2')).toBeNull();
    // Eleven magic-wall levels link straight into the wall game.
    expect(
      page.querySelectorAll('#number-walls a[href^="/adventure/number-wall?level="]').length,
    ).toBe(11);
    expect(page.querySelector('[aria-label*="unlock" i], .locked')).toBeNull();
    expect(page.querySelector('.recommended')?.id).toBe('defend-fairy-castle');
    expect(TestBed.inject(ProgressService).progress().mastered).toEqual([]);
    // The first visit loads the hub cold, which takes a while on CI.
  }, 20_000);
  it('shows the school book on a page of its own, each lesson in the game its card suggests', async () => {
    const h = await openRoute('/book');
    const page = h.routeNativeElement!;
    expect(page.querySelector('h1')?.textContent).toContain(
      TestBed.inject(LocaleService).t('schoolWorld'),
    );
    expect(page.querySelectorAll('section.game')).toHaveLength(1);
    expect(page.querySelector('section#zahlenreise-2')).toBeTruthy();
    // The one book is always open: there is nothing to fold away.
    expect(page.querySelector('.game-row')).toBeNull();
    // One pass over the page's links: a selector per lesson is slow on a page of 500 cards.
    const links = new Map(
      [...page.querySelectorAll<HTMLAnchorElement>('a[id]')].map((link) => [
        link.id,
        link.getAttribute('href') ?? '',
      ]),
    );
    for (const level of everyLevel.filter((entry) => entry.pages)) {
      const href = lessonGameLink(level.id, suggestedGame(level.id)).join('/');
      expect(links.get(level.id)?.startsWith(href), level.id).toBe(true);
    }
  }, 20_000);
  it('sorts every game into topics, one tab each, opening the topic a child is on', async () => {
    const h = await openRoute('/games');
    const page = h.routeNativeElement!;
    const tabs = (game: string) => [
      ...page.querySelectorAll<HTMLButtonElement>(`#${game} [role="tab"]`),
    ];
    const i = TestBed.inject(LocaleService);
    expect(
      tabs('friends-of-ten').map((tab) => tab.querySelector('.topic-name')?.textContent),
    ).toEqual(
      [
        'castleWaveTopic',
        'castleNumbers',
        'castleAdding',
        'castleTakeAway',
        'castleTimes',
        'castleBigTimes',
        'castleSharing',
        'castleMixed',
      ].map((key) => i.t(key as never)),
    );
    expect(tabs('friends-of-ten')[0]!.querySelector('.topic-meta')?.textContent?.trim()).toBe(
      i.t('topicLevel'),
    );
    expect(tabs('compare-crocodile')).toHaveLength(6);
    expect(tabs('number-walls')).toHaveLength(3);
    expect(tabs('unicorn-race')).toHaveLength(5);
    for (const game of ['friends-of-ten', 'compare-crocodile', 'number-walls', 'unicorn-race']) {
      const selected = tabs(game).filter((tab) => tab.getAttribute('aria-selected') === 'true');
      expect(selected, game).toHaveLength(1);
      expect(selected[0]!.tabIndex).toBe(0);
      const panels = [...page.querySelectorAll(`#${game} [role="tabpanel"]`)];
      expect(panels.filter((panel) => !panel.hasAttribute('hidden'))).toHaveLength(1);
      // Hidden topics stay findable with find-in-page.
      expect(panels.filter((panel) => panel.getAttribute('hidden') === 'until-found')).toHaveLength(
        panels.length - 1,
      );
    }
    // A new player starts on the first topic of every game.
    expect(tabs('compare-crocodile')[0]!.getAttribute('aria-selected')).toBe('true');
    // Tapping a topic shows its levels; arrow keys walk the topics.
    tabs('compare-crocodile')[3]!.click();
    h.detectChanges();
    const visible = () => page.querySelector('#compare-crocodile [role="tabpanel"]:not([hidden])')!;
    expect(visible().getAttribute('aria-labelledby')).toBe(tabs('compare-crocodile')[3]!.id);
    expect(visible().querySelector('#crocodile-7')).toBeTruthy();
    tabs('compare-crocodile')[3]!.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }),
    );
    h.detectChanges();
    expect(tabs('compare-crocodile')[4]!.getAttribute('aria-selected')).toBe('true');
    tabs('compare-crocodile')[5]!.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }),
    );
    h.detectChanges();
    expect(tabs('compare-crocodile')[0]!.getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(tabs('compare-crocodile')[0]);
    tabs('compare-crocodile')[0]!.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'End', bubbles: true }),
    );
    h.detectChanges();
    expect(tabs('compare-crocodile')[5]!.getAttribute('aria-selected')).toBe('true');
  });
  it('opens the game and the topic of a level a link points at', async () => {
    const h = await openRoute('/games#crocodile-7');
    const panel = h.routeNativeElement!.querySelector(
      '#compare-crocodile [role="tabpanel"]:not([hidden])',
    );
    expect(panel?.querySelector('#crocodile-7')).toBeTruthy();
    const open = () =>
      [...h.routeNativeElement!.querySelectorAll('.game.is-open')].map((game) => game.id);
    expect(open()).toEqual(['compare-crocodile']);
    await navigate(h, '/games#number-wall-9');
    expect(open()).toContain('number-walls');
    expect(
      h.routeNativeElement!.querySelector(
        '#number-walls [role="tabpanel"]:not([hidden]) #number-wall-9',
      ),
    ).toBeTruthy();
  });
  it('mixes a school-book chapter with the other games levels in book order', async () => {
    localStorage.setItem(
      'feenland.progress',
      JSON.stringify({ ...emptyProgress, completed: ['clock-2'], stars: { 'clock-2': 2 } }),
    );
    const h = await openRoute('/games#zr2-link-clock-2');
    // The school book has its own page; old hub links to its cards land there.
    expect(TestBed.inject(Router).url).toBe('/book#zr2-link-clock-2');
    const page = h.routeNativeElement!;
    const i = TestBed.inject(LocaleService);
    // The link opened chapter 6, where the clock tower's half hours sit among the lessons.
    const panel = page.querySelector('#zahlenreise-2 [role="tabpanel"]:not([hidden])')!;
    expect(panel.getAttribute('aria-labelledby')).toBe('zahlenreise-2-zrChapter6-tab');
    const card = panel.querySelector<HTMLAnchorElement>('#zr2-link-clock-2')!;
    expect(card.getAttribute('href')).toBe('/adventure/clock-2');
    expect(card.textContent).toContain(i.t('clockChapter'));
    expect(card.textContent).toContain(i.t('clock2'));
    expect(card.textContent).toContain(i.t('bookPages', { pages: '130' }));
    // Its stars are the clock level's own, and it never takes the recommendation.
    expect(card.querySelector('.stars')?.getAttribute('aria-label')).toBe(i.t('starsOf', { n: 2 }));
    expect(card.classList.contains('recommended')).toBe(false);
    // One list, no split: lessons and linked levels follow the book's pages.
    expect(panel.querySelectorAll('ol')).toHaveLength(1);
    const ids = [...panel.querySelectorAll('ol a')].map((link) => link.id);
    expect(ids.indexOf('zr2-link-clock-1')).toBeLessThan(ids.indexOf('zr2-129-1'));
    expect(ids.indexOf('zr2-129-1')).toBeLessThan(ids.indexOf('zr2-link-clock-2'));
    // A lesson follows its practice levels, mixing them all.
    expect(ids.indexOf('zr2-link-clock-4')).toBeLessThan(ids.indexOf('zr2-129-4'));
    expect(ids.indexOf('zr2-129-4')).toBeLessThan(ids.indexOf('zr2-129'));
    const tab = page.querySelector('#zahlenreise-2-zrChapter6-tab .topic-meta')!;
    expect(tab.textContent).toContain(i.t('topicLevels', { n: ids.length }));
    // A wall level links into the walls with its level.
    expect(page.querySelector('#zr2-link-number-wall-5')?.getAttribute('href')).toBe(
      '/adventure/number-wall?level=5',
    );
    // The game's own card keeps its id, so old links still land in the clock tower.
    await navigate(h, '/games#clock-2');
    expect(
      h.routeNativeElement!.querySelector('#clock-tower [role="tabpanel"]:not([hidden]) #clock-2'),
    ).toBeTruthy();
  });
  it('is one closed row per game, world by world, whose levels open on a tap', async () => {
    localStorage.setItem(
      'feenland.progress',
      JSON.stringify({
        ...emptyProgress,
        completed: ['crocodile-1'],
        stars: { 'crocodile-1': 2 },
      }),
    );
    const h = await openRoute('/games');
    const page = h.routeNativeElement!;
    const shown = worlds.filter((world) => world.id !== 'school');
    expect([...page.querySelectorAll('h2')].map((title) => title.id)).toEqual(
      shown.map((world) => world.id),
    );
    const rows = [...page.querySelectorAll<HTMLButtonElement>('.game-row')];
    expect(rows).toHaveLength(shown.flatMap((world) => world.chapters).length);
    expect(rows.every((row) => row.getAttribute('aria-expanded') === 'false')).toBe(true);
    const row = page.querySelector<HTMLButtonElement>('#compare-crocodile .game-row')!;
    expect(row.textContent).toContain('20 levels');
    expect(row.textContent).toContain('2 of 60 stars');
    const levels = page.querySelector(`#${row.getAttribute('aria-controls')}`)!;
    // Closed levels stay findable with find-in-page, which opens them.
    expect(levels.getAttribute('hidden')).toBe('until-found');
    levels.dispatchEvent(new Event('beforematch'));
    h.detectChanges();
    expect(levels.hasAttribute('hidden')).toBe(false);
    expect(row.getAttribute('aria-expanded')).toBe('true');
    row.click();
    h.detectChanges();
    expect(levels.getAttribute('hidden')).toBe('until-found');
    // Opening a second game leaves the first one alone.
    row.click();
    page.querySelector<HTMLButtonElement>('#clock-tower .game-row')!.click();
    h.detectChanges();
    expect(page.querySelectorAll('.game.is-open')).toHaveLength(2);
  });
  it('opens any level directly, in any order, without recording progress', async () => {
    const h = await openRoute('/adventure/crocodile-6');
    const router = TestBed.inject(Router);
    expect(router.url).toBe('/adventure/crocodile-6');
    await navigate(h, '/adventure/practice-30-9');
    expect(router.url).toBe('/adventure/practice-30-9');
    await navigate(h, '/adventure/number-wall?level=4');
    expect(router.url).toBe('/adventure/number-wall?level=4');
    // Level 4 (two missing bricks) is seventh in the list, easiest first: its start screen opens.
    expect(
      h.routeNativeElement?.querySelector('.ui-level[aria-pressed="true"]')?.textContent?.trim(),
    ).toBe('7');
    expect(TestBed.inject(ProgressService).progress()).toEqual(emptyProgress);
    // Compiles three games on the way, which takes long on a busy machine.
  }, 30_000);
  it('sends old world and chapter links to the matching games-hub section', async () => {
    const h = await openRoute('/worlds');
    const router = TestBed.inject(Router);
    expect(router.url).toBe('/games');
    await navigate(h, '/worlds/numbers');
    expect(router.url).toBe('/games#numbers');
    await navigate(h, '/worlds/numbers/chapters/compare-crocodile');
    expect(router.url).toBe('/games#compare-crocodile');
    expect(h.routeNativeElement?.querySelector('#compare-crocodile h3 [id]')?.textContent).toBe(
      TestBed.inject(LocaleService).t('crocodileChapter'),
    );
  });
  it('shows earned stars and mastery, and recommends the next unplayed level', async () => {
    localStorage.setItem(
      'feenland.progress',
      JSON.stringify({
        ...emptyProgress,
        completed: ['crocodile-1', 'crocodile-2'],
        mastered: ['crocodile-1'],
        stars: { 'crocodile-1': 3, 'crocodile-2': 1 },
      }),
    );
    const h = await openRoute('/games');
    const page = h.routeNativeElement!;
    const i = TestBed.inject(LocaleService);
    expect(page.querySelector('#crocodile-1 .stars')?.getAttribute('aria-label')).toBe(
      i.t('starsOf', { n: 3 }),
    );
    expect(page.querySelector('#crocodile-1')?.classList.contains('mastered')).toBe(true);
    expect(page.querySelector('#crocodile-1')?.textContent).toContain(i.t('masteryEarned'));
    expect(page.querySelector('#crocodile-2')?.textContent).toContain(i.t('completedLabel'));
    expect(page.querySelector('#crocodile-3 .stars')?.getAttribute('aria-label')).toBe(
      i.t('starsOf', { n: 0 }),
    );
    // Every level stays a link, played or not.
    expect(page.querySelectorAll('#compare-crocodile a.level-card').length).toBe(
      worlds[0].chapters[1].levels.length,
    );
  });
  it('grows with the catalog without template changes', async () => {
    // Home shows the games played last, so the new game has been played here.
    localStorage.setItem(
      'feenland.play-log.v1',
      JSON.stringify({ version: 1, rounds: [['new-level', 100, 60, 8, 0, 3]] }),
    );
    const numbers = worlds[0];
    TestBed.overrideProvider(WORLD_CATALOG, {
      useValue: [
        {
          ...numbers,
          chapters: [
            ...numbers.chapters,
            {
              id: 'new-game',
              title: 'numberWalls' as const,
              description: 'numberWallDescription' as const,
              emblem: '🧪',
              levels: [{ ...numbers.chapters[1].levels[0], id: 'new-level', format: 'other' }],
            },
          ],
        },
      ],
    });
    const h = await openRoute('/games');
    expect(h.routeNativeElement?.querySelector('section#new-game')).toBeTruthy();
    expect(
      h.routeNativeElement?.querySelector('a#new-level[href="/adventure/new-level"]'),
    ).toBeTruthy();
    await navigate(h, '/');
    expect(h.routeNativeElement?.querySelector('[data-game="new-game"]')).toBeTruthy();
  });
});
