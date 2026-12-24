import {
  BufferGeometry,
  ConeGeometry,
  Group,
  LatheGeometry,
  Mesh,
  MeshStandardMaterial,
  type Object3D,
  TorusGeometry,
  Vector2,
  Vector3,
} from 'three';
import { approach } from '../../shared/three/motion';
import type { Kit } from '../../shared/three/toy-kit';
import { PUPPET_LOOKS, shade } from './theatre-art';
import type { PuppetKind } from './theatre-plays';
import type { PuppetAct } from './theatre-script';

const INK = '#2a1b14';
const at = (x: number, y: number, z: number) => new Vector3(x, y, z);

/** A turned shape whose wall swings in and out, so cloth hangs in folds. The seam is behind. */
export function folded(
  outline: readonly (readonly [radius: number, y: number])[],
  folds: number,
  depth: (y: number) => number,
): BufferGeometry {
  const geometry = new LatheGeometry(
    outline.map(([radius, y]) => new Vector2(radius, y)),
    folds * 6,
    Math.PI,
  );
  const position = geometry.getAttribute('position');
  for (let index = 0; index < position.count; index++) {
    const x = position.getX(index);
    const z = position.getZ(index);
    const swing = 1 + depth(position.getY(index)) * Math.cos(Math.atan2(x, z) * folds);
    position.setX(index, x * swing);
    position.setZ(index, z * swing);
  }
  geometry.computeVertexNormals();
  return geometry;
}

/** The glove: a bell of cloth with folds, a hem in the trim colour, buttons and a ruffle. */
function glove(kit: Kit, kind: PuppetKind): Object3D {
  const { coat, trim, fur, light } = PUPPET_LOOKS[kind];
  const group = new Group();
  const deep = (y: number) => 0.09 * Math.max(0, 1 - y / 0.95);
  group.add(
    new Mesh(
      folded(
        [
          [0.47, 0.1],
          [0.44, 0.3],
          [0.38, 0.55],
          [0.31, 0.78],
          [0.24, 0.96],
          [0.14, 1.08],
        ],
        9,
        deep,
      ),
      kit.mat(coat),
    ),
    new Mesh(
      folded(
        [
          [0.46, 0.0],
          [0.5, 0.02],
          [0.505, 0.07],
          [0.485, 0.13],
          [0.46, 0.14],
        ],
        9,
        () => 0.09,
      ),
      kit.mat(trim),
    ),
    // The ruffle round the neck.
    new Mesh(
      folded(
        [
          [0.13, 1.07],
          [0.27, 1.02],
          [0.345, 0.99],
          [0.34, 0.965],
          [0.24, 0.98],
          [0.13, 1.0],
        ],
        11,
        (y) => (y < 1.03 ? 0.1 : 0.02),
      ),
      kit.mat(trim),
    ),
  );
  for (const [y, z] of [
    [0.8, 0.31],
    [0.62, 0.37],
    [0.44, 0.415],
  ])
    group.add(kit.blob(kit.mat(trim), 0.045, 0.045, 0.03, 0, y, z));
  if (kind === 'fox') {
    // A brush of a tail behind the glove.
    group.add(
      kit.rod(kit.mat(fur), at(0.3, 0.25, -0.25), at(0.62, 0.5, -0.32), 0.1, 0.17),
      kit.blob(kit.mat(fur), 0.18, 0.2, 0.16, 0.66, 0.56, -0.32),
      kit.blob(kit.mat(light), 0.12, 0.16, 0.12, 0.72, 0.74, -0.32),
    );
  }
  return group;
}

