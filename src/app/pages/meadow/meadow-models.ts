import {
  BoxGeometry,
  BufferGeometry,
  CapsuleGeometry,
  CircleGeometry,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshStandardMaterial,
  MeshStandardMaterialParameters,
  Object3D,
  SphereGeometry,
  TorusGeometry,
} from 'three';
import type { Visitor } from './meadow-levels';

/**
 * The meadow's creatures and Fern, built from simple shapes. Every creature faces +x (the way
 * the path runs), stands on y = 0 and is about one unit long, so the world can walk any of
 * them along the path the same way. `pose` gives each its own walk: a hop, a slide, a flutter,
 * a waddle or a crawl.
 */

const materials = new Map<string, MeshStandardMaterial>();
/** Shared materials by colour, so forty spikes cost one material. */
export function paint(color: string, extra: MeshStandardMaterialParameters = {}) {
  const key = color + JSON.stringify(extra);
  let material = materials.get(key);
  if (!material) {
    material = new MeshStandardMaterial({ color, roughness: 0.75, ...extra });
    materials.set(key, material);
  }
  return material;
}

/** Forgets the shared materials; the world calls this when it is disposed. */
export function forgetPaint() {
  materials.clear();
}

const mesh = (
  geometry: BufferGeometry,
  color: string,
  extra: MeshStandardMaterialParameters = {},
) => {
  const part = new Mesh(geometry, paint(color, extra));
  part.castShadow = true;
  return part;
};

export interface Critter {
  readonly kind: Visitor;
  readonly root: Group;
  /** The part that hops, slides or flutters; the root stays on the path. */
  readonly body: Group;
  /** Wings, legs or ears that move with the walk. */
  readonly limbs: readonly Object3D[];
}

function eyes(group: Group, x: number, y: number, spread: number, size: number) {
  for (const side of [-1, 1]) {
    const white = mesh(new SphereGeometry(size, 14, 10), '#ffffff');
    white.position.set(x, y, side * spread);
    const pupil = mesh(new SphereGeometry(size * 0.55, 10, 8), '#1d2a1a');
    pupil.position.set(x + size * 0.6, y + size * 0.1, side * spread);
    group.add(white, pupil);
  }
}

function frog(body: Group, limbs: Object3D[]) {
  const torso = mesh(new SphereGeometry(0.34, 22, 16), '#5fb34a');
  torso.scale.set(1.25, 0.78, 1);
  torso.position.y = 0.28;
  const belly = mesh(new SphereGeometry(0.3, 18, 12), '#b9e08a');
  belly.scale.set(1.1, 0.6, 0.9);
  belly.position.set(0.08, 0.2, 0);
  const head = mesh(new SphereGeometry(0.26, 18, 14), '#5fb34a');
  head.scale.set(1, 0.75, 1.1);
  head.position.set(0.3, 0.42, 0);
  body.add(torso, belly, head);
  for (const side of [-1, 1]) {
    const bump = mesh(new SphereGeometry(0.11, 12, 10), '#5fb34a');
    bump.position.set(0.34, 0.58, side * 0.13);
    body.add(bump);
    const leg = mesh(new SphereGeometry(0.16, 12, 10), '#3f8f34');
    leg.scale.set(1.5, 0.6, 0.8);
    leg.position.set(-0.22, 0.12, side * 0.3);
    body.add(leg);
    limbs.push(leg);
  }
  eyes(body, 0.38, 0.64, 0.14, 0.095);
  for (const [x, z] of [
    [-0.12, 0.12],
    [0.02, -0.14],
    [-0.25, -0.05],
  ]) {
    const spot = mesh(new SphereGeometry(0.07, 10, 8), '#3f8f34');
    spot.scale.set(1, 0.4, 1);
    spot.position.set(x, 0.53, z);
    body.add(spot);
  }
}

