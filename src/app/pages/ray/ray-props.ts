import {
  BoxGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  OctahedronGeometry,
  TorusGeometry,
  Vector3,
} from 'three';
import { seeded } from '../../core/random';
import type { Kit } from '../../shared/three/toy-kit';
import { BEAM } from './ray-beam';
import { GLASS, LOOK } from './ray-look';
import type { Tint } from './ray-optics';

const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
const block = (
  kit: Kit,
  color: string,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
) => {
  const mesh = new Mesh(new BoxGeometry(w, h, d), kit.mat(color));
  mesh.position.set(x, y, z);
  return mesh;
};
/** How high the walls are behind, beside and in front. */
export const WALL = { back: 0.86, side: 0.56, front: 0.24 } as const;

/** The floor and the walls of a hall, its middle at the origin, one unit for a cell. */
export function buildHall(kit: Kit, cols: number, rows: number): Group {
  const all = new Group();
  const random = seeded(cols * 10 + rows);
  const [w, d] = [cols / 2, rows / 2];
  all.add(block(kit, LOOK.joint, cols + 0.1, 0.2, rows + 0.1, 0, -0.13, 0));
  for (let x = 0; x < cols; x++)
    for (let y = 0; y < rows; y++) {
      const color = (x + y) % 2 ? LOOK.tile : LOOK.tile2;
      all.add(block(kit, color, 0.95, 0.1, 0.95, x + 0.5 - w, -0.05, y + 0.5 - d));
      // Moss in a corner of a tile
      if (random() < 0.26)
        for (let n = 0; n < 3; n++)
          all.add(kit.blob(kit.mat(n % 2 ? LOOK.moss : LOOK.moss2), 0.05 + random() * 0.06, 0.012, 0.04 + random() * 0.05, x + 0.1 + n * 0.09 - w, 0.004, y + 0.1 + random() * 0.12 - d)); // prettier-ignore
    }
  // Big old blocks, none like the next
  const wall = (fromX: number, fromZ: number, toX: number, toZ: number, high: number) => {
    const long = Math.hypot(toX - fromX, toZ - fromZ);
    const count = Math.round(long / 0.62);
    const flat = toZ === fromZ;
    const layers = Math.max(1, Math.round(high / 0.29));
    for (let layer = 0; layer < layers; layer++)
      for (let n = 0; n < count; n++) {
        const t = (n + 0.5) / count;
        const size = (long / count) * 0.965;
        const deep = 0.36 + random() * 0.05;
        const tall = high / layers;
        const [x, z] = [fromX + (toX - fromX) * t, fromZ + (toZ - fromZ) * t];
        const color = random() < 0.4 ? LOOK.wall2 : LOOK.wall;
        all.add(block(kit, color, flat ? size : deep, tall * 0.94, flat ? deep : size, x, tall * (layer + 0.47), z)); // prettier-ignore
        // Moss and little ferns on the ridge
        if (layer === layers - 1 && random() < 0.4)
          for (let k = 0; k < 4; k++) {
            const by = (random() - 0.5) * size * 0.8;
            const wide = (random() - 0.5) * 0.26;
            all.add(kit.blob(kit.mat([LOOK.moss, LOOK.moss2, LOOK.leaf][k % 3]!), 0.07 + random() * 0.05, 0.05, 0.06 + random() * 0.04, x + (flat ? by : wide), high * 0.97, z + (flat ? wide : by))); // prettier-ignore
          }
      }
  };
  const [side, back, front] = [w + 0.27, -d - 0.27, d + 0.27];
  wall(-side - 0.2, back, side + 0.2, back, WALL.back);
  wall(-side, back + 0.2, -side, front - 0.2, WALL.side);
  wall(side, back + 0.2, side, front - 0.2, WALL.side);
  wall(-side - 0.2, front, side + 0.2, front, WALL.front);
  // A tower with a golden dome at every corner, and a band of mosaic along the wall at the back
  for (const [x, z, high] of [
    [-side, back, 1.12],
    [side, back, 1.12],
    [-side, front, 0.62],
    [side, front, 0.62],
  ] as const) {
    // prettier-ignore
    all.add(kit.can(kit.mat(LOOK.wall), 0.33, high, x, high / 2, z));
    all.add(kit.can(kit.mat(LOOK.wall2), 0.38, 0.08, x, high, z));
    all.add(kit.can(kit.mat(LOOK.tile3), 0.345, 0.1, x, high * 0.72, z));
    all.add(kit.blob(kit.mat(LOOK.gold), 0.3, 0.34, 0.3, x, high + 0.14, z));
    all.add(kit.blob(kit.mat('#fff0b8'), 0.075, 0.075, 0.075, x, high + 0.52, z));
  }
  for (let n = 0; n < cols * 3; n++) {
    const x = -w + (n + 0.5) / 3;
    all.add(block(kit, [LOOK.tile3, LOOK.gold, LOOK.tile4][n % 3]!, 0.2, 0.15, 0.03, x, 0.42, back + 0.215)); // prettier-ignore
  }
  // Ivy that hangs over the wall
  for (let n = 0; n < cols * 2; n++) {
    const x = -w + random() * cols;
    const long = 0.2 + random() * 0.4;
    for (let k = 0; k < 4; k++)
      all.add(kit.blob(kit.mat(k % 2 ? LOOK.leaf : LOOK.leaf2), 0.065, 0.055, 0.035, x + (random() - 0.5) * 0.1, WALL.back + 0.02 - (long * k) / 3, back + 0.23)); // prettier-ignore
  }
  return all;
}
/** The gate light comes in through; it faces +x, and its middle is on the line of the wall. */
export function buildGate(kit: Kit, high: number, roof: boolean): Group {
  const all = new Group();
  for (const z of [-0.42, 0.42]) {
    all.add(kit.can(kit.mat(LOOK.wall), 0.13, high, 0, high / 2, z));
    all.add(kit.can(kit.mat(LOOK.gold), 0.17, 0.07, 0, high, z));
    all.add(kit.can(kit.mat(LOOK.gold), 0.17, 0.07, 0, 0.04, z));
  }
  if (roof) {
    all.add(block(kit, LOOK.wall, 0.4, 0.13, 1.16, 0, high + 0.08, 0));
    all.add(block(kit, LOOK.gold, 0.44, 0.05, 1.2, 0, high + 0.16, 0));
  }
  return all;
}
/** The shutter in the gate: boards, and an iron bar across. */
export function buildShutter(kit: Kit, high: number): Group {
  const all = new Group();
  for (let n = 0; n < 4; n++)
    all.add(block(kit, n % 2 ? LOOK.wood : '#9c6a40', 0.1, high * 0.94, 0.155, 0, high * 0.47, -0.24 + n * 0.16)); // prettier-ignore
  for (const y of [0.3, 0.75]) all.add(block(kit, '#5b5470', 0.13, 0.05, 0.64, 0, high * y, 0));
  return all;
}

