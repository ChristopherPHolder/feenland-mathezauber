import {
  BoxGeometry,
  type BufferGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  Path,
  Shape,
  ShapeGeometry,
  TorusGeometry,
  Vector2,
} from 'three';
import { seeded } from '../../core/random';
import { solid } from '../../shared/bits/bits-solid';
import { roundRect } from '../../shared/three/heap';
import type { Kit } from '../../shared/three/toy-kit';
import type { Size } from './cog-gears';
import { COGS, LOOK } from './cog-look';
import { FLOOR } from './cog-layout';
import { cogOutline, type Corner, drumOf, holesOf } from './cog-turn';

/** Cogs lie on the table from here to there. */
export const COG = { low: 0.1, high: 0.36 } as const;
export const DRUM = 0.3;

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
/** Table corners (y towards the child) as a flat shape that looks up. */
export const lying = (corners: readonly Corner[]): BufferGeometry =>
  new ShapeGeometry(new Shape(corners.map(([x, y]) => new Vector2(x, -y)))).rotateX(-Math.PI / 2);

/** A cog, its middle at the origin, the first tooth pointing to +x. */
export function buildCog(kit: Kit, size: Size): Group {
  const all = new Group();
  const { face, dark } = COGS[size];
  const shape = new Shape(cogOutline(size).map(([x, y]) => new Vector2(x, -y)));
  for (const { x, y, r } of holesOf(size)) {
    const hole = new Path();
    hole.absarc(x, -y, r, 0, Math.PI * 2, true);
    shape.holes.push(hole);
  }
  const tall = COG.high - COG.low;
  const body = new Mesh(solid(shape, tall, 0.045), kit.mat(face));
  body.rotation.x = -Math.PI / 2;
  body.position.y = COG.low + 0.045;
  all.add(body);
  // A darker plate under it, so the holes have a ground, and a raised hub
  all.add(kit.can(kit.mat(dark), size * 0.8, 0.1, 0, COG.low, 0));
  const rim = new Mesh(new TorusGeometry(size * 0.8, 0.045, 6, 40), kit.mat(dark));
  rim.rotation.x = Math.PI / 2;
  rim.position.y = COG.high;
  all.add(rim);
  all.add(kit.can(kit.mat(dark), size * 0.2 + 0.1, 0.08, 0, COG.high + 0.02, 0));
  all.add(kit.can(kit.mat(LOOK.frame), size * 0.11 + 0.07, 0.1, 0, COG.high + 0.05, 0));
  return all;
}
/** What a belt runs round, on top of a cog. */
export function buildDrum(kit: Kit, size: Size): Group {
  const all = new Group();
  const r = drumOf(size);
  all.add(kit.can(kit.mat(LOOK.steel), r - 0.06, DRUM, 0, COG.high + DRUM / 2, 0));
  for (const y of [0, DRUM]) all.add(kit.can(kit.mat(LOOK.steel2), r + 0.09, 0.05, 0, COG.high + y, 0)); // prettier-ignore
  return all;
}
export function buildPeg(kit: Kit): Group {
  const all = new Group();
  all.add(kit.can(kit.mat(LOOK.frame2), 0.27, 0.1, 0, 0.05, 0));
  all.add(kit.can(kit.mat(LOOK.frame), 0.15, 0.5, 0, 0.25, 0));
  all.add(kit.blob(kit.mat(LOOK.peg), 0.15, 0.12, 0.15, 0, 0.5, 0));
  return all;
}