/** One sleeve with its paw, hanging down from the shoulder. */
function sleeve(kit: Kit, kind: PuppetKind): Object3D {
  const { coat, trim, fur } = PUPPET_LOOKS[kind];
  const group = new Group();
  group.add(
    kit.rod(kit.mat(shade(coat, -0.06)), at(0, 0.03, 0), at(0, -0.34, 0), 0.1, 0.125),
    kit.blob(kit.mat(shade(coat, -0.06)), 0.105, 0.09, 0.105, 0, 0.02, 0),
    kit.can(kit.mat(trim), 0.132, 0.05, 0, -0.34, 0),
    kit.blob(kit.mat(fur), 0.115, 0.115, 0.1, 0, -0.44, 0.01),
    kit.blob(kit.mat(fur), 0.045, 0.06, 0.05, 0.07, -0.38, 0.06),
  );
  return group;
}

function ears(kit: Kit, kind: PuppetKind): Object3D {
  const { ears: type, fur, dark } = PUPPET_LOOKS[kind];
  const group = new Group();
  for (const side of [-1, 1]) {
    const ear = new Group();
    switch (type) {
      case 'long':
        ear.add(
          kit.blob(kit.mat(fur), 0.12, 0.38, 0.07, 0, 0.28, 0),
          kit.blob(kit.mat(dark), 0.065, 0.28, 0.04, 0, 0.28, 0.045),
        );
        ear.position.set(side * 0.17, 0.62, -0.03);
        ear.rotation.z = -side * 0.14;
        break;
      case 'round': {
        const r = kind === 'mouse' ? 0.27 : 0.17;
        ear.add(
          kit.blob(kit.mat(fur), r, r, r * 0.45),
          kit.blob(kit.mat(dark), r * 0.64, r * 0.64, r * 0.3, 0, -0.01, r * 0.3),
        );
        ear.position.set(side * (kind === 'mouse' ? 0.4 : 0.33), 0.7, -0.05);
        ear.rotation.y = side * 0.25;
        break;
      }
      case 'pointy': {
        const outer = new Mesh(new ConeGeometry(0.17, 0.42, 14), kit.mat(fur));
        outer.scale.z = 0.55;
        const inner = new Mesh(new ConeGeometry(0.1, 0.28, 12), kit.mat(dark));
        inner.scale.z = 0.4;
        inner.position.set(0, -0.03, 0.07);
        ear.add(outer, inner);
        ear.position.set(side * 0.27, 0.77, -0.02);
        ear.rotation.z = -side * 0.24;
        break;
      }
      case 'tufts': {
        const tuft = new Mesh(new ConeGeometry(0.11, 0.34, 10), kit.mat(shade(fur, -0.16)));
        ear.add(tuft);
        ear.position.set(side * 0.29, 0.73, -0.02);
        ear.rotation.z = -side * 0.55;
        break;
      }
      case 'tiny':
        ear.add(
          kit.blob(kit.mat(shade(fur, -0.14)), 0.1, 0.1, 0.05),
          kit.blob(kit.mat(dark), 0.055, 0.055, 0.03, 0, 0, 0.035),
        );
        ear.position.set(side * 0.32, 0.6, 0.17);
        break;
      default:
        continue;
    }
    group.add(ear);
  }
  return group;
}

