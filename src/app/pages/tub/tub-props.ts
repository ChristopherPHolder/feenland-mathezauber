import { CylinderGeometry, ExtrudeGeometry, Group, Mesh, Shape, Vector3 } from 'three';
import { solid } from '../../shared/bits/bits-solid';
import { roundRect } from '../../shared/three/heap';
import type { Kit } from '../../shared/three/toy-kit';
import { GLASS, SEAT } from './tub-layout';
import { LOOK } from './tub-look';

/** From the front pane of the bath to its back, and the wall of the room behind it. */
export const FRONT = 1;
export const BACK = -1.25;
export const WALL = -2;
/** From the bottom of the water down to the floor of the room. */
export const FEET = 0.75;
/** The rim of the bath is so high over the water. */
export const RIM = 0.5;

const slab = (
  kit: Kit,
  color: string,
  w: number,
  h: number,
  deep: number,
  x: number,
  y: number,
  z: number,
  r = 0.06,
) => {
  // prettier-ignore
  const bevel = Math.min(0.05, deep / 3, w / 5, h / 5);
  const mesh = new Mesh(solid(roundRect(w - bevel * 2, h - bevel * 2, Math.max(0.005, r - bevel)), deep, bevel), kit.mat(color)); // prettier-ignore
  mesh.position.set(x, y, z + bevel);
  return mesh;
};

/** The wall: tiles, and one row of them in another colour. Its middle is at (0, 0). */
export function buildWall(kit: Kit, wide: number, high: number, low: number): Group {
  const group = new Group();
  const put = (color: string, w: number, h: number, x: number, y: number, z: number) => {
    const mesh = new Mesh(kit.plane, kit.mat(color));
    mesh.scale.set(w, h, 1);
    mesh.position.set(x, y, z);
    group.add(mesh);
  };
  put(LOOK.grout, wide, high - low, 0, (high + low) / 2, 0);
  const across = Math.ceil(wide / 2);
  for (let x = -across; x < across; x++)
    for (let y = Math.floor(low); y < high; y++) {
      const border = y === 1;
      const pale = (x * 7 + y * 13 + x * y) % 5 === 0;
      const color = border ? ((x + 100) % 2 ? LOOK.tile3 : LOOK.border) : pale ? LOOK.tile : LOOK.tile2; // prettier-ignore
      put(color, 0.93, 0.93, x + 0.5, y + 0.5, 0.01);
    }
  return group;
}
/** The floor of the room, from the wall to the child. */
export function buildFloor(kit: Kit, wide: number, deep: number): Group {
  const group = new Group();
  const side = 1.5;
  const across = Math.ceil(wide / 2 / side);
  for (let x = -across; x < across; x++)
    for (let z = 0; z < deep / side; z++) {
      const mesh = new Mesh(kit.plane, kit.mat((x + z) % 2 ? LOOK.floor : LOOK.floor2));
      mesh.scale.set(side, side, 1);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set((x + 0.5) * side, 0, (z + 0.5) * side);
      group.add(mesh);
    }
  return group;
}

