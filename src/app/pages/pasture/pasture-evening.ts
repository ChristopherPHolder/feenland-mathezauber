import { type DirectionalLight, Group, Mesh, Vector3 } from 'three';
import {
  approach,
  clamp01,
  easeOut,
  easeOutBack,
  impactSquash,
  smooth,
} from '../../shared/three/motion';
import { ParticleShape, type ParticleSystem } from '../../shared/three/particles';
import {
  LEAN,
  type Layout,
  type Rect,
  type RestSpot,
  restSpots,
  unproject,
} from './pasture-layout';
import { Kit } from './pasture-models';

/** Where the light comes from: over the day, low before sunset, and from the moon. */
const DAY = new Vector3(-7, 15, 9);
const LOW = new Vector3(11, 7.5, -3.5);
const MOON = new Vector3(6, 14, 3);
const SHEEP = 2;
/** Seconds the owl takes to fly in, and when it hoots after that. */
const FLIGHT = 1.15;
const HOOT = { first: 1.45, every: 5.5 } as const;
/** The rooster is on its post this long, and crows. */
const CROW = { up: 0.35, at: 0.55, lasts: 1.2, until: 6 } as const;

export interface EveningState {
  /** How much of the sun is left, 1 to 0; null without a timer, and once the order is done. */
  readonly sun: number | null;
  /** The sky is dark, 0 to 1. */
  readonly night: number;
  readonly timed: boolean;
}

interface Sheep {
  readonly root: Group;
  readonly body: Group;
  readonly head: Group;
  readonly awake: Mesh;
  readonly asleep: Mesh;
  readonly legs: Mesh;
  /** 0 on its feet, 1 lying down. */
  down: number;
}

/**
 * Who lives on the hill beside the dragon, with a timer: two sheep that graze while the sun goes
 * down, and lie down to sleep when it has gone. An owl comes to the post and hoots; once the
 * order is done after all, a rooster takes its place and crows for the morning.
 */
export class PastureEvening {
  readonly root = new Group();
  private readonly sheep: Sheep[] = [];
  private readonly perch = new Group();
  private readonly owl: Group;
  private readonly owlWings: Mesh[] = [];
  private readonly owlLids: Mesh;
  private readonly rooster: Group;
  private readonly roosterBody = new Group();
  private readonly roosterWings: Mesh[] = [];
  private spots: readonly RestSpot[] = [];
  private tall = 1;
  private cameAt = -100;
  private crowAt = -100;
  private hoots = 0;
  private dark = false;
  private restless = 0;
  private readonly aim = new Vector3();

  constructor(
    private readonly kit: Kit,
    private readonly fx: ParticleSystem,
  ) {
    const { root, perch } = this;
    for (let nr = 0; nr < SHEEP; nr++) {
      const one = buildSheep(kit);
      this.sheep.push(one);
      root.add(one.root);
    }
    perch.add(shaded(buildPost(kit)));
    const owl = buildOwl(kit);
    this.owl = owl.root;
    this.owlWings.push(...owl.wings);
    this.owlLids = owl.lids;
    this.rooster = new Group();
    this.rooster.add(this.roosterBody);
    const cock = buildRooster(kit);
    this.roosterBody.add(cock.body, ...cock.wings);
    this.roosterWings.push(...cock.wings);
    for (const bird of [this.owl, this.rooster]) {
      bird.position.y = POST;
      bird.visible = false;
      perch.add(bird);
    }
    perch.rotation.x = -LEAN;
    root.add(perch);
    root.visible = false;
  }

  /** Finds everybody a place on this screen. */
  layout(at: Layout) {
    this.spots = restSpots(at, 1 + SHEEP);
    const [post, ...others] = this.spots;
    this.perch.visible = !!post;
    if (post) {
      const { x, z } = unproject(at, post.x, post.y);
      this.tall = post.size / at.scale;
      this.perch.position.set(x, 0, z);
      this.perch.scale.setScalar(this.tall);
    }
    this.sheep.forEach(({ root }, nr) => {
      const spot = others[nr];
      root.visible = !!spot;
      if (!spot) return;
      const { x, z } = unproject(at, spot.x, spot.y);
      root.position.set(x, 0, z);
      root.scale.setScalar((spot.size / at.scale) * (nr ? 0.82 : 1));
    });
  }

