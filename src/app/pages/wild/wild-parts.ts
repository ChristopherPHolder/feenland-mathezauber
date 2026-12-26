import { at, eyes } from '../../shared/three/toy-animals';
import type { Kit } from '../../shared/three/toy-kit';
import { group, moved, TOY } from '../../shared/three/toy-things';

/* What several of the animals with fur are made of. */

const { dark: DARK } = TOY;

export interface Fur {
  readonly coat: string;
  readonly dark: string;
  readonly pale: string;
}
/** A head that looks at you, with a snout, a nose and eyes. */
export function face(kit: Kit, { coat, pale }: Fur, x: number, y: number, z: number, size = 1) {
  const g = group(
    kit.blob(kit.mat(coat), 0.21, 0.19, 0.18),
    kit.blob(kit.mat(pale), 0.11, 0.085, 0.1, -0.02, -0.06, 0.13),
    kit.blob(kit.mat(DARK), 0.036, 0.028, 0.025, -0.02, -0.015, 0.225),
    moved(eyes(kit, 0.085, 0.045, 0.165, 0.032), -0.01, 0),
  );
  g.scale.setScalar(size);
  return moved(g, x, y, z);
}

export const cone = (kit: Kit, color: string, radius: number, high: number) =>
  kit.rod(kit.mat(color), at(0, -high / 2), at(0, high / 2), radius, 0.008);
