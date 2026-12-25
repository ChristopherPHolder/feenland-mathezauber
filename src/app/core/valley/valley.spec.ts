import { describe, expect, it } from 'vite-plus/test';
import { isThing, landOf, LANDS, PATCHES, priceOf, ThingId } from './lands';
import {
  canPlant,
  earnSeeds,
  freshValley,
  movePlant,
  parseValley,
  patchesOf,
  plant,
  putAway,
  START_GIFT,
  startValley,
  Valley,
  welcome,
  wishes,
} from './valley';

const rich = (seeds = 999): Valley => ({ ...freshValley, started: true, seeds });
const planted = (things: readonly ThingId[], from = rich()) =>
  things.reduce((valley, thing, patch) => plant(valley, 'meadow', patch, thing), from);

describe('the lands of the valley', () => {
  it.each(LANDS)('$id has things for every wish, and room for a golden friend’s too', (land) => {
    const things = land.things.map(({ id }) => id as string);
    expect(new Set(things).size).toBe(things.length);
    for (const { likes } of land.creatures) {
      for (const thing of likes) expect(things).toContain(thing);
      expect(new Set(likes).size).toBe(likes.length);
      expect(likes.length * 2).toBeLessThanOrEqual(PATCHES);
    }
    // Nothing is only for show: somebody likes every thing.
    const liked = new Set<string>(land.creatures.flatMap(({ likes }) => likes));
    expect([...liked].sort()).toEqual([...things].sort());
  });

  it('has a different id for every thing and creature', () => {
    const ids = LANDS.flatMap((land) => [...land.things, ...land.creatures].map(({ id }) => id));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('gives enough seeds at the start for the first friend', () => {
    const first = landOf('meadow').creatures[0]!;
    const price = first.likes.reduce((sum, id) => sum + (isThing(id) ? priceOf(id) : 99), 0);
    expect(price).toBeLessThanOrEqual(START_GIFT);
  });
});

describe('star seeds', () => {
  it('come once as a gift, a little more for earlier stars, then one for each new star', () => {
    expect(startValley(freshValley, 0).seeds).toBe(5);
    expect(startValley(freshValley, 7).seeds).toBe(12);
    const started = startValley(freshValley, 148);
    expect(started.seeds).toBe(20);
    expect(startValley(started, 200)).toBe(started);
    expect(earnSeeds(started, 3, 148).seeds).toBe(23);
    // The first star may come before the first visit.
    expect(earnSeeds(freshValley, 2, 0).seeds).toBe(7);
  });
});

describe('planting', () => {
  it('costs seeds the first time and nothing out of the box', () => {
    const valley = plant(rich(6), 'meadow', 3, 'pond');
    expect(patchesOf(valley, 'meadow')[3]).toBe('pond');
    expect(valley.seeds).toBe(1);
    expect(canPlant(valley, 'pond')).toBe(false);
    expect(plant(valley, 'meadow', 4, 'pond')).toBe(valley);
    const away = putAway(valley, 'meadow', 3);
    expect(away.box.pond).toBe(1);
    expect(canPlant(away, 'pond')).toBe(true);
    const again = plant(away, 'meadow', 0, 'pond');
    expect(again.seeds).toBe(1);
    expect(again.box.pond).toBe(0);
  });

  it('never plants on a taken patch or outside the land', () => {
    const valley = planted(['pond']);
    expect(plant(valley, 'meadow', 0, 'log')).toBe(valley);
    expect(plant(valley, 'meadow', PATCHES, 'log')).toBe(valley);
    expect(putAway(valley, 'meadow', 5)).toBe(valley);
  });

  it('moves a thing, and two things swap places', () => {
    const valley = planted(['pond', 'log']);
    expect(patchesOf(movePlant(valley, 'meadow', 0, 5), 'meadow').indexOf('pond')).toBe(5);
    expect(patchesOf(movePlant(valley, 'meadow', 0, 1), 'meadow').slice(0, 2)).toEqual([
      'log',
      'pond',
    ]);
    expect(movePlant(valley, 'meadow', 7, 1)).toBe(valley);
  });
});

describe('friends', () => {
  it('wait once everything they like stands there, and stay when it is put away', () => {
    let valley = planted(['flowers']);
    expect(wishes(valley, 'meadow')[0]).toMatchObject({
      friend: 'bunny',
      waiting: false,
      needs: [
        { thing: 'flowers', met: true },
        { thing: 'berries', met: false },
      ],
    });
    expect(welcome(valley, 'meadow', 'bunny')).toBe(valley);
    valley = plant(valley, 'meadow', 1, 'berries');
    expect(wishes(valley, 'meadow').filter((wish) => wish.waiting)).toHaveLength(1);
    valley = welcome(valley, 'meadow', 'bunny');
    expect(valley.friends).toEqual(['bunny']);
    valley = putAway(valley, 'meadow', 0);
    expect(valley.friends).toEqual(['bunny']);
  });

  it('bring a golden twin for two of everything', () => {
    let valley = welcome(planted(['flowers', 'berries']), 'meadow', 'bunny');
    const golden = () => wishes(valley, 'meadow').find((wish) => wish.friend === 'bunny-gold')!;
    expect(golden().needs.map((need) => need.met)).toEqual([true, false, true, false]);
    // New friends come before golden ones in the list.
    expect(wishes(valley, 'meadow').at(-1)!.friend).toBe('bunny-gold');
    valley = plant(plant(valley, 'meadow', 2, 'flowers'), 'meadow', 3, 'berries');
    expect(golden().waiting).toBe(true);
    valley = welcome(valley, 'meadow', 'bunny-gold');
    expect(valley.friends).toEqual(['bunny', 'bunny-gold']);
    expect(wishes(valley, 'meadow').some((wish) => wish.creature === 'bunny')).toBe(false);
  });
});

describe('the save', () => {
  it('comes back as it was', () => {
    let valley = welcome(planted(['flowers', 'berries', 'pond']), 'meadow', 'bunny');
    valley = putAway(valley, 'meadow', 2);
    expect(parseValley(JSON.parse(JSON.stringify(valley)))).toEqual(valley);
  });

  it('starts fresh from nothing and drops what cannot be', () => {
    expect(parseValley(null)).toBe(freshValley);
    expect(parseValley({ version: 9 })).toBe(freshValley);
    const damaged = parseValley({
      version: 1,
      started: true,
      seeds: -4,
      lands: { meadow: ['pond', 'castle', 7], moon: ['pond'] },
      box: { pond: 2, castle: 3, log: 'x' },
      friends: ['bunny', 'bunny', 'dodo', 'bear-gold'],
    });
    expect(damaged.seeds).toBe(0);
    expect(patchesOf(damaged, 'meadow')).toEqual(['pond', ...Array(9).fill(null)]);
    expect(Object.keys(damaged.lands)).toEqual(['meadow']);
    expect(damaged.box).toEqual({ pond: 2 });
    expect(damaged.friends).toEqual(['bunny', 'bear-gold']);
  });
});
