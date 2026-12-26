import { BoxGeometry, ConeGeometry, Group, Mesh, RingGeometry } from 'three';
import { seeded } from '../../core/random';
import { solids } from '../../shared/bits/bits-solid';
import type { Kit } from '../../shared/three/toy-kit';
import { TRAY, type Yard } from './farm-layout';
import { LOOK } from './farm-look';
import { barnBits, truckBits } from './farm-pictures';

const block = (kit: Kit, color: string, [w, h, d]: readonly [number, number, number], x: number, y: number, z: number) => {
  const mesh = new Mesh(new BoxGeometry(w, h, d), kit.mat(color));
  mesh.position.set(x, y, z);
  return mesh;
}; // prettier-ignore

/** The fence round a yard, open at the back where the animals come in. */
export function buildFence(kit: Kit, { w, d }: Pick<Yard, 'w' | 'd'>, color: string): Group {
  const all = new Group();
  const post = (x: number, z: number) => {
    all.add(block(kit, LOOK.fence, [0.09, 0.42, 0.09], x, 0.21, z), kit.blob(kit.mat(color), 0.07, 0.05, 0.07, x, 0.43, z)); // prettier-ignore
  };
  const rails = (from: readonly [number, number], to: readonly [number, number]) => {
    const [dx, dz] = [to[0] - from[0], to[1] - from[1]];
    const long = Math.hypot(dx, dz);
    const count = Math.max(1, Math.round(long / 0.8));
    for (let n = 0; n <= count; n++) post(from[0] + (dx * n) / count, from[1] + (dz * n) / count);
    for (const y of [0.16, 0.31]) {
      const rail = block(
        kit,
        LOOK.fence,
        [long, 0.06, 0.04],
        from[0] + dx / 2,
        y,
        from[1] + dz / 2,
      );
      rail.rotation.y = -Math.atan2(dz, dx);
      all.add(rail);
    }
  };
  const [x, z] = [w / 2, d / 2];
  rails([-x, -z], [-0.5, -z]);
  rails([0.5, -z], [x, -z]);
  rails([-x, -z], [-x, z]);
  rails([x, -z], [x, z]);
  rails([-x, z], [x, z]);
  return all;
}
/** Straw where an animal will stand. */
export function buildStraw(kit: Kit, seed: number): Group {
  const all = new Group();
  const random = seeded(seed + 9);
  all.add(kit.blob(kit.mat(LOOK.straw), 0.46, 0.03, 0.36, 0, 0.01, 0));
  for (let n = 0; n < 16; n++) {
    const [turn, far] = [random() * Math.PI * 2, 0.2 + random() * 0.26];
    const stalk = block(kit, n % 2 ? LOOK.straw2 : LOOK.straw, [0.24, 0.015, 0.03], Math.cos(turn) * far, 0.045, Math.sin(turn) * far * 0.8); // prettier-ignore
    stalk.rotation.y = random() * 3;
    all.add(stalk);
  }
  return all;
}
/** Ten places for eggs, milk or wool. */
export function buildTray(kit: Kit): Group {
  const all = new Group();
  const { w, d, step } = TRAY;
  all.add(block(kit, LOOK.wood, [w, 0.14, d], 0, 0.03, 0));
  for (const side of [-1, 1]) {
    all.add(block(kit, LOOK.wood2, [w + 0.06, 0.2, 0.06], 0, 0.07, (side * d) / 2));
    all.add(block(kit, LOOK.wood2, [0.06, 0.2, d], (side * w) / 2, 0.07, 0));
  }
  for (let n = 0; n < 10; n++) all.add(kit.blob(kit.mat(LOOK.slot), 0.125, 0.012, 0.125, ((n % 5) - 2) * step, 0.105, (Math.floor(n / 5) - 0.5) * step)); // prettier-ignore
  return all;
}
/** Round a place in a tray that still has to be filled for the truck. */
export const buildWish = () => new RingGeometry(0.115, 0.152, 24).rotateX(-Math.PI / 2);

export function buildTruck(kit: Kit, color: string): Group {
  const all = solids(kit, truckBits(color));
  all.scale.setScalar(0.3);
  return all;
}
export function buildBarn(kit: Kit, color: string, dark: string): Group {
  const all = solids(kit, barnBits(color, dark));
  all.scale.setScalar(0.4);
  return all;
}

