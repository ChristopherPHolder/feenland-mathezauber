import {
  Color,
  CylinderGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  PMREMGenerator,
  Quaternion,
  Euler,
  Sprite,
  Vector3,
  type Object3D,
  type SpriteMaterial,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  approach,
  clamp01,
  easeOut,
  easeOutBack,
  EventCounter,
  shake,
  smooth,
} from '../../shared/three/motion';
import { ParticleShape, ParticleSystem } from '../../shared/three/particles';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { BALLOON_COLORS } from './fair-art';
import { isRest, mixedOrder, SHELVE_SECONDS, type FairFrame, type GuestView } from './fair-frame';
import { StringLights, type Bulb } from './fair-lights';
import {
  AWNING_BULBS,
  barRoom,
  CAMERA,
  cameraPlace,
  chartBoard,
  FIELD_AT,
  fieldShare,
  guestSpot,
  packBalls,
  placeBags,
  placeDice,
  placeLantern,
  placeMenu,
  placeRosa,
  placeShelf,
  placeTubes,
  placeWheel,
  stallFor,
  type Cell,
  type Stall,
} from './fair-layout';
import {
  ballGeometry,
  FACE_TURN,
  glassMaterial,
  Kit,
  makeAwning,
  makeBag,
  makeBalloon,
  makeBoard,
  makeCombo,
  makeCounter,
  makeDie,
  makeEmpty,
  makeGuest,
  makeLamp,
  makePart,
  makePointer,
  makePost,
  makeShelfBoard,
  makeStand,
  makeWheelBody,
  milkMaterial,
  Rosa,
  Skins,
  WheelField,
} from './fair-models';
import {
  haloMaterial,
  makeHills,
  makeNight,
  makeRides,
  makeStars,
  makeString,
} from './fair-park-models';
import { PARK_SPOTS } from './fair-scene';
import { isRow } from './fair-tasks';
import { WHEEL_STEPS } from './fair-twists';
import { placeBigWheel, ridesLit } from './fair-wheel';
import { WheelLights } from './fair-wheel-lights';
import { ballsOf, FAIR_PARTS, LOOKS, type Bag, type Kind } from './fair-things';

const TILT = (CAMERA.tilt * Math.PI) / 180;
/** Where things stand behind and in front of the counter's plane. */
const Z = {
  sky: -80,
  dusk: -5.4,
  strings: -5,
  bigWheel: -4.7,
  flies: -3,
  rosa: -1.5,
  board: -0.42,
  wheel: 0.95,
  guests: 1.3,
  awning: 1.15,
} as const;
const FLAGS = 12;
const DAY = new Color('#ffe6bf');
const NIGHT = new Color('#bccaff');
/** The most chips one bar can hold. */
const CHIPS = 128;
/** A drawn ball is this long on its way to its bar. */
const FLIGHT = 0.3;
const SPIN = 0.42;
const ROLL = 0.15;
const TAU = Math.PI * 2;

interface Ball {
  readonly mesh: Mesh;
  readonly kind: Kind;
  /** Where it lies, in bag radii. */
  goal: Vector3;
  /** Seconds since it was dropped in. */
  age: number;
}
interface BagModel {
  readonly root: Group;
  readonly balls: Ball[];
  readonly at: Vector3;
  readonly size: number;
  key: string;
  /** When a ball was last drawn out of it. */
  tug: number;
}
interface Bar {
  readonly chips: InstancedMesh;
  readonly x: number;
  births: number[];
}
interface Flight {
  readonly mesh: Mesh;
  readonly from: Vector3;
  readonly to: Vector3;
  readonly size: number;
  readonly start: number;
  /** It does not count for a bar, so it drops back into its bag. */
  readonly back: boolean;
}
interface Item {
  readonly key: string;
  readonly object: Object3D;
  /** When it appeared, and whether it flew here from the child's hands. */
  readonly start: number;
  readonly from: Vector3 | null;
  goal: Cell;
}
interface GuestModel {
  readonly key: string;
  readonly root: Group;
  readonly figure: Mesh;
  readonly held: Group;
  has: GuestView['has'];
  size: number;
  start: number;
  gift: number;
}

/**
 * Rosa's stall by night. It draws the frame the game hands it and never decides anything: the
 * balls that are drawn, the field the wheel stops on and the faces of the dice are all given.
 */
export class FairWorld extends Stage implements StateWorld<FairFrame> {
  private readonly kit = new Kit();
  private readonly skins = new Skins();
  private readonly glass = glassMaterial();
  private readonly milk = milkMaterial();
  private readonly halo: SpriteMaterial = haloMaterial();
  private readonly rides = makeRides(this.kit, this.halo);
  private readonly fx = new ParticleSystem({ capacity: 420 });
  private readonly rosa = new Rosa(this.kit);
  private readonly sky = makeNight();
  private readonly stars = makeStars(290, 1, 1);
  private readonly moon = new Group();
  private readonly hills = makeHills(this.kit);
  private readonly ground: Mesh;
  private readonly counter = makeCounter(this.kit);
  private readonly plank: Mesh;
  private readonly posts = [makePost(this.kit), makePost(this.kit)];
  private readonly shell = new Group();
  /** What this turn is about: rebuilt for every guest. */
  private readonly desk = new Group();
  private readonly crowd = new Group();
  private readonly lantern = new Group();
  private readonly flame: Mesh;
  private readonly lights: StringLights;
  private readonly bigWheel: WheelLights;
  /** The plain bulbs of a stall without a lantern. */
  private readonly plain = new Group();
  private readonly glow: Sprite;

  private stall: Stall = stallFor(0, 0);
  private lens = cameraPlace(this.stall);
  private frame?: FairFrame;
  private deskKey = '';
  private sized = false;
  /** When this turn's things were put on the counter. */
  private since = -9;

  private bags: BagModel[] = [];
  private wheel?: {
    spin: Group;
    pointer: Mesh;
    fields: WheelField[];
    from: number;
    to: number;
    start: number;
  };
  private dice: {
    root: Group;
    die: Mesh;
    from: Quaternion;
    to: Quaternion;
    start: number;
    y: number;
    value: number;
  }[] = [];
  private chart?: {
    root: Group;
    bars: Bar[];
    floor: number;
    high: number;
    chip: number;
    start: number;
  };
  private flights: Flight[] = [];
  private items: Item[] = [];
  private hand?: Item;
  private guests: GuestModel[] = [];
  private readonly rosaAt = { x: 0, y: 0, size: 1 };

