import {
  AdditiveBlending,
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  Color,
  ConeGeometry,
  CylinderGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  SphereGeometry,
  Texture,
  TorusGeometry,
  Vector3,
} from 'three';
import { mergeByMaterial } from './firework-merge';

/** A small seeded random, so the town looks the same on every visit. */
export function seededRandom(seed: number) {
  let a = seed;
  return () => {
    a = (a * 16807) % 2147483647;
    return (a - 1) / 2147483646;
  };
}

interface Placement {
  x: number;
  y: number;
  z: number;
  sx: number;
  sy: number;
  sz: number;
  turn: number;
}

/** One instanced mesh for every copy of a part, so the whole town costs a handful of draws. */
function instanced(
  geometry: BufferGeometry,
  material: MeshStandardMaterial | MeshBasicMaterial,
  places: readonly Placement[],
  colors?: readonly string[],
) {
  const mesh = new InstancedMesh(geometry, material, places.length);
  const matrix = new Matrix4();
  const position = new Vector3();
  const turn = new Quaternion();
  const scale = new Vector3();
  const up = new Vector3(0, 1, 0);
  const color = new Color();
  places.forEach((place, index) => {
    position.set(place.x, place.y, place.z);
    turn.setFromAxisAngle(up, place.turn);
    scale.set(place.sx, place.sy, place.sz);
    mesh.setMatrixAt(index, matrix.compose(position, turn, scale));
    if (colors) mesh.setColorAt(index, color.set(colors[index % colors.length]));
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.frustumCulled = false;
  return mesh;
}

const place = (x: number, y: number, z: number, sx = 1, sy = 1, sz = 1, turn = 0): Placement => ({
  x,
  y,
  z,
  sx,
  sy,
  sz,
  turn,
});

/** A matt colour that keeps a little light of its own, so it reads at night. */
const dusk = (color: string, own = 0.45) =>
  new MeshStandardMaterial({
    color,
    emissive: new Color(color).multiplyScalar(own),
    roughness: 0.9,
  });

const WALLS = ['#8d6cc9', '#c0708f', '#6f6ccc', '#cf8478', '#6287cc', '#a878c8'];
const ROOFS = ['#5d3a92', '#8f3f74', '#48439a', '#9a4a5c'];
const LANTERNS = ['#ffb347', '#ff9ccf', '#8fd3ff', '#ffe066', '#b7f0a0'];
/** How far the town runs to each side: past the edge of the widest screen. */
const REACH = 21;

/** The far shore, with what moves on it or lights up during a round. */
export interface Town {
  readonly root: Group;
  /** Lights a share of the windows, 0–1: the town wakes up as the show goes on. */
  light(share: number): void;
  /** Where the lamps along the quay stand, for their light in the water. */
  readonly lamps: readonly number[];
}

/**
 * The harbour town on the far shore, standing on y = 0: a quay with lamps, two rows of gabled
 * houses, a clock tower, round trees and a string of coloured lanterns. Every kind of part is
 * one instanced mesh. The windows light up one by one through a round.
 */
export function buildTown(): Town {
  const random = seededRandom(11);
  const root = new Group();

  const walls: Placement[] = [];
  const roofs: Placement[] = [];
  const windows: Placement[] = [];
  const row = (z: number, low: number, tall: number, gap: number, light: number) => {
    for (let x = -REACH; x < REACH;) {
      const w = 0.5 + random() * 0.42;
      const h = low + random() * tall;
      walls.push(place(x + w / 2, h / 2, z, w, h, 0.5));
      const top = 0.26 + random() * 0.22;
      roofs.push(place(x + w / 2, h + top / 2, z, w * 0.78, top, 0.42, Math.PI / 4));
      const across = w > 0.7 ? 3 : 2;
      for (let floor = 0; floor < Math.floor(h / 0.24); floor++)
        for (let i = 0; i < across; i++)
          if (random() < light)
            windows.push(place(x + (w * (i + 0.5)) / across, 0.16 + floor * 0.23, z + 0.26));
      x += w + 0.02 + random() * gap;
    }
  };
  row(-0.7, 0.5, 0.42, 0.25, 0.35);
  row(0, 0.26, 0.34, 0.5, 0.8);
  root.add(
    instanced(new BoxGeometry(1, 1, 1), new MeshStandardMaterial({ roughness: 0.9 }), walls, WALLS),
    instanced(
      new ConeGeometry(0.72, 1, 4),
      new MeshStandardMaterial({ roughness: 0.9 }),
      roofs,
      ROOFS,
    ),
  );
  const glass = instanced(
    new PlaneGeometry(0.09, 0.12),
    new MeshBasicMaterial({ color: '#ffffff' }),
    windows,
  );
  root.add(glass);

  // Round trees between the houses and the quay, and the quay itself.
  const trees: Placement[] = [];
  for (let x = -REACH; x < REACH; x += 0.9 + random() * 1.6)
    trees.push(place(x, 0.16, 0.42, 0.15 + random() * 0.08, 0.17 + random() * 0.08, 0.14));
  root.add(instanced(new SphereGeometry(1, 12, 9), dusk('#2f5a63', 0.4), trees));
  const quay = new Mesh(new BoxGeometry(REACH * 2, 0.16, 0.3), dusk('#4a4274', 0.4));
  quay.position.set(0, -0.02, 0.6);
  root.add(quay);

  // Lamps along the quay.
  const lamps: number[] = [];
  for (let x = -REACH + 0.8; x < REACH; x += 1.65) lamps.push(x);
  root.add(
    instanced(
      new CylinderGeometry(0.014, 0.018, 0.34, 6),
      dusk('#2a2352', 0.4),
      lamps.map((x) => place(x, 0.22, 0.68)),
    ),
    instanced(
      new SphereGeometry(0.048, 10, 8),
      new MeshBasicMaterial({ color: '#ffdc94' }),
      lamps.map((x) => place(x, 0.41, 0.68)),
    ),
  );

  // The clock tower.
  const tower = new Group();
  const stone = dusk('#8a6aa6', 0.4);
  const slate = dusk('#5a2f66', 0.4);
  const block = new Mesh(new BoxGeometry(0.46, 1.25, 0.46), stone);
  block.position.y = 0.62;
  const belfry = new Mesh(new BoxGeometry(0.56, 0.08, 0.56), slate);
  belfry.position.y = 1.27;
  const spire = new Mesh(new ConeGeometry(0.38, 0.72, 4), slate);
  spire.position.y = 1.66;
  spire.rotation.y = Math.PI / 4;
  const face = new Mesh(
    new CylinderGeometry(0.15, 0.15, 0.03, 20),
    new MeshBasicMaterial({ color: '#ffe9b0' }),
  );
  face.rotation.x = Math.PI / 2;
  face.position.set(0, 0.98, 0.24);
  const hand = new MeshBasicMaterial({ color: '#4a2f6e' });
  const long = new Mesh(new BoxGeometry(0.018, 0.11, 0.01), hand);
  long.position.set(0, 1.03, 0.262);
  const short = new Mesh(new BoxGeometry(0.075, 0.02, 0.01), hand);
  short.position.set(0.035, 0.98, 0.262);
  tower.add(block, belfry, spire, face, long, short);
  tower.position.set(-6.4, 0, -0.35);
  mergeByMaterial(tower).forEach((geometry) => geometry.dispose());
  root.add(tower);

  // A string of lanterns over the quay.
  const bulbs: Placement[] = [];
  for (let x = -REACH; x <= REACH; x += 0.55) {
    const sag = ((x % 3.3) + 3.3) % 3.3;
    bulbs.push(place(x, 0.74 - Math.sin((sag / 3.3) * Math.PI) * 0.16, 0.7));
  }
  root.add(
    instanced(
      new SphereGeometry(0.055, 10, 8),
      new MeshBasicMaterial({ color: '#ffffff' }),
      bulbs,
      LANTERNS,
    ),
  );

  // Which window lights up when: a fixed shuffle, so the same ones stay on.
  const order = windows.map(() => random());
  const on = [new Color('#ffd98a'), new Color('#ffc46b'), new Color('#ffe9b8')];
  const off = new Color('#2c2453');
  let lit = -1;
  const light = (share: number) => {
    if (share === lit) return;
    lit = share;
    order.forEach((at, index) => glass.setColorAt(index, at < share ? on[index % 3] : off));
    if (glass.instanceColor) glass.instanceColor.needsUpdate = true;
  };
  light(0.6);
  return { root, light, lamps };
}

/** The Ferris wheel at the end of the quay: `turn` rolls it, and its cabins stay upright. */
export class FerrisWheel {
  readonly root = new Group();
  private readonly wheel = new Group();
  private readonly cabins: InstancedMesh;
  private readonly matrix = new Matrix4();

  constructor() {
    const steel = dusk('#b9a4e8', 0.45);
    const dark = dusk('#6a56a0', 0.45);
    for (const z of [-0.08, 0.08]) {
      const rim = new Mesh(new TorusGeometry(1, 0.022, 6, 48), steel);
      rim.position.z = z;
      this.wheel.add(rim);
    }
    for (let i = 0; i < 5; i++) {
      const spoke = new Mesh(new BoxGeometry(2, 0.022, 0.022), dark);
      spoke.rotation.z = (i / 5) * Math.PI;
      this.wheel.add(spoke);
    }
    mergeByMaterial(this.wheel).forEach((geometry) => geometry.dispose());
    const stand = new Group();
    for (const side of [-1, 1]) {
      const leg = new Mesh(new CylinderGeometry(0.03, 0.04, 1.36, 8), dark);
      leg.position.set(side * 0.3, -0.64, 0.14);
      leg.rotation.z = side * 0.45;
      stand.add(leg);
    }
    const hub = new Mesh(new CylinderGeometry(0.09, 0.09, 0.34, 14), steel);
    hub.rotation.x = Math.PI / 2;
    stand.add(hub);
    mergeByMaterial(stand).forEach((geometry) => geometry.dispose());
    this.cabins = instanced(
      new SphereGeometry(0.12, 12, 9),
      dusk('#ffffff', 0.3),
      Array.from({ length: 10 }, () => place(0, 0, 0)),
      ['#ff8fb3', '#ffc46b', '#7fd0e8', '#b79af0', '#8fdc9a'],
    );
    this.root.add(this.wheel, stand, this.cabins);
    this.roll(0.2);
  }

  roll(turn: number) {
    this.wheel.rotation.z = turn;
    for (let i = 0; i < 10; i++) {
      const a = turn + (i / 10) * Math.PI * 2;
      this.matrix.makeTranslation(Math.cos(a), Math.sin(a) - 0.1, 0);
      this.cabins.setMatrixAt(i, this.matrix);
    }
    this.cabins.instanceMatrix.needsUpdate = true;
  }
}

/** The castle on its hill, far behind the town. Stands on y = 0. */
export function buildCastle() {
  const root = new Group();
  const wall = dusk('#5c4a96', 0.55);
  const roof = dusk('#7d3f78', 0.5);
  const lit = new MeshBasicMaterial({ color: '#ffd98a' });
  const hill = new Mesh(new SphereGeometry(1, 24, 12), dusk('#3a3170', 0.5));
  hill.scale.set(3.6, 1.25, 0.3);
  hill.position.set(0, -0.1, -0.3);
  root.add(hill);
  for (const [x, w, h] of [
    [-0.62, 0.3, 0.75],
    [0, 0.4, 1.15],
    [0.58, 0.28, 0.85],
    [-0.32, 0.4, 0.45],
    [0.3, 0.4, 0.5],
  ] as const) {
    const base = 0.95;
    const tower = new Mesh(new CylinderGeometry(w / 2, w / 2, h, 14), wall);
    tower.position.set(x, base + h / 2, 0);
    root.add(tower);
    if (h < 0.6) continue;
    const cone = new Mesh(new ConeGeometry(w * 0.72, 0.5, 14), roof);
    cone.position.set(x, base + h + 0.24, 0);
    const slit = new Mesh(new PlaneGeometry(0.07, 0.13), lit);
    slit.position.set(x, base + h - 0.22, w / 2 + 0.01);
    root.add(cone, slit);
  }
  mergeByMaterial(root).forEach((geometry) => geometry.dispose());
  return root;
}

/** A little sailing boat with a lamp, for the lake. Its waterline is y = 0. */
export function buildBoat(sail: string, glow: Texture) {
  const root = new Group();
  const parts = new Group();
  const hull = new Mesh(new CylinderGeometry(0.42, 0.28, 0.2, 20, 1), dusk('#8a4a5c', 0.35));
  hull.scale.z = 0.4;
  hull.position.y = 0.06;
  const rim = new Mesh(new CylinderGeometry(0.44, 0.43, 0.04, 20), dusk('#e8c9a0', 0.35));
  rim.scale.z = 0.42;
  rim.position.y = 0.17;
  const mast = new Mesh(new CylinderGeometry(0.014, 0.018, 0.95, 8), dusk('#b08a62', 0.4));
  mast.position.y = 0.62;
  const cloth = new Mesh(new ConeGeometry(0.34, 0.78, 3), dusk(sail, 0.4));
  cloth.scale.z = 0.12;
  cloth.position.set(0, 0.66, 0.02);
  const lamp = new Mesh(
    new SphereGeometry(0.045, 10, 8),
    new MeshBasicMaterial({ color: '#ffe3a0' }),
  );
  lamp.position.set(-0.36, 0.3, 0);
  parts.add(hull, rim, mast, cloth, lamp);
  mergeByMaterial(parts).forEach((geometry) => geometry.dispose());
  const halo = new Mesh(new PlaneGeometry(0.5, 0.5), additive(glow, '#ffc46b', 0.6));
  halo.position.set(-0.36, 0.3, 0.05);
  root.add(parts, halo);
  return root;
}

/** Soft light drawn on top of what is behind it. */
export function additive(map: Texture, color: string, opacity: number) {
  return new MeshBasicMaterial({
    map,
    color,
    opacity,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  });
}

/** The moon's face: a warm disc with a few soft craters, light side to the left. */
export function moonTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const c = canvas.getContext('2d')!;
  const disc = c.createRadialGradient(48, 48, 10, 64, 64, 62);
  disc.addColorStop(0, '#fffbe6');
  disc.addColorStop(0.7, '#ffe9bd');
  disc.addColorStop(1, '#e9bfa2');
  c.fillStyle = disc;
  c.beginPath();
  c.arc(64, 64, 61, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#dcb79a55';
  for (const [x, y, r] of [
    [82, 40, 11],
    [44, 78, 14],
    [88, 82, 8],
    [54, 38, 6],
    [70, 100, 7],
  ]) {
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }
  return new CanvasTexture(canvas);
}
