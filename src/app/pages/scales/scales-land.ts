import {
  BoxGeometry,
  BufferAttribute,
  CircleGeometry,
  Color,
  ConeGeometry,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  PlaneGeometry,
  SphereGeometry,
} from 'three';
import { clamp01, smooth } from '../../shared/three/motion';
import { Kit } from '../../shared/three/toy-kit';

/*
 * The valley round Bramble's kitchen: his paved yard, his vegetable garden, and the village of
 * the little people he cooks for, whose houses reach him to the knee. It goes on far past the
 * kitchen on both sides, because the picture fills the whole screen behind the controls.
 */

/** The paved yard: how far it reaches from the balance. */
const YARD = 6.4;
/** Hills as ellipsoids standing in the ground: middle, half sizes, colour. */
const HILLS = [
  [-15, -17, 11, 3.4, 5, '#8fc069'],
  [6, -19, 12, 3, 5, '#8abb64'],
  [24, -17, 12, 4, 5, '#8fc069'],
  [-34, -18, 12, 4.4, 5, '#86b862'],
  [42, -18, 12, 4.6, 5, '#86b862'],
  [-25, -29, 16, 6.6, 6, '#86b487'],
  [0, -31, 18, 6, 6, '#8ebb8d'],
  [26, -29, 17, 7.2, 6, '#86b487'],
  [52, -30, 18, 6.8, 6, '#8ebb8d'],
  [-50, -30, 18, 7, 6, '#8ebb8d'],
] as const;
/** Mountains: where, half width, height. */
const PEAKS = [
  [-40, 13, 13],
  [-27, 11, 16.5],
  [-13, 12, 12],
  [15, 12, 13],
  [29, 13, 18],
  [44, 12, 13.5],
] as const;
/** The village: x, z, how it is turned. */
const HOUSES = [
  [8.6, -8.4, -0.3],
  [10.6, -9.6, -0.5],
  [12.4, -7.6, -0.5],
  [14.6, -9.4, -0.6],
  [16.4, -7.2, -0.7],
  [19, -9.6, -0.6],
  [-9.6, -9.6, 0.4],
  [-12, -8, 0.5],
  [-14.4, -9.8, 0.6],
  [-17.4, -8.2, 0.6],
] as const;
const ROOFS = ['#d9573f', '#3f86c4', '#c98a2b', '#8a5fb5', '#2f9484'];
const LEAVES = ['#5f9f49', '#6aa84f', '#7cb457', '#4f8f45'];
/** Bramble's own bushes, close behind the yard. */
const BUSHES = [
  [-7, -7, 1.8],
  [-4.5, -8.5, 1.4],
  [6.5, -7.5, 1.6],
] as const;
const TREES = 70;

/** The same "random" number for the same tree on every visit. */
const noise = (n: number) => {
  const x = Math.sin(n * 71.3 + 5.7) * 43758.5453;
  return x - Math.floor(x);
};

/** How high the land is at a point: the flat valley, or the highest hill there. */
export function landAt(x: number, z: number): number {
  let top = 0;
  for (const [cx, cz, rx, ry, rz] of HILLS) {
    const inside = 1 - ((x - cx) / rx) ** 2 - ((z - cz) / rz) ** 2;
    if (inside > 0) top = Math.max(top, ry * Math.sqrt(inside));
  }
  return top;
}

export class ScalesLand {
  readonly root = new Group();
  private readonly kit = new Kit();
  private readonly sky: Mesh<PlaneGeometry, MeshBasicMaterial>;
  private readonly clouds: Mesh[] = [];

  constructor() {
    const { kit, root } = this;
    this.sky = this.buildSky();
    root.add(this.sky);

    const grass = new Mesh(
      kit.shape('grass', () => new CircleGeometry(80, 48).rotateX(-Math.PI / 2)),
      kit.mat('#9fcb72', { roughness: 1 }),
    );
    const yard = new Mesh(
      kit.shape('yard', () => new CircleGeometry(YARD, 48).rotateX(-Math.PI / 2)),
      kit.mat('#e9d6b0', { roughness: 1 }),
    );
    yard.position.y = 0.01;
    grass.receiveShadow = yard.receiveShadow = true;
    root.add(grass, yard);

    root.add(kit.bake('hills', () => this.hills()));
    root.add(kit.bake('village', () => this.village()));
    const near = kit.bake('garden', () => this.garden());
    root.add(near, this.edge());
    this.plantTrees();
    for (const [x, y, size] of [
      [-26, 19, 1.7],
      [-9, 24, 1.3],
      [13, 21, 1.5],
      [31, 24, 1.8],
      [46, 18, 1.4],
      [-44, 23, 1.6],
    ] as const) {
      const cloud = kit.bake('cloud', () => this.cloud());
      cloud.position.set(x, y, -44);
      cloud.scale.setScalar(size);
      cloud.userData['x'] = x;
      this.clouds.push(cloud);
      root.add(cloud);
    }
  }