/** What a mirror stands on, and what is left when there is none. */
export function buildStand(kit: Kit): Group {
  const all = new Group();
  all.add(kit.can(kit.mat(LOOK.stone2), 0.3, 0.05, 0, 0.025, 0));
  all.add(kit.can(kit.mat(LOOK.stone), 0.25, 0.06, 0, 0.05, 0));
  return all;
}
/** The place where a mirror can be put: a ring in the floor with a plus in it. */
export function buildPlace(kit: Kit): Group {
  const all = new Group();
  const ring = new Mesh(new TorusGeometry(0.29, 0.035, 8, 30), kit.mat(LOOK.bronze));
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.06;
  all.add(ring, kit.can(kit.mat('#fff3cf'), 0.27, 0.05, 0, 0.025, 0));
  all.add(block(kit, LOOK.bronze2, 0.26, 0.03, 0.07, 0, 0.06, 0));
  all.add(block(kit, LOOK.bronze2, 0.07, 0.03, 0.26, 0, 0.06, 0));
  return all;
}
/** A round bronze mirror that shines on both sides, across x. */
export function buildMirror(kit: Kit): Group {
  const all = new Group();
  const bronze = kit.mat(LOOK.bronze);
  all.add(kit.rod(kit.mat(LOOK.bronze2), v(0, 0.05, 0), v(0, 0.2, 0), 0.07, 0.045));
  const rim = new Mesh(new BoxGeometry(0.86, 0.5, 0.075), bronze);
  rim.position.y = BEAM;
  const face = new Mesh(new BoxGeometry(0.74, 0.38, 0.095), kit.mat(LOOK.face));
  face.position.y = BEAM;
  all.add(rim, face);
  // A strip of brightness on the glass, and a knob at both ends
  for (const z of [-0.05, 0.05]) {
    const strip = new Mesh(new BoxGeometry(0.07, 0.34, 0.004), kit.mat('#ffffff'));
    strip.position.set(-0.16, BEAM, z);
    strip.rotation.z = -0.4;
    all.add(strip);
  }
  for (const x of [-0.43, 0.43]) all.add(kit.blob(kit.mat('#ffcf5e'), 0.055, 0.055, 0.055, x, BEAM + 0.25, 0)); // prettier-ignore
  return all;
}
/** The frame of a crystal pane; the pane itself is see-through. */
export function buildPaneFrame(kit: Kit): Group {
  const all = new Group();
  const silver = kit.mat(LOOK.silver);
  all.add(kit.rod(kit.mat('#9aa7bd'), v(0, 0.05, 0), v(0, 0.2, 0), 0.07, 0.045));
  const corners = [v(-0.43, BEAM - 0.24, 0), v(0.43, BEAM - 0.24, 0), v(0.43, BEAM + 0.24, 0), v(-0.43, BEAM + 0.24, 0)]; // prettier-ignore
  corners.forEach((from, n) => {
    all.add(kit.rod(silver, from, corners[(n + 1) % 4]!, 0.038));
    all.add(kit.blob(silver, 0.05, 0.05, 0.05, from.x, from.y, 0));
  });
  return all;
}
/** A broken pillar with moss on it: no light gets through. */
export function buildPillar(kit: Kit): Group {
  const all = new Group();
  all.add(block(kit, LOOK.stone2, 0.72, 0.12, 0.72, 0, 0.06, 0));
  all.add(new Mesh(new CylinderGeometry(0.27, 0.31, 0.62, 12), kit.mat(LOOK.stone)));
  all.children.at(-1)!.position.y = 0.42;
  for (let n = 0; n < 6; n++) {
    const turn = (n / 6) * Math.PI * 2;
    all.add(block(kit, LOOK.stone2, 0.05, 0.6, 0.05, Math.cos(turn) * 0.28, 0.42, Math.sin(turn) * 0.28)); // prettier-ignore
  }
  all.add(kit.blob(kit.mat(LOOK.moss), 0.28, 0.07, 0.28, 0, 0.73, 0));
  all.add(kit.blob(kit.mat(LOOK.leaf), 0.1, 0.07, 0.09, 0.14, 0.78, 0.08));
  all.add(kit.blob(kit.mat('#ff8fc0'), 0.05, 0.05, 0.05, -0.08, 0.81, 0.1));
  return all;
}
/** A round old boulder that makes shade. */
export function buildStone(kit: Kit): Group {
  const all = new Group();
  all.add(kit.blob(kit.mat(LOOK.stone), 0.37, 0.4, 0.34, 0, 0.36, 0));
  all.add(kit.blob(kit.mat(LOOK.stone2), 0.2, 0.17, 0.18, 0.25, 0.17, 0.17));
  all.add(kit.blob(kit.mat(LOOK.stone2), 0.17, 0.13, 0.16, -0.26, 0.14, 0.15));
  all.add(kit.blob(kit.mat(LOOK.moss), 0.27, 0.11, 0.25, -0.04, 0.7, -0.02));
  all.add(kit.blob(kit.mat(LOOK.moss2), 0.13, 0.1, 0.12, 0.2, 0.6, 0.1));
  all.add(kit.blob(kit.mat('#ff8fc0'), 0.05, 0.05, 0.05, -0.1, 0.81, 0.08));
  return all;
}
/** The two bars a mirror slides on, `long` cells from its first place to its last along x. */
export function buildRail(kit: Kit, long: number): Group {
  const all = new Group();
  for (let n = 0; n <= long * 4; n++)
    all.add(block(kit, LOOK.wood, 0.07, 0.03, 0.44, n / 4 - long / 2, 0.015, 0));
  for (const z of [-0.14, 0.14]) all.add(block(kit, '#8d98a8', long + 0.3, 0.045, 0.045, 0, 0.045, z)); // prettier-ignore
  for (const x of [-1, 1]) all.add(block(kit, LOOK.gold, 0.06, 0.12, 0.4, x * (long / 2 + 0.24), 0.06, 0)); // prettier-ignore
  // A golden dot for every place where it stops
  for (let n = 0; n <= long; n++) all.add(kit.can(kit.mat(LOOK.gold), 0.075, 0.02, n - long / 2, 0.035, 0)); // prettier-ignore
  return all;
}
/** The little cart under a mirror on rails. */
export function buildCart(kit: Kit): Group {
  const all = new Group();
  all.add(block(kit, LOOK.bronze2, 0.36, 0.08, 0.36, 0, 0.12, 0));
  for (const x of [-0.13, 0.13])
    for (const z of [-0.16, 0.16]) {
      const wheel = kit.can(kit.mat('#5b5470'), 0.065, 0.04, x, 0.085, z);
      wheel.rotation.x = Math.PI / 2;
      all.add(wheel);
    }
  return all;
}
/** The plate under a mirror that hangs on a chain. */
export function buildPlate(kit: Kit, color: string): Group {
  const all = new Group();
  all.add(kit.can(kit.mat(color), 0.41, 0.045, 0, 0.022, 0));
  return all;
}
/**
 * A prism: light goes in where the golden arrow points, and every other side has the sign of the
 * colour that comes out there. `sides` are steps on the ground.
 */
