import {
  BufferAttribute,
  BufferGeometry,
  CircleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  Group,
  InstancedMesh,
  Material,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  SphereGeometry,
  Vector3,
} from 'three';
import { Kit } from '../../shared/three/toy-kit';
import { pathPoint } from './meadow-frame';

/*
 * The valley round the path: hills with fields, a windmill, Fern's cottage, trees, a brook with
 * a little bridge, a fence, and flowers up to the edge of the picture. Only a setting: it holds
 * no animal, so nothing in it can be counted by mistake, and nothing tall stands in front of
 * the path.
 */

const GREENS = ['#5aa848', '#4b9a3f', '#6cb856', '#3f8c3c'];
const PETALS = ['#f4a0c0', '#ffd23f', '#fffaf0', '#b9a3e3', '#ff9a6a'];
/** Where Fern's signboard and Fern stand: nothing grows through them. */
const BUSY = { left: -1.9, right: 5.6, back: -3.4, front: -0.7 };
const SPOTS = 330;

/** The same "random" number for the same plant on every visit. */
const noise = (n: number) => {
  const x = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
};

/** The brook's middle at `x`: it winds along behind the signboard. */
const brook = (x: number) => -5.1 + Math.sin(x * 0.42 + 0.6) * 0.55;

/** The path runs on past both ends of the picture. */
const onPath = (x: number, z: number, room: number) =>
  Math.abs(z - pathPoint((x + 7.2) / 14.4).z) < room;

export class MeadowScenery {
  readonly root = new Group();
  private readonly kit = new Kit();
  private readonly coarse = this.kit.shape('lump', () => new SphereGeometry(1, 12, 8));
  private readonly sails: Mesh;
  private readonly clouds: Object3D[] = [];
  private readonly ripples: InstancedMesh;
  private readonly at = new Object3D();

  constructor() {
    this.buildGround();
    const valley = this.kit.bake('valley', () => this.valley());
    const near = this.kit.bake('near', () => this.near());
    near.castShadow = near.receiveShadow = true;
    this.sails = this.kit.bake('sails', () => this.millSails());
    this.sails.position.set(-10.2, 5.75, -10.75);
    this.root.add(valley, near, this.sails);
    for (const [x, y, z, size] of [
      [-13, 9.6, -30, 1.5],
      [3, 11.4, -32, 1.9],
      [17, 9, -30, 1.4],
      [-26, 11.5, -32, 1.7],
      [29, 11.8, -32, 1.8],
    ] as const) {
      const cloud = this.kit.bake('cloud', () => this.cloud());
      cloud.scale.setScalar(size);
      cloud.position.set(x, y, z);
      cloud.userData['x'] = x;
      this.clouds.push(cloud);
      this.root.add(cloud);
    }
    this.ripples = new InstancedMesh(
      new PlaneGeometry(1, 1),
      this.kit.mat('#d9f4ff', { transparent: true, opacity: 0.75, roughness: 0.4 }),
      26,
    );
    this.ripples.frustumCulled = false;
    this.root.add(this.ripples);
    this.buildPlants();
    this.update(0, true);
  }

  update(t: number, calm: boolean) {
    const go = calm ? 0 : t;
    this.sails.rotation.z = -go * 0.35;
    for (const cloud of this.clouds)
      cloud.position.x =
        (cloud.userData['x'] as number) + Math.sin(go * 0.02 + cloud.position.y) * 3;
    const { at } = this;
    for (let n = 0; n < this.ripples.count; n++) {
      // Ripples drift down the brook and start again where it comes in.
      const x = ((((noise(n) * 34 + go * 0.55) % 34) + 34) % 34) - 17;
      at.position.set(x, 0.035, brook(x) + (noise(n + 7) - 0.5) * 0.6);
      at.rotation.set(-Math.PI / 2, 0, 0);
      at.scale.set(0.35 + noise(n + 3) * 0.4, 0.035, 1);
      at.updateMatrix();
      this.ripples.setMatrixAt(n, at.matrix);
    }
    this.ripples.instanceMatrix.needsUpdate = true;
  }

