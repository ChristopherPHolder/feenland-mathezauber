import {
  BufferGeometry,
  Group,
  Material,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  TorusGeometry,
} from 'three';
import { clamp01, easeOutBack } from '../../shared/three/motion';
import { BRONZE, CRITTERS, GOLD } from './clock-frame';
import type { EventId } from './clock-levels';
import { CritterModel, type Kit } from './clock-models';

/** Where a moment stands: beside the tower, behind the balcony's right end, below Pip. */
export const MOMENT_SPOT = { x: 1.8, y: -1.22, z: -0.15 } as const;
/** The bell strikes first; then the village answers. */
export const MOMENT_DELAY = 0.3;
/** How long a moment takes to pop up and to sink again. */
const RISE_SECONDS = 0.45;
/** A floater drifts up for this long, then the next one starts. */
const FLOAT_SECONDS = 2.2;
/** How high floaters drift: past Pip, up beside the clock face. */
const FLOAT_HEIGHT = 1.9;

type Animate = (age: number) => void;

/** What the builders fill in: moving parts, and small things that drift up into the sky. */
interface Parts {
  readonly root: Group;
  readonly moves: Animate[];
  readonly floaters: Object3D[];
  /** Where floaters start, above the moment's foot. */
  from: number;
}

/**
 * Where floater `index` of `count` is at `age` seconds: its height (0 … 1 of the way), how big
 * it is (it grows in and fades out) and its sway. They follow one another in turn.
 */
export function floatAt(age: number, index: number, count: number) {
  const start = 0.35 + (index / count) * FLOAT_SECONDS;
  const along = age - start;
  if (along < 0) return { height: 0, size: 0, sway: 0 };
  const share = (along % FLOAT_SECONDS) / FLOAT_SECONDS;
  return {
    height: share,
    size: clamp01(share / 0.15) * clamp01((1 - share) / 0.25),
    sway: Math.sin(share * 7 + index * 2.1),
  };
}

/** How far a moment has come up at `age` seconds after the bell, 0 hidden to 1 standing. */
export function momentRise(age: number, calm: boolean) {
  if (calm) return age >= 0 ? 1 : 0;
  return easeOutBack(clamp01((age - MOMENT_DELAY) / RISE_SECONDS));
}

/**
 * What happens in the village when the bell rings the right time: every event has its own small
 * scene beside the tower. The rooster crows on his roof, the bakery's chimney puffs, the school
 * door opens, the frog jumps into the pool, the fireworks go up. It pops up after the bell,
 * plays while the turn is on screen and sinks before the next one. Under calm motion it simply
 * stands there, finished.
 */
export class Moment {
  readonly root = new Group();
  private readonly parts: Parts;
  private leaving = -1;

  constructor(
    kit: Kit,
    readonly event: EventId,
  ) {
    this.parts = { root: new Group(), moves: [], floaters: [], from: 0.5 };
    this.root.add(this.parts.root);
    BUILD[event](new Builder(kit, this.parts));
    for (const floater of this.parts.floaters) this.root.add(floater);
    this.root.position.set(MOMENT_SPOT.x, MOMENT_SPOT.y, MOMENT_SPOT.z);
    this.update(0, 0, false);
  }

  /** The turn is over: it sinks. */
  leave() {
    if (this.leaving < 0) this.leaving = 0;
  }

  /** Draws it `age` seconds after the bell; false once it has sunk and can go. */
  update(age: number, dt: number, calm: boolean): boolean {
    if (this.leaving >= 0) this.leaving += calm ? 1 : dt;
    const gone = this.leaving < 0 ? 0 : clamp01(this.leaving / RISE_SECONDS);
    const size = Math.max(0.001, momentRise(age, calm) * (1 - gone));
    this.parts.root.scale.setScalar(size);
    this.parts.root.position.y = (size - 1) * 0.3;
    // Calm motion shows the finished picture: the door open, the lid up, nothing moving.
    const at = calm ? 1.2 : Math.max(0, age - MOMENT_DELAY);
    for (const move of this.parts.moves) move(at);
    this.parts.floaters.forEach((floater, index) => {
      const { height, size: grown, sway } = floatAt(at, index, this.parts.floaters.length);
      floater.position.set(sway * 0.14, this.parts.from + height * FLOAT_HEIGHT, -0.1);
      floater.scale.setScalar(Math.max(0.001, grown * (1 - gone)));
    });
    return gone < 1;
  }