const tree = (kit: Kit, seed: number): Group => {
  const all = new Group();
  const random = seeded(seed + 20);
  all.add(kit.can(kit.mat('#9a6a3e'), 0.11, 0.6, 0, 0.3, 0));
  for (const [x, y, z, s] of [[0, 0.95, 0, 0.5], [-0.26, 0.78, 0.12, 0.34], [0.28, 0.8, 0.08, 0.36], [0.02, 1.25, -0.02, 0.32]] as const) all.add(kit.blob(kit.mat(y > 0.9 ? '#6cba4e' : '#5aa843'), s, s * 0.9, s, x, y, z)); // prettier-ignore
  if (seed % 2) for (let n = 0; n < 6; n++) all.add(kit.blob(kit.mat('#e2484f'), 0.07, 0.07, 0.07, (random() - 0.5) * 0.8, 0.7 + random() * 0.5, 0.36 + random() * 0.12)); // prettier-ignore
  return all;
};
const bush = (kit: Kit): Group => {
  const all = new Group();
  for (const [x, z, s] of [[0, 0, 0.3], [-0.26, 0.05, 0.21], [0.26, 0.06, 0.23]] as const) all.add(kit.blob(kit.mat(x ? '#5aa843' : '#6cba4e'), s, s * 0.85, s, x, s * 0.6, z)); // prettier-ignore
  return all;
};
const flowers = (kit: Kit, seed: number): Group => {
  const all = new Group();
  const random = seeded(seed + 60);
  for (let n = 0; n < 5; n++) {
    const [x, z] = [(random() - 0.5) * 0.7, (random() - 0.5) * 0.5];
    all.add(kit.can(kit.mat('#4f9a3c'), 0.015, 0.16, x, 0.08, z));
    all.add(kit.blob(kit.mat(['#ffffff', '#ffd23e', '#ff8fb3'][(n + seed) % 3]!), 0.07, 0.03, 0.07, x, 0.17, z)); // prettier-ignore
    all.add(kit.blob(kit.mat('#ffb02e'), 0.028, 0.025, 0.028, x, 0.195, z));
  }
  return all;
};
const hay = (kit: Kit): Group => {
  const all = new Group();
  const roll = kit.can(kit.mat(LOOK.straw), 0.36, 0.6, 0, 0.36, 0);
  roll.rotation.z = Math.PI / 2;
  all.add(roll);
  for (const x of [-0.31, 0.31]) {
    const end = kit.can(kit.mat(LOOK.straw2), 0.24, 0.02, x, 0.36, 0);
    end.rotation.z = Math.PI / 2;
    all.add(end);
  }
  return all;
};
const cabbages = (kit: Kit): Group => {
  const all = new Group();
  all.add(block(kit, '#a5713f', [0.95, 0.06, 0.6], 0, 0.02, 0));
  for (const x of [-0.3, 0, 0.3]) for (const z of [-0.14, 0.14]) all.add(kit.blob(kit.mat('#8fd46a'), 0.12, 0.1, 0.12, x, 0.1, z), kit.blob(kit.mat('#b9ea94'), 0.07, 0.07, 0.07, x, 0.16, z)); // prettier-ignore
  return all;
};
const pond = (kit: Kit): Group => {
  const all = new Group();
  all.add(kit.blob(kit.mat('#e8d9a8'), 0.72, 0.03, 0.5, 0, 0, 0), kit.blob(kit.mat('#6fc4ea', { roughness: 0.25 }), 0.62, 0.035, 0.42, 0, 0.01, 0)); // prettier-ignore
  for (const [x, z] of [
    [-0.62, 0.1],
    [-0.55, -0.12],
    [0.6, 0.05],
  ] as const) {
    const reed = new Mesh(new ConeGeometry(0.03, 0.42, 6), kit.mat('#4f9a3c'));
    reed.position.set(x, 0.2, z);
    all.add(reed);
  }
  return all;
};
/** What stands in the meadows round the farm: the first ones are low, the rest may hide something. */
export const LOW = 4;
export const POND = 3;
export const SCENERY = 8;
export function buildScenery(kit: Kit, kind: number): Group {
  if (kind === 0) return flowers(kit, 1);
  if (kind === 1) return cabbages(kit);
  if (kind === 2) return flowers(kit, 2);
  if (kind === POND) return pond(kit);
  if (kind === 4) return bush(kit);
  if (kind === 5) return hay(kit);
  return tree(kit, kind);
}
