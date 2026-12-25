import {
  CanvasTexture,
  CircleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  Fog,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  OctahedronGeometry,
  PointLight,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  TorusGeometry,
  Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { TextLabel } from '../../shared/three/labels';
import {
  approach,
  clamp01,
  EventCounter,
  impactSquash,
  Spring,
  squashStretch,
} from '../../shared/three/motion';
import { ParticleShape, ParticleSystem } from '../../shared/three/particles';
import { disposeTree, Stage } from '../../shared/three/stage';
import { StateWorld } from '../../shared/three/three-stage';
import { FLOOR_Y, TORCH_HEIGHT, TORCH_X, TORCH_Z, TreasureCave } from './lock-cave';
import { buildChest, ChestModel } from './lock-chest';
import { dialDegrees, dialNumbers, labelStep, LockFrame } from './lock-frame';
import { CaveBats, CaveSand, TREMBLE } from './lock-sand';
import { DustMotes, lightShaft, TreasureSpill } from './lock-fx';
import {
  cheerLeap,
  chestJiggle,
  chestOpening,
  ChestPose,
  HOP_TIME,
  HopPose,
  hopPose,
  landing,
  OUCH_HOLD,
  RATTLE_TIME,
  tilePress,
  turnTo,
} from './lock-motion';
import { buildPip, PipModel } from '../../shared/three/pip';

/** Where the cave goes on past the light. */
const CAVE_DARK = '#1a1230';
const RING = 3.2;
/** Where the chest stands, a little toward the camera so the back tiles show. */
const CHEST_Z = 0.35;
/** How high Pip hovers over a tile. */
const HOVER = 0.3;
/** How long Pip cheers once the lid pops. */
const CHEER_TIME = 1.1;
/** The camera looks down at this angle, in degrees: low enough to see the cave behind. */
const ELEVATION = 54;
/** Share of the screen (normalised units) the dial's outline may fill. */
const FILL_X = 0.94;
const FILL_Y = 0.9;
const LID_OPEN = -1.95;

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

/** Where a number sits on the ring, on the table plane (x right, z toward the camera). */
function ringPoint(value: number, max: number, radius = RING): [number, number] {
  return ringInto([0, 0], value, max, radius);
}

/** `ringPoint` without allocating, for every frame. */
function ringInto(out: [number, number], value: number, max: number, radius = RING) {
  const angle = toRadians(dialDegrees(value, max));
  out[0] = radius * Math.sin(angle);
  out[1] = -radius * Math.cos(angle);
  return out;
}

/** Burst settings, made once rather than on every burst. */
interface Burst {
  readonly speed: number;
  readonly life: number;
  /** 1 sprays every way, 0.5 only upwards. */
  readonly spread: number;
  readonly size: number;
  readonly shape: number;
}
const OUCH: Burst = { speed: 2, life: 0.6, spread: 1, size: 0.2, shape: ParticleShape.Puff };
const GEM: Burst = { speed: 2.4, life: 0.7, spread: 1, size: 0.2, shape: ParticleShape.Sparkle };
const CLUNK: Burst = {
  speed: 1.8,
  life: 0.45,
  spread: 0.45,
  size: 0.16,
  shape: ParticleShape.Glow,
};
const POP: Burst = { speed: 4.2, life: 0.9, spread: 0.5, size: 0.24, shape: ParticleShape.Sparkle };

/** Height of whatever a falling coin lands on, at a distance `r` from the dial's middle. */
function groundAt(r: number): number {
  if (r < RING - 0.4) return 0.012;
  if (r < RING + 0.42) return 0.16;
  if (r < RING + 1.2) return 0.0;
  return FLOOR_Y;
}

interface Hop {
  from: number;
  to: number;
  start: number;
  /** Ends on a thorn, so no clunk and glint on landing. */
  thorn: boolean;
  landed: boolean;
}

/** Points on the dial's outline that the camera keeps in view. */
const OUTLINE: readonly Vector3[] = [
  ...Array.from({ length: 32 }, (_, index) => {
    const angle = (index / 32) * Math.PI * 2;
    const radius = RING + 1.3;
    return [
      new Vector3(radius * Math.sin(angle), -0.4, radius * Math.cos(angle)),
      new Vector3(radius * Math.sin(angle), 0.1, radius * Math.cos(angle)),
    ];
  }).flat(),
  new Vector3(0, 3.0, CHEST_Z),
  // The torch flames behind the dial's top corners.
  new Vector3(-TORCH_X, FLOOR_Y + TORCH_HEIGHT + 0.8, TORCH_Z),
  new Vector3(TORCH_X, FLOOR_Y + TORCH_HEIGHT + 0.8, TORCH_Z),
];

/**
 * The treasure lock in 3D: a stone dial of number tiles in a torch-lit treasure cave, a
 * brass dial face that swings round to Pip with weight, a treasure chest with a padlock in
 * the middle, and Pip the firefly hopping from tile to tile. Each landing clunks the tile
 * down with a glint; a thorn makes the chest jiggle shut; the right number makes the chest
 * rattle, fling its lid open and spill coins and gems. It draws the game's frame and never
 * decides anything.
 */
export class LockWorld extends Stage implements StateWorld<LockFrame> {
  private frame?: LockFrame;
  private dialKey = '';
  private readonly dial = new Group();
  private readonly face = new Group();
  private readonly faceSpring = new Spring(0, { frequency: 1.6, damping: 0.42 });
  private tiles: InstancedMesh[] = [];
  /** For each number: which tile mesh and instance draws it, and its resting height. */
  private tileSlot: { mesh: number; index: number; y: number }[] = [];
  private readonly tileDummy = new Object3D();
  private pressed = -1;
  private pressedAt = -10;

  private readonly pip: PipModel;
  private readonly pipLight = new PointLight('#ffd966', 5, 5, 1.6);
  private readonly pipLabel = new TextLabel('0', {
    fill: '#fff8d6',
    border: '#b77f00',
    width: 192,
    height: 128,
    radius: 0.45,
  });
  private readonly pipTag: Sprite;
  private readonly yaw = new Spring(0, { frequency: 3.2, damping: 0.6 });
  private shown = 0;
  private hop?: Hop;
  /** The last hop onto a thorn, so the hop back can wait for Pip's "ouch". */
  private thornHop?: Hop;
  private landedAt = -10;
  private tagged = -1;

  private readonly chest: ChestModel;
  private readonly lidSpring = new Spring(0, { frequency: 2.4, damping: 0.3 });
  private readonly swingX = new Spring(0, { frequency: 1.8, damping: 0.18 });
  private readonly swingZ = new Spring(0, { frequency: 1.8, damping: 0.18 });
  private readonly shackleSpring = new Spring(0, { frequency: 3, damping: 0.4 });
  private readonly plateLabel = new TextLabel('0', {
    fill: '#ffd23f',
    border: '#8a5a00',
    width: 192,
    height: 128,
    radius: 0.3,
  });
  /** The keyhole number floats over the chest, big enough to read from across the table. */
  private readonly signLabel = new TextLabel('0', {
    fill: '#ffd23f',
    border: '#8a5a00',
    width: 224,
    height: 160,
    radius: 0.35,
  });
  private readonly sign: Sprite;
  private readonly keyhole = new Group();
  private readonly halo: Mesh<TorusGeometry, MeshBasicMaterial>;
  /** A warm light inside the chest that flares as the lid flies open. */
  private readonly treasureLight = new PointLight('#ffcc33', 0, 7, 1.5);
  private readonly shaft = lightShaft();
  private readonly spill = new TreasureSpill(groundAt);
  private readonly cave = new TreasureCave();
  private readonly dust = new DustMotes();
  /** The time: sand that piles up round the chest, and the bats it wakes in the end. */
  private readonly sand = new CaveSand(CHEST_Z);
  private readonly bats = new CaveBats({
    x: TORCH_X + 0.15,
    y: FLOOR_Y + TORCH_HEIGHT + 0.75,
    z: TORCH_Z,
  });
  private gone: number | null = null;
  private buried = false;
  private buriedAt = -10;
  private fire = 1;
  private readonly crystalBright = new Color('#ff9ad5');
  private readonly crystalPale = new Color('#a59fbd');
  /** The time track lies across the top of the board: the picture starts below it. */
  private timed = false;
  /** Sparks, puffs and glints share one draw call. */
  private readonly fx = new ParticleSystem({ capacity: 128, blending: 'additive' });
  private nextGlint = 0;
  private gem?: Mesh;
  private gemGoneAt = Infinity;
  private gemAt = -10;
  private openedAt = -10;
  private popped = false;
  private prickedAt = -10;
  /** Which events already played their one-off effects. */
  private prickFx = -10;
  private gemFx = -10;

  private readonly hops = new EventCounter();
  private readonly pricks = new EventCounter();
  private readonly gems = new EventCounter();
  private readonly glowColor = new Color('#ffb800');
  private readonly ouchColor = new Color('#ff3d84');
  private readonly gemColor = new Color('#5fe2ff');
  private readonly feverColor = new Color('#ff8fd0');
  private readonly warmLight = new Color('#ffd966');
  private readonly lanternColor = new Color('#fff0a0');
  private readonly feverLight = new Color('#ff7ac8');
  private readonly spot = new Vector3();
  private readonly ring: [number, number] = [0, 0];
  private readonly hopPose: HopPose = { along: 0, lift: 0, stretch: 1, flying: false };
  private readonly chestPose: ChestPose = { rock: 0, stretch: 1, lift: 0, popped: false };

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { shadows: true, fov: 36, shadowSoftness: 3, background: CAVE_DARK });
    this.scene.fog = new Fog(CAVE_DARK, 18, 36);
    // Cave light: a cool dim ambience, a warm beam from a crack overhead and two torches.
    this.fill.color.set('#8d7fd0');
    this.fill.intensity = 1.05;
    this.sun.color.set('#ffe6bd');
    this.sun.intensity = 1.9;
    this.sun.position.set(2.5, 12, 5);
    const shadow = this.sun.shadow.camera;
    shadow.left = shadow.bottom = -6;
    shadow.right = shadow.top = 6;
    shadow.near = 2;
    shadow.far = 30;
    shadow.updateProjectionMatrix();
    this.sun.shadow.bias = -0.0008;

    // The stone base with its gold rim.
    const base = new Mesh(
      new CylinderGeometry(RING + 1.15, RING + 1.3, 0.4, 72),
      new MeshStandardMaterial({ color: '#43358a', roughness: 0.8 }),
    );
    base.position.y = -0.2;
    base.receiveShadow = true;
    const rim = new Mesh(
      new TorusGeometry(RING + 1.2, 0.08, 10, 96),
      new MeshStandardMaterial({
        color: '#e0b24c',
        metalness: 0.75,
        roughness: 0.3,
        emissive: '#3a2400',
      }),
    );
    rim.rotation.x = Math.PI / 2;

    // The dial face: an engraved disc with a gold pointer that swings round to Pip.
    const disc = new Mesh(
      new CircleGeometry(RING - 0.55, 72),
      new MeshStandardMaterial({ map: faceTexture(), roughness: 0.75, metalness: 0.1 }),
    );
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = 0.012;
    disc.receiveShadow = true;
    const pointer = new Mesh(
      mergeGeometries([
        new ConeGeometry(0.2, 0.5, 4)
          .rotateX(-Math.PI / 2)
          .scale(1, 0.35, 1)
          .translate(0, 0.05, -(RING - 0.88))
          .toNonIndexed(),
        new CylinderGeometry(0.05, 0.05, 0.06, 10)
          .translate(0, 0.04, -(RING - 1.15))
          .toNonIndexed(),
      ]),
      new MeshStandardMaterial({
        color: '#ffd45a',
        metalness: 0.7,
        roughness: 0.3,
        emissive: '#5a3a00',
      }),
    );
    pointer.castShadow = true;
    this.face.add(disc, pointer);
    this.scene.add(this.cave, base, rim, this.face, this.dial, this.keyhole);

    // The keyhole marker: a halo over the target tile (its gold tile is built with the dial).
    this.halo = new Mesh(
      new TorusGeometry(0.42, 0.05, 8, 32),
      new MeshBasicMaterial({ color: '#fff3a6', transparent: true }),
    );
    this.halo.rotation.x = Math.PI / 2;
    this.keyhole.add(this.halo);

    // Pip and its number tag, which sits on the inside of the ring.
    this.pip = buildPip();
    this.pipLight.position.set(0, 0.2, -0.25);
    this.pipTag = new Sprite(
      new SpriteMaterial({ map: this.pipLabel.texture, depthTest: false, transparent: true }),
    );
    this.pipTag.scale.set(0.66, 0.44, 1);
    this.pipTag.renderOrder = 10;
    this.pip.root.add(this.pipLight);
    this.pip.root.scale.setScalar(1.6);
    this.scene.add(this.pip.root, this.pipTag);

    // The chest in the middle, a light inside, the shaft of gold light and the floating sign.
    this.chest = buildChest(this.plateLabel.texture);
    this.treasureLight.position.set(0, 1.2, 0.1);
    this.chest.chest.add(this.treasureLight);
    this.chest.chest.position.set(0, 0, CHEST_Z);
    this.shaft.position.set(0, 0.8, CHEST_Z);
    this.sign = new Sprite(new SpriteMaterial({ map: this.signLabel.texture, transparent: true }));
    this.sign.scale.set(1.3, 0.93, 1);
    this.sign.position.set(0, 2.1, 0.1);
    this.scene.add(this.chest.chest, this.shaft, this.sign, this.spill, this.dust, this.fx);
    this.scene.add(this.sand, this.bats);
  }

  setState(frame: LockFrame) {
    const previous = this.frame;
    this.frame = frame;
    const t = this.elapsed;
    const key = `${frame.lock}|${frame.max}|${frame.target}|${frame.thorns.join(',')}`;
    if (key !== this.dialKey) {
      this.dialKey = key;
      this.buildDial(frame);
      this.shown = frame.value;
      this.hop = undefined;
      this.thornHop = undefined;
      this.popped = frame.opened;
      this.openedAt = frame.opened ? t - 10 : -10;
      this.lidSpring.snap(frame.opened ? LID_OPEN : 0);
      this.shackleSpring.snap(frame.opened ? 0.09 : 0);
      this.faceSpring.snap(this.faceAngle(frame.value, frame.max));
      this.spill.empty();
      this.sand.reset();
      this.gemGoneAt = Infinity;
    } else if (previous && frame.value !== previous.value) {
      let from = this.shown;
      let start = t;
      const thorn = this.thornHop;
      this.thornHop = undefined;
      if (thorn && previous.value === thorn.to) {
        // Coming back off a thorn: hold the "ouch" for a moment before flying home.
        from = this.shown = thorn.to;
        start = Math.max(t, thorn.start + HOP_TIME + OUCH_HOLD);
      } else if (this.hop) {
        from = this.hopValue(t);
      }
      this.hop = {
        from,
        to: frame.value,
        start,
        thorn: frame.thorns.includes(frame.value),
        landed: false,
      };
      if (this.hop.thorn) this.thornHop = this.hop;
    }
    const hopEnds = this.hop ? this.hop.start + HOP_TIME : t;
    this.hops.take(frame.hops);
    if (this.pricks.take(frame.pricks)) this.prickedAt = hopEnds;
    if (this.gems.take(frame.gems)) this.gemAt = hopEnds;
    if (previous && frame.opened && !previous.opened) {
      this.openedAt = hopEnds;
      this.popped = false;
    }
    if (this.gem && frame.gem === null && this.gemGoneAt === Infinity) this.gemGoneAt = hopEnds;
    this.plateLabel.update(String(frame.target));
    this.signLabel.update(String(frame.target));
    this.chest.bodyMaterial.color.set(frame.big ? '#d49a2a' : '#a8623a');
    this.chest.lidMaterial.color.set(frame.big ? '#d49a2a' : '#a8623a');
    this.chest.crystal.visible = frame.crystal !== 'none';
    // The crystal pales with the time.
    const shine = frame.time ?? 1;
    const crystal = this.chest.crystal.material as MeshStandardMaterial;
    crystal.color.lerpColors(this.crystalPale, this.crystalBright, shine);
    crystal.emissiveIntensity = 0.8 * shine;
    crystal.opacity = frame.crystal === 'faded' ? 0.35 : 1;
    if (this.timed !== (frame.time !== null)) {
      this.timed = frame.time !== null;
      this.layout(this.width / this.height);
    }
    this.pipLight.color.copy(frame.fever ? this.feverLight : this.warmLight);
    this.draw();
  }

  protected override layout(aspect: number) {
    super.layout(aspect);
    // Find the closest camera that keeps the whole dial and the sign in view, then centre it.
    const camera = this.camera;
    const elevation = toRadians(ELEVATION);
    const direction = new Vector3(0, Math.sin(elevation), Math.cos(elevation));
    const target = new Vector3(0, 0.3, 0.2);
    const point = new Vector3();
    const place = (distance: number) => {
      camera.position.copy(target).addScaledVector(direction, distance);
      camera.lookAt(target);
      camera.updateMatrixWorld();
    };
    const extent = () => {
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      for (const corner of OUTLINE) {
        point.copy(corner).project(camera);
        minX = Math.min(minX, point.x);
        maxX = Math.max(maxX, point.x);
        minY = Math.min(minY, point.y);
        maxY = Math.max(maxY, point.y);
      }
      return { minX, maxX, minY, maxY };
    };
    // The share of the height the time track takes at the top.
    const inset = this.timed ? (this.height < 330 || this.width < 480 ? 40 : 50) / this.height : 0;
    let far = 90;
    for (let pass = 0; pass < 3; pass++) {
      let near = 4;
      far = 90;
      for (let step = 0; step < 22; step++) {
        const distance = (near + far) / 2;
        place(distance);
        const box = extent();
        const fits =
          box.maxX - box.minX <= 2 * FILL_X && box.maxY - box.minY <= 2 * FILL_Y * (1 - inset);
        if (fits) far = distance;
        else near = distance;
      }
      place(far);
      const box = extent();
      const halfHeight = far * Math.tan(toRadians(camera.fov) / 2);
      const up = new Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
      const right = new Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
      target.addScaledVector(up, ((box.maxY + box.minY) / 2 + inset) * halfHeight);
      target.addScaledVector(right, ((box.maxX + box.minX) / 2) * halfHeight * aspect);
    }
    place(far);

    // The far walls fade into the dark; the dial itself stays clear of the fog.
    const fog = this.scene.fog as Fog;
    const distance = camera.position.distanceTo(target);
    fog.near = distance + 4;
    fog.far = distance + 20;
  }

  protected update(dt: number, t: number) {
    const frame = this.frame;
    if (!frame) return;
    const calm = this.calm;
    this.passTime(frame, t, dt, calm);
    this.dust.update(t, calm);
    this.movePip(frame, t, dt, calm);
    this.moveDial(frame, t, dt, calm);
    this.moveChest(frame, t, dt, calm);
    this.spill.update(dt);
    this.fx.update(dt);

    // Idle glints on the gold heaps, the rim and the chest's bands.
    if (!calm && t >= this.nextGlint) {
      this.nextGlint = t + 0.35 + Math.random() * 0.5;
      const spots = this.cave.glintSpots;
      const index = Math.floor(Math.random() * (spots.length / 3 + 5));
      const scale = frame.big ? 1.25 : 1;
      if (index * 3 < spots.length) {
        this.spot.set(spots[index * 3]!, spots[index * 3 + 1]!, spots[index * 3 + 2]!);
      } else if (index * 3 < spots.length + 6) {
        // A corner of the chest's gold bands.
        const side = Math.random() < 0.5 ? -1 : 1;
        this.spot.set(
          side * 0.74 * scale,
          (0.2 + Math.random() * 0.6) * scale,
          CHEST_Z + 0.52 * scale,
        );
      } else {
        const a = Math.random() * Math.PI * 2;
        this.spot.set(Math.sin(a) * (RING + 1.2), 0.08, Math.cos(a) * (RING + 1.2));
      }
      this.glint(this.spot, '#fff1b8');
    }
  }

  /**
   * The time in the cave: sand piles up round the chest while the torches burn down. At the end it
   * all comes down, the torches go out and the bats wake. The open chest blows the sand away.
   */
  private passTime(frame: LockFrame, t: number, dt: number, calm: boolean) {
    const open = frame.opened && this.popped;
    this.gone = frame.time === null || open ? null : 1 - frame.time;
    const buried = this.gone === 1;
    if (buried !== this.buried) {
      this.buried = buried;
      this.buriedAt = t;
      if (buried && !calm) {
        this.swingZ.kick(5);
        this.swingX.kick(4);
      }
    }
    const goal = this.gone === null ? 1 : buried ? 0.16 : 1 - 0.62 * this.gone;
    this.fire = calm ? goal : approach(this.fire, goal, buried ? 7 : 4, dt);
    this.cave.update(t, calm, this.fire);
    this.sun.intensity = 1.35 + 0.55 * this.fire;
    this.fill.intensity = 0.9 + 0.15 * this.fire;
    this.sand.update(dt, t, this.gone, calm);
    this.bats.update(t, buried, calm);
  }
  /** From 0 to 1 over the last stretch of the time, when the cave trembles. */
  private get tremble() {
    const { gone } = this;
    return gone === null || gone === 1 || this.calm ? 0 : clamp01((gone - TREMBLE) / (1 - TREMBLE));
  }

  /** Where Pip is along the dial during the current hop, as a (fractional) number. */
  private hopValue(t: number): number {
    const hop = this.hop;
    if (!hop) return this.shown;
    const span = Math.abs(hop.to - hop.from) / (this.frame?.max ?? 20);
    return hop.from + (hop.to - hop.from) * hopPose(t - hop.start, span, this.hopPose).along;
  }

  private movePip(frame: LockFrame, t: number, dt: number, calm: boolean) {
    const pip = this.pip;
    let value = this.shown;
    let lift = 0;
    let stretch = landing(t - this.landedAt);
    let flying = false;
    let heading = 0;
    const hop = this.hop;
    if (hop && t >= hop.start) {
      const span = Math.abs(hop.to - hop.from) / frame.max;
      const pose = hopPose(t - hop.start, span, this.hopPose);
      value = hop.from + (hop.to - hop.from) * pose.along;
      lift = pose.lift;
      stretch = pose.stretch;
      flying = pose.flying;
      // Face along the ring the way Pip travels.
      const way = hop.to > hop.from ? Math.PI / 2 : -Math.PI / 2;
      heading = way - toRadians(dialDegrees(value, frame.max));
      if (t - hop.start >= HOP_TIME && !hop.landed) {
        hop.landed = true;
        this.shown = hop.to;
        this.landedAt = t;
        this.hop = undefined;
        if (!hop.thorn) this.clunk(hop.to, frame, t);
      }
    }
    const [x, z] = ringInto(this.ring, value, frame.max);
    const slot = this.tileSlot[Math.round(value)];
    const press = Math.round(value) === this.pressed ? tilePress(t - this.pressedAt) : 0;
    const floor = (slot?.y ?? 0.12) + 0.08 - press;

    // A thorn: Pip jolts up, glows rosy and shakes it off, kindly; then flies home.
    const ouch = t - this.prickedAt;
    const pricked = ouch >= 0 && ouch < 0.6;
    const jolt = pricked ? Math.sin((ouch / 0.6) * Math.PI) * 0.35 : 0;
    // The sand comes down: Pip starts up in fright.
    const fright = this.buried && !calm ? (t - this.buriedAt - 0.1) / 0.7 : -1;
    const start = fright > 0 && fright < 1 ? Math.sin(fright * Math.PI) * 0.8 : 0;
    const shiver =
      pricked && !calm
        ? Math.sin(ouch * 50) * 0.12 * (1 - ouch / 0.6)
        : start * Math.sin(t * 40) * 0.3 + Math.sin(t * 34) * 0.1 * this.tremble;

    // When the lid pops, Pip leaps for joy and twirls once.
    const cheer = this.popped ? (t - this.openedAt - RATTLE_TIME) / CHEER_TIME : -1;
    const cheering = cheer >= 0 && cheer < 1 && !calm;
    const joy = cheering ? cheerLeap(cheer) : 0;
    const bob = calm || flying ? 0 : Math.sin(t * 3) * 0.05;
    pip.root.position.set(x, floor + HOVER + lift + bob + joy + jolt + start, z);

    // Look along the hop, else turn toward the camera with a little idle glance about.
    const idle = calm ? 0 : Math.sin(t * 0.7) * 0.35;
    const aim = flying ? heading : idle * 0.4;
    this.yaw.step(dt, this.yaw.value + turnTo(this.yaw.value, aim));
    pip.root.rotation.y =
      this.yaw.value + (cheering ? Math.min(1, cheer * 1.4) * Math.PI * 2 : 0) + shiver;
    pip.head.rotation.y = flying ? 0 : idle;
    pip.head.rotation.x = pricked ? -0.3 : 0;
    pip.body.rotation.x = flying ? 0.25 : pricked ? -0.35 : 0;
    squashStretch(cheering && cheer < 0.15 ? 0.8 : stretch, pip.body.scale);

    const flap = calm ? 0.3 : Math.sin(t * (flying || cheering ? 46 : 20)) * (flying ? 0.8 : 0.5);
    pip.wings[0]!.rotation.z = flap + 0.2;
    pip.wings[1]!.rotation.z = -flap - 0.2;

    const gemmed = t - this.gemAt >= 0 && t - this.gemAt < 0.6;
    const lantern = pip.lantern.material;
    lantern.emissive.copy(
      pricked
        ? this.ouchColor
        : gemmed
          ? this.gemColor
          : frame.fever
            ? this.feverColor
            : this.glowColor,
    );
    lantern.color.copy(pricked ? this.ouchColor : this.lanternColor);
    lantern.emissiveIntensity = pricked
      ? 0.9
      : frame.fever && !calm
        ? 1.6 + Math.sin(t * 10) * 0.5
        : calm
          ? 1.4
          : 1.3 + Math.sin(t * 2.2) * 0.25;
    this.pipLight.intensity = gemmed ? 12 : 5;
    if (pricked && this.prickFx !== this.prickedAt) {
      this.prickFx = this.prickedAt;
      this.burst(pip.root.position, '#ff8fbf', 18, OUCH);
      this.swingZ.kick(calm ? 0 : 3.5);
    }
    if (gemmed && this.gemFx !== this.gemAt) {
      this.gemFx = this.gemAt;
      this.burst(pip.root.position, '#8ff0ff', 18, GEM);
    }

    // Pip's number tag sits on the inside of the ring, clear of the printed numbers outside.
    // The tag names the tile Pip is heading for, so it never runs ahead of Pip.
    const tagged = hop && t >= hop.start ? hop.to : this.shown;
    if (tagged !== this.tagged) {
      this.tagged = tagged;
      this.pipLabel.update(String(tagged));
    }
    const p = pip.root.position;
    this.pipTag.position.set(x - (x / RING) * 1.05, p.y + 0.5, z - (z / RING) * 1.05);
  }

  /** A right step: the tile clunks down and springs back with a glint. */
  private clunk(value: number, frame: LockFrame, t: number) {
    if (this.pressed >= 0) this.setTileY(this.pressed, 0);
    this.pressed = value;
    this.pressedAt = t;
    const [x, z] = ringPoint(value, frame.max);
    this.spot.set(x, 0.35, z);
    this.glint(this.spot, '#fff6c8');
    this.burst(this.spot, '#ffd76a', 8, CLUNK);
  }

  private moveDial(frame: LockFrame, t: number, dt: number, calm: boolean) {
    // The brass face swings round to Pip with weight: it lags, overshoots and settles.
    this.faceSpring.damping = calm ? 1 : 0.42;
    const target = this.faceAngle(
      this.hop && t >= this.hop.start ? this.hop.to : this.shown,
      frame.max,
    );
    this.face.rotation.y = this.faceSpring.step(dt, target);

    // The landed tile clunks down and back.
    if (this.pressed >= 0 && t - this.pressedAt < 0.6) {
      this.setTileY(this.pressed, tilePress(t - this.pressedAt));
    }

    // The keyhole halo breathes; the gem spins above its tile until Pip takes it.
    const pulse = calm ? 1 : 1 + Math.sin(t * 4) * 0.08;
    this.keyhole.scale.setScalar(pulse);
    this.halo.material.opacity = calm ? 0.9 : 0.75 + Math.sin(t * 4) * 0.2;
    if (this.gem) {
      if (t >= this.gemGoneAt && this.gem.visible) this.gem.visible = false;
      this.gem.rotation.y += dt * (calm ? 0 : 2);
      this.gem.position.y = 0.6 + (calm ? 0 : Math.sin(t * 2.5) * 0.08);
    }
  }

  private moveChest(frame: LockFrame, t: number, dt: number, calm: boolean) {
    const chest = this.chest;
    const age = t - this.openedAt;
    const opening = chestOpening(frame.opened ? age : -1, calm, this.chestPose);
    if (frame.opened && opening.popped && !this.popped) {
      this.popped = true;
      this.lidSpring.kick(calm ? 0 : -9);
      this.shackleSpring.target = 0.09;
      this.shackleSpring.kick(calm ? 0 : 1.6);
      this.swingX.kick(calm ? 0 : 5);
      const scale = frame.big ? 1.25 : 1;
      this.spot.set(0, 0.95 * scale, CHEST_Z);
      this.spill.spill(0, 0.95 * scale, CHEST_Z, frame.big, calm);
      if (!calm) this.burst(this.spot, '#ffe27a', frame.big ? 40 : 28, POP);
    }
    if (!frame.opened) this.shackleSpring.target = 0;
    this.lidSpring.damping = calm ? 1 : 0.3;
    this.lidSpring.frequency = calm ? 1.4 : 2.4;
    const rattling = frame.opened && !this.popped && age >= 0 && !calm;
    const chatter = rattling ? -Math.abs(Math.sin(age * 38)) * 0.07 * (age / RATTLE_TIME) : 0;
    chest.lid.rotation.x = this.lidSpring.step(dt, this.popped ? LID_OPEN : 0) + chatter;

    // A thorn: the chest jiggles "not yet" and stays shut; the padlock swings.
    const jiggle = chestJiggle(t - this.prickedAt);
    const scale = frame.big ? 1.25 : 1;
    const { tremble } = this;
    // Buried, the chest sits crooked in the sand.
    const sunk = this.buried ? (calm ? 1 : clamp01((t - this.buriedAt) / 0.35)) : 0;
    chest.chest.rotation.z =
      opening.rock + (calm ? 0 : jiggle) + Math.sin(t * 43) * 0.022 * tremble - 0.09 * sunk;
    chest.chest.position.y = opening.lift + Math.abs(Math.sin(t * 27)) * 0.03 * tremble;
    const thud = this.buried && !calm ? impactSquash(t, this.buriedAt + 0.12, 0.22, 0.6) : 1;
    squashStretch(opening.stretch * thud, chest.chest.scale);
    chest.chest.scale.multiplyScalar(scale);
    chest.padlock.rotation.x = this.swingX.step(dt, 0) + (rattling ? Math.sin(age * 45) * 0.12 : 0);
    chest.padlock.rotation.z = this.swingZ.step(dt, 0);
    chest.shackle.position.y = -0.1 + this.shackleSpring.step(dt);

    // The gold glows from inside, the shaft of light rises and the sign lifts with the lid.
    const sinceTop = t - this.openedAt - RATTLE_TIME;
    const open = this.popped;
    const flare = open && sinceTop < 1.2 && !calm ? 10 * (1 - sinceTop / 1.2) ** 2 : 0;
    this.treasureLight.intensity = open ? 3 + flare : rattling ? 3 * (age / RATTLE_TIME) : 0;
    this.shaft.visible = open;
    this.shaft.material.opacity = open
      ? calm
        ? 0.35
        : 0.1 + 0.3 * Math.max(0, 1 - sinceTop / 1.2)
      : 0;
    this.shaft.scale.set(scale, scale * (calm ? 1 : Math.min(1, 0.4 + sinceTop * 2)), scale);
    const lift = open ? Math.min(1, Math.max(0, sinceTop * 3)) : 0;
    this.sign.position.y = 2.1 * scale + lift * 0.9 + (calm ? 0 : Math.sin(t * 2) * 0.05);
    chest.crystal.rotation.y += dt * (calm ? 0 : 1.5);
    if (open && !calm && Math.random() < dt * 3) {
      this.spot.set(
        (Math.random() - 0.5) * 1.1 * scale,
        0.95 * scale,
        CHEST_Z + (Math.random() - 0.5) * 0.6,
      );
      this.glint(this.spot, '#fff6c8');
    }
  }

  /** A four-point twinkle that swells and fades on a gold surface. */
  private glint(at: Vector3, color: string) {
    const spec = this.fx.spec.reset();
    spec.shape = ParticleShape.Sparkle;
    spec.size = 0.6;
    spec.life = 0.6;
    spec.swell = 0.2;
    spec.hold = 0.35;
    spec.color.set(color);
    this.fx.emit(at.x, at.y, at.z);
  }

  /** `count` particles thrown out from `at` in a cap around up, falling and slowing. */
  private burst(at: Vector3, color: string, count: number, burst: Burst) {
    const spec = this.fx.spec.reset();
    spec.shape = burst.shape;
    spec.size = burst.size;
    spec.grow = -0.4;
    spec.fall = 4;
    spec.drag = 1.2;
    spec.hold = 0.4;
    spec.color.set(color);
    for (let k = 0; k < count; k++) {
      spec.life = burst.life * (0.75 + Math.random() * 0.5);
      const cos = 1 - Math.random() * 2 * burst.spread;
      const sin = Math.sqrt(Math.max(0, 1 - cos * cos));
      const turn = Math.random() * Math.PI * 2;
      const v = burst.speed * (0.7 + Math.random() * 0.6);
      this.fx.emit(at.x, at.y, at.z, Math.cos(turn) * sin * v, cos * v, Math.sin(turn) * sin * v);
    }
  }

  /** Sinks a tile `depth` below its resting height. */
  private setTileY(value: number, depth: number) {
    const slot = this.tileSlot[value];
    const mesh = slot && this.tiles[slot.mesh];
    if (!slot || !mesh) return;
    const dummy = this.tileDummy;
    mesh.getMatrixAt(slot.index, dummy.matrix);
    dummy.matrix.decompose(dummy.position, dummy.quaternion, dummy.scale);
    dummy.position.y = slot.y - depth;
    dummy.updateMatrix();
    mesh.setMatrixAt(slot.index, dummy.matrix);
    mesh.instanceMatrix.needsUpdate = true;
  }

  private faceAngle(value: number, max: number) {
    return -toRadians(dialDegrees(value, max));
  }

  private buildDial(frame: LockFrame) {
    for (const child of [...this.dial.children]) {
      disposeTree(child);
      child.removeFromParent();
    }
    for (const child of [...this.keyhole.children])
      if (child !== this.halo) {
        disposeTree(child);
        child.removeFromParent();
      }
    this.gem = undefined;
    this.pressed = -1;
    const step = labelStep(frame.max);
    const spacing = ((270 / frame.max) * Math.PI * RING) / 180;
    const width = Math.min(0.6, spacing * 0.78);
    const values = dialNumbers(frame.max);
    const majors = values.filter((value) => value % step === 0);
    const minors = values.filter((value) => value % step !== 0);
    const stone = new MeshStandardMaterial({ color: '#7464cc', roughness: 0.55 });
    const majorStone = new MeshStandardMaterial({ color: '#9a8cf0', roughness: 0.45 });
    const radius = Math.min(0.04, width * 0.2);
    const minorMesh = new InstancedMesh(
      new RoundedBoxGeometry(width, 0.16, 0.5, 1, radius),
      stone,
      Math.max(1, minors.length),
    );
    const majorMesh = new InstancedMesh(
      new RoundedBoxGeometry(width, 0.24, 0.62, 1, radius),
      majorStone,
      majors.length,
    );
    minorMesh.count = minors.length;
    this.tiles = [minorMesh, majorMesh];
    this.tileSlot = [];
    const dummy = this.tileDummy;
    for (const value of values) {
      const major = value % step === 0;
      const mesh = major ? majorMesh : minorMesh;
      const index = (major ? majors : minors).indexOf(value);
      const y = major ? 0.12 : 0.08;
      this.place(dummy, value, frame.max, RING, y);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      mesh.setMatrixAt(index, dummy.matrix);
      this.tileSlot[value] = { mesh: major ? 1 : 0, index, y };
      // A printed number right next to an off-step keyhole would sit under its gold label.
      const crowded = value !== frame.target && Math.abs(value - frame.target) < frame.max / 25;
      if (major && !crowded)
        this.dial.add(this.numberSprite(value, frame.max, value === frame.target));
    }
    for (const mesh of this.tiles) {
      mesh.receiveShadow = true;
      mesh.castShadow = true;
      mesh.instanceMatrix.needsUpdate = true;
      this.dial.add(mesh);
    }
    if (frame.target % step !== 0) this.dial.add(this.numberSprite(frame.target, frame.max, true));

    // The keyhole: a gold tile under the glowing halo.
    const gold = new Mesh(
      new RoundedBoxGeometry(width * 1.1, 0.3, 0.7, 1, radius),
      new MeshStandardMaterial({
        color: '#ffd23f',
        metalness: 0.55,
        roughness: 0.28,
        emissive: '#6b4a00',
      }),
    );
    const [hx, hz] = ringPoint(frame.target, frame.max);
    this.keyhole.position.set(hx, 0.32, hz);
    gold.position.set(0, -0.17, 0);
    gold.rotation.y = this.faceAngle(frame.target, frame.max);
    this.keyhole.add(gold);

    // Thorn bushes: a mossy tuft with rosy thorns, one merged mesh each.
    if (frame.thorns.length) {
      const thornMaterial = new MeshStandardMaterial({ color: '#e0577c', roughness: 0.45 });
      const moss = new MeshStandardMaterial({ color: '#5f9e6e', roughness: 0.8 });
      const spikes = mergeGeometries(
        Array.from({ length: 7 }, (_, spike) => {
          const a = (spike / 7) * Math.PI * 2;
          const tilt = spike % 2 ? 0.75 : 0.4;
          return new ConeGeometry(0.06, 0.38, 6)
            .translate(0, 0.19, 0)
            .rotateX(Math.sin(a) * tilt)
            .rotateZ(-Math.cos(a) * tilt)
            .translate(Math.cos(a) * 0.08, 0.06, Math.sin(a) * 0.08)
            .toNonIndexed();
        }),
      );
      const tuft = new SphereGeometry(0.17, 10, 6).scale(1, 0.55, 1).translate(0, 0.06, 0);
      for (const thorn of frame.thorns) {
        const bush = new Group();
        const spikeMesh = new Mesh(spikes, thornMaterial);
        const tuftMesh = new Mesh(tuft, moss);
        spikeMesh.castShadow = true;
        bush.add(tuftMesh, spikeMesh);
        this.place(bush, thorn, frame.max, RING, 0.16);
        bush.scale.setScalar(frame.max > 20 ? 1.35 : 1.15);
        this.dial.add(bush);
      }
    }

    if (frame.gem !== null) {
      this.gem = new Mesh(
        new OctahedronGeometry(0.2),
        new MeshStandardMaterial({
          color: '#6fe0ff',
          emissive: '#0b6c8c',
          metalness: 0.3,
          roughness: 0.15,
        }),
      );
      this.gem.scale.set(1, 1.3, 1);
      const [gx, gz] = ringPoint(frame.gem, frame.max);
      this.gem.position.set(gx, 0.6, gz);
      this.gem.castShadow = true;
      this.dial.add(this.gem);
    }
  }

  private place(object: Object3D, value: number, max: number, radius: number, y: number) {
    const [x, z] = ringPoint(value, max, radius);
    object.position.set(x, y, z);
    object.rotation.set(0, this.faceAngle(value, max), 0);
  }

  private numberSprite(value: number, max: number, target: boolean): Sprite {
    const label = new TextLabel(String(value), {
      ink: target ? '#3b2a07' : '#fff4c2',
      fill: target ? '#ffd23f' : undefined,
      border: target ? '#8a5a00' : undefined,
      width: 160,
      height: 128,
      radius: 0.4,
    });
    const sprite = new Sprite(new SpriteMaterial({ map: label.texture, transparent: true }));
    const [x, z] = ringPoint(value, max, RING + 0.82);
    sprite.position.set(x, 0.35, z);
    const size = max <= 20 ? 0.62 : 0.7;
    sprite.scale.set(size * 1.25, size, 1);
    return sprite;
  }
}

/** The dial face: dark engraved stone with gold rings and notches round the edge. */
function faceTexture(): CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const c = canvas.getContext('2d');
  if (c) {
    const centre = size / 2;
    const fill = c.createRadialGradient(centre, centre, 0, centre, centre, centre);
    fill.addColorStop(0, '#3a2d78');
    fill.addColorStop(1, '#2a2062');
    c.fillStyle = fill;
    c.fillRect(0, 0, size, size);
    c.strokeStyle = 'rgba(240,196,90,0.55)';
    c.lineWidth = 5;
    for (const r of [0.97, 0.78, 0.5]) {
      c.beginPath();
      c.arc(centre, centre, centre * r, 0, Math.PI * 2);
      c.stroke();
    }
    c.lineWidth = 4;
    for (let notch = 0; notch < 48; notch++) {
      const a = (notch / 48) * Math.PI * 2;
      const inner = centre * (notch % 4 ? 0.86 : 0.81);
      c.beginPath();
      c.moveTo(centre + Math.cos(a) * inner, centre + Math.sin(a) * inner);
      c.lineTo(centre + Math.cos(a) * centre * 0.95, centre + Math.sin(a) * centre * 0.95);
      c.stroke();
    }
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}