  dispose() {
    this.kit.dispose();
  }

  private buildGround() {
    const { kit, root } = this;
    const grass = new Mesh(new CircleGeometry(60, 48), kit.mat('#8fd07a', { roughness: 1 }));
    grass.rotation.x = -Math.PI / 2;
    grass.receiveShadow = true;
    root.add(grass);
    // Lighter and darker patches, so the grass is not one flat green.
    const patches = kit.bake('patches', () => {
      const group = new Group();
      for (let n = 0; n < 34; n++) {
        const patch = new Mesh(
          kit.disc,
          kit.mat(['#9bd985', '#85c96f', '#a6e08e'][n % 3]!, { roughness: 1 }),
        );
        patch.rotation.x = -Math.PI / 2;
        patch.position.set(
          ((n + 0.5) / 34 - 0.5) * 34,
          0.002 + n * 0.0002,
          -4 + noise(n + 40) * 11,
        );
        patch.scale.set(1.3 + noise(n + 9) * 1.9, 0.45 + noise(n + 5) * 0.6, 1);
        group.add(patch);
      }
      return group;
    });
    patches.receiveShadow = true;
    root.add(patches);
    for (const [width, color, y] of [
      [1.7, '#74bb62', 0.012],
      [1.25, '#5fb4dc', 0.02],
      [0.8, '#7fcbea', 0.026],
    ] as const) {
      const water = new Mesh(strip(brook, width), kit.mat(color, { roughness: 0.6 }));
      water.position.y = y;
      water.receiveShadow = true;
      root.add(water);
    }
  }

  /** What stands far back: no shadows needed. */
  private valley(): Object3D {
    const { kit } = this;
    const group = new Group();
    const hill = (color: string, x: number, z: number, rx: number, ry: number) =>
      group.add(kit.blob(kit.mat(color), rx, ry, rx * 0.5, x, -0.2, z));
    hill('#a9d8c4', -22, -40, 22, 9);
    hill('#b4dfca', 10, -42, 26, 10.5);
    hill('#a9d8c4', 36, -40, 18, 8);
    hill('#9fdc9a', -14, -28, 15, 4.6);
    hill('#aee3a0', 13, -29, 17, 5.2);
    hill('#94d284', -27, -24, 12, 3.8);
    hill('#94d284', 30, -24, 12, 4);
    hill('#9bd985', -10.5, -14.5, 8.5, 3.1);
    hill('#a6e08e', 9, -17, 10, 2.9);
    // Rows of crops on the nearer hills.
    for (let row = 0; row < 7; row++) {
      const x = 6 + row * 1.05;
      for (let i = 0; i < 6; i++) {
        const z = -12.9 - i * 0.55;
        const high = 2.9 * Math.sqrt(Math.max(0, 1 - ((x - 9) / 10) ** 2 - ((z + 17) / 5) ** 2));
        group.add(
          this.lump(kit.mat(row % 2 ? '#e9c65a' : '#74bf5c'), 0.2, 0.2, 0.32, x, high - 0.12, z),
        );
      }
    }
    // The windmill on its hill; its sails turn on their own.
    const wall = kit.mat('#fff3e0');
    const roof = kit.mat('#c9604a');
    const mill = new Group();
    const tower = new Mesh(new CylinderGeometry(0.75, 1.15, 3, 16), wall);
    tower.position.y = 1.5;
    const cap = new Mesh(new ConeGeometry(0.95, 1, 16), roof);
    cap.position.y = 3.5;
    const wood = kit.mat('#8a5a33');
    mill.add(
      tower,
      cap,
      this.lump(wood, 0.3, 0.55, 0.12, 0, 0.5, 1.05),
      this.lump(kit.mat('#7fc4e6'), 0.2, 0.24, 0.1, 0, 1.75, 0.92),
      this.post(wood, 0.09, 0.5, 0, 2.85, 0.85),
    );
    mill.position.set(-10.2, 2.9, -12);
    group.add(mill);

    // Fern's cottage by the wood.
    const cottage = new Group();
    const house = new Mesh(new CylinderGeometry(1.3, 1.4, 1.5, 20), wall);
    house.position.y = 0.75;
    const thatch = new Mesh(new ConeGeometry(1.95, 1.7, 20), kit.mat('#d9a35b'));
    thatch.position.y = 2.3;
    const chimney = kit.can(kit.mat('#b98a72'), 0.17, 0.9, 0.85, 2.3, 0.1);
    cottage.add(
      house,
      thatch,
      chimney,
      this.lump(wood, 0.34, 0.6, 0.12, 0.15, 0.55, 1.33),
      this.lump(kit.mat('#ffd98a'), 0.24, 0.26, 0.1, -0.72, 0.85, 1.14),
      this.lump(kit.mat('#ffd98a'), 0.22, 0.24, 0.1, 0.92, 0.85, 1),
    );
    for (let n = 0; n < 7; n++)
      cottage.add(
        this.lump(
          kit.mat(PETALS[n % 5]!),
          0.12,
          0.12,
          0.1,
          -1.05 + n * 0.1,
          0.45 + (n % 2) * 0.08,
          1.2,
        ),
      );
    cottage.scale.setScalar(1.1);
    cottage.position.set(10.8, 0, -9.4);
    group.add(cottage);

    for (const [x, z, size, look] of [
      [-16.5, -10, 1.25, 0],
      [-14.2, -8.2, 1, 1],
      [-6.6, -9, 1.15, 2],
      [-4.7, -10.4, 1.35, 1],
      [-2.4, -9.3, 1, 3],
      [6.9, -9.6, 1.3, 0],
      [8.4, -11, 1.4, 2],
      [13.6, -10, 1.3, 1],
      [15.8, -8.8, 1.1, 3],
      [18, -10.5, 1.4, 0],
    ] as const)
      group.add(this.tree(x, z, size, look));
    for (let n = 0; n < 24; n++) {
      const x = (n - 11.5) * 1.6 + noise(n + 60);
      const size = 0.35 + noise(n + 80) * 0.3;
      const leaf = kit.mat(GREENS[n % 4]!);
      const z = -7.6 - noise(n + 70) * 0.7;
      if (Math.abs(x + 1) < 4) continue;
      group.add(
        this.lump(leaf, size * 1.3, size, size, x, size * 0.6, z),
        this.lump(leaf, size * 0.8, size * 0.8, size * 0.8, x + size, size * 0.45, z + 0.2),
      );
    }
    return group;
  }

