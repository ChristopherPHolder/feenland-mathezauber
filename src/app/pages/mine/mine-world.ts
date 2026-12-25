import {
  Color,
  DoubleSide,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  PointLight,
  Quaternion,
  Vector3,
} from 'three';
import { TextLabel } from '../../shared/three/labels';
import {
  approach,
  clamp01,
  easeOut,
  easeOutBack,
  EventCounter,
  impactSquash,
  shake,
  smooth,
  squashStretch,
} from '../../shared/three/motion';
import { ParticleBurst } from '../../shared/three/particles';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { MineDark } from './mine-dark';
import type { MineFrame } from './mine-frame';
import { SHELVES, type Piles, type Place } from './mine-math';
import { type TreasureKind } from './mine-levels';
import { Cart, CART, MineKit, Moss, treasureModel } from './mine-models';

const DEG = Math.PI / 180;
/** Height of the treasure that rises over a sent cart. */
const TREASURE_Y = CART.height + 1.0;
/** How far a sent cart rolls off to the right before the next one comes in. */
const ROLL_OFF = 10;
const PLACES: readonly Place[] = [0, 1, 2, 3];
/** Where the mother lode's crystals break out: a cart's half width times x, plus dx; y; z; size. */
const LODE_SPOTS = [
  [-1, -0.3, 0, 0.62, 0.85],
  [-0.5, 0, 1.2, -2.1, 1.25],
  [-0.05, 0, 0.95, -2.05, 1.5],
  [0.38, 0, 1.3, -2.1, 1.2],
  [0.7, 0, 0.85, -1.95, 1.1],
  [1, 0.36, 0, 0.1, 0.95],
] as const;
/** Where eyes look out of the dark, as shares of the screen: left, right and along the top. */
const EYES = [
  [-0.9, 0.28],
  [0.88, 0.42],
  [-0.55, 0.86],
  [0.62, 0.84],
  [-0.92, -0.35],
  [0.93, -0.2],
  [0.1, 0.9],
  [-0.84, 0.7],
  [0.9, 0.78],
] as const;
/** The lantern's cave light, and the light of the crystals alone. */
const LANTERN_FILL = new Color('#b9a6e8');
const LANTERN_SUN = new Color('#d8d0ff');
const CRYSTAL_FILL = new Color('#8f8cff');
const CRYSTAL_SUN = new Color('#8fc4ff');
/** The bins only ever hold gems, bars and blocks: the giant crystal is always fused. */
const BIN_PLACES: readonly Place[] = [0, 1, 2];
/** Space between the rounding shelves, centre to centre. */
const SHELF_GAP = 1.12;
/** Where shelf `index` of `count` stands, from the cart's spot. */
const shelfX = (index: number, count: number) => (index - (count - 1) / 2) * SHELF_GAP;

/** A pile item on its way somewhere: an arc from one point to another, then it rests. */
interface Flight {
  readonly mesh: Object3D;
  readonly from: Vector3;
  readonly to: Vector3;
  readonly start: number;
  readonly duration: number;
  /** How high the arc rises above the straight line. */
  readonly arc: number;
  readonly grow?: boolean;
  /** The mesh shrinks away and is removed when it lands. */
  readonly vanish?: boolean;
  /** A shake that grows before it lands (a bar about to crack), in units. */
  readonly shake?: number;
  /** It lands with a squash and a bounce. */
  readonly land?: boolean;
}

interface Spark {
  readonly mesh: Mesh;
  readonly velocity: Vector3;
  born: number;
  life: number;
}

/** One pile's meshes, in order, and its own material so it can shimmer alone. */
interface Pile {
  readonly meshes: Object3D[];
  readonly material: MeshStandardMaterial;
}

/** The second cart's track while adding on a narrow board: right behind the main cart. */
const BACK_Z = -1.75;
const BACK_SCALE = 0.8;

/**
 * Where things stand for the cart layouts: Moss, the second cart and the main cart. A wide
 * board puts the second cart beside the main one; a narrow board (an upright phone, an iPad)
 * puts it on a track behind, like the second line of a written sum, so the main cart can
 * fill the width.
 */
function layoutFor(places: 2 | 3 | 4, adding: boolean, narrow: boolean) {
  if (adding && !narrow)
    return places === 4
      ? { moss: -4.75, other: -2.15, otherZ: 0, main: 1.75, otherScale: 0.6 }
      : places === 3
        ? { moss: -4.05, other: -1.75, otherZ: 0, main: 1.45, otherScale: 0.66 }
        : { moss: -3.2, other: -1.35, otherZ: 0, main: 1.25, otherScale: 0.7 };
  const main = places === 2 ? 0.5 : 0.55;
  return {
    moss: places === 4 ? -3.25 : places === 3 ? -2.75 : -2.2,
    other: adding ? main : -6,
    otherZ: adding ? BACK_Z : 0,
    main,
    otherScale: adding ? BACK_SCALE : 0.7,
  };
}

/**
 * The Gem Mine in 3D: a lantern-lit cave of low-poly rock with crystal veins, timber props and
 * rails. The cart in front holds the order's piles (blocks, bars and gems, like digits); the
 * three bins behind it are where built piles come from; a second cart pours in while adding;
 * Moss the mole stands by with his sack for paying; shelves appear for rounding.
 *
 * Every move is the child's: the world only plays what the frame's counters say happened.
 * Ten gems converge and snap into a bar with a burst on a fuse, a bar shakes and bursts into
 * ten gems on a crack, paid gems fly into Moss's sack, and a sent cart rolls off while the
 * order's treasure rises. Under calm motion every move lands at once and nothing idles.
 */
