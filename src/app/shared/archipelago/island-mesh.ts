import { BufferGeometry, Color, Float32BufferAttribute } from 'three';
import type { Climate } from './climates';
import { edge, type Island } from './island';
import { TOP } from './heights';
import { BEACH } from './water';

const AROUND = 64;

const drops = (angle: number) =>
  Math.max(0, 0.5 + 0.5 * Math.sin(angle * 17) + 0.35 * Math.sin(angle * 7 + 1));

/**
 * An island's body as one shape with its colours painted on: a softly rounded meadow with a
 * darker lip, a cliff, and a beach running into the water.
 */
export function islandGeometry(island: Island, climate: Climate): BufferGeometry {
  const { grass, lip, earth, sand, drip } = climate;
  // [share of the edge, height, colour]; a colour that changes starts a new ring in place.
  const rings: readonly (readonly [number, number, string])[] = [
    [0, TOP + 0.03, grass],
    [0.5, TOP + 0.02, grass],
    [0.84, TOP, grass],
    [0.93, TOP - 0.03, grass],
    [0.93, TOP - 0.03, lip],
    [0.985, TOP - 0.13, lip],
    [0.99, TOP - 0.24, lip],
    [0.96, TOP - 0.26, lip],
    [0.96, TOP - 0.24, earth],
    [0.955, 0.1, earth],
    [0.955, 0.12, sand],
    [1.05, 0.07, sand],
    [BEACH + 0.05, -0.08, sand],
  ];
  const positions: number[] = [];
  const colours: number[] = [];
  const indices: number[] = [];
  const colour = new Color();
  for (const [share, height, tint] of rings) {
    for (let step = 0; step <= AROUND; step++) {
      const angle = (step / AROUND) * Math.PI * 2;
      const out = share * edge(island.seed, angle);
      const x = island.x + Math.cos(angle) * out * island.rx;
      const z = island.z + Math.sin(angle) * out * island.rz;
      // Icing runs down the cliff in drops.
      const run = drip && tint === lip && share > 0.95 && height < TOP - 0.2;
      positions.push(x, run ? height - drip * drops(angle) : height, z);
      colour.set(tint);
      // Mottled ground, so a big meadow does not look like plastic.
      const shade = 1 + 0.045 * Math.sin(x * 1.9 + island.seed) * Math.sin(z * 2.3);
      colours.push(colour.r * shade, colour.g * shade, colour.b * shade);
    }
  }
  const row = AROUND + 1;
  for (let ring = 0; ring < rings.length - 1; ring++) {
    if (rings[ring]![0] === rings[ring + 1]![0] && rings[ring]![2] !== rings[ring + 1]![2])
      if (Math.abs(rings[ring]![1] - rings[ring + 1]![1]) < 0.001) continue;
    for (let step = 0; step < AROUND; step++) {
      const a = ring * row + step;
      const b = a + row;
      indices.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(colours, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}