function snail(body: Group, limbs: Object3D[]) {
  const foot = mesh(new CapsuleGeometry(0.12, 0.7, 6, 12), '#e8c9a0');
  foot.rotation.z = Math.PI / 2;
  foot.position.y = 0.12;
  const shell = mesh(new SphereGeometry(0.28, 20, 16), '#d9824a');
  shell.scale.set(1, 1, 0.75);
  shell.position.set(-0.08, 0.42, 0);
  for (const side of [-1, 1]) {
    const swirl = mesh(new TorusGeometry(0.15, 0.04, 8, 24), '#8a4a22');
    swirl.position.set(-0.08, 0.42, side * 0.2);
    body.add(swirl);
    const stalk = mesh(new CylinderGeometry(0.02, 0.025, 0.3, 6), '#c9a67a');
    stalk.position.set(0.42, 0.33, side * 0.06);
    stalk.rotation.z = -0.35;
    const tip = mesh(new SphereGeometry(0.045, 8, 6), '#5a3e28');
    tip.position.set(0.47, 0.47, side * 0.06);
    body.add(stalk, tip);
    limbs.push(stalk);
  }
  body.add(foot, shell);
}

function wings(body: Group, limbs: Object3D[], upper: string, lower: string, glow = false) {
  const extra = glow
    ? { emissive: upper, emissiveIntensity: 0.45, side: DoubleSide }
    : { side: DoubleSide };
  for (const side of [-1, 1]) {
    const pivot = new Group();
    pivot.position.set(0, 0.05, side * 0.03);
    const big = mesh(new CircleGeometry(0.32, 20), upper, extra);
    big.rotation.x = -Math.PI / 2;
    big.position.set(0.1, 0, side * 0.3);
    big.scale.set(1, 1.15, 1);
    const small = mesh(new CircleGeometry(0.22, 18), lower, extra);
    small.rotation.x = -Math.PI / 2;
    small.position.set(-0.2, 0, side * 0.22);
    const spot = mesh(new CircleGeometry(0.07, 12), glow ? '#a77fd6' : '#fff4c2', extra);
    spot.rotation.x = -Math.PI / 2;
    spot.position.set(0.12, 0.01, side * 0.34);
    pivot.add(big, small, spot);
    pivot.userData['side'] = side;
    body.add(pivot);
    limbs.push(pivot);
  }
  const torso = mesh(new CapsuleGeometry(0.05, 0.45, 4, 8), glow ? '#7a6a5a' : '#3a2a3e');
  torso.rotation.z = Math.PI / 2;
  body.add(torso);
  for (const side of [-1, 1]) {
    const feeler = mesh(new CylinderGeometry(0.012, 0.012, 0.28, 4), '#3a2a3e');
    feeler.position.set(0.36, 0.1, side * 0.06);
    feeler.rotation.set(side * 0.3, 0, -0.9);
    body.add(feeler);
  }
}

function hedgehog(body: Group, limbs: Object3D[]) {
  const torso = mesh(new SphereGeometry(0.34, 20, 16), '#8f6440');
  torso.scale.set(1.3, 0.85, 1);
  torso.position.y = 0.3;
  body.add(torso);
  const spike = new ConeGeometry(0.06, 0.24, 6);
  for (let ring = 0; ring < 4; ring++)
    for (let i = 0; i < 9; i++) {
      const a = (i / 8) * Math.PI - Math.PI / 2 + ring * 0.12;
      const tilt = 0.35 + ring * 0.32;
      const quill = mesh(spike, ring % 2 ? '#5a3e28' : '#7a5233');
      const x = -0.32 + ring * 0.17;
      quill.position.set(x, 0.3 + Math.cos(a) * 0.26, Math.sin(a) * 0.3);
      quill.rotation.set(-Math.sin(a) * 1.2, 0, Math.PI / 2 + tilt);
      body.add(quill);
    }
  const snout = mesh(new ConeGeometry(0.15, 0.36, 14), '#e3c39a');
  snout.rotation.z = -Math.PI / 2;
  snout.position.set(0.48, 0.28, 0);
  const nose = mesh(new SphereGeometry(0.05, 10, 8), '#2a1d14');
  nose.position.set(0.66, 0.28, 0);
  body.add(snout, nose);
  for (const side of [-1, 1]) {
    const eye = mesh(new SphereGeometry(0.035, 8, 6), '#2a1d14');
    eye.position.set(0.44, 0.38, side * 0.09);
    body.add(eye);
    for (const x of [-0.2, 0.2]) {
      const foot = mesh(new SphereGeometry(0.07, 8, 6), '#5a3e28');
      foot.position.set(x, 0.05, side * 0.2);
      body.add(foot);
      limbs.push(foot);
    }
  }
}