  /** Trees, the fence, the bridge, reeds and stones near enough to throw a shadow. */
  private near(): Object3D {
    const { kit } = this;
    const group = new Group();
    for (const [x, z, size, look] of [
      [-6.9, -3.2, 0.95, 2],
      [-9.6, -3.4, 1.15, 0],
      [8.3, -3.1, 1.05, 1],
      [11.4, -2.6, 1.2, 2],
      [-13.6, -1.8, 1.2, 3],
      [14.8, -1.9, 1.15, 0],
    ] as const)
      group.add(this.tree(x, z, size, look));
    const wood = kit.mat('#b98a58');
    const dark = kit.mat('#8a5a33');
    // A fence on the far bank.
    for (let n = 0; n < 34; n++) {
      const x = (n - 16.5) * 1.02;
      if (Math.abs(x + 4.4) < 1.1) continue;
      group.add(
        this.post(wood, 0.075, 0.72, x, 0.36, -6.45),
        this.lump(wood, 0.085, 0.07, 0.085, x, 0.73, -6.45),
      );
      if (Math.abs(x + 5.4) < 0.4 || n === 33) continue;
      for (const y of [0.3, 0.56])
        group.add(kit.rod(wood, new Vector3(x, y, -6.45), new Vector3(x + 1.02, y, -6.45), 0.04));
    }
    // The little bridge over the brook.
    const middle = brook(-4.4);
    for (let n = 0; n < 7; n++) {
      const z = middle - 0.9 + n * 0.3;
      const rise = 0.14 + 0.24 * Math.sin((n / 6) * Math.PI);
      group.add(
        kit.rod(
          n % 2 ? wood : dark,
          new Vector3(-4.95, rise, z),
          new Vector3(-3.85, rise, z),
          0.13,
        ),
      );
    }
    for (const side of [-4.98, -3.82])
      for (const z of [-0.9, 0, 0.9]) {
        const rise = z ? 0.45 : 0.72;
        group.add(this.post(dark, 0.05, 0.62, side, rise, middle + z));
        if (z < 0.9)
          group.add(
            kit.rod(
              dark,
              new Vector3(side, rise + 0.3, middle + z),
              new Vector3(side, (z + 0.9 ? 0.45 : 0.72) + 0.3, middle + z + 0.9),
              0.04,
            ),
          );
      }
    // Reeds and stones along the water.
    for (let n = 0; n < 40; n++) {
      const x = (n - 19.5) * 0.86 + noise(n) * 0.5;
      if (Math.abs(x + 4.4) < 1) continue;
      const bank = brook(x) + (n % 2 ? 0.75 : -0.78);
      if (n % 3 === 0) {
        const size = 0.12 + noise(n + 4) * 0.12;
        group.add(this.lump(kit.mat('#c3c8cc'), size * 1.4, size, size, x, size * 0.4, bank));
      } else
        for (let i = 0; i < 3; i++) {
          const lean = (i - 1) * 0.1;
          const high = 0.42 + noise(n * 3 + i) * 0.3;
          group.add(
            kit.rod(
              kit.mat('#5b9d4a'),
              new Vector3(x + lean, 0, bank),
              new Vector3(x + lean * 2, high, bank),
              0.022,
            ),
          );
          if (i === 1)
            group.add(this.lump(kit.mat('#8a5a33'), 0.045, 0.12, 0.045, x + lean * 2, high, bank));
        }
    }
    group.add(this.tunnel(-0.15, -0.035), this.tunnel(1.045, 1.16));
    // Mushrooms and stones in the grass before the path.
    for (const [x, z, size] of [
      [-5.6, 3.5, 1],
      [-5.15, 3.75, 0.7],
      [6.3, 3.1, 0.95],
      [11.2, 3.3, 1.1],
      [-10.6, 3.4, 1.1],
    ] as const) {
      const cap = new Mesh(kit.hemisphere, kit.mat('#e2574c'));
      cap.scale.set(0.24 * size, 0.2 * size, 0.24 * size);
      cap.position.set(x, 0.2 * size, z);
      group.add(kit.can(kit.mat('#fff3dd'), 0.08 * size, 0.24 * size, x, 0.12 * size, z), cap);
      for (const [dx, dy, dz] of [
        [0, 0.17, 0.09],
        [0.13, 0.1, 0.13],
        [-0.13, 0.1, 0.13],
      ])
        group.add(
          this.lump(
            kit.mat('#fff7e0'),
            0.04 * size,
            0.03 * size,
            0.04 * size,
            x + dx! * size,
            (0.2 + dy!) * size,
            z + dz! * size,
          ),
        );
    }
    return group;
  }

