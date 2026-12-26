import { DoubleSide, ExtrudeGeometry, Group, Mesh, Shape, Vector3 } from 'three';
import type { Kit } from '../../../shared/three/toy-kit';
import { Creature, type Mood } from './creature';

const COAT = ['#9a63e8', '#ad7bf2', '#8650d6'];
const SKIN = '#ff9ad0';

/** The purple one: a fluffy bat with enormous ears that never comes down to walk. */
export class Flutter extends Creature {
  private readonly wings: { arm: Group; hand: Group }[] = [];
  private readonly ears: Group[] = [];
  private readonly feet: Group[] = [];
  private beat = 0;

  constructor(kit: Kit) {
    super(kit);
    const coat = COAT.map((colour) => kit.mat(colour));
    this.head.add(
      this.part('flutter-ball', (add) => {
        add(kit.blob(coat[0]!, 0.27, 0.27, 0.25, 0, 0.5, 0));
        this.fur(add, coat, [0.26, 0.26, 0.24], [0, 0.5, 0], {
          rows: 7,
          around: 16,
          long: 0.14,
          wide: 0.052,
          bare: ({ x, y, z }) => z > 0.55 && y > -0.75 && y < 0.6 && Math.abs(x) < 0.75,
        });
        add(
          kit.blob(kit.mat('#e6d2ff'), 0.21, 0.2, 0.08, 0, 0.49, 0.19),
          kit.blob(kit.mat(SKIN), 0.035, 0.026, 0.025, 0, 0.525, 0.275),
        );
        // A tuft between the ears.
        for (let n = 0; n < 3; n++) {
          const lock = kit.blob(coat[n]!, 0.03, 0.09, 0.03, (n - 1) * 0.045, 0.79, 0.04);
          lock.rotation.set(0.35, 0, (1 - n) * 0.45);
          add(lock);
        }
      }),
      this.eye('flutter', [-0.105, 0.585, 0.215], 0.092, '#4fd06b', COAT[0]!, -0.18),
      this.eye('flutter', [0.105, 0.585, 0.215], 0.092, '#4fd06b', COAT[0]!, 0.18),
      this.mouth,
      this.bandage,
    );
    this.mouth.position.set(0, 0.48, 0.262);
    this.mouth.add(
      this.part('flutter-mouth', (add) => {
        add(
          this.grin('#4a1a58', 0.125, 0.165),
          kit.blob(kit.mat('#ff8fb4'), 0.06, 0.04, 0.025, 0, -0.12, 0.014),
        );
        for (const side of [-1, 1]) {
          const fang = new Mesh(kit.cone, kit.mat('#ffffff'));
          fang.scale.set(0.024, 0.08, 0.02);
          fang.position.set(side * 0.065, -0.03, 0.028);
          fang.rotation.x = Math.PI;
          add(fang);
        }
      }),
    );
    this.bandage.position.set(0.02, 0.74, 0.155);
    this.bandage.rotation.set(-0.8, 0.1, 0.2);

    for (const side of [-1, 1]) {
      const ear = new Group();
      ear.position.set(side * 0.15, 0.7, 0);
      ear.add(
        this.part('flutter-ear', (add) => {
          const outer = kit.blob(coat[0]!, 0.095, 0.2, 0.05, 0, 0.14, 0);
          const inner = kit.blob(kit.mat(SKIN), 0.06, 0.145, 0.03, 0, 0.135, 0.032);
          const tip = new Mesh(kit.cone, coat[2]);
          tip.scale.set(0.05, 0.12, 0.035);
          tip.position.set(0, 0.35, 0);
          add(outer, inner, tip);
        }),
      );
      this.ears.push(ear);
      this.head.add(ear);

      const foot = new Group();
      foot.position.set(side * 0.09, 0.27, 0.05);
      foot.add(
        this.part('flutter-foot', (add) => {
          add(
            kit.blob(kit.mat(SKIN), 0.022, 0.06, 0.022, 0, -0.04, 0),
            kit.blob(kit.mat(SKIN), 0.05, 0.03, 0.065, 0, -0.1, 0.02),
          );
          for (const toe of [-1, 0, 1])
            add(kit.blob(kit.mat('#6b3bb8'), 0.013, 0.016, 0.024, toe * 0.028, -0.105, 0.08));
        }),
      );
      this.feet.push(foot);
      this.body.add(foot);
      this.buildWing(side);
    }
  }

