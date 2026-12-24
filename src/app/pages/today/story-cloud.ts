import { Group, Mesh, type Object3D, TorusGeometry, Vector3 } from 'three';
import { seeded } from '../../core/random';
import { TOP } from '../../shared/archipelago/heights';
import { Parts, type Xyz } from '../../shared/archipelago/parts';
import { smooth } from '../../shared/three/motion';
import type { Kit } from '../../shared/three/toy-kit';
import { CLOUD_THINGS, type StoryCloud } from './story';

type Gift = NonNullable<StoryCloud['gives']>;

/** Where a thing sticks out of the cloud, and how far it leans. */
const POCKETS: readonly (readonly [number, number, number, number])[] = [
  [-0.95, 0.72, 0.1, 0.55],
  [0.98, 0.78, 0.05, -0.55],
  [-0.38, 1.12, -0.05, 0.2],
  [0.42, 1.16, -0.1, -0.22],
  [-1.32, 0.18, 0.15, 1],
  [1.36, 0.22, 0.15, -1],
];
/** What was given back lies here, in front of its owner. */
const GIVEN = new Vector3(-0.55, TOP + 0.62, 3.2);
/** Small enough to stay in the picture on a phone. */
const SIZE = 0.86;
const HOP_AT = 1.1;
const HOP = 1.3;
const RAINBOW = ['#f2545b', '#ff9a3d', '#ffd84a', '#5cc46a', '#4aa3ec', '#9a6fe0'];
const DROPS = 60;

const THINGS: Readonly<Record<Gift, (p: Parts) => Parts>> = {
  button: (p) => {
    p.can('#e5484d', [0, 0.1, 0], 0.4, 0.12, [Math.PI / 2, 0, 0]);
    p.ring('#ff8b8e', [0, 0.1, 0.07], 0.34, 0.05);
    for (const [x, y] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ])
      p.ball('#7d1f2a', [x! * 0.12, 0.1 + y! * 0.12, 0.08], [0.055, 0.055, 0.03]);
    return p;
  },
  hand: (p) =>
    p
      .rod('#f2b632', [0, -0.35, 0], [0, 0.42, 0], 0.06)
      .cone('#f2b632', [0, 0.58, 0], 0.2, 0.36)
      .ring('#f2b632', [0, -0.42, 0], 0.13, 0.05),
  crown: (p) => {
    p.can('#ffcc3e', [0, 0, 0], 0.36, 0.24);
    for (let point = 0; point < 5; point++) {
      const turn = (point / 5) * Math.PI * 2 + Math.PI / 2;
      const [x, z] = [Math.cos(turn) * 0.27, Math.sin(turn) * 0.27];
      p.cone('#ffcc3e', [x, 0.26, z], 0.13, 0.34);
      p.ball(point % 2 ? '#e5484d' : '#4aa3ec', [x, 0.46, z], 0.075);
    }
    return p;
  },
  spoon: (p) =>
    p
      .rod('#c98a4b', [0, -0.45, 0], [0, 0.3, 0], 0.06)
      .ball('#c98a4b', [0, 0.48, 0], [0.22, 0.29, 0.09])
      .ball('#9a6230', [0, 0.48, 0.06], [0.14, 0.2, 0.06]),
  sock: (p) => {
    for (const [index, colour] of ['#ffffff', '#ff7fae', '#ffffff', '#ff7fae'].entries())
      p.can(colour, [0, 0.42 - index * 0.17, 0], 0.17, 0.18);
    return p
      .ball('#ff7fae', [0.02, -0.24, 0], [0.19, 0.17, 0.17])
      .ball('#ffffff', [0.22, -0.27, 0], [0.23, 0.14, 0.16])
      .ball('#4aa3ec', [0.4, -0.27, 0], [0.12, 0.13, 0.15]);
  },
  horseshoe: (p) => {
    p.ring('#ffc53a', [0, 0.05, 0], 0.32, 0.1, [0, 0, 0], 0.5);
    for (const side of [-1, 1]) {
      p.rod('#ffc53a', [side * 0.32, 0.06, 0], [side * 0.25, -0.36, 0], 0.1);
      p.ball('#a5700f', [side * 0.31, 0.02, 0.1], 0.04).ball(
        '#a5700f',
        [side * 0.2, 0.3, 0.1],
        0.04,
      );
    }
    return p;
  },
  balloon: (p) =>
    p
      .rod('#ffffff', [0, -1.1, 0], [0, 0.1, 0], 0.02)
      .ball('#ff4f6d', [0, 0.6, 0], [0.46, 0.54, 0.46])
      .ball('#ffc2cc', [-0.18, 0.8, 0.36], [0.09, 0.13, 0.05], [0, -0.4, 0.4])
      .cone('#ff4f6d', [0, 0.06, 0], 0.09, 0.12),
};

