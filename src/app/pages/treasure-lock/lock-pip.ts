import {
  BufferGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshStandardMaterial,
  Quaternion,
  SphereGeometry,
  TubeGeometry,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** The parts of Pip a world moves. */
export interface PipModel {
  /** Place this on the dial. */
  readonly root: Group;
  /** Squash, stretch and tilt this; its origin is under Pip's feet. */
  readonly body: Group;
  /** The glowing tail; recolour its emissive for gems, thorns and fever. */
  readonly lantern: Mesh<SphereGeometry, MeshStandardMaterial>;
  /** Left and right wing hinges: rotate `z` to flap. */
  readonly wings: readonly Group[];
  /** Head pivot: rotate `y` to look around, `x` to nod. */
  readonly head: Group;
}

/** Height of Pip's middle above its feet. */
const HIP = 0.17;

function sphere(radius: number, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1) {
  const geometry = new SphereGeometry(radius, 16, 12);
  geometry.scale(sx, sy, sz);
  geometry.translate(x, y, z);
  return geometry;
}

/** A thin rod from `a` to `b`, for legs. */
function rod(a: Vector3, b: Vector3, radius: number) {
  const length = a.distanceTo(b);
  const geometry = new CylinderGeometry(radius, radius * 0.8, length, 6);
  geometry.translate(0, length / 2, 0);
  const direction = b.clone().sub(a).normalize();
  geometry.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), direction));
  geometry.translate(a.x, a.y, a.z);
  return geometry;
}

function merge(parts: BufferGeometry[]) {
  const geometry = mergeGeometries(parts.map((part) => part.toNonIndexed()));
  for (const part of parts) part.dispose();
  return geometry;
}

/**
 * Pip the firefly, built like a real one with pastel charm: a round head with big eyes and
 * curling antennae, a rosy shield over the thorax, wing covers over the abdomen, six jointed
 * legs, clear wings that flap, and the glowing lantern at the tail. It faces +z. Static parts
 * share one mesh per material, so Pip costs eight draw calls.
 */
export function buildPip(): PipModel {
  const ink = new MeshStandardMaterial({ color: '#3d2f73', roughness: 0.55 });
  const shell = new MeshStandardMaterial({ color: '#6a56b8', roughness: 0.35, metalness: 0.15 });
  const rosy = new MeshStandardMaterial({ color: '#ff9a7a', roughness: 0.5 });
  const white = new MeshStandardMaterial({ color: '#ffffff', roughness: 0.2 });

  // Thorax, the front of the abdomen, legs and the head with its antennae.
  const legs: BufferGeometry[] = [];
  for (const side of [-1, 1]) {
    for (const [z, reach] of [
      [0.08, 0.12],
      [0.0, 0.0],
      [-0.08, -0.12],
    ] as const) {
      const hip = new Vector3(side * 0.05, HIP - 0.04, z);
      // Tucked up in flight: short jointed legs that dangle under the body.
      const knee = new Vector3(side * 0.12, HIP - 0.02, z + reach * 0.4);
      const foot = new Vector3(side * 0.13, 0.05, z + reach * 0.75);
      legs.push(rod(hip, knee, 0.014), rod(knee, foot, 0.012));
    }
  }
  const body = new Mesh(
    merge([
      sphere(0.1, 0, HIP + 0.02, 0.03, 1.05, 0.85, 0.95),
      sphere(0.12, 0, HIP + 0.02, -0.11, 0.95, 0.85, 1.1),
      ...legs,
    ]),
    ink,
  );
  body.castShadow = true;

  const head = new Group();
  head.position.set(0, HIP + 0.06, 0.13);
  const antennae = [-1, 1].map((side) => {
    const curve = new CatmullRomCurve3([
      new Vector3(side * 0.035, 0.07, 0.06),
      new Vector3(side * 0.08, 0.17, 0.1),
      new Vector3(side * 0.13, 0.22, 0.05),
    ]);
    return new TubeGeometry(curve, 8, 0.01, 5, false);
  });
  const headMesh = new Mesh(
    merge([
      sphere(0.1, 0, 0.03, 0.06),
      ...antennae,
      sphere(0.022, -0.13, 0.22, 0.05),
      sphere(0.022, 0.13, 0.22, 0.05),
    ]),
    ink,
  );
  headMesh.castShadow = true;
  const eyes = new Mesh(
    merge([
      sphere(0.048, -0.05, 0.06, 0.13),
      sphere(0.048, 0.05, 0.06, 0.13),
      sphere(0.011, -0.04, 0.085, 0.183),
      sphere(0.011, 0.06, 0.085, 0.183),
    ]),
    white,
  );
  const pupils = new Mesh(
    merge([sphere(0.027, -0.053, 0.058, 0.162), sphere(0.027, 0.053, 0.058, 0.162)]),
    new MeshStandardMaterial({ color: '#1b1430', roughness: 0.3 }),
  );
  const cheeks = new Mesh(
    merge([
      sphere(0.022, -0.075, 0.0, 0.12, 1, 0.6, 0.5),
      sphere(0.022, 0.075, 0.0, 0.12, 1, 0.6, 0.5),
    ]),
    rosy,
  );
  head.add(headMesh, eyes, pupils, cheeks);

  // The rosy shield over the thorax and the two wing covers, a little open.
  const shield = new Mesh(sphere(0.1, 0, HIP + 0.08, 0.06, 1.1, 0.5, 0.85), rosy);
  const covers = [-1, 1].map((side) => {
    const geometry = new SphereGeometry(0.13, 14, 8, 0, Math.PI);
    geometry.scale(0.55, 0.4, 1.25);
    geometry.rotateY(side > 0 ? Math.PI / 2 : -Math.PI / 2);
    geometry.rotateZ(side * -0.35);
    geometry.translate(side * 0.05, HIP + 0.07, -0.1);
    return geometry;
  });
  const elytra = new Mesh(merge(covers), shell);
  elytra.castShadow = true;

  const lantern = new Mesh(
    new SphereGeometry(0.13, 20, 14),
    new MeshStandardMaterial({ color: '#fff0a0', emissive: '#ffb800', emissiveIntensity: 1.4 }),
  );
  lantern.scale.set(1, 0.92, 1.15);
  lantern.position.set(0, HIP, -0.25);
  lantern.castShadow = true;

  const membrane = new MeshStandardMaterial({
    color: '#e8f6ff',
    transparent: true,
    opacity: 0.55,
    roughness: 0.15,
    side: DoubleSide,
    depthWrite: false,
  });
  const wings = [-1, 1].map((side) => {
    const geometry = new SphereGeometry(0.2, 14, 6);
    geometry.scale(1, 0.06, 0.45);
    geometry.rotateY(side * 0.5);
    geometry.translate(side * 0.17, 0, -0.08);
    const hinge = new Group();
    hinge.position.set(side * 0.04, HIP + 0.12, -0.02);
    hinge.add(new Mesh(geometry, membrane));
    return hinge;
  });

  const bodyGroup = new Group();
  bodyGroup.add(body, head, shield, elytra, lantern, ...wings);
  const root = new Group();
  root.add(bodyGroup);
  return { root, body: bodyGroup, lantern, wings, head };
}