export function buildPrism(
  kit: Kit,
  sides: readonly { readonly x: number; readonly z: number; readonly tint: Tint | null }[],
): Group {
  // prettier-ignore
  const all = new Group();
  all.add(kit.can(kit.mat(LOOK.stone2), 0.4, 0.06, 0, 0.03, 0));
  const glass = new Mesh(new CylinderGeometry(0.02, 0.27, 0.5, 4, 1), kit.mat('#f1f7ff', { roughness: 0.1 })); // prettier-ignore
  glass.position.y = 0.32;
  all.add(glass);
  for (const { x, z, tint } of sides) {
    if (tint) {
      all.add(block(kit, GLASS[tint], x ? 0.12 : 0.34, 0.09, z ? 0.12 : 0.34, x * 0.32, 0.06, z * 0.32)); // prettier-ignore
      const sign = buildSign(kit, tint);
      sign.scale.multiplyScalar(0.21);
      sign.position.set(x * 0.36, 0.19, z * 0.36);
      all.add(sign);
      continue;
    }
    const gold = kit.mat(LOOK.gold);
    for (const side of [-1, 1])
      all.add(kit.rod(gold, v(x * 0.24, 0.09, z * 0.24), v(x * 0.44 + z * 0.15 * side, 0.09, z * 0.44 + x * 0.15 * side), 0.04)); // prettier-ignore
  }
  return all;
}
/** The sign of a colour, about one unit big and lying nowhere: a ball, a cube on its tip, a cone. */
export function buildSign(kit: Kit, tint: Tint): Mesh {
  const material = kit.mat(GLASS[tint]);
  if (tint === 'red') return kit.blob(material, 0.5, 0.5, 0.5);
  if (tint === 'blue') return new Mesh(new OctahedronGeometry(0.62), material);
  return kit.rod(material, v(0, -0.45, 0), v(0, 0.5, 0), 0.55, 0.02);
}
/** The lantern round a piece of coloured glass. */
export function buildLantern(kit: Kit, tint: Tint): Group {
  const all = new Group();
  const [low, high, half] = [0.1, 0.72, 0.29];
  all.add(block(kit, LOOK.stone2, 0.7, 0.1, 0.7, 0, 0.05, 0));
  for (const x of [-half, half])
    for (const z of [-half, half]) all.add(block(kit, LOOK.bronze2, 0.07, high - low, 0.07, x, (low + high) / 2, z)); // prettier-ignore
  for (const [x, z, w, d] of [
    [0, -half, 0.65, 0.07],
    [0, half, 0.65, 0.07],
    [-half, 0, 0.07, 0.65],
    [half, 0, 0.07, 0.65],
  ] as const)
    // prettier-ignore
    all.add(block(kit, LOOK.bronze2, w, 0.07, d, x, high, z));
  const sign = buildSign(kit, tint);
  sign.scale.multiplyScalar(0.3);
  sign.position.y = high + 0.14;
  all.add(sign);
  return all;
}
/** What an animal sits on; the sign says which light it waits for. */
export function buildPlinth(kit: Kit, tint: Tint | null): Group {
  const all = new Group();
  all.add(kit.can(kit.mat(tint ? GLASS[tint] : LOOK.stone2), 0.44, 0.08, 0, 0.04, 0));
  all.add(kit.can(kit.mat(LOOK.stone), 0.38, 0.06, 0, 0.1, 0));
  if (tint) {
    const sign = buildSign(kit, tint);
    sign.scale.multiplyScalar(0.24);
    sign.position.set(0.33, 0.2, 0.3);
    all.add(sign);
  }
  return all;
}