/** Nimbo, the little cloud: what sticks in it, what hops out of it, and its rain. */
export class CloudModel {
  readonly root = new Group();
  private readonly body = new Group();
  private gift?: Object3D;
  private readonly from = new Vector3();
  private readonly drops: { readonly mesh: Mesh; readonly phase: number }[] = [];
  private readonly bow = new Group();
  private readonly home: Vector3;
  private readonly fallsFrom: number;

  constructor(
    kit: Kit,
    private readonly cloud: StoryCloud,
    rainbow: boolean,
  ) {
    const { lift, things, gives, balloon, rain } = cloud;
    // High up it drifts back over the place, so it stays in the picture.
    const far = smooth((lift - 1) / 0.8);
    this.home = new Vector3(1.95 + far * 0.2, TOP + 0.78 + lift * 2.3, 2.5 - far * 5.5);
    // On a page that gives something back, it starts as heavy as before.
    this.fallsFrom = gives === 'balloon' ? 1.5 : gives ? -0.25 : 0;
    this.root.add(this.body);
    this.root.scale.setScalar(SIZE);
    this.body.add(this.puffs(kit));
    const first = CLOUD_THINGS.length - things;
    CLOUD_THINGS.forEach((thing, index) => {
      const [x, y, z, lean] = POCKETS[index]!;
      const mesh = this.thing(kit, thing);
      mesh.rotation.z = lean;
      mesh.position.set(x, y, z);
      if (index >= first) this.body.add(mesh);
      else if (thing === gives) {
        this.gift = mesh;
        this.from.set(x, y, z);
        this.root.add(mesh);
      }
    });
    if (balloon || gives === 'balloon') {
      const mesh = this.thing(kit, 'balloon');
      // In the wind up there it trails beside the cloud, clear of the menu.
      mesh.position.set(0.15 + far * 1.45, 1.8 - far * 0.75, -0.1);
      mesh.rotation.z = -far * 0.9;
      if (balloon) this.body.add(mesh);
      else {
        this.gift = mesh;
        this.from.copy(mesh.position);
        this.root.add(mesh);
      }
    }
    if (rain) {
      const random = seeded(17);
      const wet = kit.mat('#4f9fe8', { transparent: true, opacity: 0.9 });
      for (let index = 0; index < DROPS; index++) {
        const mesh = new Mesh(kit.ball, wet);
        mesh.scale.set(0.055, 0.19, 0.055);
        mesh.position.set((random() - 0.5) * 2.5, 0, (random() - 0.5) * 1.3);
        this.drops.push({ mesh, phase: random() });
        this.root.add(mesh);
      }
    }
    if (rainbow) {
      RAINBOW.forEach((colour, index) => {
        const arc = new Mesh(
          kit.shape(
            `rainbow-${index}`,
            () => new TorusGeometry(5.6 - index * 0.27, 0.15, 8, 72, Math.PI),
          ),
          kit.mat(colour, { emissive: colour, emissiveIntensity: 0.35 }),
        );
        this.bow.add(arc);
      });
      this.bow.position.set(0.3, TOP - 0.7, -4);
    }
  }

  /** The rainbow stands still behind everything, so it is no part of the cloud. */
  get rainbow(): Group {
    return this.bow;
  }

