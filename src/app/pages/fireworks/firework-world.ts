import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  ConeGeometry,
  CylinderGeometry,
  Group,
  InstancedMesh,
  Material,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Path,
  PlaneGeometry,
  Points,
  PointsMaterial,
  RingGeometry,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  TorusGeometry,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { easeOut, easeOutBack, EventCounter, smooth } from '../../shared/three/motion';
import { ParticleShape, ParticleSystem } from '../../shared/three/particles';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import {
  FADE_OUT,
  FireworkFrame,
  FireworkPhase,
  RISE,
  SHOW,
  SkyRoom,
  sparkGlow,
} from './firework-frame';
import { Box, HUES, Pattern, Spark } from './firework-levels';
import { mergeByColour, mergeByMaterial } from './firework-merge';
import {
  Cue,
  finaleCues,
  OPEN,
  openSpread,
  rocketAt,
  RocketPoint,
  shapeGlow,
  shapeSpread,
  ShellKind,
  skyLevel,
} from './firework-shells';
import { shapePoints } from './firework-outlines';
import { BookShape } from './firework-shapes';
import { burstLight, cloudUp, COVER, Flight, flightAt, groupShown } from './firework-story';
import {
  additive,
  buildBoat,
  buildCastle,
  buildTown,
  FerrisWheel,
  moonTexture,
  seededRandom,
  Town,
} from './firework-town';

const DEG = Math.PI / 180;
const FOV = 40;
const TAN = Math.tan((FOV / 2) * DEG);
/**
 * What the bars and the deck leave free is always this many units tall at the burst plane
 * (z = 0); wider screens see more lake.
 */
const VIEW_HEIGHT = 8.8;
/** The camera's height: it looks straight ahead, so the vertical layout is the same on every screen. */
const EYE_Y = 1.9;
/** The burst area: the upper two-thirds of the view, above the far shore. */
const BURST_BOTTOM = 0.95;
const BURST_TOP = EYE_Y + VIEW_HEIGHT / 2 - 0.45;
const BURST_Y = (BURST_BOTTOM + BURST_TOP) / 2;
/** How much of the burst area a pattern may fill, and how big a spark spacing may grow. */
const FILL = 0.85;
const MAX_SCALE = 1.8;
/** The lake's mirror squashes the sky this much. */
const REFLECT = 0.3;
/** Where the near shore, the jetty and the crowd stand. */
const BANK_Z = 1.6;
const BANK_Y = -2.05;
const JETTY_Y = -1.78;
/** How far back the town and the sky stand. */
const TOWN_Z = -4;
const SKY_Z = -14;
/** Paper lanterns on the lake: one for every firework of a round, the finale included. */
const LAMPS = 13;
const OPEN_SKY: SkyRoom = { top: 0, right: 0, bottom: 0 };
const MAX_SPARKS = 64;

/** The pinned spark slots: the pattern, its reflection, the rocket's head and two book shapes. */
const SHAPE_SPARKS = 96;
const PATTERN_SLOT = 0;
const MIRROR_SLOT = PATTERN_SLOT + MAX_SPARKS;
const ROCKET_SLOT = MIRROR_SLOT + MAX_SPARKS;
const SHAPE_SLOT = ROCKET_SLOT + 2;
const SHAPES = 2;
const PINNED = SHAPE_SLOT + SHAPES * SHAPE_SPARKS * 2;
/** Free sparks in flight at once: a full finale stays well under this. */
const FREE_SPARKS = 2600;
/** Sky lights remembered at once; older ones have long faded. */
const LIGHTS = 16;
/** Show rockets in flight at once, for their trails. */
const MAX_CUES = 32;
/** Trail sparks are laid this far apart, so a trail stays even at any frame rate. */
const TRAIL_STEP = 0.035;

/** Smoothly from `a` to `b` as `t` runs 0 → 1. */
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** Where something at height `y` shows in the lake. */
const mirrorY = (y: number) => -0.15 - REFLECT * y;

/** Where lantern `index` floats: shares of half the view's width, and heights on the lake. */
function lanternSeat(index: number) {
  // Steps of the golden ratio spread them out however many there are.
  const x = ((0.5 + index * 0.618) % 1) * 2 - 1;
  const row = index % 3;
  return { x, y: -0.5 - row * 0.34, size: 0.72 + row * 0.17 };
}

function texture(size: number, draw: (c: CanvasRenderingContext2D, s: number) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  draw(canvas.getContext('2d')!, size);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  return map;
}

/** A soft glowing dot: a bright core and a halo that fades out. */
function glowTexture() {
  return texture(128, (c, s) => {
    const g = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.3, 'rgba(255,255,255,1)');
    g.addColorStop(0.45, 'rgba(255,255,255,0.55)');
    g.addColorStop(0.7, 'rgba(255,255,255,0.12)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, s, s);
  });
}

/** A very soft wash of light, brightest in the middle: the lit sky and the lit lake. */
function washTexture() {
  return texture(128, (c, s) => {
    const g = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.5)');
    g.addColorStop(0.7, 'rgba(255,255,255,0.12)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, s, s);
  });
}

/** A vertical gradient, top to bottom, for the sky and the water. */
function gradientTexture(stops: readonly [number, string][]) {
  const canvas = document.createElement('canvas');
  canvas.width = 4;
  canvas.height = 256;
  const c = canvas.getContext('2d')!;
  const g = c.createLinearGradient(0, 0, 0, 256);
  for (const [at, color] of stops) g.addColorStop(at, color);
  c.fillStyle = g;
  c.fillRect(0, 0, 4, 256);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  return map;
}

