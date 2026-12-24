import { describe, expect, it } from 'vite-plus/test';
import {
  edgesAlike,
  faceFor,
  facesShaped,
  fitsPrint,
  type FlatId,
  PART_KINDS,
  partCount,
  printsOf,
  SOLID_IDS,
  type SolidId,
  SOLIDS,
} from './solid-shapes';

/** The school book's own numbers, pages 57 and 202. */
const BOOK: Partial<Record<SolidId, readonly [corners: number, edges: number, faces: number]>> = {
  cube: [8, 12, 6],
  bar: [8, 12, 6],
  brick: [8, 12, 6],
  pyramid: [5, 8, 5],
};

describe('the glass solids', () => {
  it('have the corners, edges and faces of the school book', () => {
    for (const id of SOLID_IDS)
      expect(PART_KINDS.map((kind) => partCount(id, kind))).toEqual(BOOK[id] ?? [null, null, null]);
  });

  it('are closed: every edge joins exactly two faces, and all faces look outwards', () => {
    for (const id of SOLID_IDS) {
      const { body, flatFaces } = SOLIDS[id];
      if (!body) continue;
      expect(body.corners.length - body.edges.length + body.faces.length).toBe(2);
      for (const [a, b] of body.edges)
        expect(body.faces.filter((face) => face.includes(a) && face.includes(b))).toHaveLength(2);
      body.faces.forEach((face, index) => {
        const [x, y, z] = body.corners[face[0]!]!;
        const [nx, ny, nz] = flatFaces[index]!.normal;
        expect(x * nx + y * ny + z * nz).toBeGreaterThan(0);
      });
    }
  });

  it('never ask for parts of a round solid, only whether it rolls and its flat faces', () => {
    for (const id of ['cylinder', 'cone', 'sphere'] as const) {
      expect(SOLIDS[id].rolls).toBe(true);
      expect(edgesAlike(id)).toBeNull();
    }
    expect(facesShaped('cylinder', 'circle')).toBe(2);
    expect(facesShaped('cone', 'circle')).toBe(1);
    expect(SOLIDS.sphere.flatFaces).toHaveLength(0);
  });

  it('have equally long edges only on the cube', () => {
    expect(SOLID_IDS.filter((id) => edgesAlike(id))).toEqual(['cube']);
  });

  it('leave prints that fit every solid with such a face, and no other', () => {
    const owners = (shape: FlatId) => {
      const prints = SOLID_IDS.flatMap((id) => printsOf(id)).filter((p) => p.shape === shape);
      return prints.map((print) => SOLID_IDS.filter((id) => fitsPrint(id, print)));
    };
    // The cube, the cuboid with square ends and the pyramid stand on the very same square.
    for (const fits of owners('square')) expect(fits).toEqual(['cube', 'bar', 'pyramid']);
    for (const fits of owners('circle')) expect(fits).toEqual(['cylinder', 'cone']);
    for (const fits of owners('triangle')) expect(fits).toEqual(['pyramid']);
    // Every rectangle belongs to one cuboid alone.
    expect(owners('rectangle')).toEqual([['bar'], ['brick'], ['brick'], ['brick']]);
  });

  it('hold up the face that fits, else one that shows why it does not', () => {
    const [square] = printsOf('cube');
    expect(faceFor('bar', square!)!.print.shape).toBe('square');
    expect(faceFor('pyramid', square!)!.print.shape).toBe('square');
    expect(faceFor('brick', square!)!.print.shape).toBe('rectangle');
    expect(faceFor('cylinder', square!)!.print.shape).toBe('circle');
    expect(faceFor('sphere', square!)).toBeNull();
  });
});
