import { DoubleSide, Group, Mesh, PlaneGeometry } from 'three';
import { FollowChain } from '../../../shared/three/motion';
import type { Kit } from '../../../shared/three/toy-kit';
import { Creature, type Mood } from './creature';

const COAT = ['#6f49c9', '#8259dc', '#5d3ab2'];
const TUMMY = '#cdb6f7';
const CLAW = '#fff0cf';
const TAIL = 5;

/** The boss of every fifth wave: a mountain of fur in a crown and a cape, with a heavy tread. */
export class King extends Creature {
  private readonly arms: { upper: Group; lower: Group }[] = [];
  private readonly feet: Group[] = [];
  private readonly cape = new Group();
  private readonly crown = new Group();
  private readonly tail: Group[] = [];
  private readonly wag = new FollowChain(TAIL, { frequency: 1.5, damping: 0.4, falloff: 0.9 });

  constructor(kit: Kit) {
    super(kit);
    const coat = COAT.map((colour) => kit.mat(colour));
    this.body.add(
      this.part('king-body', (add) => {
        add(
          kit.blob(coat[0]!, 0.36, 0.33, 0.33, 0, 0.36, 0),
          kit.blob(coat[0]!, 0.31, 0.22, 0.27, 0, 0.58, 0),
        );
        this.fur(add, coat, [0.36, 0.33, 0.32], [0, 0.36, 0], {
          rows: 7,
          around: 20,
          long: 0.15,
          wide: 0.055,
          bare: ({ x, z }) => z > 0.55 && Math.abs(x) < 0.72,
        });
        this.fur(add, coat, [0.3, 0.21, 0.26], [0, 0.6, 0], {
          rows: 4,
          around: 18,
          long: 0.15,
          wide: 0.055,
          from: 0.3,
          to: 0.7,
          bare: ({ z }) => z > 0.68,
        });
        add(
          kit.blob(kit.mat(TUMMY), 0.27, 0.27, 0.14, 0, 0.35, 0.22),
          kit.blob(kit.mat('#a98ce8'), 0.022, 0.028, 0.02, 0, 0.27, 0.352),
        );
      }),
    );
    this.head.position.set(0, 0.68, 0.05);
    this.head.add(
      this.part('king-head', (add) => {
        add(
          kit.blob(coat[0]!, 0.24, 0.2, 0.21, 0, 0.06, 0),
          kit.blob(kit.mat(TUMMY), 0.19, 0.12, 0.1, 0, -0.02, 0.15),
          kit.blob(kit.mat('#ff8fae'), 0.055, 0.038, 0.035, 0, 0.055, 0.255),
        );
        this.fur(add, coat, [0.23, 0.19, 0.2], [0, 0.06, 0], {
          rows: 6,
          around: 16,
          long: 0.13,
          wide: 0.05,
          bare: ({ x, y, z }) => z > 0.45 && y > -0.9 && y < 0.62 && Math.abs(x) < 0.85,
        });
        for (const side of [-1, 1]) {
          this.horn(
            add,
            [
              [side * 0.17, 0.15, 0],
              [side * 0.32, 0.2, 0.02],
              [side * 0.35, 0.34, 0.08],
            ],
            0.062,
          );
          const brow = kit.blob(coat[2]!, 0.075, 0.026, 0.03, side * 0.09, 0.2, 0.18);
          brow.rotation.z = side * -0.3;
          add(brow);
        }
      }),
      this.eye('king', [-0.09, 0.125, 0.17], 0.066, '#ffb02e', COAT[1]!, -0.16),
      this.eye('king', [0.09, 0.125, 0.17], 0.066, '#ffb02e', COAT[1]!, 0.16),
      this.mouth,
      this.crown,
      this.bandage,
    );
    this.mouth.position.set(0, 0.01, 0.245);
    this.mouth.add(
      this.part('king-mouth', (add) => {
        add(
          this.grin('#41132f', 0.155, 0.155),
          kit.blob(kit.mat('#ff86a0'), 0.07, 0.036, 0.025, 0, -0.11, 0.014),
        );
        // Tusks from below, one of them bigger.
        for (const [x, size] of [
          [-0.1, 1.2],
          [0.1, 0.9],
        ] as const) {
          const tusk = new Mesh(kit.cone, kit.mat(CLAW));
          tusk.scale.set(0.026, 0.085 * size, 0.022);
          tusk.position.set(x, -0.03, 0.028);
          add(tusk);
        }
      }),
    );
    this.crown.position.set(0, 0.235, -0.01);
    this.crown.rotation.set(-0.08, 0, 0.14);
    this.crown.add(
      this.part('king-crown', (add) => {
        const gold = kit.mat('#ffc83a', { side: DoubleSide });
        add(kit.can(gold, 0.125, 0.055, 0, 0.02, 0), kit.can(gold, 0.13, 0.016, 0, -0.006, 0));
        for (let n = 0; n < 5; n++) {
          const a = (n / 5) * Math.PI * 2;
          const spike = new Mesh(kit.cone, gold);
          spike.scale.set(0.045, 0.12, 0.026);
          spike.position.set(Math.sin(a) * 0.108, 0.095, Math.cos(a) * 0.108);
          spike.rotation.y = a;
          add(
            spike,
            kit.blob(gold, 0.02, 0.02, 0.02, Math.sin(a) * 0.108, 0.162, Math.cos(a) * 0.108),
            kit.blob(
              kit.mat(n % 2 ? '#3fc7ff' : '#ff4d7e'),
              0.02,
              0.022,
              0.014,
              Math.sin(a + 0.63) * 0.126,
              0.022,
              Math.cos(a + 0.63) * 0.126,
            ),
          );
        }
      }),
    );
    this.bandage.position.set(-0.14, 0.18, 0.165);
    this.bandage.rotation.set(-0.35, -0.5, 0);

    // The cape hangs from a white collar.
    this.cape.position.set(0, 0.66, -0.2);
    this.cape.add(
      this.part('king-cape', (add) => {
        const cloth = new PlaneGeometry(0.62, 0.62, 10, 6);
        const position = cloth.getAttribute('position');
        for (let n = 0; n < position.count; n++) {
          const x = position.getX(n);
          const y = position.getY(n) - 0.31;
          const wide = 1 + -y * 0.75;
          const fold = Math.sin(x * 21) * 0.03 * -y * 2;
          position.setXYZ(n, x * wide, y, -0.12 * (1 - (x / 0.31) ** 2) + fold + y * 0.12);
        }
        cloth.computeVertexNormals();
        add(new Mesh(cloth, kit.mat('#e0345f', { side: DoubleSide })));
      }),
      this.part('king-collar', (add) => {
        for (let n = 0; n < 9; n++) {
          const a = ((n - 4) / 4) * 1.35;
          add(
            kit.blob(
              kit.mat('#fff8ea'),
              0.065,
              0.055,
              0.055,
              Math.sin(a) * 0.29,
              0.015 - Math.abs(n - 4) * 0.006,
              0.17 - Math.cos(a) * 0.27,
            ),
          );
        }
      }),
    );
    this.body.add(this.cape);

    let link: Group = this.body;
    for (let n = 0; n < TAIL; n++) {
      const segment = new Group();
      segment.position.set(0, n ? 0.035 : 0.14, n ? -0.1 : -0.28);
      const r = 0.075 - n * 0.007;
      segment.add(
        this.part(`king-tail-${n}`, (add) => {
          add(kit.blob(coat[n % 2]!, r, r, 0.085, 0, 0, -0.05));
          if (n === TAIL - 1)
            this.fur(add, coat, [0.07, 0.07, 0.07], [0, 0.03, -0.11], {
              rows: 4,
              around: 9,
              long: 0.13,
              wide: 0.045,
              droop: 0.2,
            });
        }),
      );
      link.add(segment);
      this.tail.push(segment);
      link = segment;
    }

    for (const side of [-1, 1]) {
      const upper = new Group();
      const lower = new Group();
      upper.position.set(side * 0.31, 0.62, 0.03);
      lower.position.set(0, -0.2, 0);
      upper.add(
        this.part('king-upper', (add) => {
          add(kit.blob(coat[1]!, 0.1, 0.14, 0.11, 0, -0.09, 0));
          this.fur(add, coat, [0.09, 0.13, 0.1], [0, -0.09, 0], {
            rows: 4,
            around: 10,
            long: 0.11,
            wide: 0.045,
          });
        }),
        lower,
      );
      lower.add(
        this.part('king-lower', (add) => {
          add(
            kit.blob(coat[0]!, 0.095, 0.13, 0.1, 0, -0.07, 0.01),
            kit.blob(coat[1]!, 0.11, 0.09, 0.11, 0, -0.2, 0.03),
          );
          this.fur(add, coat, [0.09, 0.12, 0.095], [0, -0.06, 0.01], {
            rows: 4,
            around: 10,
            long: 0.1,
            wide: 0.045,
          });
          for (const claw of [-1, 0, 1])
            add(kit.blob(kit.mat(CLAW), 0.028, 0.04, 0.035, claw * 0.06, -0.255, 0.1));
        }),
      );
      this.arms.push({ upper, lower });
      this.body.add(upper);

      const foot = new Group();
      foot.position.set(side * 0.17, 0, 0);
      foot.add(
        this.part('king-foot', (add) => {
          add(
            kit.blob(coat[0]!, 0.12, 0.12, 0.13, 0, 0.12, 0),
            kit.blob(coat[1]!, 0.135, 0.07, 0.17, 0, 0.065, 0.05),
          );
          for (const claw of [-1, 0, 1])
            add(kit.blob(kit.mat(CLAW), 0.036, 0.036, 0.05, claw * 0.078, 0.04, 0.2));
        }),
      );
      this.feet.push(foot);
      this.root.add(foot);
    }
  }

