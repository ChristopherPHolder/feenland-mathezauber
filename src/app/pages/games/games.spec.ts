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
    for (const chapter of worlds.flatMap((world) => world.chapters))
      expect(page.querySelector(`section#${chapter.id}`), chapter.id).toBeTruthy();
    // A school-book lesson links to the game its card suggests: /adventure/zr2-8, /lesson/zr2-9/duel.
    for (const level of everyLevel) {
      const href = level.pages
        ? lessonGameLink(level.id, suggestedGame(level.id)).join('/')
        : `/adventure/${level.id}`;
      expect(page.querySelector(`a#${level.id}[href^="${href}"]`), level.id).toBeTruthy();
    }
    // Eleven magic-wall levels link straight into the wall game.
    expect(
      page.querySelectorAll('#number-walls a[href^="/adventure/number-wall?level="]').length,
    ).toBe(11);
    expect(page.querySelector('[aria-label*="unlock" i], .locked')).toBeNull();
    expect(page.querySelector('.recommended')?.id).toBe('defend-fairy-castle');
    expect(TestBed.inject(ProgressService).progress().mastered).toEqual([]);
    // The first visit loads the hub cold and checks every level, which takes a while on CI.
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
    expect(tabs('compare-crocodile')).toHaveLength(5);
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
    tabs('compare-crocodile')[4]!.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }),
    );
    h.detectChanges();
    expect(tabs('compare-crocodile')[0]!.getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(tabs('compare-crocodile')[0]);
    tabs('compare-crocodile')[0]!.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'End', bubbles: true }),
    );
    h.detectChanges();
    expect(tabs('compare-crocodile')[4]!.getAttribute('aria-selected')).toBe('true');
  });
  it('opens the topic of a level a link points at', async () => {
    const h = await openRoute('/games#crocodile-7');
    const panel = h.routeNativeElement!.querySelector(
      '#compare-crocodile [role="tabpanel"]:not([hidden])',
    );
    expect(panel?.querySelector('#crocodile-7')).toBeTruthy();
    await navigate(h, '/games#number-wall-9');
    expect(
      h.routeNativeElement!.querySelector(
        '#number-walls [role="tabpanel"]:not([hidden]) #number-wall-9',
      ),
    ).toBeTruthy();
  });
  it('shows the games that practise a school-book chapter after its lessons', async () => {
    localStorage.setItem(
      'feenland.progress',
      JSON.stringify({ ...emptyProgress, completed: ['clock-2'], stars: { 'clock-2': 2 } }),
    );
    const h = await openRoute('/games#zr2-link-clock-2');
    const page = h.routeNativeElement!;
    const i = TestBed.inject(LocaleService);
    // The link opened chapter 6, where the clock tower's half hours follow the lessons.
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
    const list = card.closest('ol')!;
    expect(page.querySelector(`#${list.getAttribute('aria-labelledby')}`)?.textContent).toBe(
      i.t('bookOtherGames'),
    );
    // The lessons come first, and the tab still counts only the lessons.
    expect(panel.querySelector('ol a')?.id).toBe('zr2-117');
    const tab = page.querySelector('#zahlenreise-2-zrChapter6-tab .topic-meta')!;
    expect(tab.textContent).toContain(
      i.t('topicLevels', { n: panel.querySelectorAll('ol:first-of-type a').length }),
    );
    // A wall level links into the walls with its level.
    expect(page.querySelector('#zr2-link-number-wall-5')?.getAttribute('href')).toBe(
      '/adventure/number-wall?level=5',
    );
    // The game's own card keeps its id, so old links still land in the clock tower.
    await navigate(h, '/games#clock-2');
    expect(
      page.querySelector('#clock-tower [role="tabpanel"]:not([hidden]) #clock-2'),
    ).toBeTruthy();
  });
  it('offers a chip per game that jumps to its section', async () => {
    const h = await openRoute('/games');
    const page = h.routeNativeElement!;
    const chips = [...page.querySelectorAll<HTMLAnchorElement>('nav.game-jump a')];
    // The school book leads the hub; the games follow in catalog order.
    const chapters = [...worlds]
      .sort((a, b) => Number(b.id === 'school') - Number(a.id === 'school'))
      .flatMap((world) => world.chapters);
    expect(chips.map((chip) => chip.getAttribute('href'))).toEqual(
      chapters.map((chapter) => `/games#${chapter.id}`),
    );
  });
  it('opens any level directly, in any order, without recording progress', async () => {
    const h = await openRoute('/adventure/crocodile-6');
    const router = TestBed.inject(Router);
    expect(router.url).toBe('/adventure/crocodile-6');
    await navigate(h, '/adventure/practice-30-9');
    expect(router.url).toBe('/adventure/practice-30-9');
    await navigate(h, '/adventure/number-wall?level=4');
    expect(router.url).toBe('/adventure/number-wall?level=4');
    // Level 4 (two missing bricks) is seventh in the list, easiest first.
    expect(h.routeNativeElement?.querySelector('.level-tag')?.textContent).toContain('Level 7');
    expect(TestBed.inject(ProgressService).progress()).toEqual(emptyProgress);
  });
  it('sends old world and chapter links to the matching games-hub section', async () => {
    const h = await openRoute('/worlds');
    const router = TestBed.inject(Router);
    expect(router.url).toBe('/games');
    await navigate(h, '/worlds/numbers');
    expect(router.url).toBe('/games#numbers');
    await navigate(h, '/worlds/numbers/chapters/compare-crocodile');
    expect(router.url).toBe('/games#compare-crocodile');
    expect(h.routeNativeElement?.querySelector('#compare-crocodile h2')?.textContent).toBe(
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
