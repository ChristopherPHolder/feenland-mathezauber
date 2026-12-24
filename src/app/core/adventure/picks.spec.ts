import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vite-plus/test';
import { worlds } from '../../game-catalog';
import { changePicks, parsePicks, PICKS_KEY } from '../accounts/practice-picks';
import { SavesSync } from '../accounts/saves-sync';
import { WORLD_CATALOG } from '../catalog';
import { AdventureStore } from './adventure-store';
import { pickSources } from './pickable-levels';
import { Picks } from './picks';
import { placePicks, type PlannedStop } from './plan-adventure';

const DAY = 24 * 3600_000;
const save = (at: number, ...levels: string[]) =>
  JSON.stringify({ version: 1, picks: levels.map((level) => ({ level, by: 'g1', at })) });

describe('Picks', () => {
  const arrived = signal<string | null | undefined>(undefined);
  const now = new Date();
  const start = () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        { provide: WORLD_CATALOG, useValue: worlds },
        { provide: SavesSync, useValue: { arrived: () => arrived() } },
      ],
    });
  };
  beforeEach(() => {
    localStorage.clear();
    arrived.set(undefined);
    start();
  });

  it('knows this week’s picks and forgets them after seven days', () => {
    localStorage.setItem(PICKS_KEY, save(now.getTime() - 6 * DAY, 'clock-2', 'zr2-31', 'gone-1'));
    const picks = TestBed.inject(Picks);
    expect(picks.open(now)).toEqual(['clock-2', 'zr2-31']);
    expect(picks.active(new Date(now.getTime() + 2 * DAY))).toEqual([]);
  });

  it('is done with a pick once it was played, also after a restart, until it is picked again', () => {
    localStorage.setItem(PICKS_KEY, save(now.getTime() - DAY, 'clock-2', 'mine-1'));
    TestBed.inject(Picks).finish('clock-2', now);
    TestBed.inject(Picks).finish('clock-3', now);
    start();
    expect(TestBed.inject(Picks).open(now)).toEqual(['mine-1']);
    arrived.set(save(now.getTime() + 1, 'clock-2'));
    expect(TestBed.inject(Picks).open(new Date(now.getTime() + 5))).toEqual(['clock-2']);
  });

  it('puts picks that arrive during the visit on today’s trail, and never on its first stop', () => {
    const store = TestBed.inject(AdventureStore);
    store.open(now);
    const [first] = store.stops();
    arrived.set(save(now.getTime() - 1000, 'zr2-31', 'zr2-42', 'mine-1'));
    TestBed.tick();
    const stops = store.stops();
    expect(stops).toHaveLength(3);
    expect(stops[0]).toEqual(first);
    expect(stops.slice(1).map((stop) => stop.kind)).toEqual(['picked', 'picked']);
    expect(stops.map((stop) => stop.levelId)).toContain('mine-1');
    expect(store.morePicks()).toHaveLength(1);
    // The same stops for the rest of the day.
    store.open(now);
    expect(store.stops()).toEqual(stops);
  });

  it('leaves a stop alone that was played already', () => {
    const store = TestBed.inject(AdventureStore);
    store.open(now);
    const [, second] = store.stops();
    store.finish(second!.levelId);
    arrived.set(save(now.getTime() - 1000, 'zr2-31', 'zr2-42'));
    TestBed.tick();
    expect(store.stops()[1]).toMatchObject({ levelId: second!.levelId, done: true });
    expect(store.stops()[2]!.kind).toBe('picked');
  });
});

describe('placePicks', () => {
  const plan: PlannedStop[] = [
    { levelId: 'a1', kind: 'warmup' },
    { levelId: 'b1', kind: 'new' },
    { levelId: 'c1', kind: 'again' },
  ];
  const place = (...picks: string[]) =>
    placePicks(
      plan,
      picks,
      (id) => id[0],
      () => false,
      (stop) => stop,
    ).map((stop) => stop.levelId);

  it('prefers different games, and takes the same one when there is no other', () => {
    expect(place('d1', 'd2', 'e1')).toEqual(['a1', 'd1', 'e1']);
    expect(place('d1', 'd2')).toEqual(['a1', 'd1', 'd2']);
    expect(place('d1')).toEqual(['a1', 'd1', 'c1']);
    expect(place()).toEqual(['a1', 'b1', 'c1']);
  });

  it('does not repeat a pick that is a stop anyway', () => {
    expect(place('a1', 'c1')).toEqual(['a1', 'b1', 'c1']);
  });
});

describe('practice picks', () => {
  it('drops what is not a pick', () => {
    const good = { level: 'clock-1', by: 'g', at: 5 };
    expect(parsePicks({ version: 1, picks: [good, null, { level: 7 }, { level: '<b>' }] })).toEqual(
      [good],
    );
    for (const bad of [null, 'x', {}, { version: 2, picks: [good] }, { version: 1, picks: 'x' }])
      expect(parsePicks(bad)).toEqual([]);
  });

  it('changes one group’s picks and nobody else’s', () => {
    const before = [
      { level: 'a', by: 'home', at: 100 },
      { level: 'b', by: 'class', at: 100 },
      { level: 'c', by: 'class', at: 100 },
    ];
    expect(changePicks(before, 'class', ['c', 'd'], 200)).toEqual([
      before[0],
      before[2],
      { level: 'd', by: 'class', at: 200 },
    ]);
  });
});

describe('pickSources', () => {
  const sources = pickSources(worlds);

  it('offers every chapter of the book and every game that has levels to pick', () => {
    expect(sources.filter((source) => source.bookChapter)).toHaveLength(11);
    const games = sources.filter((source) => !source.bookChapter).map((source) => source.id);
    expect(games).toEqual(expect.arrayContaining(['clock-tower', 'bakery', 'pattern-weaver']));
    expect(games).not.toContain('zahlenreise-2');
  });

  it('names every level once per source, and the book by its pages', () => {
    for (const { levels, bookChapter } of sources) {
      const ids = levels.map((entry) => entry.level.id);
      expect(new Set(ids).size).toBe(ids.length);
      if (bookChapter) expect(levels.every((entry) => entry.pages)).toBe(true);
    }
  });
});