  /** Frees what this moment made for itself; the kit's shapes and colours stay. */
  dispose() {
    this.root.traverse((object) => {
      if (object instanceof Mesh && object.geometry instanceof TorusGeometry)
        object.geometry.dispose();
    });
  }
}

/** Small helpers so each scene below reads as a list of parts. */
class Builder {
  constructor(
    readonly kit: Kit,
    readonly parts: Parts,
  ) {}

  put(
    geometry: BufferGeometry,
    material: Material,
    size: readonly [number, number, number],
    at: readonly [number, number, number],
    parent: Object3D = this.parts.root,
  ) {
    const mesh = new Mesh(geometry, material);
    mesh.scale.set(...size);
    mesh.position.set(...at);
    parent.add(mesh);
    return mesh;
  }

  box(
    color: string,
    size: readonly [number, number, number],
    at: readonly [number, number, number],
    parent?: Object3D,
  ) {
    return this.put(this.kit.box, this.kit.mat(color, { roughness: 0.85 }), size, at, parent);
  }

  ball(
    color: string,
    size: readonly [number, number, number],
    at: readonly [number, number, number],
    parent?: Object3D,
  ) {
    return this.put(this.kit.ball, this.kit.mat(color, { roughness: 0.6 }), size, at, parent);
  }

  ring(color: string, radius: number, tube: number, at: readonly [number, number, number]) {
    const mesh = new Mesh(new TorusGeometry(radius, tube, 10, 28), this.kit.mat(color));
    mesh.position.set(...at);
    this.parts.root.add(mesh);
    return mesh;
  }

  /** A little house: walls, a pointed roof and a lit window. */
  house(roof: string, wall = '#f4e6cf') {
    this.box(wall, [0.56, 0.4, 0.4], [0, 0.2, 0]);
    const top = this.put(this.kit.cone, this.kit.mat(roof), [0.44, 0.3, 0.44], [0, 0.56, 0]);
    top.rotation.y = Math.PI / 4;
    return top;
  }

  glow(color: string, power = 1.2) {
    return this.kit.mat(color, { emissive: color, emissiveIntensity: power });
  }

  friend(event: EventId, scale: number, at: readonly [number, number, number]) {
    const model = new CritterModel(this.kit, CRITTERS[event]);
    model.root.scale.setScalar(scale);
    model.root.position.set(...at);
    this.parts.root.add(model.root);
    return model;
  }

  move(animate: Animate) {
    this.parts.moves.push(animate);
  }

  /** `count` things that drift up one after another. */
  float(from: number, count: number, make: (group: Group, index: number) => void) {
    this.parts.from = from;
    for (let index = 0; index < count; index++) {
      const group = new Group();
      make(group, index);
      this.parts.floaters.push(group);
    }
  }

  steam(from: number, color = '#ffffff') {
    const cloud = this.kit.mat(color, { transparent: true, opacity: 0.75, roughness: 1 });
    this.float(from, 4, (group, index) => {
      const r = 0.1 + index * 0.012;
      group.add(this.kit.blob(cloud, r, r * 0.85, r));
      group.add(this.kit.blob(cloud, r * 0.7, r * 0.6, r * 0.7, r * 0.8, -r * 0.2, 0));
    });
  }

  /** A pivot that swings: a door, a lid, a flag. */
  hinge(at: readonly [number, number, number]) {
    const pivot = new Group();
    pivot.position.set(...at);
    this.parts.root.add(pivot);
    return pivot;
  }
}

/** Opens over a third of a second, a little springy, starting at `from` seconds. */
const open = (age: number, from = 0.3) => easeOutBack(clamp01((age - from) / 0.45));