  protected move({ t, dt, stride, walk, eager, tease, hit, tumble, dance, calm }: Mood) {
    const still = calm ? 0 : 1 - walk;
    const step = Math.sin(stride);
    const beat = calm ? 0 : t * 6;
    const breath = Math.sin(t * 1.5) * still;
    const giggle = calm ? 0 : tease * Math.sin(t * 19);
    const jig = dance * Math.abs(Math.sin(beat));
    const { body } = this;
    body.position.y = Math.abs(step) * 0.04 * walk + jig * 0.06 + tumble * 0.05;
    body.rotation.set(
      0.06 * walk + eager * 0.06 - tease * 0.1 - hit * 0.16,
      step * 0.13 * walk + Math.sin(beat / 2) * 0.25 * dance,
      step * 0.09 * walk + Math.sin(t * 0.9) * 0.025 * still,
    );
    const tall =
      1 + breath * 0.022 + giggle * 0.025 - hit * 0.06 + (Math.abs(step) - 0.6) * 0.05 * walk;
    body.scale.set(1 / Math.sqrt(tall), tall, 1 / Math.sqrt(tall));
    this.head.position.y = 0.68 + breath * 0.008 + giggle * 0.012;
    this.head.rotation.x = -tease * 0.2 - dance * 0.2 + eager * 0.06;
    this.head.rotation.z = -body.rotation.z * 0.7 + (calm ? 0 : Math.sin(t * 0.8) * 0.05);
    // The crown sits loose: it jumps with a laugh, a step or a hit.
    this.crown.position.y =
      0.235 + Math.abs(giggle) * 0.03 + jig * 0.05 + hit * 0.14 + tumble * 0.1;
    this.crown.rotation.z = 0.14 + giggle * 0.08 + hit * 0.3;
    this.feet.forEach((foot, n) => {
      const phase = stride + n * Math.PI;
      const up = Math.max(0, Math.sin(phase));
      foot.position.y = up * 0.1 * walk + dance * Math.max(0, Math.sin(beat + n * Math.PI)) * 0.07;
      foot.position.z = 0.02 - Math.cos(phase) * 0.11 * walk;
      foot.rotation.x = -up * 0.4 * walk;
    });
    this.arms.forEach(({ upper, lower }, n) => {
      const side = n ? 1 : -1;
      const swing = Math.sin(stride + (n ? 0 : Math.PI)) * 0.5 * walk;
      const up = Math.max(dance, tumble, hit * 0.7);
      // Hands on the belly at rest and laughing, drumming on it when time runs short.
      const drum = calm ? 0 : Math.max(0, Math.sin(t * 9 + n * Math.PI)) * eager * 0.3;
      upper.rotation.x = swing - 0.25 - drum * 0.4 - up * 2.2 - tease * 0.15;
      upper.rotation.z = side * (0.34 + up * 0.35 + breath * 0.02);
      lower.rotation.x = -0.75 - drum - tease * 0.35 + up * 0.35 + giggle * 0.05;
      lower.rotation.z = side * (-0.65 * (1 - up)) - side * tease * 0.15;
    });
    this.cape.rotation.x = 0.1 + walk * (0.25 + Math.abs(step) * 0.1) + breath * 0.02 + jig * 0.3;
    this.cape.rotation.z = -body.rotation.z * 0.6;
    const wags = this.wag.step(dt, calm ? 0 : Math.sin(t * 1.9) * (0.35 + tease * 0.4));
    this.tail.forEach((link, n) => {
      link.rotation.y = wags[n]! * 1.7;
      link.rotation.x = 0.2 + n * 0.05;
    });
  }
}
