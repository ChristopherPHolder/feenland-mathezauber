import { describe, expect, it } from 'vite-plus/test';
import {
  chestsWaiting,
  DAY_DRAGONS,
  DRAGONS,
  evolve,
  freshHatchery,
  GRAND,
  growthTarget,
  hatch,
  Hatchery,
  openChest,
  outfitOf,
  parseHatchery,
  warm,
  warmthNeeded,
  wear,
} from './dragons';
import {
  CHEST_POINTS,
  dress,
  nextTreasure,
  POINT_CHESTS,
  treasureById,
  TREASURES,
} from './treasures';

const first = () => 0;

/** Hatches `count` dragons from a fresh start. */
function hatched(count: number): Hatchery {
  let state = freshHatchery(first);
  for (let i = 0; i < count; i++) state = hatch(warm(state, warmthNeeded(i)), first)!.state;
  return state;
}

/** Every dragon in its final form. */
function grand(): Hatchery {
  let state = hatched(DRAGONS.length);
  while (state.raising) state = evolve(warm(state, growthTarget(state)))!.state;
  return state;
}

function openAll(start: Hatchery): Hatchery {
  let state = start;
  for (let opened = openChest(state, first); opened; opened = openChest(state, first))
    state = opened.state;
  return state;
}

/** A save as it was before there were treasures. */
function old(state: Hatchery): unknown {
  const save = JSON.parse(JSON.stringify(state)) as Partial<Record<keyof Hatchery, unknown>>;
  delete save.chests;
  delete save.treasures;
  delete save.outfits;
  return save;
}

describe('dragon treasures', () => {
  it('brings a chest with every third dragon', () => {
    expect([0, 2, 3, 5, 6, 12].map((count) => chestsWaiting(hatched(count)))).toEqual([
      0, 0, 1, 1, 2, 4,
    ]);
    expect(openChest(hatched(2), first)).toBeUndefined();
  });

  it('starts with a hat, then something for the neck, and never repeats a treasure', () => {
    expect(nextTreasure([], first)?.slot).toBe('head');
    expect(nextTreasure([], () => 0.999)?.slot).toBe('head');
    expect(nextTreasure(['crown'], () => 0.999)?.slot).toBe('neck');
    const all = openAll({ ...grand(), chests: POINT_CHESTS });
    expect(all.treasures).toHaveLength(TREASURES.length);
    expect(new Set(all.treasures).size).toBe(TREASURES.length);
    expect(chestsWaiting(all)).toBe(0);
  });

  it('brings more chests as dragons reach their final form, then fills them with points', () => {
    const state = grand();
    expect(chestsWaiting(state)).toBe(10);
    const one = warm(state, CHEST_POINTS + 5);
    expect(chestsWaiting(one)).toBe(11);
    expect(one.growth).toBe(5);
    // The last chest holds the last treasure; points then only count.
    const full = warm(state, CHEST_POINTS * 50);
    expect(chestsWaiting(full)).toBe(TREASURES.length);
    expect(full.growth).toBe(0);
    expect(growthTarget(full)).toBe(0);
  });

  it('gives an older save the chests it has already earned', () => {
    expect(chestsWaiting(parseHatchery(old(hatched(7)), first))).toBe(2);
    const finished = old({ ...grand(), answers: grand().answers + CHEST_POINTS * 2 + 9 });
    const restored = parseHatchery(finished, first);
    expect(chestsWaiting(restored)).toBe(12);
    expect(restored.growth).toBe(9);
    // Saved again, it does not get them twice.
    expect(parseHatchery(JSON.parse(JSON.stringify(restored)), first)).toEqual(restored);
  });

  it('puts one thing on the head and one round the neck, and takes them off again', () => {
    expect(dress({}, 'crown')).toEqual({ head: 'crown' });
    expect(dress({ head: 'crown' }, 'scarf')).toEqual({ head: 'crown', neck: 'scarf' });
    expect(dress({ head: 'crown', neck: 'scarf' }, 'party')).toEqual({
      head: 'party',
      neck: 'scarf',
    });
    expect(dress({ head: 'crown', neck: 'scarf' }, 'crown')).toEqual({ neck: 'scarf' });
  });

  it('dresses only dragons and treasures the child has found', () => {
    const state = openAll(hatched(3));
    const [treasure] = state.treasures;
    const id = state.hatched[0]!;
    expect(outfitOf(wear(state, id, treasure!), id)[treasureById(treasure)!.slot]).toBe(treasure);
    expect(wear(state, 'gremlin', treasure!)).toBe(state);
    const missing = TREASURES.find((one) => !state.treasures.includes(one.id))!;
    expect(wear(state, id, missing.id)).toBe(state);
    // Two dragons may wear the same treasure.
    const both = wear(wear(state, id, treasure!), state.hatched[1]!, treasure!);
    expect(Object.keys(both.outfits)).toHaveLength(2);
  });

  it('keeps outfits in a save and drops what cannot be', () => {
    const id = DAY_DRAGONS[0]!.id;
    const save = {
      ...hatched(3),
      hatched: DAY_DRAGONS.slice(0, 3).map((dragon) => dragon.id),
      treasures: ['crown', 'crown', 'goblin', 7, 'scarf'],
      outfits: {
        [id]: { head: 'crown', neck: 'medal' },
        [DAY_DRAGONS[1]!.id]: { head: 'scarf' },
        gremlin: { head: 'crown' },
        [DAY_DRAGONS[2]!.id]: 'crown',
      },
    };
    const restored = parseHatchery(save, first);
    expect(restored.treasures).toEqual(['crown', 'scarf']);
    expect(restored.outfits).toEqual({
      [id]: { head: 'crown' },
      [DAY_DRAGONS[1]!.id]: { neck: 'scarf' },
    });
    expect(parseHatchery({ ...save, outfits: null, treasures: 'crown' }, first).outfits).toEqual(
      {},
    );
  });

  it('needs every dragon in its final form before points fill chests', () => {
    let state = hatched(DRAGONS.length);
    expect(warm(state, 500).chests).toBe(0);
    state = { ...state, stages: { [DRAGONS[0]!.id]: GRAND } };
    expect(warm(state, 500).chests).toBe(0);
  });
});
