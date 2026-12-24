import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, type Routes } from '@angular/router';
import { routes } from '../app.routes';
import { PagePreload, REST_MS } from './page-preload';

const clock = vi.fn(async () => ({}));
const games = vi.fn(async () => ({}));

@Component({ template: '' })
class ClockShell {
  static readonly load = clock;
}
@Component({ template: '' })
class GamesShell {
  static readonly load = games;
}

const pages: Routes = [
  {
    path: '',
    children: [
      { path: 'games', component: GamesShell },
      {
        matcher: (segments) =>
          segments[1]?.path.startsWith('clock-') ? { consumed: segments } : null,
        component: ClockShell,
      },
      { path: '**', redirectTo: '' },
    ],
  },
];

function setUp() {
  TestBed.configureTestingModule({ providers: [provideRouter(pages)] });
  return TestBed.inject(PagePreload);
}

describe('PagePreload', () => {
  beforeEach(() => {
    clock.mockClear();
    games.mockClear();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    document.body.replaceChildren();
  });

  it('fetches the page of a path once, however its route is matched', () => {
    const preload = setUp();
    preload.fetch('/adventure/clock-3');
    preload.fetch('/adventure/clock-4');
    preload.fetch('/games');
    preload.fetch('/nowhere');
    expect(clock).toHaveBeenCalledTimes(1);
    expect(games).toHaveBeenCalledTimes(1);
  });

  it('fetches the page behind a link as a finger comes near it', () => {
    setUp().start();
    const link = document.createElement('a');
    link.href = '/adventure/clock-1';
    link.innerHTML = '<span>Play</span>';
    document.body.append(link);
    link.firstElementChild!.dispatchEvent(new Event('pointerover', { bubbles: true }));
    expect(clock).toHaveBeenCalledTimes(1);
  });

  it('asks again after a page that could not be fetched', async () => {
    const preload = setUp();
    clock.mockRejectedValueOnce(new Error('offline'));
    preload.fetch('/adventure/clock-1');
    await new Promise((settle) => setTimeout(settle));
    preload.fetch('/adventure/clock-1');
    expect(clock).toHaveBeenCalledTimes(2);
  });

  it('skips a pick the child steps past', () => {
    vi.useFakeTimers();
    const preload = setUp();
    preload.soon('/adventure/clock-1')();
    preload.soon('/games');
    vi.advanceTimersByTime(REST_MS);
    expect(clock).not.toHaveBeenCalled();
    expect(games).toHaveBeenCalledTimes(1);
  });

  it('fetches nothing without internet', () => {
    const preload = setUp();
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    preload.fetch('/games');
    expect(games).not.toHaveBeenCalled();
  });

  it('knows the page of every route of the app', () => {
    const shells = (list: Routes): unknown[] =>
      list.flatMap((route) => [
        ...(route.component ? [route] : []),
        ...shells(route.children ?? []),
      ]);
    const without = (shells(routes) as Routes)
      .filter((route) => !('load' in route.component!))
      .map((route) => route.path);
    // The lesson page is small and comes with the app itself.
    expect(without).toEqual(['lesson/:id']);
  });
});
