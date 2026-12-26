import { hashOf, type Island } from './island';
import type { MapBounds } from './map-view';

/**
 * Where each game's island lies, back row (far away) to front. Neighbours share a climate: the
 * night and snow islands lie in the far north, the castle and its meadows in the middle, the
 * jungle and the sandy shores in the south. A game missing here gets a free place at the front,
 * so a new game is on the map before anyone moves an island.
 */
const ROWS: readonly (readonly (string | null)[])[] = [
  ['star-catcher', 'fireworks', 'gondola', 'clock-tower', 'dragon-duel'],
  ['potions', 'treasure-lock', 'friends-of-ten', 'number-walls', 'gem-mine'],
  ['mushroom-drums', 'hundred-garden', 'unicorn-race', 'glass-workshop', 'scales'],
  ['beaver-bridge', 'compare-crocodile', 'market', 'bakery', 'picnic'],
  ['pattern-weaver', 'meadow', 'book', 'dragons', 'pack-my-suitcase'],
  ['calendar-house', 'wishing-fair', 'story-theatre', 'dragon-post', 'dragon-meadows'],
  ['flying-carpets', 'penguin-ferry', 'riddle-express', 'lantern-lake', 'deep-dive'],
  ['who-is-awake', 'washing-day', 'turtle-land', 'caterpillar-jam', 'runaway-planets'],
  ['little-wilderness', 'meerkat-dig', 'sleepy-robots', 'around-the-world', 'snow-dogs'],
  ['xray-clinic', 'butterfly-ball', 'nut-machine', 'picky-monsters', 'popup-book'],
  ['wet-paint', 'time-museum', 'dark-dollhouse', 'ghost-hotel', 'sunbeam-palace'],
  ['agent-chameleon', 'wandering-library', 'music-box', 'bathtub-harbour', 'growing-farm'],
];
const COLUMN = 11.9;
const ROW = 11.4;
/** Every other row is moved sideways, so islands lie in the gaps of the row behind. */
const STAGGER = 2.9;
const JITTER = 0.9;
export const ISLAND_RX = 4.5;
export const ISLAND_RZ = 3.7;

function place(id: string, column: number, row: number): Island {
  const seed = hashOf(id);
  return {
    x: (column - 2) * COLUMN + (row % 2 ? STAGGER : -STAGGER) + JITTER * Math.sin(seed),
    z: (row - 2) * ROW + JITTER * Math.cos(seed * 2),
    rx: ISLAND_RX,
    rz: ISLAND_RZ,
    seed,
  };
}

/** The island of every place, in the order given. */
export function worldIslands(ids: readonly string[]): readonly Island[] {
  const known = new Map<string, Island>();
  ROWS.forEach((row, r) =>
    row.forEach((id, column) => {
      if (id) known.set(id, place(id, column, r));
    }),
  );
  let extra = 0;
  return ids.map((id) => {
    const island = known.get(id);
    if (island) return island;
    const index = extra++;
    return place(id, index % 5, ROWS.length + Math.floor(index / 5));
  });
}

/** The camera may look at anything from the outermost islands inwards. */
export function boundsOf(islands: readonly Island[], margin = 1): MapBounds {
  const xs = islands.map((island) => island.x);
  const zs = islands.map((island) => island.z);
  return {
    minX: Math.min(...xs) - margin,
    maxX: Math.max(...xs) + margin,
    minZ: Math.min(...zs) - margin,
    maxZ: Math.max(...zs) + margin,
  };
}
