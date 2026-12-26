import { flowersOf } from './jam-frame';
import { alongWay, flowerAt, lengthOf, RIM, type Spot } from './jam-layout';
import type { Leaf } from './jam-leaf';
import { leafLine } from './jam-looks';

/** So far in front of Rosa's flower the snail stops: her way out stays free. */
const BEFORE = 0.62;

/** The way of the snail: along the front edge of the leaf, and up its right side to the flower. */
export function snailWay(leaf: Leaf): readonly Spot[] {
  // The outline begins on the right and runs over the front to the left; the snail goes back.
  const edge = leafLine(leaf)
    .slice(0, 12)
    .map(([x, z]) => ({ x, z }))
    .reverse();
  const rosa = flowersOf(leaf).find(({ id }) => id === 'A');
  const stop = (rosa ? flowerAt(leaf, rosa).z : 0) + BEFORE;
  const side = leaf.cols / 2 + RIM;
  const way: Spot[] = [];
  for (const spot of edge) {
    if (spot.x > 0 && spot.z < stop) break;
    way.push(spot);
  }
  const last = way.at(-1)!;
  if (last.x > side - 0.01 && last.z > stop + 0.01) way.push({ x: side, z: stop });
  return way;
}
/** The bites it takes at the end, just behind where it sits: where, and how big. */
export function bitesOf(leaf: Leaf): readonly (readonly [x: number, z: number, r: number])[] {
  const way = snailWay(leaf);
  const long = lengthOf(way);
  return [0.35, 0.72, 1.06].map((back, n) => {
    const { x, z, dx, dz } = alongWay(way, long - back);
    // A little out over the edge.
    return [x - dz * 0.05, z + dx * 0.05, [0.27, 0.32, 0.26][n]!];
  });
}
