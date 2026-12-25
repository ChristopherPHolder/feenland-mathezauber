import {
  BufferGeometry,
  CircleGeometry,
  Color,
  ConeGeometry,
  Group,
  InstancedMesh,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  Shape,
  ShapeGeometry,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Kit } from '../../shared/three/toy-kit';

/*
 * The clearing round the picnic: a wood behind it, bunting between two trees, flowers and grass,
 * mushrooms, the hamper everything came in, and a few butterflies. Only a setting: nothing here
 * can be counted for an answer or tapped.
 */

const GREENS = ['#4f9d3e', '#5fae49', '#3f8a3a', '#73bb52'];
const FLAGS = ['#e2526e', '#ffd23f', '#5ea7e0', '#f28d35', '#9b7bd8'];
const PETALS = ['#ffffff', '#ffd23f', '#ff9ccf', '#c3adf0', '#ff8f6b'];
/** The two trees that hold the bunting, and how high it hangs. */
const POSTS = { x: 4.3, z: -6.6, high: 2.7, sag: 0.75 };
/** Nothing grows where the blankets lie, the guests sit and the ants walk. */
const CLEAR = { x: 4.35, front: 2.55, back: -5.75 };

/** The same "random" number for the same plant on every visit. */
const noise = (n: number) => {
  const x = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
};

interface Butterfly {
  readonly root: Group;
  readonly wings: readonly Object3D[];
  readonly home: Vector3;
  readonly pace: number;
}

export class PicnicMeadow {
  readonly root = new Group();
  private readonly kit = new Kit();
  private readonly butterflies: Butterfly[] = [];

  constructor() {
    this.buildGround();
    const wood = this.kit.bake('wood', () => this.wood());
    wood.castShadow = true;
    const props = this.kit.bake('props', () => this.props());
    props.castShadow = props.receiveShadow = true;
    this.root.add(wood, props);
    this.buildPlants();
    this.buildButterflies();
  }

  update(t: number, calm: boolean) {
    for (const { root, wings, home, pace } of this.butterflies) {
      const s = calm ? home.x : t * pace + home.x;
      root.position.set(
        home.x + Math.sin(s * 0.7) * 1.1,
        home.y + Math.sin(s * 1.9) * 0.25,
        home.z + Math.cos(s * 0.5) * 0.7,
      );
      root.rotation.y = Math.cos(s * 0.7) * 1.2;
      const flap = calm ? 0.5 : 0.25 + Math.abs(Math.sin(s * 9)) * 1.05;
      wings[0]!.rotation.z = flap;
      wings[1]!.rotation.z = -flap;
    }
  }

  dispose() {
    this.kit.dispose();
  }

  private buildGround() {
    const grass = new Mesh(new CircleGeometry(60, 64), this.kit.mat('#8fd16a', { roughness: 1 }));
    grass.rotation.x = -Math.PI / 2;
    grass.receiveShadow = true;
    this.root.add(grass);
    // Lighter and darker patches, so the grass is not one flat green.
    for (let n = 0; n < 16; n++) {
      const patch = new Mesh(
        this.kit.disc,
        this.kit.mat(n % 2 ? '#9ddb76' : '#84c861', { roughness: 1 }),
      );
      patch.rotation.x = -Math.PI / 2;
      patch.position.set((noise(n) - 0.5) * 20, 0.002 + n * 0.0002, -9 + noise(n + 40) * 13);
      patch.scale.set(1.2 + noise(n + 9) * 1.6, 0.6 + noise(n + 5) * 0.7, 1);
      patch.receiveShadow = true;
      this.root.add(patch);
    }
  }

