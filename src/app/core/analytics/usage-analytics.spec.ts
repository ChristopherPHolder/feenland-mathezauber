import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { findLevel } from '../catalog';
import { CompletionService } from '../completion';
import { LocaleService } from '../locale';
import { PlaytestStore } from '../playtest-store';
import { worlds } from '../../game-catalog';
import { errorDetail, levelPage, USAGE_TRANSPORT, UsageAnalytics } from './usage-analytics';
import type { UsageBatch } from './usage-events';

@Component({ template: '' })
class Blank {}

function setup() {
  localStorage.clear();
  const sent: UsageBatch[] = [];
  TestBed.configureTestingModule({
    providers: [
      provideRouter([
        { path: '', component: Blank },
        { path: 'games', component: Blank },
        { path: 'adventure/:id', component: Blank },
        { path: 'account/groups/:group/kids/:kid', component: Blank },
      ]),
      { provide: USAGE_TRANSPORT, useValue: (batch: UsageBatch) => sent.push(batch) },
    ],
  });
  let now = 0;
  vi.spyOn(window.performance, 'now').mockImplementation(() => now);
  const usage = TestBed.inject(UsageAnalytics);
  const router = TestBed.inject(Router);
  const events = () => {
    usage.flush();
    return sent.flatMap((batch) => batch.events);
  };
  return {
    usage,
    router,
    events,
    sent,
    wait: (seconds: number) => (now += seconds * 1000),
  };
}

const croc = findLevel(worlds, 'crocodile-1')!;