/** The head without its eyes, from the neck up. */
function head(kit: Kit, kind: PuppetKind): Object3D {
  const look = PUPPET_LOOKS[kind];
  const { fur, light, dark } = look;
  const group = new Group();
  const add = (...parts: Object3D[]) => group.add(...parts);
  const ink = kit.mat(INK);
  add(kit.blob(kit.mat(fur), 0.46, 0.42, 0.42, 0, 0.36, 0), ears(kit, kind));
  const cheek = kit.mat('#f2a08f');
  const smile = (y: number, z: number, radius: number, width = 0.017) => {
    const arc = new Mesh(new TorusGeometry(radius, width, 6, 16, Math.PI), ink);
    arc.position.set(0, y, z);
    arc.rotation.set(-0.25, 0, Math.PI);
    return arc;
  };
  if (kind === 'frog') {
    for (const side of [-1, 1])
      add(kit.blob(kit.mat(fur), 0.175, 0.175, 0.17, side * 0.23, 0.72, 0.08));
    add(kit.blob(kit.mat(light), 0.35, 0.19, 0.2, 0, 0.2, 0.25));
    const mouth = new Mesh(new TorusGeometry(0.27, 0.018, 6, 22, Math.PI * 0.8), kit.mat(dark));
    mouth.position.set(0, 0.36, 0.38);
    mouth.rotation.set(0.12, 0, Math.PI * 1.1);
    mouth.scale.y = 0.62;
    add(mouth);
    for (const side of [-1, 1])
      add(kit.blob(kit.mat(dark), 0.018, 0.018, 0.012, side * 0.045, 0.42, 0.415));
  } else if (kind === 'owl') {
    for (const side of [-1, 1]) {
      add(
        kit.blob(kit.mat(light), 0.2, 0.2, 0.09, side * 0.18, 0.42, 0.34),
        kit.blob(kit.mat(shade(light, -0.12)), 0.225, 0.225, 0.07, side * 0.18, 0.42, 0.315),
      );
    }
    const beak = new Mesh(new ConeGeometry(0.075, 0.18, 10), kit.mat(dark));
    beak.position.set(0, 0.29, 0.44);
    beak.rotation.x = Math.PI - 0.5;
    add(beak);
    // Feathers on the brow.
    for (let row = 0; row < 3; row++)
      for (let n = -row; n <= row; n += 2)
        add(
          kit.blob(
            kit.mat(shade(fur, -0.2)),
            0.035,
            0.05,
            0.02,
            n * 0.055,
            0.6 + row * 0.055,
            0.34 - row * 0.06,
          ),
        );
  } else {
    const long = kind === 'fox';
    if (long) {
      for (const side of [-1, 1])
        add(kit.blob(kit.mat(light), 0.24, 0.17, 0.2, side * 0.2, 0.24, 0.21));
      add(kit.blob(kit.mat(light), 0.17, 0.13, 0.25, 0, 0.22, 0.34));
      add(kit.blob(kit.mat(fur), 0.12, 0.08, 0.2, 0, 0.31, 0.36));
    } else add(kit.blob(kit.mat(light), 0.235, 0.175, 0.19, 0, 0.21, 0.31));
    const soft = kind === 'rabbit' || kind === 'mouse';
    const tip = long ? 0.57 : 0.49;
    add(kit.blob(soft ? kit.mat('#d9708a') : ink, 0.066, 0.05, 0.045, 0, 0.285, tip));
    for (const side of [-1, 1]) {
      const curl = smile(0.2, tip - 0.035, 0.052);
      curl.position.x = side * 0.052;
      add(curl);
    }
    if (soft)
      for (const side of [-1, 1])
        for (const lift of [-0.02, 0.05])
          add(
            kit.rod(
              kit.mat('#fffaf5'),
              at(side * 0.14, 0.22 + lift * 0.4, 0.44),
              at(side * 0.42, 0.21 + lift * 2, 0.4),
              0.007,
              0.004,
            ),
          );
    if (kind === 'rabbit')
      for (const side of [-1, 1])
        add(kit.blob(kit.mat('#ffffff'), 0.032, 0.055, 0.02, side * 0.03, 0.125, 0.44));
  }
  for (const side of [-1, 1]) add(kit.blob(cheek, 0.085, 0.055, 0.04, side * 0.33, 0.235, 0.3));
  if (kind === 'hedgehog') {
    // A coat of spines over the back of the head, thicker towards the top.
    const spines = [dark, shade(dark, 0.16), shade(dark, 0.3)];
    for (let ring = 0; ring < 6; ring++) {
      const lift = -0.35 + ring * 0.34;
      const count = 15 - ring * 2;
      for (let index = 0; index < count; index++) {
        const turn = (index / (count - 1) - 0.5) * Math.PI * 1.18 + (ring % 2) * 0.08;
        const out = at(
          Math.sin(turn) * Math.cos(lift),
          Math.sin(lift),
          -Math.cos(turn) * Math.cos(lift) + 0.16,
        ).normalize();
        const from = at(out.x * 0.42, 0.37 + out.y * 0.39, out.z * 0.4 - 0.02);
        const to = from.clone().addScaledVector(out, 0.2);
        add(kit.rod(kit.mat(spines[(index + ring) % 3]), from, to, 0.055, 0.008));
      }
    }
  }
  return group;
}