const BUILD: Readonly<Record<EventId, (b: Builder) => void>> = {
  // He throws his head back and crows; notes fly up.
  rooster: (b) => {
    // Only the ridge shows above the balcony, so he fits under Pip's perch.
    const ridge = b.put(b.kit.cone, b.kit.mat('#d9534a'), [0.44, 0.3, 0.44], [0, 0.14, 0]);
    ridge.rotation.y = Math.PI / 4;
    const rooster = b.friend('rooster', 0.42, [0, 0.2, 0.08]);
    b.move((age) => {
      const crow = Math.max(0, Math.sin(Math.min(age, 4.7) * 4));
      rooster.body.rotation.x = -0.35 * crow;
      rooster.body.scale.y = 1 + 0.16 * crow;
    });
    const gold = b.glow(GOLD, 0.7);
    b.float(0.65, 3, (group) => {
      group.add(b.kit.blob(gold, 0.07, 0.055, 0.04));
      b.put(b.kit.box, gold, [0.022, 0.22, 0.022], [0.06, 0.11, 0], group);
      b.put(b.kit.box, gold, [0.08, 0.03, 0.022], [0.09, 0.21, 0], group);
    });
  },
  // The oven is on: smoke from the chimney, a warm window, a loaf on the sill.
  bakery: (b) => {
    b.house('#e89a1c');
    b.box('#a5644a', [0.12, 0.34, 0.12], [0.2, 0.68, -0.02]);
    const window = new MeshStandardMaterial({ color: '#ffcf66', emissive: '#ff9a2e' });
    b.put(b.kit.box, window, [0.26, 0.17, 0.02], [0, 0.24, 0.21]);
    b.box('#8a5a3c', [0.36, 0.03, 0.1], [0, 0.13, 0.25]);
    const loaf = b.ball('#c9813a', [0.12, 0.06, 0.06], [0, 0.18, 0.28]);
    b.move((age) => {
      window.emissiveIntensity = Math.min(1.1, age * 1.4) + Math.sin(age * 9) * 0.1;
      loaf.scale.y = 0.06 * (0.6 + 0.4 * open(age, 0.5));
    });
    b.steam(0.85, '#f1ecf6');
  },
  // The door swings open and the little bell on the roof rings; paper planes sail out.
  school: (b) => {
    b.house('#3d8fe0');
    b.box('#3a2d4f', [0.2, 0.28, 0.02], [0, 0.14, 0.2]);
    const door = b.hinge([-0.1, 0, 0.22]);
    b.box('#c2543f', [0.2, 0.28, 0.025], [0.1, 0.14, 0], door);
    const bell = b.hinge([0, 0.86, 0]);
    const bronze = b.kit.mat(BRONZE, { metalness: 0.7, roughness: 0.3 });
    b.put(b.kit.bell, bronze, [0.4, 0.4, 0.4], [0, 0, 0], bell);
    b.move((age) => {
      door.rotation.y = -1.9 * open(age);
      bell.rotation.z = Math.sin(age * 11) * 0.5 * Math.exp(-age * 0.7);
    });
    b.float(0.6, 3, (group, index) => {
      const paper = b.kit.mat(['#ffffff', '#ffe066', '#ffc4d8'][index], { roughness: 0.9 });
      const plane = b.put(b.kit.cone, paper, [0.1, 0.26, 0.025], [0, 0, 0], group);
      plane.rotation.z = -0.7;
    });
  },
  // The awning rolls out and balloons go up.
  market: (b) => {
    for (const x of [-0.28, 0.28]) b.box('#8a5a3c', [0.04, 0.62, 0.04], [x, 0.31, 0.1]);
    b.box('#b9814d', [0.64, 0.2, 0.32], [0, 0.12, 0.08]);
    const awning = b.hinge([0, 0.64, -0.06]);
    for (let stripe = 0; stripe < 5; stripe++)
      b.box(
        stripe % 2 ? '#fff3e0' : '#e2467c',
        [0.14, 0.03, 0.42],
        [-0.28 + stripe * 0.14, 0, 0.2],
        awning,
      );
    const fruit = ['#e8572e', '#ffcf33', '#7ccd52', '#e8572e', '#ffb347'].map((color, index) =>
      b.ball(color, [0.06, 0.06, 0.06], [-0.24 + index * 0.12, 0.27, 0.12]),
    );
    b.move((age) => {
      awning.scale.z = 0.15 + 0.85 * open(age, 0.1);
      awning.rotation.x = 0.35;
      fruit.forEach((one, index) => {
        one.position.y = 0.27 + Math.max(0, Math.sin(age * 5 - index * 0.7)) * 0.05;
      });
    });
    b.float(0.75, 3, (group, index) => {
      group.add(
        b.kit.blob(b.kit.mat(['#5aa7e8', '#ffcf33', '#e2467c'][index]), 0.11, 0.14, 0.11),
        b.kit.blob(b.kit.mat('#ffffff'), 0.008, 0.12, 0.008, 0, -0.25, 0),
      );
    });
  },
  // The flag goes up and winged letters fly out.
  post: (b) => {
    b.box('#8a5a3c', [0.08, 0.4, 0.08], [0, 0.2, 0]);
    const red = b.kit.mat('#e2467c', { roughness: 0.5 });
    b.put(b.kit.box, red, [0.36, 0.2, 0.44], [0, 0.46, 0]);
    const lid = b.put(b.kit.cylinder, red, [0.18, 0.44, 0.18], [0, 0.56, 0]);
    lid.rotation.x = Math.PI / 2;
    b.box('#5a1430', [0.24, 0.035, 0.02], [0, 0.54, 0.23]);
    const flag = b.hinge([0.2, 0.46, 0.05]);
    b.box('#ffcf33', [0.03, 0.26, 0.03], [0, 0.13, 0], flag);
    b.box('#ffcf33', [0.03, 0.1, 0.14], [0, 0.23, 0.06], flag);
    b.move((age) => (flag.rotation.x = 1.5 * (1 - open(age))));
    b.float(0.75, 3, (group) => {
      b.box('#fffdf5', [0.24, 0.16, 0.02], [0, 0, 0], group);
      b.ball('#e2467c', [0.03, 0.03, 0.015], [0, 0, 0.015], group);
      for (const side of [-1, 1]) {
        const wing = b.put(
          b.kit.wing,
          b.kit.mat('#cfe8ff'),
          [side * 0.16, 0.16, 0.4],
          [side * 0.11, 0.02, -0.01],
          group,
        );
        wing.rotation.z = side * 0.3;
      }
    });
  },
  // The pot boils and its lid dances.
  lunch: (b) => {
    b.box('#a5644a', [0.6, 0.12, 0.42], [0, 0.06, 0]);
    b.ball('#ff9a2e', [0.2, 0.09, 0.14], [0, 0.14, 0.04]).material = b.glow('#ff9a2e');
    const steel = b.kit.mat('#5aa7e8', { metalness: 0.2, roughness: 0.35 });
    b.put(b.kit.cylinder, steel, [0.26, 0.3, 0.26], [0, 0.34, 0]);
    for (const side of [-1, 1]) b.ball('#2a2350', [0.06, 0.03, 0.05], [side * 0.29, 0.42, 0]);
    const lid = b.hinge([-0.24, 0.5, 0]);
    b.put(b.kit.cylinder, steel, [0.28, 0.04, 0.28], [0.24, 0, 0], lid);
    b.ball(GOLD, [0.05, 0.05, 0.05], [0.24, 0.06, 0], lid);
    b.move((age) => (lid.rotation.z = 0.12 + Math.abs(Math.sin(age * 9)) * 0.16));
    b.steam(0.7);
  },
  // The dragon sleeps on a cushion; its breath goes up as Zs.
  nap: (b) => {
    b.ball('#c9b3f0', [0.4, 0.12, 0.3], [0, 0.1, 0]);
    const dragon = b.friend('nap', 0.46, [0.02, 0.16, 0.02]);
    dragon.body.rotation.z = 1.25;
    dragon.body.position.set(0.42, 0.42, 0);
    b.move((age) => {
      const breath = 1 + Math.sin(age * 2.4) * 0.05;
      dragon.body.scale.set(breath, 1, breath);
    });
    const ink = b.kit.mat('#ffffff', { emissive: '#8a6bc8', emissiveIntensity: 0.5 });
    b.float(0.7, 3, (group, index) => {
      const s = 0.8 + index * 0.25;
      b.put(b.kit.box, ink, [0.15 * s, 0.035 * s, 0.03], [0, 0.07 * s, 0], group);
      b.put(b.kit.box, ink, [0.15 * s, 0.035 * s, 0.03], [0, -0.07 * s, 0], group);
      const slash = b.put(b.kit.box, ink, [0.18 * s, 0.035 * s, 0.03], [0, 0, 0], group);
      slash.rotation.z = 0.85;
    });
  },
  // The frog jumps in, again and again; drops fly.
  swim: (b) => {
    b.put(b.kit.cylinder, b.kit.mat('#f4e6cf'), [0.42, 0.16, 0.36], [0, 0.08, 0]);
    const water = b.kit.mat('#4fc3e8', { roughness: 0.1, metalness: 0.1 });
    b.put(b.kit.cylinder, water, [0.36, 0.02, 0.3], [0, 0.165, 0]);
    const band = b.ring('#e2467c', 0.13, 0.05, [-0.17, 0.2, 0.08]);
    band.rotation.x = Math.PI / 2 - 0.25;
    const frog = b.friend('swim', 0.34, [0.12, 0.16, 0]);
    b.move((age) => {
      const hop = Math.abs(Math.sin(age * 3));
      frog.root.position.y = 0.06 + hop * 0.42;
      frog.root.scale.y = 0.34 * (0.85 + hop * 0.25);
      band.position.y = 0.2 + Math.sin(age * 6) * 0.02;
    });
    b.float(0.3, 5, (group, index) => {
      const r = 0.045 + (index % 3) * 0.012;
      group.add(b.kit.blob(water, r, r * 1.35, r));
    });
  },
  // The pot tips and pours.
  tea: (b) => {
    b.put(b.kit.cylinder, b.kit.mat('#b9814d'), [0.4, 0.05, 0.3], [0, 0.14, 0]);
    b.put(b.kit.cylinder, b.kit.mat('#8a5a3c'), [0.06, 0.14, 0.06], [0, 0.06, 0]);
    const china = b.kit.mat('#8a6bc8', { roughness: 0.3 });
    const cup = b.kit.mat('#ffffff', { roughness: 0.3 });
    b.put(b.kit.cylinder, cup, [0.1, 0.12, 0.1], [-0.24, 0.23, 0.06]);
    b.put(b.kit.cylinder, b.kit.mat('#b5642a'), [0.08, 0.01, 0.08], [-0.24, 0.291, 0.06]);
    const pot = b.hinge([0.12, 0.38, 0]);
    b.put(b.kit.ball, china, [0.2, 0.17, 0.18], [0, 0, 0], pot);
    b.ball(GOLD, [0.04, 0.04, 0.04], [0, 0.19, 0], pot);
    const spout = b.put(b.kit.cylinder, china, [0.035, 0.22, 0.035], [-0.22, 0.06, 0], pot);
    spout.rotation.z = 0.8;
    const handle = new Mesh(new TorusGeometry(0.1, 0.025, 8, 20), china);
    handle.position.set(0.2, 0.02, 0);
    pot.add(handle);
    const stream = b.put(
      b.kit.cylinder,
      b.kit.mat('#b5642a'),
      [0.014, 0.16, 0.014],
      [-0.24, 0.37, 0.05],
    );
    b.move((age) => {
      const tip = Math.max(0, Math.sin(Math.min(age, 6) * 1.6));
      pot.rotation.z = 0.5 * tip;
      pot.position.y = 0.42 + 0.1 * tip;
      stream.visible = tip > 0.75;
    });
    b.steam(0.5);
  },
  // A tub full of bubbles.
  bath: (b) => {
    const enamel = b.kit.mat('#ffffff', { roughness: 0.25 });
    b.put(b.kit.ball, enamel, [0.4, 0.26, 0.28], [0, 0.24, 0]);
    for (const x of [-0.24, 0.24]) b.ball(GOLD, [0.06, 0.05, 0.06], [x, 0.03, 0.12]);
    const foam = b.kit.mat('#eaf6ff', { roughness: 0.9 });
    for (const [x, r] of [
      [-0.26, 0.11],
      [-0.1, 0.14],
      [0.08, 0.12],
      [0.24, 0.13],
    ] as const)
      b.put(b.kit.ball, foam, [r, r * 0.8, r], [x, 0.43, 0.06]);
    const duck = b.friend('bath', 0.34, [0, 0.42, 0]);
    b.move((age) => {
      duck.root.position.y = 0.42 + Math.sin(age * 4) * 0.035;
      duck.body.rotation.z = Math.sin(age * 3) * 0.14;
    });
    const bubble = b.kit.mat('#bfe6ff', {
      transparent: true,
      opacity: 0.6,
      roughness: 0.05,
      metalness: 0.1,
    });
    b.float(0.7, 6, (group, index) => {
      const r = 0.05 + (index % 3) * 0.022;
      group.add(b.kit.blob(bubble, r, r, r));
      group.add(b.kit.blob(b.kit.mat('#ffffff'), r * 0.2, r * 0.2, r * 0.2, -r * 0.4, r * 0.4, r));
    });
  },
  // Rockets leave the box; the world adds the bursts in the sky.
  fireworks: (b) => {
    b.box('#5a4a7a', [0.56, 0.26, 0.34], [0, 0.13, 0]);
    b.box(GOLD, [0.58, 0.04, 0.36], [0, 0.25, 0]);
    const tubes = ['#e2467c', '#3d8fe0', '#3fa65a'].map((color, index) =>
      b.put(
        b.kit.cylinder,
        b.kit.mat(color),
        [0.055, 0.26, 0.055],
        [-0.17 + index * 0.17, 0.36, 0],
      ),
    );
    b.move((age) =>
      tubes.forEach((tube, index) => {
        tube.scale.y = 0.26 * (1 - 0.35 * Math.max(0, Math.sin(age * 4.3 - index * 2.1)));
      }),
    );
    const trail = b.glow('#ffd86b', 1.6);
    b.float(0.5, 3, (group, index) => {
      const color = ['#e2467c', '#3d8fe0', '#3fa65a'][index];
      b.put(b.kit.cone, b.kit.mat(color), [0.05, 0.14, 0.05], [0, 0.1, 0], group);
      group.add(b.kit.blob(trail, 0.035, 0.13, 0.035, 0, -0.06, 0));
    });
  },
  // A telescope finds one star after another.
  stars: (b) => {
    const wood = b.kit.mat('#8a5a3c');
    for (const [x, tilt] of [
      [-0.14, -0.35],
      [0.14, 0.35],
    ] as const)
      b.put(b.kit.cylinder, wood, [0.025, 0.46, 0.025], [x, 0.21, 0]).rotation.z = tilt;
    b.put(b.kit.cylinder, wood, [0.025, 0.46, 0.025], [0, 0.21, -0.12]).rotation.x = 0.35;
    const scope = b.hinge([0, 0.46, 0]);
    const tube = b.kit.mat('#6f5aa8', { metalness: 0.3, roughness: 0.4 });
    const brass = b.kit.mat(BRONZE, { metalness: 0.7, roughness: 0.3 });
    b.put(b.kit.cylinder, tube, [0.09, 0.44, 0.09], [0, 0.1, 0], scope);
    b.put(b.kit.cylinder, brass, [0.105, 0.05, 0.105], [0, 0.33, 0], scope);
    b.put(b.kit.cylinder, brass, [0.06, 0.14, 0.06], [0, -0.17, 0], scope);
    b.move((age) => (scope.rotation.z = 0.7 + Math.sin(age * 1.3) * 0.35));
    b.float(0.8, 4, (group, index) => {
      const gold = b.glow(index % 2 ? '#fff3a0' : GOLD, 1.3);
      // Two crossed diamonds make a sparkling star.
      for (const turn of [0, Math.PI / 2]) {
        const ray = b.kit.blob(gold, 0.03, 0.13, 0.03);
        ray.rotation.z = turn;
        group.add(ray);
      }
    });
  },
  // Pip's lantern for the night watch, with fireflies.
  midnight: (b) => {
    const iron = b.kit.mat('#3a2d4f', { metalness: 0.4, roughness: 0.5 });
    b.put(b.kit.box, iron, [0.4, 0.07, 0.4], [0, 0.04, 0]);
    b.put(b.kit.box, iron, [0.4, 0.05, 0.4], [0, 0.58, 0]);
    for (const x of [-0.17, 0.17])
      for (const z of [-0.17, 0.17]) b.put(b.kit.box, iron, [0.03, 0.52, 0.03], [x, 0.31, z]);
    b.put(b.kit.cone, iron, [0.26, 0.18, 0.26], [0, 0.69, 0]);
    const light = b.glow('#ffd86b', 1.6);
    const flame = b.put(b.kit.ball, light, [0.12, 0.18, 0.12], [0, 0.29, 0]);
    b.move((age) => {
      const flicker = 1 + Math.sin(age * 11) * 0.06;
      flame.scale.set(0.12 * flicker, 0.18 * (2 - flicker), 0.12 * flicker);
    });
    b.float(0.75, 6, (group, index) =>
      group.add(b.kit.blob(b.glow(index % 2 ? '#fff07a' : '#d9ff8a', 1.8), 0.045, 0.045, 0.045)),
    );
  },
};