  /** Two rows of trees with bushes at their feet close the clearing at the back. */
  private wood(): Object3D {
    const { kit } = this;
    const group = new Group();
    const trunk = kit.mat('#8a5a34');
    const hill = kit.blob(kit.mat('#6db653'), 24, 7, 7, 0, -3.4, -18);
    group.add(hill, kit.blob(kit.mat('#6db653'), 26, 7.6, 7, 30, -3.4, -19));
    const tree = (x: number, z: number, size: number, look: number) => {
      const root = new Group();
      root.add(kit.can(trunk, 0.2, 1.7, 0, 0.85, 0));
      const leaf = (n: number) => kit.mat(GREENS[(look + n) % GREENS.length]!);
      if (look % 3 === 1)
        for (const [n, [wide, high, y]] of (
          [
            [1.25, 1.7, 1.9],
            [1, 1.5, 2.8],
            [0.7, 1.3, 3.6],
          ] as const
        ).entries()) {
          const cone = new Mesh(kit.cone, leaf(n === 1 ? 2 : 0));
          cone.scale.set(wide, high, wide);
          cone.position.y = y;
          root.add(cone);
        }
      else
        root.add(
          kit.blob(leaf(0), 1.25, 1.1, 1.15, 0, 2.6, 0),
          kit.blob(leaf(1), 0.85, 0.8, 0.8, -0.8, 2.2, 0.3),
          kit.blob(leaf(3), 0.8, 0.75, 0.75, 0.75, 2.3, 0.35),
          kit.blob(leaf(3), 0.6, 0.45, 0.6, -0.1, 3.4, 0.35),
        );
      root.scale.setScalar(size);
      root.position.set(x, 0, z);
      group.add(root);
    };
    for (let n = 0; n < 9; n++)
      tree((n - 4) * 2.5 + (noise(n) - 0.5) * 0.7, -11.4 - noise(n + 3) * 1.2, 1.25, n);
    for (let n = 0; n < 7; n++) {
      const x = (n - 3) * 3.1 + (noise(n + 20) - 0.5) * 0.8;
      // The bunting's two trees are planted by themselves, and the middle stays open.
      if (Math.abs(x) > 2 && Math.abs(Math.abs(x) - POSTS.x) > 1.3)
        tree(x, -8.9 - noise(n + 30), 1, n + 1);
    }
    // Past the clearing the wood goes on: a wide screen looks there behind the work.
    for (let n = 0; n < 11; n++) {
      tree(12.4 + n * 2.6 + (noise(n + 90) - 0.5) * 0.8, -11 - noise(n + 93) * 1.4, 1.25, n + 2);
      if (n % 2) tree(11 + n * 2.5 + noise(n + 97), -8.4 - noise(n + 99), 1, n);
    }
    tree(-POSTS.x, POSTS.z, 1.05, 0);
    tree(POSTS.x, POSTS.z, 1.05, 2);
    tree(-8.2, -3.4, 0.9, 1);
    tree(8.4, -3, 0.95, 3);
    for (let n = 0; n < 34; n++) {
      const x = (n - 8) * 1.25 + (noise(n + 60) - 0.5) * 0.8;
      const z = -8.1 - noise(n + 70) * 0.9;
      const size = 0.5 + noise(n + 80) * 0.35;
      const leaf = kit.mat(GREENS[n % GREENS.length]!);
      group.add(
        kit.blob(leaf, size * 1.25, size, size, x, size * 0.6, z),
        kit.blob(leaf, size * 0.8, size * 0.75, size * 0.8, x + size, size * 0.45, z + 0.2),
      );
      if (n % 3 === 0)
        for (let i = 0; i < 4; i++)
          group.add(
            kit.blob(
              kit.mat('#ff9ccf'),
              0.09,
              0.09,
              0.09,
              x + (noise(n + i) - 0.5) * size * 1.6,
              size * (0.75 + noise(n * 3 + i) * 0.6),
              z + size * 0.85,
            ),
          );
    }
    return group;
  }

