import {
  BoxGeometry,
  ConeGeometry,
  Group,
  InstancedMesh,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  SphereGeometry,
  Vector3,
} from 'three';
import { Kit } from '../../shared/three/toy-kit';

/*
 * The valley the Clock Tower looks out over: mountains, hills, trees, and a village whose windows
 * light up. It reaches far past both sides of the tower, because on a wide screen the picture
 * goes on behind the controls.
 */

/** Hills as ellipsoids: middle, half sizes, colour. Things on them stand at `ground`. */
const HILLS = [
  [-10, -7.4, -16, 12, 3, 4, '#4f7d5a'],
  [10, -7.2, -16, 12, 3.2, 4, '#4f7d5a'],
  [0, -8.4, -20, 20, 3, 4, '#4f7d5a'],
  [29, -7.3, -16.5, 14, 3.5, 4, '#547f58'],
  [-29, -7.3, -16.5, 14, 3.4, 4, '#547f58'],
  [48, -7.6, -17, 14, 3.6, 4, '#4f7d5a'],
  [-15, -11.2, -11, 17, 4.3, 3.4, '#639a63'],
  [15, -11.4, -11, 18, 4.5, 3.4, '#639a63'],
  [42, -11.4, -11, 18, 4.6, 3.4, '#5b9160'],
  [-42, -11.4, -11, 18, 4.6, 3.4, '#5b9160'],
] as const;
const FAR = [
  [-34, -7, -29, 16, 5.6, '#7fa694'],
  [-14, -7, -30, 15, 4.7, '#87ad98'],
  [9, -7, -30, 17, 5.2, '#7fa694'],
  [30, -7, -29, 16, 6, '#87ad98'],
  [52, -7, -30, 18, 5.4, '#7fa694'],
] as const;
/** Mountains: where, how wide, how high. */
const PEAKS = [
  [-38, 11, 11],
  [-27, 9, 8],
  [-17, 8, 9.5],
  [14, 8.5, 9],
  [23, 11, 12.5],
  [34, 9.5, 9],
  [46, 12, 12],
] as const;
/** The houses close to the tower, in the order their windows light up; the rest after them. */
const HOUSES: readonly (readonly [number, number, number])[] = [
  [-6.2, -4.7, -14],
  [-8.1, -4.95, -14.5],
  [-4.6, -5.2, -13],
  [6.3, -4.7, -14],
  [8.2, -4.9, -14.5],
  [4.7, -5.2, -13],
  [-10, -5.0, -15],
  [10, -5.0, -15],
  [-7.2, -5.6, -12.5],
];
const OUTSKIRTS = [
  [12.6, -14.2],
  [14.6, -14.8],
  [19.5, -14.6],
  [21.6, -13.9],
  [23.9, -14.8],
  [28.5, -14.2],
  [-14.6, -14.4],
  [-21.5, -14.5],
] as const;
const ROOFS = ['#e2467c', '#3d8fe0', '#e89a1c', '#3fa65a', '#8a5cc7', '#1f9e95'];
const LEAVES = ['#3f7a4c', '#4c8a50', '#5d9a55', '#356b48'];
const TREES = 64;

/** The same "random" number for the same tree on every visit. */
const noise = (n: number) => {
  const x = Math.sin(n * 91.7 + 3.1) * 43758.5453;
  return x - Math.floor(x);
};

/** How high the ground is at a point: the highest hill there. */
export function ground(x: number, z: number): number {
  let top = -14;
  for (const [cx, cy, cz, rx, ry, rz] of HILLS) {
    const inside = 1 - ((x - cx) / rx) ** 2 - ((z - cz) / rz) ** 2;
    if (inside > 0) top = Math.max(top, cy + ry * Math.sqrt(inside));
  }
  return top;
}

export class ClockVillage {
  readonly root = new Group();
  /** The middle of every window, and what makes it glow. */
  readonly panes: Vector3[] = [];
  readonly windows: MeshStandardMaterial[] = [];
  private readonly kit = new Kit();
  private readonly pane = new PlaneGeometry(0.36, 0.3);
  private readonly clouds: Mesh[] = [];

  constructor() {
    const { kit, root } = this;
    root.add(kit.bake('land', () => this.land()));
    const outskirts = OUTSKIRTS.map(([x, z]) => [x, ground(x, z) + 0.4, z] as const);
    const houses = [...HOUSES, ...outskirts];
    root.add(kit.bake('houses', () => this.houses(houses)));
    for (const [x, y, z] of houses) {
      const material = new MeshStandardMaterial({
        color: '#5a5560',
        emissive: '#ffcf33',
        emissiveIntensity: 0,
      });
      const pane = new Mesh(this.pane, material);
      pane.position.set(x, y + 0.02, z + 0.46);
      this.panes.push(pane.position.clone());
      this.windows.push(material);
      root.add(pane);
    }
    this.plantTrees(houses);
    for (const [x, y, size] of [
      [-21, 7.5, 1.3],
      [-7, 11, 1],
      [11, 9.5, 1.2],
      [25, 6.8, 1.5],
      [39, 10, 1.2],
    ] as const) {
      const cloud = kit.bake('cloud', () => this.cloud());
      cloud.position.set(x, y, -34);
      cloud.scale.setScalar(size);
      cloud.userData['x'] = x;
      this.clouds.push(cloud);
      root.add(cloud);
    }
  }

