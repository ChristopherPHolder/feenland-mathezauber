import { BoxGeometry, Group, Mesh, RingGeometry } from 'three';
import { solids } from '../../shared/bits/bits-solid';
import { ball, box, line } from '../../shared/bits/bits';
import type { Kit } from '../../shared/three/toy-kit';
import { LOOK } from './agent-look';
import { darker } from './agent-pictures';

const block = (kit: Kit, color: string, [w, h, d]: readonly [number, number, number], x: number, y: number, z: number) => {
  const mesh = new Mesh(new BoxGeometry(w, h, d), kit.mat(color, { roughness: 0.9 }));
  mesh.position.set(x, y, z);
  return mesh;
}; // prettier-ignore

/** The wall of the attic: boards side by side, and the beams of the roof in front of them. */
export function buildWall(kit: Kit, wide: number, high: number, board: number): Group {
  const all = new Group();
  const count = Math.ceil(wide / board / 2);
  for (let n = -count; n <= count; n++)
    all.add(block(kit, n % 2 ? LOOK.wall : LOOK.wall2, [board * 0.97, high * 2, 0.2], n * board, high / 2, 0)); // prettier-ignore
  return all;
}
/** Two beams that meet above the picture. */
export function buildRoof(kit: Kit, wide: number, high: number, thick: number): Group {
  const all = new Group();
  for (const side of [-1, 1]) {
    const beam = block(kit, LOOK.beam, [wide * 0.9, thick, thick], side * wide * 0.42, high * 0.86, 0); // prettier-ignore
    beam.rotation.z = side * -0.62;
    all.add(beam);
  }
  return all;
}
/** The table the machine stands on; its top is at y = 0. */
export function buildTable(kit: Kit, wide: number, deep: number): Group {
  const all = new Group();
  all.add(block(kit, LOOK.table, [wide, 0.24, 2.6], 0, -0.12, -0.7));
  const board = 1.5;
  const count = Math.ceil(wide / board / 2);
  for (let n = -count; n <= count; n++)
    all.add(block(kit, n % 2 ? LOOK.front : darker(LOOK.front, 0.92), [board * 0.98, deep, 0.2], n * board, -0.24 - deep / 2, 0.3)); // prettier-ignore
  return all;
}
/** A round window with a cross; the night is behind it. One unit is its radius. */
export function buildWindow(kit: Kit): Group {
  const all = new Group();
  const ring = new Mesh(new RingGeometry(0.88, 1.12, 40), kit.mat(LOOK.beam));
  ring.position.z = 0.12;
  const night = new Mesh(new RingGeometry(0, 0.95, 40), kit.mat(LOOK.night));
  night.position.z = 0.02;
  all.add(night, ring);
  return all;
}
/** Things that stand about in an attic, at the sides of the table. About one and a half units high. */
export const CLUTTER = 4;
export function buildClutter(kit: Kit, kind: number): Group {
  const books = ['#e5463f', '#4a90e2', '#ffcf33', '#58b947'];
  switch (kind) {
    case 0:
      return solids(
        kit,
        books.map((color, n) => box(color, (n % 2) * 0.1 - 0.05, -0.14 - n * 0.27, 1.5 - n * 0.14, 0.25, { r: 0.05, z: -0.9, deep: 0.8 })), // prettier-ignore
      );
    case 1:
      // A globe
      return solids(kit, [
        ball('#8a5a34', 0, -0.08, 0.9, 0.2, { z: -0.6, deep: 0.44 }),
        line('#8a5a34', [0, -0.1], [0, -0.42], 0.12, { z: -0.6, deep: 0.1 }),
        ball('#4a90e2', 0, -0.92, 1.1, 1.1, { z: -0.6, deep: 0.55 }),
        ball('#58b947', -0.16, -1.02, 0.5, 0.42, { z: -0.24, deep: 0.2 }),
        ball('#58b947', 0.2, -0.74, 0.36, 0.3, { z: -0.24, deep: 0.2 }),
      ]);
    case 2:
      // A box with rolled maps
      return solids(kit, [
        box('#b98048', 0, -0.42, 1.3, 0.84, { r: 0.05, z: -1, deep: 0.9 }),
        box('#8a5a34', 0, -0.78, 1.36, 0.12, { r: 0.03, z: -1.02, deep: 0.95 }),
        ...[-0.36, 0, 0.32].map((x, n) => line('#fff8e4', [x, -0.8], [x * 1.5, -1.45 - (n % 2) * 0.2], 0.2, { z: -0.6, deep: 0.1 })), // prettier-ignore
      ]);
    default:
      // A candle in a jar
      return solids(kit, [
        box('#7fa7c4', 0, -0.36, 0.6, 0.72, { r: 0.16, z: -0.7, deep: 0.6 }),
        box('#fff8e4', 0, -0.8, 0.26, 0.4, { r: 0.08, z: -0.52, deep: 0.26 }),
        ball('#ffcf33', 0, -1.16, 0.2, 0.36, { z: -0.4, deep: 0.1 }),
      ]);
  }
}
