import { describe, expect, it } from 'vite-plus/test';
import { locales } from '../messages';
import {
  canMix,
  chooseFavorite,
  dragonById,
  DRAGONS,
  freshHatchery,
  Hatchery,
  hatchMix,
  layMix,
  mixDragon,
  mixNeeded,
  mixReady,
  parseHatchery,
  TOTAL_MIXES,
  warm,
  wear,
} from './dragons';
import { mixedName } from './mixed-names';

const first = () => 0;
const everyone = DRAGONS.map((dragon) => dragon.id);
const complete = (more: Partial<Hatchery> = {}): Hatchery => ({
  ...freshHatchery(first),
  hatched: everyone,
  hatches: 12,
  favorite: 'fern',
  raising: 'fern',
  ...more,
});
const again = (state: Hatchery) => parseHatchery(JSON.parse(JSON.stringify(state)), first);
const pairs = DRAGONS.flatMap((body) =>
  DRAGONS.filter((wings) => canMix(body, wings)).map((wings) => mixDragon(body, wings)),
);

describe('mixed dragons', () => {
  it('makes a dragon of its own from every two different kinds, in both orders', () => {
    expect(pairs).toHaveLength(TOTAL_MIXES);
    expect(new Set(pairs.map((dragon) => dragon.id)).size).toBe(TOTAL_MIXES);
    for (const dragon of pairs) expect(dragonById(dragon.id)).toEqual(dragon);
    const emberpuff = dragonById('mix:ember+puff')!;
    expect(emberpuff.body).toBe(dragonById('ember')!.body);
    expect(emberpuff.wing).toBe(dragonById('puff')!.wing);
  });

  it.each(['mix:ember+ember', 'mix:ember+ember-starlight', 'mix:ember', 'mix:ember+dodo', 'mix:'])(
    'knows no dragon called %s',
    (id) => expect(dragonById(id)).toBeUndefined(),
  );

  it.each(locales)('has a different name for every one of them in %s', (locale) => {
    const names = pairs.map((dragon) => mixedName(locale, dragon.mix!));
    expect(new Set(names).size).toBe(TOTAL_MIXES);
  });

  it('lays one egg at a time, once the book is complete', () => {
    const young = { ...freshHatchery(first), hatched: ['ember', 'puff'] };
    expect(layMix(young, 'ember', 'puff')).toBe(young);
    const laid = layMix(complete(), 'ember', 'puff');
    expect(laid.nest).toEqual({ id: 'mix:ember+puff', warmth: 0 });
    expect(layMix(laid, 'fern', 'puff')).toBe(laid);
    expect(layMix(complete(), 'ember', 'ember-starlight').nest).toBeNull();
    const known = complete({ mixes: ['mix:ember+puff'] });
    expect(layMix(known, 'ember', 'puff')).toBe(known);
    expect(layMix(known, 'puff', 'ember').nest).not.toBeNull();
  });

  it('warms the mixed egg first and passes on what it does not need', () => {
    const laid = layMix(complete({ growth: 10 }), 'ember', 'puff');
    const warmer = warm(laid, 15);
    expect(warmer.nest!.warmth).toBe(15);
    expect(warmer.growth).toBe(10);
    expect(mixReady(warmer)).toBe(false);
    const ready = warm(warmer, 15);
    expect(ready.nest!.warmth).toBe(20);
    expect(mixReady(ready)).toBe(true);
    expect(ready.growth).toBe(20);
    // It can wait as long as it likes: every point still helps somebody.
    expect(warm(ready, 5).growth).toBe(25);
  });

  it('hatches into the collection without touching the book', () => {
    expect(hatchMix(layMix(complete(), 'ember', 'puff'))).toBeUndefined();
    const { state, dragon } = hatchMix(warm(layMix(complete(), 'ember', 'puff'), 20))!;
    expect(dragon.id).toBe('mix:ember+puff');
    expect(state.mixes).toEqual(['mix:ember+puff']);
    expect(state.nest).toBeNull();
    expect(state.hatched).toEqual(everyone);
    expect(state.hatches).toBe(12);
    expect([0, 1, 2, 3, 40].map(mixNeeded)).toEqual([20, 30, 40, 50, 50]);
  });

  it('lets a mixed dragon be the favourite and dress up, and keeps all of it in the save', () => {
    let state = complete({ mixes: ['mix:ember+puff'], treasures: ['crown'] });
    state = wear(chooseFavorite(state, 'mix:ember+puff'), 'mix:ember+puff', 'crown');
    state = warm(layMix(state, 'puff', 'fern-starlight'), 7);
    expect(state.favorite).toBe('mix:ember+puff');
    expect(state.outfits['mix:ember+puff']).toEqual({ head: 'crown' });
    expect(again(state)).toEqual(state);
  });

  it('drops what cannot be from a damaged save', () => {
    const saved = {
      ...complete(),
      mixes: ['mix:ember+puff', 'mix:ember+puff', 'ember', 'mix:ember+ember', 4],
      nest: { id: 'mix:ember+puff', warmth: 9 },
    };
    const restored = parseHatchery(saved, first);
    expect(restored.mixes).toEqual(['mix:ember+puff']);
    expect(restored.nest).toBeNull();
    const nest = { id: 'mix:fern+puff', warmth: 999 };
    expect(parseHatchery({ ...saved, nest }, first).nest).toEqual({ ...nest, warmth: 30 });
    const unfinished = parseHatchery({ ...saved, hatched: ['ember'], nest }, first);
    expect(unfinished.mixes).toEqual([]);
    expect(unfinished.nest).toBeNull();
  });
});
