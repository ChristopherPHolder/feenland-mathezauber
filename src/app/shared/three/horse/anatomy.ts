import {
  BufferGeometry,
  ConeGeometry,
  Euler,
  Float32BufferAttribute,
  Group,
  type Material,
  Mesh,
  TorusGeometry,
  Vector3,
} from 'three';

/*
 * A horse's shape, shared by the race ponies (pages/unicorn-race/race-pony.ts) and the hero
 * unicorn (hero/unicorn.ts), so both are one horse: the same lofted body, arched neck and long
 * face, and the same legs (legs.ts). Everything is in the pony's units: it stands on y = 0,
 * faces -z, and its back is about 1.4 high.
 */

/** One cross-section of a lofted shape: its centre on the spine and its half width and depth. */
export interface Ring {
  readonly y: number;
  readonly z: number;
  readonly rx: number;
  readonly ry: number;
}

/**
 * Skins a row of elliptical rings into one smooth surface. The rings sit on a spine in the
 * y-z plane and each one is turned to face along it, so a bent spine gives an arched neck
 * or a sloping face rather than a stack of slices.
 */
export function loft(rings: readonly Ring[], segments = 16): BufferGeometry {
  const positions: number[] = [];
  const indices: number[] = [];
  rings.forEach((ring, index) => {
    const before = rings[Math.max(0, index - 1)];
    const after = rings[Math.min(rings.length - 1, index + 1)];
    const length = Math.hypot(after.y - before.y, after.z - before.z) || 1;
    const ny = -(after.z - before.z) / length;
    const nz = (after.y - before.y) / length;
    for (let step = 0; step < segments; step++) {
      const angle = (step / segments) * Math.PI * 2;
      const across = Math.cos(angle) * ring.rx;
      const along = Math.sin(angle) * ring.ry;
      positions.push(across, ring.y + ny * along, ring.z + nz * along);
    }
  });
  for (let ring = 0; ring < rings.length - 1; ring++)
    for (let step = 0; step < segments; step++) {
      const a = ring * segments + step;
      const b = ring * segments + ((step + 1) % segments);
      indices.push(a, a + segments, b, b, a + segments, b + segments);
    }
  const first = rings[0];
  const last = rings[rings.length - 1];
  const start = positions.length / 3;
  positions.push(0, first.y, first.z, 0, last.y, last.z);
  const tail = (rings.length - 1) * segments;
  for (let step = 0; step < segments; step++) {
    const next = (step + 1) % segments;
    indices.push(start, step, next, start + 1, tail + next, tail + step);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

const HANG = new Euler();
/** Which way a lock hangs at rest: straight down, turned by `x` (back) and `z` (to the side). */
export function hang(x: number, z: number): Vector3 {
  return new Vector3(0, -1, 0).applyEuler(HANG.set(x, 0, z));
}

/** The body from rump to chest; the top line dips behind the withers like a real back. */
export const BODY: readonly Ring[] = [
  { y: 1.24, z: 0.81, rx: 0.05, ry: 0.07 },
  { y: 1.24, z: 0.76, rx: 0.19, ry: 0.21 },
  { y: 1.23, z: 0.62, rx: 0.27, ry: 0.29 },
  { y: 1.21, z: 0.42, rx: 0.33, ry: 0.33 },
  { y: 1.17, z: 0.16, rx: 0.32, ry: 0.31 },
  { y: 1.13, z: -0.1, rx: 0.34, ry: 0.34 },
  { y: 1.13, z: -0.35, rx: 0.335, ry: 0.36 },
  { y: 1.17, z: -0.55, rx: 0.3, ry: 0.37 },
  { y: 1.19, z: -0.7, rx: 0.24, ry: 0.31 },
  { y: 1.19, z: -0.8, rx: 0.12, ry: 0.18 },
  { y: 1.19, z: -0.85, rx: 0.04, ry: 0.06 },
];
/** The neck, measured from its pivot at the withers up to the poll. */
export const NECK: readonly Ring[] = [
  { y: -0.1, z: 0.1, rx: 0.2, ry: 0.3 },
  { y: 0.13, z: -0.1, rx: 0.175, ry: 0.26 },
  { y: 0.34, z: -0.24, rx: 0.145, ry: 0.205 },
  { y: 0.54, z: -0.36, rx: 0.12, ry: 0.165 },
  { y: 0.7, z: -0.46, rx: 0.105, ry: 0.14 },
  { y: 0.78, z: -0.52, rx: 0.07, ry: 0.09 },
];
/** The head, measured from the poll down the face to the nose. */
export const HEAD: readonly Ring[] = [
  { y: 0.05, z: 0.07, rx: 0.07, ry: 0.08 },
  { y: 0, z: 0, rx: 0.125, ry: 0.15 },
  { y: -0.1, z: -0.11, rx: 0.135, ry: 0.165 },
  { y: -0.22, z: -0.23, rx: 0.108, ry: 0.128 },
  { y: -0.33, z: -0.34, rx: 0.088, ry: 0.102 },
  { y: -0.41, z: -0.43, rx: 0.084, ry: 0.096 },
  { y: -0.46, z: -0.48, rx: 0.05, ry: 0.06 },
];
/** Where the neck turns on the body (at the withers) and the head on the neck (at the poll). */
export const NECK_PIVOT = new Vector3(0, 1.28, -0.52);
export const HEAD_PIVOT = new Vector3(0, 0.7, -0.46);
/** Where the body rocks from: the hips, so a rearing horse keeps its hind hooves down. */
export const HIPS = new Vector3(0, 1.05, 0.45);
/** Where the tail leaves the body, on top of the croup. */
export const DOCK = new Vector3(0, 1.36, 0.76);
/** The middle of the back, where a rider sits or a pack is strapped on. */
export const SADDLE = new Vector3(0, 1.46, -0.12);

/** The top line of the neck, ring by ring, where the mane grows. */
const CREST = NECK.map((ring, index) => {
  const before = NECK[Math.max(0, index - 1)];
  const after = NECK[Math.min(NECK.length - 1, index + 1)];
  const length = Math.hypot(after.y - before.y, after.z - before.z) || 1;
  return new Vector3(
    0,
    ring.y - ((after.z - before.z) / length) * ring.ry,
    ring.z + ((after.y - before.y) / length) * ring.ry,
  );
});
/** A point on the crest (neck space), from just behind the ears (0) down to the withers (1). */
export function crestAt(share: number): Vector3 {
  const along = 4.5 - share * 3.9;
  const from = CREST[Math.floor(along)];
  const to = CREST[Math.min(CREST.length - 1, Math.floor(along) + 1)];
  return from.clone().lerp(to, along % 1);
}

/** An ear, standing on its base. */
export function earGeometry(): BufferGeometry {
  return new ConeGeometry(0.055, 0.19, 8).translate(0, 0.095, 0);
}

/** What a horse's face is painted with. */
export interface FacePaint {
  readonly coat: Material;
  /** The muzzle. */
  readonly shade: Material;
  /** The pupils and nostrils. */
  readonly ink: Material;
  /** A coloured iris round the pupil, or null for an eye that is all pupil. */
  readonly iris: Material | null;
  readonly glint: Material;
  /** The horn and the groove that winds round it, or null for a horse without one. */
  readonly horn: readonly [Material, Material] | null;
}

/**
 * The face on a head group at the poll: the long lofted head, a soft muzzle, eyes with a glint,
 * nostrils, two ears and a spiralled horn. `ball` and `ear` are shared shapes the caller keeps.
 * Returns the ears, each turning from its base so it can prick forward, pin back or droop.
 */
export function buildFace(
  head: Group,
  paint: FacePaint,
  shapes: { readonly ball: BufferGeometry; readonly ear: BufferGeometry },
): Group[] {
  const blob = (rx: number, ry: number, rz: number, skin: Material, x = 0, y = 0, z = 0) => {
    const mesh = new Mesh(shapes.ball, skin);
    mesh.scale.set(rx, ry, rz);
    mesh.position.set(x, y, z);
    return mesh;
  };
  head.add(new Mesh(loft(HEAD), paint.coat));
  head.add(blob(0.09, 0.1, 0.105, paint.shade, 0, -0.415, -0.435));
  const { iris, ink } = paint;
  const ears: Group[] = [];
  // A coloured eye is an iris with a dark pupil in it; a dark eye is all pupil.
  for (const side of [-1, 1]) {
    head.add(blob(0.022, 0.044, 0.044, iris ?? ink, side * 0.122, -0.075, -0.115));
    if (iris) head.add(blob(0.012, 0.027, 0.025, ink, side * 0.134, -0.077, -0.117));
    head.add(blob(0.012, 0.014, 0.014, paint.glint, side * 0.136, -0.058, -0.13));
    head.add(blob(0.012, 0.02, 0.016, ink, side * 0.045, -0.445, -0.515));
    const ear = new Group();
    const cone = new Mesh(shapes.ear, paint.coat);
    cone.scale.z = 0.6;
    ear.add(cone);
    ear.position.set(side * 0.075, 0.075, 0);
    ear.rotation.set(-0.2, 0, side * -0.28);
    head.add(ear);
    ears.push(ear);
  }
  if (paint.horn) {
    // A spiralled horn: a slim cone wound with a few darker turns.
    const [colour, groove] = paint.horn;
    const horn = new Group();
    const cone = new Mesh(new ConeGeometry(0.048, 0.46, 10), colour);
    cone.position.y = 0.23;
    horn.add(cone);
    for (let turn = 0; turn < 4; turn++) {
      const radius = 0.043 * (1 - (turn + 0.6) / 5.2);
      const band = new Mesh(new TorusGeometry(radius, 0.008, 5, 12), groove);
      band.rotation.set(Math.PI / 2 + 0.35, 0, 0);
      band.position.y = 0.06 + turn * 0.085;
      horn.add(band);
    }
    horn.position.set(0, 0.02, -0.215);
    horn.rotation.x = -0.62;
    head.add(horn);
  }
  return ears;
}