  /** The bunting, mushrooms, two tree stumps and the hamper. */
  private props(): Object3D {
    const { kit } = this;
    const group = new Group();
    const line = (share: number) =>
      new Vector3(
        POSTS.x * (share * 2 - 1),
        POSTS.high - POSTS.sag * (1 - (share * 2 - 1) ** 2),
        POSTS.z + 0.55,
      );
    const cord = kit.mat('#fff7e0');
    const flags = 13;
    for (let n = 0; n < flags; n++) {
      group.add(kit.rod(cord, line(n / flags), line((n + 1) / flags), 0.025));
      const flag = new Mesh(FLAG, kit.mat(FLAGS[n % FLAGS.length]!));
      flag.position.copy(line((n + 0.5) / flags)).y -= 0.02;
      group.add(flag);
    }
    const mushroom = (x: number, z: number, size: number) => {
      const root = new Group();
      root.add(kit.can(kit.mat('#fff3dd'), 0.1, 0.26, 0, 0.13, 0));
      const cap = new Mesh(kit.hemisphere, kit.mat('#e2433f'));
      cap.scale.set(0.27, 0.22, 0.27);
      cap.position.y = 0.23;
      root.add(cap);
      for (const [dx, dy, dz] of [
        [0, 0.21, 0.04],
        [0.15, 0.13, 0.13],
        [-0.15, 0.13, 0.12],
        [0.02, 0.1, 0.23],
      ] as const)
        root.add(kit.blob(cord, 0.045, 0.03, 0.045, dx, 0.23 + dy, dz));
      root.scale.setScalar(size);
      root.position.set(x, 0, z);
      group.add(root);
    };
    mushroom(-4.75, -4.9, 1.2);
    mushroom(-5.25, -4.5, 0.85);
    mushroom(4.95, -5.3, 1.1);
    mushroom(5.3, -0.9, 1);
    mushroom(5.65, -0.55, 0.7);
    mushroom(2.95, 3.05, 0.9);
    // The hamper beside the blanket: a woven box with an open lid and a cloth over its edge.
    const hamper = new Group();
    const weave = kit.mat('#d9a35b');
    const edge = kit.mat('#9b6a35');
    const box = (material: MeshStandardMaterial, w: number, h: number, d: number) => {
      const mesh = new Mesh(kit.cylinder, material);
      mesh.scale.set(w, h, d);
      return mesh;
    };
    const tub = box(weave, 0.58, 0.5, 0.42);
    tub.position.y = 0.25;
    const rim = box(edge, 0.61, 0.07, 0.45);
    rim.position.y = 0.5;
    const inside = box(kit.mat('#7c5128'), 0.52, 0.02, 0.36);
    inside.position.y = 0.54;
    const cloth = kit.blob(kit.mat('#fff7f0'), 0.3, 0.13, 0.26, -0.28, 0.52, 0.22);
    hamper.add(tub, rim, inside, cloth);
    // A loaf and two apples look out.
    const loaf = kit.blob(kit.mat('#e0a254'), 0.14, 0.32, 0.14, 0.2, 0.66, -0.05);
    loaf.rotation.z = -0.5;
    hamper.add(
      loaf,
      kit.blob(kit.mat('#d8333f'), 0.13, 0.12, 0.13, -0.02, 0.62, 0.02),
      kit.blob(kit.mat('#a7cf4a'), 0.12, 0.115, 0.12, -0.2, 0.63, -0.12),
    );
    hamper.position.set(-3.05, 0, 3);
    hamper.rotation.y = 0.35;
    group.add(hamper);
    return group;
  }