function ladybird(body: Group, limbs: Object3D[]) {
  const shell = mesh(new SphereGeometry(0.34, 22, 14, 0, Math.PI * 2, 0, Math.PI / 2), '#e0402f');
  shell.scale.set(1.2, 0.85, 1);
  shell.position.y = 0.08;
  const line = mesh(new CylinderGeometry(0.015, 0.015, 0.8, 6), '#2a2430');
  line.rotation.z = Math.PI / 2;
  line.position.set(0, 0.37, 0);
  line.scale.set(1, 1, 1);
  const head = mesh(new SphereGeometry(0.15, 14, 10), '#2a2430');
  head.position.set(0.42, 0.14, 0);
  body.add(shell, line, head);
  for (const [x, z] of [
    [0.12, 0.16],
    [-0.16, 0.14],
    [0.12, -0.16],
    [-0.16, -0.14],
    [0, 0.24],
    [0, -0.24],
  ]) {
    const dot = mesh(new SphereGeometry(0.055, 8, 6), '#2a2430');
    dot.scale.set(1, 0.35, 1);
    const height = Math.sqrt(Math.max(0, 1 - (x / 0.4) ** 2 - (z / 0.34) ** 2));
    dot.position.set(x, 0.08 + height * 0.27, z);
    body.add(dot);
  }
  eyes(body, 0.5, 0.2, 0.06, 0.035);
  for (const side of [-1, 1])
    for (const x of [-0.18, 0, 0.18]) {
      const leg = mesh(new CylinderGeometry(0.015, 0.015, 0.16, 4), '#2a2430');
      leg.position.set(x, 0.05, side * 0.34);
      leg.rotation.x = side * 0.6;
      body.add(leg);
      limbs.push(leg);
    }
}

function rabbit(body: Group, limbs: Object3D[]) {
  const torso = mesh(new SphereGeometry(0.34, 20, 16), '#c9c2bd');
  torso.scale.set(1.25, 0.95, 0.95);
  torso.position.y = 0.34;
  const head = mesh(new SphereGeometry(0.22, 18, 14), '#d6d0cb');
  head.position.set(0.36, 0.58, 0);
  const tail = mesh(new SphereGeometry(0.1, 10, 8), '#fffaf3');
  tail.position.set(-0.44, 0.4, 0);
  const nose = mesh(new SphereGeometry(0.04, 8, 6), '#e8669a');
  nose.position.set(0.57, 0.58, 0);
  body.add(torso, head, tail, nose);
  for (const side of [-1, 1]) {
    const ear = mesh(new CapsuleGeometry(0.06, 0.32, 4, 10), '#c9c2bd');
    ear.position.set(0.28, 0.92, side * 0.09);
    ear.rotation.set(side * 0.18, 0, 0.25);
    const inner = mesh(new CapsuleGeometry(0.03, 0.26, 4, 8), '#f4b6c6');
    inner.position.set(0.3, 0.92, side * 0.12);
    inner.rotation.copy(ear.rotation);
    body.add(ear, inner);
    limbs.push(ear);
    const eye = mesh(new SphereGeometry(0.04, 8, 6), '#2a1d14');
    eye.position.set(0.5, 0.64, side * 0.12);
    const foot = mesh(new SphereGeometry(0.1, 10, 8), '#a69c95');
    foot.scale.set(1.8, 0.6, 0.8);
    foot.position.set(-0.1, 0.06, side * 0.2);
    body.add(eye, foot);
  }
}