describe('Anonymous usage statistics', () => {
  afterEach(() => vi.restoreAllMocks());

  it('takes campaign labels only from the landing URL and ignores identifiers', () => {
    const { usage, events } = setup();
    const previous = location.href;
    try {
      history.replaceState(
        null,
        '',
        '/?utm_source=facebook&utm_medium=social&utm_campaign=homeschool_quest&utm_content=gameplay_video&utm_term=number+games&fbclid=secret',
      );
      usage.start();
      history.replaceState(null, '', '/games?utm_campaign=other');
      expect(events()[0]).toEqual({
        name: 'visit',
        page: '/',
        detail: undefined,
        count: 0,
        utm_source: 'facebook',
        utm_medium: 'social',
        utm_campaign: 'homeschool_quest',
        utm_content: 'gameplay_video',
        utm_term: 'number games',
      });
    } finally {
      history.replaceState(null, '', previous);
    }
  });

  it('sends a child page without the ids in its address', async () => {
    const { usage, router, events } = setup();
    usage.start();
    await router.navigateByUrl('/account/groups/0b6f4f3e-5d1a/kids/6a7d8c9e-0f12?from=home');
    expect(events().at(-1)).toMatchObject({ name: 'page', page: '/account/groups/id/kids/id' });
    expect(JSON.stringify(events())).not.toMatch(/0b6f4f3e|6a7d8c9e/);
  });

  it('finds the game and level a path plays', () => {
    expect(levelPage(worlds, '/adventure/crocodile-1')).toEqual({
      game: croc.chapter.id,
      level: 'crocodile-1',
    });
    expect(levelPage(worlds, '/lesson/zr2-31/race')).toEqual({ game: 'race', level: 'zr2-31' });
    expect(levelPage(worlds, '/games')).toBeUndefined();
  });

  it('sends nothing before the app starts it', () => {
    const { usage, events } = setup();
    usage.roundFinished('crocodile-1', 3, true);
    usage.error(new Error('boom'));
    expect(events()).toEqual([]);
  });

  it('records a visit, its pages and a finished level with its active time', async () => {
    const { usage, router, events, wait, sent } = setup();
    usage.start();
    await router.navigateByUrl('/adventure/crocodile-1');
    wait(30);
    usage.roundStarted();
    wait(45);
    TestBed.inject(CompletionService).finish({
      levelId: 'crocodile-1',
      completed: true,
      mastered: true,
      stars: 3,
    });
    await router.navigateByUrl('/games');
    expect(events()).toEqual([
      { name: 'visit', page: '/', detail: undefined, count: 0 },
      { name: 'page', page: '/adventure/crocodile-1' },
      { name: 'level_open', game: croc.chapter.id, level: 'crocodile-1' },
      {
        name: 'level_finish',
        game: croc.chapter.id,
        level: 'crocodile-1',
        stars: 3,
        count: 1,
        seconds: 45,
      },
      { name: 'page', page: '/games' },
    ]);
    expect(sent[0]).toMatchObject({ locale: 'en', device: 'desktop' });
    expect(sent[0].app).toMatch(/^[a-z0-9.-]{1,24}$/);
    expect(sent[0].visit).toMatch(/^[a-z0-9]{18}$/);
  });

  it('counts leaving mid-round as a quit, but not a quick peek or leaving after the result', async () => {
    const { usage, router, events, wait } = setup();
    usage.start();
    await router.navigateByUrl('/adventure/crocodile-1');
    wait(1);
    await router.navigateByUrl('/games');
    await router.navigateByUrl('/adventure/crocodile-1');
    wait(20);
    await router.navigateByUrl('/games');
    await router.navigateByUrl('/adventure/crocodile-1');
    usage.roundLost('lose');
    wait(60);
    await router.navigateByUrl('/');
    const levelEvents = events().filter((event) => event.name.startsWith('level_'));
    expect(levelEvents.map((event) => [event.name, event.seconds])).toEqual([
      ['level_open', undefined],
      ['level_open', undefined],
      ['level_quit', 20],
      ['level_open', undefined],
      ['level_lost', 0],
    ]);
  });

  it('counts a race that records its result and then loses as one loss', async () => {
    const { usage, router, events, wait } = setup();
    usage.start();
    await router.navigateByUrl('/adventure/crocodile-1');
    wait(70);
    usage.roundFinished('crocodile-1', 1, false);
    wait(0.3);
    usage.roundLost('lose');
    await router.navigateByUrl('/games');
    const outcomes = events().filter((event) => /^level_(finish|lost|quit)$/.test(event.name));
    expect(outcomes).toEqual([
      {
        name: 'level_lost',
        detail: 'lose',
        game: croc.chapter.id,
        level: 'crocodile-1',
        stars: 1,
        count: 0,
        seconds: 70,
      },
    ]);
  });

  it('keeps a finish when a later round is lost', async () => {
    const { usage, router, events, wait } = setup();
    usage.start();
    await router.navigateByUrl('/adventure/crocodile-1');
    usage.roundFinished('crocodile-1', 3, true);
    wait(5);
    usage.roundStarted();
    wait(40);
    usage.roundLost('time-up');
    const outcomes = events().filter((event) => /^level_(finish|lost)$/.test(event.name));
    expect(outcomes.map((event) => [event.name, event.seconds])).toEqual([
      ['level_finish', 0],
      ['level_lost', 40],
    ]);
  });

  it('only counts time while the page is visible', async () => {
    const { usage, router, events, wait } = setup();
    usage.start();
    await router.navigateByUrl('/adventure/crocodile-1');
    wait(10);
    const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    document.dispatchEvent(new Event('visibilitychange'));
    wait(600);
    visibility.mockReturnValue('visible');
    document.dispatchEvent(new Event('visibilitychange'));
    wait(5);
    await router.navigateByUrl('/games');
    expect(events().find((event) => event.name === 'level_quit')?.seconds).toBe(15);
  });

  it('reports switches flipped during the visit, not the saved choices', async () => {
    const { usage, events } = setup();
    usage.start();
    TestBed.inject(PlaytestStore).toggle('music');
    TestBed.tick();
    TestBed.inject(LocaleService).select('fr');
    TestBed.tick();
    expect(events().filter((event) => event.name === 'setting')).toEqual([
      { name: 'setting', detail: 'music:off' },
      { name: 'setting', detail: 'language:fr' },
    ]);
  });

  it('reports each error once, trimmed and without web addresses', () => {
    const { usage, events } = setup();
    usage.start();
    const error = new TypeError('Failed to fetch https://example.com/a.js?x=1\n  at thing');
    usage.error(error);
    usage.error(error);
    expect(events().filter((event) => event.name === 'error')).toEqual([
      { name: 'error', page: '/', detail: 'TypeError: Failed to fetch <url> at thing' },
    ]);
    expect(errorDetail('x'.repeat(500))).toHaveLength(120);
  });

  it('stops sending once a parent switches the statistics off, and remembers it', () => {
    const { usage, events } = setup();
    usage.start();
    usage.setSharing(false);
    usage.error(new Error('after'));
    expect(events()).toEqual([]);
    expect(localStorage.getItem('feenland.statistics-off')).toBe('true');
    expect(usage.sharing()).toBe(false);
  });

  it('switches itself off for good when the first page is opened with ?test', () => {
    const { usage, events } = setup();
    history.replaceState(null, '', '/games?test');
    try {
      usage.start();
      usage.error(new Error('checking'));
      expect(events()).toEqual([]);
      expect(usage.sharing()).toBe(false);
      expect(localStorage.getItem('feenland.statistics-off')).toBe('true');
    } finally {
      history.replaceState(null, '', '/');
    }
  });
});