  /** Grass tufts and flowers, one draw each. */
  private buildPlants() {
    const spots: Vector3[] = [];
    for (let n = 0; spots.length < 330 && n < 1200; n++) {
      // The first plants stand in the clearing, the last hundred beside it.
      const x = spots.length < 230 ? (noise(n) - 0.5) * 21 : 10.5 + noise(n) * 14;
      const z = -7.6 + noise(n + 0.37) * 12.4;
      if (Math.abs(x) < CLEAR.x && z < CLEAR.front && z > CLEAR.back) continue;
      // The hamper, and the ants' trail to the front right.
      if (Math.hypot(x + 3.05, z - 3) < 0.9 || (x > 1.4 && z > 1 && z < 2.9)) continue;
      spots.push(new Vector3(x, 0, z));
    }
    const at = new Object3D();
    const color = new Color();
    const white = new MeshStandardMaterial({ color: '#ffffff', roughness: 0.8 });
    const tufts = spots.filter((_, n) => n < 130 || n >= 270);
    const flowers = spots.slice(130, 270);
    const grass = new InstancedMesh(tuftGeometry(), white, tufts.length);
    tufts.forEach((spot, n) => {
      at.position.copy(spot);
      at.rotation.set(0, noise(n + 5) * 3, 0);
      at.scale.setScalar(0.8 + noise(n + 8) * 0.7);
      at.updateMatrix();
      grass.setMatrixAt(n, at.matrix);
      grass.setColorAt(n, color.set(n % 3 ? '#6fbf4e' : '#a5dc78'));
    });
    const heads = new InstancedMesh(petalGeometry(), white, flowers.length);
    const eyes = new InstancedMesh(
      this.kit.smallBall,
      this.kit.mat('#ffb52e', { roughness: 0.6 }),
      flowers.length,
    );
    flowers.forEach((spot, n) => {
      const size = 0.75 + noise(n + 13) * 0.6;
      at.position.set(spot.x, 0.1 * size + 0.02, spot.z);
      // Leaning toward the child, so a flower shows its face.
      at.rotation.set(0.55, noise(n) * 0.8, 0);
      at.scale.setScalar(size);
      at.updateMatrix();
      heads.setMatrixAt(n, at.matrix);
      heads.setColorAt(n, color.set(PETALS[n % PETALS.length]!));
      at.scale.setScalar(size * 0.045);
      at.position.y += 0.015;
      at.updateMatrix();
      eyes.setMatrixAt(n, at.matrix);
      if (PETALS[n % PETALS.length] === '#ffd23f') eyes.setColorAt(n, color.set('#d98a1a'));
      else eyes.setColorAt(n, color.set('#ffffff'));
    });
    this.root.add(grass, heads, eyes);
  }

  private buildButterflies() {
    const looks = [
      ['#ff8fc2', -3.6, 1.7, -3.2, 0.9],
      ['#7cc5f5', 3.7, 1.9, -3.7, 0.75],
      ['#ffd23f', 0.6, 2.1, -5.7, 1.05],
    ] as const;
    for (const [color, x, y, z, pace] of looks) {
      const root = new Group();
      const body = this.kit.blob(this.kit.mat('#4a3b52'), 0.035, 0.035, 0.13);
      const wings = [-1, 1].map((side) => {
        const hinge = new Group();
        const wing = this.kit.mat(color, { roughness: 0.6 });
        hinge.add(
          this.kit.blob(wing, 0.15, 0.012, 0.12, side * 0.15, 0, -0.06),
          this.kit.blob(wing, 0.11, 0.012, 0.09, side * 0.11, 0, 0.09),
        );
        root.add(hinge);
        return hinge;
      });
      // The left wing opens the other way round.
      root.add(body);
      root.scale.setScalar(1.25);
      this.root.add(root);
      this.butterflies.push({
        root,
        wings: [wings[1]!, wings[0]!],
        home: new Vector3(x, y, z),
        pace,
      });
    }
    this.update(0, true);
  }
}

/** A flag of the bunting: a triangle, point down, seen from both sides. */
const FLAG = (() => {
  const shape = new Shape();
  shape.moveTo(-0.24, 0);
  shape.lineTo(0.24, 0);
  shape.lineTo(0, -0.5);
  shape.closePath();
  return new ShapeGeometry(shape);
})();

/** Three blades leaning apart, in one shape. */
function tuftGeometry(): BufferGeometry {
  const blades = [-0.45, 0.05, 0.5].map((lean, n) => {
    const blade = new ConeGeometry(0.035, n === 1 ? 0.3 : 0.22, 5);
    blade.translate(0, n === 1 ? 0.15 : 0.11, 0);
    blade.rotateZ(-lean);
    blade.translate((n - 1) * 0.045, 0, 0);
    return blade;
  });
  const tuft = mergeGeometries(blades);
  for (const blade of blades) blade.dispose();
  return tuft;
}

/** Five round petals lying flat. */
function petalGeometry(): BufferGeometry {
  const petals = Array.from({ length: 5 }, (_, n) => {
    const angle = (n / 5) * Math.PI * 2;
    const petal = new CircleGeometry(0.065, 9);
    petal.rotateX(-Math.PI / 2);
    petal.translate(Math.cos(angle) * 0.08, 0, Math.sin(angle) * 0.08);
    return petal;
  });
  const flower = mergeGeometries(petals);
  for (const petal of petals) petal.dispose();
  return flower;
}