const EYE_Y: Partial<Record<PuppetKind, number>> = { frog: 0.75, owl: 0.42 };
const EYE_Z: Partial<Record<PuppetKind, number>> = { frog: 0.235, owl: 0.425, fox: 0.4 };
const EYE_X: Partial<Record<PuppetKind, number>> = { frog: 0.23, owl: 0.18 };

/** Two shiny button eyes, around their own height so they can blink. */
function eyes(kit: Kit, kind: PuppetKind): Object3D {
  const group = new Group();
  const x = EYE_X[kind] ?? 0.17;
  const size = kind === 'owl' ? 0.082 : 0.066;
  for (const side of [-1, 1])
    group.add(
      kit.blob(kit.mat(INK), size, size * 1.15, size * 0.6, side * x, 0, 0),
      kit.blob(
        kit.mat('#ffffff'),
        size * 0.32,
        size * 0.32,
        size * 0.2,
        side * x + size * 0.32,
        size * 0.42,
        size * 0.5,
      ),
      kit.blob(
        kit.mat('#ffffff'),
        size * 0.16,
        size * 0.16,
        size * 0.12,
        side * x - size * 0.3,
        -size * 0.4,
        size * 0.52,
      ),
    );
  return group;
}

/** The open mouth of a cheer. */
function cheer(kit: Kit): Object3D {
  const group = new Group();
  group.add(
    kit.blob(kit.mat('#7a2030'), 0.095, 0.085, 0.03),
    kit.blob(kit.mat('#ef7f86'), 0.06, 0.04, 0.025, 0, -0.035, 0.018),
  );
  return group;
}

/** Shiny paint for button eyes; one per world. */
export const buttonPaint = () =>
  new MeshStandardMaterial({ vertexColors: true, roughness: 0.12, metalness: 0 });

/**
 * A glove puppet: a bell of cloth with sleeves, a ruffle and a big felt head with button eyes.
 * There is a hand in it, so it is never quite still: it breathes, turns to what is happening,
 * shows with its paw, scratches its chin over a question and claps at the end.
 */
export class Puppet {
  readonly root = new Group();
  private readonly hand = new Group();
  private readonly head = new Group();
  private readonly arms: Group[] = [];
  private readonly eyes: Mesh;
  private readonly grin: Mesh;
  private readonly phase: number;
  private mood = { show: 0, wonder: 0, happy: 0, walk: 0, turn: 0 };

  constructor(
    kit: Kit,
    readonly kind: PuppetKind,
    buttons: MeshStandardMaterial,
    seed = 0,
  ) {
    this.phase = seed * 1.9;
    this.root.add(this.hand);
    this.hand.add(kit.bake(`glove-${kind}`, () => glove(kit, kind)));
    this.head.position.y = 1.04;
    this.head.add(kit.bake(`head-${kind}`, () => head(kit, kind)));
    this.eyes = kit.bake(`eyes-${kind}`, () => eyes(kit, kind));
    this.eyes.material = buttons;
    this.eyes.position.set(0, EYE_Y[kind] ?? 0.42, EYE_Z[kind] ?? 0.385);
    this.grin = kit.bake('grin', () => cheer(kit));
    this.grin.position.set(0, kind === 'frog' ? 0.2 : 0.125, kind === 'fox' ? 0.5 : 0.455);
    if (kind === 'frog') this.grin.scale.set(1.6, 1.1, 1);
    this.grin.visible = false;
    this.head.add(this.eyes, this.grin);
    this.hand.add(this.head);
    for (const side of [-1, 1]) {
      const arm = new Group();
      arm.position.set(side * 0.24, 0.9, 0.05);
      const mesh = kit.bake(`sleeve-${kind}`, () => sleeve(kit, kind));
      if (side < 0) mesh.rotation.y = Math.PI * 0.5;
      arm.add(mesh);
      this.arms.push(arm);
      this.hand.add(arm);
    }
    this.root.traverse((object) => {
      object.castShadow = true;
      object.receiveShadow = true;
    });
  }