  /** A tunnel of leaves over the path: on a wide picture the creatures come out of one and go
   * into the other, instead of growing out of nothing. */
  private tunnel(from: number, to: number): Object3D {
    const { kit } = this;
    const group = new Group();
    const steps = 5;
    for (let i = 0; i < steps; i++) {
      const { x, z } = pathPoint(from + ((to - from) * i) / (steps - 1));
      for (let n = 0; n < 9; n++) {
        const seed = i * 9 + n + 200;
        const angle = ((n + noise(seed + 50) * 0.7 - 0.35) / 8) * Math.PI;
        const size = 0.34 + noise(seed) * 0.26;
        const leaf = kit.mat(GREENS[(i + n * 3) % 4]!);
        const y = Math.max(0.1, Math.sin(angle) * 1.8);
        const side = z + Math.cos(angle) * 1.05;
        const along = x + (noise(seed + 90) - 0.5) * 0.4;
        group.add(this.lump(leaf, size * 1.15, size, size, along, y, side));
        if (seed % 5 === 1)
          group.add(
            this.lump(kit.mat(PETALS[(i + n) % 5]!), 0.11, 0.11, 0.1, along, y, side + size * 0.96),
          );
      }
    }
    return group;
  }

  private tree(x: number, z: number, size: number, look: number): Object3D {
    const { kit } = this;
    const root = new Group();
    const leaf = (n: number) => kit.mat(GREENS[(look + n) % 4]!);
    root.add(kit.can(kit.mat('#8a5a33'), 0.18, 1.5, 0, 0.75, 0));
    if (look === 1) {
      for (const [wide, high, y, n] of [
        [1.05, 1.5, 1.6, 1],
        [0.85, 1.3, 2.35, 0],
        [0.6, 1.1, 3.05, 1],
      ] as const) {
        const cone = new Mesh(kit.cone, leaf(n));
        cone.scale.set(wide, high, wide);
        cone.position.y = y;
        root.add(cone);
      }
    } else {
      root.add(
        this.lump(leaf(0), 1.05, 0.95, 0.95, 0, 2.15, 0),
        this.lump(leaf(2), 0.7, 0.65, 0.65, -0.72, 1.8, 0.25),
        this.lump(leaf(1), 0.68, 0.62, 0.62, 0.7, 1.85, 0.3),
        this.lump(leaf(2), 0.55, 0.42, 0.5, -0.1, 2.85, 0.3),
      );
    }
    root.scale.setScalar(size);
    root.position.set(x, 0, z);
    return root;
  }

