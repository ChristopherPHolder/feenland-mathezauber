import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vite-plus/test';
import { WORLD_CATALOG, type World } from '../../core/catalog';
import { GAME_COLLECTIONS, goalFor } from '../../core/collections';
import { nearlyFull, type Shelf, Treasures } from './treasures';

const catalog = [
  {
    id: 'tens',
    title: 'tensWorld',
    chapters: ['lantern-lake', 'gondola', 'hundred-garden', 'bakery'].map((id) => ({
      id,
      title: 'lakeChapter',
      emblem: '🏮',
      levels: [{ id: `${id}-1` }, { id: `${id}-2` }],
    })),
  },
] as unknown as readonly World[];

async function page(have: Readonly<Record<string, number>>) {
  const counts = signal(have);
  TestBed.configureTestingModule({
    imports: [Treasures],
    providers: [
      provideRouter([]),
      { provide: WORLD_CATALOG, useValue: catalog },
      {
        provide: GAME_COLLECTIONS,
        useValue: () =>
          Promise.resolve(() =>
            (
              [
                ['lantern-lake', 33],
                ['gondola', 12],
                ['hundred-garden', null],
                ['bakery', 100],
              ] as const
            ).map(([game, total]) => ({ game, total, have: () => counts()[game] ?? 0 })),
          ),
      },
    ],
  });
  const fixture = TestBed.createComponent(Treasures);
  fixture.detectChanges();
  const element = fixture.nativeElement as HTMLElement;
  const waiting = !!element.querySelector('app-route-loader');
  await fixture.whenStable();
  fixture.detectChanges();
  const all = (selector: string) =>
    [...element.querySelectorAll(selector)].map((one) => one.textContent!.trim());
  return { element, waiting, all };
}

describe('My treasures', () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('feenland.locale', 'en');
  });

  it('shows the loader until the collections are there', async () => {
    const { waiting, element } = await page({});
    expect(waiting).toBe(true);
    expect(element.querySelector('app-route-loader')).toBeNull();
  });

  it('invites a new player instead of counting zeros', async () => {
    const { all, element } = await page({});
    expect(all('header p')).toEqual(['Every game has something to collect. Where do you start?']);
    expect(all('.count')).toEqual(['33 to find', '12 to find', '10 to find', '100 to find']);
    expect(element.querySelector('.nearly')).toBeNull();
  });

  it('counts, fills the rings and puts the nearly full ones on top', async () => {
    const { all, element } = await page({ 'lantern-lake': 30, gondola: 12, 'hundred-garden': 37 });
    expect(all('header p')).toEqual(['You have found 79 treasures.']);
    expect(all('.count')).toEqual(['30 of 33', 'Full!', '37', '100 to find']);
    expect(all('.nearly .copy strong')).toEqual(['Only 3 more!']);
    expect(element.querySelectorAll('.cabinet app-medallion.is-full').length).toBe(1);
    const first = element.querySelector('.cabinet a')!;
    expect([...first.querySelectorAll('span')].map((one) => one.textContent)).toEqual([
      'Lights you have won',
      '30 of 33',
      'The Lantern Lake',
    ]);
    expect(first.getAttribute('href')).toBe('/adventure/lantern-lake-1');
  });

  it('calls a collection nearly full only when the last few are missing', () => {
    const shelf = (game: string, have: number, total: number | null) =>
      ({
        game,
        have,
        left: total === null ? null : total - have,
        share: have / goalFor(total, have),
      }) as Shelf;
    const picked = nearlyFull([
      shelf('far', 10, 40),
      shelf('start', 0, 3),
      shelf('small', 3, 5),
      shelf('full', 7, 7),
      shelf('jar', 9, null),
      shelf('big', 90, 100),
      shelf('one', 11, 12),
      shelf('two', 38, 40),
    ]);
    // The fewest missing first; three at most.
    expect(picked.map(({ game }) => game)).toEqual(['one', 'two', 'small']);
  });

  it('starts another jar when one is full', () => {
    expect([0, 9, 10, 99, 1000, 2500].map((have) => goalFor(null, have))).toEqual([
      10, 10, 25, 100, 2000, 3000,
    ]);
    expect(goalFor(12, 12)).toBe(12);
  });
});
