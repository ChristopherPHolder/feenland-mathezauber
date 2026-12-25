import {
  type BufferGeometry,
  Color,
  Float32BufferAttribute,
  Group,
  Mesh,
  SphereGeometry,
} from 'three';
import { solids } from '../../shared/bits/bits-solid';
import type { Kit } from '../../shared/three/toy-kit';
import { BASKET, CAMERA, RIA, ROPES } from './globe-figures';

const GORES = ['#ff7a59', '#ffe08a', '#4bb7d8', '#ffe08a'] as const;
/** The balloon's skin: twelve stripes from top to bottom, narrower towards the ropes. */
function envelope(): BufferGeometry {
  const shape = new SphereGeometry(1, 72, 24).toNonIndexed();
  const at = shape.getAttribute('position');
  const colors: number[] = [];
  const color = new Color();
  for (let n = 0; n < at.count; n += 3) {
    const [x, z] = [0, 1, 2].reduce(
      ([sx, sz], m) => [sx! + at.getX(n + m), sz! + at.getZ(n + m)],
      [0, 0],
    );
    const turn = Math.atan2(x!, z!) / (Math.PI * 2) + 1 + 1 / 24;
    color.set(GORES[Math.floor(turn * 12) % GORES.length]!);
    for (let m = 0; m < 3; m++) colors.push(color.r, color.g, color.b);
  }
  for (let n = 0; n < at.count; n++) {
    const low = Math.max(0, -at.getY(n));
    const thin = 1 - low * low * 0.3;
    at.setXYZ(n, at.getX(n) * thin, at.getY(n), at.getZ(n) * thin);
  }
  shape.setAttribute('color', new Float32BufferAttribute(colors, 3));
  shape.computeVertexNormals();
  shape.deleteAttribute('uv');
  return shape;
}

export interface BalloonModel {
  readonly root: Group;
  /** Ria's camera, which goes up to her eye. */
  readonly lens: Group;
}
/** Ria in her basket under the balloon; the middle of the basket's edge is at 0, 0. */
export function makeBalloon(kit: Kit): BalloonModel {
  const skin = new Mesh(
    kit.shape('balloon-skin', envelope),
    kit.mat('#ffffff', { vertexColors: true }),
  );
  skin.scale.set(1.5, 1.6, 1.5);
  skin.position.y = 3.05;
  const ria = kit.bake('ria', () => solids(kit, RIA));
  ria.position.y = 0.08;
  const lens = new Group();
  const camera = kit.bake('camera', () => solids(kit, CAMERA));
  camera.position.set(0.3, 0.1, 0.62);
  lens.add(camera);
  const root = new Group();
  root.add(
    skin,
    kit.bake('ropes', () => solids(kit, ROPES)),
    ria,
    kit.bake('basket', () => solids(kit, BASKET)),
    lens,
  );
  return { root, lens };
}