/** The bath, cut open at the front. The water at rest is at y = 0. */
export function buildBath(kit: Kit, half: number, floor: number): Group {
  const group = new Group();
  const cut = (
    out: number,
    into: number,
    color: string,
    from: number,
    to: number,
    round: number,
  ) => {
    // prettier-ignore
    const [side, low] = [half + out, floor - out];
    const [wall, ground] = [half + into, floor - into];
    const outline = new Shape();
    outline.moveTo(-side, RIM);
    outline.lineTo(-side, low + round);
    outline.quadraticCurveTo(-side, low, -side + round, low);
    outline.lineTo(side - round, low);
    outline.quadraticCurveTo(side, low, side, low + round);
    outline.lineTo(side, RIM);
    outline.lineTo(wall, RIM);
    outline.lineTo(wall, ground);
    outline.lineTo(-wall, ground);
    outline.lineTo(-wall, RIM);
    outline.closePath();
    const mesh = new Mesh(new ExtrudeGeometry(outline, { depth: to - from, bevelEnabled: false, curveSegments: 8 }), kit.mat(color)); // prettier-ignore
    mesh.position.z = from;
    group.add(mesh);
  };
  cut(0.34, 0.06, LOOK.tub, BACK - 0.2, FRONT, 0.7);
  cut(0.12, 0, LOOK.enamel, BACK - 0.16, FRONT + 0.03, 0.05);
  const back = new Mesh(kit.plane, kit.mat(LOOK.enamel));
  back.scale.set(half * 2, RIM - floor, 1);
  back.position.set(0, (RIM + floor) / 2, BACK - 0.02);
  group.add(back);
  const rim = (from: Vector3, to: Vector3) => {
    group.add(kit.rod(kit.mat(LOOK.enamel), from, to, 0.17));
    for (const { x, y, z } of [from, to]) group.add(kit.blob(kit.mat(LOOK.enamel), 0.17, 0.17, 0.17, x, y, z)); // prettier-ignore
  };
  const [x, y] = [half + 0.17, RIM + 0.04];
  rim(new Vector3(-x, y, BACK - 0.1), new Vector3(x, y, BACK - 0.1));
  for (const side of [-1, 1]) {
    rim(new Vector3(side * x, y, BACK - 0.1), new Vector3(side * x, y, FRONT - 0.05));
    // Golden feet, like a lion's
    for (const z of [BACK + 0.2, FRONT - 0.35]) {
      const at = side * (half - 0.35);
      group.add(kit.blob(kit.mat(LOOK.gold), 0.32, 0.32, 0.28, at, floor - 0.44, z));
      for (const claw of [-0.2, 0, 0.2]) group.add(kit.blob(kit.mat(LOOK.gold), 0.12, 0.11, 0.16, at + claw, floor - FEET + 0.11, z + 0.2)); // prettier-ignore
    }
  }
  return group;
}
/** The mat under the bath; it lies on y = 0. */
export function buildMat(kit: Kit, half: number): Group {
  const group = new Group();
  const round = kit.shape('mat', () => new CylinderGeometry(1, 1, 1, 72));
  const oval = (color: string, wide: number, deep: number, high: number) => {
    const mesh = new Mesh(round, kit.mat(color));
    mesh.scale.set(wide, high, deep);
    mesh.position.y = high / 2;
    group.add(mesh);
  };
  oval(LOOK.rug, half * 0.92 + 0.22, 2.1, 0.05);
  oval(LOOK.rug2, half * 0.92, 1.9, 0.07);
  return group;
}
/** A golden tap at the wall. */
export function buildTap(kit: Kit): Group {
  const group = new Group();
  const [gold, dark] = [kit.mat(LOOK.gold, { roughness: 0.35 }), kit.mat(LOOK.gold2)];
  const rod = (from: readonly number[], to: readonly number[], r: number) =>
    group.add(kit.rod(gold, new Vector3(...(from as [number, number, number])), new Vector3(...(to as [number, number, number])), r)); // prettier-ignore
  rod([0, 0, 0], [0, 0, 0.75], 0.13);
  rod([0, 0.05, 0.72], [0, -0.32, 0.78], 0.13);
  rod([-0.5, 0, 0.12], [0.5, 0, 0.12], 0.1);
  group.add(kit.blob(gold, 0.15, 0.15, 0.15, 0, 0, 0.75));
  for (const side of [-1, 1]) {
    group.add(kit.blob(gold, 0.2, 0.2, 0.12, side * 0.5, 0, 0.16));
    group.add(kit.blob(kit.mat(side < 0 ? '#ff6f61' : '#4fa8e8'), 0.09, 0.09, 0.05, side * 0.5, 0, 0.28)); // prettier-ignore
  }
  group.add(kit.blob(dark, 0.26, 0.26, 0.05));
  return group;
}

/** A shelf on golden hooks; its top is at y = 0, from x = 0 to the right. */
export function buildShelf(kit: Kit, long: number): Group {
  const group = new Group();
  group.add(slab(kit, LOOK.wood, long, 0.16, 0.6 - WALL, long / 2, -0.08, WALL));
  group.add(slab(kit, LOOK.wood3, long, 0.05, 0.02, long / 2, -0.03, 0.6, 0.02));
  for (const x of [0.35, long - 0.35]) {
    group.add(kit.rod(kit.mat(LOOK.gold), new Vector3(x, -0.6, WALL), new Vector3(x, -0.16, 0.1), 0.045)); // prettier-ignore
    group.add(kit.blob(kit.mat(LOOK.gold), 0.09, 0.09, 0.05, x, -0.6, WALL + 0.04));
  }
  return group;
}