  /**
   * Plays an act at time `t`. `look` turns it to the side where things happen (-1 left, 1
   * right), `speed` is how fast it walks along the stage.
   */
  play(dt: number, t: number, act: PuppetAct, look: number, speed: number, calm: boolean) {
    const { mood, hand, head, arms } = this;
    const go = (now: number, on: boolean) => (calm ? +on : approach(now, +on, 9, dt));
    mood.show = go(mood.show, act === 'show');
    mood.wonder = go(mood.wonder, act === 'wonder');
    mood.happy = go(mood.happy, act === 'happy');
    mood.walk = calm ? 0 : approach(mood.walk, Math.min(1, Math.abs(speed) / 2), 12, dt);
    mood.turn = calm ? look : approach(mood.turn, look, 6, dt);
    const live = calm ? 0 : 1;
    const tt = t + this.phase;
    const { show, wonder, happy, walk, turn } = mood;
    const step = Math.sin(tt * 13) * walk;
    const hop = Math.abs(Math.sin(tt * 7.4)) * happy * live;
    hand.position.y = Math.abs(step) * 0.13 + hop * 0.26 + Math.sin(tt * 1.9) * 0.012 * live;
    hand.rotation.z =
      -Math.sign(speed) * walk * 0.1 + step * 0.05 + Math.sin(tt * 1.3) * 0.018 * live;
    hand.rotation.y = turn * (0.42 - 0.2 * happy) + Math.sin(tt * 3.7) * 0.12 * happy * live;
    hand.rotation.x = 0.03 + 0.08 * show * (0.5 + 0.5 * Math.sin(tt * 3.4) * live);
    // Cloth gives a little when the hand comes down.
    const give = 1 - 0.05 * Math.max(0, 0.25 - hop) * 4 * happy * live;
    hand.scale.set(2 - give, give, 2 - give);
    head.rotation.set(
      -0.1 * wonder + 0.1 * show * Math.sin(tt * 5.2) * live - 0.12 * happy,
      turn * 0.25,
      0.2 * wonder * (calm ? 1 : Math.sin(tt * 0.9) > 0 ? 1 : 0.75) +
        Math.sin(tt * 1.1) * 0.03 * live +
        Math.sin(tt * 7.4) * 0.07 * happy * live,
    );
    const wave = Math.sin(tt * 6.4) * live;
    const clap = Math.sin(tt * 14.8) * live;
    const inward = turn >= 0 ? 1 : 0;
    arms.forEach((arm, index) => {
      const side = index ? 1 : -1;
      const near = index === inward ? 1 : 0;
      const rest = 0.52 + Math.sin(tt * 1.9 + index) * 0.03 * live;
      // The near paw points at what is there; over a question it goes to the chin.
      const point = 1.5 + wave * 0.12;
      const chin = 2.5;
      let out = rest;
      out += (point - rest) * show * near;
      out += (chin - out) * wonder * near;
      out += (2.35 + clap * 0.18 - out) * happy;
      arm.rotation.set(-0.16 - 0.75 * wonder * near - 0.25 * happy, 0, side * out);
      arm.rotation.y = side * -0.7 * wonder * near;
    });
    // A blink now and then, and eyes squeezed shut for joy at the top of a hop.
    const blink = !calm && (tt * 0.31) % 1 > 0.972;
    this.eyes.scale.y = blink ? 0.12 : 1 - 0.35 * happy * (hop > 0.7 ? 1 : 0);
    this.grin.visible = happy > 0.45;
  }
}