  update(t: number, calm: boolean) {
    for (const cloud of this.clouds)
      cloud.position.x =
        (cloud.userData['x'] as number) + (calm ? 0 : Math.sin(t * 0.03 + cloud.position.y) * 2);
  }

  dispose() {
    this.kit.dispose();
    this.pane.dispose();
  }

  private land(): Object3D {
    const { kit } = this;
    const group = new Group();
    for (const [n, [x, wide, high]] of PEAKS.entries()) {
      const peak = new Mesh(kit.cone, kit.mat(n % 2 ? '#8e9cc6' : '#9dabd2'));
      peak.scale.set(wide, high + 6, 2);
      peak.position.set(x, -6 + (high + 6) / 2 - 3, -35.4);
      const snow = new Mesh(kit.cone, kit.mat('#f3f6ff'));
      const share = 0.24;
      snow.scale.set(wide * share * 1.04, (high + 6) * share * 1.03, 2 * share * 1.3);
      snow.position.set(x, -9 + (high + 6) * (1 - share / 2) + 0.05, -35.2);
      group.add(peak, snow);
    }
    for (const [x, y, z, rx, ry, color] of FAR)
      group.add(kit.blob(kit.mat(color), rx, ry, 4, x, y, z));
    for (const [x, y, z, rx, ry, rz, color] of HILLS)
      group.add(kit.blob(kit.mat(color), rx, ry, rz, x, y, z));
    // Fields on the near hills, and grass to the bottom of the tallest screen.
    const floor = new Mesh(kit.plane, kit.mat('#5b9160'));
    floor.scale.set(150, 14, 1);
    floor.position.set(0, -16.6, -9.4);
    group.add(floor);
    return group;
  }

  private houses(spots: readonly (readonly [number, number, number])[]): Object3D {
    const { kit } = this;
    const group = new Group();
    const walls = kit.mat('#f4e6cf');
    const door = kit.mat('#8a5a3c');
    for (const [n, [x, y, z]] of spots.entries()) {
      const wall = new Mesh(
        kit.shape('wall', () => new BoxGeometry(1.2, 0.9, 0.9)),
        walls,
      );
      wall.position.set(x, y, z);
      const roof = new Mesh(
        kit.shape('roof', () =>
          new ConeGeometry(0.95, 0.7, 4).rotateY(Math.PI / 4).translate(0, 0.35, 0),
        ),
        kit.mat(ROOFS[n % ROOFS.length]!),
      );
      roof.position.set(x, y + 0.45, z);
      const chimney = new Mesh(
        kit.shape('chimney', () => new BoxGeometry(0.14, 0.4, 0.14)),
        door,
      );
      chimney.position.set(x + 0.34, y + 0.95, z - 0.1);
      group.add(wall, roof, chimney);
    }
    return group;
  }

  private plantTrees(houses: readonly (readonly [number, number, number])[]) {
    const { kit, root } = this;
    const spots: [number, number, number, number][] = [];
    for (let n = 0; spots.length < TREES && n < 600; n++) {
      const x = (noise(n) - 0.42) * 78;
      const z = -13 - noise(n + 0.5) * 3.4;
      // Not behind the tower, where nobody sees them, and never in front of a window.
      if (Math.abs(x) < 3.6) continue;
      if (houses.some(([hx, , hz]) => Math.abs(hx - x) < 1.25 && z > hz - 0.6)) continue;
      spots.push([x, ground(x, z), z, 0.55 + noise(n + 0.8) * 0.5]);
    }
    const at = new Object3D();
    const trunks = new InstancedMesh(kit.cylinder, kit.mat('#7a5236'), spots.length);
    root.add(trunks);
    const crown = kit.shape('crown', () => new SphereGeometry(1, 12, 9));
    const byLeaf = LEAVES.map((_, leaf) => spots.filter((_, n) => n % LEAVES.length === leaf));
    byLeaf.forEach((trees, leaf) => {
      const crowns = new InstancedMesh(crown, kit.mat(LEAVES[leaf]!), trees.length);
      trees.forEach(([x, y, z, size], n) => {
        at.position.set(x, y + size * 1.25, z);
        at.scale.set(size * 0.72, size * 0.95, size * 0.7);
        at.updateMatrix();
        crowns.setMatrixAt(n, at.matrix);
      });
      crowns.frustumCulled = false;
      root.add(crowns);
    });
    spots.forEach(([x, y, z, size], n) => {
      at.position.set(x, y + size * 0.3, z);
      at.scale.set(size * 0.13, size, size * 0.13);
      at.updateMatrix();
      trunks.setMatrixAt(n, at.matrix);
    });
    trunks.frustumCulled = false;
  }

  private cloud(): Object3D {
    const { kit } = this;
    const white = kit.mat('#ffffff');
    const group = new Group();
    for (const [x, y, r] of [
      [-1.6, 0, 0.8],
      [-0.5, 0.3, 1.1],
      [0.8, 0.2, 0.9],
      [1.7, 0, 0.6],
    ] as const)
      group.add(kit.blob(white, r * 1.25, r * 0.6, r * 0.4, x, y, 0));
    return group;
  }
}
