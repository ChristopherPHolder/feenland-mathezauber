import { Group } from 'three';
import type { Kit } from '../../../shared/three/toy-kit';
import { Creature, type Mood } from './creature';

const COAT = ['#ff5a48', '#ff7358', '#ee4238'];
const CLAW = '#5d2230';

/** The red one: a shaggy ball with big horns that stomps along, arms swinging. */
export class Rumbler extends Creature {
  private readonly arms: Group[] = [];
  private readonly feet: Group[] = [];

  constructor(kit: Kit) {
    super(kit);
    const coat = COAT.map((colour) => kit.mat(colour));
    this.head.add(
      this.part('rumbler-ball', (add) => {
        add(kit.blob(coat[0]!, 0.35, 0.34, 0.32, 0, 0.47, 0));
        this.fur(add, coat, [0.34, 0.33, 0.31], [0, 0.47, 0], {
          rows: 8,
          around: 19,
          long: 0.19,
          wide: 0.062,
          bare: ({ x, y, z }) => z > 0.62 && y > -0.52 && y < 0.62 && Math.abs(x) < 0.7,
        });
        // The face: a lighter, short-haired patch.
        add(kit.blob(kit.mat('#ff8a6b'), 0.27, 0.25, 0.1, 0, 0.47, 0.24));
        // A crest of long hair blown backwards.
        for (let n = 0; n < 7; n++) {
          const lock = kit.blob(coat[n % 3]!, 0.045, 0.17, 0.05, (n - 3) * 0.05, 0.86, -0.03);
          lock.rotation.set(-0.5 - (n % 2) * 0.35, 0, (3 - n) * 0.24);
          add(lock);
        }
        for (const side of [-1, 1]) {
          this.horn(
            add,
            [
              [side * 0.21, 0.7, 0.03],
              [side * 0.36, 0.81, 0.04],
              [side * 0.38, 0.97, 0.1],
            ],
            0.075,
          );
          const brow = kit.blob(kit.mat('#b52a2e'), 0.1, 0.03, 0.035, side * 0.14, 0.72, 0.3);
          brow.rotation.z = side * 0.32;
          add(brow);
        }
      }),
      this.eye('rumbler', [-0.135, 0.585, 0.29], 0.105, '#ffb02e', '#ff6a50', -0.16),
      this.eye('rumbler', [0.135, 0.585, 0.29], 0.105, '#ffb02e', '#ff6a50', 0.16),
      this.mouth,
      this.bandage,
    );
    this.mouth.position.set(0, 0.45, 0.33);
    this.mouth.add(
      this.part('rumbler-mouth', (add) => {
        add(
          this.grin('#5a1526', 0.185, 0.21),
          kit.blob(kit.mat('#ff8fa0'), 0.095, 0.055, 0.03, 0, -0.15, 0.018),
          kit.blob(kit.mat('#fffbe9'), 0.032, 0.05, 0.02, -0.06, -0.015, 0.035),
          kit.blob(kit.mat('#fffbe9'), 0.028, 0.038, 0.02, 0.075, -0.02, 0.033),
        );
      }),
    );
    this.bandage.position.set(0.15, 0.79, 0.2);
    this.bandage.rotation.set(-0.7, 0.35, 0);

    for (const side of [-1, 1]) {
      const arm = new Group();
      arm.position.set(side * 0.32, 0.5, 0.1);
      arm.add(
        this.part('rumbler-arm', (add) => {
          add(
            kit.blob(coat[1]!, 0.075, 0.14, 0.08, 0, -0.1, 0),
            kit.blob(coat[0]!, 0.09, 0.085, 0.095, 0, -0.23, 0.03),
          );
          this.fur(add, coat, [0.07, 0.13, 0.075], [0, -0.1, 0], {
            rows: 4,
            around: 8,
            long: 0.1,
            wide: 0.04,
          });
          for (const toe of [-1, 0, 1])
            add(kit.blob(kit.mat(CLAW), 0.026, 0.03, 0.036, toe * 0.045, -0.275, 0.09));
        }),
      );
      this.arms.push(arm);
      const foot = new Group();
      foot.add(
        this.part('rumbler-foot', (add) => {
          add(
            kit.blob(coat[0]!, 0.085, 0.12, 0.09, 0, 0.13, -0.02),
            kit.blob(coat[1]!, 0.115, 0.07, 0.15, 0, 0.065, 0.03),
          );
          for (const toe of [-1, 0, 1])
            add(kit.blob(kit.mat(CLAW), 0.035, 0.04, 0.05, toe * 0.065, 0.045, 0.15));
        }),
      );
      foot.position.set(side * 0.16, 0, 0);
      this.feet.push(foot);
      this.body.add(arm);
      this.root.add(foot);
    }
  }

  protected move({ t, stride, walk, eager, tease, hit, tumble, dance, calm }: Mood) {
    const still = calm ? 0 : 1 - walk;
    const step = Math.sin(stride);
    const beat = calm ? 0 : t * 7.5;
    // The ball rolls from foot to foot and drops onto each one.
    const drop = Math.abs(step);
    const jig = dance * Math.abs(Math.sin(beat));
    const breath = Math.sin(t * (2 + eager * 3)) * still;
    const giggle = calm ? 0 : tease * Math.sin(t * 26);
    const { body } = this;
    body.position.y = drop * 0.07 * walk + jig * 0.12 + tumble * 0.1;
    body.rotation.set(
      0.12 * walk + eager * 0.07 - tease * 0.16 - hit * 0.35,
      step * 0.16 * walk + Math.sin(beat / 2) * 0.5 * dance,
      step * 0.13 * walk + Math.sin(t * 1.1) * 0.03 * still + giggle * 0.05,
    );
    const tall =
      1 + breath * 0.025 + (drop - 0.6) * 0.1 * walk + giggle * 0.03 - hit * 0.12 + jig * 0.06;
    body.scale.set(1 / Math.sqrt(tall), tall, 1 / Math.sqrt(tall));
    this.feet.forEach((foot, n) => {
      const phase = stride + n * Math.PI;
      const up = Math.max(0, Math.sin(phase));
      foot.position.y =
        up * 0.13 * walk + tumble * 0.12 + dance * Math.max(0, Math.sin(beat + n * Math.PI)) * 0.1;
      foot.position.z = 0.02 + Math.cos(phase) * -0.15 * walk;
      foot.rotation.x = -up * 0.5 * walk + tumble * 0.8;
    });
    this.arms.forEach((arm, n) => {
      const side = n ? 1 : -1;
      const swing = Math.sin(stride + (n ? 0 : Math.PI)) * 0.75 * walk;
      // Teasing it holds its tummy, dancing and tumbling it throws its arms up.
      arm.rotation.x = swing - 0.45 - eager * 0.5 - tease * 0.7 - (dance + tumble + hit) * 1.9;
      arm.rotation.z =
        side * (0.3 + breath * 0.05 - tease * 0.5 + (dance + tumble) * 0.35) + giggle * 0.05;
      if (dance) arm.rotation.z += Math.sin(beat + n) * 0.25;
    });
  }
}