  private readonly draws = new EventCounter();
  private readonly slips = new EventCounter();
  private slipAt = -9;
  private cheerAt = -9;
  private arms = 0;
  private tip = 0;
  private flameSize = 0;
  private sparkleIn = 0;
  private burstIn = 0;
  private readonly matrix = new Matrix4();
  private readonly spot = new Vector3();

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, {
      fov: CAMERA.fov,
      shadows: true,
      shadowSoftness: 3,
      toneMapping: 'neutral',
      background: '#181338',
    });
    const { kit, scene } = this;
    this.camera.far = 220;
    this.fill.color.set('#cfc4ff');
    this.fill.intensity = 0.75;
    this.sun.color.set('#ffe6bf');
    this.sun.intensity = 2.3;
    this.sun.position.set(-4.5, 11, 11);
    this.sun.shadow.bias = -0.0008;
    this.sun.shadow.normalBias = 0.03;
    const shade = this.sun.shadow.camera;
    shade.left = -7;
    shade.right = 7;
    shade.top = 8;
    shade.bottom = -6;
    shade.far = 40;
    const studio = new PMREMGenerator(this.renderer);
    scene.environment = studio.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.42;
    studio.dispose();

    this.ground = new Mesh(kit.disc, kit.mat('#3b4d6b', { roughness: 1 }));
    this.ground.rotation.x = -Math.PI / 2;
    this.ground.receiveShadow = true;
    this.plank = kit.bake('plank', () => {
      const group = new Group();
      const wood = kit.rod(
        kit.mat('#e0a963'),
        new Vector3(-0.5, 0, 0),
        new Vector3(0.5, 0, 0),
        0.5,
      );
      group.add(wood);
      return group;
    });
    this.plank.castShadow = this.plank.receiveShadow = true;
    const face = new Mesh(kit.disc, new MeshBasicMaterial({ color: '#fff3cf', toneMapped: false }));
    const shine = new Sprite(this.halo.clone());
    shine.material.color.set('#ffe9b0');
    shine.material.opacity = 0.35;
    shine.scale.setScalar(3.2);
    // In the list of see-through things, so the moon shines over the dusk of the string lights.
    face.material.transparent = true;
    shine.renderOrder = face.renderOrder = -1;
    this.moon.add(shine, face);
    this.sky.renderOrder = -3;
    this.stars.renderOrder = -2;

    const metal = makeLamp(kit);
    this.flame = new Mesh(kit.ball, new MeshBasicMaterial({ color: '#ffd35c', toneMapped: false }));
    this.flame.position.y = -0.03;
    this.glow = new Sprite(this.halo.clone());
    this.glow.position.set(0, -0.02, 0.1);
    const pane = new Mesh(kit.ball, this.glass);
    pane.scale.set(0.135, 0.2, 0.135);
    this.lantern.add(metal, this.flame, this.glow, pane);

    this.lights = new StringLights(this.fx, this.halo.map);
    this.bigWheel = new WheelLights(kit, this.halo.map);

    for (const part of this.rides.values()) scene.add(part.root);
    scene.add(
      this.sky,
      this.stars,
      this.moon,
      this.hills,
      this.ground,
      this.counter,
      this.plank,
      ...this.posts,
      this.shell,
      this.rosa.root,
      this.desk,
      this.crowd,
      this.lantern,
      this.lights.root,
      this.bigWheel.root,
      this.fx,
    );
  }

  // ---- Where things stand ----------------------------------------------------------------------------

  /** How much bigger or smaller a thing must be at depth `z` to look as it does at the counter. */
  private depth(z: number): number {
    return (this.lens.z - z) / this.lens.z;
  }
  /** The point at depth `z` that shows where (x, y) on the counter's plane shows. */
  private at(x: number, y: number, z = 0): Vector3 {
    const k = this.depth(z);
    return new Vector3(x * k, this.lens.y + (y - this.lens.y) * k, z);
  }
  private put(object: Object3D, x: number, y: number, size: number, z = 0) {
    object.position.copy(this.at(x, y, z));
    object.scale.setScalar(size * this.depth(z));
  }
  /** How far back the ground shows at height `y` of the counter's plane. */
  private groundAt(y: number): number {
    const k = this.lens.y / Math.max(0.6, this.lens.y - y);
    return this.lens.z * (1 - k);
  }

  protected override layout(aspect: number) {
    super.layout(aspect);
    this.stall = stallFor(this.width, this.height, this.frame?.timed);
    this.lens = cameraPlace(this.stall);
    const { camera, stall, kit } = this;
    camera.position.set(this.lens.x, this.lens.y, this.lens.z);
    camera.rotation.set(-TILT, 0, 0);
    camera.updateMatrixWorld();
    const { counter, top, inner, shown } = stall;
    const spread = shown.width / 2;
    const middle = stall.camera.y;

    const back = this.depth(Z.sky);
    this.sky.position.copy(this.at(0, middle, Z.sky));
    // Wide enough for a page that shows the night beside the stall too.
    this.sky.scale.set(shown.width * back * 3.8, shown.height * back * 1.3, 1);
    this.stars.position.copy(this.at(0, counter + 0.6, Z.sky + 1));
    this.stars.scale.set(shown.width * back * 3.5, (top - counter - 0.4) * back, 1);
    this.put(this.moon, stall.narrow ? spread * 0.55 : spread * 0.12, top - 0.75, 0.42, Z.sky + 2);

    const near = this.groundAt(counter - 0.05);
    const far = this.groundAt(counter + 0.35);
    const edge = this.groundAt(counter + 0.6);
    const wide = Math.max(60, spread * this.depth(edge) * 4);
    this.ground.position.set(0, 0, edge + wide * 0.5);
    this.ground.scale.set(wide, wide * 0.5, 1);
    this.put(this.hills, 0, counter + 0.42, 0.42, edge - 3);
    const big = stall.narrow ? 0.9 : 1.08;
    for (const id of FAIR_PARTS) {
      const [x, size, row] = PARK_SPOTS[id];
      const z = row ? near : far;
      const { root } = this.rides.get(id)!;
      const k = this.depth(z);
      root.position.set(x * spread * k, 0, z);
      root.scale.setScalar(size * big * k);
      root.rotation.y = -x * 0.35;
    }

    this.counter.position.set(0, 0, 0.42);
    this.counter.scale.set(inner + 0.5, counter - 0.1, 1);
    this.plank.position.set(0, counter - 0.075, 0.08);
    this.plank.scale.set(inner + 0.75, 0.15, 1.35);
    this.posts.forEach((post, n) => {
      this.put(post, (n ? 1 : -1) * (inner / 2 + 0.1), counter - 0.2, 1, -0.2);
      post.scale.set(1, top - counter + 0.6, 1);
    });

    this.shell.clear();
    this.plain.clear();
    this.shell.add(this.plain);
    const span = (shown.width * this.depth(Z.awning)) / FLAGS;
    const rise = (shown.height - top) * 1.15 + 0.35;
    const awning = makeAwning(kit, FLAGS, span, rise, 1.1);
    // The scallops hang as low as they are wide; what stands on the shelf stays clear of them.
    awning.position.copy(this.at(0, top, Z.awning));
    awning.position.y += span * 0.3;
    this.shell.add(awning);
    const bulbs = kit.bake(`bulbs-${span.toFixed(2)}`, () => {
      const group = new Group();
      for (let n = 1; n < FLAGS; n++)
        group.add(kit.blob(kit.mat('#fff0b8'), 0.055, 0.065, 0.055, (n - FLAGS / 2) * span, 0, 0));
      return group;
    });
    bulbs.material = this.lampLight as unknown as typeof bulbs.material;
    bulbs.position.copy(awning.position).add(this.spot.set(0, -0.06, 0.06));
    this.plain.add(bulbs);
    const behind: Bulb[] = [];
    [-1, 1].forEach((side) => {
      const line = makeString(
        kit,
        `line-${stall.narrow ? 'n' : 'w'}`,
        stall.narrow ? 3.6 : 5.4,
        0.5,
        13,
      );
      line.material = this.lampLight as unknown as typeof line.material;
      const k = this.depth(Z.strings);
      line.scale.setScalar(k);
      line.position.copy(this.at((side * inner) / 4, top + 0.12, Z.strings));
      this.plain.add(line);
      const wide = (stall.narrow ? 3.6 : 5.4) * k;
      for (let n = 1; n < 13; n++) {
        const a = Math.PI + (n / 13) * Math.PI;
        const at = new Vector3((Math.cos(a) * wide) / 2, Math.sin(a) * 0.5 * k, 0.05);
        behind.push({ at: at.add(line.position), size: 0.085 * k });
      }
    });
    // On the scallops, in a zigzag: never lower than the awning hangs.
    const front = Array.from({ length: AWNING_BULBS }, (_, n): Bulb => {
      const x = (n - (AWNING_BULBS - 1) / 2) * (span / 2);
      const drop = n % 2 ? span * 0.06 : span * 0.32 - 0.04;
      return {
        at: new Vector3(x, awning.position.y - drop, Z.awning + 0.16),
        size: Math.min(0.12, span * 0.12),
      };
    });
    const wheel = placeBigWheel(stall);
    this.put(this.bigWheel.root, wheel.x, wheel.y, wheel.r, Z.bigWheel);
    const veil = this.depth(Z.dusk);
    this.lights.hang(
      [...behind.slice(0, 12), ...front, ...behind.slice(12)],
      {
        at: this.at(0, middle, Z.dusk),
        width: shown.width * veil * 1.2,
        height: shown.height * veil * 1.2,
      },
      {
        x: (inner / 2) * this.depth(Z.flies),
        low: this.at(0, counter + 0.5, Z.flies).y,
        high: this.at(0, top - 0.3, Z.flies).y,
        z: Z.flies,
        size: 0.42,
      },
    );

    // Everything on the counter and before it is placed again for this size.
    this.sized = true;
    this.deskKey = '';
    if (this.frame) this.sync(this.frame, true);
  }
  /** Lamps shine by themselves, whatever the light in the scene. */
  private readonly lampLight = new MeshBasicMaterial({ vertexColors: true, toneMapped: false });

  // ---- The frame ---------------------------------------------------------------------------------------

  setState(frame: FairFrame) {
    const before = this.frame;
    this.frame = frame;
    if (!this.sized) return;
    // The time track needs room at the top of the scene.
    if (!!before?.timed !== frame.timed) this.layout(this.width / this.height);
    else this.sync(frame, !before);
  }

  /** Brings the scene in line with the frame; `still` puts everything in place at once. */
  private sync(frame: FairFrame, still: boolean) {
    const now = this.elapsed;
    const key = `${frame.turn}|${frame.kind}|${frame.bags.length}|${frame.wheel?.fields.length ?? 0}|${frame.ways?.menu ?? ''}`;
    if (key !== this.deskKey) {
      this.deskKey = key;
      this.buildDesk(frame);
      this.since = still ? -9 : now;
    }
    const lit = ridesLit(frame.lit, frame.gone ? 1 : 1 - (frame.timer ?? 1));
    for (const id of FAIR_PARTS)
      this.rides.get(id)!.set(lit.includes(id), !still && lit.includes(id) && !this.shone.has(id));
    this.shone = new Set(lit);

    const rosa = placeRosa(this.stall, frame.kind, !!frame.tally);
    const depth = this.depth(Z.rosa);
    const at = this.at(rosa.x, rosa.y + rosa.size * 1.1, Z.rosa);
    Object.assign(this.rosaGoal, { x: at.x, y: at.y, size: rosa.size * 2.1 * depth });
    if (still) Object.assign(this.rosaAt, this.rosaGoal);

    frame.bags.forEach((bag, n) => this.fillBag(this.bags[n], bag, frame, n, still));
    if (frame.wheel && this.wheel)
      frame.wheel.fields.forEach((kind, n) =>
        this.wheel!.fields[n]?.show(kind, frame.wheel!.fixed[n]),
      );
    this.syncTally(frame, still);
    this.syncWays(frame, still);
    this.syncGuests(frame, still);

    const lamp = placeLantern(this.stall, frame.kind);
    this.put(this.lantern, lamp.x, lamp.y, 1.5, 0.5);
    this.lantern.visible = frame.timed;
    this.plain.visible = !frame.timed;
    if (frame.gone && !this.wasGone && !still) this.smoke();
    this.wasGone = frame.gone;
    if (this.slips.take(frame.misses) && !still) this.slipAt = now;
    if (frame.solved && !this.wasSolved && !still) this.cheer(frame);
    this.wasSolved = frame.solved;
  }
  private shone = new Set<string>();
  private wasGone = false;
  private wasSolved = false;
  private readonly rosaGoal = { x: 0, y: 0, size: 1 };

  private buildDesk(frame: FairFrame) {
    const { kit, stall, desk } = this;
    this.clearChart();
    for (const { mesh } of this.flights) mesh.removeFromParent();
    this.flights = [];
    desk.clear();
    this.items = [];
    this.hand = undefined;
    this.wheel = undefined;
    this.bags = placeBags(stall, Math.max(1, frame.bags.length))
      .slice(0, frame.bags.length)
      .map(({ x, y, r }) => {
        const root = makeBag(kit, this.glass, this.milk);
        desk.add(root);
        return { root, balls: [], at: this.at(x, y), size: r, key: '', tug: -9 };
      });
    if (frame.wheel) {
      const { x, y, r } = placeWheel(stall);
      const z = stall.narrow ? 0 : Z.wheel;
      const { widths } = frame.wheel;
      const count = frame.wheel.fields.length;
      const root = new Group();
      const spin = new Group();
      const body = makeWheelBody(kit, widths ? WHEEL_STEPS : count, !!widths);
      body.castShadow = body.receiveShadow = true;
      const fields = frame.wheel.fields.map(
        (_, n) => new WheelField(kit, n, count, FIELD_AT, widths),
      );
      spin.add(body, ...fields.map((field) => field.root));
      const pointer = makePointer(kit);
      pointer.position.set(0, 1.09, 0.2);
      const stand = makeStand(kit);
      stand.castShadow = true;
      if (stall.narrow) stand.scale.set(0.8, 0.86, 1);
      root.add(spin, pointer, stand);
      this.put(root, x, y, r, z);
      desk.add(root);
      this.wheel = { spin, pointer, fields, from: 0, to: 0, start: -9 };
    }
    this.dice = (frame.dice ? placeDice(stall, frame.dice.length) : []).map(({ x, y, r }, n) => {
      const root = new Group();
      const die = makeDie(kit);
      die.castShadow = true;
      root.add(die);
      this.put(root, x, y, r * 2);
      desk.add(root);
      const to = this.faceUp(frame.dice![n], n);
      die.quaternion.copy(to);
      return {
        root,
        die,
        from: to.clone(),
        to,
        start: -9,
        y: root.position.y,
        value: frame.dice![n],
      };
    });
  }

  /** The die turned so that this face looks at the child, a little askew so it stays a cube. */
  private faceUp(value: number, n: number): Quaternion {
    const [x, y] = FACE_TURN[value];
    return new Quaternion()
      .setFromEuler(new Euler(0.2, n ? -0.3 : 0.3, 0))
      .multiply(new Quaternion().setFromEuler(new Euler(x, y, 0)));
  }

  // ---- Bags -------------------------------------------------------------------------------------------

  private fillBag(model: BagModel, bag: Bag, frame: FairFrame, index: number, still: boolean) {
    const list = ballsOf(bag);
    const key = `${list.join()}|${frame.sorted}|${frame.turn}`;
    if (key === model.key) return;
    const first = !model.key;
    model.key = key;
    const { r, spots } = packBalls(list.length);
    const order = frame.sorted
      ? list.map((_, n) => n)
      : mixedOrder(list.length, frame.turn + index);
    const free = [...model.balls];
    model.balls.length = 0;
    spots.forEach(({ x, y }, n) => {
      const kind = list[order[n]];
      const row = spots.filter((spot) => spot.y < y - 0.2).length;
      const goal = new Vector3(x, y, (row % 2 ? 0.1 : -0.06) + 0.05);
      // Balls that lie in the bag already roll to their new place; a new one drops in.
      const old = free.findIndex((ball) => ball.kind === kind);
      if (old >= 0) {
        const [ball] = free.splice(old, 1);
        ball.goal = goal;
        model.balls.push(ball);
        return;
      }
      const mesh = new Mesh(ballGeometry(this.kit), this.skins.balls[kind]);
      mesh.castShadow = true;
      mesh.rotation.set(-0.06, x * 0.25, ((n * 7) % 5) * 0.09 - 0.18);
      const settled = first || still;
      mesh.position.copy(goal);
      if (!settled) mesh.position.set(0, 1.5, 0);
      model.balls.push({ mesh, kind, goal, age: settled ? 9 : 0 });
      model.root.add(mesh);
    });
    for (const { mesh } of free) mesh.removeFromParent();
    for (const { mesh } of model.balls) mesh.scale.setScalar(r);
  }

  // ---- Draws ------------------------------------------------------------------------------------------

  private clearChart() {
    if (!this.chart) return;
    for (const { chips } of this.chart.bars) chips.dispose();
    this.chart.root.removeFromParent();
    this.chart = undefined;
  }

  private syncTally(frame: FairFrame, still: boolean) {
    const { tally, kind } = frame;
    if (!tally) {
      this.clearChart();
      this.draws.take(0);
      if (this.wheel && this.wheel.to) Object.assign(this.wheel, { from: 0, to: 0, start: -9 });
      return;
    }
    const now = this.elapsed;
    if (!this.chart) this.buildChart(frame, still ? -9 : now);
    const chart = this.chart!;
    const calm = this.calm || still;
    const fresh = this.draws.take(tally.total) > 0 && !calm;
    // What was drawn is seen first; its chip lands when the ball, wheel or die has come to rest.
    const wait = !fresh ? 0 : kind === 'wheel' ? SPIN * 0.8 : kind === 'dice' ? ROLL * 0.6 : FLIGHT;
    tally.bars.forEach(({ count }, n) => {
      const bar = chart.bars[n];
      while (bar.births.length > count) bar.births.pop();
      while (bar.births.length < Math.min(CHIPS, count)) bar.births.push(calm ? -9 : now + wait);
      bar.chips.count = bar.births.length;
    });
    if (tally.field >= 0 && this.wheel) {
      const { from: edge, wide } = fieldShare(
        tally.field,
        this.wheel.fields.length,
        frame.wheel?.widths,
      );
      const rest = TAU - (edge + wide / 2) * TAU;
      if (!fresh) {
        if (calm || !tally.total) Object.assign(this.wheel, { from: rest, to: rest, start: -9 });
      } else {
        const from = this.turned(now);
        let to = rest;
        while (to < from + Math.PI * 1.2) to += TAU;
        Object.assign(this.wheel, { from, to, start: now });
      }
    }
    tally.dice.forEach((value, n) => {
      const model = this.dice[n];
      if (!model || (!fresh && model.value === value)) return;
      model.value = value;
      model.from.copy(model.die.quaternion);
      model.to.copy(this.faceUp(value, n));
      model.start = fresh ? now : -9;
    });
    if (fresh && tally.kinds.length)
      tally.kinds.forEach((ball, n) => {
        // Two balls at once come out of the one bag.
        const bag = this.bags[n] ?? this.bags[0];
        if (!bag) return;
        const target = kind === 'bags' ? (tally.grew.includes(n) ? n : -1) : (tally.grew[0] ?? -1);
        bag.tug = now;
        const mesh = new Mesh(ballGeometry(this.kit), this.skins.balls[ball]);
        mesh.castShadow = true;
        this.desk.add(mesh);
        const beside = !this.bags[n] ? 0.55 : tally.kinds.length > this.bags.length ? -0.25 : 0;
        const from = bag.at.clone().add(this.spot.set(beside * bag.size, bag.size * 1.15, 0));
        const to =
          target < 0
            ? from.clone().add(this.spot.set(0, 0.1, 0.4))
            : new Vector3(
                chart.bars[target].x,
                chart.floor + (tally.bars[target].count - 0.5) * chart.chip,
                0.2,
              );
        this.flights.push({ mesh, from, to, size: bag.size * 0.27, start: now, back: target < 0 });
      });
  }

  private buildChart(frame: FairFrame, start: number) {
    const { kit, stall } = this;
    const { bars } = frame.tally!;
    const tubes = placeTubes(stall, frame.kind, bars.length);
    const board = chartBoard(tubes);
    const root = new Group();
    const back = makeBoard(kit, board.width, board.height);
    this.put(back, board.x, board.y + board.height / 2, 1, Z.board);
    root.add(back);
    const chip = kit.shape('chip', () => new CylinderGeometry(0.5, 0.5, 0.9, 26));
    const chart: NonNullable<FairWorld['chart']> = {
      root,
      bars: bars.map((bar, n) => {
        const { kind } = bar;
        const x = tubes.xs[n];
        const tube = new Mesh(kit.plane, this.tubeGlass);
        tube.position.copy(this.at(x, tubes.floor + tubes.high / 2, -0.3));
        tube.scale.set(tubes.width * 1.04, tubes.high + 0.04, 1);
        root.add(tube);
        const color = kind ? LOOKS[kind].color : isRest(bar) ? '#a99fc4' : '#ffb340';
        const chips = new InstancedMesh(chip, kit.mat(color, { roughness: 0.4 }), CHIPS);
        chips.frustumCulled = false;
        chips.count = 0;
        chips.castShadow = true;
        root.add(chips);
        if (kind) {
          const mark = new Mesh(ballGeometry(kit), this.skins.balls[kind]);
          this.put(mark, x, tubes.floor - 0.3, Math.min(0.46, tubes.width) / 2);
          root.add(mark);
        }
        return { chips, x, births: [] };
      }),
      floor: tubes.floor,
      high: tubes.high,
      chip: tubes.high / barRoom(bars.map((bar) => bar.count)),
      start,
    };
    this.wide = tubes.width;
    this.chart = chart;
    this.desk.add(root);
  }
  private wide = 0.5;
  private readonly tubeGlass = new MeshBasicMaterial({
    color: '#cfe0ff',
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
  });

  /** How far the wheel has turned clockwise by now. */
  private turned(now: number): number {
    const wheel = this.wheel;
    if (!wheel) return 0;
    const e = easeOut(clamp01((now - wheel.start) / SPIN));
    return wheel.from + (wheel.to - wheel.from) * e;
  }

  // ---- The shelf ------------------------------------------------------------------------------------------

  private syncWays(frame: FairFrame, still: boolean) {
    const { ways } = frame;
    if (!ways) return;
    const { kit, skins, stall, desk } = this;
    const now = this.elapsed;
    const wanted: { key: string; cell: Cell; make: () => Object3D; flew: boolean }[] = [];
    let boards: ReturnType<typeof placeShelf>['boards'];
    let hand: Cell;
    if (ways.menu) {
      const menu = placeMenu(
        stall,
        ways.kit.parts.map((row) => row.length),
      );
      boards = menu.boards;
      hand = menu.hand;
      ways.kit.parts.flat().forEach((part, n) =>
        wanted.push({
          key: `menu-${part}`,
          cell: menu.cells[n],
          make: () => makePart(kit, skins, part),
          flew: false,
        }),
      );
    } else {
      const shelf = placeShelf(stall, ways.shelf.length, isRow(ways.kit));
      boards = shelf.boards;
      hand = shelf.hand;
      ways.shelf.forEach((combo, n) => {
        if (combo)
          wanted.push({
            key: `combo-${combo.join('-')}`,
            cell: shelf.cells[n],
            make: () => makeCombo(kit, skins, ways.kit, combo),
            flew: frame.kind === 'ways',
          });
        else if (ways.marked)
          wanted.push({
            key: `empty-${n}`,
            cell: shelf.cells[n],
            make: () => makeEmpty(kit),
            flew: false,
          });
      });
    }
    const boardKey = JSON.stringify(boards);
    if (boardKey !== this.boardKey || !this.boards.parent) {
      this.boardKey = boardKey;
      this.boards.clear();
      desk.add(this.boards);
      const left = Math.min(...boards.map(({ x, width }) => x - width / 2));
      const right = Math.max(...boards.map(({ x, width }) => x + width / 2));
      const low = Math.min(...boards.map(({ y }) => y));
      const wall = makeBoard(kit, right - left + 0.2, stall.top + 0.6 - low);
      this.put(wall, (left + right) / 2, (stall.top + 0.6 + low) / 2 - 0.16, 1, -0.62);
      this.boards.add(wall);
      for (const { x, y, width } of boards) {
        const board = makeShelfBoard(kit, width);
        board.position.set(x, y, 0);
        this.boards.add(board);
      }
    }
    const home = this.at(hand.x, hand.y, 0.35);
    const old = new Map(this.items.map((item) => [item.key, item]));
    let popped = 0;
    this.items = wanted.map(({ key, cell, make, flew }) => {
      const known = old.get(key);
      if (known) {
        old.delete(key);
        known.goal = cell;
        return known;
      }
      const object = make();
      desk.add(object);
      const calm = still || this.calm;
      // What a solved shelf shows all at once comes one after the other.
      const start = calm ? -9 : flew ? now : now + popped++ * 0.06;
      return { key, object, start, from: flew && !calm ? home : null, goal: cell };
    });
    for (const { object } of old.values()) object.removeFromParent();

    const held = ways.hand && !frame.solved ? `hand-${ways.hand.join('-')}` : '';
    if ((this.hand?.key ?? '') === held) return;
    const had = !!this.hand;
    this.hand?.object.removeFromParent();
    this.hand = undefined;
    if (!held) return;
    const object = makeCombo(kit, skins, ways.kit, ways.hand!);
    desk.add(object);
    this.hand = { key: held, object, start: still || !had ? -9 : now, from: null, goal: hand };
  }
  private readonly boards = new Group();
  private boardKey = '';

  // ---- Guests --------------------------------------------------------------------------------------------

  private syncGuests(frame: FairFrame, still: boolean) {
    const now = this.elapsed;
    const known = new Map(this.guests.map((guest) => [guest.key, guest]));
    this.guests = frame.guests.map(({ guest, has }, n) => {
      const key = `${n}-${guest}`;
      let model = known.get(key);
      if (model) known.delete(key);
      else {
        const root = new Group();
        const figure = makeGuest(this.kit, guest);
        const held = new Group();
        root.add(figure, held);
        this.crowd.add(root);
        model = {
          key,
          root,
          figure,
          held,
          has: 'question',
          size: 0,
          start: still ? -9 : now,
          gift: -9,
        };
        const spot = this.guestPlace(n);
        root.position.set(spot.x + (still ? 0 : 3), spot.y, spot.z);
        model.size = spot.size;
      }
      if (model.has !== has) {
        model.has = has;
        model.held.clear();
        model.gift = still ? -9 : now;
        if (has === 'balloon')
          model.held.add(makeBalloon(this.kit, BALLOON_COLORS[n % BALLOON_COLORS.length]));
        else if (has === 'lamp') {
          const light = new Mesh(this.kit.ball, this.flame.material);
          light.scale.set(0.06, 0.09, 0.06);
          light.position.y = -0.03;
          const lamp = makeLamp(this.kit);
          model.held.add(lamp, light);
        }
      }
      if (still) {
        const spot = this.guestPlace(n);
        model.root.position.set(spot.x, spot.y, spot.z);
        model.size = spot.size;
      }
      return model;
    });
    for (const { root } of known.values()) root.removeFromParent();
  }

  private guestPlace(n: number) {
    const frame = this.frame!;
    const now = n === frame.guests.length - 1;
    const { x, size } = guestSpot(this.stall, frame.kind, n, frame.places, now);
    const z = Z.guests + (now ? 0.35 : n * 0.02);
    const at = this.at(x, size * 0.72, z);
    return { x: at.x, y: at.y, z, size: size * 1.4 * this.depth(z) };
  }

  // ---- Particles ------------------------------------------------------------------------------------------

  private cheer(frame: FairFrame) {
    this.cheerAt = this.elapsed;
    if (this.calm) return;
    const guest = this.guests[this.guests.length - 1];
    const at = guest ? guest.root.position : this.rosa.root.position;
    const count = frame.finale ? 60 : 30;
    const spec = this.fx.spec;
    for (let n = 0; n < count; n++) {
      spec.reset();
      spec.shape = n % 3 ? ParticleShape.Disc : ParticleShape.Star;
      spec.life = 1.1 + (n % 5) * 0.12;
      spec.size = 0.13 + (n % 3) * 0.04;
      spec.fall = 4.4;
      spec.drag = 1.1;
      // Paper, not light: it keeps its colours over the bright awning.
      spec.cover = 1;
      spec.color.set(BALLOON_COLORS[n % BALLOON_COLORS.length]);
      const a = -0.25 + (1.5 * (n % 15)) / 14;
      const speed = 2.6 + (n % 4) * 0.55;
      const side = Math.cos(a * 2.05 + 0.25);
      // From both sides of the guest, so the burst never sits on the face as one bright spot.
      const from = Math.sign(side || 1) * (0.35 + (n % 5) * 0.12);
      this.fx.emit(at.x + from, at.y + (n % 7) * 0.09, at.z, side * speed, 2.6 + (n % 6) * 0.55, 0);
    }
    if (frame.finale) this.burstIn = 0.2;
  }
  private smoke() {
    if (this.calm) return;
    const { x, y, z } = this.lantern.position;
    for (let n = 0; n < 9; n++) {
      const spec = this.fx.spec.reset();
      spec.shape = ParticleShape.Smoke;
      spec.life = 1.3;
      spec.size = 0.22;
      spec.grow = 1.4;
      spec.alpha = 0.5;
      spec.cover = 0.6;
      spec.delay = n * 0.05;
      spec.color.set('#cfc6e6');
      this.fx.emit(x, y + 0.15, z + 0.1, (n % 3) * 0.08 - 0.08, 0.5 + n * 0.03, 0);
    }
  }
  private firework() {
    const { stall } = this;
    const x = (Math.random() - 0.5) * stall.shown.width * 0.7;
    const at = this.at(x, stall.top - 0.7 - Math.random() * 0.7, -9);
    const tone = BALLOON_COLORS[Math.floor(Math.random() * BALLOON_COLORS.length)];
    for (let n = 0; n < 26; n++) {
      const spec = this.fx.spec.reset();
      spec.shape = n % 2 ? ParticleShape.Sparkle : ParticleShape.Glow;
      spec.life = 0.9 + (n % 3) * 0.15;
      spec.size = 0.3;
      spec.drag = 2.2;
      spec.fall = 1.2;
      spec.color.set(tone);
      const a = (n / 26) * TAU;
      const speed = 3.4 + (n % 3) * 0.9;
      this.fx.emit(at.x, at.y, at.z, Math.cos(a) * speed, Math.sin(a) * speed, 0);
    }
  }

  // ---- Every frame ------------------------------------------------------------------------------------------

  protected update(dt: number, t: number) {
    const frame = this.frame;
    const calm = this.calm;
    for (const ride of this.rides.values()) ride.update(dt, t, calm);
    this.fx.update(dt);
    if (!frame) return;

    // Rosa: arms up for a served guest, head to one side after a slip.
    const { rosa, rosaAt, rosaGoal } = this;
    const pace = calm ? 60 : 7;
    rosaAt.x = approach(rosaAt.x, rosaGoal.x, pace, dt);
    rosaAt.y = approach(rosaAt.y, rosaGoal.y, pace, dt);
    rosaAt.size = approach(rosaAt.size, rosaGoal.size, pace, dt);
    const cheering = frame.mood === 'happy';
    this.lights.update(frame, dt, t, calm);
    this.bigWheel.update(frame, dt, t, calm);
    this.nightfall();
    // The lights pop: everybody jumps, and looks up at the dark string.
    const shock = calm ? 0 : clamp01(1 - (t - this.lights.outAt) / 1.3);
    this.gaze = approach(this.gaze, frame.gone ? 1 : 0, calm ? 60 : 5, dt);
    this.arms = approach(this.arms, cheering ? 1 : shock > 0.2 ? 0.8 : 0, shock ? 16 : 9, dt);
    this.tip = approach(this.tip, frame.mood === 'oops' ? 1 : 0, 9, dt);
    const age = t - this.cheerAt;
    const hop =
      calm || !cheering || age > 1.3
        ? this.startle(t) * 0.12
        : Math.abs(Math.sin(age * 7.3)) * (1.3 - age) * 0.14;
    rosa.root.position.set(rosaAt.x, rosaAt.y + hop * rosaAt.size, Z.rosa);
    rosa.root.scale.setScalar(rosaAt.size);
    rosa.pose(this.arms, calm ? 0 : Math.sin(t * 9) * this.arms, !calm && t % 3.7 > 3.58);
    rosa.head.rotation.set(
      this.arms * -0.12 - this.gaze * 0.2,
      calm ? 0 : Math.sin(t * 0.7) * 0.16 * (1 - this.tip),
      this.tip * 0.24 + (calm ? 0 : Math.sin(t * 1.3) * 0.025),
    );

    this.moveBags(dt, t, calm);
    this.moveWheel(t);
    for (const model of this.dice) {
      const k = clamp01((t - model.start) / ROLL);
      model.die.quaternion.slerpQuaternions(model.from, model.to, smooth(k));
      const jump = k < 1 ? Math.sin(k * Math.PI) * 0.35 : 0;
      model.root.position.y = model.y + jump + this.drop(t) * 1.6;
    }
    this.moveChart(t, dt);
    this.moveFlights(t);
    this.moveItems(t, dt, calm);
    this.moveGuests(dt, t, calm);

    const light = frame.gone ? 0 : 0.35 + 0.65 * (frame.timer ?? 1);
    this.flameSize = approach(this.flameSize, light, 8, dt);
    const flicker = calm ? 1 : 1 + Math.sin(t * 13) * 0.05 + Math.sin(t * 7.7) * 0.05;
    const size = this.flameSize * flicker;
    this.flame.scale.set(0.065 * size + 0.0001, 0.115 * size + 0.0001, 0.065 * size + 0.0001);
    this.glow.scale.setScalar(0.4 + 1.2 * size);
    this.glow.material.opacity = 0.75 * this.flameSize;
    this.lantern.rotation.z = calm ? 0 : Math.sin(t * 1.1) * 0.05;

    if (frame.finale && !calm) {
      // The big wish: golden sparks rise round the guest.
      this.sparkleIn -= dt;
      const guest = this.guests[this.guests.length - 1];
      if (this.sparkleIn <= 0 && guest && !frame.solved) {
        this.sparkleIn = 0.16;
        const spec = this.fx.spec.reset();
        spec.shape = ParticleShape.Sparkle;
        spec.life = 1.2;
        spec.size = 0.2;
        spec.twinkle = 1;
        spec.color.set('#ffdf7a');
        const { x, y, z } = guest.root.position;
        this.fx.emit(x + (Math.random() - 0.5) * 1.6, y - 0.4, z - 0.3, 0, 0.9, 0);
      }
      if (frame.solved && age < 4.5) {
        this.burstIn -= dt;
        if (this.burstIn <= 0) {
          this.burstIn = 0.42;
          this.firework();
        }
      }
    }
  }

  private gaze = 0;
  /** The jump of fright when the last bulb pops, 0 to 1. */
  private startle(t: number): number {
    const age = t - this.lights.outAt;
    return this.calm || age < 0 || age > 0.8
      ? 0
      : Math.abs(Math.sin((age / 0.4) * Math.PI)) * (1 - age / 0.8);
  }
  /** Evening light: cooler and lower, but always enough to tell the balls apart. */
  private nightfall() {
    const { dusk } = this.lights;
    this.sun.color.copy(DAY).lerp(NIGHT, dusk);
    this.sun.intensity = 2.3 - dusk * 0.95;
    this.fill.intensity = 0.75 - dusk * 0.1;
    this.scene.environmentIntensity = 0.42 - dusk * 0.14;
  }

  /** How high over the counter this turn's things still are while they are put down, 1 to 0. */
  private drop(t: number): number {
    const k = clamp01((t - this.since) / 0.4);
    return this.calm ? 0 : 1 - easeOutBack(k);
  }

  private moveBags(dt: number, t: number, calm: boolean) {
    const drop = this.drop(t);
    this.bags.forEach((bag, n) => {
      const tug = t - bag.tug < 0.26 ? Math.sin(((t - bag.tug) / 0.26) * Math.PI) : 0;
      const wobble = calm ? 0 : shake(t, this.slipAt, 0.5, 0.05);
      const squash = 1 + tug * 0.045 + (calm ? 0 : Math.sin(t * 1.6 + n * 2) * 0.006);
      bag.root.position.set(bag.at.x, bag.at.y + drop * 1.8 + (squash - 1) * bag.size, bag.at.z);
      bag.root.scale.set(bag.size / Math.sqrt(squash), bag.size * squash, bag.size);
      bag.root.rotation.z = wobble;
      for (const ball of bag.balls) {
        ball.age += dt;
        const { position } = ball.mesh;
        if (calm) position.copy(ball.goal);
        else if (ball.age < 0.34) {
          // It falls in through the neck, then rolls to its place.
          const k = ball.age / 0.34;
          position.set(ball.goal.x * k * k, 1.5 + (ball.goal.y - 1.5) * k * k, ball.goal.z * k);
        } else {
          position.x = approach(position.x, ball.goal.x, 12, dt);
          position.y = approach(position.y, ball.goal.y, 12, dt);
          position.z = approach(position.z, ball.goal.z, 12, dt);
        }
      }
    });
  }

  private moveWheel(t: number) {
    const wheel = this.wheel;
    if (!wheel) return;
    wheel.spin.rotation.z = -this.turned(t) + (this.calm ? 0 : shake(t, this.slipAt, 0.5, 0.05));
    const running = clamp01(1 - (t - wheel.start) / SPIN);
    // The pointer ticks over the pegs while the wheel turns.
    wheel.pointer.rotation.z = running > 0 && running < 1 ? Math.sin(t * 70) * 0.22 * running : 0;
  }

  private moveChart(t: number, dt: number) {
    const chart = this.chart;
    const frame = this.frame;
    if (!chart || !frame?.tally) return;
    const goal = chart.high / barRoom(frame.tally.bars.map((bar) => bar.count));
    chart.chip = this.calm ? goal : approach(chart.chip, goal, 10, dt);
    const rise = this.calm ? 1 : easeOutBack(clamp01((t - chart.start) / 0.35));
    chart.root.scale.set(1, Math.max(0.001, rise), 1);
    chart.root.position.y = this.stall.counter * (1 - rise);
    const wide = this.wide * 0.84;
    for (const { chips, x, births } of chart.bars) {
      births.forEach((birth, n) => {
        const k = clamp01((t - birth) / 0.16);
        const size = t < birth ? 0 : 0.6 + 0.4 * easeOutBack(k);
        this.matrix.makeScale(wide * size, chart.chip * size, wide * 0.62 * size);
        this.matrix.setPosition(x, chart.floor + (n + 0.5) * chart.chip + (1 - k) * 0.14, 0);
        chips.setMatrixAt(n, this.matrix);
      });
      chips.instanceMatrix.needsUpdate = true;
    }
  }

  private moveFlights(t: number) {
    this.flights = this.flights.filter(({ mesh, from, to, size, start, back }) => {
      const k = (t - start) / FLIGHT;
      if (k >= 1) {
        mesh.removeFromParent();
        return false;
      }
      mesh.position.lerpVectors(from, to, back ? 0 : k);
      mesh.position.y += Math.sin(k * Math.PI) * (back ? 0.75 : 0.55);
      mesh.rotation.set(0, 0, (back ? 0.6 : -2.2) * (1 - k));
      mesh.scale.setScalar(size * (back ? 1 : 1 - 0.35 * k * k));
      return true;
    });
  }

  private moveItems(t: number, dt: number, calm: boolean) {
    const ways = this.frame?.ways;
    this.items.forEach((item, n) => {
      const { object, start, from, goal } = item;
      const age = t - start;
      const at = this.spot.set(goal.x, goal.y, 0.06);
      let size = goal.size;
      if (from && age < SHELVE_SECONDS) {
        const k = smooth(age / SHELVE_SECONDS);
        at.lerpVectors(from, at.clone(), k);
        at.y += Math.sin(k * Math.PI) * 0.9;
        at.z += Math.sin(k * Math.PI) * 0.8;
        object.position.copy(at);
      } else if (age < 0.6) {
        size *= Math.max(0.001, age < 0 ? 0 : easeOutBack(age / 0.35));
        object.position.copy(at);
      } else {
        const pace = calm ? 60 : 9;
        object.position.x = approach(object.position.x, at.x, pace, dt);
        object.position.y = approach(object.position.y, at.y, pace, dt);
        object.position.z = approach(object.position.z, at.z, pace, dt);
      }
      object.scale.setScalar(size);
      const twin = ways && !ways.menu && ways.twin === n;
      object.rotation.z = twin && !calm ? Math.sin(t * 11) * 0.12 : 0;
      if (twin) object.scale.multiplyScalar(1.08);
      object.rotation.y = calm ? 0 : Math.sin(t * 0.9 + n) * 0.16;
    });
    if (!this.hand) return;
    const { object, goal, start } = this.hand;
    const pop = calm ? 1 : 0.86 + 0.14 * easeOutBack(clamp01((t - start) / 0.3));
    this.put(object, goal.x, goal.y + (calm ? 0 : Math.sin(t * 1.8) * 0.03), goal.size * pop, 0.35);
    object.rotation.set(0, calm ? 0 : Math.sin(t * 1.1) * 0.25, shake(t, this.slipAt, 0.5, 0.16));
  }

  private moveGuests(dt: number, t: number, calm: boolean) {
    const last = this.guests.length - 1;
    this.guests.forEach((guest, n) => {
      const goal = this.guestPlace(n);
      const { root, figure, held } = guest;
      const pace = calm ? 60 : 6;
      const before = root.position.x;
      root.position.x = approach(before, goal.x, pace, dt);
      root.position.z = goal.z;
      guest.size = approach(guest.size, goal.size, pace, dt);
      root.scale.setScalar(guest.size);
      const walking = Math.min(1, Math.abs(goal.x - root.position.x) * 2);
      const age = t - this.cheerAt;
      const joy = n === last && this.frame?.solved && age < 1.6 ? 1.6 - age : 0;
      const hop = calm
        ? 0
        : Math.abs(Math.sin(t * 9)) * 0.12 * walking +
          Math.abs(Math.sin(age * 8)) * joy * 0.2 +
          this.startle(t - n * 0.05) * 0.2;
      root.position.y = goal.y + hop * guest.size;
      const slip = n === last && !calm ? shake(t, this.slipAt, 0.6, 0.12) : 0;
      figure.rotation.set(
        (n === last && this.frame?.mood === 'wait' ? -0.1 : 0) - this.gaze * 0.22,
        slip * 2 + (calm ? 0 : Math.sin(t * 0.8 + n * 1.7) * 0.14),
        calm ? 0 : Math.sin(t * 1.4 + n) * 0.035,
      );
      if (!held.children.length) return;
      const pop = calm ? 1 : easeOutBack(clamp01((t - guest.gift) / 0.4));
      const balloon = guest.has === 'balloon';
      held.position.set(
        balloon ? 0.38 : 0.4,
        balloon ? 0.5 + (pop - 1) * 0.3 : 0.02,
        balloon ? -0.05 : 0.16,
      );
      held.scale.setScalar(Math.max(0.001, pop) * (balloon ? 0.8 : 0.72));
      held.rotation.z = calm ? 0 : Math.sin(t * 1.2 + n * 2) * 0.09;
    });
  }

  override dispose() {
    this.clearChart();
    this.lights.dispose();
    this.bigWheel.dispose();
    this.scene.environment?.dispose();
    super.dispose();
    for (const ride of this.rides.values()) ride.dispose();
    this.halo.map?.dispose();
    this.halo.dispose();
    this.glass.dispose();
    this.milk.dispose();
    this.tubeGlass.dispose();
    this.lampLight.dispose();
    this.skins.dispose();
    this.kit.dispose();
  }
}