  update(t: number, calm: boolean) {
    for (const cloud of this.clouds)
      cloud.position.x =
        (cloud.userData['x'] as number) + (calm ? 0 : Math.sin(t * 0.04 + cloud.position.y) * 2.4);
  }

  dispose() {
    this.kit.dispose();
    this.sky.geometry.dispose();
    this.sky.material.dispose();
  }

  private buildSky() {
    const plane = new PlaneGeometry(260, 90, 1, 10);
    const at = plane.getAttribute('position');
    const colors = new Float32Array(at.count * 3);
    const [low, high, tint] = [new Color('#fdf1d6'), new Color('#7fc6f2'), new Color()];
    for (let n = 0; n < at.count; n++) {
      tint.copy(low).lerp(high, smooth(clamp01((at.getY(n) + 45) / 90 - 0.36) * 4));
      tint.toArray(colors, n * 3);
    }
    plane.setAttribute('color', new BufferAttribute(colors, 3));
    const sky = new Mesh(
      plane,
      new MeshBasicMaterial({ vertexColors: true, toneMapped: false, depthWrite: false }),
    );
    sky.position.set(0, 14, -56);
    sky.renderOrder = -10;
    return sky;
  }

  private hills(): Object3D {
    const { kit } = this;
    const group = new Group();
    const dome = kit.shape('hill', () => new SphereGeometry(1, 28, 8, 0, Math.PI * 2, 0, 1.6));
    for (const [x, z, rx, ry, rz, color] of HILLS) {
      const hill = new Mesh(dome, kit.mat(color));
      hill.position.set(x, 0, z);
      hill.scale.set(rx, ry, rz);
      group.add(hill);
    }
    for (const [n, [x, wide, high]] of PEAKS.entries()) {
      const peak = new Mesh(kit.cone, kit.mat(n % 2 ? '#9fb2d6' : '#aebfe0'));
      peak.scale.set(wide, high, 3);
      peak.position.set(x, high / 2, -48);
      const snow = new Mesh(kit.cone, kit.mat('#f6f9ff'));
      const share = 0.26;
      snow.scale.set(wide * share * 1.05, high * share * 1.03, 3 * share * 1.3);
      snow.position.set(x, high * (1 - share / 2) + 0.05, -47.8);
      group.add(peak, snow);
    }
    return group;
  }

  private village(): Object3D {
    const { kit } = this;
    const group = new Group();
    const wall = kit.shape('wall', () => new BoxGeometry(1.3, 0.9, 1).translate(0, 0.45, 0));
    const roof = kit.shape('roof', () =>
      new ConeGeometry(1.08, 0.8, 4).rotateY(Math.PI / 4).translate(0, 1.3, 0),
    );
    const box = kit.shape('box', () => new BoxGeometry(1, 1, 1));
    for (const [n, [x, z, turn]] of HOUSES.entries()) {
      const house = new Group();
      const part = (color: string, at: readonly number[], size: readonly number[]) => {
        const mesh = new Mesh(box, kit.mat(color));
        mesh.position.set(at[0]!, at[1]!, at[2]!);
        mesh.scale.set(size[0]!, size[1]!, size[2]!);
        house.add(mesh);
      };
      house.add(new Mesh(wall, kit.mat(n % 2 ? '#fbeed6' : '#f6e0c2')));
      house.add(new Mesh(roof, kit.mat(ROOFS[n % ROOFS.length]!)));
      part('#8a5a3c', [-0.3, 0.28, 0.5], [0.26, 0.56, 0.04]);
      part('#7ec3e6', [0.28, 0.5, 0.5], [0.34, 0.3, 0.04]);
      part('#a8705a', [0.36, 1.5, -0.1], [0.18, 0.5, 0.18]);
      house.position.set(x, landAt(x, z), z);
      house.rotation.y = turn;
      house.scale.setScalar(1.15 + noise(n) * 0.3);
      group.add(house);
    }
    return group;
  }