  /** The boxes everybody needs on the screen, for the hill to keep its bushes away. */
  get places(): readonly Rect[] {
    return this.spots.map(({ x, y, size }) => ({
      x: x - size / 2,
      y: y - size,
      width: size,
      height: size,
    }));
  }

  /** Nothing of the last evening is left. */
  settle() {
    this.dark = false;
    this.cameAt = this.crowAt = -100;
    for (const one of this.sheep) one.down = 0;
  }

  update(dt: number, t: number, calm: boolean, state: EveningState, sun: DirectionalLight) {
    const { sun: left, night, timed } = state;
    this.root.visible = timed;
    this.shine(sun, left ?? 1, night);
    if (!timed) return;
    const dark = left !== null && left <= 0;
    if (dark && !this.dark) {
      this.cameAt = t;
      this.hoots = 0;
    }
    if (!dark && this.dark && left === null) this.crowAt = t;
    this.dark = dark;
    const late = left !== null && left > 0 ? clamp01((0.25 - left) / 0.2) : 0;
    this.restless = calm ? 0 : approach(this.restless, late, 3, dt);

    this.moveSheep(dt, t, calm, dark);
    this.moveOwl(t, calm, dark);
    this.moveRooster(t, calm, dark);
  }

  /** The light goes round with the sun, so the shadows grow long before they fade. */
  private shine(sun: DirectionalLight, left: number, night: number) {
    const low = smooth(clamp01((0.75 - left) / 0.62));
    this.aim.copy(DAY).lerp(LOW, low).lerp(MOON, night);
    sun.position.copy(this.aim);
  }

  private moveSheep(dt: number, t: number, calm: boolean, dark: boolean) {
    this.sheep.forEach((one, nr) => {
      const { root, body, head, awake, asleep, legs } = one;
      if (!root.visible) return;
      const goal = dark && t - this.cameAt > nr * 0.35 ? 1 : 0;
      one.down = calm ? (dark ? 1 : 0) : approach(one.down, goal, goal ? 3.4 : 7, dt);
      const { down } = one;
      const phase = t * 0.9 + nr * 2.4;
      const { restless } = this;
      // Grazing, with a look round now and then; before dark it looks round all the time.
      const munch = calm ? 0.4 : smooth(clamp01(Math.sin(phase) * 1.6 + 0.7)) * (1 - restless);
      const chew = calm ? 0 : Math.sin(t * 9 + nr) * 0.05 * munch;
      const trot = calm ? 0 : Math.abs(Math.sin(t * 9 + nr * 1.4)) * 0.07 * restless;
      const breath = calm ? 0 : Math.sin(t * 1.4 + nr) * 0.025 * down;
      body.position.y = trot - 0.2 * down;
      body.scale.set(1 + 0.08 * down, 1 - 0.1 * down + breath, 1 + 0.08 * down);
      legs.scale.y = Math.max(0.05, 1 - 0.95 * down);
      head.position.set(0.31, 0.6 - 0.18 * munch * (1 - down) - 0.2 * down, 0.2);
      head.rotation.set(
        0.5 * munch * (1 - down) + chew + 0.2 * down,
        (calm ? 0.3 : 0.3 + Math.sin(t * 3.4 + nr * 2) * 0.55 * restless) * (1 - down),
        -0.35 * down,
      );
      awake.visible = down < 0.55 && (calm || (t + nr) % 3.4 > 0.13);
      asleep.visible = !awake.visible;
      root.rotation.set(-LEAN, nr % 2 ? Math.PI * 0.94 : 0.06, 0, 'XYZ');
      // Both look at the child, the second one from the other side.
      if (nr % 2) {
        root.rotation.y = 0;
        root.scale.x = -Math.abs(root.scale.y);
      }
      if (dark && !calm && down > 0.8 && Math.random() < dt * 0.6)
        this.breathe(root.position, root.scale.y);
    });
  }