/** The axle that carries a cog upstairs. */
export function buildPost(kit: Kit): Group {
  const all = new Group();
  all.add(kit.can(kit.mat(LOOK.steel2), 0.34, 0.1, 0, 0.1, 0));
  all.add(kit.can(kit.mat(LOOK.steel), 0.2, FLOOR + 0.2, 0, FLOOR / 2 + 0.1, 0));
  return all;
}
/** The table of velvet in its golden frame, its middle at the origin. */
export function buildTable(kit: Kit, wide: number, deep: number): Group {
  const all = new Group();
  const [w, d] = [wide + 1, deep + 1];
  const slab = (color: string, sw: number, sd: number, high: number, top: number, r: number) => {
    const mesh = new Mesh(solid(roundRect(sw, sd, r), high, 0.04), kit.mat(color));
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = top - high + 0.04;
    all.add(mesh);
  };
  slab(LOOK.frame2, w + 0.5, d + 0.5, 0.42, 0.02, 0.6);
  slab(LOOK.frame, w + 0.28, d + 0.28, 0.42, 0.08, 0.5);
  slab(LOOK.velvet, w, d, 0.3, 0.095, 0.36);
  // Flowers woven into the velvet
  const random = seeded(Math.round(wide * 10 + deep));
  for (let x = -w / 2 + 0.7; x < w / 2 - 0.3; x += 1.45)
    for (let z = -d / 2 + 0.7; z < d / 2 - 0.3; z += 1.45)
      for (let n = 0; n < 5; n++) {
        const turn = (n / 5) * Math.PI * 2 + random();
        const petal = kit.blob(kit.mat(LOOK.velvet2), 0.13, 0.012, 0.075, x + Math.cos(turn) * 0.15, 0.095, z + Math.sin(turn) * 0.15); // prettier-ignore
        petal.rotation.y = -turn;
        all.add(petal);
      }
  // Golden studs along the frame
  const studs = (count: number, at: (t: number) => readonly [number, number]) => {
    for (let n = 0; n <= count; n++) {
      const [x, z] = at(n / count);
      all.add(kit.blob(kit.mat(LOOK.peg), 0.07, 0.05, 0.07, x, 0.09, z));
    }
  };
  for (const side of [-1, 1]) {
    studs(Math.round(w), (t) => [(t - 0.5) * (w - 0.6), side * (d / 2 + 0.07)]);
    studs(Math.round(d), (t) => [side * (w / 2 + 0.07), (t - 0.5) * (d - 0.6)]);
  }
  return all;
}
/** The drum with its pins that plays the tune; it lies along x. */
export function buildRoller(kit: Kit, long: number): Group {
  const all = new Group();
  const body = new Mesh(new CylinderGeometry(0.32, 0.32, long, 28), kit.mat(LOOK.steel));
  body.rotation.z = Math.PI / 2;
  all.add(body);
  for (const side of [-1, 1]) {
    const end = new Mesh(new CylinderGeometry(0.4, 0.4, 0.14, 28), kit.mat(LOOK.frame));
    end.rotation.z = Math.PI / 2;
    end.position.x = (side * long) / 2;
    all.add(end);
  }
  const random = seeded(7);
  const pins = Math.round(long * 9);
  for (let n = 0; n < pins; n++) {
    const turn = random() * Math.PI * 2;
    all.add(kit.blob(kit.mat(LOOK.frame2), 0.045, 0.06, 0.045, ((n + 0.5) / pins - 0.5) * (long - 0.3), Math.cos(turn) * 0.33, Math.sin(turn) * 0.33)); // prettier-ignore
  }
  return all;
}
/** The comb of metal teeth in front of it. */
export function buildComb(kit: Kit, long: number): Group {
  const all = new Group();
  const count = Math.round(long * 3.2);
  for (let n = 0; n < count; n++) {
    const t = (n + 0.5) / count;
    all.add(block(kit, n % 2 ? LOOK.steel : LOOK.steel2, (long / count) * 0.72, 0.06, 0.3 + t * 0.2, (t - 0.5) * long, 0.36, 0.42)); // prettier-ignore
  }
  all.add(block(kit, LOOK.frame, long + 0.1, 0.16, 0.16, 0, 0.36, 0.68));
  return all;
}
/** The wooden floor of the box. */
export function buildFloor(kit: Kit, w: number, d: number): Group {
  const all = new Group();
  const random = seeded(3);
  all.add(block(kit, '#5f2c17', w, 0.1, d, 0, -0.52, 0));
  for (let z = -d / 2; z < d / 2; z += 1.1) {
    let x = -w / 2 - random() * 3;
    while (x < w / 2) {
      const long = 3.5 + random() * 3;
      all.add(block(kit, random() < 0.5 ? LOOK.box : LOOK.box2, long - 0.05, 0.12, 1.05, x + long / 2, -0.46, z + 0.55)); // prettier-ignore
      x += long;
    }
  }
  return all;
}
/** A golden dish for a candle. */
export function buildDish(kit: Kit): Group {
  const all = new Group();
  all.add(kit.can(kit.mat(LOOK.frame2), 0.5, 0.08, 0, 0.12, 0));
  all.add(kit.can(kit.mat(LOOK.frame), 0.42, 0.1, 0, 0.17, 0));
  const grip = new Mesh(new TorusGeometry(0.16, 0.05, 8, 20), kit.mat(LOOK.frame));
  grip.position.set(0.58, 0.2, 0);
  grip.rotation.x = Math.PI / 2;
  all.add(grip);
  return all;
}
