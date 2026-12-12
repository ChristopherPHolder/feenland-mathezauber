import {
  BufferGeometry,
  CatmullRomCurve3,
  Float32BufferAttribute,
  LatheGeometry,
  SphereGeometry,
  Vector2,
  Vector3,
} from 'three';

/*
 * Smooth shapes for the avatar person: lathes for the body and clothes, capsules for limbs,
 * flattened tapering strands for hair, brows and straps, and the head itself. Everything is
 * built from its profile once and shared through the world's kit.
 */

/** A point of a lathe profile: its radius out from the y axis and its height. */
export type Profile = readonly (readonly [number, number])[];

/**
 * Spins a profile round the y axis into a smooth closed surface, `depth` times as deep as wide
 * (a body is flatter front to back than side to side). Profiles run from the top down.
 */
export function lathe(
  profile: Profile,
  depth = 1,
  segments = 32,
  shape?: (angle: number, y: number) => { radius?: number; y?: number },
): BufferGeometry {
  // LatheGeometry wants the profile bottom up.
  const points = [...profile].reverse().map(([r, y]) => new Vector2(Math.max(r, 0.0001), y));
  const geometry = new LatheGeometry(points, segments);
  const position = geometry.getAttribute('position');
  for (let index = 0; index < position.count; index++) {
    let x = position.getX(index);
    let y = position.getY(index);
    let z = position.getZ(index);
    if (shape) {
      const angle = Math.atan2(x, z);
      const change = shape(angle, y);
      const scale = change.radius ?? 1;
      x *= scale;
      z *= scale;
      y = change.y ?? y;
    }
    position.setXYZ(index, x, y, z * depth);
  }
  geometry.computeVertexNormals();
  return geometry;
}

/** A rounded rod hanging down from the origin: `length` long, `top` and `bottom` radius. */
export function capsule(length: number, top: number, bottom = top, depth = 1): BufferGeometry {
  const profile: [number, number][] = [];
  const steps = 6;
  for (let step = 0; step <= steps; step++) {
    const a = (step / steps) * (Math.PI / 2);
    profile.push([Math.sin(a) * top, Math.cos(a) * top * 0.9]);
  }
  for (let step = 1; step <= steps; step++) {
    const a = (step / steps) * (Math.PI / 2);
    profile.push([Math.cos(a) * bottom, -length - Math.sin(a) * bottom * 0.9]);
  }
  return lathe(profile, depth, 20);
}

/**
 * A strand along a curve through `points`: flat like a lock of hair, `width` across (as a
 * function of how far along, 0 to 1) and `thickness` deep. It lies flat against whatever
 * `outward` says is out at each point (the head's centre for hair), and its tip is closed.
 */
