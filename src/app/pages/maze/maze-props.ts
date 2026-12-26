import { BoxGeometry, ConeGeometry, Group, Mesh, TorusGeometry, Vector3 } from 'three';
import { seeded } from '../../core/random';
import type { Kit } from '../../shared/three/toy-kit';
import { HATCH, HATCH_WIDE, HIGH, LOOK, PIECE, shelvesOf, SPINES, waysOf } from './maze-look';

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
  // prettier-ignore
  const mesh = new Mesh(new BoxGeometry(w, h, d), kit.mat(color));
  mesh.position.set(x, y, z);
  return mesh;
};

/** A piece of floor with its shelves; the ways on it are a shape of their own, so they can glow. */
export function buildPiece(kit: Kit, open: number, look: number): Group {
  const all = new Group();
  const random = seeded(open * 31 + look);
  all.add(block(kit, LOOK.floor, PIECE, 0.14, PIECE, 0, -0.07, 0));
  const shelves = shelvesOf(open);
  shelves.forEach(({ x, z, w, d }, n) => {
    const high = HIGH - (n > 3 ? 0.035 : 0);
    all.add(block(kit, LOOK.wood, w, high, d, x, high / 2, z));
    // Books, seen from above and from the front
    const across = w >= d;
    const [long, deep] = across ? [w, d] : [d, w];
    let from = -long / 2 + 0.022;
    while (from < long / 2 - 0.05) {
      const thick = Math.min(0.045 + random() * 0.035, long / 2 - 0.02 - from);
      const color = SPINES[Math.floor(random() * SPINES.length)]!;
      const tall = 0.03 + random() * 0.045;
      const middle = from + thick / 2;
      const [bx, bz, bw, bd] = across
        ? [x + middle, z, thick - 0.008, deep - 0.05]
        : [x, z + middle, deep - 0.05, thick - 0.008];
      all.add(block(kit, color, bw, tall, bd, bx, high + tall / 2, bz));
      if (across && random() < 0.93) all.add(block(kit, color, thick - 0.01, high * 0.62, 0.02, bx, high * 0.52, z + d / 2 + 0.004)); // prettier-ignore
      from += thick;
    }
  });
  const [corner] = shelves;
  if (look === 1) {
    // A pot with a plant
    const { x, z } = corner!;
    all.add(kit.can(kit.mat('#d9774a'), 0.07, 0.09, x, HIGH + 0.1, z));
    for (const [dx, dz, s] of [[0, 0, 0.085], [0.06, 0.03, 0.06], [-0.06, 0.02, 0.06], [0, -0.06, 0.06]] as const) all.add(kit.blob(kit.mat(dx ? '#5faf4f' : '#7cc75f'), s, s, s, x + dx, HIGH + 0.2, z + dz)); // prettier-ignore
  } else if (look === 2) {
    // A candle
    const { x, z } = shelves[1]!;
    all.add(kit.can(kit.mat(LOOK.gold), 0.075, 0.02, x, HIGH + 0.07, z));
    all.add(kit.can(kit.mat('#fff3d2'), 0.035, 0.12, x, HIGH + 0.13, z));
    all.add(kit.blob(kit.mat('#ffb02e', { emissive: '#ff9a1f', emissiveIntensity: 1 }), 0.03, 0.055, 0.03, x, HIGH + 0.24, z)); // prettier-ignore
  } else if (look === 3) {
    // A globe
    const { x, z } = shelves[2]!;
    all.add(kit.can(kit.mat(LOOK.gold), 0.06, 0.03, x, HIGH + 0.08, z));
    all.add(kit.blob(kit.mat('#4fa8dc'), 0.085, 0.085, 0.085, x, HIGH + 0.18, z));
    all.add(kit.blob(kit.mat('#7cc75f'), 0.05, 0.04, 0.03, x - 0.02, HIGH + 0.2, z + 0.066));
  }
  return all;
}
/** The ways of a piece, flat on its floor. `wide` makes the seam under them. */
export function buildWays(kit: Kit, open: number, wide = 0): Group {
  const all = new Group();
  for (const { x, z, w, d } of waysOf(open)) all.add(block(kit, LOOK.way, w + wide, 0.012, d + wide, x, 0, z)); // prettier-ignore
  return all;
}