  private moveOwl(t: number, calm: boolean, dark: boolean) {
    const { owl, owlLids } = this;
    const since = t - this.cameAt;
    owl.visible = dark;
    if (!dark) return;
    const k = calm ? 1 : clamp01(since / FLIGHT);
    const away = 1 - smooth(k);
    // It sweeps in from the side of the sky, and settles.
    owl.position.set(away * 3.4, POST + away * 1.3 - Math.sin(k * Math.PI) * 0.3, -away * 0.4);
    const landed = since - FLIGHT;
    const beat = k < 1 && !calm ? Math.sin(t * 21) : 0;
    const call = calm ? -1 : (since - HOOT.first) % HOOT.every;
    const hooting = since > HOOT.first && call < 1.1;
    const puff = hooting ? Math.abs(Math.sin((call / 1.1) * Math.PI * 2)) : 0;
    const press = calm ? 1 : impactSquash(landed, 0.16);
    owl.scale.set((1 + puff * 0.1) / Math.sqrt(press), press * (1 + puff * 0.05), 1 + puff * 0.1);
    owl.rotation.z = calm || k < 1 ? away * 0.3 : Math.sin(t * 0.8) * 0.05;
    this.owlWings.forEach((wing, side) => {
      const open = k < 1 && !calm ? 1.25 + beat * 0.75 : 0;
      wing.rotation.z = (side ? 1 : -1) * open;
    });
    owlLids.visible = hooting || (!calm && t % 2.9 < 0.14);
    const count =
      calm || since < HOOT.first ? 0 : Math.floor((since - HOOT.first) / HOOT.every) + 1;
    if (count > this.hoots) {
      this.hoots = count;
      this.call('#d9e4ff');
    }
  }

  private moveRooster(t: number, calm: boolean, dark: boolean) {
    const { rooster, roosterBody } = this;
    const since = t - this.crowAt;
    const here = !dark && since >= 0 && since < CROW.until;
    rooster.visible = here;
    if (!here) return;
    const up = calm ? 1 : easeOutBack(clamp01(since / CROW.up));
    rooster.position.y = POST - (1 - up) * 0.5;
    rooster.scale.setScalar(Math.max(0.05, up));
    const crow = clamp01((since - CROW.at) / CROW.lasts);
    const loud = calm ? 0 : Math.sin(easeOut(crow) * Math.PI);
    roosterBody.rotation.z = 0.42 * loud;
    roosterBody.scale.set(1 - loud * 0.05, 1 + loud * 0.14, 1);
    this.roosterWings.forEach((wing, side) => {
      wing.rotation.x = (side ? -1 : 1) * loud * (0.7 + 0.35 * Math.sin(t * 26));
    });
    if (!calm && this.crowed !== this.crowAt && since > CROW.at) {
      this.crowed = this.crowAt;
      this.call('#ffd75a');
    }
  }
  private crowed = -100;

  /** Two notes go up from the post. */
  private call(color: string) {
    const { x, z } = this.perch.position;
    const { tall } = this;
    const spec = this.fx.spec.reset();
    spec.shape = ParticleShape.Note;
    spec.cover = 1;
    spec.life = 1.5;
    spec.size = 0.3 * tall;
    spec.fadeIn = 0.1;
    spec.color.set(color);
    for (const side of [-1, 1])
      this.fx.emit(x + side * 0.3 * tall, 1.05 * tall, z - 0.7 * tall, side * 0.25, 0.5, -0.4);
  }
  private breathe({ x, z }: Vector3, size: number) {
    const spec = this.fx.spec.reset();
    spec.shape = ParticleShape.Disc;
    spec.life = 1.9;
    spec.size = 0.1;
    spec.grow = 0.8;
    spec.alpha = 0.7;
    spec.cover = 1;
    spec.fadeIn = 0.3;
    spec.color.set('#ffffff');
    this.fx.emit(x, 0.6 * size, z - 0.35 * size, 0.1, 0.36, -0.2);
  }
}

/** How high the post is, for an animal and its post of height 1. */
const POST = 0.42;

const shaded = <T extends Mesh>(mesh: T): T => {
  mesh.castShadow = true;
  return mesh;
};

function buildPost(kit: Kit): Mesh {
  return kit.bake('evening-post', () => {
    const group = new Group();
    const wood = kit.mat('#a9744a');
    group.add(
      kit.rod(wood, new Vector3(0, -0.05, 0), new Vector3(0, POST - 0.03, 0), 0.075, 0.065),
      kit.rod(
        kit.mat('#c98f4e'),
        new Vector3(-0.3, 0.28, 0),
        new Vector3(0.3, 0.24, 0),
        0.035,
        0.035,
      ),
      kit.blob(kit.mat('#d9ab6d'), 0.09, 0.025, 0.09, 0, POST - 0.02, 0),
      kit.blob(kit.mat('#6bb860'), 0.13, 0.05, 0.08, -0.06, 0.01, 0.06),
    );
    return group;
  });
}