/** Builds a creature for the path or, smaller, for the signboard. */
export function buildCritter(kind: Visitor): Critter {
  const root = new Group();
  const body = new Group();
  const limbs: Object3D[] = [];
  switch (kind) {
    case 'frog':
      frog(body, limbs);
      break;
    case 'snail':
      snail(body, limbs);
      break;
    case 'butterfly':
      wings(body, limbs, '#f0884a', '#e8669a');
      break;
    case 'hedgehog':
      hedgehog(body, limbs);
      break;
    case 'ladybird':
      ladybird(body, limbs);
      break;
    case 'rabbit':
      rabbit(body, limbs);
      break;
    default:
      wings(body, limbs, '#d8f5cf', '#b6e0b0', true);
  }
  root.add(body);
  return { kind, root, body, limbs };
}

/** Flying creatures keep above the grass; the moon moth higher still. */
export function flightHeight(kind: Visitor): number {
  return kind === 'moth' ? 1.4 : kind === 'butterfly' ? 0.75 : 0;
}

/**
 * Moves a creature's body and limbs for its walk. `walk` is the creature's own clock while it
 * moves (it stops while it waits), `t` the world clock. Under calm motion nothing bounces: the
 * hoppers glide, the flyers hold their height, and only slow wing beats and legs remain.
 */
export function pose(critter: Critter, walk: number, t: number, moving: boolean, calm: boolean) {
  const { body, limbs, kind } = critter;
  body.position.y = flightHeight(kind);
  body.rotation.set(0, 0, 0);
  body.scale.set(1, 1, 1);
  switch (kind) {
    case 'frog':
    case 'rabbit': {
      const phase = (walk * (kind === 'frog' ? 1.6 : 2)) % 1;
      const hop = moving && !calm ? Math.sin(phase * Math.PI) : 0;
      body.position.y = hop * (kind === 'frog' ? 0.42 : 0.34);
      body.rotation.z = moving && !calm ? (0.5 - phase) * 0.5 : 0;
      const stretch = moving && !calm ? 1 + hop * 0.12 : 1 + Math.sin(t * 2.4) * 0.02;
      body.scale.set(stretch, 2 - stretch, 1);
      limbs.forEach((leg) => (leg.rotation.z = hop * -0.6));
      if (kind === 'rabbit') limbs.forEach((ear) => (ear.rotation.z = 0.25 + hop * 0.4));
      break;
    }
    case 'snail': {
      const stretch = moving ? 1 + Math.sin(walk * 5) * (calm ? 0.015 : 0.05) : 1;
      body.scale.set(stretch, 1, 1);
      limbs.forEach((stalk, i) => (stalk.rotation.x = Math.sin(t * 2 + i) * 0.15));
      break;
    }
    case 'butterfly':
    case 'moth': {
      const beat = calm ? Math.sin(t * 4) * 0.3 : Math.sin(t * (kind === 'moth' ? 9 : 13)) * 0.7;
      // Wings rest in a V, so they show from the side, and beat around it.
      limbs.forEach(
        (wing) => (wing.rotation.x = (wing.userData['side'] as number) * -(0.55 + beat)),
      );
      if (!calm) body.position.y += Math.sin(t * 3 + walk) * 0.14;
      break;
    }
    case 'hedgehog': {
      body.rotation.x = moving && !calm ? Math.sin(walk * 11) * 0.08 : 0;
      limbs.forEach(
        (foot, i) =>
          (foot.position.y =
            0.05 + (moving ? Math.max(0, Math.sin(walk * 11 + i * Math.PI)) * 0.05 : 0)),
      );
      break;
    }
    default: {
      limbs.forEach((leg, i) => (leg.rotation.z = moving ? Math.sin(walk * 16 + i * 2) * 0.5 : 0));
      body.rotation.y = moving && !calm ? Math.sin(walk * 4) * 0.08 : 0;
    }
  }
}

export interface Fern {
  readonly root: Group;
  readonly head: Group;
  readonly arm: Group;
  readonly wings: readonly Mesh[];
}