/** Big leaves and ferns of the jungle, in a few kinds. */
export function buildPlant(kit: Kit, look: number): Group {
  const all = new Group();
  const random = seeded(look * 7 + 3);
  const [one, two] = look % 2 ? [LOOK.leaf, '#57b05c'] : [LOOK.leaf2, '#3f9468'];
  const count = 6 + (look % 3) * 2;
  for (let n = 0; n < count; n++) {
    const turn = (n / count) * Math.PI * 2 + random() * 0.4;
    const long = 0.42 + random() * 0.3;
    const leaf = kit.blob(kit.mat(n % 2 ? one! : two!), long / 2, 0.03, 0.12 + random() * 0.05);
    const arm = new Group();
    leaf.position.x = long / 2;
    leaf.rotation.z = 0.1;
    arm.add(leaf);
    arm.rotation.set(0, turn, 0.35 + random() * 0.5, 'YXZ');
    arm.position.y = 0.05;
    all.add(arm);
  }
  if (look % 3 === 0)
    for (let n = 0; n < 3; n++)
      all.add(kit.blob(kit.mat(['#ff7fae', '#ffd23e', '#ff8a5c'][n]!), 0.07, 0.07, 0.07, (random() - 0.5) * 0.4, 0.4 + random() * 0.15, random() * 0.2)); // prettier-ignore
  return all;
}
