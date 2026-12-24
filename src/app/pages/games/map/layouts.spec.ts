import { Mesh } from 'three';
import { describe, expect, it } from 'vite-plus/test';
import { worlds } from '../../../game-catalog';
import { Kit } from '../../../shared/three/toy-kit';
import { climateOf } from '../../../shared/archipelago/climates';
import { reach } from '../../../shared/archipelago/island';
import { islandGeometry } from '../../../shared/archipelago/island-mesh';
import { buildLandmark, LANDMARKS } from '../../../shared/archipelago/landmarks';
import { levelLayout } from '../../../shared/archipelago/level-layout';
import { worldIslands } from '../../../shared/archipelago/world-layout';

const games = worlds
  .filter((world) => world.id !== 'school')
  .flatMap((world) => world.chapters)
  .map((chapter) => chapter.id);
const places = [...games, 'book', 'dragons'];

describe('the archipelago', () => {
  it('gives every place an island of its own, clear of the others', () => {
    const islands = worldIslands(places);
    expect(islands).toHaveLength(places.length);
    islands.forEach((a, index) =>
      islands.slice(index + 1).forEach((b, offset) => {
        const names = `${places[index]} and ${places[index + 1 + offset]}`;
        const apart = Math.hypot((a.x - b.x) / (a.rx + b.rx), (a.z - b.z) / (a.rz + b.rz));
        expect(apart, names).toBeGreaterThan(1.1);
      }),
    );
  });

  it('finds room for games nobody has placed yet', () => {
    const [old, first, second] = worldIslands(['bakery', 'brand-new', 'newer-still']);
    expect(first!.z).toBeGreaterThan(old!.z);
    expect(second).not.toEqual(first);
  });

  it('has a landmark for every place, standing on its island', () => {
    const kit = new Kit();
    for (const id of places) {
      expect(LANDMARKS, id).toContain(id);
      expect(buildLandmark(kit, id).root.children.length, id).toBeGreaterThan(0);
    }
    // A game without one gets the signpost, never an empty island.
    expect(buildLandmark(kit, 'brand-new').root.children.length).toBeGreaterThan(0);
    kit.dispose();
  });

  it('gives every place a ground and a scenery no other place has', () => {
    const grounds = places.map((id) => climateOf(id).grass);
    expect(new Set(grounds).size).toBe(places.length);
    const sceneries = places.map((id) => [...new Set(climateOf(id).plants)].sort().join());
    expect(new Set(sceneries).size).toBe(places.length);
  });

  it('keeps every scene on its island and light enough for a tablet', () => {
    const kit = new Kit();
    for (const id of places) {
      const { root, footprint } = buildLandmark(kit, id);
      let corners = 0;
      root.traverse((part) => {
        if (part instanceof Mesh) corners += part.geometry.getIndex().count;
      });
      expect(corners / 3, id).toBeLessThan(10000);
      for (const { x, z, r } of footprint) {
        expect(Math.abs(x) + r, `${id} at ${x}, ${z}`).toBeLessThan(4.3);
        expect(Math.abs(z), `${id} at ${x}, ${z}`).toBeLessThan(3.3);
      }
    }
    kit.dispose();
  });

  it('builds sound island shapes', () => {
    const [island] = worldIslands(['bakery']);
    const geometry = islandGeometry(island!, climateOf('bakery'));
    const positions = geometry.getAttribute('position').array;
    expect([...positions].every(Number.isFinite)).toBe(true);
    geometry.dispose();
  });
});

describe('a level map', () => {
  const chapters = worlds.filter((world) => world.id !== 'school').flatMap((w) => w.chapters);

  it.each(chapters.map((chapter) => [chapter.id, chapter] as const))(
    'lays out every level of %s on its topic’s island, easy to tap',
    (id, chapter) => {
      const counts = new Map<string, number>();
      for (const level of chapter.levels) {
        const topic = level.group ?? chapter.title;
        counts.set(topic, (counts.get(topic) ?? 0) + 1);
      }
      const layout = levelLayout(id, [...counts.values()]);
      expect(layout.stones.map((stones) => stones.length)).toEqual([...counts.values()]);
      layout.stones.forEach((stones, topic) =>
        stones.forEach(({ x, z }) =>
          expect(reach(layout.topics[topic]!, x, z), `${id} topic ${topic}`).toBeLessThan(0.86),
        ),
      );
      const all = layout.stones.flat();
      all.forEach((a, index) =>
        all
          .slice(index + 1)
          .forEach((b) => expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(2)),
      );
      // The path runs through every stone, in order.
      const onPath = all.map((stone) => layout.path.indexOf(stone));
      expect(onPath.every((at) => at > 0)).toBe(true);
      expect([...onPath].sort((a, b) => a - b)).toEqual(onPath);
    },
  );
});