  /** A rounder than needed ball costs triangles hundreds of times over: this one is coarse. */
  private lump(material: Material, rx: number, ry: number, rz: number, x = 0, y = 0, z = 0) {
    const mesh = new Mesh(this.coarse, material);
    mesh.scale.set(rx, ry, rz);
    mesh.position.set(x, y, z);
    return mesh;
  }

  /** An upright round post. */
  private post(
    material: Material,
    radius: number,
    height: number,
    x: number,
    y: number,
    z: number,
  ) {
    const foot = new Vector3(x, y - height / 2, z);
    return this.kit.rod(material, foot, new Vector3(x, y + height / 2, z), radius);
  }

  private millSails(): Object3D {
    const { kit } = this;
    const group = new Group();
    const wood = kit.mat('#8a5a33');
    const cloth = kit.mat('#ffe9c4');
    group.add(this.lump(wood, 0.16, 0.16, 0.12));
    for (let n = 0; n < 4; n++) {
      const arm = new Group();
      arm.add(kit.rod(wood, new Vector3(0, 0, 0), new Vector3(0, 2.1, 0), 0.05));
      const sail = new Mesh(kit.plane, cloth);
      sail.scale.set(0.5, 1.45, 1);
      sail.position.set(0.28, 1.3, 0.02);
      arm.add(sail);
      arm.rotation.z = (n * Math.PI) / 2;
      group.add(arm);
    }
    return group;
  }

  private cloud(): Object3D {
    const { kit } = this;
    const white = kit.mat('#ffffff');
    const group = new Group();
    for (const [x, y, r] of [
      [-1.5, 0, 0.8],
      [-0.5, 0.35, 1.1],
      [0.7, 0.25, 0.95],
      [1.6, 0, 0.7],
    ] as const)
      group.add(this.lump(white, r * 1.2, r * 0.7, r * 0.6, x, y, 0));
    return group;
  }