  /** A bat's wing in two halves; the outer one trails the inner one. */
  private buildWing(side: number) {
    const { kit } = this;
    const mirror = new Group();
    mirror.scale.x = side;
    mirror.position.set(side * 0.2, 0.56, -0.08);
    const arm = new Group();
    const hand = new Group();
    hand.position.set(0.32, 0.12, 0);
    const skin = kit.mat(SKIN, { side: DoubleSide });
    const bone = kit.mat(COAT[2]!);
    const v = (x: number, y: number) => new Vector3(x, y, 0.012);
    arm.add(
      this.part('flutter-arm', (add) => {
        const shape = new Shape();
        shape.moveTo(-0.03, 0.03);
        shape.quadraticCurveTo(0.14, 0.15, 0.32, 0.12);
        shape.lineTo(0.28, -0.22);
        shape.quadraticCurveTo(0.17, -0.13, 0.11, -0.24);
        shape.quadraticCurveTo(0.04, -0.14, -0.03, -0.16);
        shape.closePath();
        add(
          new Mesh(sheet(shape), skin),
          kit.rod(bone, v(-0.03, 0.02), v(0.32, 0.12), 0.026, 0.018),
          kit.rod(bone, v(0.32, 0.12), v(0.11, -0.23), 0.012, 0.005),
        );
      }),
      hand,
    );
    hand.add(
      this.part('flutter-hand', (add) => {
        const shape = new Shape();
        shape.moveTo(0, 0);
        shape.quadraticCurveTo(0.2, 0.09, 0.38, 0.02);
        shape.quadraticCurveTo(0.28, -0.08, 0.27, -0.25);
        shape.quadraticCurveTo(0.17, -0.2, 0.1, -0.36);
        shape.quadraticCurveTo(0.05, -0.28, -0.04, -0.34);
        shape.closePath();
        add(
          new Mesh(sheet(shape), kit.mat('#ff7fc0', { side: DoubleSide })),
          kit.rod(bone, v(0, 0), v(0.2, 0.06), 0.018, 0.012),
          kit.rod(bone, v(0.2, 0.06), v(0.38, 0.02), 0.012, 0.004),
          kit.rod(bone, v(0, 0), v(0.27, -0.24), 0.012, 0.004),
          kit.rod(bone, v(0, 0), v(0.1, -0.35), 0.012, 0.004),
          kit.blob(kit.mat('#fff0cf'), 0.014, 0.04, 0.014, 0, 0.03, 0.01),
        );
      }),
    );
    mirror.add(arm);
    this.body.add(mirror);
    this.wings.push({ arm, hand });
  }

  protected move({ t, dt, walk, eager, tease, hit, tumble, dance, calm }: Mood) {
    this.beat += dt * (10 + walk * 7 + eager * 6 + dance * 5);
    const flap = calm ? 0.35 : Math.sin(this.beat);
    const trail = calm ? 0 : Math.sin(this.beat - 1.1);
    const giggle = calm ? 0 : tease * Math.sin(t * 26);
    const drift = calm ? 0 : 1;
    const { body } = this;
    // It hangs in the air: up with every beat, and in a slow figure of eight.
    body.position.set(
      Math.sin(t * 1.2) * 0.06 * drift,
      0.13 -
        Math.sin(this.beat - 0.6) * 0.035 * drift +
        Math.sin(t * 2.4) * 0.05 * drift +
        dance * 0.12,
      0,
    );
    body.rotation.set(
      0.38 * walk + eager * 0.12 - tease * 0.25 - hit * 0.4,
      Math.sin(t * 3.4) * 0.8 * dance,
      Math.sin(t * 1.2 - 0.8) * 0.12 * drift + giggle * 0.08 + tumble * 0.2,
    );
    const tall = 1 + giggle * 0.05 - hit * 0.18;
    body.scale.set(1 / Math.sqrt(tall), tall, 1 / Math.sqrt(tall));
    for (const { arm, hand } of this.wings) {
      arm.rotation.z = 0.12 + flap * 0.62 - hit * 0.6;
      arm.rotation.y = 0.25 - Math.cos(this.beat) * 0.28 * drift;
      hand.rotation.z = -0.1 + trail * 0.6 - Math.max(0, Math.cos(this.beat)) * 0.4 * drift;
    }
    this.ears.forEach((ear, n) => {
      const side = n ? 1 : -1;
      const twitch = calm ? 0 : Math.max(0, Math.sin(t * 2.7 + n * 2) - 0.92) * 4;
      ear.rotation.z = side * -(0.32 + tease * 0.3 + hit * 0.7 + twitch) + trail * 0.05;
      ear.rotation.x = -walk * 0.45 - trail * 0.07 - hit * 0.3;
    });
    this.feet.forEach((foot, n) => {
      foot.rotation.x = 0.25 + walk * 0.8 + (calm ? 0 : Math.sin(t * 3 + n * 2) * 0.22) - hit * 0.8;
    });
  }
}

function sheet(shape: Shape) {
  return new ExtrudeGeometry(shape, { depth: 0.01, bevelEnabled: false, curveSegments: 6 });
}