  animate(t: number, age: number, calm: boolean) {
    const { cloud, home, root, body, gift } = this;
    const hop = calm ? 1 : smooth((age - HOP_AT) / HOP);
    const drift = calm ? 0 : Math.sin(t * 1.1);
    const floats = cloud.lift > 0 ? 1 : 0;
    root.position.set(home.x, home.y + this.fallsFrom * (1 - hop) + drift * 0.09 * floats, home.z);
    root.rotation.y = -0.22;
    // It breathes; a worried cloud sighs more slowly and deeper.
    const breath = calm ? 0 : Math.sin(t * (cloud.look === 'worried' ? 1.4 : 2));
    body.scale.set(1 + breath * 0.02, 1 - breath * 0.03, 1);
    body.rotation.z = calm ? 0 : 0.03 * Math.sin(t * 0.8);
    if (gift) {
      // From its pocket in an arc to its owner; a balloon flies off upwards instead.
      const goal = GIVEN.clone().sub(root.position).divideScalar(SIZE);
      goal.applyAxisAngle(UP, -root.rotation.y);
      if (cloud.gives === 'balloon') goal.set(-1.6, 4.4, -1);
      gift.position.lerpVectors(this.from, goal, hop);
      gift.position.y += Math.sin(Math.PI * hop) * 1.5 + (calm ? 0 : 0.06 * Math.sin(t * 2.2));
      gift.scale.setScalar(1 + (cloud.gives === 'balloon' ? 0 : 0.75) * hop);
      gift.rotation.y = calm ? 0 : Math.PI * 2 * hop + 0.35 * Math.sin(t * 1.2) * hop;
      gift.rotation.z *= hop < 1 ? 0.98 : 0;
    }
    const ground = (TOP - root.position.y) / SIZE;
    for (const { mesh, phase } of this.drops) {
      const share = calm ? phase : (t * 0.75 + phase) % 1;
      mesh.position.y = -0.55 + (ground + 0.55) * share;
      mesh.visible = calm || age > 0.6 + phase * 1.8;
    }
    this.bow.scale.setScalar(calm ? 1 : 0.75 + 0.25 * smooth(age / 2));
    this.bow.position.y = TOP - 0.7 - (calm ? 0 : 5 * (1 - smooth(age / 2.4)));
  }

  private puffs(kit: Kit): Mesh {
    const { grey = false, look } = this.cloud;
    const body = kit.bake(`cloud-${grey}-${look}`, () => {
      const p = new Parts(kit);
      const [light, shade] = grey ? ['#aab4c8', '#8d99b2'] : ['#ffffff', '#dce8f8'];
      const puffs: readonly (readonly [Xyz, number])[] = [
        [[0, 0.22, 0], 0.98],
        [[-0.85, 0.05, 0.02], 0.7],
        [[0.88, 0.08, 0], 0.72],
        [[-0.45, 0.68, -0.12], 0.62],
        [[0.45, 0.72, -0.12], 0.66],
        [[-1.38, -0.16, 0], 0.42],
        [[1.42, -0.14, 0], 0.44],
      ];
      for (const [at, radius] of puffs) p.ball(light, at, [radius, radius * 0.9, radius * 0.82]);
      for (const x of [-0.9, 0, 0.9]) p.ball(shade, [x, -0.36, 0.02], [0.72, 0.3, 0.6]);
      for (const side of [-1, 1]) {
        p.ball('#3b3560', [side * 0.3, 0.26, 0.79], [0.1, 0.14, 0.06]);
        p.ball('#ffffff', [side * 0.3 + 0.035, 0.32, 0.85], 0.04);
        p.ball('#ffb3c0', [side * 0.56, 0.06, 0.72], [0.14, 0.085, 0.05]);
      }
      if (look === 'happy') p.ring('#3b3560', [0, 0.08, 0.83], 0.14, 0.03, [0.1, 0, Math.PI], 0.5);
      else {
        p.ball('#3b3560', [0, 0, 0.82], [0.075, 0.06, 0.04]);
        for (const side of [-1, 1])
          p.ball('#3b3560', [side * 0.31, 0.5, 0.75], [0.12, 0.025, 0.03], [0, 0, -side * 0.4]);
      }
      return p.group;
    });
    body.castShadow = true;
    return body;
  }

  private thing(kit: Kit, name: Gift): Mesh {
    const mesh = kit.bake(`thing-${name}`, () => THINGS[name](new Parts(kit)).group);
    mesh.castShadow = true;
    return mesh;
  }
}
const UP = new Vector3(0, 1, 0);
