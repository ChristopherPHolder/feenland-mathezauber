import { describe, expect, it } from 'vite-plus/test';
import {
  alongWay,
  cocoonAt,
  crawlerBox,
  crawlerUnder,
  flowerAt,
  groundAt,
  headsOn,
  layoutFor,
  lengthOf,
  middleOf,
  project,
  trackInset,
  wayOut,
} from './jam-layout';
import { crawlerOf, readLeaf } from './jam-leaf';

const BOXES = [
  { name: 'phone', width: 390, height: 440 },
  { name: 'small phone', width: 320, height: 250 },
  { name: 'phone on its side', width: 510, height: 270 },
  { name: 'smallest on its side', width: 320, height: 210 },
  { name: 'iPad', width: 768, height: 640 },
  { name: 'iPad on its side', width: 1024, height: 390 },
];
const small = readLeaf('...a./AA.a./...../...../...bb');
const two = readLeaf('...a../.AAa../...B../...B../....bb/......');

describe('where everything lies on the screen', () => {
  for (const { name, width, height } of BOXES)
    for (const leaf of [small, two])
      it(`shows a leaf of ${leaf.cols} × ${leaf.rows} and its flowers on a ${name}`, () => {
        const at = layoutFor(width, height, leaf, { timed: true, duo: leaf === two });
        const corners = [-1, 1].flatMap((x) =>
          [-1, 1].map((z) => ({ x: (x * leaf.cols) / 2, z: (z * leaf.rows) / 2 })),
        );
        const flowers = leaf.crawlers
          .filter(({ id }) => id === 'A' || id === 'B')
          .map((one) => flowerAt(leaf, one));
        for (const { x, z } of [...corners, ...flowers]) {
          const point = project(at, x, 0, z);
          expect(point.x).toBeGreaterThan(0);
          expect(point.x).toBeLessThan(width);
          expect(point.y).toBeGreaterThan(trackInset(height) - 1);
          expect(point.y).toBeLessThan(height);
        }
      });

  it('finds the ground under a pixel', () => {
    const at = layoutFor(390, 440, two);
    for (const [x, z] of [
      [0, 0],
      [2.5, -2.5],
      [-2, 1.7],
    ] as const) {
      const point = project(at, x, 0, z);
      const ground = groundAt(at, point.x, point.y);
      expect(ground.x).toBeCloseTo(x, 6);
      expect(ground.z).toBeCloseTo(z, 6);
    }
  });

  it('gives every caterpillar a button to touch, and finds it under a finger', () => {
    const at = layoutFor(320, 250, two, { timed: true, duo: true });
    for (const one of two.crawlers) {
      const box = crawlerBox(at, one);
      expect(Math.min(box.width, box.height)).toBeGreaterThan(20);
      const ground = groundAt(at, box.x + box.width / 2, box.y + box.height / 2);
      expect(crawlerUnder(at, two.crawlers, ground)?.id).toBe(one.id);
    }
    // Just beside still counts, the far corner does not.
    const rosa = middleOf(two, crawlerOf(two, 'A')!);
    expect(crawlerUnder(at, two.crawlers, { x: rosa.x - 1.3, z: rosa.z })?.id).toBe('A');
    expect(crawlerUnder(at, two.crawlers, { x: -2.5, z: 2.5 })).toBe(null);
  });

  it('leads those who leave over their flower to their own cocoon', () => {
    for (const id of ['A', 'B']) {
      const one = crawlerOf(two, id)!;
      const way = wayOut(two, one, 1, 6);
      expect(way[0]).toEqual(middleOf(two, one));
      const end = alongWay(way, lengthOf(way));
      const place = cocoonAt(two, 1, 6);
      expect(end.x).toBeCloseTo(place.x);
      expect(end.z).toBeCloseTo(place.z);
      expect(alongWay(way, 0)).toMatchObject(middleOf(two, one));
    }
    const places = Array.from({ length: 6 }, (_, n) => cocoonAt(two, n, 6).z);
    expect(new Set(places).size).toBe(6);
  });

  it('lets those who want to leave look where they want to go', () => {
    expect(headsOn(crawlerOf(two, 'A')!)).toBe(1);
    expect(headsOn(crawlerOf(two, 'B')!)).toBe(-1);
  });
});
