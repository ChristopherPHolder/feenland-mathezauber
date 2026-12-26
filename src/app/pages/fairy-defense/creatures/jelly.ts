import { Group, Mesh, MeshStandardMaterial } from 'three';
import { FollowChain } from '../../../shared/three/motion';
import type { Kit } from '../../../shared/three/toy-kit';
import { turned } from '../../../shared/three/toy-shapes';
import { Creature, type Mood } from './creature';

const FEELER = 3;

/** The blue one: a wobbling jelly with a single huge eye that hops, and shows what it had for lunch. */
export class Jelly extends Creature {
  private readonly shell: MeshStandardMaterial;
  private readonly blob = new Group();
  private readonly lunch: Mesh;
  private readonly feelers: Group[][] = [];
  private readonly sway = new FollowChain(FEELER, { frequency: 2.6, damping: 0.25, falloff: 0.85 });
  private readonly nod = new FollowChain(FEELER, { frequency: 2.4, damping: 0.25, falloff: 0.85 });
  private wobble = 0;

  constructor(kit: Kit) {
    super(kit);
    this.shell = new MeshStandardMaterial({
      color: '#37b6ff',
      roughness: 0.12,
      transparent: true,
      opacity: 0.8,
      emissive: '#ffffff',
      emissiveIntensity: 0,
    });
    const dome = kit.shape('jelly-dome', () => {
      const mesh = turned(
        kit.mat('#37b6ff'),
        [
          [0, 0],
          [0.33, 0.005],
          [0.42, 0.06],
          [0.4, 0.2],
          [0.35, 0.44],
          [0.27, 0.66],
          [0.14, 0.8],
          [0, 0.84],
        ],
        true,
      );
      return mesh.geometry;
    });
    const skin = new Mesh(dome, this.shell);
    skin.castShadow = true;
    skin.renderOrder = 2;
    // Drops hang round its hem, and what it swallowed floats inside.
    this.lunch = this.part('jelly-lunch', (add) => {
      add(
        kit.blob(kit.mat('#ffe36b'), 0.05, 0.05, 0.05, 0, 0, 0),
        kit.can(kit.mat('#4c9d55'), 0.011, 0.24, 0, -0.14, 0),
      );
      for (let n = 0; n < 6; n++) {
        const a = (n / 6) * Math.PI * 2;
        const petal = kit.blob(
          kit.mat('#ffffff'),
          0.035,
          0.055,
          0.018,
          Math.sin(a) * 0.075,
          Math.cos(a) * 0.075,
          0,
        );
        petal.rotation.z = -a;
        add(petal);
      }
      const bone = kit.can(kit.mat('#fff4d8'), 0.022, 0.2, -0.24, 0.02, -0.06);
      bone.rotation.z = 0.8;
      add(bone);
      for (const [x, y] of [
        [-0.325, -0.055],
        [-0.345, -0.02],
        [-0.155, 0.09],
        [-0.175, 0.12],
      ] as const)
        add(kit.blob(kit.mat('#fff4d8'), 0.034, 0.034, 0.03, x, y, -0.06));
      for (const [x, y, r] of [
        [0.2, 0.12, 0.03],
        [0.24, 0.2, 0.02],
        [0.17, 0.26, 0.025],
      ] as const)
        add(kit.blob(kit.mat('#d9f4ff'), r, r, r, x, y, 0.02));
    });
    this.lunch.position.set(0.03, 0.27, -0.03);
    this.blob.add(
      skin,
      this.lunch,
      this.part('jelly-hem', (add) => {
        for (let n = 0; n < 13; n++) {
          const a = (n / 13) * Math.PI * 2;
          const size = 0.09 + (n % 3) * 0.018;
          add(
            kit.blob(
              kit.mat(n % 2 ? '#1f93e6' : '#2aa4f4'),
              size,
              0.06,
              size,
              Math.sin(a) * 0.37,
              0.045,
              Math.cos(a) * 0.37,
            ),
          );
        }
      }),
      this.head,
    );
    this.head.add(
      this.eye('jelly', [0, 0.53, 0.235], 0.165, '#7a4be0', '#1f93e6'),
      this.part('jelly-cheeks', (add) => {
        for (const side of [-1, 1])
          add(kit.blob(kit.mat('#ff9ecb'), 0.05, 0.032, 0.02, side * 0.21, 0.38, 0.29));
      }),
      this.mouth,
      this.bandage,
    );
    this.mouth.position.set(0, 0.33, 0.355);
    this.mouth.rotation.x = -0.12;
    this.mouth.add(
      this.part('jelly-mouth', (add) => {
        add(
          this.grin('#123f86', 0.145, 0.17),
          kit.blob(kit.mat('#ff8fb4'), 0.07, 0.042, 0.03, 0, -0.125, 0.015),
        );
        for (const x of [-0.075, 0, 0.075])
          add(kit.blob(kit.mat('#ffffff'), 0.026, 0.028, 0.015, x, -0.002, 0.03));
      }),
    );
    this.bandage.position.set(0.17, 0.72, 0.17);
    this.bandage.rotation.set(-0.75, 0.6, 0);
    for (const side of [-1, 1]) {
      const links: Group[] = [];
      let parent: Group = this.blob;
      for (let n = 0; n < FEELER; n++) {
        const link = new Group();
        link.position.set(n ? 0 : side * 0.09, n ? 0.09 : 0.79, 0);
        link.add(
          this.part(`jelly-feeler-${n}`, (add) => {
            add(kit.can(kit.mat('#1f93e6'), 0.018 - n * 0.003, 0.1, 0, 0.045, 0));
            if (n === FEELER - 1) add(kit.blob(kit.mat('#ffd84d'), 0.045, 0.045, 0.045, 0, 0.12));
          }),
        );
        parent.add(link);
        links.push(link);
        parent = link;
      }
      links[0]!.rotation.z = side * -0.35;
      this.feelers.push(links);
    }
    this.body.add(this.blob);
  }