/** A hatch in the floor, with steps that lead down into the dark. */
export function buildHatch(kit: Kit): Group {
  const all = new Group();
  all.add(kit.can(kit.mat(HATCH.hole, { roughness: 1 }), HATCH_WIDE, 0.006, 0, 0.016, 0));
  for (const [n, z] of [-0.085, -0.03, 0.025, 0.08].entries()) all.add(block(kit, HATCH.step, 0.24 - Math.abs(n - 1) * 0.045, 0.006, 0.026, 0, 0.022 - n * 0.0005, z)); // prettier-ignore
  const rim = new Mesh(new TorusGeometry(HATCH_WIDE, 0.03, 8, 36), kit.mat(HATCH.rim, { emissive: HATCH.rim, emissiveIntensity: 0.35 })); // prettier-ignore
  rim.rotation.x = -Math.PI / 2;
  rim.position.y = 0.022;
  all.add(rim);
  return all;
}

/** The frame the pieces slide in. */
export function buildRim(kit: Kit, size: number): Group {
  const all = new Group();
  const wide = size + 0.24;
  all.add(block(kit, LOOK.rim, wide + 0.12, 0.12, wide + 0.12, 0, -0.17, 0));
  for (const side of [-1, 1]) {
    all.add(block(kit, LOOK.rim2, wide + 0.12, 0.05, 0.07, 0, -0.1, (side * wide) / 2));
    all.add(block(kit, LOOK.rim2, 0.07, 0.05, wide + 0.12, (side * wide) / 2, -0.1, 0));
  }
  return all;
}
/** The floor of the hall: long planks, none quite like the next. */
export function buildPlanks(kit: Kit, wide: number, deep: number): Group {
  const all = new Group();
  const random = seeded(3);
  const colors = [LOOK.plank, LOOK.plank2, '#84532f', '#916040'];
  for (let z = -deep; z < deep; z += 0.55)
    for (let x = -wide - random() * 2; x < wide;) {
      const long = 1.8 + random() * 1.6;
      const mesh = new Mesh(kit.plane, kit.mat(colors[Math.floor(random() * 4)]!));
      mesh.scale.set(long - 0.03, 0.52, 1);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(x + long / 2, 0, z);
      all.add(mesh);
      x += long;
    }
  return all;
}

