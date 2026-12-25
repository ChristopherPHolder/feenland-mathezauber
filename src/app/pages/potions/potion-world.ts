import {
  AdditiveBlending,
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  CylinderGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  OctahedronGeometry,
  PointLight,
  Quaternion,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  TorusGeometry,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { TextLabel } from '../../shared/three/labels';
import {
  anticipate,
  approach,
  clamp01,
  easeOutBack,
  EventCounter,
  impactSquash,
  shake,
  smooth,
  Spring,
  squashStretch,
} from '../../shared/three/motion';
import { ParticleBurst } from '../../shared/three/particles';
import { Stage } from '../../shared/three/stage';
import { StateWorld } from '../../shared/three/three-stage';
import { BREW_COLOR, buildCauldron, Cauldron, simmer, SURFACE_Y } from './potion-cauldron';
import { BOIL_COLOR, Foam } from './potion-foam';
import { FrameBottle, liquid, PotionFrame, shelfSpot } from './potion-frame';
import { Owl } from './potion-owl';
import { POUR, pourPose, PourStream } from './potion-pour';
import { PuffCloud } from './potion-puffs';
import { Workshop } from './potion-workshop';

/** Where the cauldron stands, and where the bottle shelf is. */
const POT_Z = -0.7;
const SHELF_Z = 2.1;
const SHELF_WIDTH = 6.6;
const OWL_AT = new Vector3(-3.7, 0.9, -1.8);
const OWL_TURN = 0.45;
const POP_TIME = 0.4;
const FLY_TIME = 0.45;
/** The last bottle sets off for the cauldron this long after the mix that made it. */
const POUR_DELAY = 0.55;
/** How far a pouring bottle tips, in radians. */
const TIP = 1.95;
/** How much bigger than the flat picture's bottles the 3D ones are drawn. */
const BOTTLE_SIZE = 1.2;
/** The bottle's belly centre above its base; it tips around this point. */
const BELLY = 0.68 * BOTTLE_SIZE;
const COINS = 24;
const DEG = Math.PI / 180;
/** From this share of the time gone the cauldron rattles and Olli is worried. */
const RATTLE = 0.72;

const DONE_COLOR = new Color('#ffb42e');
const FIZZ_COLOR = new Color('#7d7896');
const BASE_COLOR = new Color(BREW_COLOR);
const STEAM = ['#fff7e0', '#ffd6f0', '#fff0a8', '#e6dcff'];

/** What must stay on screen: Olli and its stump, the number sign, the shelf and its bottles. */
const FRAME_POINTS: readonly Vector3[] = [
  new Vector3(-4.3, 0, -1.8),
  new Vector3(-3.7, 3.05, -1.8),
  new Vector3(0, 3.55, POT_Z),
  new Vector3(-3.7, 0, SHELF_Z + 0.7),
  new Vector3(3.7, 0, SHELF_Z + 0.7),
  new Vector3(-SHELF_WIDTH / 2, 1.7, SHELF_Z),
  new Vector3(SHELF_WIDTH / 2, 1.7, SHELF_Z),
  new Vector3(3.2, 0, -1.6),
  // The top of a bottle pouring over the rim.
  new Vector3(1.9, 3.6, POT_Z + 0.25),
];

interface Leaving {
  readonly start: number;
  readonly fromX: number;
  readonly fromY: number;
  readonly toX: number;
  readonly toY: number;
  readonly tilt: number;
}

interface Pour {
  readonly start: number;
  readonly fromX: number;
  /** +1 pours from the right of the cauldron, -1 from the left. */
  readonly side: number;
  landed: boolean;
  judged: boolean;
  dripAt: number;
}

interface BottleView {
  readonly id: number;
  readonly group: Group;
  /** Tips around the belly. */
  readonly body: Group;
  /** The potion inside: it stays level and sloshes. */
  readonly potion: Mesh;
  readonly glass: MeshStandardMaterial;
  readonly potionMaterial: MeshStandardMaterial;
  readonly tag: Sprite;
  readonly cork: Mesh;
  readonly color: Color;
  x: number;
  born: number;
  readonly lift: Spring;
  readonly slosh: Spring;
  lastX: number;
  lastY: number;
  picked: boolean;
  /** A freshly mixed bottle splashes as it appears. */
  splash: boolean;
  leaving?: Leaving;
  pourAt?: number;
  pour?: Pour;
  /** A dead-end mix: the new bottle fizzes on the shelf. */
  fizzAt?: number;
}

/**
 * Olli's potion workshop in 3D: a sloshing, bubbling cauldron with the potion number over it,
 * Olli the owl on a stump, candles, shelves of jars and the bottles on the shelf in front.
 * Picked bottles hop up with their potion sloshing, mixed bottles arc into each other, and
 * the last one flies over the rim, tips and pours a stream in. A right potion glows, swirls
 * and puffs sparkly steam; a fizzle gives a kind grey puff. It never decides anything.
 */
export class PotionWorld extends Stage implements StateWorld<PotionFrame> {
  private frame?: PotionFrame;
  private potion = -1;
  private readonly bottles = new Map<number, BottleView>();
  /** Bottles already poured into the cauldron: they stay gone while the game still lists them. */
  private readonly poured = new Set<number>();
  private readonly glassShape: BufferGeometry;
  private readonly potionShape: BufferGeometry;
  private readonly corkShape = new CylinderGeometry(0.15, 0.13, 0.16, 18);
  private readonly shineShape = new SphereGeometry(0.452, 10, 8, 0.7, 0.4, 0.55, 0.55);
  private readonly corkMaterial = new MeshStandardMaterial({ color: '#b98a5a', roughness: 0.8 });
  private readonly shineMaterial = new MeshBasicMaterial({
    color: '#ffffff',
    transparent: true,
    opacity: 0.38,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  private readonly potLight = new PointLight(BREW_COLOR, 5, 7);
  private readonly cauldron: Cauldron;
  private readonly foam = new Foam();
  /** How hot the brew is: the share of the time gone, and none of it once a potion is right. */
  private heat = 0;
  private boiled = false;
  private boiledAt = -10;
  private boilDue = 0;
  /** The time track lies across the top of the board: the picture starts below it. */
  private timed = false;
  private readonly signLabel = new TextLabel('0', {
    fill: '#ffd23f',
    border: '#8a5a00',
    width: 224,
    height: 160,
    radius: 0.35,
  });
  private readonly sign: Sprite;
  private readonly signPop = new Spring(1, { frequency: 3, damping: 0.3 });
  private readonly sparkle: Mesh;
  private sparkleWas: PotionFrame['sparkle'] = 'none';
  private readonly owl = new Owl();
  private readonly workshop = new Workshop();
  private readonly stream = new PourStream();
  private readonly sparkles = new ParticleBurst({
    capacity: 140,
    size: 0.16,
    glow: true,
    gravity: 0.4,
    drag: 1.4,
  });
  private readonly splashes = new ParticleBurst({
    capacity: 60,
    size: 0.1,
    gravity: -7,
    drag: 0.5,
  });
  private readonly steam = new PuffCloud(56, 0.9);
  /** The steam of a hot brew, behind the number over the cauldron. */
  private readonly boil = new PuffCloud(64, 0.8);
  private readonly halo: Sprite;
  private readonly coins: InstancedMesh;
  private readonly coinPos = new Float32Array(COINS * 3);
  private readonly coinVel = new Float32Array(COINS * 3);
  private readonly coinBorn = new Float32Array(COINS).fill(-10);
  private readonly fizzles = new EventCounter();
  private readonly brews = new EventCounter();
  /** The verdict shown in the cauldron, once the pour has landed. */
  private verdict: 'right' | 'wrong' | null = null;
  private verdictAt = -10;
  private steamDue = 0;
  private readonly liquidColor = new Color(BREW_COLOR);
  private readonly goal = new Color();
  private readonly pourTint = new Color();
  private pourMix = 0;
  private pouring = false;
  private glow = 0.75;
  private swirl = 0.35;
  private lastMade: number | null = null;
  private readonly mouth = new Vector3();
  private readonly landing = new Vector3();
  private readonly probe = new Vector3();
  private readonly matrix = new Matrix4();
  private readonly spin = new Quaternion();
  private readonly coinScale = new Vector3();
  private readonly coinAt = new Vector3();
  private readonly axis = new Vector3(1, 0.3, 0.2).normalize();

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { shadows: true, fov: 40 });
    this.fill.intensity = 1.15;
    this.sun.intensity = 2;
    this.sun.position.set(-3, 10, 8);
    this.scene.add(this.workshop.group);

    // The bottle shapes: a round belly with a neck and lip, and the potion inside it.
    const belly = new SphereGeometry(0.44, 28, 20);
    const neck = new CylinderGeometry(0.13, 0.15, 0.36, 18, 1, true);
    neck.translate(0, 0.57, 0);
    const lip = new TorusGeometry(0.135, 0.03, 8, 18);
    lip.rotateX(Math.PI / 2);
    lip.translate(0, 0.75, 0);
    this.glassShape = mergeGeometries([
      belly.toNonIndexed(),
      neck.toNonIndexed(),
      lip.toNonIndexed(),
    ])!;
    belly.dispose();
    neck.dispose();
    lip.dispose();
    const cap = new SphereGeometry(0.385, 28, 16, 0, Math.PI * 2, Math.PI * 0.42);
    const top = new CircleGeometry(0.385 * Math.sin(Math.PI * 0.42), 28);
    top.rotateX(-Math.PI / 2);
    top.translate(0, 0.385 * Math.cos(Math.PI * 0.42), 0);
    this.potionShape = mergeGeometries([cap.toNonIndexed(), top.toNonIndexed()])!;
    cap.dispose();
    top.dispose();

    // The shelf: a plank with a rounded front edge.
    const wood = new MeshStandardMaterial({ color: '#9b6a38', roughness: 0.8 });
    const plank = new Mesh(new BoxGeometry(SHELF_WIDTH + 0.6, 0.24, 1.3), wood);
    plank.position.set(0, 0.12, SHELF_Z);
    const shelf = new Mesh(new CylinderGeometry(0.13, 0.13, SHELF_WIDTH + 0.6, 16), wood);
    shelf.rotation.z = Math.PI / 2;
    shelf.position.set(0, 0.12, SHELF_Z + 0.65);
    shelf.receiveShadow = plank.receiveShadow = true;
    plank.castShadow = true;
    this.scene.add(shelf, plank);

    // The cauldron, shared with the loading scene.
    this.cauldron = buildCauldron();
    this.potLight.position.set(0, 2.3, 0);
    this.cauldron.group.add(this.potLight, this.foam.group);
    this.cauldron.group.position.set(0, 0, POT_Z);
    this.scene.add(this.cauldron.group);

    // The glow over a right potion.
    this.halo = new Sprite(
      new SpriteMaterial({
        map: haloTexture(),
        color: '#ffd23f',
        blending: AdditiveBlending,
        depthWrite: false,
        transparent: true,
        opacity: 0,
      }),
    );
    this.halo.position.set(0, SURFACE_Y + 0.5, POT_Z);
    this.halo.scale.set(4.6, 3.6, 1);

    // The potion number floats over the cauldron, with the hourglass sparkle beside it.
    this.sign = new Sprite(new SpriteMaterial({ map: this.signLabel.texture, transparent: true }));
    this.sign.scale.set(1.25, 0.9, 1);
    this.sign.position.set(0, 3.0, POT_Z);
    this.sign.renderOrder = 5;
    this.sparkle = new Mesh(
      new OctahedronGeometry(0.2),
      new MeshStandardMaterial({
        color: '#ff9ad5',
        emissive: '#c2187a',
        emissiveIntensity: 0.8,
        transparent: true,
      }),
    );
    this.sparkle.position.set(0.95, 3.25, POT_Z);

    this.coins = new InstancedMesh(
      new CylinderGeometry(0.11, 0.11, 0.04, 16),
      new MeshStandardMaterial({
        color: '#ffcf33',
        metalness: 0.6,
        roughness: 0.3,
        emissive: '#5a3c00',
      }),
      COINS,
    );
    this.coins.frustumCulled = false;
    this.matrix.makeScale(0, 0, 0);
    for (let i = 0; i < COINS; i++) this.coins.setMatrixAt(i, this.matrix);

    this.owl.group.position.copy(OWL_AT);
    this.owl.group.rotation.y = OWL_TURN;
    this.scene.add(
      this.halo,
      this.sign,
      this.sparkle,
      this.owl.group,
      this.stream.mesh,
      this.sparkles,
      this.splashes,
      this.steam,
      this.boil,
      this.coins,
    );
  }

  setState(frame: PotionFrame) {
    this.frame = frame;
    if (frame.potion !== this.potion) {
      this.potion = frame.potion;
      for (const view of [...this.bottles.values()]) this.disposeBottle(view);
      this.poured.clear();
      frame.bottles.forEach((bottle, index) =>
        this.addBottle(bottle, frame, this.elapsed + index * 0.08),
      );
      this.verdict = null;
      this.pourMix = 0;
      this.cauldron.liquid.slosh.reset();
      this.cauldron.liquid.slosh.kick(0.15, 0.08);
    } else {
      this.syncBottles(frame);
    }
    const fizzed = this.fizzles.take(frame.fizzles) > 0;
    const brewed = this.brews.take(frame.brews) > 0;
    if (brewed || (fizzed && frame.bottles.length === 1)) {
      // The last bottle pours itself into the cauldron.
      for (const view of this.bottles.values())
        if (!view.leaving && !view.pour) view.pourAt = this.elapsed + POUR_DELAY;
    } else if (fizzed && this.lastMade !== null) {
      // A dead end: the bottle just mixed fizzes on the shelf; the cauldron stays out of it.
      const made = this.bottles.get(this.lastMade);
      if (made) made.fizzAt = Math.max(this.elapsed, made.born) + POP_TIME;
    }
    if (!frame.fizzing && !frame.brewed && this.verdict) this.verdict = null;
    if (this.timed !== (frame.time !== null)) {
      this.timed = frame.time !== null;
      this.layout(this.width / this.height);
    }
    this.signLabel.update(String(frame.target));
    this.cauldron.group.scale.setScalar(frame.big ? 1.12 : 1);
    this.sparkle.visible = frame.sparkle !== 'none';
    const sparkle = this.sparkle.material as MeshStandardMaterial;
    if (frame.sparkle === 'faded' && this.sparkleWas === 'shining') {
      // The sand ran out: the sparkle goes off in a grey puff and stays dull.
      const { x, y, z } = this.sparkle.position;
      this.steam.puff(x, y, z, '#b7aed0', 10, 0.35, 0.7, { speed: 0.6 });
      this.sparkles.burst({ x, y, z }, '#d8d2ea', 10, { speed: 1.4, life: 0.6 });
    }
    this.sparkleWas = frame.sparkle;
    sparkle.opacity = frame.sparkle === 'faded' ? 0.35 : 1;
    sparkle.color.set(frame.sparkle === 'faded' ? '#9a93b0' : '#ff9ad5');
    sparkle.emissiveIntensity = frame.sparkle === 'faded' ? 0 : 0.8;
    this.draw();
  }

  protected override layout(aspect: number) {
    this.camera.clearViewOffset();
    super.layout(aspect);
    // As close as fits Olli, the sign and the shelf, then shifted so they sit in the middle.
    const { width, height } = this;
    const inset = this.timed ? (height < 330 || width < 480 ? 40 : 50) : 0;
    const room = { x: width * 0.94, y: (height - inset) * (inset ? 0.95 : 0.9) };
    // Tall screens look down more steeply, so the floor between cauldron and shelf fills them.
    const pitch = 24 + 20 * Math.max(0, Math.min(1, (1.5 - aspect) / 0.8));
    let distance = 7;
    let box = this.aim(distance, pitch);
    while ((box.right - box.left > room.x || box.bottom - box.top > room.y) && distance < 80) {
      distance *= 1.03;
      box = this.aim(distance, pitch);
    }
    const dx = (box.left + box.right) / 2 - width / 2;
    // A little more room above for the steam and the sign's bob.
    const dy = (box.top + box.bottom) / 2 - (height + inset) / 2 + height * 0.015;
    this.camera.setViewOffset(width, height, dx, dy, width, height);
  }

  /** Puts the camera `distance` away and returns the framed points' box on screen, in pixels. */
  private aim(distance: number, pitch: number) {
    const camera = this.camera;
    camera.position.set(
      0,
      1.3 + Math.sin(pitch * DEG) * distance,
      0.4 + Math.cos(pitch * DEG) * distance,
    );
    camera.lookAt(0, 1.3, 0.4);
    camera.updateMatrixWorld();
    const box = { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity };
    for (const point of FRAME_POINTS) {
      const { x, y } = this.probe.copy(point).project(camera);
      const px = ((x + 1) / 2) * this.width;
      const py = ((1 - y) / 2) * this.height;
      box.left = Math.min(box.left, px);
      box.right = Math.max(box.right, px);
      box.top = Math.min(box.top, py);
      box.bottom = Math.max(box.bottom, py);
    }
    return box;
  }

  protected update(dt: number, t: number) {
    const frame = this.frame;
    if (!frame) return;
    const calm = this.calm;
    let watching: number | null = null;
    let pouring: BottleView | null = null;

    for (const view of [...this.bottles.values()]) {
      if (view.pour) {
        pouring = view;
        this.updatePour(view, t, calm);
        continue;
      }
      if (view.leaving) {
        this.updateLeaving(view, t);
        continue;
      }
      if (view.pourAt !== undefined && t >= view.pourAt) {
        view.pour = {
          start: t,
          fromX: view.group.position.x,
          side: view.x < 0 ? -1 : 1,
          landed: false,
          judged: false,
          dripAt: 0,
        };
        this.poured.add(view.id);
        pouring = view;
        this.updatePour(view, t, calm);
        continue;
      }
      this.updateShelfBottle(view, dt, t, calm);
      if (view.picked) watching = this.lookAt(view.group.position.x, SHELF_Z);
    }
    this.pouring = !!pouring;
    if (!pouring) this.stream.update(this.mouth, this.landing, 0, 0, t, calm);
    this.heatUp(frame, dt, t, calm);
    if (pouring || (this.verdict && t - this.verdictAt < 1.5)) watching = this.lookAt(0, POT_Z);
    else if (watching === null && this.worry > 0.1) watching = this.lookAt(0, POT_Z);

    this.updatePotion(dt, t, frame, calm);
    this.updateCoins(dt, t);
    this.sparkles.update(dt);
    this.splashes.update(dt);
    this.steam.update(dt, this.renderer, this.camera);
    this.boil.update(dt, this.renderer, this.camera);

    const pop = this.signPop.step(dt, 1);
    this.sign.scale.set(1.25 * pop, 0.9 * pop, 1);
    this.sign.position.y = 3.0 + (calm ? 0 : Math.sin(t * 2) * 0.05);
    this.sparkle.rotation.y += dt * (calm ? 0 : 1.5);
    this.owl.update(dt, t, calm, watching, this.worry);
    this.workshop.update(dt, t, calm);
  }

  /** From 0 to 1 over the last stretch of the time. */
  private get worry() {
    return this.boiled ? 0 : clamp01((this.heat - RATTLE) / (1 - RATTLE));
  }

  /**
   * The time as a brew that gets too hot: foam closes over the potion, it turns green, steams and
   * rattles, and when the time is up it boils over, down the pot and onto Olli. The right potion
   * calms it.
   */
  private heatUp(frame: PotionFrame, dt: number, t: number, calm: boolean) {
    const calmed = frame.time === null || (this.verdict === 'right' && frame.brewed);
    const goal = calmed ? 0 : 1 - frame.time!;
    this.heat = calm ? goal : approach(this.heat, goal, goal < this.heat ? 5 : 3, dt);
    const over = !calmed && frame.time === 0;
    if (over !== this.boiled) {
      this.boiled = over;
      this.boiledAt = t;
      this.owl.splash(over, t);
      if (over && !calm) this.boilOver(t);
      else if (!calm) this.washAway();
    }
    this.foam.update(dt, t, this.heat, over, calm);
    if (calm || this.heat < 0.12) return;
    // It steams: a wisp now and then, thick clouds near the end.
    this.boilDue += dt * (over ? 5 : 1 + 13 * this.heat * this.heat);
    const scale = this.cauldron.group.scale.x;
    while (this.boilDue >= 1) {
      this.boilDue -= 1;
      const angle = Math.random() * Math.PI * 2;
      const r = Math.random() * 0.95 * scale;
      this.boil.puff(
        Math.cos(angle) * r,
        (SURFACE_Y + 0.25) * scale,
        POT_Z + Math.sin(angle) * r,
        this.heat > 0.6 ? '#cdeeb0' : '#d9d2f0',
        1,
        0.5 + 0.5 * this.heat,
        0.2 + 0.25 * this.heat,
        { speed: 0.5 + 0.7 * this.heat, life: 1.5, spread: 0.15 },
      );
    }
  }

  /** Whoosh: green foam shoots up, steam bursts out, the bottles hop on the shelf. */
  private boilOver(t: number) {
    const scale = this.cauldron.group.scale.x;
    const at = { x: 0, y: (SURFACE_Y + 0.3) * scale, z: POT_Z };
    this.splashes.burst(at, '#b6f25c', 60, { speed: 5.2, spread: 0.7, life: 1 });
    this.boil.puff(at.x, at.y, at.z, '#c4f08c', 22, 1.3, 0.62, {
      speed: 2.1,
      life: 1.7,
      spread: 0.8,
    });
    this.cauldron.liquid.slosh.drop(0, 0, t, 0.12);
    this.cauldron.liquid.slosh.kick(0.3, 0.2);
    this.signPop.kick(4.5);
    for (const view of this.bottles.values()) {
      view.lift.kick(3.2);
      view.slosh.kick(view.x < 0 ? -4 : 4);
    }
  }

  /** The right potion went in: the foam bursts into sparkles, on the pot and on Olli. */
  private washAway() {
    const scale = this.cauldron.group.scale.x;
    this.sparkles.burst({ x: 0, y: SURFACE_Y * scale, z: POT_Z + 1 }, '#d6ff9c', 26, {
      speed: 2.6,
      spread: 1.1,
      life: 0.9,
    });
    this.sparkles.burst({ x: OWL_AT.x, y: OWL_AT.y + 1.2, z: OWL_AT.z + 0.4 }, '#eaffc4', 14, {
      speed: 2,
      spread: 0.4,
      life: 0.8,
    });
  }

  /** The turn of Olli's head that looks at (x, z) on the floor. */
  private lookAt(x: number, z: number) {
    const turn = Math.atan2(x - OWL_AT.x, z - OWL_AT.z) - OWL_TURN;
    return Math.max(-1.1, Math.min(1.1, turn));
  }

  /** A bottle on the shelf: pops in, hops up when picked, slides along, its potion sloshing. */
  private updateShelfBottle(view: BottleView, dt: number, t: number, calm: boolean) {
    const frame = this.frame!;
    const group = view.group;
    const age = t - view.born;
    if (view.splash && age >= POP_TIME * 0.4) {
      view.splash = false;
      this.splashes.burst({ x: view.x, y: 1.2, z: SHELF_Z }, view.color, 12, {
        speed: 2.2,
        spread: 0.35,
        life: 0.55,
      });
      this.sparkles.burst({ x: view.x, y: 1.2, z: SHELF_Z }, '#fff3b0', 8, {
        speed: 1.6,
        life: 0.7,
      });
      view.slosh.kick(4);
    }
    const picked = view.id === frame.picked;
    if (picked !== view.picked) {
      view.picked = picked;
      view.slosh.kick(picked ? -3 : 2.5);
    }
    const lift = view.lift.step(dt, picked ? 0.5 : 0);
    group.position.x += (view.x - group.position.x) * Math.min(1, dt * 8);
    const bob = calm || !picked ? 0 : Math.sin(t * 5) * 0.05;
    group.position.y = Math.max(0, lift + bob);
    group.position.z = SHELF_Z;
    // Pops in with an overshoot, then a soft squash as it settles.
    const grow = age < 0 ? 0.001 : Math.max(0.001, easeOutBack(age / POP_TIME));
    const stretch = impactSquash(t, view.born + POP_TIME * 0.7, 0.14, 0.45);
    squashStretch(stretch, group.scale).x *= grow;
    group.scale.y *= grow;
    group.scale.z *= grow;
    // A dead-end mix wobbles and puffs grey.
    view.body.rotation.z = view.fizzAt === undefined ? 0 : shake(t, view.fizzAt, 0.7, 0.14);
    if (view.fizzAt !== undefined && t >= view.fizzAt && t - dt < view.fizzAt) {
      this.steam.puff(view.x, 1.3, SHELF_Z, '#d8d4e6', 10, 0.6, 0.75, { speed: 0.55 });
    }
    // The potion lags behind the bottle's movement and swings back.
    const vx = dt > 0 ? (group.position.x - view.lastX) / dt : 0;
    const vy = dt > 0 ? (group.position.y - view.lastY) / dt : 0;
    view.lastX = group.position.x;
    view.lastY = group.position.y;
    const lean = Math.max(-0.5, Math.min(0.5, vx * 0.09 + (calm ? 0 : vy * 0.02)));
    view.potion.rotation.z = view.slosh.step(dt, lean) - view.body.rotation.z;
    view.glass.emissiveIntensity = picked ? 0.9 : 0;
  }

  /** A bottle leaving the shelf: arcs to where it pours, tipping, and shrinks away. */
  private updateLeaving(view: BottleView, t: number) {
    const leaving = view.leaving!;
    const progress = Math.min(1, (t - leaving.start) / FLY_TIME);
    const eased = smooth(progress);
    const group = view.group;
    group.position.x = leaving.fromX + (leaving.toX - leaving.fromX) * eased;
    group.position.y =
      leaving.fromY + (leaving.toY - leaving.fromY) * eased + Math.sin(progress * Math.PI) * 0.7;
    group.position.z = SHELF_Z;
    view.body.rotation.z = leaving.tilt * 1.4 * anticipate(progress, 0.3, 0.15);
    view.potion.rotation.z = -view.body.rotation.z * 0.6;
    const size = Math.max(0.001, 1 - smooth((progress - 0.55) / 0.45));
    group.scale.setScalar(size);
    if (progress >= 1) this.disposeBottle(view);
  }

  /** The last bottle: crouch, fly over the rim, tip, pour a stream in, fade away. */
  private updatePour(view: BottleView, t: number, calm: boolean) {
    const pour = view.pour!;
    const age = t - pour.start;
    const pose = pourPose(age);
    const scale = this.cauldron.group.scale.x;
    const toX = pour.side * 1.6 * scale;
    const toY = (SURFACE_Y + 1.25) * scale - BELLY;
    const group = view.group;
    group.position.x = pour.fromX + (toX - pour.fromX) * pose.travel;
    group.position.y =
      toY * pose.travel + Math.sin(pose.travel * Math.PI) * 1.1 - pose.crouch * 0.06;
    group.position.z = SHELF_Z + (POT_Z + 0.25 - SHELF_Z) * pose.travel;
    const flight = Math.sin(pose.travel * Math.PI);
    squashStretch((1 - 0.16 * pose.crouch + 0.1 * flight) * 1, group.scale);
    group.scale.multiplyScalar(Math.max(0.001, pose.scale));
    view.body.rotation.z = pour.side * pose.tip * TIP;
    // The potion stays level in the tipping bottle and drains away.
    view.potion.rotation.z = -view.body.rotation.z;
    view.potion.scale.setScalar(Math.max(0.05, 1 - pose.poured * 0.75));
    view.glass.emissiveIntensity = 0;
    view.tag.visible = pose.travel < 0.6;
    // The cork pops off just before the bottle tips, and spins away.
    const popped = age - POUR.tipStart;
    view.cork.visible = popped < 0.45;
    if (popped >= 0) {
      view.cork.position.set(pour.side * popped * 0.9, 0.8 + popped * 2.2 - popped * popped * 5, 0);
      view.cork.rotation.z = pour.side * popped * 14;
    }

    group.updateMatrixWorld(true);
    this.mouth.set(0, 0.75, 0);
    view.body.localToWorld(this.mouth);
    const liquid = this.cauldron.liquid;
    const landX = pour.side * 0.32;
    this.landing.set(landX * scale, liquid.heightAt(landX, 0, t) * scale, POT_Z);
    this.stream.mesh.material.color.copy(view.color);
    this.stream.mesh.material.emissive.copy(view.color);
    this.stream.update(this.mouth, this.landing, pose.tail, pose.head, t, calm);

    if (!pour.landed && age >= POUR.land) {
      pour.landed = true;
      liquid.splash(landX, 0, t, view.color, 1);
      this.pourTint.copy(view.color);
    }
    if (pour.landed && age < POUR.flowEnd) {
      // The stream keeps drumming on the potion while it flows.
      this.pourMix = 0.7 * pose.poured;
      if (t >= pour.dripAt) {
        pour.dripAt = t + 0.11;
        liquid.slosh.drop(landX, 0, t, 0.025);
        liquid.droplets.burst(
          { x: landX, y: liquid.heightAt(landX, 0, t) + 0.05, z: 0 },
          view.color,
          3,
          { speed: 1.8, spread: 0.3, life: 0.45 },
        );
      }
    }
    if (!pour.judged && age >= POUR.land + 0.18) {
      pour.judged = true;
      if (this.frame?.brewed) this.celebrate();
      else this.fizz();
    }
    if (age >= POUR.done) {
      this.stream.update(this.mouth, this.landing, 0, 0, t, calm);
      this.disposeBottle(view);
    }
  }

  /** The cauldron's potion: its colour, glow, swirl, bubbles, steam and light. */
  private updatePotion(dt: number, t: number, frame: PotionFrame, calm: boolean) {
    const since = t - this.verdictAt;
    const right = this.verdict === 'right' && frame.brewed;
    const wrong = this.verdict === 'wrong' && frame.fizzing;
    if (right) this.goal.copy(DONE_COLOR);
    else if (wrong) this.goal.copy(FIZZ_COLOR);
    else if (frame.fever && !calm) this.goal.setHSL((t * 0.25) % 1, 0.7, 0.6);
    else this.goal.copy(BASE_COLOR);
    // The hotter, the greener.
    if (!right && !wrong) this.goal.lerp(BOIL_COLOR, smooth((this.heat - 0.15) / 0.75) * 0.95);
    if (this.verdict || !this.pouring) this.pourMix = approach(this.pourMix, 0, 2.5, dt);
    this.goal.lerp(this.pourTint, this.pourMix);
    this.liquidColor.lerp(this.goal, 1 - Math.exp(-6 * dt));

    // A right potion flares up and keeps glowing with a slow pulse; a fizzle goes dull.
    const flare = right ? Math.max(0, 1 - since / 0.8) : 0;
    const pulse = right && !calm ? Math.sin(t * 4) * 0.15 : 0;
    const glowGoal = right ? 0.5 + flare * 0.6 + pulse * 0.6 : wrong ? 0.3 : 0.75;
    this.glow = approach(this.glow, glowGoal, 8, dt);
    this.cauldron.liquid.paint(this.liquidColor, this.glow);
    this.potLight.color.copy(this.liquidColor);
    this.potLight.intensity = approach(
      this.potLight.intensity,
      right ? 5 + flare * 4 : wrong ? 2.5 : 5 + this.heat * 6,
      6,
      dt,
    );
    const haloMaterial = this.halo.material;
    haloMaterial.opacity = approach(
      haloMaterial.opacity,
      right ? 0.32 + flare * 0.3 + pulse * 0.5 : 0,
      5,
      dt,
    );
    const haloSize = 4.2 + flare * 1.6;
    this.halo.scale.set(haloSize, haloSize * 0.8, 1);
    this.swirl = approach(
      this.swirl,
      right ? (calm ? 0.4 : 1.2 + flare * 4) : calm ? 0 : 0.35,
      4,
      dt,
    );
    this.cauldron.group.rotation.z = shake(t, wrong ? this.verdictAt : -10, 0.8, 0.025);
    // The pot rattles on its legs near the end, and jumps when it boils over.
    const rattle = calm ? 0 : this.worry;
    this.cauldron.group.rotation.z += Math.sin(t * 41) * 0.022 * rattle;
    const jump = this.boiled && !calm ? (t - this.boiledAt) / 0.4 : 1;
    this.cauldron.group.position.y =
      jump < 1 ? Math.sin(jump * Math.PI) * 0.34 : Math.abs(Math.sin(t * 23)) * 0.045 * rattle;

    simmer(
      this.cauldron,
      dt,
      t,
      { calm, bubbles: right ? 12 : wrong ? 1.5 : 5 + this.heat * 11, swirl: this.swirl },
      1 + this.heat * 0.9,
    );

    // Sparkly steam rises from a right potion for a while.
    if (right && since < 2.2) {
      this.steamDue += dt * (calm ? 5 : 14);
      const scale = this.cauldron.group.scale.x;
      while (this.steamDue >= 1) {
        this.steamDue -= 1;
        const angle = Math.random() * Math.PI * 2;
        const r = Math.random() * 0.9 * scale;
        const x = Math.cos(angle) * r;
        const z = POT_Z + Math.sin(angle) * r;
        const y = (SURFACE_Y + 0.15) * scale;
        this.steam.puff(x, y, z, STEAM[Math.floor(Math.random() * STEAM.length)]!, 1, 0.55, 0.55, {
          speed: 0.9,
          life: 1.6,
          spread: 0.2,
        });
        this.sparkles.burst({ x, y, z }, Math.random() < 0.5 ? '#fff1a0' : '#ffd0f2', 2, {
          speed: 1.4,
          spread: 0.25,
          life: 1.1,
        });
      }
    }
  }

  private celebrate() {
    const t = this.elapsed;
    this.verdict = 'right';
    this.verdictAt = t;
    this.owl.cheer(t);
    this.signPop.kick(3.5);
    const scale = this.cauldron.group.scale.x;
    const y = (SURFACE_Y + 0.2) * scale;
    this.sparkles.burst({ x: 0, y, z: POT_Z }, '#ffe066', 36, {
      speed: 3.4,
      spread: 0.4,
      life: 1.2,
    });
    this.cauldron.liquid.slosh.drop(0, 0, t, 0.09);
    this.cauldron.liquid.slosh.kick(0.25, -0.15);
    const count = this.frame?.big ? COINS : 14;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      const speed = 1.1 + (i % 3) * 0.5;
      this.coinPos.set([0, y, POT_Z], i * 3);
      this.coinVel.set(
        [Math.cos(angle) * speed, 4.6 + (i % 4) * 0.6, Math.sin(angle) * speed],
        i * 3,
      );
      this.coinBorn[i] = t;
    }
  }

  private fizz() {
    const t = this.elapsed;
    this.verdict = 'wrong';
    this.verdictAt = t;
    this.owl.comfort(t);
    const scale = this.cauldron.group.scale.x;
    for (let i = 0; i < 9; i++) {
      const angle = (i / 9) * Math.PI * 2;
      this.steam.puff(
        Math.cos(angle) * 0.5 * scale,
        (SURFACE_Y + 0.15) * scale,
        POT_Z + Math.sin(angle) * 0.5 * scale,
        '#d8d4e6',
        1,
        0.85,
        0.75,
        { speed: 0.6, life: 1.5, spread: 0.3 },
      );
    }
    this.cauldron.liquid.slosh.kick(-0.12, 0.1);
  }

  private updateCoins(dt: number, t: number) {
    let any = false;
    for (let i = 0; i < COINS; i++) {
      const age = t - this.coinBorn[i]!;
      if (age < 0 || age > 2.2) {
        this.matrix.makeScale(0, 0, 0);
        this.coins.setMatrixAt(i, this.matrix);
        continue;
      }
      any = true;
      const p = i * 3;
      this.coinVel[p + 1]! -= 9.8 * dt;
      this.coinPos[p]! += this.coinVel[p]! * dt;
      this.coinPos[p + 1]! += this.coinVel[p + 1]! * dt;
      this.coinPos[p + 2]! += this.coinVel[p + 2]! * dt;
      if (this.coinPos[p + 1]! < 0.03) {
        // A coin lands, bounces a little and rests.
        this.coinPos[p + 1] = 0.03;
        this.coinVel[p + 1] = Math.abs(this.coinVel[p + 1]!) * 0.3;
        this.coinVel[p]! *= 0.5;
        this.coinVel[p + 2]! *= 0.5;
      }
      const size = age > 1.9 ? Math.max(0.001, (2.2 - age) / 0.3) : 1;
      this.spin.setFromAxisAngle(this.axis, age * (6 + i));
      this.coinAt.set(this.coinPos[p]!, this.coinPos[p + 1]!, this.coinPos[p + 2]!);
      this.matrix.compose(this.coinAt, this.spin, this.coinScale.setScalar(size));
      this.coins.setMatrixAt(i, this.matrix);
    }
    if (any || this.coins.visible) this.coins.instanceMatrix.needsUpdate = true;
    this.coins.visible = any;
  }

  /** Adds new bottles, sends removed ones off, and slides the rest to their new spots. */
  private syncBottles(frame: PotionFrame) {
    const ids = new Set(frame.bottles.map((bottle) => bottle.id));
    for (const id of this.poured) if (!ids.has(id)) this.poured.delete(id);
    const fresh = frame.bottles.filter(
      (bottle) => !this.bottles.has(bottle.id) && !this.poured.has(bottle.id),
    );
    const made = fresh.length === 1 ? fresh[0] : null;
    if (made) this.lastMade = made.id;
    for (const view of this.bottles.values()) {
      if (ids.has(view.id) || view.leaving || view.pour) continue;
      const from = {
        start: this.elapsed,
        fromX: view.group.position.x,
        fromY: view.group.position.y,
      };
      if (made) {
        // Mixed: both bottles hop over and pour into the new one.
        const x = this.spotX(frame.bottles.indexOf(made), frame.bottles.length);
        view.leaving = { ...from, toX: x, toY: 0.9, tilt: x < view.x ? 1 : -1 };
      } else {
        view.leaving = { ...from, toX: view.x, toY: 0, tilt: 0 };
      }
    }
    for (const bottle of fresh) {
      this.addBottle(bottle, frame, this.elapsed + (made ? FLY_TIME * 0.6 : 0));
      if (made) this.bottles.get(bottle.id)!.splash = true;
    }
    frame.bottles.forEach((bottle, index) => {
      const view = this.bottles.get(bottle.id);
      if (view && !view.leaving && !view.pour) view.x = this.spotX(index, frame.bottles.length);
    });
  }

  private spotX(index: number, count: number) {
    return (shelfSpot(index, count) - 0.5) * SHELF_WIDTH;
  }

  private addBottle(bottle: FrameBottle, frame: PotionFrame, born: number) {
    const group = new Group();
    const body = new Group();
    body.position.y = BELLY;
    body.scale.setScalar(BOTTLE_SIZE);
    const glass = new MeshStandardMaterial({
      color: '#eaf4ff',
      transparent: true,
      opacity: 0.4,
      roughness: 0.08,
      emissive: '#ffd23f',
      emissiveIntensity: 0,
      depthWrite: false,
    });
    const color = new Color(liquid(bottle.id));
    const potionMaterial = new MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.4,
      roughness: 0.3,
    });
    const potion = new Mesh(this.potionShape, potionMaterial);
    const shell = new Mesh(this.glassShape, glass);
    shell.renderOrder = 1;
    shell.castShadow = true;
    const shine = new Mesh(this.shineShape, this.shineMaterial);
    shine.renderOrder = 2;
    const cork = new Mesh(this.corkShape, this.corkMaterial);
    cork.position.y = 0.8;
    body.add(potion, shell, shine, cork);
    const label = new TextLabel(String(bottle.value), {
      fill: '#ffffff',
      border: '#b9a9e0',
      width: 192,
      height: 144,
      radius: 0.35,
    });
    const tag = new Sprite(
      new SpriteMaterial({ map: label.texture, depthTest: false, transparent: true }),
    );
    tag.scale.set(0.72, 0.54, 1);
    tag.position.set(0, 0.7, 0.6);
    tag.renderOrder = 10;
    group.add(body, tag);
    const index = frame.bottles.findIndex((item) => item.id === bottle.id);
    const x = this.spotX(index, frame.bottles.length);
    group.position.set(x, 0, SHELF_Z);
    group.scale.setScalar(0.001);
    this.scene.add(group);
    this.bottles.set(bottle.id, {
      id: bottle.id,
      group,
      body,
      potion,
      glass,
      potionMaterial,
      tag,
      cork,
      color,
      x,
      born,
      lift: new Spring(0, { frequency: 3.2, damping: 0.42 }),
      slosh: new Spring(0, { frequency: 2.3, damping: 0.18 }),
      lastX: x,
      lastY: 0,
      picked: false,
      splash: false,
    });
  }

  /** Frees a bottle's own materials and label; the shared shapes stay for the next bottles. */
  private disposeBottle(view: BottleView) {
    this.bottles.delete(view.id);
    view.group.removeFromParent();
    view.glass.dispose();
    view.potionMaterial.dispose();
    view.tag.material.map?.dispose();
    view.tag.material.dispose();
  }

  override dispose() {
    for (const view of [...this.bottles.values()]) this.disposeBottle(view);
    for (const geometry of [this.glassShape, this.potionShape, this.corkShape, this.shineShape])
      geometry.dispose();
    this.corkMaterial.dispose();
    this.shineMaterial.dispose();
    super.dispose();
  }
}

/** A soft round glow for the light over a right potion. */
function haloTexture(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const c = canvas.getContext('2d');
  if (c) {
    const glow = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    glow.addColorStop(0, 'rgba(255,255,255,0.9)');
    glow.addColorStop(0.35, 'rgba(255,255,255,0.35)');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = glow;
    c.fillRect(0, 0, 128, 128);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}