/** A dark question mark, for the front of the cloud. */
function questionTexture() {
  return texture(128, (c, s) => {
    c.fillStyle = '#3b2f6b';
    c.font = `600 ${s * 0.86}px Fredoka, sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('?', s / 2, s * 0.54);
  });
}

/**
 * A puffy cloud as big as `box`, round its own middle, in one mesh. It is painted by height, bright
 * on top and dusky below, so its balls melt into one body and only its edge is lumpy.
 */
function cloudGeometry(box: Box) {
  const random = seededRandom(Math.round(box.w * 31 + box.h * 7));
  const balls: BufferGeometry[] = [];
  const ball = (x: number, y: number, radius: number, z: number) => {
    const shape = new SphereGeometry(radius, 24, 16);
    shape.scale(1.06, 1, 0.45);
    shape.translate(x, y, z);
    balls.push(shape);
  };
  const { w, h } = box;
  const flat = h * 0.3;
  // The body: wide balls through the middle.
  const across = Math.max(2, Math.round(w / 2));
  for (let i = 0; i < across; i++)
    for (const side of [-1, 1])
      ball(((i + 0.5) / across - 0.5) * (w - 1.6), side * (h / 2 - flat - 0.55), 1.55, 0);
  ball(0, 0, Math.min(h / 2, 2), 0);
  // Its lumpy edge: puffs along the top and the ends, smaller ones along the floor.
  for (let i = 0; i <= across + 1; i++) {
    const u = (i / (across + 1) - 0.5) * 2;
    const bow = Math.sqrt(1 - (u * 0.82) ** 2);
    ball(u * (w / 2 - 0.55), (h / 2 - 0.62) * bow, 0.95 + random() * 0.32, 0.12);
    ball(u * (w / 2 - 0.45), -(h / 2 - 0.5) * (0.55 + 0.45 * bow), 0.8 + random() * 0.2, 0.08);
  }
  ball(-w / 2 + 0.5, 0, 1.05, 0.1);
  ball(w / 2 - 0.5, 0.1, 1, 0.1);
  const merged = mergeGeometries(balls, false)!;
  for (const shape of balls) shape.dispose();
  const at = merged.getAttribute('position');
  const normal = merged.getAttribute('normal');
  const paint = new Float32Array(at.count * 3);
  const [low, high] = [new Color('#8475b8'), new Color('#f1ebff')];
  const color = new Color();
  for (let i = 0; i < at.count; i++) {
    const up = at.getY(i) / (h + 1) + 0.5 + normal.getY(i) * 0.1;
    color
      .copy(low)
      .lerp(high, smooth(up))
      .toArray(paint, i * 3);
  }
  merged.setAttribute('color', new BufferAttribute(paint, 3));
  return merged;
}

/** A flat rounded-rectangle ring: a frame or a group outline, `thickness` wide. */
function boxRing(box: Box, thickness: number) {
  const w = box.w / 2;
  const h = box.h / 2;
  const r = Math.min(0.45, w, h);
  const outer = new Shape();
  roundRect(outer, w, h, r);
  const hole = new Path();
  roundRect(hole, w - thickness, h - thickness, Math.max(0.05, r - thickness));
  outer.holes.push(hole);
  return new ShapeGeometry(outer, 10);
}

function roundRect(path: Path, w: number, h: number, r: number) {
  path.moveTo(-w + r, -h);
  path.lineTo(w - r, -h);
  path.quadraticCurveTo(w, -h, w, -h + r);
  path.lineTo(w, h - r);
  path.quadraticCurveTo(w, h, w - r, h);
  path.lineTo(-w + r, h);
  path.quadraticCurveTo(-w, h, -w, h - r);
  path.lineTo(-w, -h + r);
  path.quadraticCurveTo(-w, -h, -w + r, -h);
}

interface Creature {
  /** Placed along the bank by the layout. */
  readonly holder: Group;
  /** Bounces and sways inside the holder. */
  readonly body: Group;
  readonly head: Group;
  readonly lantern: Group;
  readonly phase: number;
}

/** A burst that lights the sky and the lake for a moment. */
interface Light {
  at: number;
  light: number;
  x: number;
  y: number;
  readonly color: Color;
}

/** A book shape drawn in sparks along its outline. */
interface ShapeBurst {
  at: number;
  x: number;
  y: number;
  size: number;
  glittered: boolean;
  readonly points: Float32Array;
  readonly colors: Color[];
}

/**
 * The Firework Show in 3D: a lake at dusk with a lantern-lit town on the far shore, a crowd of
 * fairyland creatures on the near bank, and Flick the fox on the jetty lighting rockets.
 *
 * A rocket climbs on a sparkling trail, wobbling and slowing to a breath before it bursts. Each
 * burst is a layered shell: a core flash, the pattern's stars flying out on comet tails to their
 * exact places (so the structure stays crisp for counting), a crackle round the edge, glitter
 * that falls and fades, a puff of smoke lit in the burst's colour, and the sky and lake briefly
 * lit. Every spark is one pooled point system, a single draw call. It never decides anything.
 */
export class FireworkWorld extends Stage implements StateWorld<FireworkFrame> {
  private frame?: FireworkFrame;
  private pattern?: Pattern;
  private firework = -1;
  private phase: FireworkPhase = 'idle';
  private phaseAt = 0;
  private burstAt = -10;
  /** Glow when the current phase began, so fades start from where the burst was. */
  private glowFrom = 0;
  private glow = 0;
  private launchedAt = -10;
  private bloomAt = -10;
  private fizzleAt = -10;
  private peekAt = -10;
  private scale = 1;
  private viewWidth = 10;
  private patternWidth = 1;
  private patternHeight = 1;
  private readonly launches = new EventCounter();
  private readonly bursts = new EventCounter();
  private readonly blooms = new EventCounter();
  private readonly fizzles = new EventCounter();
  private readonly peeks = new EventCounter();
  private readonly shows = new EventCounter();

  private readonly glowMap = glowTexture();
  private readonly washMap = washTexture();
  /** The pattern's frames, empty places and outlines; its sparks are pinned in `sparks`. */
  private readonly burst = new Group();
  private readonly ringGeometry = new RingGeometry(0.2, 0.27, 28);
  private readonly ringMaterial = new MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  });
  private readonly frameMaterial = new MeshBasicMaterial({
    color: '#e6ddff',
    transparent: true,
    depthWrite: false,
  });
  /** The cloud of the fireworks that have one, with its question mark; it puffs up and away. */
  private readonly cloud = new Group();
  private readonly cloudMaterial = new MeshBasicMaterial({ vertexColors: true });
  private readonly questionMap = questionTexture();
  private readonly question = new Mesh(
    new PlaneGeometry(2.1, 2.1),
    new MeshBasicMaterial({
      map: this.questionMap,
      transparent: true,
      opacity: 0,
      depthTest: false,
      depthWrite: false,
    }),
  );
  private cloudMesh?: Mesh;
  /** How far the cloud has puffed up, from 0 to 1. */
  private cover = 0;
  /** How brightly each burst stands in the picture now (see `burstLight`). */
  private readonly lit = [1, 1, 1, 1, 1];
  /** The middle of what bursts now, in spark units: the second of two bursts opens off centre. */
  private readonly centre = { x: 0, y: 0 };
  private readonly flight: Flight = { x: 0, y: 0, light: 0 };
  private readonly patternParts: Mesh[] = [];
  private outlines: { mesh: Mesh; material: MeshBasicMaterial }[] = [];
  /**
   * Every spark of the show in one draw call: the pattern's stars and their lake reflections, the
   * rocket's head and trail, burst flashes, crackle, glitter and smoke. The first `PINNED`
   * slots are placed each frame, the rest fly free; glows add light while smoke covers a little.
   */
  private readonly sparks = new ParticleSystem({
    capacity: PINNED + FREE_SPARKS,
    pinned: PINNED,
    renderOrder: 6,
  });
  /** Where each pattern spark was last frame, for its comet tail. */
  private readonly tailFrom = new Float32Array(MAX_SPARKS * 2);
  private readonly hue = new Color();
  private readonly tint = new Color();
  private readonly paint = new Color();
  private readonly white = new Color('#ffffff');
  private readonly ember = new Color('#c9b48a');
  private readonly gold = new Color('#ffd45c');
  private readonly warm = new Color('#ffe9c4');
  private readonly pale = new Color('#a294da');
  private readonly smoke = new Color('#8d84b8');
  private readonly ash = new Color('#6f6890');

  private readonly lights: Light[] = Array.from({ length: LIGHTS }, () => ({
    at: -10,
    light: 0,
    x: 0,
    y: 0,
    color: new Color(),
  }));
  private nextLight = 0;
  private readonly lightColor = new Color();
  private readonly fillColor = new Color('#b9a8ff');
  private readonly skyWash: Mesh<PlaneGeometry, MeshBasicMaterial>;
  private readonly lakeWash: Mesh<PlaneGeometry, MeshBasicMaterial>;

  private readonly rocket = new Group();
  private readonly rocketFrom = { x: 0, y: 0 };
  private readonly rocketPoint: RocketPoint = { x: 0, y: 0, lean: 0, glow: 0 };
  /** Where the rocket's trail was last laid. */
  private readonly trailFrom = { x: 0, y: 0, ready: false };
  private cues: Cue[] = [];
  private cueAt = 0;
  private readonly cueDone = new Uint8Array(MAX_CUES);
  private readonly cueTrail = new Float32Array(MAX_CUES * 2);
  private readonly shapes: ShapeBurst[] = Array.from({ length: SHAPES }, () => ({
    at: -10,
    x: 0,
    y: 0,
    size: 1,
    glittered: true,
    points: new Float32Array(SHAPE_SPARKS * 2),
    colors: Array.from({ length: SHAPE_SPARKS }, () => new Color()),
  }));
  private nextShape = 0;

  private readonly fox = new Group();
  private readonly foxBody = new Group();
  private readonly foxHead = new Group();
  private readonly foxTail = new Group();
  private readonly foxArm = new Group();
  private readonly taper = new Group();
  private readonly telescope = new Group();
  private readonly sparkler = new Group();
  private readonly scarfEnd = new Group();
  private readonly tube = new Group();
  private readonly jetty = new Group();
  private readonly crowd: Creature[] = [];
  private readonly crowdRoot = new Group();
  /** What stands far back, drawn as if it stood at the burst plane (see `setBack`). */
  private readonly far = new Group();
  private readonly shore = new Group();
  private readonly town: Town;
  private readonly wheel = new FerrisWheel();
  private readonly castle = buildCastle();
  private readonly moon = new Group();
  private readonly moonMap = moonTexture();
  private readonly clouds: Mesh[] = [];
  private readonly boats: Group[] = [];
  /** The town's lamps and the moon in the water. */
  private readonly glints: InstancedMesh;
  /** The paper lanterns on the lake, their light, and how far each has drifted out (0–1). */
  private readonly paper: InstancedMesh;
  private readonly paperGlow: InstancedMesh;
  private readonly sent = new Float32Array(LAMPS);
  private readonly matrix = new Matrix4();
  /** The part of the canvas the camera frames right now: it glides to the one in the state. */
  private room: SkyRoom | null = null;
  private distance = 12;
  private readonly probe = new Vector3();

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { fov: FOV });
    this.fill.intensity = 1.1;
    this.fill.color.copy(this.fillColor);
    this.sun.intensity = 1.1;
    this.sun.color.set('#ffc9a0');
    this.sun.position.set(-6, 6, 10);

    this.scene.background = new Color('#120d38');
    this.buildSky();
    // The lit sky sits behind the town, so the roofs stand dark against it.
    this.skyWash = this.wash(-6, 26, 20);
    this.town = buildTown();
    this.shore.add(this.town.root, this.wheel.root);
    this.scene.add(this.shore);

    const lake = new Mesh(
      new PlaneGeometry(240, 24),
      new MeshBasicMaterial({
        map: gradientTexture([
          [0, '#8a6fb0'],
          [0.012, '#5a4c94'],
          [0.05, '#3a3580'],
          [0.1, '#28276a'],
          [1, '#15153c'],
        ]),
      }),
    );
    lake.position.set(0, -12, -0.25);
    this.scene.add(lake);
    this.lakeWash = this.wash(-0.2, 14, 3.2);
    const lamps = this.town.lamps;
    this.glints = new InstancedMesh(
      new PlaneGeometry(1, 1),
      additive(this.washMap, '#ffc981', 0.5),
      lamps.length,
    );
    this.glints.frustumCulled = false;
    this.glints.position.z = -0.18;
    this.scene.add(this.glints);
    this.paper = new InstancedMesh(
      new CylinderGeometry(0.16, 0.12, 0.3, 6),
      new MeshBasicMaterial({ color: '#ffffff' }),
      LAMPS,
    );
    this.paperGlow = new InstancedMesh(
      new PlaneGeometry(1, 1),
      additive(this.washMap, '#ffffff', 0.26),
      LAMPS,
    );
    for (const mesh of [this.paper, this.paperGlow]) {
      mesh.frustumCulled = false;
      for (let i = 0; i < LAMPS; i++) mesh.setColorAt(i, this.white);
      this.scene.add(mesh);
    }
    for (const sail of ['#ff9c8a', '#8fc7f0']) {
      const boat = buildBoat(sail, this.washMap);
      this.boats.push(boat);
      this.scene.add(boat);
    }

    this.burst.position.set(0, BURST_Y, 0);
    this.scene.add(this.burst);
    this.question.position.z = 1;
    this.question.renderOrder = 9;
    this.cloud.add(this.question);
    this.cloud.visible = false;
    this.scene.add(this.cloud);
    this.scene.add(this.sparks);

    this.buildBank();
    this.buildJetty();
    this.buildFox();
    this.buildRocket();
    this.buildCrowd();
    // Bake each character's still parts into one mesh per material.
    const old = new Set<BufferGeometry>();
    const bake = (group: Group) => mergeByMaterial(group).forEach((g) => old.add(g));
    for (const group of [
      this.jetty,
      this.tube,
      this.foxBody,
      this.foxHead,
      this.foxTail,
      this.foxArm,
      this.scarfEnd,
      this.telescope,
    ])
      bake(group);
    const fur = new MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
    for (const creature of this.crowd) {
      for (const part of [creature.body, creature.head, creature.lantern])
        mergeByColour(part, fur, 1.3).forEach((g) => old.add(g));
    }
    for (const geometry of old) geometry.dispose();
  }

  /** An additive soft light on a plane at depth `z`, `w` by `h` units, dark until a burst. */
  private wash(z: number, w: number, h: number) {
    const mesh = new Mesh(
      new PlaneGeometry(1, 1),
      new MeshBasicMaterial({
        map: this.washMap,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
    );
    mesh.scale.set(w, h, 1);
    mesh.position.z = z;
    mesh.visible = false;
    this.scene.add(mesh);
    return mesh;
  }

  setState(frame: FireworkFrame) {
    const t = this.elapsed;
    if (frame.firework !== this.firework || frame.pattern !== this.pattern) {
      this.firework = frame.firework;
      this.pattern = frame.pattern;
      this.buildPattern(frame.pattern);
    }
    let opens = false;
    if (frame.phase !== this.phase) {
      this.glowFrom = this.glow;
      if (frame.phase === 'look') opens = true;
      this.phase = frame.phase;
      this.phaseAt = t;
    }
    if (frame.phase === 'launch' || opens) this.aim(frame);
    if (this.launches.take(frame.launches)) this.launch(frame);
    if (this.bursts.take(frame.bursts) && frame.phase === 'look') opens = true;
    this.frame = frame;
    if (opens) this.open(frame);
    if (this.blooms.take(frame.blooms)) this.celebrate(frame);
    if (this.fizzles.take(frame.fizzles)) this.fizzle();
    if (this.peeks.take(frame.peeks)) this.peekAt = t;
    if (this.shows.take(frame.shows)) this.startShow(frame);
    this.draw();
  }

  protected override layout(aspect: number) {
    super.layout(aspect);
    const { width, height, camera } = this;
    const { top, right, bottom } = (this.room ??= { ...(this.frame?.room ?? OPEN_SKY) });
    const freeHeight = Math.max(80, height - top - bottom);
    const freeWidth = Math.max(80, width - right);
    // The free part shows VIEW_HEIGHT units; the sky and the lake go on behind the bars.
    this.distance = (VIEW_HEIGHT * height) / freeHeight / 2 / TAN;
    camera.far = 200;
    camera.position.set(0, EYE_Y, this.distance);
    camera.lookAt(0, EYE_Y, 0);
    camera.setViewOffset(width, height, right / 2, (bottom - top) / 2, width, height);
    this.viewWidth = (VIEW_HEIGHT * freeWidth) / freeHeight;
    this.setBack(this.far, SKY_Z);
    this.setBack(this.shore, TOWN_Z);
    this.arrange();
    this.fitPattern();
  }

  /** Puts a group at depth `z`, scaled so that its x and y still read as at the burst plane. */
  private setBack(group: Group, z: number) {
    const scale = (this.distance - z) / this.distance;
    group.scale.setScalar(scale);
    group.position.set(0, EYE_Y * (1 - scale), z);
  }

  /** Places everyone for this screen: a wide one spreads the harbour out, a narrow one packs it. */
  private arrange() {
    const half = this.viewWidth / 2;
    const wide = Math.min(1, Math.max(0, (half - 4) / 5));
    // Flick and the jetty stand on the left; the crowd fills the rest of the bank.
    const near = (this.distance - BANK_Z) / this.distance;
    const bankHalf = half * near;
    const foxX = -Math.min(bankHalf - Math.min(1.9, Math.max(1.05, bankHalf * 0.3)), 5.4);
    this.jetty.position.x = foxX;
    this.fox.position.x = foxX - 0.05;
    this.tube.position.x = foxX + 0.75;
    this.rocketFrom.x = this.tube.position.x;
    this.rocketFrom.y = JETTY_Y + 0.55;
    const from = foxX + 1.3;
    const right = Math.max(0, bankHalf - 0.35 - from);
    const left = Math.max(0, foxX - 1.35 + bankHalf - 0.35);
    const count = Math.max(2, Math.min(this.crowd.length, Math.round((right + left) / 0.92)));
    const onLeft = Math.round((count * left) / (right + left));
    this.crowd.forEach((creature, index) => {
      creature.holder.visible = index < count;
      const first = index < onLeft;
      const n = first ? onLeft : count - onLeft;
      const at = ((first ? index : index - onLeft) + 0.5) / n;
      creature.holder.position.x = first ? foxX - 1.35 - left * at : from + right * at;
    });

    this.wheel.root.position.set(mix(half - 1.05, half * 0.72, wide), mix(0.86, 1.62, wide), -0.2);
    this.wheel.root.scale.setScalar(mix(0.62, 1.2, wide));
    this.castle.position.x = -mix(half * 0.62, half * 0.7, wide);
    this.castle.scale.setScalar(mix(0.5, 0.95, wide));
    this.moon.position.set(half - mix(0.55, 2.4, wide), EYE_Y + mix(3.7, 3, wide), 0.2);
    this.moon.scale.setScalar(mix(0.6, 1, wide));
    this.boats[0].position.set(half * 0.42, -0.62, 0);
    this.boats[1].position.set(-half * 0.66, -0.42, 0);
    this.boats[0].scale.setScalar(mix(0.62, 0.95, wide));
    this.boats[1].scale.setScalar(mix(0, 0.72, wide));
    this.boats[1].visible = wide > 0.2;
  }

  /** The bars over the sky grow and shrink ("how did you see it?"): the camera glides along. */
  private follow(dt: number, calm: boolean) {
    const to = this.frame?.room;
    const room = this.room;
    if (!to || !room) return;
    const off = Math.max(
      Math.abs(to.top - room.top),
      Math.abs(to.right - room.right),
      Math.abs(to.bottom - room.bottom),
    );
    if (off === 0) return;
    const share = calm || off < 0.5 ? 1 : 1 - Math.exp(-dt * 6);
    this.room = {
      top: room.top + (to.top - room.top) * share,
      right: room.right + (to.right - room.right) * share,
      bottom: room.bottom + (to.bottom - room.bottom) * share,
    };
    this.layout(this.camera.aspect);
  }

  /** Scales the pattern to fill the burst area at this screen's shape. */
  private fitPattern() {
    const width = (this.viewWidth * FILL) / this.patternWidth;
    const height = ((BURST_TOP - BURST_BOTTOM) * FILL) / this.patternHeight;
    this.scale = Math.min(MAX_SCALE, width, height);
    this.burst.scale.setScalar(this.scale);
    const cloud = this.pattern?.cloud;
    if (cloud) this.cloud.position.set(cloud.x * this.scale, BURST_Y + cloud.y * this.scale, 0.5);
  }

  // ------------------------------------------------------------------------------------------
  // The pattern
  // ------------------------------------------------------------------------------------------

  private buildPattern(pattern: Pattern) {
    for (const mesh of this.patternParts) {
      mesh.removeFromParent();
      if (mesh.geometry !== this.ringGeometry) mesh.geometry.dispose();
    }
    this.patternParts.length = 0;
    for (const { material } of this.outlines) material.dispose();
    this.outlines = [];

    for (const place of pattern.empty) {
      const ring = new Mesh(this.ringGeometry, this.ringMaterial);
      ring.position.set(place.x, place.y, -0.02);
      this.patternParts.push(ring);
      this.burst.add(ring);
    }
    for (const box of pattern.frames) {
      const frame = new Mesh(boxRing(box, 0.05), this.frameMaterial);
      frame.position.set(box.x, box.y, -0.03);
      frame.rotation.z = box.angle;
      this.patternParts.push(frame);
      this.burst.add(frame);
    }
    for (const box of pattern.groups) {
      const material = new MeshBasicMaterial({
        color: '#fff2b8',
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const mesh = new Mesh(boxRing({ ...box, w: box.w + 0.15, h: box.h + 0.15 }, 0.1), material);
      mesh.position.set(box.x, box.y, -0.01);
      mesh.rotation.z = box.angle;
      mesh.renderOrder = 4;
      this.patternParts.push(mesh);
      this.outlines.push({ mesh, material });
      this.burst.add(mesh);
    }
    this.hue.set(HUES[pattern.hue]);
    this.ringMaterial.color.copy(this.hue);

    this.cloudMesh?.removeFromParent();
    this.cloudMesh?.geometry.dispose();
    this.cloudMesh = undefined;
    this.cover = 0;
    if (pattern.cloud) {
      this.cloudMesh = new Mesh(cloudGeometry(pattern.cloud), this.cloudMaterial);
      this.cloud.add(this.cloudMesh);
    }

    // The pattern's whole extent, so it can be fitted to the sky.
    const xs: number[] = [];
    const ys: number[] = [];
    for (const p of [...pattern.sparks, ...pattern.empty, ...(pattern.drops ?? [])]) {
      xs.push(p.x - 0.5, p.x + 0.5);
      ys.push(p.y - 0.5, p.y + 0.5);
    }
    const boxes = [...pattern.frames, ...pattern.groups];
    if (pattern.cloud) boxes.push(pattern.cloud);
    for (const box of boxes) {
      const c = Math.abs(Math.cos(box.angle));
      const s = Math.abs(Math.sin(box.angle));
      const hw = (box.w * c + box.h * s) / 2 + 0.1;
      const hh = (box.w * s + box.h * c) / 2 + 0.1;
      xs.push(box.x - hw, box.x + hw);
      ys.push(box.y - hh, box.y + hh);
    }
    // Leave room for the 15 % re-bloom.
    this.patternWidth = Math.max(3, Math.max(...xs) - Math.min(...xs)) * 1.12;
    this.patternHeight = Math.max(3, Math.max(...ys) - Math.min(...ys)) * 1.12;
    this.fitPattern();
  }

  /** How bright the pattern is now, from the phase and how long it has run. */
  private patternGlow(t: number, frame: FireworkFrame): number {
    const age = t - this.phaseAt;
    switch (this.phase) {
      case 'look': {
        const since = t - this.burstAt;
        // Glows up, then dims a little across the look so the time draining is visible.
        const hold = Math.min(1, Math.max(0, since / Math.max(0.1, frame.look)));
        return sparkGlow(Math.min(since, frame.look - 0.001), frame.look) * (1 - 0.22 * hold);
      }
      case 'fade':
        return this.glowFrom * (1 - smooth(age / FADE_OUT));
      case 'change':
      case 'bloom':
        return mix(this.glowFrom, 1, smooth(age / 0.4));
      case 'fizzle':
        // A soft fizzle: the sparks go ash-gold, sag and dim over a second.
        return this.glowFrom * (1 - smooth(age / 1.1));
      default:
        return this.glowFrom * (1 - smooth(age / 0.5));
    }
  }

  /** Finds the middle of what bursts now, and lights each burst that is part of it. */
  private aim(frame: FireworkFrame) {
    const { pattern } = frame;
    let left = Infinity;
    let right = -Infinity;
    let bottom = Infinity;
    let top = -Infinity;
    for (const spark of pattern.sparks) {
      if (pattern.story === 'turns' && spark.burst !== frame.step) continue;
      left = Math.min(left, spark.x);
      right = Math.max(right, spark.x);
      bottom = Math.min(bottom, spark.y);
      top = Math.max(top, spark.y);
    }
    const off = pattern.story === 'turns';
    this.centre.x = off ? (left + right) / 2 : 0;
    this.centre.y = off ? (bottom + top) / 2 : 0;
    this.lit.forEach((_, burst) => {
      this.lit[burst] = burstLight(pattern, burst, 'look', frame.step);
    });
  }

  /** The sparks a child has seen of a firework: never the ones a cloud hides. */
  private seen(pattern: Pattern, step: 0 | 1) {
    return pattern.sparks.filter((spark) => burstLight(pattern, spark.burst, 'look', step) > 0);
  }

  /** The cloud puffs up over the picture and away again; its question waits with the pad. */
  private updateCloud(dt: number, frame: FireworkFrame, calm: boolean) {
    const mesh = this.cloudMesh;
    this.cloud.visible = !!mesh;
    if (!mesh) return;
    const up = cloudUp(frame.pattern, frame.phase);
    this.cover = Math.max(0, Math.min(1, this.cover + (up ? dt : -dt) / COVER));
    const size = calm ? smooth(this.cover) : up ? easeOutBack(this.cover) : smooth(this.cover);
    this.cloud.visible = this.cover > 0.01;
    this.cloud.scale.setScalar(Math.max(0.001, size) * this.scale);
    const asks = up && frame.phase !== 'change' ? 1 : 0;
    const material = this.question.material;
    material.opacity += (asks - material.opacity) * Math.min(1, dt * 8);
    if (!calm) mesh.rotation.z = Math.sin(this.elapsed * 0.7) * 0.012;
  }

  private updatePattern(dt: number, t: number, frame: FireworkFrame, calm: boolean) {
    const glow = this.patternGlow(t, frame);
    this.glow = glow;
    const age = t - this.phaseAt;
    // A fresh burst flies out from its centre to its places; under calm motion it fades in.
    const opening = this.phase === 'look' ? t - this.burstAt : 10;
    const spread = openSpread(opening, calm);
    const droop =
      this.phase === 'fade'
        ? smooth(age / FADE_OUT) * 0.35
        : this.phase === 'fizzle'
          ? smooth(age / 0.8) * 0.8
          : 0;
    const bloom = this.phase === 'bloom' && !calm ? mix(1, 1.15, easeOutBack(age / 0.5)) : 1;
    const scale = this.scale * bloom;
    const top = BURST_Y - droop * this.scale;
    this.burst.scale.setScalar(scale);
    this.burst.position.y = top;
    const pattern = this.pattern!;
    const shimmer = calm ? 0 : 1;
    // Colour: the firework's own hue, white-hot as it opens, brighter on the re-bloom, ash-gold
    // in a fizzle.
    const tint = this.tint.copy(this.hue);
    if (this.phase === 'look' && !calm) tint.lerp(this.white, 0.7 * (1 - smooth(opening / 0.5)));
    if (this.phase === 'bloom') tint.lerp(this.white, 0.15 * smooth(age / 0.4));
    if (this.phase === 'fizzle') tint.lerp(this.ember, smooth(age / 0.4));
    this.lit.forEach((now, burst) => {
      const to = burstLight(pattern, burst, this.phase, frame.step);
      this.lit[burst] = now + (to - now) * Math.min(1, dt * 9);
    });
    const { x: cx, y: cy } = this.centre;
    // Sparks that fall out of the cloud or fly into it are on their way once it has closed.
    const flying = this.phase === 'change' && age > COVER;
    let flyer = 0;
    const tails = !calm && this.phase === 'look' && opening < OPEN + 0.05 && glow > 0.02;
    for (let index = 0; index < MAX_SPARKS; index++) {
      const at = pattern.sparks[index];
      if (!at || glow <= 0.002) {
        this.sparks.pin(PATTERN_SLOT + index, 0, 0, 0, 0, tint, 0, ParticleShape.Glow);
        this.sparks.pin(MIRROR_SLOT + index, 0, 0, 0, 0, tint, 0, ParticleShape.Streak);
        continue;
      }
      const star = pattern.shapes[at.burst] === 'star';
      const fall = this.phase === 'fizzle' ? smooth(age / 1.1) * (0.25 + (index % 3) * 0.2) : 0;
      // The sparks wobble a little as they sag in a fizzle, like a sigh.
      const sigh = this.phase === 'fizzle' && !calm ? Math.sin(age * 9 + index) * 0.05 * glow : 0;
      let light = this.lit[at.burst] * glow;
      let x = (cx + (at.x - cx) * spread + sigh) * scale;
      let y = top + (cy + (at.y - cy) * spread - fall) * scale;
      if (flying && at.burst === 1) {
        const flight = flightAt(pattern, flyer++, age, calm, this.flight);
        light = flight.light;
        x = flight.x * scale;
        y = top + flight.y * scale;
      }
      const pale = pattern.pale && at.burst === 1;
      const paint = pale ? this.paint.copy(this.pale).lerp(tint, 0.15) : tint;
      if (pale) light *= 0.8;
      const size = (star ? 1.05 : 1) * scale;
      this.sparks.pin(
        PATTERN_SLOT + index,
        x,
        y,
        0,
        size,
        paint,
        light,
        star ? ParticleShape.Star : ParticleShape.Glow,
      );
      this.sparks.pin(
        MIRROR_SLOT + index,
        x + Math.sin(t * 2.3 + at.y * 3) * 0.08 * shimmer * scale,
        mirrorY(y),
        0.05,
        size * 1.3,
        paint,
        light * 0.32,
        ParticleShape.Streak,
      );
      if (tails && light > 0.01) this.tail(t, index, x, y);
      this.tailFrom[index * 2] = x;
      this.tailFrom[index * 2 + 1] = y;
    }
    this.ringMaterial.opacity = glow * 0.45;
    this.frameMaterial.opacity = glow * 0.3;
    // Group outlines: shown after a second miss, and drawn one after another on the re-bloom.
    this.outlines.forEach(({ mesh, material }, index) => {
      let show =
        frame.outlines &&
        (this.phase === 'look' || this.phase === 'fade') &&
        groupShown(pattern, index, this.phase, frame.step)
          ? glow
          : 0;
      if (this.phase === 'bloom') {
        const reveal = smooth((age - 0.35 - index * 0.4) / 0.3);
        show = reveal * glow;
        mesh.scale.setScalar(calm ? 1 : mix(1.12, 1, easeOut((age - 0.35 - index * 0.4) / 0.4)));
      } else mesh.scale.setScalar(1);
      material.opacity = show * 0.9;
    });
  }

  /** A comet tail behind a pattern spark flying out to its place: sparks laid along its path. */
  /** The spark spec put back to a plain glowing dot that glows up quickly and holds a while. */
  private sparkSpec() {
    const spec = this.sparks.spec.reset();
    spec.fadeIn = 0.04;
    spec.hold = 0.4;
    return spec;
  }

  /** Starts a free spark with the current spec at scene time `at` (now or a little later). */
  private spark(at: number, x: number, y: number, z: number, vx: number, vy: number) {
    this.sparks.spec.delay = Math.max(0, at - this.elapsed);
    this.sparks.emit(x, y, z, vx, vy);
  }

  private tail(t: number, index: number, x: number, y: number) {
    const fromX = this.tailFrom[index * 2];
    const fromY = this.tailFrom[index * 2 + 1];
    const length = Math.hypot(x - fromX, y - fromY);
    const steps = Math.min(16, Math.floor(length / TRAIL_STEP));
    if (!steps) return;
    const spec = this.sparkSpec();
    spec.life = 0.4;
    spec.size = 0.2 * this.scale;
    spec.grow = -0.7;
    spec.hold = 0.1;
    spec.alpha = 0.8;
    spec.color.copy(this.hue).lerp(this.white, 0.45);
    for (let step = 1; step <= steps; step++) {
      const k = step / steps;
      this.spark(t, mix(fromX, x, k), mix(fromY, y, k), -0.02, 0, -0.15);
    }
    this.tailFrom[index * 2] = x;
    this.tailFrom[index * 2 + 1] = y;
  }

  // ------------------------------------------------------------------------------------------
  // Events
  // ------------------------------------------------------------------------------------------

  /** Flick lights the fuse: a puff of smoke and a spit of sparks from the tube. */
  private launch(frame: FireworkFrame) {
    const t = this.elapsed;
    this.launchedAt = t;
    this.trailFrom.ready = false;
    if (this.calm) return;
    const x = this.rocketFrom.x;
    const y = this.rocketFrom.y - 0.1;
    const spec = this.sparkSpec();
    spec.shape = ParticleShape.Smoke;
    spec.cover = 0.6;
    spec.life = 1.8;
    spec.size = 0.7;
    spec.grow = 1.4;
    spec.alpha = 0.45;
    spec.fadeIn = 0.15;
    spec.hold = 0.1;
    spec.drag = 1.5;
    spec.color.copy(this.smoke);
    for (let i = 0; i < 3; i++) this.spark(t + i * 0.05, x, y + 0.1, 0.35, (i - 1) * 0.3, 0.5);
    this.sparkSpec();
    spec.shape = ParticleShape.Sparkle;
    spec.life = 0.35;
    spec.size = 0.16;
    spec.fall = 3;
    spec.twinkle = 0.6;
    spec.color.copy(frame.bigShow ? this.gold : this.warm);
    for (let i = 0; i < 10; i++) {
      const a = Math.PI / 2 + (i / 9 - 0.5) * 1.6;
      const speed = 1.2 + (i % 3) * 0.5;
      this.spark(t, x, y + 0.15, 0.4, Math.cos(a) * speed, Math.sin(a) * speed);
    }
    this.addLight(t, 0.12, this.warm, x, y);
  }

  /** The shell opens: a core flash, crackle round the edge, glitter, smoke and the sky lit. */
  private open(frame: FireworkFrame) {
    const t = this.elapsed;
    this.burstAt = t;
    const calm = this.calm;
    const pattern = frame.pattern;
    const x = this.centre.x * this.scale;
    const y = BURST_Y + this.centre.y * this.scale;
    const sparks = this.seen(pattern, frame.step);
    // Comet tails start from the centre.
    for (let index = 0; index < MAX_SPARKS; index++) {
      this.tailFrom[index * 2] = x;
      this.tailFrom[index * 2 + 1] = y;
    }
    const radius = this.patternRadius(sparks);
    this.flash(t, x, y, this.hue, radius, calm);
    this.puffs(t + 0.15, x, y, radius, this.hue, calm ? 3 : 5);
    this.addLight(t, calm ? 0.3 : 0.6, this.hue, x, y);
    if (calm) return;
    // Crackle: glints pop round the edge of the burst once its stars have landed.
    const spec = this.sparkSpec();
    spec.shape = ParticleShape.Sparkle;
    spec.life = 0.3;
    spec.size = 0.36;
    spec.hold = 0.2;
    spec.twinkle = 0.5;
    spec.color.copy(this.warm);
    const random = seededRandom(17 + frame.firework * 7 + pattern.sparks.length);
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + random() * 0.4;
      const r = radius * (1.05 + random() * 0.3);
      this.spark(
        t + 0.42 + random() * 0.35,
        x + Math.cos(a) * r,
        y + Math.sin(a) * r * 0.85,
        0.1,
        0,
        0,
      );
    }
    // Glitter: a few tiny sparks drip from each star and fall away with gravity and drag.
    this.glitter(t + 0.45, sparks, 2, 0.11, 1.5, this.hue);
  }

  /** The radius of the pattern in world units, from its centre to its farthest spark. */
  private patternRadius(sparks: readonly Spark[]) {
    const { x, y } = this.centre;
    let most = 0.5;
    for (const spark of sparks) most = Math.max(most, Math.hypot(spark.x - x, spark.y - y) + 0.5);
    return most * this.scale;
  }

  /** A shell's white-hot core: one bright swelling glow, then gone. Calm motion keeps it soft. */
  private flash(t: number, x: number, y: number, color: Color, radius: number, calm: boolean) {
    const spec = this.sparkSpec();
    spec.life = calm ? 0.9 : 0.45;
    spec.size = Math.max(1.6, radius * 1.4);
    spec.grow = calm ? 0.2 : 0.6;
    spec.fadeIn = calm ? 0.25 : 0.04;
    spec.hold = 0.05;
    spec.alpha = calm ? 0.3 : 0.55;
    spec.color.copy(color).lerp(this.white, 0.5);
    this.spark(t, x, y, -0.1, 0, 0);
    if (calm) return;
    spec.size = Math.max(0.45, radius * 0.35);
    spec.alpha = 0.9;
    spec.life = 0.18;
    spec.color.copy(this.white);
    this.spark(t, x, y, -0.05, 0, 0);
  }

  /** Smoke left by a burst, lit from inside by its colour, drifting slowly away. */
  private puffs(t: number, x: number, y: number, radius: number, color: Color, count: number) {
    const spec = this.sparkSpec();
    spec.shape = ParticleShape.Smoke;
    spec.cover = 0.35;
    spec.life = 3.4;
    spec.size = Math.max(1.2, radius * 0.9);
    spec.grow = 0.8;
    spec.fadeIn = 0.35;
    spec.hold = 0.15;
    spec.alpha = 0.3;
    spec.drag = 0.6;
    spec.color.copy(this.smoke).lerp(color, 0.45);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + 0.4;
      const r = radius * 0.45;
      this.spark(
        t + i * 0.04,
        x + Math.cos(a) * r,
        y + Math.sin(a) * r * 0.7,
        -0.4,
        Math.cos(a) * 0.25 + 0.08,
        Math.sin(a) * 0.12 + 0.06,
      );
    }
  }

  /** Tiny sparks drip from each pattern star and fall away, twinkling. */
  private glitter(
    t: number,
    sparks: readonly Spark[],
    each: number,
    size: number,
    life: number,
    color: Color,
  ) {
    const spec = this.sparkSpec();
    spec.shape = ParticleShape.Sparkle;
    spec.life = life;
    spec.size = size * Math.max(1, this.scale);
    spec.fall = 0.9;
    spec.drag = 1.4;
    spec.twinkle = 0.8;
    spec.hold = 0.35;
    spec.alpha = 0.9;
    const random = seededRandom(31 + sparks.length * 5 + this.firework);
    sparks.forEach((spark, index) => {
      for (let k = 0; k < each; k++) {
        spec.color.copy(k % 2 ? this.gold : color).lerp(this.white, 0.3);
        this.spark(
          t + random() * 0.5 + k * 0.12,
          spark.x * this.scale + (random() - 0.5) * 0.2,
          BURST_Y + spark.y * this.scale - 0.1,
          0.05,
          (random() - 0.5) * 0.5,
          -0.1 - random() * 0.3 + (index % 2) * 0.1,
        );
      }
    });
  }

  private celebrate(frame: FireworkFrame) {
    const t = this.elapsed;
    this.bloomAt = t;
    const pattern = frame.pattern;
    const calm = this.calm;
    this.centre.x = this.centre.y = 0;
    // What fell out of the cloud is no part of the answer.
    const sparks =
      pattern.story === 'out' ? pattern.sparks.filter((p) => !p.burst) : pattern.sparks;
    const radius = this.patternRadius(sparks) * 1.15;
    this.addLight(t, calm ? 0.35 : 0.7, this.hue, 0, BURST_Y);
    // A golden willow drips from every star of the re-bloom.
    const spec = this.sparkSpec();
    spec.shape = ParticleShape.Sparkle;
    spec.life = calm ? 1.6 : 2.4;
    spec.size = 0.15 * Math.max(1, this.scale);
    spec.fall = calm ? 0 : 0.7;
    spec.drag = 1.5;
    spec.twinkle = calm ? 0 : 0.6;
    spec.hold = 0.45;
    const colors = [this.hue, this.gold, this.warm];
    const random = seededRandom(5 + frame.firework * 3);
    sparks.forEach((spark, index) => {
      for (let k = 0; k < (calm ? 1 : 4); k++) {
        const angle = random() * Math.PI * 2;
        const speed = calm ? 0.15 : 0.6 + random() * 1.1;
        spec.color.copy(colors[(index + k) % colors.length]);
        this.spark(
          t + 0.12 + k * 0.08,
          spark.x * this.scale * 1.15,
          BURST_Y + spark.y * this.scale * 1.15,
          0.1,
          Math.cos(angle) * speed,
          Math.sin(angle) * speed + (calm ? 0 : 0.5),
        );
      }
    });
    if (!calm) {
      // A ring of crackle bursts round the whole pattern.
      this.sparkSpec();
      spec.shape = ParticleShape.Sparkle;
      spec.life = 0.35;
      spec.size = 0.42;
      spec.twinkle = 0.4;
      spec.color.copy(this.warm);
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * Math.PI * 2;
        const r = radius * (1.08 + random() * 0.25);
        this.spark(
          t + 0.3 + random() * 0.45,
          Math.cos(a) * r,
          BURST_Y + Math.sin(a) * r * 0.85,
          0.1,
          0,
          0,
        );
      }
      // A soft halo of the firework's colour rolls out behind it.
      this.sparkSpec();
      spec.life = 1.1;
      spec.size = 0.3;
      spec.drag = 2.4;
      spec.fall = 0.4;
      spec.hold = 0.3;
      spec.alpha = 0.8;
      spec.color.copy(this.hue).lerp(this.white, 0.25);
      for (let i = 0; i < 36; i++) {
        const a = (i / 36) * Math.PI * 2;
        const speed = radius * 2.6;
        this.spark(
          t + 0.05,
          Math.cos(a) * radius * 0.6,
          BURST_Y + Math.sin(a) * radius * 0.6,
          -0.3,
          Math.cos(a) * speed,
          Math.sin(a) * speed,
        );
      }
    }
    if (frame.finale)
      this.bloomShape(frame.shape, t + 0.5, 0, BURST_Y, this.shapeSize(), calm, this.hue);
  }

  /** Not quite: each star sputters out with a little puff and drops a couple of dim embers. */
  private fizzle() {
    const t = this.elapsed;
    this.fizzleAt = t;
    const pattern = this.pattern;
    if (!pattern) return;
    const calm = this.calm;
    const sparks = pattern.story === 'turns' ? pattern.sparks : this.seen(pattern, 0);
    const spec = this.sparkSpec();
    const random = seededRandom(43 + pattern.sparks.length);
    // Pfft: a small grey puff where each star was.
    spec.shape = ParticleShape.Smoke;
    spec.cover = 0.5;
    spec.life = 1.6;
    spec.size = 0.55 * this.scale;
    spec.grow = 1.2;
    spec.fadeIn = 0.2;
    spec.hold = 0.15;
    spec.alpha = 0.35;
    spec.drag = 1;
    spec.color.copy(this.ash);
    for (const spark of sparks)
      this.spark(
        t + 0.12 + random() * 0.25,
        spark.x * this.scale,
        BURST_Y + spark.y * this.scale,
        0.02,
        (random() - 0.5) * 0.2,
        calm ? 0 : 0.25,
      );
    // Embers drift down from every star, slowly, never alarming.
    this.sparkSpec();
    spec.shape = ParticleShape.Sparkle;
    spec.life = 1.5;
    spec.size = 0.14;
    spec.fall = calm ? 0 : 0.35;
    spec.drag = 0.6;
    spec.hold = 0.45;
    spec.alpha = 0.8;
    spec.twinkle = calm ? 0 : 0.7;
    spec.color.copy(this.ember);
    for (const spark of sparks)
      for (let k = 0; k < 2; k++)
        this.spark(
          t + 0.15 + k * 0.25,
          spark.x * this.scale + (random() - 0.5) * 0.3,
          BURST_Y + spark.y * this.scale,
          0.1,
          (random() - 0.5) * 0.4,
          calm ? -0.1 : -0.2 - random() * 0.35,
        );
  }

  private startShow(frame: FireworkFrame) {
    const t = this.elapsed;
    const calm = this.calm;
    this.cues = finaleCues(frame.launched, calm ? SHOW / 2 : SHOW, calm).slice(0, MAX_CUES);
    this.cueAt = t;
    this.cueDone.fill(0);
    this.cues.forEach((cue, index) => {
      this.cueTrail[index * 2] = Number.NaN;
    });
  }

  /** The book shape's size: as big as the sky above the town allows. */
  private shapeSize() {
    return Math.min(this.viewWidth * 0.42, (BURST_TOP - BURST_BOTTOM) * 0.44);
  }

  /** Where a show cue bursts, in world units. */
  private cueX(cue: Cue) {
    return cue.x * Math.max(1.4, this.viewWidth * 0.38);
  }
  private cueY(cue: Cue) {
    return BURST_BOTTOM + 0.7 + cue.y * (BURST_TOP - BURST_BOTTOM - 1.4);
  }

  /** The level's book shape as a big rainbow firework, sparks flying out to its outline. */
  private bloomShape(
    shape: BookShape,
    at: number,
    x: number,
    y: number,
    size: number,
    calm: boolean,
    core: Color,
  ) {
    const burst = this.shapes[this.nextShape];
    this.nextShape = (this.nextShape + 1) % SHAPES;
    burst.at = at;
    burst.x = x;
    burst.y = y;
    burst.size = size;
    burst.glittered = calm;
    shapePoints(shape, SHAPE_SPARKS).forEach((point, index) => {
      burst.points[index * 2] = point.x;
      burst.points[index * 2 + 1] = point.y;
      burst.colors[index].setHSL(point.t, 0.85, 0.62);
    });
    this.flash(at, x, y, core, size * 0.6, calm);
    this.addLight(at, calm ? 0.3 : 0.55, this.white, x, y);
  }

  private updateShapes(t: number, calm: boolean) {
    this.shapes.forEach((burst, which) => {
      const base = SHAPE_SLOT + which * SHAPE_SPARKS * 2;
      const age = t - burst.at;
      const glow = shapeGlow(age);
      if (glow <= 0) {
        this.sparks.hide(base, base + SHAPE_SPARKS * 2);
        return;
      }
      const size = Math.min(0.42, (burst.size * 0.16) / Math.sqrt(SHAPE_SPARKS / 64));
      for (let index = 0; index < SHAPE_SPARKS; index++) {
        const spread = calm ? 1 : shapeSpread(age, index, SHAPE_SPARKS);
        const reach = mix(0.06, 1, spread) * burst.size;
        const x = burst.x + burst.points[index * 2] * reach;
        const y = burst.y + burst.points[index * 2 + 1] * reach;
        // Every few sparks twinkle once it has settled; the outline itself stays steady.
        const twinkle =
          calm || index % 5 ? 1 : 0.75 + 0.25 * Math.sin(age * 9 + index * 1.7) * smooth(age - 1);
        const color = this.paint.copy(burst.colors[index]);
        if (!calm) color.lerp(this.white, 0.6 * (1 - smooth(age / 0.6)));
        this.sparks.pin(base + index, x, y, 0.15, size, color, glow * twinkle, ParticleShape.Glow);
        this.sparks.pin(
          base + SHAPE_SPARKS + index,
          x,
          mirrorY(y),
          0.05,
          size * 1.4,
          color,
          glow * 0.25,
          ParticleShape.Streak,
        );
      }
      // Once the outline has drawn itself, glitter falls from it.
      if (!burst.glittered && age > 0.9) {
        burst.glittered = true;
        const spec = this.sparkSpec();
        spec.shape = ParticleShape.Sparkle;
        spec.life = 1.8;
        spec.size = 0.13;
        spec.fall = 0.8;
        spec.drag = 1.2;
        spec.twinkle = 0.8;
        for (let index = 0; index < SHAPE_SPARKS; index += 3) {
          spec.color.copy(burst.colors[index]).lerp(this.white, 0.4);
          this.spark(
            t + (index / SHAPE_SPARKS) * 0.6,
            burst.x + burst.points[index * 2] * burst.size,
            burst.y + burst.points[index * 2 + 1] * burst.size,
            0.1,
            0,
            -0.2,
          );
        }
      }
    });
  }

  // ------------------------------------------------------------------------------------------
  // Shells of the show
  // ------------------------------------------------------------------------------------------

  private shell(t: number, kind: ShellKind, x: number, y: number, color: Color, calm: boolean) {
    const spec = this.sparkSpec();
    const random = seededRandom(Math.round(x * 100 + y * 1000) + 7);
    switch (kind) {
      case 'peony':
      case 'ring': {
        const ring = kind === 'ring';
        const count = ring ? 30 : 40;
        const tilt = (random() - 0.5) * 0.8;
        const radius = ring ? 1.25 : 1.4;
        spec.life = calm ? 1.8 : 1.6;
        spec.size = 0.26;
        spec.drag = 2.4;
        spec.fall = calm ? 0 : 0.7;
        spec.hold = 0.4;
        spec.fadeIn = calm ? 0.35 : 0.04;
        spec.twinkle = calm ? 0 : 0.25;
        for (let i = 0; i < count; i++) {
          const a = (i / count) * Math.PI * 2 + random() * (ring ? 0 : 0.2);
          // A ring is a flat circle seen at a tilt; a peony fills a ball.
          const reach = ring ? 1 : 0.55 + random() * 0.45;
          const dx = Math.cos(a) * reach;
          const dy = Math.sin(a) * reach * (ring ? 0.55 : 1);
          const rx = dx * Math.cos(tilt) - dy * Math.sin(tilt);
          const ry = dx * Math.sin(tilt) + dy * Math.cos(tilt);
          spec.color.copy(color).lerp(this.white, i % 4 ? 0 : 0.5);
          if (calm) {
            this.spark(t, x + rx * radius, y + ry * radius, -0.1, 0, 0);
            continue;
          }
          const speed = radius * 2.4;
          // Each star, then two fainter copies a moment later: a comet tail along its path.
          for (let k = 0; k < 3; k++) {
            spec.size = 0.26 * (1 - k * 0.3);
            spec.alpha = 1 - k * 0.35;
            // They leave from a small ring, so the shell's first frame is not one white blob.
            this.spark(t + k * 0.035, x + rx * 0.15, y + ry * 0.15, -0.1, rx * speed, ry * speed);
          }
        }
        break;
      }
      case 'crackle': {
        spec.shape = ParticleShape.Sparkle;
        spec.life = 0.55;
        spec.size = 0.34;
        spec.drag = 3;
        spec.twinkle = 0.9;
        spec.hold = 0.3;
        for (let i = 0; i < 26; i++) {
          const a = random() * Math.PI * 2;
          const speed = 1 + random() * 2.2;
          spec.color.copy(i % 3 ? this.warm : color);
          this.spark(t + random() * 0.25, x, y, -0.05, Math.cos(a) * speed, Math.sin(a) * speed);
        }
        break;
      }
      case 'willow': {
        spec.shape = ParticleShape.Sparkle;
        spec.life = calm ? 2 : 3;
        spec.size = 0.2;
        spec.drag = 1.1;
        spec.fall = calm ? 0 : 1.5;
        spec.hold = 0.5;
        spec.twinkle = calm ? 0 : 0.45;
        for (let i = 0; i < 44; i++) {
          const a = (i / 44) * Math.PI * 2;
          const speed = 1.5 + random() * 0.6;
          // Long golden strands: each star followed by three fainter copies.
          for (let k = 0; k < 4; k++) {
            spec.alpha = 1 - k * 0.2;
            spec.size = 0.2 * (1 - k * 0.12);
            spec.color.copy(this.gold).lerp(this.white, k ? 0 : 0.3);
            this.spark(
              t + k * 0.09,
              x,
              y,
              -0.15,
              Math.cos(a) * speed,
              Math.sin(a) * speed * 0.9 + 0.3,
            );
          }
        }
        break;
      }
      case 'shape':
        break;
    }
  }

  private updateShow(t: number, frame: FireworkFrame, calm: boolean) {
    if (!this.cues.length) return;
    const since = t - this.cueAt;
    this.cues.forEach((cue, index) => {
      if (this.cueDone[index]) return;
      const x = this.cueX(cue);
      const y = this.cueY(cue);
      const launch = cue.at - cue.rise;
      if (since < launch) return;
      if (since < cue.at && cue.rise > 0) {
        // The rocket climbs from the far shore on a glittering trail.
        const point = rocketAt(
          (since - launch) / cue.rise,
          x * 0.85,
          0.05,
          x,
          y,
          1,
          this.rocketPoint,
        );
        this.rocketTrail(t, index, point.x, point.y, false, 0.6);
        const spec = this.sparkSpec();
        spec.life = 0.05;
        spec.size = 0.22 * point.glow;
        spec.hold = 0.8;
        spec.fadeIn = 0;
        spec.color.copy(this.warm);
        this.spark(t, point.x, point.y, 0, 0, 0);
        return;
      }
      this.cueDone[index] = 1;
      const color = cue.hue < 0 ? this.gold : this.paint.set(HUES[cue.hue % HUES.length]);
      this.addLight(t, cue.light * (calm ? 0.6 : 1), color, x, y);
      if (cue.kind === 'shape') {
        this.bloomShape(frame.shape, t, 0, BURST_Y + 0.3, this.shapeSize(), calm, this.white);
        return;
      }
      this.flash(t, x, y, color, cue.kind === 'willow' ? 1.3 : 0.9, calm);
      this.shell(t, cue.kind, x, y, color, calm);
      if (!calm && cue.kind !== 'crackle') this.puffs(t + 0.2, x, y, 1.1, color, 2);
    });
  }

  /** Lays sparks along a rocket's path since last frame: a light streak and falling glitter. */
  private rocketTrail(
    t: number,
    index: number,
    x: number,
    y: number,
    big: boolean,
    strength: number,
  ) {
    const fromX = index < 0 ? this.trailFrom.x : this.cueTrail[index * 2];
    const fromY = index < 0 ? this.trailFrom.y : this.cueTrail[index * 2 + 1];
    const fresh = index < 0 ? !this.trailFrom.ready : Number.isNaN(fromX);
    if (index < 0) {
      this.trailFrom.x = x;
      this.trailFrom.y = y;
      this.trailFrom.ready = true;
    } else {
      this.cueTrail[index * 2] = x;
      this.cueTrail[index * 2 + 1] = y;
    }
    if (fresh) return;
    const length = Math.hypot(x - fromX, y - fromY);
    const steps = Math.min(24, Math.floor(length / TRAIL_STEP));
    const spec = this.sparks.spec;
    for (let step = 1; step <= steps; step++) {
      const k = step / steps;
      const px = mix(fromX, x, k);
      const py = mix(fromY, y, k);
      // The streak: a fading line of warm light.
      this.sparkSpec();
      spec.life = 0.6;
      spec.size = 0.16 * strength + 0.04;
      spec.grow = -0.6;
      spec.hold = 0.05;
      spec.alpha = 0.85;
      spec.color.copy(big ? this.gold : this.warm);
      this.spark(t, px, py - 0.12, 0.12, 0, -0.1);
      // Glitter shed along the way, falling and twinkling.
      if (step % (big ? 2 : 4)) continue;
      spec.shape = ParticleShape.Sparkle;
      spec.life = big ? 1.1 : 0.8;
      spec.size = 0.13;
      spec.grow = -0.3;
      spec.fall = 1;
      spec.drag = 0.8;
      spec.twinkle = 0.9;
      spec.hold = 0.3;
      spec.alpha = 0.9;
      const side = Math.sin(t * 37 + step * 2.1);
      this.spark(t, px, py - 0.15, 0.12, side * 0.45, -0.2);
    }
  }

  /** Remembers a burst's light, so the sky and lake glow in its colour for a moment. */
  private addLight(t: number, light: number, color: Color, x: number, y: number) {
    const slot = this.lights[this.nextLight];
    this.nextLight = (this.nextLight + 1) % LIGHTS;
    slot.at = t;
    slot.light = light;
    slot.x = x;
    slot.y = y;
    slot.color.copy(color);
  }

  /** The sky, the lake and every lit thing take on the colour of the bursts now in the air. */
  private updateLights(t: number, calm: boolean) {
    const level = skyLevel(t, this.lights);
    let weight = 0;
    let x = 0;
    let y = 0;
    const color = this.lightColor.setRGB(0, 0, 0);
    for (const light of this.lights) {
      const age = t - light.at;
      if (age < 0 || age > 1.4) continue;
      const w = Math.max(0.001, light.light * (1 - age / 1.4));
      weight += w;
      x += light.x * w;
      y += light.y * w;
      color.r += light.color.r * w;
      color.g += light.color.g * w;
      color.b += light.color.b * w;
    }
    if (weight > 0) {
      x /= weight;
      y /= weight;
      color.multiplyScalar(1 / weight);
    }
    // The rocket's own little light on the water as it climbs.
    const rocket = this.rocket.visible ? 0.18 : 0;
    const sky = this.skyWash;
    sky.visible = level > 0.002;
    if (sky.visible) {
      sky.material.color.copy(color);
      sky.material.opacity = level * (calm ? 0.24 : 0.36);
      sky.position.set(x * 0.6, Math.max(BURST_BOTTOM + 1, y) + 0.5, sky.position.z);
    }
    const lake = this.lakeWash;
    lake.visible = level + rocket > 0.002;
    if (lake.visible) {
      if (weight > 0) lake.material.color.copy(color).lerp(this.warm, rocket / (level + rocket));
      else lake.material.color.copy(this.warm);
      lake.material.opacity = Math.min(0.75, level * 0.6 + rocket);
      const lx = weight > 0 ? x : this.rocket.position.x;
      lake.position.set(lx, -1.1, lake.position.z);
    }
    // Ambient light carries the colour onto the fox, the crowd and the town.
    this.fill.color.copy(this.fillColor);
    if (weight > 0) this.fill.color.lerp(color, Math.min(0.6, level * 0.7));
    this.fill.intensity = 1.1 + level * (calm ? 0.6 : 1.3);
  }

  // ------------------------------------------------------------------------------------------
  // The frame loop
  // ------------------------------------------------------------------------------------------

  protected update(dt: number, t: number) {
    const frame = this.frame;
    if (!frame || !this.pattern) return;
    const calm = this.calm;
    this.follow(dt, calm);
    this.updateHarbour(dt, t, frame, calm);
    this.updateCloud(dt, frame, calm);
    this.updatePattern(dt, t, frame, calm);
    this.updateRocket(t, frame, calm);
    this.updateShow(t, frame, calm);
    this.updateShapes(t, calm);
    this.updateFox(t, frame, calm);
    this.updateCrowd(t, frame, calm);
    this.updateLights(t, calm);
    // Spark sizes are in device pixels, and the stage may change the pixel ratio any frame.
    this.sparks.update(dt);
  }

  /** The harbour's own life, and the round building up in it: windows and lanterns. */
  private updateHarbour(dt: number, t: number, frame: FireworkFrame, calm: boolean) {
    const go = calm ? 0 : t;
    const done = frame.launched.length;
    this.town.light(0.3 + 0.7 * Math.min(1, done / LAMPS));
    this.wheel.roll(0.2 + go * 0.12);
    for (const cloud of this.clouds)
      cloud.position.x =
        (cloud.userData['x'] as number) + Math.sin(go * 0.03 + cloud.position.y) * 1.5;
    this.boats.forEach((boat, index) => {
      boat.rotation.z = Math.sin(go * 0.9 + index * 2) * 0.05;
      boat.position.z = 0.1 + index * 0.02;
    });
    this.town.lamps.forEach((x, index) => {
      const shimmer = Math.sin(go * 1.7 + index * 1.9);
      this.matrix.makeScale(0.2 + shimmer * 0.03, 0.75 + shimmer * 0.12, 1);
      this.matrix.setPosition(x, -0.36, 0);
      this.glints.setMatrixAt(index, this.matrix);
    });
    this.glints.instanceMatrix.needsUpdate = true;
    // A lantern drifts from the jetty to its place while the next rocket gets ready.
    const half = this.viewWidth / 2;
    for (let i = 0; i < LAMPS; i++) {
      const out = i < done;
      if (!out) this.sent[i] = 0;
      else this.sent[i] = calm ? 1 : Math.min(1, this.sent[i] + dt / 3.2);
      const k = smooth(this.sent[i]);
      const seat = lanternSeat(i);
      const x = mix(this.jetty.position.x + 0.9, seat.x * half * 0.92, k);
      const y = mix(-1.5, seat.y, k) + Math.sin(go * 1.1 + i * 1.7) * 0.02;
      const size = out ? mix(1.15, seat.size, k) : 0;
      this.matrix.makeScale(size, size, size);
      this.matrix.setPosition(x, y, 0.3 + (1 - seat.size) * -0.2);
      this.paper.setMatrixAt(i, this.matrix);
      this.matrix.makeScale(size * 1.1, size * 1.3, 1);
      this.matrix.setPosition(x, y - 0.08 * size, 0.45);
      this.paperGlow.setMatrixAt(i, this.matrix);
      if (!out) continue;
      this.paint.set(HUES[frame.launched[i] % HUES.length]);
      this.paperGlow.setColorAt(i, this.paint);
      this.paper.setColorAt(i, this.paint.lerp(this.white, 0.12));
    }
    for (const mesh of [this.paper, this.paperGlow]) {
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  }

  private updateRocket(t: number, frame: FireworkFrame, calm: boolean) {
    const rising = this.phase === 'launch' && !calm;
    const k = (t - this.launchedAt) / RISE;
    this.rocket.visible = rising && k >= 0 && k < 1;
    if (!this.rocket.visible) {
      this.sparks.hide(ROCKET_SLOT, ROCKET_SLOT + 2);
      return;
    }
    const point = rocketAt(
      k,
      this.rocketFrom.x,
      this.rocketFrom.y,
      this.centre.x * this.scale,
      BURST_Y + this.centre.y * this.scale,
      1,
      this.rocketPoint,
    );
    this.rocket.position.set(point.x, point.y, 0.2);
    this.rocket.rotation.z = point.lean;
    // The rocket stretches as it leaves the tube and pulls in as it slows at the top.
    const stretch = 1 + 0.25 * (1 - smooth(k / 0.35)) - 0.12 * smooth((k - 0.7) / 0.3);
    this.rocket.scale.set(1 / Math.sqrt(stretch), stretch, 1 / Math.sqrt(stretch));
    // Its burning head, and a soft halo that swells in the breath before the burst.
    const headX = point.x + Math.sin(-point.lean) * -0.22;
    const headY = point.y - Math.cos(point.lean) * 0.22;
    this.sparks.pin(
      ROCKET_SLOT,
      headX,
      headY,
      0.25,
      0.34 * point.glow,
      this.warm,
      1,
      ParticleShape.Glow,
    );
    this.sparks.pin(
      ROCKET_SLOT + 1,
      point.x,
      point.y,
      0.18,
      1.3 * point.glow * point.glow,
      this.warm,
      0.22 * point.glow,
      ParticleShape.Glow,
    );
    this.rocketTrail(t, -1, headX, headY, frame.bigShow, 1);
  }

  // ------------------------------------------------------------------------------------------
  // Flick and the crowd
  // ------------------------------------------------------------------------------------------

  private updateFox(t: number, frame: FireworkFrame, calm: boolean) {
    const idle = calm ? 0 : 1;
    // Breathing and a lazy tail.
    this.foxBody.scale.y = 1 + Math.sin(t * 2) * 0.012 * idle;
    this.foxTail.rotation.y = Math.sin(t * 1.3) * 0.18 * idle;
    this.scarfEnd.rotation.z = -0.25 + Math.sin(t * 2.6) * 0.12 * idle;

    // Lighting the fuse: the paw with the taper dips to the tube while the rocket starts.
    const lit = t - this.launchedAt;
    const lighting = this.phase === 'launch' ? 1 - smooth((lit - 0.35) / 0.3) : 0;
    // Looking up at the burst.
    const watching =
      this.phase === 'look' ||
      this.phase === 'fade' ||
      this.phase === 'bloom' ||
      this.phase === 'show';
    const peek = t - this.peekAt;
    const peeking = peek >= 0 && peek < 1.8;
    const show = this.phase === 'show';
    const duck = t - this.fizzleAt;
    const ducking = duck >= 0 && duck < 1.3 ? Math.sin((duck / 1.3) * Math.PI) : 0;
    const cheer = t - this.bloomAt;
    const hop = !calm && cheer >= 0 && cheer < 0.8 ? Math.sin((cheer / 0.8) * Math.PI) * 0.18 : 0;

    this.taper.visible = lighting > 0 && !peeking;
    this.telescope.visible = peeking;
    this.sparkler.visible = show;
    // The arm hangs from the shoulder; turning it forward (+z rotation) raises the paw.
    const armTarget = peeking
      ? 2.5
      : show
        ? 2.85 + Math.sin(t * 5) * 0.3 * idle
        : lighting > 0
          ? mix(0.15, 0.75, lighting)
          : 0.15;
    this.foxArm.rotation.z = armTarget;
    this.foxHead.rotation.z = peeking ? 0.25 : watching ? 0.32 : lighting > 0 ? -0.15 : 0.05;
    // A laugh: the head bobs while Flick ducks.
    this.foxHead.rotation.x = ducking * Math.sin(duck * 18) * 0.12 * idle;
    this.fox.scale.y = 1 - ducking * 0.14;
    this.fox.position.y = JETTY_Y + 0.06 + hop;

    // The sparkler throws tiny golden sparks.
    if (show && !calm) {
      this.sparkler.updateMatrixWorld(true);
      const tip = this.sparkler.localToWorld(this.probe.set(0, 0.42, 0));
      const spec = this.sparkSpec();
      spec.shape = ParticleShape.Sparkle;
      spec.life = 0.35;
      spec.size = 0.14;
      spec.fall = 1;
      spec.twinkle = 0.7;
      spec.color.copy(this.gold);
      for (let i = 0; i < 2; i++) {
        const a = t * 23 + i * 2.4;
        this.spark(t, tip.x, tip.y, tip.z, Math.cos(a) * 0.7, Math.sin(a) * 0.7);
      }
    }
  }

  private updateCrowd(t: number, frame: FireworkFrame, calm: boolean) {
    const ooh = t - this.burstAt;
    const cheer = t - this.bloomAt;
    for (let index = 0; index < this.crowd.length; index++) {
      const creature = this.crowd[index];
      if (!creature.holder.visible) continue;
      // "Ooh": heads lift as a burst opens. "Aah": a happy bounce on a right answer.
      const look =
        ooh >= 0 && ooh < 1.2 && this.phase === 'look' ? Math.sin((ooh / 1.2) * Math.PI) : 0;
      const bounce =
        !calm && cheer >= 0 && cheer < 1.4
          ? Math.abs(Math.sin((cheer + creature.phase * 0.2) * 9)) * 0.16 * (1 - cheer / 1.4)
          : 0;
      const sway = calm ? 0 : Math.sin(t * 1.2 + creature.phase) * 0.02;
      creature.body.position.y = bounce;
      creature.body.rotation.z = sway;
      creature.head.rotation.x = -look * 0.3;
      // Every third one brought a lantern; in the Big show they all hold one up.
      const lift = frame.bigShow || this.phase === 'show' ? 1 : index % 3 === 1 ? 0.7 : 0;
      const s = creature.lantern.scale.x + (lift - creature.lantern.scale.x) * 0.08;
      creature.lantern.scale.setScalar(Math.max(0.001, s));
      creature.lantern.visible = s > 0.01;
      creature.lantern.position.y = 0.95 + (calm ? 0 : Math.sin(t * 2 + creature.phase) * 0.04);
    }
  }

  // ------------------------------------------------------------------------------------------
  // Building the lakeside
  // ------------------------------------------------------------------------------------------

  /** Dusk behind the hills: the moon, soft clouds, stars, far mountains and the castle. */
  private buildSky() {
    const sky = new Mesh(
      new PlaneGeometry(160, 40),
      new MeshBasicMaterial({
        map: gradientTexture([
          [0, '#120d38'],
          [0.62, '#171146'],
          [0.76, '#241a5c'],
          [0.88, '#3f2a72'],
          [0.945, '#76467f'],
          [0.985, '#d98a80'],
          [1, '#f7b98a'],
        ]),
      }),
    );
    sky.position.set(0, 19.6, -2);
    this.far.add(sky);

    const random = seededRandom(7);
    const count = 260;
    const position = new Float32Array(count * 3);
    for (let i = 0; i < count; i++)
      position.set([(random() - 0.5) * 46, 2.4 + Math.pow(random(), 0.8) * 13, -1.8], i * 3);
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(position, 3));
    this.far.add(
      new Points(
        geometry,
        new PointsMaterial({
          size: 0.2,
          map: this.glowMap,
          color: '#e6e0ff',
          transparent: true,
          opacity: 0.7,
          depthWrite: false,
        }),
      ),
    );

    const halo = new Mesh(new PlaneGeometry(5, 5), additive(this.washMap, '#ffdca8', 0.22));
    const disc = new Mesh(
      new PlaneGeometry(1.25, 1.25),
      new MeshBasicMaterial({ map: this.moonMap, transparent: true }),
    );
    disc.position.z = 0.01;
    this.moon.add(halo, disc);
    this.far.add(this.moon);

    for (const [x, y, w, h, opacity] of [
      [-9, 3.4, 9, 1, 0.16],
      [2, 1.9, 12, 0.7, 0.16],
      [10, 4.2, 8, 0.9, 0.15],
      [-2.5, 5.9, 7, 0.7, 0.1],
    ]) {
      const cloud = new Mesh(new PlaneGeometry(w, h), additive(this.washMap, '#b98ad0', opacity));
      cloud.position.set(x, y, 0.3);
      cloud.userData['x'] = x;
      this.clouds.push(cloud);
      this.far.add(cloud);
    }

    // Two ridges of far mountains.
    for (const [z, base, high, step, color] of [
      [0.5, 0.7, 1.15, 2.6, '#7a5490'],
      [0.8, 0.45, 0.8, 1.7, '#513f80'],
    ] as const) {
      const shape = new Shape();
      shape.moveTo(-40, -1);
      for (let x = -40; x <= 40; x += step)
        shape.quadraticCurveTo(x - step * 0.4, base, x, base + random() * high);
      shape.lineTo(40, -1);
      const ridge = new Mesh(new ShapeGeometry(shape, 6), new MeshBasicMaterial({ color }));
      ridge.position.z = z;
      this.far.add(ridge);
    }
    this.castle.position.z = 1.4;
    this.far.add(this.castle);
    this.scene.add(this.far);
  }

  private buildBank() {
    const shape = new Shape();
    shape.moveTo(-60, -20);
    shape.lineTo(-60, BANK_Y - 0.13);
    for (let x = -60; x <= 60; x += 1)
      shape.lineTo(x, BANK_Y + Math.sin(x * 0.9) * 0.08 + Math.sin(x * 2.3) * 0.04);
    shape.lineTo(60, -20);
    const bank = new Mesh(
      new ShapeGeometry(shape),
      new MeshStandardMaterial({ color: '#2b3a52', roughness: 1 }),
    );
    bank.position.z = BANK_Z;
    this.scene.add(bank);
  }

  private buildJetty() {
    const wood = new MeshStandardMaterial({ color: '#8a5a36', roughness: 0.85 });
    const dark = new MeshStandardMaterial({ color: '#5e3c24', roughness: 0.9 });
    const deck = new Mesh(new BoxGeometry(1.9, 0.12, 2.6), wood);
    deck.position.set(0, JETTY_Y - 0.06, 0.55);
    this.jetty.add(deck);
    for (const [x, z] of [
      [-0.85, -0.6],
      [0.85, -0.6],
      [-0.85, 0.9],
      [0.85, 0.9],
    ]) {
      const post = new Mesh(new CylinderGeometry(0.07, 0.07, 0.9, 10), dark);
      post.position.set(x, JETTY_Y - 0.35, z);
      this.jetty.add(post);
    }
    // A lantern post at the end of the jetty.
    const pole = new Mesh(new CylinderGeometry(0.035, 0.035, 1.2, 8), dark);
    pole.position.set(-0.78, JETTY_Y + 0.6, -0.5);
    const lamp = new Mesh(
      new SphereGeometry(0.11, 12, 10),
      new MeshBasicMaterial({ color: '#ffcf7a' }),
    );
    lamp.position.set(-0.78, JETTY_Y + 1.25, -0.5);
    this.jetty.add(pole, lamp);
    this.scene.add(this.jetty);

    // The launch tube Flick lights the rockets in.
    const paper = new MeshStandardMaterial({ color: '#2f8f9a', roughness: 0.7 });
    const tube = new Mesh(new CylinderGeometry(0.13, 0.15, 0.5, 14), paper);
    tube.position.y = JETTY_Y + 0.25;
    const band = new Mesh(
      new CylinderGeometry(0.155, 0.155, 0.08, 14),
      new MeshStandardMaterial({ color: '#ffd45c' }),
    );
    band.position.y = JETTY_Y + 0.3;
    this.tube.add(tube, band);
    this.tube.position.z = 0.3;
    this.scene.add(this.tube);
  }

  private buildRocket() {
    const body = new Mesh(
      new CylinderGeometry(0.07, 0.07, 0.36, 10),
      new MeshStandardMaterial({ color: '#ffd45c', emissive: '#6b4a00' }),
    );
    const tip = new Mesh(
      new ConeGeometry(0.08, 0.16, 10),
      new MeshStandardMaterial({ color: '#7cc8ff', emissive: '#1d4a6b' }),
    );
    tip.position.y = 0.26;
    this.rocket.add(body, tip);
    this.rocket.visible = false;
    this.scene.add(this.rocket);
  }

  /**
   * Flick: a fox sitting up on the jetty, three-quarters toward the sky. A slim body and chest,
   * a long snout, big pointed ears with dark tips, slim legs with dark socks and a big bushy tail
   * with a white tip, plus brass goggles pushed up on the forehead and a teal scarf.
   */
  private buildFox() {
    const orange = new MeshStandardMaterial({ color: '#e0782f', roughness: 0.75 });
    const cream = new MeshStandardMaterial({ color: '#fff0d8', roughness: 0.8 });
    const sock = new MeshStandardMaterial({ color: '#3b2418', roughness: 0.8 });
    const brass = new MeshStandardMaterial({ color: '#d6a63f', metalness: 0.6, roughness: 0.35 });
    const lens = new MeshStandardMaterial({
      color: '#9fe3ff',
      emissive: '#2d6f8c',
      roughness: 0.1,
    });
    const scarf = new MeshStandardMaterial({ color: '#2fb5a8', roughness: 0.7 });
    const eyeMaterial = new MeshStandardMaterial({ color: '#1d130c', roughness: 0.3 });
    const sphere = new SphereGeometry(1, 24, 18);
    const part = (
      material: Material,
      sx: number,
      sy: number,
      sz: number,
      x: number,
      y: number,
      z: number,
    ) => {
      const mesh = new Mesh(sphere, material);
      mesh.scale.set(sx, sy, sz);
      mesh.position.set(x, y, z);
      return mesh;
    };

    // Haunches, body and chest: a sitting fox leans its chest up and forward.
    const haunch = part(orange, 0.36, 0.32, 0.3, -0.12, 0.3, 0);
    const body = part(orange, 0.24, 0.42, 0.24, 0.08, 0.62, 0);
    body.rotation.z = -0.45;
    const chest = part(cream, 0.15, 0.3, 0.17, 0.2, 0.66, 0.05);
    chest.rotation.z = -0.4;
    const thigh = part(orange, 0.2, 0.22, 0.12, -0.08, 0.26, 0.2);
    const foot = part(orange, 0.16, 0.06, 0.08, 0.06, 0.05, 0.23);
    this.foxBody.add(haunch, body, chest, thigh, foot);

    // Slim front legs with dark socks; the near one is the arm that lights fuses.
    const leg = new CylinderGeometry(0.045, 0.04, 0.5, 10);
    const farLeg = new Mesh(leg, orange);
    farLeg.position.set(0.28, 0.27, -0.1);
    const farSock = new Mesh(new CylinderGeometry(0.045, 0.05, 0.16, 10), sock);
    farSock.position.set(0.28, 0.07, -0.1);
    this.foxBody.add(farLeg, farSock);
    const upper = new Mesh(leg, orange);
    upper.position.y = -0.25;
    const paw = new Mesh(new CylinderGeometry(0.045, 0.05, 0.16, 10), sock);
    paw.position.y = -0.52;
    this.foxArm.add(upper, paw);
    this.foxArm.position.set(0.28, 0.6, 0.1);
    // What the paw holds: a glowing taper, a telescope, or a sparkler at the show.
    const stick = new Mesh(
      new CylinderGeometry(0.015, 0.015, 0.4, 6),
      new MeshStandardMaterial({ color: '#c8b28a' }),
    );
    stick.position.y = 0.15;
    const flame = new Sprite(
      new SpriteMaterial({
        map: this.glowMap,
        color: '#ffc46b',
        transparent: true,
        blending: AdditiveBlending,
        depthWrite: false,
      }),
    );
    flame.scale.setScalar(0.22);
    flame.position.y = 0.36;
    this.taper.add(stick, flame);
    this.taper.position.y = -0.55;
    this.taper.rotation.z = Math.PI;
    const glass = new Mesh(new CylinderGeometry(0.05, 0.075, 0.5, 14), brass);
    glass.rotation.z = Math.PI / 2;
    glass.position.set(0.18, 0, 0);
    this.telescope.add(glass);
    // Held at the eye and pointing up at the sky (the arm itself is turned up by 2.5 rad).
    this.telescope.position.set(0.02, -0.5, 0.04);
    this.telescope.rotation.z = -1.5;
    const wand = new Mesh(
      new CylinderGeometry(0.012, 0.012, 0.5, 6),
      new MeshStandardMaterial({ color: '#9a9aa6', metalness: 0.6 }),
    );
    wand.position.y = 0.2;
    const fizz = new Sprite(
      new SpriteMaterial({
        map: this.glowMap,
        color: '#ffe08a',
        transparent: true,
        blending: AdditiveBlending,
        depthWrite: false,
      }),
    );
    fizz.scale.setScalar(0.32);
    fizz.position.y = 0.44;
    this.sparkler.add(wand, fizz);
    this.sparkler.position.y = -0.55;
    this.sparkler.rotation.z = Math.PI;
    this.foxArm.add(this.taper, this.telescope, this.sparkler);
    this.foxBody.add(this.foxArm);

    // The head: round skull, long tapering snout with a dark nose, cream cheeks.
    const skull = part(orange, 0.2, 0.18, 0.18, 0, 0, 0);
    const snout = new Mesh(new ConeGeometry(0.1, 0.32, 16), orange);
    snout.rotation.z = -Math.PI / 2;
    snout.scale.set(1, 1, 0.85);
    snout.position.set(0.27, -0.05, 0);
    const jaw = new Mesh(new ConeGeometry(0.08, 0.26, 14), cream);
    jaw.rotation.z = -Math.PI / 2;
    jaw.position.set(0.24, -0.1, 0);
    const nose = part(sock, 0.035, 0.03, 0.035, 0.43, -0.05, 0);
    const cheekNear = part(cream, 0.1, 0.08, 0.06, 0.08, -0.08, 0.13);
    const cheekFar = part(cream, 0.1, 0.08, 0.06, 0.08, -0.08, -0.13);
    const eyeNear = part(eyeMaterial, 0.032, 0.036, 0.02, 0.14, 0.03, 0.12);
    const eyeFar = part(eyeMaterial, 0.032, 0.036, 0.02, 0.14, 0.03, -0.12);
    this.foxHead.add(skull, snout, jaw, nose, cheekNear, cheekFar, eyeNear, eyeFar);
    for (const side of [-1, 1]) {
      const ear = new Mesh(new ConeGeometry(0.1, 0.3, 4), orange);
      ear.scale.set(1, 1, 0.45);
      ear.position.set(-0.04, 0.24, side * 0.1);
      ear.rotation.set(side * -0.25, 0, 0.08);
      const inner = new Mesh(new ConeGeometry(0.06, 0.2, 4), cream);
      inner.scale.set(1, 1, 0.3);
      inner.position.set(0.02, -0.02, 0);
      const tip = new Mesh(new ConeGeometry(0.045, 0.1, 4), sock);
      tip.position.y = 0.11;
      ear.add(inner, tip);
      this.foxHead.add(ear);
      // Brass goggles pushed up on the forehead.
      const ring = new Mesh(new TorusGeometry(0.055, 0.018, 8, 18), brass);
      ring.position.set(0.12, 0.12, side * 0.075);
      ring.rotation.y = Math.PI / 2 - 0.3 * side;
      const glassDisc = part(lens, 0.012, 0.05, 0.05, 0.125, 0.12, side * 0.075);
      this.foxHead.add(ring, glassDisc);
    }
    // The goggle strap wraps round the head just above the eyes.
    const strap = new Mesh(
      new TorusGeometry(0.185, 0.016, 6, 30),
      new MeshStandardMaterial({ color: '#5a3a24' }),
    );
    strap.position.set(0.0, 0.11, 0);
    strap.rotation.set(Math.PI / 2, -0.25, 0);
    this.foxHead.add(strap);
    this.foxHead.position.set(0.3, 1.04, 0);
    this.foxBody.add(this.foxHead);

    // The scarf, with an end that flutters.
    const wrap = new Mesh(new TorusGeometry(0.15, 0.055, 10, 24), scarf);
    wrap.position.set(0.24, 0.86, 0);
    wrap.rotation.set(Math.PI / 2, 0.35, 0);
    const end = new Mesh(new BoxGeometry(0.1, 0.3, 0.04), scarf);
    end.position.y = -0.15;
    this.scarfEnd.add(end);
    this.scarfEnd.position.set(0.12, 0.84, 0.13);
    this.foxBody.add(wrap, this.scarfEnd);

    // The big bushy tail curls around the haunches, ending in a white tip.
    const tailBits: [number, number, number, number, Material][] = [
      [-0.42, 0.18, 0.05, 0.15, orange],
      [-0.56, 0.12, 0.2, 0.19, orange],
      [-0.5, 0.08, 0.42, 0.18, orange],
      [-0.3, 0.07, 0.55, 0.15, orange],
      [-0.1, 0.07, 0.58, 0.11, cream],
    ];
    for (const [x, y, z, r, material] of tailBits)
      this.foxTail.add(part(material, r * 1.15, r * 0.8, r, x, y, z));
    this.foxBody.add(this.foxTail);

    for (const mesh of [haunch, body]) mesh.castShadow = false;
    this.fox.add(this.foxBody);
    this.fox.rotation.y = -0.55;
    this.fox.scale.setScalar(1);
    this.fox.position.set(0, JETTY_Y, 0.25);
    this.scene.add(this.fox);
  }

  private buildCrowd() {
    const random = seededRandom(23);
    // By kind: bunny, cat, bear cub, owl. Each has a second coat, so neighbours differ.
    const coats = [
      '#cdb9d8',
      '#b98f86',
      '#8d6277',
      '#6f8fb8',
      '#e0c4b0',
      '#8f86b8',
      '#a9785f',
      '#7fa39a',
    ];
    const scarves = ['#ff8fb3', '#ffc46b', '#7fd0e8', '#8fdc9a', '#b79af0'];
    const belly = new MeshStandardMaterial({
      color: '#f0dcd2',
      emissive: '#4a3a52',
      roughness: 0.9,
    });
    const dark = new MeshBasicMaterial({ color: '#241a3a' });
    const scarfShape = new TorusGeometry(0.135, 0.042, 8, 18);
    const sphere = new SphereGeometry(1, 18, 14);
    const bulbColors = ['#ffcf7a', '#ff9ccf', '#8fd3ff', '#b7f0a0'];
    const eyeMaterial = new MeshBasicMaterial({ color: '#f3eaff' });
    const poleGeometry = new CylinderGeometry(0.018, 0.018, 0.5, 6);
    const poleMaterial = new MeshStandardMaterial({ color: '#8a6a4b' });
    for (let i = 0; i < 18; i++) {
      const material = new MeshStandardMaterial({
        color: coats[i % coats.length],
        emissive: new Color(coats[i % coats.length]).multiplyScalar(0.3),
        roughness: 0.9,
      });
      const group = new Group();
      const big = 0.85 + random() * 0.3;
      const body = new Mesh(sphere, material);
      body.scale.set(0.27, 0.3, 0.24);
      body.position.y = 0.28;
      const tummy = new Mesh(sphere, belly);
      tummy.scale.set(0.17, 0.2, 0.1);
      tummy.position.set(0, 0.25, 0.165);
      const scarf = new Mesh(
        scarfShape,
        new MeshStandardMaterial({
          color: scarves[i % scarves.length],
          emissive: new Color(scarves[i % scarves.length]).multiplyScalar(0.3),
        }),
      );
      scarf.rotation.x = Math.PI / 2;
      scarf.position.y = 0.53;
      group.add(tummy, scarf);
      const head = new Group();
      const skull = new Mesh(sphere, material);
      skull.scale.setScalar(0.19);
      head.add(skull);
      head.position.y = 0.7;
      const kind = i % 4;
      for (const side of [-1, 1]) {
        let ear: Mesh;
        if (kind === 0) {
          // A bunny: long ears.
          ear = new Mesh(sphere, material);
          ear.scale.set(0.045, 0.17, 0.04);
          ear.position.set(side * 0.07, 0.24, 0);
          ear.rotation.z = -side * 0.15;
        } else if (kind === 1) {
          // A cat: pointed ears.
          ear = new Mesh(new ConeGeometry(0.06, 0.13, 4), material);
          ear.position.set(side * 0.1, 0.15, 0);
          ear.rotation.z = -side * 0.3;
        } else if (kind === 2) {
          // A bear cub: round ears.
          ear = new Mesh(sphere, material);
          ear.scale.setScalar(0.06);
          ear.position.set(side * 0.13, 0.12, 0);
        } else {
          // A little owl: feather tufts.
          ear = new Mesh(new ConeGeometry(0.035, 0.1, 6), material);
          ear.position.set(side * 0.09, 0.16, 0);
          ear.rotation.z = -side * 0.5;
        }
        head.add(ear);
      }
      // Two bright eyes catch the firework light.
      for (const side of [-1, 1]) {
        const eye = new Mesh(sphere, dark);
        eye.scale.setScalar(0.03);
        eye.position.set(side * 0.072, 0.02, 0.165);
        const glint = new Mesh(sphere, eyeMaterial);
        glint.scale.setScalar(0.011);
        glint.position.set(side * 0.072 + 0.01, 0.034, 0.192);
        head.add(eye, glint);
      }
      const snout = new Mesh(sphere, belly);
      snout.scale.set(0.07, 0.052, 0.05);
      snout.position.set(0, -0.055, 0.165);
      const nose = new Mesh(sphere, dark);
      nose.scale.set(0.024, 0.018, 0.016);
      nose.position.set(0, -0.035, 0.212);
      head.add(snout, nose);
      const lantern = new Group();
      const pole = new Mesh(poleGeometry, poleMaterial);
      pole.position.y = -0.2;
      const bulb = new Mesh(
        sphere,
        new MeshBasicMaterial({ color: bulbColors[i % bulbColors.length] }),
      );
      bulb.scale.set(0.11, 0.14, 0.11);
      bulb.position.y = 0.08;
      lantern.add(pole, bulb);
      lantern.position.set(0.18, 0.95, 0.05);
      lantern.scale.setScalar(0.001);
      group.add(body, head, lantern);
      group.scale.setScalar(big);
      const holder = new Group();
      holder.add(group);
      holder.position.set(0, BANK_Y, BANK_Z + 0.15);
      this.crowdRoot.add(holder);
      this.crowd.push({ holder, body: group, head, lantern, phase: random() * 6 });
    }
    this.scene.add(this.crowdRoot);
  }

  override dispose() {
    for (const mesh of this.patternParts)
      if (mesh.geometry !== this.ringGeometry) mesh.geometry.dispose();
    for (const { material } of this.outlines) material.dispose();
    this.cloudMesh?.geometry.dispose();
    this.cloudMaterial.dispose();
    this.questionMap.dispose();
    this.question.geometry.dispose();
    this.question.material.dispose();
    this.ringGeometry.dispose();
    this.ringMaterial.dispose();
    this.frameMaterial.dispose();
    this.glowMap.dispose();
    this.washMap.dispose();
    this.moonMap.dispose();
    this.sparks.dispose();
    super.dispose();
  }
}
