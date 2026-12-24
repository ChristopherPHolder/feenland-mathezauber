/** An island's outline: an ellipse with a gently wavy edge. Plain numbers, no Three.js. */
export interface Island {
  readonly x: number;
  readonly z: number;
  readonly rx: number;
  readonly rz: number;
  /** Shapes the waves of its edge, so no two islands look alike. */
  readonly seed: number;
}

/** How far the edge bulges at this angle, as a share of the ellipse. */
export function edge(seed: number, angle: number): number {
  return (
    1 + 0.045 * Math.sin(3 * angle + seed * 1.7) + 0.035 * Math.sin(5 * angle + seed * 3.1 + 1)
  );
}

/** Where a point lies on an island: 0 at its middle, 1 on its shore, more in the water. */
export function reach(island: Island, x: number, z: number): number {
  const dx = (x - island.x) / island.rx;
  const dz = (z - island.z) / island.rz;
  return Math.hypot(dx, dz) / edge(island.seed, Math.atan2(dz, dx));
}

/** Roughly how far a point is from the nearest shore; negative on land. */
export function shoreDistance(islands: readonly Island[], x: number, z: number): number {
  let nearest = Infinity;
  for (const island of islands) {
    const distance = (reach(island, x, z) - 1) * Math.min(island.rx, island.rz);
    if (distance < nearest) nearest = distance;
  }
  return nearest;
}

/** A repeatable random number generator, so the same island grows the same trees every time. */
export function seeded(seed: number): () => number {
  let state = (seed * 7919 + 17) | 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A steady number for a word, for seeding. */
export function hashOf(text: string): number {
  let hash = 7;
  for (const letter of text) hash = (hash * 31 + letter.codePointAt(0)!) | 0;
  return Math.abs(hash) % 1000;
}
