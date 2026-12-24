import { hashOf, type Island } from './island';
import type { Point } from './level-layout';

export interface TrailLayout {
  readonly islands: readonly Island[];
  readonly path: readonly Point[];
}

/**
 * How a trail fills its screen: it climbs from side to side on a tall one, zigzags along a low
 * one, and on a big wide one it climbs to the right, over the panel in the lower corner.
 */
export type TrailShape = 'tall' | 'low' | 'climb';

const PLACES: Readonly<Record<TrailShape, (index: number) => Point>> = {
  tall: (index) => ({ x: index % 2 ? 2.9 : -2.9, z: -index * 8.4 }),
  low: (index) => ({ x: index * 7.7, z: index % 2 ? 3.4 : -3.4 }),
  climb: (index) => ({ x: index * 8.6, z: -index * 5.6 + (index % 2 ? -0.6 : 0.6) }),
};

/** A short trail over a handful of islands. */
export function trailLayout(ids: readonly string[], shape: TrailShape): TrailLayout {
  const islands = ids.map((id, index): Island => ({
    ...PLACES[shape](index),
    rx: 4.4,
    rz: 3.5,
    seed: hashOf(id) + index,
  }));
  // The path passes in front of each landmark, where the hero stands.
  const path = islands.map((island) => ({ x: island.x - 0.6, z: island.z + 1.9 }));
  return { islands, path };
}