export function strand(
  points: readonly Vector3[],
  width: (along: number) => number,
  thickness: (along: number) => number,
  outward: (point: Vector3) => Vector3,
  steps = 18,
  around = 8,
): BufferGeometry {
  const curve = new CatmullRomCurve3(points as Vector3[], false, 'centripetal');
  const positions: number[] = [];
  const indices: number[] = [];
  const tangent = new Vector3();
  const across = new Vector3();
  const out = new Vector3();
  const point = new Vector3();
  for (let step = 0; step <= steps; step++) {
    const along = step / steps;
    curve.getPointAt(along, point);
    curve.getTangentAt(along, tangent);
    out.copy(outward(point));
    across.crossVectors(tangent, out).normalize();
    if (across.lengthSq() < 0.5) across.set(1, 0, 0);
    out.crossVectors(across, tangent).normalize();
    const w = width(along);
    const t = thickness(along);
    for (let side = 0; side < around; side++) {
      const a = (side / around) * Math.PI * 2;
      const cx = Math.cos(a) * w;
      const cy = Math.sin(a) * t;
      positions.push(
        point.x + across.x * cx + out.x * cy,
        point.y + across.y * cx + out.y * cy,
        point.z + across.z * cx + out.z * cy,
      );
    }
  }
  for (let ring = 0; ring < steps; ring++)
    for (let side = 0; side < around; side++) {
      const a = ring * around + side;
      const b = ring * around + ((side + 1) % around);
      indices.push(a, b, a + around, b, b + around, a + around);
    }
  // Caps at both ends.
  const first = curve.getPointAt(0);
  const last = curve.getPointAt(1);
  const start = positions.length / 3;
  positions.push(first.x, first.y, first.z, last.x, last.y, last.z);
  const tail = steps * around;
  for (let side = 0; side < around; side++) {
    const next = (side + 1) % around;
    indices.push(start, next, side, start + 1, tail + side, tail + next);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

/** How a strand tapers: full width for most of its length, then to a point. */
export const taper =
  (base: number, tip = 0.15, from = 0.45) =>
  (along: number) =>
    along < from ? base : base * (1 - (1 - tip) * ((along - from) / (1 - from)) ** 1.4);

/** Out from a centre point, for `strand`. */
export const awayFrom = (centre: Vector3) => (point: Vector3) =>
  point.clone().sub(centre).normalize();

/** The head's size: a child's big round head, a little taller than wide. */
export const HEAD = { rx: 0.205, ry: 0.212, rz: 0.195 } as const;

/**
 * A child's head as a smooth surface round its centre: full cheeks, a soft small chin and a
 * round skull. `soft` (0 to 1) rounds the jaw a little more (the girl figure).
 */
export function headGeometry(soft: number): BufferGeometry {
  const geometry = new SphereGeometry(1, 56, 40);
  const position = geometry.getAttribute('position');
  for (let index = 0; index < position.count; index++) {
    let x = position.getX(index);
    let y = position.getY(index);
    let z = position.getZ(index);
    const below = Math.max(0, -y);
    // The jaw narrows toward a small round chin.
    const jaw = 1 - (0.13 - soft * 0.03) * below ** 1.8;
    x *= jaw;
    z *= 1 - 0.06 * below ** 1.8;
    // Full cheeks low on the face.
    const cheek = Math.exp(-(((y + 0.35) / 0.25) ** 2)) * Math.max(0, z) * 0.05;
    x *= 1 + cheek * 1.4;
    z += cheek * 0.5;
    // The chin comes forward a touch; the back of the skull is round.
    if (y < -0.55 && z > 0) z += (below - 0.55) * 0.12;
    if (z < 0 && y > -0.3) z *= 1.04;
    position.setXYZ(index, x * HEAD.rx, y * HEAD.ry, z * HEAD.rz);
  }
  geometry.computeVertexNormals();
  return geometry;
}

/** Where on the head's surface a direction from its centre lands (head space). */
export function onHead(x: number, y: number, z: number, lift = 0): Vector3 {
  const direction = new Vector3(x / HEAD.rx, y / HEAD.ry, z / HEAD.rz).normalize();
  return new Vector3(
    direction.x * (HEAD.rx + lift),
    direction.y * (HEAD.ry + lift),
    direction.z * (HEAD.rz + lift),
  );
}

/**
 * How low a shell over the head reaches at a point `front` of the way round toward the face
 * (1 straight ahead, 0 at the side, −1 behind), as a share of the head's height.
 */
export function hairline(front: number, brow: number, nape: number, sides: number): number {
  return front > 0 ? brow + (sides - brow) * (1 - front) ** 1.5 : sides + (nape - sides) * -front;
}

/** Where a hat covers the head: its hairline in front, at the nape and at the sides. */
export type Cover = readonly [brow: number, nape: number, sides: number];

/**
 * Tucks hair under a hat: every point above the hat's edge that stands out past the hat is
 * pulled in under it, so spikes and curls do not poke through while long hair still hangs below.
 */
export function tuckUnder(geometry: BufferGeometry, [brow, nape, sides]: Cover, room = 0.012) {
  const position = geometry.getAttribute('position');
  const direction = new Vector3();
  for (let index = 0; index < position.count; index++) {
    direction.set(
      position.getX(index) / HEAD.rx,
      position.getY(index) / HEAD.ry,
      position.getZ(index) / HEAD.rz,
    );
    const reach = direction.length();
    direction.normalize();
    if (direction.y < hairline(direction.z, brow, nape, sides) - 0.04) continue;
    const inside = 1 + room / HEAD.rx;
    if (reach <= inside) continue;
    position.setXYZ(
      index,
      direction.x * (HEAD.rx + room),
      direction.y * (HEAD.ry + room),
      direction.z * (HEAD.rz + room),
    );
  }
  geometry.computeVertexNormals();
}

/**
 * A shell over the head for hair, a helmet or a cap: the skull covered down to a hairline that
 * dips over the forehead (`brow`, the height it stops at in front, as a share of the radius)
 * and goes down to `nape` at the back. `lift` is how far it stands off the skin.
 */
export function scalp(lift: number, brow: number, nape: number, sides = nape): BufferGeometry {
  // Rows run from the crown down to the hairline, which they meet exactly all the way round,
  // so the edge is a smooth curve rather than the steps of a sphere cut along its triangles.
  const around = 56;
  const rows = 22;
  const vertices: number[] = [];
  for (let row = 0; row <= rows; row++) {
    const v = row / rows;
    for (let column = 0; column <= around; column++) {
      const phi = (column / around) * Math.PI * 2;
      const edge = edgeAngle(Math.cos(phi), brow, nape, sides);
      const polar = edge * v;
      // The last rows roll in to the skin, so the hair has no shelf at its edge.
      const roll = 1 - smoothstep(0.82, 1, v) * 0.85;
      const out = lift * roll;
      vertices.push(
        Math.sin(polar) * Math.sin(phi) * (HEAD.rx + out),
        Math.cos(polar) * (HEAD.ry + out),
        Math.sin(polar) * Math.cos(phi) * (HEAD.rz + out),
      );
    }
  }
  const indices: number[] = [];
  const width = around + 1;
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < around; column++) {
      const a = row * width + column;
      const b = a + width;
      indices.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

/** How far down from the crown the hairline is, as an angle, where the head faces `front`. */
function edgeAngle(front: number, brow: number, nape: number, sides: number): number {
  // On the unit sphere a point `polar` from the crown is at y = cos(polar) and z = sin(polar)
  // times `front`; find where y comes down to the hairline.
  let low = 0;
  let high = Math.PI;
  for (let step = 0; step < 24; step++) {
    const middle = (low + high) / 2;
    const above = Math.cos(middle) >= hairline(Math.sin(middle) * front, brow, nape, sides);
    if (above) low = middle;
    else high = middle;
  }
  return low;
}

function smoothstep(from: number, to: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
}

/** A puffy five-pointed star facing +z, 1 across its points. */
export function puffyStar() {
  const geometry = new LatheGeometry(
    [new Vector2(0, 0.3), new Vector2(1, 0), new Vector2(0, -0.3)],
    10,
  );
  geometry.rotateX(Math.PI / 2);
  // Every other spoke of the ten pulls in, so five points stay.
  const position = geometry.getAttribute('position');
  for (let index = 0; index < position.count; index++) {
    const x = position.getX(index);
    const y = position.getY(index);
    if (Math.hypot(x, y) < 1e-4) continue;
    const spoke = Math.round((Math.atan2(y, x) / (Math.PI * 2)) * 10 + 10);
    const scale = spoke % 2 ? 0.45 : 1;
    position.setX(index, x * scale);
    position.setY(index, y * scale);
  }
  geometry.computeVertexNormals();
  return geometry;
}