export class MineWorld extends Stage implements StateWorld<MineFrame> {
  private readonly kit = new MineKit();
  private readonly moss: Moss;
  private readonly lantern = new Group();
  private readonly lanternLight = new PointLight('#ffb35c', 14, 14, 1.4);
  private readonly flame: Mesh;
  private readonly crystals: Mesh[] = [];
  private readonly crystalMaterials: MeshStandardMaterial[] = [];
  /** The mother lode's golden crystals: they break out of the rock behind the cart. */
  private readonly lodeClusters: Group[] = [];
  private readonly lodeMaterial: MeshStandardMaterial;
  private lodeAt = -1;
  private readonly bins = new Group();
  private readonly binGroups: Group[] = [];
  private readonly shelves = new Group();
  private readonly shelfLabels: TextLabel[] = [];
  private readonly shelfPlanks: Group[] = [];
  private readonly roomShelf = new Group();
  private roomItems?: InstancedMesh;
  private readonly sack = new Group();
  private main!: Cart;
  private other!: Cart;
  private mainPiles: Pile[] = [];
  private otherPiles: Pile[] = [];
  private readonly digitLabels: { label: TextLabel; mesh: Mesh }[] = [];
  private readonly otherLabels: { label: TextLabel; mesh: Mesh }[] = [];
  private readonly flights: Flight[] = [];
  private readonly sparks: Spark[] = [];
  private readonly sparkPool: Mesh[] = [];
  private readonly landings: { mesh: Object3D; at: number }[] = [];
  /** Glow bursts waiting for their moment (the snap of a fuse, the split of a crack). */
  private readonly glowBursts: { at: number; world: Vector3; color: string; count: number }[] = [];
  /** The light that flashes where ten fuse or a bar cracks. */
  private readonly flashLight = new PointLight('#ffffff', 0, 4, 1.5);
  private flash = { at: -10, power: 1 };
  private readonly glow = new ParticleBurst({ glow: true, size: 0.16, gravity: -1.5, drag: 2 });
  /** The camera's lean toward a regroup, and the jolt of a crack. */
  private lean = { at: -10, target: new Vector3(), amount: 0, shake: 0 };
  private readonly treasures = new Map<TreasureKind, Group>();
  private treasure?: Group;
  private treasureAt = -1;
  private frame?: MineFrame;
  private spots = layoutFor(2, false, false);
  /**
   * The main cart's ride, as an offset from its spot: in from the left at the start, off to
   * the right when sent. The second cart rides in on its own.
   */
  private ride = { from: 0, to: 0, start: -1, duration: 1 };
  private otherRide = { from: 0, to: 0, start: -1, duration: 1 };
  /** How far each flap of the cloth is lifted, 0 down to 1 up. */
  private readonly lifts = [1, 1, 1, 1];
  /** How far the whole cloth has flown off, once the sum is done. */
  private clothAway = 1;
  private bumpAt = -10;
  private slipAt = -10;
  private cheerAt = -10;
  private outAt = -10;
  /** When the lantern was lit again after going out. */
  private flareAt = -10;
  private readonly dark = new MineDark();
  /** The blue light of the crystals over the cart, once the lantern is out. */
  private readonly crystalLight = new PointLight('#7fd8ff', 0, 9, 1.2);
  /** How far the cave has gone blue: 0 lantern light to 1 crystal light. */
  private blue = 0;
  /** How much the lantern's light has shrunk, 0 to 1. */
  private gone = 0;
  private burstAt = -10;
  private lodeSparkle = 0;
  private readonly probe = new Vector3();
  private readonly cameraBase = new Vector3();
  private readonly counters = {
    taps: new EventCounter(),
    fuses: new EventCounter(),
    cracks: new EventCounter(),
    pours: new EventCounter(),
    pays: new EventCounter(),
    sends: new EventCounter(),
    bumps: new EventCounter(),
    slips: new EventCounter(),
    outs: new EventCounter(),
  };

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { fov: 36, background: '#231a31', shadows: true });
    this.fill.color = LANTERN_FILL.clone();
    this.fill.intensity = 0.95;
    this.sun.color = LANTERN_SUN.clone();
    this.sun.intensity = 1.5;
    this.sun.position.set(-3, 9, 7);
    this.sun.shadow.camera.left = -7;
    this.sun.shadow.camera.right = 7;
    this.sun.shadow.camera.top = 6;
    this.sun.shadow.camera.bottom = -3;
    this.buildCave();
    this.moss = new Moss(this.kit);
    this.moss.root.scale.setScalar(0.92);
    this.moss.root.traverse((object) => (object.castShadow = true));
    this.scene.add(this.moss.root);
    this.lodeMaterial = this.buildLode();
    this.buildSack();
    this.flame = this.buildLantern();
    this.buildBins();
    this.buildShelves();
    this.buildRoomShelf();
    for (let i = 0; i < 70; i++) {
      const mesh = new Mesh(
        this.kit.sparkle,
        new MeshBasicMaterial({ color: '#fff4c2', transparent: true }),
      );
      mesh.visible = false;
      this.sparkPool.push(mesh);
      this.scene.add(mesh);
    }
    this.scene.add(this.flashLight, this.glow, this.dark, this.crystalLight);
    this.makeCarts(2);
  }

  setState(frame: MineFrame) {
    const prev = this.frame;
    this.frame = frame;
    if ((prev?.time === undefined || prev.time === null) !== (frame.time === null))
      this.frameCamera();
    if (prev?.time === 0 && prev.phase !== 'sent' && frame.phase === 'sent')
      this.flareAt = this.elapsed;
    const take = Object.fromEntries(
      Object.entries(this.counters).map(([key, counter]) => [
        key,
        counter.take(frame[key as keyof MineWorld['counters']]),
      ]),
    ) as Record<keyof MineWorld['counters'], number>;
    if (
      !prev ||
      frame.order !== prev.order ||
      frame.places !== prev.places ||
      frame.kind !== prev.kind ||
      (prev.phase === 'complete') !== (frame.phase === 'complete')
    ) {
      this.startOrder(frame, !!prev && frame.phase !== 'complete');
      // The finish shows the shift's last treasure over the cart, Moss waving beside it.
      if (frame.phase === 'complete') this.showTreasure(frame.treasure, frame.royal, true);
      this.syncDecor(frame);
      return;
    }
    const t = this.elapsed;
    // Under the cloth nothing flies: the piles are simply right when the child looks.
    if (frame.covered || prev.covered) {
      this.syncPiles(this.mainPiles, frame.cart, this.main, false);
      if (frame.other) this.syncPiles(this.otherPiles, frame.other, this.other, false);
    } else if (take.fuses) this.playFuse(frame.lastPlace);
    else if (take.cracks) this.playCrack(frame.lastPlace);
    else if (take.pours) this.playPour(frame.lastPlace);
    else if (take.pays) this.playPay(frame.lastPlace, frame.cart[frame.lastPlace]);
    // Numbers in a line: the cart shows the number tapped, all at once.
    this.syncPiles(this.mainPiles, frame.cart, this.main, frame.kind !== 'line');
    if (frame.other) this.syncPiles(this.otherPiles, frame.other, this.other, false);
    // Poured empty, the second cart rolls away: only the full one is left to count.
    if (prev.other?.some((count) => count > 0) && frame.other?.every((count) => count === 0))
      this.otherRide = { from: 0, to: -ROLL_OFF, start: t + 0.75, duration: 1.2 };
    if (take.sends) this.playSend(frame);
    if (take.bumps) this.bumpAt = t;
    if (take.slips) this.slipAt = t;
    if (take.outs) {
      this.outAt = t;
      if (!this.calm) {
        this.dark.fly(t);
        // The wick puffs out.
        this.lantern.getWorldPosition(this.probe);
        this.glow.burst(this.probe, '#ffb35c', 10, { speed: 1.2, life: 0.5 });
      }
    }
    this.syncDecor(frame);
  }

  // Building the cave

  private buildCave() {
    const kit = this.kit;
    const rock = kit.mat('#4a3a55', { flatShading: true, roughness: 1 });
    const rockDark = kit.mat('#352a40', { flatShading: true, roughness: 1 });
    const floor = kit.mat('#5a4030', { roughness: 1 });
    const ground = kit.block(floor, 40, 0.2, 14, 0, -0.1, -2);
    ground.receiveShadow = true;
    this.scene.add(ground);
    // A wall of big low-poly boulders behind, and a lumpy ceiling above.
    const stones: [number, number, number, number, boolean][] = [];
    for (let i = -7; i <= 7; i++) {
      stones.push([
        i * 1.3,
        0.6 + Math.abs(Math.sin(i * 1.7)) * 0.8,
        -3.4 - (i % 2) * 0.3,
        1.5 + (i % 3) * 0.25,
        i % 2 === 0,
      ]);
      stones.push([
        i * 1.3 + 0.6,
        2.6 + Math.abs(Math.cos(i * 1.3)) * 0.6,
        -3.6,
        1.4 + (i % 2) * 0.3,
        i % 2 !== 0,
      ]);
      stones.push([i * 1.3 + 0.2, 4.6, -2.6 - (i % 2) * 0.4, 1.5, true]);
    }
    for (const [x, y, z, s, dark] of stones) {
      const stone = new Mesh(kit.rock, dark ? rockDark : rock);
      stone.scale.set(s, s * 0.9, s * 0.8);
      stone.position.set(x, y, z);
      stone.rotation.set(x * 0.7, y * 1.3, 0.3);
      stone.receiveShadow = true;
      this.scene.add(stone);
    }
    // Stalactites.
    for (const [x, z, h] of [
      [-3.4, -1.6, 0.7],
      [-1.2, -2.0, 0.5],
      [0.9, -1.4, 0.8],
      [2.6, -2.1, 0.55],
      [4.1, -1.5, 0.65],
    ]) {
      const drip = new Mesh(kit.cone, rockDark);
      drip.scale.set(0.16, h, 0.16);
      drip.rotation.x = Math.PI;
      drip.position.set(x, 3.75 - h / 2, z);
      this.scene.add(drip);
    }
    // Crystal veins: clusters of glowing points on the walls.
    const tints = ['#b18cff', '#4fd6dc', '#ff7fb0', '#b18cff', '#4fd6dc'];
    const spots: [number, number, number, number][] = [
      [-4.6, 1.4, -2.2, -0.4],
      [-3.0, 2.7, -2.5, 0.3],
      [-1.4, 3.1, -2.2, -0.2],
      [0.4, 2.6, -2.6, 0.5],
      [2.0, 3.2, -2.3, -0.5],
      [3.4, 1.6, -2.4, 0.2],
      [4.8, 2.6, -2.1, -0.3],
      [5.6, 0.9, -1.8, 0.4],
      [-5.8, 2.4, -1.8, 0.1],
      [-2.2, 1.1, -2.6, 0.6],
    ];
    spots.forEach(([x, y, z, tilt], index) => {
      const tint = tints[index % tints.length];
      const material = new MeshStandardMaterial({
        color: tint,
        emissive: tint,
        emissiveIntensity: 0.7,
        roughness: 0.2,
        flatShading: true,
        transparent: true,
        opacity: 0.92,
      });
      this.crystalMaterials.push(material);
      const cluster = new Group();
      for (const [dx, dy, s, lean] of [
        [0, 0, 1, 0],
        [0.14, -0.05, 0.7, 0.5],
        [-0.13, -0.06, 0.6, -0.5],
      ]) {
        const shard = new Mesh(kit.sparkle, material);
        shard.scale.set(0.09 * s, 0.28 * s, 0.09 * s);
        shard.position.set(dx, dy + 0.1 * s, 0);
        shard.rotation.z = lean;
        cluster.add(shard);
        this.crystals.push(shard);
      }
      cluster.position.set(x, y, z);
      cluster.rotation.z = tilt;
      this.scene.add(cluster);
    });
    // Timber props of the mine gallery.
    const timber = kit.mat('#7a4e2c', { roughness: 0.9 });
    for (const x of [-5.4, 5.6]) {
      const post = kit.block(timber, 0.26, 3.8, 0.26, x, 1.9, -1.4);
      post.castShadow = true;
      this.scene.add(post);
    }
    this.scene.add(kit.block(timber, 11.6, 0.26, 0.3, 0.1, 3.7, -1.4));
    // Rails and ties.
    const steel = kit.mat('#9aa3ad', { metalness: 0.7, roughness: 0.35 });
    const tie = kit.mat('#5e3b22', { roughness: 0.95 });
    // The front track, and the back track the second cart rides on while adding.
    const tracks = [
      { z: 0, half: CART.depth / 2 + 0.02 },
      { z: BACK_Z, half: (CART.depth * BACK_SCALE) / 2 + 0.02 },
    ];
    for (const track of tracks)
      for (const z of [track.z + track.half, track.z - track.half]) {
        const rail = kit.block(steel, 40, 0.06, 0.07, 0, 0.03, z);
        rail.receiveShadow = true;
        this.scene.add(rail);
      }
    const ties = new InstancedMesh(kit.box, tie, 80);
    const matrix = new Matrix4();
    for (let i = 0; i < 80; i++) {
      const track = tracks[i % 2];
      matrix
        .makeScale(0.22, 0.05, track.half * 2 + 0.46)
        .setPosition(-20 + Math.floor(i / 2), 0.0, track.z);
      ties.setMatrixAt(i, matrix);
    }
    ties.receiveShadow = true;
    this.scene.add(ties);
  }

  /** Golden crystals in the rock, waiting for the mother lode. */
  private buildLode() {
    const material = new MeshStandardMaterial({
      color: '#ffcf40',
      emissive: '#ff9d1e',
      emissiveIntensity: 1,
      roughness: 0.2,
      flatShading: true,
    });
    for (let i = 0; i < LODE_SPOTS.length; i++) {
      const cluster = new Group();
      for (const [dx, h, lean] of [
        [0, 1, 0],
        [0.13, 0.7, -0.4],
        [-0.13, 0.62, 0.45],
        [0.03, 0.5, 0.1],
      ]) {
        const shard = new Mesh(this.kit.sparkle, material);
        shard.scale.set(0.1 * h, 0.42 * h, 0.1 * h);
        shard.position.set(dx, 0.2 * h, dx === 0.03 ? 0.12 : 0);
        shard.rotation.z = lean;
        cluster.add(shard);
      }
      cluster.rotation.y = i * 1.3;
      cluster.visible = false;
      this.lodeClusters.push(cluster);
      this.scene.add(cluster);
    }
    return material;
  }

  private buildSack() {
    const sack = this.kit.mat('#c79a5c', { roughness: 1 });
    const string = this.kit.mat('#7a4e2c');
    this.sack.add(
      this.kit.blob(sack, 0.32, 0.3, 0.3, 0, 0.3, 0),
      this.kit.blob(sack, 0.14, 0.12, 0.14, 0, 0.62, 0),
      this.kit.blob(string, 0.12, 0.03, 0.12, 0, 0.56, 0),
    );
    this.sack.traverse((object) => (object.castShadow = true));
    this.scene.add(this.sack);
  }

  private buildLantern(): Mesh {
    const kit = this.kit;
    const iron = kit.mat('#3b3f48', { metalness: 0.6, roughness: 0.4 });
    const brass = kit.mat('#c9a24a', { metalness: 0.7, roughness: 0.35 });
    const glass = kit.mat('#fff4c2', { transparent: true, opacity: 0.35, roughness: 0.1 });
    const flame = new Mesh(
      kit.ball,
      new MeshStandardMaterial({ color: '#ffb43d', emissive: '#ff9a2e', emissiveIntensity: 2 }),
    );
    flame.scale.set(0.07, 0.13, 0.07);
    flame.position.y = -0.02;
    this.lantern.add(
      kit.rod(iron, new Vector3(0, 0.3, 0), new Vector3(0, 1.4, 0), 0.015),
      kit.block(brass, 0.32, 0.05, 0.32, 0, 0.22, 0),
      kit.block(brass, 0.32, 0.05, 0.32, 0, -0.22, 0),
      kit.blob(glass, 0.15, 0.2, 0.15),
      flame,
    );
    for (const [x, z] of [
      [0.14, 0.14],
      [-0.14, 0.14],
      [0.14, -0.14],
      [-0.14, -0.14],
    ])
      this.lantern.add(kit.block(iron, 0.025, 0.44, 0.025, x, 0, z));
    this.lanternLight.castShadow = false;
    this.lantern.add(this.lanternLight);
    this.scene.add(this.lantern);
    return flame;
  }

  /** The three bins behind the cart, heaped with gems, bars and blocks. */
  private buildBins() {
    const kit = this.kit;
    const wood = kit.mat('#7a4e2c', { roughness: 0.9 });
    const dark = kit.mat('#5e3b22', { roughness: 0.95 });
    const ledge = kit.block(dark, 1, 0.12, 1.1, 0, 0.62, 0);
    ledge.name = 'ledge';
    this.bins.add(ledge);
    for (const place of BIN_PLACES) {
      const bin = new Group();
      bin.add(
        kit.block(wood, 0.86, 0.08, 0.66, 0, 0.04, 0),
        kit.block(wood, 0.9, 0.4, 0.06, 0, 0.2, 0.32),
        kit.block(wood, 0.9, 0.48, 0.06, 0, 0.24, -0.32),
        kit.block(wood, 0.06, 0.44, 0.66, 0.43, 0.22, 0),
        kit.block(wood, 0.06, 0.44, 0.66, -0.43, 0.22, 0),
      );
      const material = this.kit.pileMaterial(place);
      const geometry = this.kit.itemGeometry(place);
      const count = place === 2 ? 4 : 12;
      const heap = new InstancedMesh(geometry, material, count);
      const matrix = new Matrix4();
      const rotation = new Quaternion();
      for (let i = 0; i < count; i++) {
        const x = place === 2 ? (i - 1.5) * 0.14 : ((i % 6) - 2.5) * (place === 0 ? 0.12 : 0.13);
        const y = place === 2 ? 0.24 : 0.16 + Math.floor(i / 6) * 0.1;
        const z = place === 2 ? 0 : (Math.floor(i / 6) - 0.5) * 0.18;
        rotation.setFromAxisAngle(new Vector3(0, 0, 1), place === 2 ? (i - 1.5) * 0.12 : 0);
        matrix.compose(new Vector3(x, y, z), rotation, new Vector3(1, place === 2 ? 0.9 : 1, 0.75));
        heap.setMatrixAt(i, matrix);
      }
      bin.add(heap);
      bin.position.y = 0.68;
      this.binGroups.push(bin);
      this.bins.add(bin);
    }
    this.bins.position.z = -1.55;
    this.bins.traverse((object) => (object.castShadow = true));
    this.scene.add(this.bins);
  }

  private buildShelves() {
    const kit = this.kit;
    const wood = kit.mat('#8a5a32', { roughness: 0.9 });
    for (let i = 0; i < SHELVES; i++) {
      const shelf = new Group();
      shelf.add(
        kit.block(wood, 1.0, 0.1, 0.4, 0, 0, 0),
        kit.block(wood, 0.08, 0.3, 0.08, -0.38, -0.18, -0.12),
        kit.block(wood, 0.08, 0.3, 0.08, 0.38, -0.18, -0.12),
      );
      const label = new TextLabel('', {
        fill: '#fff4dc',
        border: '#8a5a32',
        width: 256,
        height: 128,
        radius: 0.3,
      });
      const sign = new Mesh(
        new PlaneGeometry(0.9, 0.45),
        new MeshBasicMaterial({ map: label.texture, transparent: true }),
      );
      sign.position.set(0, 0.36, 0.05);
      shelf.add(sign);
      this.shelfLabels.push(label);
      this.shelfPlanks.push(shelf);
      this.shelves.add(shelf);
    }
    this.shelves.visible = false;
    this.scene.add(this.shelves);
  }

  /** Moss's treasure room: a shelf on the cave wall that holds one gold piece per treasure. */
  private buildRoomShelf() {
    const kit = this.kit;
    const wood = kit.mat('#8a5a32', { roughness: 0.9 });
    this.roomShelf.add(kit.block(wood, 1.6, 0.08, 0.36, 0, 0, 0));
    this.roomShelf.add(kit.block(wood, 1.6, 0.08, 0.36, 0, 0.5, 0));
    const gold = kit.mat('#ffcf40', { metalness: 0.7, roughness: 0.3, emissive: '#5a3c00' });
    this.roomItems = new InstancedMesh(kit.sparkle, gold, 24);
    this.roomItems.count = 0;
    this.roomShelf.add(this.roomItems);
    this.scene.add(this.roomShelf);
  }

  private makeCarts(places: 2 | 3 | 4) {
    for (const cart of [this.main, this.other]) if (cart) this.scene.remove(cart.root);
    this.main = new Cart(this.kit, places);
    this.other = new Cart(this.kit, places);
    for (const cart of [this.main, this.other]) {
      cart.root.traverse((object) => (object.castShadow = true));
      this.scene.add(cart.root);
    }
    this.mainPiles = PLACES.map((place) => ({
      meshes: [],
      material: this.kit.pileMaterial(place),
    }));
    this.otherPiles = PLACES.map((place) => ({
      meshes: [],
      material: this.kit.pileMaterial(place),
    }));
    for (const labels of [this.digitLabels, this.otherLabels]) {
      for (const { mesh } of labels) mesh.removeFromParent();
      labels.length = 0;
    }
    for (const [cart, labels] of [
      [this.main, this.digitLabels],
      [this.other, this.otherLabels],
    ] as const) {
      for (const place of PLACES.slice(0, places)) {
        const label = new TextLabel('0', { ink: '#fff4c2', width: 256, height: 256 });
        const mesh = new Mesh(
          new PlaneGeometry(0.8, 0.8),
          new MeshBasicMaterial({ map: label.texture, transparent: true, side: DoubleSide }),
        );
        mesh.position.set(cart.columnX(place), CART.height + 0.42, 0.1);
        mesh.visible = false;
        cart.body.add(mesh);
        labels.push({ label, mesh });
      }
    }
  }

  // Orders

  private startOrder(frame: MineFrame, animate: boolean) {
    this.flights.length = 0;
    this.glowBursts.length = 0;
    for (const landing of this.landings) landing.mesh.scale.setScalar(1);
    this.landings.length = 0;
    if (this.main.places !== frame.places) this.makeCarts(frame.places);
    for (const piles of [this.mainPiles, this.otherPiles])
      for (const pile of piles) {
        for (const mesh of pile.meshes) mesh.removeFromParent();
        pile.meshes.length = 0;
      }
    this.syncPiles(this.mainPiles, frame.cart, this.main, false);
    if (frame.other) this.syncPiles(this.otherPiles, frame.other, this.other, false);
    this.other.root.visible = frame.kind === 'add';
    if (frame.covered) for (const cart of [this.main, this.other]) cart.addCloth(this.kit);
    this.lifts.fill(frame.covered ? 0 : 1);
    this.clothAway = frame.covered ? 0 : 1;
    const t = this.elapsed;
    const roll = animate && !this.calm;
    this.ride = { from: roll ? -ROLL_OFF : 0, to: 0, start: t, duration: 1 };
    this.otherRide = { from: roll ? -ROLL_OFF : 0, to: 0, start: t + 0.15, duration: 1 };
    if (this.treasure) this.treasure.visible = false;
    this.treasureAt = -1;
    this.binGroups.forEach((bin, place) => {
      bin.visible = place < frame.places;
      bin.position.x = this.main.columnX(place as Place);
    });
    const ledge = this.bins.getObjectByName('ledge');
    if (ledge) ledge.scale.x = this.main.width + 0.3;
    this.bins.visible = frame.kind === 'build' || frame.kind === 'step';
    this.frameCamera();
  }

  /** Puts the carts' spots, the lantern, the bins and the shelves where the layout says. */
  private placeSet(narrow: boolean) {
    const kind = this.frame?.kind;
    this.spots = layoutFor(this.main.places, kind === 'add', narrow);
    this.other.root.scale.setScalar(this.spots.otherScale);
    const right = this.spots.main + this.main.width / 2;
    this.lantern.position.set(right - 0.1, 2.05, -1.0);
    this.bins.position.x = this.spots.main;
    this.roomShelf.position.set(this.spots.moss + 0.1, 1.9, -2.0);
  }

  /** Where a shelf belongs: in its place on the wall, or in its place in a finished line. */
  private shelfSpot(frame: MineFrame, index: number) {
    const shelves = frame.shelves!;
    const done = frame.kind === 'line' && frame.phase !== 'work';
    const at = done ? frame.lined.indexOf(shelves[index]) : index;
    return this.spots.main + shelfX(at < 0 ? index : at, shelves.length);
  }

  /** Adds or removes pile items until each pile holds its count; new ones come from the bin. */
  private syncPiles(piles: Pile[], counts: Piles, cart: Cart, animate: boolean) {
    const t = this.elapsed;
    for (const place of PLACES) {
      const pile = piles[place];
      const want = place < cart.places ? counts[place] : 0;
      while (pile.meshes.length < want) {
        const mesh = new Mesh(this.kit.itemGeometry(place), pile.material);
        mesh.castShadow = true;
        const index = pile.meshes.length;
        const to = cart.slot(place, index);
        mesh.rotation.y = place === 0 ? index * 0.7 : 0;
        cart.items.add(mesh);
        pile.meshes.push(mesh);
        if (animate && !this.calm) {
          const from = this.binPoint(place, cart);
          this.fly({ mesh, from, to, start: t + (index % 3) * 0.02, duration: 0.42, arc: 0.6 });
        } else mesh.position.copy(to);
      }
      while (pile.meshes.length > want) {
        const mesh = pile.meshes.pop()!;
        if (animate && !this.calm) {
          const from = mesh.position.clone();
          this.fly({
            mesh,
            from,
            to: this.binPoint(place, cart),
            start: t,
            duration: 0.38,
            arc: 0.5,
            vanish: true,
          });
        } else mesh.removeFromParent();
      }
    }
  }

  /** The bin above a pile's compartment, in the cart's item space. */
  private binPoint(place: Place, cart: Cart) {
    return new Vector3(cart.columnX(place), 1.3, -1.4);
  }

  private fly(flight: Flight) {
    flight.mesh.position.copy(flight.from);
    if (flight.grow) flight.mesh.scale.setScalar(0.001);
    this.flights.push(flight);
  }

  /**
   * The fuse, about a second long: the ten gems (or bars) lift into a ring over their pile and
   * hold there for a beat, so the ten can be seen, then pull together into one point; a flash,
   * a glow burst and a nudge of the camera, and the bar (or block) drops into its own pile with
   * a squash. The child tapped Fuse; the world only plays it.
   */
  private playFuse(place: Place) {
    const up = (place + 1) as Place;
    const pile = this.mainPiles[place];
    const t = this.elapsed;
    const centre = new Vector3(
      (this.main.columnX(place) + this.main.columnX(up)) / 2,
      CART.height + 0.75,
      0.1,
    );
    const ten = pile.meshes.splice(pile.meshes.length - 10, 10);
    const radius = place === 0 ? 0.42 : place === 1 ? 0.5 : 0.62;
    ten.forEach((mesh, index) => {
      const angle = (index / 10) * Math.PI * 2 + Math.PI / 2;
      const spot = centre
        .clone()
        .add(new Vector3(Math.cos(angle) * radius, Math.sin(angle) * radius * 0.6, 0));
      // Up into the ring, one after another like counting, then all pull in together.
      this.fly({
        mesh,
        from: mesh.position.clone(),
        to: spot,
        start: t + index * 0.03,
        duration: 0.3,
        arc: 0.15,
      });
      this.fly({
        mesh,
        from: spot,
        to: centre,
        start: t + 0.62,
        duration: 0.22,
        arc: 0,
        vanish: true,
      });
    });
    const snap = t + 0.84;
    const born = this.spawnItem(this.mainPiles[up], up);
    this.fly({
      mesh: born,
      from: centre,
      to: this.main.slot(up, this.mainPiles[up].meshes.length - 1),
      start: snap,
      duration: 0.36,
      arc: 0.25,
      grow: true,
      land: true,
    });
    // The bigger the piece, the bigger the moment: a giant crystal is a thousand.
    const color = ['#ff9ec0', '#9fd0ff', '#ffe08a'][place];
    this.flashAt(centre, this.main, snap, color, [1, 1.4, 2][place]);
    this.burst(centre, this.main, snap, color, [18, 26, 40][place]);
    this.nudge(centre, this.main, snap, [0.35, 0.5, 0.6][place], place === 2 ? 0.06 : 0);
  }

  /**
   * The crack: the bar (or block) lifts out of its pile and shakes, harder and harder, then
   * splits with a flash and a jolt of the camera (a block's crack is bigger), and its ten gems
   * (or bars) tumble one after another into a ten-frame in the pile below.
   */
  private playCrack(place: Place) {
    const down = (place - 1) as Place;
    const pile = this.mainPiles[place];
    const t = this.elapsed;
    const point = new Vector3(
      (this.main.columnX(place) + this.main.columnX(down)) / 2,
      CART.height + 0.7,
      0.1,
    );
    const block = place >= 2;
    const giant = place === 3;
    const mesh = pile.meshes.pop();
    if (mesh)
      this.fly({
        mesh,
        from: mesh.position.clone(),
        to: point,
        start: t,
        duration: 0.6,
        arc: 0.25,
        vanish: true,
        shake: giant ? 0.09 : block ? 0.07 : 0.045,
      });
    const split = t + 0.55;
    const target = this.mainPiles[down];
    for (let i = 0; i < 10; i++) {
      const piece = this.spawnItem(target, down);
      this.fly({
        mesh: piece,
        from: point,
        to: this.main.slot(down, target.meshes.length - 1),
        start: split + 0.05 + i * 0.045,
        duration: 0.42,
        arc: 0.45,
        grow: true,
        land: i === 9,
      });
    }
    const color = giant ? '#ffe08a' : block ? '#d6c2ff' : '#9fd0ff';
    this.flashAt(point, this.main, split, color, giant ? 2 : block ? 1.6 : 1.1);
    this.burst(point, this.main, split, color, giant ? 40 : block ? 30 : 18);
    this.nudge(point, this.main, split, 0.2, giant ? 0.14 : block ? 0.1 : 0.06);
  }

  /** The second cart's pile tips over into the main cart, piece by piece. */
  private playPour(place: Place) {
    const from = this.otherPiles[place];
    const to = this.mainPiles[place];
    const t = this.elapsed;
    from.meshes.forEach((mesh, index) => {
      this.main.items.attach(mesh);
      mesh.scale.setScalar(1);
      (mesh as Mesh).material = to.material;
      to.meshes.push(mesh);
      this.fly({
        mesh,
        from: mesh.position.clone(),
        to: this.main.slot(place, to.meshes.length - 1),
        start: t + index * 0.05,
        duration: 0.55,
        arc: 0.9,
      });
    });
    from.meshes.length = 0;
  }

  /** Paid items fly out of the cart into Moss's sack. */
  private playPay(place: Place, left: number) {
    const pile = this.mainPiles[place];
    const t = this.elapsed;
    const sack = this.sack.position.clone().add(new Vector3(0, 0.55, 0));
    const paid = pile.meshes.splice(left);
    paid.forEach((mesh, index) => {
      this.scene.attach(mesh);
      this.fly({
        mesh,
        from: mesh.position.clone(),
        to: sack,
        start: t + index * 0.05,
        duration: 0.6,
        arc: 1,
        vanish: true,
      });
    });
    this.cheerAt = t;
  }

  private spawnItem(pile: Pile, place: Place): Mesh {
    const mesh = new Mesh(this.kit.itemGeometry(place), pile.material);
    mesh.castShadow = true;
    mesh.rotation.y = place === 0 ? pile.meshes.length * 0.7 : 0;
    this.main.items.add(mesh);
    pile.meshes.push(mesh);
    return mesh;
  }

  private playSend(frame: MineFrame) {
    const t = this.elapsed;
    this.cheerAt = t;
    const toShelf = frame.shelves && frame.shelf !== null;
    const shelves = frame.shelves ?? [];
    // Toward its shelf, not all the way: the cart stays in the frame under the treasure.
    const shift = toShelf ? shelfX(shelves.indexOf(frame.shelf!), shelves.length) * 0.5 : ROLL_OFF;
    if (!this.calm)
      this.ride = {
        from: 0,
        to: shift,
        start: t + 0.2,
        duration: toShelf ? 0.7 : 1.4,
      };
    this.showTreasure(frame.treasure, frame.royal, false);
  }

  /** The order's treasure rises over the cart's spot with a burst of sparkles. */
  private showTreasure(kind: TreasureKind, royal: boolean, now: boolean) {
    const t = this.elapsed;
    let treasure = this.treasures.get(kind);
    if (!treasure) {
      treasure = treasureModel(this.kit, kind);
      treasure.traverse((object) => (object.castShadow = true));
      this.treasures.set(kind, treasure);
      this.scene.add(treasure);
    }
    for (const other of this.treasures.values()) other.visible = false;
    this.treasure = treasure;
    treasure.visible = true;
    treasure.scale.setScalar(0.001);
    this.treasureAt = now || this.calm ? t : t + 0.5;
    const at = new Vector3(this.spots.main, TREASURE_Y, 0.3);
    treasure.position.copy(at);
    if (!now) this.burst(at, null, t + 0.5, royal ? '#ffd23f' : '#fff4c2', royal ? 30 : 20);
  }

  /** A flash of light and a burst of glowing sparks at a point in the cart. */
  private flashAt(at: Vector3, cart: Cart, start: number, color: string, power: number) {
    if (this.calm) return;
    const world = cart.items.localToWorld(at.clone());
    this.flashLight.position.copy(world);
    this.flashLight.color.set(color);
    this.flash = { at: start, power };
    this.glowBursts.push({ at: start, world, color, count: Math.round(14 * power) });
  }

  /** The camera leans toward a point in the cart and back, with an optional jolt. */
  private nudge(at: Vector3, cart: Cart, start: number, amount: number, jolt: number) {
    if (this.calm) return;
    const world = cart.items.localToWorld(at.clone());
    this.lean = { at: start - 0.3, target: world, amount, shake: jolt };
  }

  private burst(at: Vector3, cart: Cart | null, start: number, color: string, count: number) {
    if (this.calm) return;
    const world = cart ? cart.items.localToWorld(at.clone()) : at.clone();
    this.burstAt = start;
    let made = 0;
    for (const mesh of this.sparkPool) {
      if (made >= count) break;
      if (mesh.visible) continue;
      const spark: Spark = {
        mesh,
        velocity: new Vector3(
          (Math.random() - 0.5) * 3,
          Math.random() * 2.4 + 0.6,
          (Math.random() - 0.5) * 2,
        ),
        born: start,
        life: 0.7 + Math.random() * 0.4,
      };
      mesh.position.copy(world);
      mesh.scale.setScalar(0.001);
      (mesh.material as MeshBasicMaterial).color.set(color);
      mesh.visible = true;
      this.sparks.push(spark);
      made++;
    }
  }

  /** Lantern, shelves, labels and the treasure room follow the frame. */
  private syncDecor(frame: MineFrame) {
    const digits = frame.digits;
    this.main.items.visible = !digits;
    this.other.items.visible = !digits;
    this.digitLabels.forEach(({ label, mesh }, place) => {
      mesh.visible = digits;
      label.update(String(frame.cart[place]));
    });
    this.otherLabels.forEach(({ label, mesh }, place) => {
      mesh.visible = digits && !!frame.other && frame.other[place] > 0;
      label.update(String(frame.other?.[place] ?? 0));
    });
    const working = frame.phase === 'work';
    this.main.frames.forEach((ring, column) => {
      const place = (this.main.places - 1 - column) as Place;
      ring.visible =
        working &&
        (frame.column === place || (frame.help.kind === 'shimmer' && frame.help.place === place));
    });
    // The pile about to be poured is framed in the second cart too: this one goes there.
    this.other.frames.forEach((ring, column) => {
      const place = (this.other.places - 1 - column) as Place;
      ring.visible = working && frame.column === place && !!frame.other?.[place];
    });
    this.shelves.visible = !!frame.shelves;
    if (frame.shelves) {
      const count = frame.shelves.length;
      this.shelfPlanks.forEach((plank, index) => {
        plank.visible = index < count;
        if (index >= count) return;
        this.shelfLabels[index].update(String(frame.shelves![index]));
        if (frame.kind !== 'line' || frame.phase === 'work')
          plank.position.set(this.shelfSpot(frame, index), 1.45, -1.5);
        // Taken for the line: its sign turns green.
        const taken = frame.lined.includes(frame.shelves![index]);
        const sign = plank.children.at(-1) as Mesh<PlaneGeometry, MeshBasicMaterial>;
        sign.material.color.set(taken ? '#8fd6a0' : '#ffffff');
      });
    }
    const room = Math.min(24, frame.room);
    if (this.roomItems && this.roomItems.count !== room) {
      const matrix = new Matrix4();
      for (let i = 0; i < room; i++) {
        const shelf = Math.floor(i / 12);
        matrix
          .makeScale(0.07, 0.11, 0.07)
          .setPosition(-0.7 + (i % 12) * 0.127, 0.15 + shelf * 0.5, 0);
        this.roomItems.setMatrixAt(i, matrix);
      }
      this.roomItems.count = room;
      this.roomItems.instanceMatrix.needsUpdate = true;
    }
    this.draw();
  }

  // Framing

  protected override layout(aspect: number) {
    super.layout(aspect);
    this.frameCamera();
  }

  /**
   * Frames the carts as big as the board allows, with what the order needs around them (the
   * bins to build, the shelves to round, Moss on a wide board) and the treasure's rise above.
   * The taller the board, the steeper the camera looks down into the carts, so an upright
   * phone fills its frame with gems and floor instead of cave ceiling.
   */
  private frameCamera() {
    if (!this.main) return;
    // The time track lies across the top: the carts are framed in the room below it.
    const inset =
      (this.frame?.time ?? null) === null ? 0 : this.height < 330 || this.width < 480 ? 40 : 50;
    const room = 1 - inset / Math.max(1, this.height);
    const camera = this.camera;
    camera.clearViewOffset();
    const aspect = this.width / this.height;
    // A narrow board (an upright phone) frames the carts only: Moss steps behind them. A
    // four-pile cart is so long that the second cart rides behind it on all but the widest.
    const narrow = aspect < (this.main.places === 4 ? 2.3 : 1.6);
    this.placeSet(narrow);
    const kind = this.frame?.kind;
    const shelved = kind === 'round' || kind === 'line';
    const beside = kind === 'add' && !narrow;
    const carts = beside
      ? this.spots.other - (this.main.width * this.spots.otherScale) / 2
      : this.spots.main - this.main.width / 2;
    // On a narrow board Moss and the lantern stand back, left and right of the carts, so the
    // close camera keeps them small and out of the piles' way (the cave wall starts at -2.2).
    // With shelves on the wall behind him he stands beside the cart, so they never hide him.
    const mossBack = shelved ? { x: carts - 0.85, z: 0.1 } : { x: carts - 0.35, z: -2.0 };
    if (narrow) {
      this.moss.root.position.set(mossBack.x, 0, mossBack.z);
      this.moss.root.rotation.y = 0.35;
      if (shelved) this.sack.position.set(mossBack.x + 0.1, 0, mossBack.z - 0.95);
      else this.sack.position.set(mossBack.x + 0.3, 0, mossBack.z + 0.75);
      this.lantern.position.set(this.spots.main + this.main.width / 2 - 0.2, 1.8, -2.0);
    }
    // Rounding: the lantern hangs past the last shelf, so it never covers a shelf's number.
    if (shelved)
      this.lantern.position.set(this.spots.main + shelfX(SHELVES - 1, SHELVES) + 0.8, 2.2, -1.5);
    if (!narrow) {
      this.moss.root.position.set(this.spots.moss, 0, 0.25);
      this.moss.root.rotation.y = 0.45;
      this.sack.position.set(this.spots.moss + 0.75, 0, 0.75);
    }
    const main = this.spots.main;
    const right = main + this.main.width / 2 + 0.15;
    const left = narrow ? carts - (shelved ? 1.3 : 0.45) : this.spots.moss - 0.6;
    const back = -CART.depth / 2 - 0.1;
    const points = [
      new Vector3(left, 0, CART.depth / 2 + 0.25),
      new Vector3(right, 0, CART.depth / 2 + 0.25),
      new Vector3(left + (narrow ? 0.3 : 0), 0.75, back),
      new Vector3(right, 0.75, back),
      // The treasure rising over the cart once it is sent.
      new Vector3(main, TREASURE_Y + 0.45, 0.3),
    ];
    if (narrow) {
      // Moss's helmet and the lantern's cage stay in the frame.
      points.push(
        new Vector3(mossBack.x - 0.45, 1.95, mossBack.z),
        new Vector3(this.lantern.position.x + 0.2, this.lantern.position.y + 0.3, -2.0),
      );
    } else points.push(new Vector3(this.spots.moss, 1.75, 0.25));
    if (kind === 'add' && narrow) {
      const half = (this.main.width * BACK_SCALE) / 2;
      const far = BACK_Z - (CART.depth * BACK_SCALE) / 2;
      points.push(new Vector3(main - half, 0.6, far), new Vector3(main + half, 0.6, far));
    }
    if (kind === 'build' || kind === 'step')
      points.push(
        new Vector3(main - this.main.width / 2, 1.25, -1.9),
        new Vector3(main + this.main.width / 2, 1.25, -1.9),
      );
    if (shelved)
      points.push(
        new Vector3(main + shelfX(0, SHELVES) - 0.55, 2.05, -1.5),
        new Vector3(main + shelfX(SHELVES - 1, SHELVES) + 1.0, 2.5, -1.5),
      );
    const centre = (Math.min(left, ...points.map((p) => p.x)) + right) / 2;
    // 40° on a wide board, steeper as it gets taller: about 52° on a phone, 62° when square.
    const pitch = (40 + 22 * clamp01((1.8 - aspect) / 0.6)) * DEG;
    // The shelves' signs lean back with a steep camera, so their numbers stay full height.
    for (const plank of this.shelfPlanks) plank.children.at(-1)!.rotation.x = 25 * DEG - pitch;
    let distance = 6;
    const box = { left: 0, right: 0, top: 0, bottom: 0 };
    const fit = () => {
      camera.position.set(
        centre,
        0.5 + Math.sin(pitch) * distance,
        Math.cos(pitch) * distance + 0.1,
      );
      camera.lookAt(centre, 0.5, 0.1);
      camera.updateMatrixWorld();
      box.left = box.bottom = Infinity;
      box.right = box.top = -Infinity;
      for (const point of points) {
        const { x, y } = this.probe.copy(point).project(camera);
        box.left = Math.min(box.left, x);
        box.right = Math.max(box.right, x);
        box.top = Math.max(box.top, y);
        box.bottom = Math.min(box.bottom, y);
      }
      return Math.max((box.right - box.left) / 1.9, (box.top - box.bottom) / (1.84 * room));
    };
    for (let i = 0; i < 80 && fit() > 1; i++) distance *= 1.04;
    for (let i = 0; i < 80 && fit() < 0.94 && distance > 3; i++) distance /= 1.03;
    fit();
    // Centre the framed box in the board; spare height goes mostly above (a strip of rock).
    const { width, height } = this;
    const dx = ((box.left + box.right) / 2) * (width / 2);
    const spare = Math.max(0, 1.84 * room - (box.top - box.bottom));
    const bottom = -0.95 + spare * 0.3;
    const dy = -(box.bottom - bottom) * (height / 2);
    camera.setViewOffset(width, height, dx, dy, width, height);
    this.cameraBase.copy(camera.position);
    this.aimDark(room);
  }

  /** Puts the eyes and the bats' way at the edges of what the camera sees, off the cart. */
  private aimDark(room: number) {
    const { camera } = this;
    camera.updateMatrixWorld();
    const wall = camera.position.distanceTo(this.probe.set(this.spots.main, 1, -1.6));
    const at = (x: number, y: number, distance: number) => {
      // The track hides the top of the picture.
      const spot = new Vector3(x, y > 0 ? y * (2 * room - 1) : y, 0.5).unproject(camera);
      return spot.sub(camera.position).setLength(distance).add(camera.position);
    };
    this.dark.aim(
      EYES.map(([x, y]) => at(x, y, wall)),
      wall * 0.0068,
      at(0.6, 0.6, wall * 0.9),
      at(-1.3, 0.62, wall * 0.7),
    );
  }

  // The loop

  protected update(dt: number, t: number) {
    const calm = this.calm;
    // The cart rides in and off.
    const ride = this.ride;
    const p = ride.start < 0 ? 1 : calm ? 1 : clamp01((t - ride.start) / ride.duration);
    const x =
      this.spots.main +
      ride.from +
      (ride.to - ride.from) * (ride.to > ride.from && ride.to - ride.from > 2 ? p * p : easeOut(p));
    const bump = calm ? 0 : Math.max(0, 1 - (t - this.bumpAt) / 0.5);
    const jolt = bump > 0 ? -Math.sin((1 - bump) * Math.PI * 3) * 0.18 * bump : 0;
    this.main.root.position.set(x + jolt, 0, 0);
    this.main.spin((x - this.spots.main) / CART.wheel);
    const op =
      this.otherRide.start < 0 || calm
        ? 1
        : clamp01((t - this.otherRide.start) / this.otherRide.duration);
    const ox =
      this.spots.other +
      this.otherRide.from +
      (this.otherRide.to - this.otherRide.from) * (this.otherRide.to < 0 ? op * op : easeOut(op));
    this.other.root.position.set(ox, 0, this.spots.otherZ);
    this.other.spin((ox - this.spots.other) / CART.wheel);
    // Help: the shimmering pile glows; a wrong pile's bin wobbles.
    const frame = this.frame;
    const pulse = calm ? 0.6 : 0.5 + 0.5 * Math.sin(t * 6);
    this.mainPiles.forEach((pile, place) => {
      const shimmer =
        frame?.help.kind === 'shimmer' && frame.help.place === place && frame.phase === 'work';
      // By crystal light the pieces glow a little more, so they stay easy to count.
      pile.material.emissiveIntensity = shimmer ? 0.4 + 0.9 * pulse : 0.28 + 0.24 * this.blue;
    });
    this.binGroups.forEach((bin, place) => {
      const wobble =
        frame?.help.kind === 'wobble' && frame.help.place === place && frame.phase === 'work';
      bin.rotation.z =
        wobble && !calm ? Math.sin(t * 14) * 0.08 * Math.max(0, 1 - (t - this.slipAt) / 1.6) : 0;
    });
    // The cloth: a flap is pulled back for a look, and all of it flies back once the sum is done.
    if (frame?.covered) this.clothAway = 0;
    else if (this.clothAway < 1 && this.lifts.every((lift) => lift > 0.8))
      this.clothAway = calm ? 1 : Math.min(1, this.clothAway + dt * 1.6);
    const away = this.clothAway;
    this.lifts.forEach((lift, place) => {
      const up = !frame?.covered || frame.peek === place ? 1 : 0;
      const next = calm ? up : lift + clamp01(dt * 7) * (up - lift);
      this.lifts[place] = Math.abs(next - up) < 0.004 ? up : next;
      const open = this.lifts[place];
      for (const [cart, piles] of [
        [this.main, this.mainPiles],
        [this.other, this.otherPiles],
      ] as const) {
        const flap = cart.cloths[place];
        if (!flap) continue;
        flap.visible = away < 1;
        // Pulled back like a curtain, bunched at the back rim: a cart behind stays in view.
        flap.rotation.x = -away * 0.9;
        flap.position.y = CART.height + 0.03 + away * away * 3.5;
        const size = 1 - 0.6 * away;
        flap.scale.set(size, size * (1 - 0.35 * open), size * (1 - 0.84 * open));
        for (const mesh of piles[place].meshes) mesh.visible = open > 0.03;
      }
    });
    // A finished line: the shelves slide into the order the child gave them.
    if (frame?.kind === 'line' && frame.shelves)
      this.shelfPlanks.forEach((plank, index) => {
        const to = this.shelfSpot(frame, index);
        const dx = to - plank.position.x;
        plank.position.x =
          calm || Math.abs(dx) < 0.002 ? to : plank.position.x + dx * clamp01(dt * 5);
        plank.position.z = calm
          ? -1.5
          : -1.5 + Math.min(0.3, Math.abs(dx) * 0.3) * (index % 2 ? 1 : -1);
      });
    // Flights.
    for (let i = this.flights.length - 1; i >= 0; i--) {
      const flight = this.flights[i];
      const k = calm ? 1 : clamp01((t - flight.start) / flight.duration);
      if (t < flight.start && !calm) {
        if (flight.grow) flight.mesh.scale.setScalar(0.001);
        continue;
      }
      const e = smooth(k);
      flight.mesh.position.lerpVectors(flight.from, flight.to, e);
      flight.mesh.position.y += Math.sin(Math.PI * k) * flight.arc;
      if (flight.shake && k > 0.4) {
        const grow = (k - 0.4) / 0.6;
        flight.mesh.position.x += Math.sin(t * 70) * flight.shake * grow;
        flight.mesh.rotation.z = Math.sin(t * 53) * 0.12 * grow;
      }
      if (flight.grow)
        flight.mesh.scale.setScalar(Math.max(0.001, easeOutBack(Math.min(1, k * 1.6))));
      if (flight.vanish) flight.mesh.scale.setScalar(Math.max(0.001, 1 - smooth((k - 0.6) / 0.4)));
      if (k >= 1) {
        if (flight.vanish) {
          flight.mesh.removeFromParent();
          flight.mesh.rotation.z = 0;
        } else if (flight.land && !calm) this.landings.push({ mesh: flight.mesh, at: t });
        flight.mesh.scale.setScalar(1);
        this.flights.splice(i, 1);
      }
    }
    // Landings: a squash that springs back.
    for (let i = this.landings.length - 1; i >= 0; i--) {
      const landing = this.landings[i];
      const stretch = impactSquash(t, landing.at, 0.35, 0.45);
      squashStretch(stretch, landing.mesh.scale);
      if (t - landing.at >= 0.45) {
        landing.mesh.scale.setScalar(1);
        this.landings.splice(i, 1);
      }
    }
    // The flash of a fuse or crack, and the glow sparks.
    const flash = calm ? 0 : Math.max(0, 1 - (t - this.flash.at) / 0.35);
    this.flashLight.intensity = t >= this.flash.at ? flash * flash * 18 * this.flash.power : 0;
    for (let i = this.glowBursts.length - 1; i >= 0; i--) {
      const pending = this.glowBursts[i];
      if (t < pending.at) continue;
      this.glow.burst(pending.world, pending.color, pending.count, { speed: 2.2, life: 0.6 });
      this.glowBursts.splice(i, 1);
    }
    this.glow.update(dt);
    // The camera leans toward a fuse or crack for a moment, and jolts on a crack.
    const lean = calm ? 0 : Math.sin(Math.PI * clamp01((t - this.lean.at) / 0.7));
    const kick = calm ? 0 : shake(t, this.lean.at + 0.3, 0.35, this.lean.shake);
    if (this.cameraBase.lengthSq() > 0)
      this.camera.position
        .copy(this.cameraBase)
        .lerp(this.lean.target, lean * this.lean.amount * 0.25)
        .add(this.probe.set(kick, kick * 0.6, 0));
    // Sparks.
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const spark = this.sparks[i];
      const age = t - spark.born;
      if (age < 0) continue;
      if (age > spark.life) {
        spark.mesh.visible = false;
        this.sparks.splice(i, 1);
        continue;
      }
      spark.velocity.y -= 4 * dt;
      spark.mesh.position.addScaledVector(spark.velocity, dt);
      const size = 0.06 * (1 - age / spark.life);
      spark.mesh.scale.setScalar(Math.max(0.001, size));
      spark.mesh.rotation.y += dt * 6;
    }
    // The mother lode: the crystals blaze and sparkle.
    const lode = !!frame?.lode;
    this.crystalMaterials.forEach((material, index) => {
      const glow = lode
        ? 1.4 + (calm ? 0 : Math.sin(t * 4 + index) * 0.6)
        : 0.6 + (calm ? 0 : Math.sin(t * 0.8 + index * 1.3) * 0.15);
      material.emissiveIntensity = glow + 0.5 * this.gone + 0.9 * this.blue;
    });
    if (!lode) this.lodeAt = -1;
    else if (this.lodeAt < 0) this.lodeAt = t;
    this.lodeMaterial.emissiveIntensity = calm ? 1 : 0.95 + Math.sin(t * (lode ? 4 : 1.6)) * 0.4;
    this.lodeMaterial.color.set(lode ? '#ffcf40' : '#8fe6ff');
    this.lodeMaterial.emissive.set(lode ? '#ff9d1e' : '#3f8dff');
    this.lodeClusters.forEach((cluster, index) => {
      // The same crystals glow blue when the lantern is out.
      cluster.visible = lode || this.blue > 0;
      if (!cluster.visible) return;
      const [side, dx, y, z, size] = LODE_SPOTS[index];
      cluster.position.set(this.spots.main + (side * this.main.width) / 2 + dx, y, z);
      const grown = !lode
        ? this.blue
        : calm
          ? 1
          : easeOutBack(clamp01((t - this.lodeAt - index * 0.09) / 0.5));
      const pulse = calm ? 1 : 1 + Math.sin(t * 4 + index) * 0.05;
      cluster.scale.setScalar(Math.max(0.001, grown * pulse * size));
    });
    if (lode && !calm && t - this.lodeSparkle > 0.35) {
      this.lodeSparkle = t;
      const crystal = this.crystals[Math.floor(Math.random() * this.crystals.length)];
      crystal.getWorldPosition(this.probe);
      this.burst(this.probe.clone(), null, t, '#ffe27a', 3);
    }
    this.passTime(frame, dt, t, calm);
    // Moss: breathes, cheers on a send or a payment, shakes his head after a slip.
    const moss = this.moss;
    const cheer = calm ? 0 : Math.max(0, 1 - (t - this.cheerAt) / 0.9);
    const slip = calm ? 0 : Math.max(0, 1 - (t - this.slipAt) / 0.8);
    const complete = frame?.phase === 'complete';
    // The light goes out: he jumps, holds his cheeks and trembles, then looks about.
    const since = t - this.outAt;
    const scared =
      this.blue > 0 && !calm ? clamp01(since / 0.12) * clamp01((2.6 - since) / 0.5) : 0;
    const jump = scared && since < 0.55 ? Math.sin((since / 0.55) * Math.PI) * 0.45 : 0;
    moss.body.position.y =
      (calm ? 0 : Math.sin(t * 2.2) * 0.02) + Math.sin(cheer * Math.PI) * 0.25 + jump;
    moss.body.position.x = scared * Math.sin(t * 34) * 0.018;
    moss.head.rotation.y = slip
      ? Math.sin(t * 18) * 0.3 * slip
      : calm
        ? 0
        : Math.sin(t * (this.blue > 0.5 ? 1.7 : 0.7)) * (this.blue > 0.5 ? 0.4 : 0.15);
    moss.head.rotation.z = slip * 0.15;
    const wave = complete && !calm ? Math.sin(t * 6) * 0.4 : 0;
    moss.paws[0].rotation.z = -0.5 - cheer * 1.8 - (complete ? 2 : 0) + wave - scared * 2.1;
    moss.paws[1].rotation.z = 0.5 + cheer * 1.8 + scared * 2.1;
    // The treasure rises above the cart and turns.
    if (this.treasure && this.treasureAt >= 0) {
      const k = calm ? 1 : clamp01((t - this.treasureAt) / 0.6);
      this.treasure.scale.setScalar(Math.max(0.001, easeOutBack(k) * 1.4));
      this.treasure.rotation.y = calm ? 0.4 : t * 1.4;
    }
  }

  /**
   * The lantern's oil: the flame shrinks, sputters at the end, and the dark comes closer from the
   * edges. Out, the crystals light the cave blue until the order is right; then the lantern flares
   * up and the dark is gone.
   */
  private passTime(frame: MineFrame | undefined, dt: number, t: number, calm: boolean) {
    const time = frame?.time ?? null;
    const lit = time === null || frame?.phase === 'sent';
    const gone = lit ? 0 : 1 - time;
    const out = gone >= 1;
    this.gone = calm ? gone : approach(this.gone, gone, 4, dt);
    this.blue = calm ? +out : approach(this.blue, +out, out ? 3 : 6, dt);
    if (this.blue < 0.002) this.blue = 0;
    const { blue } = this;
    this.dark.update(gone, dt, t, calm);
    const fret = calm ? 0 : clamp01((gone - 0.75) / 0.25) * +!out;
    const flicker = calm
      ? 1
      : 0.92 +
        Math.sin(t * 13) * 0.04 +
        Math.sin(t * 7.3) * 0.04 -
        fret * 0.42 * Math.max(0, Math.sin(t * 9) * Math.sin(t * 23));
    const flare = calm ? 0 : clamp01(1 - (t - this.flareAt) / 0.9);
    const oil = 1 - gone;
    this.lanternLight.intensity = out ? 0 : (3 + 13 * oil) * flicker + flare * flare * 26;
    this.flame.visible = !out;
    const size = (0.45 + 0.55 * oil) * (1 + flare * 1.4);
    this.flame.scale.set(0.07 * size, 0.14 * size * flicker, 0.07 * size);
    this.lantern.rotation.z = calm ? 0 : Math.sin(t * 1.3) * 0.04 + Math.sin(t * 17) * 0.07 * fret;
    this.fill.color.lerpColors(LANTERN_FILL, CRYSTAL_FILL, blue);
    this.fill.intensity = 0.95 - 0.3 * this.gone + 0.6 * blue;
    this.sun.color.lerpColors(LANTERN_SUN, CRYSTAL_SUN, blue);
    this.sun.intensity = 1.5 - 0.85 * this.gone + 0.6 * blue;
    this.crystalLight.position.set(this.spots.main, 2.4, 0.9);
    this.crystalLight.intensity = blue * (calm ? 15 : 15 + Math.sin(t * 1.6) * 1.5);
  }

  override dispose() {
    for (const label of [
      ...this.shelfLabels,
      ...this.digitLabels.map((d) => d.label),
      ...this.otherLabels.map((d) => d.label),
    ])
      label.texture.dispose();
    for (const pile of [...this.mainPiles, ...this.otherPiles]) pile.material.dispose();
    this.lodeMaterial.dispose();
    super.dispose();
    this.kit.dispose();
  }
}