function buildSheep(kit: Kit): Sheep {
  const wool = kit.mat('#fff8ee');
  const shade = kit.mat('#eadfd6');
  const skin = kit.mat('#5a4a55');
  const pale = kit.mat('#7a6873');
  const root = new Group();
  const body = new Group();
  const legs = shaded(
    kit.bake('sheep-legs', () => {
      const group = new Group();
      for (const [x, z] of [
        [-0.2, 0.1],
        [0.14, 0.12],
        [-0.16, -0.1],
        [0.18, -0.1],
      ] as const)
        group.add(kit.rod(skin, new Vector3(x, 0, z), new Vector3(x, 0.26, z), 0.045, 0.04));
      return group;
    }),
  );
  const fleece = shaded(
    kit.bake('sheep-fleece', () => {
      const group = new Group();
      group.add(kit.blob(shade, 0.36, 0.25, 0.25, -0.02, 0.42, 0));
      for (const [x, y, z, r] of [
        [-0.28, 0.46, 0.06, 0.17],
        [-0.13, 0.57, 0.08, 0.18],
        [0.06, 0.6, 0.06, 0.18],
        [0.22, 0.52, 0.04, 0.16],
        [-0.2, 0.36, 0.16, 0.16],
        [0.02, 0.4, 0.19, 0.18],
        [0.2, 0.37, 0.13, 0.15],
        [-0.38, 0.42, 0, 0.09],
      ] as const)
        group.add(kit.blob(wool, r, r * 0.95, r, x, y, z));
      return group;
    }),
  );
  const head = new Group();
  const face = shaded(
    kit.bake('sheep-face', () => {
      const group = new Group();
      group.add(
        kit.blob(skin, 0.145, 0.165, 0.15, 0, 0, 0),
        kit.blob(pale, 0.1, 0.075, 0.08, 0, -0.07, 0.1),
        kit.blob(wool, 0.13, 0.085, 0.12, 0, 0.14, -0.01),
        kit.blob(wool, 0.08, 0.065, 0.08, 0.07, 0.18, 0.02),
        kit.blob(wool, 0.08, 0.065, 0.08, -0.07, 0.18, 0.02),
      );
      for (const side of [-1, 1]) {
        const ear = kit.blob(skin, 0.1, 0.045, 0.05, side * 0.2, 0.05, 0);
        ear.rotation.z = -side * 0.35;
        group.add(ear);
      }
      return group;
    }),
  );
  const awake = kit.bake('sheep-awake', () => {
    const group = new Group();
    for (const side of [-1, 1])
      group.add(
        kit.blob(kit.mat('#ffffff'), 0.045, 0.052, 0.03, side * 0.07, 0.035, 0.125),
        kit.blob(kit.mat('#1d1530'), 0.026, 0.032, 0.02, side * 0.066, 0.033, 0.148),
      );
    return group;
  });
  const asleep = kit.bake('sheep-asleep', () => {
    const group = new Group();
    for (const side of [-1, 1])
      group.add(kit.blob(kit.mat('#f3e6ee'), 0.045, 0.013, 0.02, side * 0.07, 0.02, 0.142));
    return group;
  });
  head.add(face, awake, asleep);
  body.add(fleece, head);
  root.add(legs, body);
  return { root, body, head, awake, asleep, legs, down: 0 };
}

