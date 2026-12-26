import { DoubleSide, Group, Mesh } from 'three';
import type { Kit } from '../../../shared/three/toy-kit';
import { Creature, type Mood } from './creature';

const SKIN = '#58bf4a';
const DEEP = '#3f9e3c';
const TUMMY = '#d8ee9a';

/** The green one: a swamp thing that is mostly mouth, and waddles along with a wooden spoon. */
export class Snapper extends Creature {
  /** The upper half of its head, hinged at the back. */
  private readonly snout = new Group();
  private readonly arms: Group[] = [];
  private readonly feet: Group[] = [];

  constructor(kit: Kit) {
    super(kit);
    const skin = kit.mat(SKIN);
    const deep = kit.mat(DEEP);
    const tooth = kit.mat('#fffbe9');
    this.body.add(
      this.part('snapper-body', (add) => {
        add(
          kit.blob(skin, 0.33, 0.25, 0.29, 0, 0.3, 0),
          kit.blob(kit.mat(TUMMY), 0.26, 0.2, 0.12, 0, 0.28, 0.19),
          kit.blob(skin, 0.4, 0.13, 0.33, 0, 0.47, 0.03),
          kit.blob(kit.mat(TUMMY), 0.36, 0.09, 0.27, 0, 0.45, 0.09),
        );
        // The bowl of the mouth, its tongue and the lower teeth.
        const bowl = new Mesh(kit.cylinder, kit.mat('#7d1f3c', { side: DoubleSide }));
        bowl.scale.set(0.365, 0.02, 0.3);
        bowl.position.set(0, 0.565, 0.04);
        add(bowl, kit.blob(kit.mat('#ff86a0'), 0.17, 0.035, 0.2, 0, 0.585, 0.13));
        for (const [a, size] of [
          [-0.95, 1],
          [-0.35, 0.8],
          [0.42, 1.25],
          [1, 0.9],
        ] as const) {
          const fang = new Mesh(kit.cone, tooth);
          fang.scale.set(0.036, 0.1 * size, 0.036);
          fang.position.set(Math.sin(a) * 0.35, 0.6, 0.04 + Math.cos(a) * 0.285);
          add(fang);
        }
        // Moss, warts and a pair of mushrooms growing on its back.
        for (const [x, y, z, r] of [
          [-0.3, 0.36, 0.08, 0.04],
          [0.31, 0.3, 0.05, 0.05],
          [0.24, 0.2, 0.16, 0.03],
          [-0.24, 0.22, 0.14, 0.035],
        ] as const)
          add(kit.blob(deep, r, r, r * 0.6, x, y, z));
        for (const [x, z, size, lean] of [
          [-0.1, -0.29, 1, 0.5],
          [0.08, -0.27, 0.72, -0.3],
        ] as const) {
          const stalk = kit.can(
            kit.mat('#fff0d2'),
            0.03 * size,
            0.17 * size,
            x,
            0.36 + 0.06 * size,
            z,
          );
          const cap = new Mesh(kit.hemisphere, kit.mat('#ff5d73'));
          cap.scale.set(0.1 * size, 0.075 * size, 0.1 * size);
          cap.position.set(x, 0.36 + 0.13 * size, z);
          stalk.rotation.z = cap.rotation.z = lean * 0.3;
          add(stalk, cap);
          for (const [dx, dz] of [
            [-0.05, 0.02],
            [0.045, 0.03],
            [0, -0.05],
          ] as const)
            add(
              kit.blob(
                kit.mat('#ffffff'),
                0.017 * size,
                0.012 * size,
                0.017 * size,
                x + dx * size,
                0.36 + 0.18 * size,
                z + dz * size,
              ),
            );
        }
      }),
    );
    // The upper half: a flat dome with teeth, nostrils and an eye on either side on top.
    this.snout.position.set(0, 0.58, -0.22);
    this.snout.add(
      this.part('snapper-top', (add) => {
        const dome = new Mesh(kit.hemisphere, skin);
        dome.scale.set(0.41, 0.19, 0.345);
        dome.position.set(0, 0, 0.26);
        const roof = new Mesh(kit.disc, kit.mat('#7d1f3c', { side: DoubleSide }));
        roof.scale.set(0.37, 0.3, 1);
        roof.rotation.x = Math.PI / 2;
        roof.position.set(0, -0.034, 0.26);
        add(dome, roof, kit.blob(skin, 0.42, 0.04, 0.35, 0, 0.01, 0.26));
        for (const side of [-1, 1]) {
          add(
            kit.blob(skin, 0.13, 0.12, 0.12, side * 0.19, 0.18, 0.24),
            kit.blob(deep, 0.022, 0.018, 0.018, side * 0.055, 0.105, 0.575),
            kit.blob(deep, 0.05, 0.02, 0.05, side * 0.05, 0.19, 0.16),
          );
        }
        for (const [a, size] of [
          [-0.7, 1],
          [-0.12, 0.7],
          [0.16, 0.7],
          [0.75, 1],
        ] as const) {
          const fang = new Mesh(kit.cone, tooth);
          fang.scale.set(0.034, 0.09 * size, 0.034);
          fang.position.set(Math.sin(a) * 0.37, -0.02, 0.26 + Math.cos(a) * 0.31);
          fang.rotation.x = Math.PI;
          add(fang);
        }
        // Two leaves stand up like a bad haircut.
        for (const side of [-1, 1]) {
          const leaf = kit.blob(kit.mat('#9be05a'), 0.04, 0.11, 0.015, side * 0.04, 0.27, 0.16);
          leaf.rotation.set(-0.25, 0, side * -0.55);
          add(leaf);
        }
      }),
      this.eye('snapper', [-0.19, 0.225, 0.31], 0.105, '#ff9d2e', DEEP, -0.14),
      this.eye('snapper', [0.19, 0.225, 0.31], 0.105, '#ff9d2e', DEEP, 0.14),
      this.bandage,
    );
    this.bandage.position.set(0.02, 0.17, 0.42);
    this.bandage.rotation.set(-0.95, 0, 0.3);
    this.head.add(this.snout);

    for (const side of [-1, 1]) {
      const arm = new Group();
      arm.position.set(side * 0.33, 0.36, 0.1);
      arm.add(
        this.part('snapper-arm', (add) => {
          add(
            kit.blob(skin, 0.055, 0.12, 0.055, 0, -0.08, 0),
            kit.blob(deep, 0.065, 0.055, 0.065, 0, -0.18, 0.02),
          );
        }),
      );
      if (side < 0)
        arm.add(
          this.part('snapper-spoon', (add) => {
            const handle = kit.can(kit.mat('#a8703c'), 0.024, 0.5, 0, 0, 0);
            const bowl = kit.blob(kit.mat('#bd8349'), 0.1, 0.13, 0.045, 0, 0.32, 0);
            const dent = kit.blob(kit.mat('#8a5a2d'), 0.07, 0.095, 0.02, 0, 0.325, 0.034);
            const spoon = new Group();
            spoon.add(handle, bowl, dent);
            spoon.position.set(0, -0.16, 0.1);
            spoon.rotation.set(0.75, 0, 0);
            add(spoon);
          }),
        );
      this.arms.push(arm);
      this.body.add(arm);
      const foot = new Group();
      foot.position.set(side * 0.18, 0, 0);
      foot.add(
        this.part('snapper-foot', (add) => {
          add(
            kit.blob(skin, 0.09, 0.1, 0.09, 0, 0.1, 0),
            kit.blob(deep, 0.12, 0.045, 0.16, 0, 0.045, 0.05),
          );
          for (const toe of [-1, 0, 1])
            add(kit.blob(deep, 0.045, 0.036, 0.07, toe * 0.085, 0.036, 0.17));
        }),
      );
      this.feet.push(foot);
      this.root.add(foot);
    }
  }

