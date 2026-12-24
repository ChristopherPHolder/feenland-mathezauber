import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vite-plus/test';
import { DRAGONS } from '../../core/dragons/dragons';
import { TUG_SUMS } from './tug';
import { tugPhase } from './tug-loader-world';
import { parseSetup, TogetherStore } from './tug-setup';

const KEY = 'feenland.this-device.together.v1';

describe('who sits where in Play together', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  it('starts with two different dragons and easy sums, whatever the save holds', () => {
    const fresh = parseSetup(null);
    expect(fresh.mode).toBe('rivals');
    expect(fresh.seats[0].dragon).not.toBe(fresh.seats[1].dragon);
    for (const broken of [undefined, 7, 'x', [], {}, { seats: 'no' }, { seats: [null, 3] }])
      expect(parseSetup(broken)).toEqual(fresh);
  });

  it('keeps what is valid and never seats the same dragon twice', () => {
    const kind = TUG_SUMS[4].kind;
    const parsed = parseSetup({
      mode: 'team',
      seats: [
        { dragon: 'leaf', kind },
        { dragon: 'nobody', kind: 'nothing' },
      ],
    });
    expect(parsed.mode).toBe('team');
    expect(parsed.seats[0]).toEqual({ dragon: parsed.seats[0].dragon, kind });
    expect(parsed.seats[1]).toEqual(parseSetup(null).seats[1]);
    const twice = parseSetup({
      seats: [
        { dragon: 'splash', kind },
        { dragon: 'splash', kind },
      ],
    });
    expect(twice.seats[0].dragon).not.toBe(twice.seats[1].dragon);
  });

  it('turns through every free dragon and back, past the one at the other end', () => {
    const store = TestBed.inject(TogetherStore);
    const first = store.setup().seats[0].dragon;
    const seen = new Set<string>();
    const free = store.dragons().length - 1;
    for (let turn = 0; turn < free; turn++) {
      seen.add(store.setup().seats[0].dragon);
      expect(store.setup().seats[0].dragon).not.toBe(store.setup().seats[1].dragon);
      store.turnDragon(0, 1);
    }
    expect(seen.size).toBe(free);
    expect(store.setup().seats[0].dragon).toBe(first);
    store.turnDragon(0, -1);
    store.turnDragon(0, 1);
    expect(store.setup().seats[0].dragon).toBe(first);
  });

  it('lends the day dragons to everybody, a starlight one only after it hatched', () => {
    const store = TestBed.inject(TogetherStore);
    expect(store.dragons()).toEqual(DRAGONS.filter(({ starlight }) => !starlight));
  });

  it('stops at the easiest and the hardest sums, and remembers them on this device', () => {
    const store = TestBed.inject(TogetherStore);
    store.turnSums(0, -1);
    expect(store.setup().seats[0].kind).toBe(TUG_SUMS[0].kind);
    for (let turn = 0; turn < 20; turn++) store.turnSums(0, 1);
    expect(store.setup().seats[0].kind).toBe(TUG_SUMS.at(-1)!.kind);
    TestBed.tick();
    expect(localStorage.getItem(KEY)).toContain(TUG_SUMS.at(-1)!.kind);
  });
});

describe('the loading scene', () => {
  it('sways to both sides and never leaves them', () => {
    const at = Array.from({ length: 200 }, (_, index) => tugPhase(index / 20));
    expect(Math.max(...at)).toBeGreaterThan(0.9);
    expect(Math.min(...at)).toBeLessThan(-0.9);
    expect(at.every((value) => Math.abs(value) <= 1)).toBe(true);
  });
});