  override dispose() {
    this.shell.dispose();
    super.dispose();
  }

  protected move({ t, dt, stride, walk, eager, tease, hit, tumble, dance, calm }: Mood) {
    this.shell.emissiveIntensity = hit * 0.7;
    // One hop for every step: flat before it takes off, long in the air, flat when it lands.
    const beat = calm ? 0 : t * 7.5;
    const leap = Math.max(Math.abs(Math.sin(stride)) * walk, Math.abs(Math.sin(beat)) * dance);
    const land = Math.max((1 - Math.abs(Math.sin(stride))) ** 3 * walk, 0);
    this.wobble += dt * (7 + eager * 7);
    const quiver = calm ? 0 : Math.sin(this.wobble) * (0.02 + eager * 0.035);
    const giggle = calm ? 0 : tease * Math.sin(t * 24) * 0.07;
    const tall =
      1 + leap * 0.2 - land * 0.24 + quiver + giggle - hit * 0.25 + tease * 0.08 + tumble * 0.15;
    const { body } = this;
    body.position.y = leap * 0.3;
    body.scale.set(1 / Math.sqrt(tall), tall, 1 / Math.sqrt(tall));
    body.rotation.set(
      walk * 0.16 * Math.cos(stride * 2) + eager * 0.08 - hit * 0.3 - tease * 0.1,
      Math.sin(beat / 2) * 0.7 * dance,
      (calm ? 0 : Math.sin(t * 1.5) * 0.045) + giggle * 0.5,
    );
    this.lunch.position.y = 0.27 + (calm ? 0 : Math.sin(t * 1.3) * 0.03) - leap * 0.05;
    this.lunch.rotation.set(0, calm ? 0.2 : Math.sin(t * 0.6) * 0.7, calm ? 0.2 : t * 0.35);
    const sways = this.sway.step(dt, body.rotation.z * 3 + (calm ? 0 : Math.sin(t * 2) * 0.12));
    const nods = this.nod.step(dt, (tall - 1) * -3.2 + body.rotation.x * 1.5);
    this.feelers.forEach((links, n) =>
      links.forEach((link, k) => {
        link.rotation.z = (k ? 0 : (n ? 1 : -1) * -0.35) + sways[k]! * 1.6;
        link.rotation.x = nods[k]! * 1.6;
      }),
    );
  }
}
