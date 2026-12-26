import { describe, expect, it } from 'vite-plus/test';
import { dropAt, giftPlace, museumLayout, postsOf, rolls, targetAt } from './museum-layout';
import { fitText } from './museum-signs';

const SIZES = [
  [304, 230],
  [374, 560],
  [752, 720],
  [1008, 500],
  [590, 300],
  [380, 240],
] as const;
const HALLS = [
  ['gap', 1, 4],
  ['gap', 3, 5],
  ['gap', 5, 5],
  ['whose', 4, 4],
  ['first', 5, 5],
  ['odd', 4, 4],
  ['odd', 6, 6],
  ['sort', 4, 4],
  ['sort', 6, 6],
  ['parade', 4, 4],
  ['job', 3, 3],
  ['job', 4, 4],
  ['dig', 3, 3],
  ['dig', 4, 4],
  ['rope', 4, 4],
  ['rope', 5, 5],
  ['between', 4, 4],
  ['between', 5, 5],
  ['chest', 5, 5],
] as const;

describe('the places in the hall', () => {
  it.each(SIZES)('fit into %i × %i, and none lies on another', (width, height) => {
    for (const [kind, slots, most] of HALLS)
      for (const timed of [false, true]) {
        const at = museumLayout(width, height, { kind, slots, most, timed });
        const name = `${kind} ${slots} ${timed}`;
        expect(at.slots, name).toHaveLength(slots);
        for (const { x, y, size } of at.slots) {
          expect(x - size / 2, name).toBeGreaterThanOrEqual(-2);
          expect(x + size / 2, name).toBeLessThanOrEqual(width + 2);
          expect(y - size, name).toBeGreaterThanOrEqual(at.top - 8);
          expect(y, name).toBeLessThan(height);
        }
        const row = at.slots.filter((_, n) => !at.shelved[n]);
        for (const [n, one] of row.slice(1).entries())
          if (kind === 'dig') expect(one.y - row[n]!.y, name).toBeGreaterThan(one.size);
          else expect(one.x - row[n]!.x, name).toBeGreaterThanOrEqual(one.size * 0.9);
        expect(at.guest.y - at.guest.size, name).toBeGreaterThan(0);
        expect(at.front).toBeLessThanOrEqual(height);
        expect(at.gaps).toHaveLength(kind === 'gap' ? slots + 1 : 0);
        for (const { x } of at.gaps) {
          expect(x, name).toBeGreaterThan(10);
          expect(x, name).toBeLessThan(width - 10);
        }
      }
  });

  it.each(SIZES)('has room for the finds and the flags in %i × %i', (width, height) => {
    for (const slots of [3, 4]) {
      const at = museumLayout(width, height, { kind: 'dig', slots, timed: true });
      const { pit } = at;
      expect(pit!.x).toBeGreaterThanOrEqual(at.left);
      expect(pit!.x + pit!.w).toBeLessThanOrEqual(width);
      expect(pit!.h / slots).toBeGreaterThanOrEqual(30);
      for (let n = 0; n < slots; n++) {
        const { x, size } = giftPlace(at, n, 0, 1);
        // The sign with the time takes the right end of the layer.
        expect(x + size / 2).toBeLessThan(pit!.x + pit!.w * 0.68);
      }
    }
    for (const slots of [4, 5]) {
      const at = museumLayout(width, height, { kind: 'rope', slots, timed: true });
      const posts = postsOf(at);
      expect(posts).toHaveLength(slots + 1);
      expect(posts[0]!.x - posts[0]!.size * 0.46).toBeGreaterThanOrEqual(at.left - 4);
      expect(posts.at(-1)!.x + posts[0]!.size * 0.46).toBeLessThanOrEqual(width);
      expect(posts[0]!.y).toBeGreaterThanOrEqual(at.top - 8);
    }
  });

  it('keeps the shape of the hall while the row grows', () => {
    const shapes = [1, 2, 3, 4].map(
      (slots) => museumLayout(1008, 500, { kind: 'gap', slots, most: 4, timed: false }).left > 0,
    );
    expect(new Set(shapes).size).toBe(1);
  });

  it.each(SIZES)('a finger finds everything in %i × %i', (width, height) => {
    for (const [kind, slots, most] of HALLS) {
      const at = museumLayout(width, height, { kind, slots, most, timed: false });
      at.slots.forEach(({ x, y, size }, n) =>
        expect(targetAt(at, x, y - size / 2), `${kind} ${n}`).toEqual({ on: 'slot', n }),
      );
      at.gaps.forEach(({ x, y }, n) => {
        expect(targetAt(at, x, y), `${kind} gap ${n}`).toEqual({ on: 'gap', n });
        expect(dropAt(at, x, y - 12)).toEqual({ on: 'gap', n });
      });
      if (!rolls(kind) && kind !== 'odd') continue;
      const { x, y, size } = at.guest;
      expect(targetAt(at, x, y - size * 0.4), kind).toEqual({ on: 'guest' });
      // Let go of where it was picked up: nothing happens.
      expect(dropAt(at, x, y - size * 0.4), kind).toBeNull();
    }
  });
});

describe('the letters on the signs', () => {
  it('have plinths under small things that are broad enough for them', () => {
    // A phone of 568 by 320 pixels with five things in a row.
    const at = museumLayout(381, 262, { kind: 'gap', slots: 5, timed: false });
    const [first, second] = at.slots;
    expect(first!.size).toBeLessThan(66);
    const wide = first!.size * at.broad;
    expect(wide).toBeGreaterThan(first!.size);
    expect(wide).toBeLessThan(second!.x - first!.x);
    expect(fitText('4 500 ans', wide * 0.9 - 6, at.plinth - 7)).toBeGreaterThan(9);
    // Big things need no broader plinth than themselves.
    expect(museumLayout(1024, 560, { kind: 'gap', slots: 4, timed: false }).broad).toBe(1);
  });
  it('are as big as they can be, and never tiny', () => {
    expect(fitText('1825', 100, 40)).toBeGreaterThan(fitText('vor 66 Millionen Jahren', 100, 40));
    expect(fitText('vor 66 Millionen Jahren', 58, 34)).toBeGreaterThanOrEqual(9);
    expect(fitText('1825', 400, 200)).toBeLessThanOrEqual(19);
  });
});