/** Fern the ranger fairy: green dress, ranger hat, see-through wings and her clipboard. */
export function buildFern(): Fern {
  const root = new Group();
  const dress = mesh(new ConeGeometry(0.5, 1.2, 24), '#4f9a3a');
  dress.position.y = 0.62;
  const belt = mesh(new CylinderGeometry(0.24, 0.26, 0.08, 20), '#8a5a33');
  belt.position.y = 1.04;
  const body = mesh(new CylinderGeometry(0.2, 0.25, 0.36, 18), '#5fae47');
  body.position.y = 1.24;
  root.add(dress, belt, body);
  for (const side of [-1, 1]) {
    const boot = mesh(new SphereGeometry(0.11, 12, 8), '#6b4a2a');
    boot.scale.set(1.4, 0.7, 1);
    boot.position.set(0.05, 0.05, side * 0.16);
    root.add(boot);
  }
  const head = new Group();
  head.position.y = 1.62;
  const face = mesh(new SphereGeometry(0.27, 22, 18), '#f6d2b5');
  const hair = mesh(new SphereGeometry(0.29, 22, 18, 0, Math.PI * 2, 0, Math.PI * 0.55), '#a0522d');
  hair.rotation.z = 0.35;
  hair.position.x = -0.03;
  const braid = mesh(new CapsuleGeometry(0.07, 0.3, 4, 8), '#a0522d');
  braid.position.set(-0.22, -0.2, 0);
  const brim = mesh(new CylinderGeometry(0.46, 0.46, 0.04, 28), '#6b7f2e');
  brim.position.y = 0.2;
  const crown = mesh(new CylinderGeometry(0.2, 0.26, 0.22, 20), '#7d9436');
  crown.position.y = 0.32;
  const band = mesh(new CylinderGeometry(0.265, 0.265, 0.05, 20), '#8a5a33');
  band.position.y = 0.24;
  const feather = mesh(new CapsuleGeometry(0.03, 0.22, 4, 6), '#e8669a');
  feather.position.set(-0.12, 0.44, 0.16);
  feather.rotation.z = 0.5;
  head.add(face, hair, braid, brim, crown, band, feather);
  for (const side of [-1, 1]) {
    const eye = mesh(new SphereGeometry(0.035, 10, 8), '#2a1d14');
    eye.position.set(0.23, 0.03, side * 0.09);
    const cheek = mesh(new SphereGeometry(0.045, 10, 8), '#f4a0c0');
    cheek.scale.set(0.4, 1, 1);
    cheek.position.set(0.22, -0.07, side * 0.15);
    head.add(eye, cheek);
  }
  const smile = mesh(new TorusGeometry(0.06, 0.012, 6, 12, Math.PI), '#8a3a2a');
  smile.rotation.set(0, Math.PI / 2, Math.PI);
  smile.position.set(0.26, -0.09, 0);
  head.add(smile);
  root.add(head);
  // The arm holding the clipboard, which ticks when a creature is counted.
  const arm = new Group();
  arm.position.set(0.1, 1.34, 0.22);
  const sleeve = mesh(new CapsuleGeometry(0.06, 0.3, 4, 8), '#5fae47');
  sleeve.rotation.z = 1.1;
  sleeve.position.set(0.14, -0.06, 0);
  const board = mesh(new BoxGeometry(0.3, 0.4, 0.03), '#c89b62');
  board.position.set(0.34, -0.1, 0.04);
  board.rotation.z = -0.2;
  const paper = mesh(new BoxGeometry(0.25, 0.32, 0.01), '#fffaf0');
  paper.position.set(0.34, -0.12, 0.06);
  paper.rotation.z = -0.2;
  arm.add(sleeve, board, paper);
  root.add(arm);
  const other = mesh(new CapsuleGeometry(0.06, 0.32, 4, 8), '#5fae47');
  other.position.set(0, 1.18, -0.26);
  other.rotation.x = 0.3;
  root.add(other);
  const wingMeshes: Mesh[] = [];
  for (const side of [-1, 1]) {
    const wing = new Mesh(
      new CircleGeometry(0.42, 20),
      new MeshStandardMaterial({
        color: '#dff3ff',
        transparent: true,
        opacity: 0.6,
        side: DoubleSide,
        emissive: '#bfe6ff',
        emissiveIntensity: 0.3,
      }),
    );
    wing.scale.set(0.7, 1.2, 1);
    wing.position.set(-0.32, 1.38, side * 0.24);
    wing.rotation.y = side * 0.7;
    root.add(wing);
    wingMeshes.push(wing);
  }
  return { root, head, arm, wings: wingMeshes };
}