const bookcase = (kit: Kit, seed: number): Group => {
  const all = new Group();
  const random = seeded(seed + 40);
  const [w, h, d] = [1.2, 1.5, 0.36];
  all.add(block(kit, LOOK.wood, w, h, d, 0, h / 2, 0));
  all.add(block(kit, LOOK.wood2, w + 0.1, 0.08, d + 0.08, 0, h, 0));
  for (let row = 0; row < 3; row++) {
    const y = 0.1 + row * 0.47;
    all.add(block(kit, '#3d2115', w - 0.12, 0.38, 0.02, 0, y + 0.2, d / 2));
    let x = -w / 2 + 0.08;
    while (x < w / 2 - 0.12) {
      const thick = 0.06 + random() * 0.06;
      const tall = 0.24 + random() * 0.12;
      if (random() < 0.92) all.add(block(kit, SPINES[Math.floor(random() * SPINES.length)]!, thick - 0.01, tall, 0.08, x + thick / 2, y + tall / 2 + 0.01, d / 2 + 0.02)); // prettier-ignore
      x += thick;
    }
  }
  return all;
};
const heap = (kit: Kit, seed: number): Group => {
  const all = new Group();
  const random = seeded(seed + 70);
  let y = 0;
  const count = 4 + Math.floor(random() * 4);
  for (let n = 0; n < count; n++) {
    const thick = 0.08 + random() * 0.05;
    const book = block(kit, SPINES[Math.floor(random() * SPINES.length)]!, 0.5, thick, 0.36, 0, y + thick / 2, 0); // prettier-ignore
    const pages = block(kit, LOOK.cream, 0.47, thick * 0.66, 0.37, 0.02, y + thick / 2, 0);
    const turn = (random() - 0.5) * 0.7;
    book.rotation.y = turn;
    pages.rotation.y = turn;
    all.add(book, pages);
    y += thick;
  }
  return all;
};
const lamp = (kit: Kit): Group => {
  const all = new Group();
  all.add(kit.can(kit.mat(LOOK.gold), 0.2, 0.05, 0, 0.03, 0));
  all.add(kit.rod(kit.mat(LOOK.gold), v(0, 0, 0), v(0, 1.05, 0), 0.03));
  const shade = new Mesh(new ConeGeometry(0.32, 0.34, 18, 1, true), kit.mat('#ffd98a', { emissive: '#ffb84a', emissiveIntensity: 0.8 })); // prettier-ignore
  shade.position.y = 1.12;
  all.add(shade, kit.blob(kit.mat('#fff3c4', { emissive: '#ffe9a8', emissiveIntensity: 1 }), 0.09, 0.09, 0.09, 0, 1.02, 0)); // prettier-ignore
  return all;
};
const chair = (kit: Kit, color: string, dark: string): Group => {
  const all = new Group();
  all.add(kit.blob(kit.mat(dark), 0.46, 0.22, 0.42, 0, 0.2, 0));
  all.add(kit.blob(kit.mat(color), 0.38, 0.15, 0.36, 0, 0.34, 0.06));
  all.add(kit.blob(kit.mat(color), 0.44, 0.5, 0.16, 0, 0.52, -0.3));
  for (const side of [-1, 1]) all.add(kit.blob(kit.mat(dark), 0.13, 0.2, 0.34, side * 0.42, 0.4, 0.02)); // prettier-ignore
  return all;
};
const globe = (kit: Kit): Group => {
  const all = new Group();
  all.add(kit.can(kit.mat(LOOK.wood), 0.22, 0.05, 0, 0.03, 0));
  all.add(kit.rod(kit.mat(LOOK.wood2), v(0, 0, 0), v(0, 0.42, 0), 0.04));
  all.add(kit.blob(kit.mat('#4fa8dc'), 0.32, 0.32, 0.32, 0, 0.74, 0));
  for (const [x, y, z, s] of [[-0.1, 0.86, 0.26, 0.13], [0.14, 0.7, 0.27, 0.12], [0.05, 1.0, 0.1, 0.12]] as const) all.add(kit.blob(kit.mat('#7cc75f'), s, s * 0.8, s * 0.5, x, y, z)); // prettier-ignore
  const ring = new Mesh(new TorusGeometry(0.36, 0.025, 8, 28), kit.mat(LOOK.gold));
  ring.position.y = 0.74;
  ring.rotation.y = 0.5;
  all.add(ring);
  return all;
};
const plant = (kit: Kit): Group => {
  const all = new Group();
  all.add(kit.can(kit.mat('#d9774a'), 0.2, 0.3, 0, 0.15, 0));
  for (let n = 0; n < 9; n++) {
    const turn = n * 2.4;
    const far = 0.1 + (n % 3) * 0.08;
    all.add(kit.blob(kit.mat(n % 2 ? '#5faf4f' : '#7cc75f'), 0.17, 0.11, 0.17, Math.cos(turn) * far, 0.42 + (n % 4) * 0.12, Math.sin(turn) * far)); // prettier-ignore
  }
  return all;
};
/** What stands around in the hall. */
export const FURNITURE = 9;
export function buildFurniture(kit: Kit, look: number): Group {
  if (look === 3) return lamp(kit);
  if (look === 4) return chair(kit, '#c8505f', '#a13a4a');
  if (look === 5) return globe(kit);
  if (look === 6) return plant(kit);
  if (look === 7) return chair(kit, '#4f9a8a', '#357a6c');
  return heap(kit, look);
}
export const buildBookcase = bookcase;

/** One half of a flying book: it opens along the z axis. */
export function buildWing(kit: Kit, color: string): Group {
  const all = new Group();
  all.add(block(kit, color, 0.2, 0.02, 0.3, 0.1, 0, 0));
  all.add(block(kit, LOOK.cream, 0.18, 0.03, 0.27, 0.095, 0.024, 0));
  return all;
}
