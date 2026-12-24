import { hashOf, type Island } from './island';

export interface Point {
  readonly x: number;
  readonly z: number;
}

export interface LevelMapLayout {
  /** The islet with the game's landmark, where the path starts. */
  readonly home: Island;
  /** One island per topic, in order, winding away from the camera. */
  readonly topics: readonly Island[];
  /** The islet with the treasure at the end of the path. */
  readonly end: Island;
  /** Where each level's stone lies, topic by topic. */
  readonly stones: readonly (readonly Point[])[];
  /** Where each topic's name board stands. */
  readonly signs: readonly Point[];
  /** The path through every stone, from home to the treasure. */
  readonly path: readonly Point[];
}

/** Stones in a row; more wind back the other way in a row behind. */
const PER_ROW = 3;
const STONE_GAP = 2.9;
const ROW_GAP = 2.9;
/** Water between two islands, for a bridge. */
const STRAIT = 1.7;

/**
 * Lays out a game's level map for any number of topics and levels: the path starts at the
 * game's landmark, crosses a bridge to each topic's island, winds over its stones in rows and
 * ends at the treasure.
 */
export function levelLayout(id: string, counts: readonly number[]): LevelMapLayout {
  const seed = hashOf(id);
  const home: Island = { x: -0.4, z: 0, rx: 5.4, rz: 3.9, seed };
  const topics: Island[] = [];
  const stones: Point[][] = [];
  const signs: Point[] = [];
  // The path leaves the landmark's islet at its right side, so the landmark stays in view.
  const path: Point[] = [
    { x: 2.5, z: 2.1 },
    { x: 3.3, z: 0.1 },
  ];
  let back = home.z - home.rz;
  // Which way the next row of stones runs: the path entered from the right, so leftwards first.
  let direction = -1;
  counts.forEach((count, topic) => {
    const rows = Math.ceil(count / PER_ROW);
    const widest = Math.min(PER_ROW, count);
    const rx = Math.max(4.8, (widest * STONE_GAP) / 2 + 1.8);
    const rz = (rows * ROW_GAP) / 2 + 2.7;
    const z = back - STRAIT - rz;
    const x = (topic % 2 ? 1 : -1) * 0.7 + 0.35 * Math.sin(seed + topic * 2.3);
    topics.push({ x, z, rx, rz, seed: seed + topic * 13 + 5 });
    // The sign stands behind the last row; the stones share what is in front of it.
    signs.push({ x, z: z - rz + 0.95 });
    const front = z + rz - 3.2;
    const spots: Point[] = [];
    for (let index = 0; index < count; index++) {
      const row = Math.floor(index / PER_ROW);
      const inRow = Math.min(PER_ROW, count - row * PER_ROW);
      const along = (index % PER_ROW) - (inRow - 1) / 2;
      spots.push({
        x: x + direction * along * STONE_GAP,
        z: front - row * ROW_GAP + 0.42 * Math.sin(index * 2.1 + seed),
      });
      if (index % PER_ROW === inRow - 1) direction = -direction;
    }
    stones.push(spots);
    path.push(...spots);
    back = z - rz;
  });
  const last = path[path.length - 1]!;
  const end: Island = { x: last.x * 0.4, z: back - STRAIT - 2.6, rx: 3.5, rz: 2.6, seed: seed + 3 };
  path.push({ x: end.x, z: end.z + 1.3 });
  return { home, topics, end, stones, signs, path };
}