  /** Beside the yard: beds of cabbages, carrots and pumpkins, and flowers in the grass. */
  private garden(): Object3D {
    const { kit } = this;
    const group = new Group();
    const lump = kit.shape('lump', () => new SphereGeometry(1, 10, 7));
    const put = (color: string, x: number, y: number, z: number, w: number, h = w) => {
      const mesh = new Mesh(lump, kit.mat(color));
      mesh.position.set(x, y, z);
      mesh.scale.set(w, h, w);
      group.add(mesh);
    };
    const bed = kit.shape('bed', () => new BoxGeometry(5.2, 0.16, 1).translate(0, 0.08, 0));
    for (const [row, z] of [-3.6, -1.9, -0.2, 1.5].entries()) {
      const soil = new Mesh(bed, kit.mat('#8b5e3c'));
      soil.position.set(10.6, 0, z);
      group.add(soil);
      for (let n = 0; n < 6; n++) {
        const x = 8.5 + n * 0.84;
        if (row % 3 === 0) {
          put('#8fce5a', x, 0.3, z, 0.3, 0.24);
          put('#b8e27f', x, 0.4, z + 0.04, 0.19, 0.18);
        } else if (row === 1) {
          put('#f08a24', x, 0.2, z, 0.12, 0.16);
          put('#4f9a3f', x, 0.46, z, 0.13, 0.24);
        } else if (n % 2 === 0) {
          put('#f28c28', x + 0.2, 0.34, z, 0.38, 0.28);
          put('#5b8f3a', x + 0.2, 0.62, z, 0.07, 0.12);
        }
      }
    }
    const petals = ['#ffffff', '#ffd23f', '#ff8fb1', '#b79af0'];
    for (let n = 0; n < 46; n++) {
      const side = n % 2 ? 1 : -1;
      const x = side * (7 + noise(n) * 9);
      const z = -5 + noise(n + 0.3) * 10;
      if (Math.hypot(x, z) < YARD + 0.5 || (x > 7.6 && x < 13.6 && z < 2.4)) continue;
      put('#5b9a45', x, 0.07, z, 0.16, 0.1);
      put(petals[n % petals.length]!, x, 0.2, z, 0.09, 0.07);
    }
    return group;
  }

  /** Round stones along the yard, so that it ends like a yard and not like a disc. */
  private edge(): InstancedMesh {
    const { kit } = this;
    const count = 58;
    const stones = new InstancedMesh(
      kit.shape('stone', () => new IcosahedronGeometry(1, 1)),
      kit.mat('#cbb48c', { roughness: 0.95 }),
      count,
    );
    const at = new Object3D();
    for (let n = 0; n < count; n++) {
      const turn = (n / count) * Math.PI * 2;
      at.position.set(Math.sin(turn) * YARD, 0.03, Math.cos(turn) * YARD);
      at.rotation.y = turn;
      at.scale.set(0.3 + noise(n) * 0.07, 0.1 + noise(n + 0.4) * 0.06, 0.2);
      at.updateMatrix();
      stones.setMatrixAt(n, at.matrix);
    }
    stones.receiveShadow = true;
    stones.frustumCulled = false;
    return stones;
  }

  private plantTrees() {
    const { kit, root } = this;
    const spots: [number, number, number][] = BUSHES.map(([x, z, size]) => [x, z, size]);
    for (let n = 0; spots.length < TREES && n < 600; n++) {
      const x = (noise(n) - 0.44) * 84;
      const z = -9.5 - noise(n + 0.5) * 9;
      if (Math.abs(x) < 5) continue;
      if (HOUSES.some(([hx, hz]) => Math.abs(hx - x) < 1.7 && z > hz - 0.8)) continue;
      spots.push([x, z, 0.55 + noise(n + 0.8) * 0.45]);
    }
    const crown = kit.shape('crown', () => new SphereGeometry(1, 14, 10));
    const at = new Object3D();
    LEAVES.forEach((color, leaf) => {
      const own = spots.filter((_, n) => n % LEAVES.length === leaf);
      const crowns = new InstancedMesh(crown, kit.mat(color), own.length);
      own.forEach(([x, z, size], n) => {
        at.position.set(x, landAt(x, z) + size * 0.7, z);
        at.scale.set(size, size * 0.9, size);
        at.updateMatrix();
        crowns.setMatrixAt(n, at.matrix);
      });
      crowns.frustumCulled = false;
      root.add(crowns);
    });
  }

  private cloud(): Object3D {
    const { kit } = this;
    const white = kit.mat('#ffffff');
    const puff = kit.shape('puff', () => new SphereGeometry(1, 14, 10));
    const group = new Group();
    for (const [x, y, r] of [
      [-1.6, 0, 0.8],
      [-0.5, 0.3, 1.1],
      [0.8, 0.2, 0.9],
      [1.7, 0, 0.6],
    ] as const) {
      const mesh = new Mesh(puff, white);
      mesh.position.set(x, y, 0);
      mesh.scale.set(r * 1.25, r * 0.6, r * 0.4);
      group.add(mesh);
    }
    return group;
  }
}