  protected override speak({ t, eager, walk, calm }: Mood): number {
    // It snaps while it waits, quicker as the time runs out.
    if (calm) return 0.35;
    const snap = Math.max(0, Math.sin(t * (1.6 + eager * 5)));
    return 0.12 + snap ** 3 * (0.35 + eager * 0.35) + walk * 0.15;
  }

  protected move({ t, stride, walk, eager, tease, hit, tumble, dance, calm }: Mood) {
    const still = calm ? 0 : 1 - walk;
    const step = Math.sin(stride);
    const beat = calm ? 0 : t * 7.5;
    const giggle = calm ? 0 : tease * Math.sin(t * 25);
    const breath = Math.sin(t * 2.2) * still;
    this.snout.rotation.x = -this.open * 0.62;
    const { body } = this;
    body.position.y =
      0.03 + Math.abs(step) * 0.045 * walk + dance * Math.abs(Math.sin(beat)) * 0.1 + tumble * 0.1;
    // A duck's waddle: it leans well over the foot that carries it.
    body.rotation.set(
      0.05 * walk + eager * 0.06 - tease * 0.2 - hit * 0.35,
      -step * 0.22 * walk + Math.sin(beat / 2) * 0.45 * dance,
      step * 0.2 * walk + Math.sin(t * 1.3) * 0.04 * still + giggle * 0.05,
    );
    const tall = 1 + breath * 0.03 + giggle * 0.04 - hit * 0.15;
    body.scale.set(1 / Math.sqrt(tall), tall, 1 / Math.sqrt(tall));
    this.feet.forEach((foot, n) => {
      const phase = stride + n * Math.PI;
      const up = Math.max(0, Math.sin(phase));
      foot.position.y =
        up * 0.09 * walk + tumble * 0.1 + dance * Math.max(0, Math.sin(beat + n * Math.PI)) * 0.08;
      foot.position.z = Math.cos(phase) * -0.12 * walk;
      foot.rotation.x = -up * 0.6 * walk + tumble * 0.7;
      foot.rotation.y = (n ? 1 : -1) * 0.3;
    });
    const [spoon, free] = this.arms;
    // The spoon beats time: slowly while it waits, faster the less time there is.
    const drum = calm ? 0 : Math.sin(t * (3 + eager * 8)) * (0.2 + eager * 0.35) * (1 - tease);
    spoon!.rotation.set(
      -0.55 - drum - (dance + tumble + hit) * 1.4 - step * 0.3 * walk,
      0,
      -0.35 - dance * 0.3,
    );
    free!.rotation.set(
      -0.2 + step * 0.4 * walk - tease * 1.1 - (dance + tumble + hit) * 1.7,
      0,
      0.55 - tease * 0.75 + (dance + tumble) * 0.3 + giggle * 0.08,
    );
  }
}