  /** Grass tufts and flowers, one draw for each kind of part. */
  private buildPlants() {
    const spots: Vector3[] = [];
    for (let n = 0; spots.length < SPOTS && n < 1400; n++) {
      const x = (noise(n) - 0.5) * 33;
      const z = -4 + noise(n + 0.37) * 9.6;
      if (onPath(x, z, 1.05) || Math.abs(z - brook(x)) < 1) continue;
      if (x > BUSY.left && x < BUSY.right && z > BUSY.back && z < BUSY.front) continue;
      spots.push(new Vector3(x, 0, z));
    }
    const { at } = this;
    const color = new Color();
    const white = new MeshStandardMaterial({ roughness: 0.85 });
    const tufts = spots.slice(0, 170);
    const flowers = spots.slice(170);
    const grass = new InstancedMesh(tuft(), white, tufts.length);
    tufts.forEach((spot, n) => {
      at.position.copy(spot);
      at.rotation.set(0, noise(n + 5) * 3, 0);
      at.scale.setScalar(0.8 + noise(n + 8) * 0.8);
      at.updateMatrix();
      grass.setMatrixAt(n, at.matrix);
      grass.setColorAt(n, color.set(n % 3 ? '#5fae4a' : '#b0e286'));
    });
    const stems = new InstancedMesh(
      new CylinderGeometry(0.014, 0.02, 1, 5),
      this.kit.mat('#4f9a3a'),
      flowers.length,
    );
    const heads = new InstancedMesh(petals(), white, flowers.length);
    const hearts = new InstancedMesh(this.kit.smallBall, white, flowers.length);
    flowers.forEach((spot, n) => {
      const size = 0.8 + noise(n + 13) * 0.6;
      const high = (0.16 + noise(n + 21) * 0.16) * size;
      at.rotation.set(0, 0, 0);
      at.position.set(spot.x, high / 2, spot.z);
      at.scale.set(size, high, size);
      at.updateMatrix();
      stems.setMatrixAt(n, at.matrix);
      // Leaning toward the child, so a flower shows its face.
      at.rotation.set(0.75, noise(n) * 0.8, 0);
      at.position.y = high;
      at.scale.setScalar(size);
      at.updateMatrix();
      heads.setMatrixAt(n, at.matrix);
      const petal = PETALS[n % 5]!;
      heads.setColorAt(n, color.set(petal));
      at.scale.setScalar(size * 0.05);
      at.position.y += 0.02;
      at.position.z += 0.015;
      at.updateMatrix();
      hearts.setMatrixAt(n, at.matrix);
      hearts.setColorAt(n, color.set(petal === '#ffd23f' ? '#d98a1a' : '#ffce3f'));
    });
    this.root.add(grass, stems, heads, hearts);
  }
}

/** A flat band of water along `middle`, `width` wide, past both edges of the picture. */
function strip(middle: (x: number) => number, width: number) {
  const steps = 90;
  const positions = new Float32Array((steps + 1) * 6);
  const index: number[] = [];
  for (let i = 0; i <= steps; i++) {
    const x = (i / steps - 0.5) * 60;
    positions.set([x, 0, middle(x) - width / 2, x, 0, middle(x) + width / 2], i * 6);
    if (i < steps) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(positions, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/** Three blades of grass, leaning apart. */
function tuft() {
  const positions: number[] = [];
  for (const [x, lean] of [
    [-0.06, -0.09],
    [0, 0.01],
    [0.06, 0.1],
  ] as const)
    positions.push(x - 0.035, 0, 0, x + 0.035, 0, 0, x + lean, 0.3, 0.02);
  return flat(positions);
}

/** Five round petals lying flat round the heart. */
function petals() {
  const positions: number[] = [];
  for (let n = 0; n < 5; n++) {
    const a = (n / 5) * Math.PI * 2;
    const [cx, cz] = [Math.cos(a) * 0.075, Math.sin(a) * 0.075];
    for (let i = 0; i < 7; i++) {
      const b = (i / 7) * Math.PI * 2;
      const c = ((i + 1) / 7) * Math.PI * 2;
      positions.push(cx, 0, cz);
      positions.push(cx + Math.cos(c) * 0.062, 0, cz + Math.sin(c) * 0.062);
      positions.push(cx + Math.cos(b) * 0.062, 0, cz + Math.sin(b) * 0.062);
    }
  }
  return flat(positions);
}

function flat(positions: number[]) {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  // Lit from above like the ground they stand on, whichever way they face.
  const up = new Float32Array(positions.length);
  for (let i = 1; i < up.length; i += 3) up[i] = 1;
  geometry.setAttribute('normal', new BufferAttribute(up, 3));
  return geometry;
}