/** The raft: logs side by side, a mast and a sail. Its deck is at y = 0. */
export function buildRaft(kit: Kit, seats: number): Group {
  const group = new Group();
  const half = seats * SEAT + 0.62;
  const many = Math.round((half * 2) / 0.36);
  const r = half / many;
  for (let n = 0; n < many; n++) {
    const x = -half + r * (2 * n + 1);
    const wood = kit.mat(n % 2 ? LOOK.wood : LOOK.raft);
    group.add(kit.rod(wood, new Vector3(x, -r, -0.85), new Vector3(x, -r, 0.7), r));
    const end = new Mesh(kit.disc, kit.mat(LOOK.wood3));
    end.scale.setScalar(r * 0.8);
    end.position.set(x, -r, 0.71);
    const heart = end.clone();
    heart.material = kit.mat(LOOK.wood);
    heart.scale.setScalar(r * 0.35);
    heart.position.z = 0.72;
    group.add(end, heart);
  }
  for (const z of [-0.6, 0.45]) group.add(kit.rod(kit.mat(LOOK.sail), new Vector3(-half, 0.01, z), new Vector3(half, 0.01, z), 0.04)); // prettier-ignore
  group.add(kit.rod(kit.mat(LOOK.wood2), new Vector3(0, 0, -0.62), new Vector3(0, 1.85, -0.62), 0.06)); // prettier-ignore
  const flag = new Shape();
  flag.moveTo(0.06, 1.8);
  flag.lineTo(0.95, 1.52);
  flag.lineTo(0.06, 1.24);
  flag.closePath();
  const sail = new Mesh(new ExtrudeGeometry(flag, { depth: 0.04, bevelEnabled: false }), kit.mat(LOOK.sail2)); // prettier-ignore
  sail.position.z = -0.64;
  group.add(sail, kit.blob(kit.mat(LOOK.gold), 0.1, 0.1, 0.1, 0, 1.9, -0.62));
  // Where somebody can sit: a round cushion
  for (let n = -seats; n <= seats; n++)
    if (n) group.add(kit.can(kit.mat(Math.abs(n) % 2 ? LOOK.rug : LOOK.rug2), 0.4, 0.05, n * SEAT, 0.03, 0)); // prettier-ignore
  return group;
}

/** The board across the bath that carries the glass; its top is at y = 0, the glass at x = 0. */
export function buildBoard(kit: Kit, from: number, to: number): Group {
  const group = new Group();
  group.add(slab(kit, LOOK.wood2, to - from, 0.24, 2.6, (from + to) / 2, -0.12, -1.5));
  group.add(slab(kit, LOOK.wood, to - from, 0.06, 0.02, (from + to) / 2, -0.05, 1.1, 0.02));
  return group;
}
/** Where the duck wants to be: a step beside the glass, from x = 0 to the right, its top at y = 0. */
export function buildLedge(kit: Kit, long: number): Group {
  const group = new Group();
  group.add(slab(kit, LOOK.rug, long, 0.12, 2.6, long / 2, -0.06, -1.7, 0.05));
  group.add(slab(kit, LOOK.wood, long, 0.2, 2.5, long / 2, -0.22, -1.65));
  return group;
}
/** The glass: only its edges; the water in it is drawn by itself. */
export function buildGlass(kit: Kit, high: number): Group {
  const group = new Group();
  const pane = kit.mat('#ffffff', { roughness: 0.2 });
  const side = GLASS / 2 + 0.04;
  const [back, front] = [-0.62, 0.62];
  for (const x of [-side, side])
    for (const z of [back, front]) {
      group.add(kit.rod(pane, new Vector3(x, 0.04, z), new Vector3(x, high, z), 0.04));
      group.add(kit.blob(pane, 0.05, 0.05, 0.05, x, high, z));
    }
  for (const y of [0.04, high]) {
    for (const z of [back, front]) group.add(kit.rod(pane, new Vector3(-side, y, z), new Vector3(side, y, z), 0.04)); // prettier-ignore
    for (const x of [-side, side]) group.add(kit.rod(pane, new Vector3(x, y, back), new Vector3(x, y, front), 0.04)); // prettier-ignore
  }
  return group;
}