function buildOwl(kit: Kit): { root: Group; wings: Mesh[]; lids: Mesh } {
  const root = new Group();
  const coat = kit.mat('#9a6b48');
  const light = kit.mat('#f3dcb8');
  root.add(
    shaded(
      kit.bake('owl-body', () => {
        const group = new Group();
        group.add(
          kit.blob(coat, 0.2, 0.25, 0.17, 0, 0.25, 0),
          kit.blob(light, 0.14, 0.17, 0.1, 0, 0.2, 0.09),
          kit.blob(coat, 0.21, 0.165, 0.17, 0, 0.43, 0.01),
        );
        for (const side of [-1, 1]) {
          group.add(
            kit.blob(light, 0.1, 0.105, 0.05, side * 0.085, 0.44, 0.13),
            kit.blob(kit.mat('#ffd23f'), 0.068, 0.072, 0.03, side * 0.08, 0.44, 0.162),
            kit.blob(kit.mat('#1d1530'), 0.036, 0.04, 0.02, side * 0.076, 0.44, 0.184),
            kit.blob(kit.mat('#ffffff'), 0.012, 0.012, 0.008, side * 0.064, 0.456, 0.202),
            kit.blob(kit.mat('#f0a030'), 0.045, 0.025, 0.05, side * 0.07, 0.012, 0.09),
          );
          const tuft = new Mesh(kit.cone, coat);
          tuft.scale.set(0.05, 0.13, 0.04);
          tuft.position.set(side * 0.145, 0.58, 0.02);
          tuft.rotation.z = -side * 0.4;
          group.add(tuft);
        }
        const beak = new Mesh(kit.cone, kit.mat('#f0a030'));
        beak.scale.set(0.032, 0.08, 0.04);
        beak.position.set(0, 0.385, 0.2);
        beak.rotation.x = Math.PI * 0.9;
        group.add(beak);
        for (const [x, y] of [
          [-0.05, 0.25],
          [0.05, 0.25],
          [0, 0.19],
          [-0.07, 0.15],
          [0.07, 0.15],
        ] as const)
          group.add(kit.blob(coat, 0.02, 0.013, 0.01, x, y, 0.185 - Math.abs(x) * 0.25));
        return group;
      }),
    ),
  );
  const wings = [-1, 1].map((side) => {
    const wing = shaded(
      kit.bake(`owl-wing-${side}`, () => {
        const group = new Group();
        group.add(
          kit.blob(kit.mat('#7d5337'), 0.06, 0.18, 0.12, side * 0.02, -0.14, 0),
          kit.blob(kit.mat('#6b4530'), 0.045, 0.12, 0.09, side * 0.03, -0.24, -0.02),
        );
        return group;
      }),
    );
    wing.position.set(side * 0.185, 0.36, 0);
    root.add(wing);
    return wing;
  });
  const lids = kit.bake('owl-lids', () => {
    const group = new Group();
    for (const side of [-1, 1])
      group.add(kit.blob(coat, 0.078, 0.08, 0.05, side * 0.08, 0.445, 0.158));
    return group;
  });
  root.add(lids);
  return { root, wings, lids };
}

/** It stands sideways and looks to the left, over the hill. */
function buildRooster(kit: Kit): { body: Mesh; wings: Mesh[] } {
  const cream = kit.mat('#fff3df');
  const red = kit.mat('#e8413c');
  const body = shaded(
    kit.bake('rooster-body', () => {
      const group = new Group();
      group.add(
        kit.blob(cream, 0.2, 0.17, 0.14, 0.02, 0.24, 0),
        kit.blob(kit.mat('#f0a54a'), 0.12, 0.16, 0.11, -0.12, 0.36, 0),
        kit.blob(cream, 0.095, 0.095, 0.09, -0.15, 0.5, 0),
        kit.blob(red, 0.035, 0.055, 0.025, -0.2, 0.6, 0),
        kit.blob(red, 0.035, 0.065, 0.025, -0.15, 0.615, 0),
        kit.blob(red, 0.035, 0.05, 0.025, -0.1, 0.6, 0),
        kit.blob(red, 0.028, 0.055, 0.025, -0.215, 0.42, 0.01),
        kit.blob(kit.mat('#1d1530'), 0.017, 0.02, 0.012, -0.18, 0.52, 0.084),
      );
      const beak = new Mesh(kit.cone, kit.mat('#f7b32b'));
      beak.scale.set(0.035, 0.1, 0.035);
      beak.position.set(-0.265, 0.495, 0);
      beak.rotation.z = Math.PI / 2;
      group.add(beak);
      for (const [n, color] of ['#2f7f6d', '#3aa287', '#e8413c', '#f0a54a'].entries()) {
        const plume = kit.blob(
          kit.mat(color),
          0.055,
          0.19,
          0.035,
          0.22 + n * 0.03,
          0.42 - n * 0.06,
          0,
        );
        plume.rotation.z = -0.35 - n * 0.32;
        group.add(plume);
      }
      for (const z of [-0.05, 0.05])
        group.add(
          kit.rod(kit.mat('#f7b32b'), new Vector3(0, 0, z), new Vector3(0, 0.12, z), 0.018, 0.018),
        );
      return group;
    }),
  );
  const wings = [-1, 1].map((side) => {
    const wing = shaded(
      kit.bake(`rooster-wing-${side}`, () => {
        const group = new Group();
        group.add(kit.blob(kit.mat('#f0a54a'), 0.13, 0.09, 0.035, 0.05, -0.05, side * 0.02));
        return group;
      }),
    );
    wing.position.set(0, 0.3, side * 0.13);
    return wing;
  });
  return { body, wings };
}
