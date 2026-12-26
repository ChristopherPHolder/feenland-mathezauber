import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  PMREMGenerator,
  Quaternion,
  TorusGeometry,
  Vector3,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  approach,
  clamp01,
  easeOut,
  easeOutBack,
  EventCounter,
  impactSquash,
  shake,
  smooth,
  Spring,
} from '../../shared/three/motion';
import { ParticleShape, ParticleSystem } from '../../shared/three/particles';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import {
  BEAD_IDS,
  beadLook,
  beadOfCode,
  CLOTHS,
  DISC,
  ROW_BEADS,
  TILE,
  type BeadId,
} from './weaver-beads';
import {
  CLASH_SECONDS,
  LIFT_SECONDS,
  MISS_SECONDS,
  SONG_SECONDS,
  STAMP_SECONDS,
  THREAD_SECONDS,
  type SlotView,
  type WeaverFrame,
} from './weaver-frame';
import { Gust } from './weaver-gust';
import {
  CAMERA,
  cameraPlace,
  clothSpot,
  frameRects,
  loomFor,
  placeRibbon,
  placeStairs,
  POST,
  tallestStep,
  type Loom,
  type RibbonPlace,
  type StairPlace,
} from './weaver-layout';
import {
  BEAD_FRONT,
  beadGeometry,
  clothBeadGeometry,
  cordPoint,
  glaze,
  Kit,
  LANTERNS,
  makeBeam,
  makeBunting,
  makeFoot,
  makeForest,
  makeKnob,
  makePost,
  makeShuttle,
  makeSky,
  plaque,
  StampFrame,
  Tilda,
  TONES,
  type PieceId,
} from './weaver-models';

const PIECES: readonly PieceId[] = [...BEAD_IDS, 'disc', 'tile', 'fresh'];
/** The blanket's rows at most, and its beads across on a wide loom. */
const ROWS = 9;
const ACROSS = ROW_BEADS * 2;
const TILES = 260;
const LOOSE = 4;
/** Beads of a new ribbon pop up one after the other. */
const POP_STEP = 0.045;
const POP_SECONDS = 0.42;
/** The far part of a ribbon threads itself, bead by bead, as the proof. */
const PROOF_STEP = 0.09;
/** Beads of the finished ribbon set off for the blanket this long after it is done. */
const WEAVE_DELAY = 0.35;
const WEAVE_STEP = 0.028;
const HOP_SECONDS = 0.46;
const FRAME_Z = 0.3;
const GLASS = '#d8f3ff';

/** One bead that moves on its own: on a peg, or loose in the air. */
class Bead {
  readonly root = new Group();
  private readonly mesh: Mesh<BufferGeometry, MeshStandardMaterial>;
  private readonly label: Mesh<BufferGeometry, MeshBasicMaterial>;
  what: BeadId | number | null = null;

  constructor(
    private readonly kit: Kit,
    private readonly shapes: ReadonlyMap<PieceId, BufferGeometry>,
    material: MeshStandardMaterial,
  ) {
    this.mesh = new Mesh(shapes.get('disc')!, material);
    this.mesh.castShadow = true;
    this.label = new Mesh(kit.plane, NO_LABEL);
    this.label.position.z = BEAD_FRONT + 0.012;
    this.label.scale.setScalar(0.86);
    this.root.add(this.mesh, this.label);
    this.root.visible = false;
  }

  show(what: BeadId | number | null) {
    if (what === this.what) return;
    this.what = what;
    if (what === null) return;
    const number = typeof what === 'number';
    this.mesh.geometry = this.shapes.get(number ? 'disc' : what)!;
    this.label.visible = number;
    if (number)
      this.label.material = this.kit.label(`n${what}`, `${what}`, {
        ink: '#3c2415',
        width: 192,
        height: 192,
      });
  }
}
const NO_LABEL = new MeshBasicMaterial({ transparent: true, opacity: 0 });

/** A peg of the ribbon with the bead on it, and how that bead got there. */
interface Peg {
  readonly bead: Bead;
  readonly pin: Mesh;
  slot: SlotView;
  /** Where the peg is, gliding when the ribbon is laid out anew. */
  readonly at: Vector3;
  readonly to: Vector3;
  size: number;
  toSize: number;
  how: 'pop' | 'thread' | 'stamp' | 'still';
  since: number;
  /** The bead it will show once the stamp has come down here. */
  shakeAt: number;
}

/** A bead in the air: tossed at a peg it does not fit, or taken off the ribbon. */
interface Loose {
  readonly bead: Bead;
  at: number;
  kind: 'miss' | 'off' | 'clash';
  readonly from: Vector3;
  readonly to: Vector3;
  size: number;
}

interface Tower {
  tiles: number;
  readonly born: number[];
}

const whatOf = (slot: SlotView) => slot.bead ?? slot.number;

/**
 * Tilda's loom in a festival clearing, seen through a long lens from the front. The ribbon the
 * child works on lies across the warp; finished ribbons hang above it as the rows of the
 * blanket. Beads fly from the basket to their pegs or bounce off, the golden frame thumps a
 * piece along the ribbon, tiles drop onto their steps, and when a turn is done the shuttle
 * whizzes through and copies of the beads fly up into the blanket. Tilda hops along the upper
 * beam above the peg that is next.
 *
 * It only draws the frame the game gives it. The camera and every place come from
 * `weaver-layout`, so the page's buttons and numbers lie exactly over the beads.
 */
export class WeaverWorld extends Stage implements StateWorld<WeaverFrame> {
  private readonly kit = new Kit();
  private readonly glaze = glaze();
  private frame?: WeaverFrame;
  private loom: Loom = loomFor(0, 0);

  // The loom
  private readonly posts: Mesh[] = [];
  private readonly knobs: Mesh[] = [];
  private readonly feet: Mesh[] = [];
  private readonly beams: Mesh[] = [];
  private readonly roll: Mesh;
  private readonly warp: InstancedMesh;
  forest?: Mesh;
  readonly garlands = new Group();
  private garlandFor = 0;
  private readonly lamps: { mesh: Mesh; material: MeshStandardMaterial; phase: number }[] = [];

  // The ribbon
  private ribbon: RibbonPlace = placeRibbon(this.loom, 1);
  private readonly bands = new Group();
  private readonly edge = new MeshStandardMaterial({ roughness: 0.62 });
  private readonly band = new MeshStandardMaterial({ roughness: 0.82 });
  /** The upper ribbon of a pair is another one, so it has another colour. */
  private readonly edge2 = new MeshStandardMaterial({ roughness: 0.62 });
  private readonly band2 = new MeshStandardMaterial({ roughness: 0.82 });
  private readonly shapes = new Map<PieceId, BufferGeometry>();
  private readonly pegs = new Map<string, Peg>();
  private readonly spare: Peg[] = [];
  private readonly loose: Loose[] = [];
  private readonly ring: Mesh<BufferGeometry, MeshStandardMaterial>;
  private readonly coil = new Group();
  private coilOpen = 0;
  private readonly mirror = new Group();
  private mirrorUp = 0;
  private readonly glass = new MeshStandardMaterial({
    color: GLASS,
    roughness: 0.05,
    metalness: 0.4,
    emissive: '#9fdcff',
    emissiveIntensity: 0.25,
  });

  // The stamp
  private readonly frameWood = new MeshStandardMaterial({
    color: '#ffc23c',
    roughness: 0.3,
    metalness: 0.35,
  });
  private readonly frames: [StampFrame, StampFrame];
  private readonly frameBox = [new Vector3(), new Vector3()];
  private readonly frameSize = [new Vector3(), new Vector3()];
  private stampAt = -100;
  private stamped = 0;

  // The stairs
  private stairs: StairPlace = placeStairs(this.loom, 1, 1);
  private readonly tiles: InstancedMesh;
  private readonly freshTiles: InstancedMesh;
  private readonly towers = new Map<string, Tower>();
  private readonly stairFloor: Mesh;
  private panel?: Mesh;

  // The blanket
  private readonly cloth = new Group();
  private readonly rowEdges: InstancedMesh;
  private readonly rowBands: InstancedMesh;
  private readonly clothBeads = new Map<PieceId, InstancedMesh>();
  private rolled = 0;
  private rowAt = -100;
  private rowSpots: readonly Vector3[] = [];
  private clothDirty = true;

  // Tilda and her shuttle
  private readonly tilda: Tilda;
  private hopFrom = 0;
  private hopTo = 0;
  private hopAt = -100;
  private readonly wings = new Spring(0, { frequency: 3.2, damping: 0.55 });
  private readonly nod = new Spring(0, { frequency: 2.6, damping: 0.5 });
  private readonly turnHead = new Spring(0, { frequency: 2.2, damping: 0.6 });
  private readonly tiltHead = new Spring(0, { frequency: 2.4, damping: 0.45 });
  private blinkAt = 2;
  private oopsAt = -100;
  private readonly shuttles: [Mesh, Mesh];
  private shuttleAt = -100;

  // Time and weather
  private turnAt = 0;
  private songAt = -100;
  private solvedAt = -100;
  private goneAt = -100;
  private wind = 0;
  private readonly gust: Gust;
  readonly sky = makeSky();
  private readonly thread: Mesh<BufferGeometry, MeshStandardMaterial>;
  private threadShown = 0;
  private leafDue = 0;
  private flyDue = 0;
  private confettiDue = 0;
  private readonly fx = new ParticleSystem({ capacity: 640 });
  private readonly misses = new EventCounter();
  private readonly songs = new EventCounter();

  private readonly matrix = new Matrix4();
  private readonly spot = new Vector3();
  private readonly size = new Vector3();
  private readonly turn = new Quaternion();
  private readonly tint = new Color();

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, {
      fov: CAMERA.fov,
      shadows: true,
      shadowSoftness: 3,
      toneMapping: 'neutral',
      exposure: 1.08,
      background: '#bfe3ea',
    });
    const { kit, scene } = this;
    // Late sun from the upper left, soft light from all round.
    this.sun.color.set('#ffedcb');
    this.sun.intensity = 2.5;
    this.sun.position.set(-6, 13, 11);
    this.sun.target.position.set(0, 2.4, 0);
    scene.add(this.sun.target);
    const shade = this.sun.shadow;
    shade.camera.left = -11;
    shade.camera.right = 11;
    shade.camera.top = 8;
    shade.camera.bottom = -7;
    shade.camera.near = 2;
    shade.camera.far = 40;
    shade.mapSize.set(2048, 2048);
    shade.bias = -0.0004;
    shade.normalBias = 0.02;
    this.fill.intensity = 0.65;
    const studio = new PMREMGenerator(this.renderer);
    scene.environment = studio.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.5;
    studio.dispose();

    scene.add(this.sky);
    this.gust = new Gust(kit, scene, this.sun);
    const meadow = new Mesh(new PlaneGeometry(150, 110), kit.mat(TONES.grass, { roughness: 1 }));
    meadow.rotation.x = -Math.PI / 2;
    // On past the loom as well: behind an upright page the grass shows under it.
    meadow.position.z = 5;
    meadow.receiveShadow = true;
    scene.add(meadow, this.garlands);

    // The loom's frame; `layout` puts it round the weaving.
    for (const side of [-1, 1]) {
      const post = makePost(kit);
      const knob = makeKnob(kit);
      const foot = makeFoot(kit);
      foot.position.x = post.position.x = side;
      this.posts.push(post);
      this.knobs.push(knob);
      this.feet.push(foot);
      scene.add(post, knob, foot);
    }
    for (let n = 0; n < 2; n++) {
      const beam = makeBeam(kit);
      this.beams.push(beam);
      scene.add(beam);
    }
    this.roll = new Mesh(kit.cylinder, this.edge);
    this.roll.rotation.z = Math.PI / 2;
    this.roll.castShadow = true;
    scene.add(this.roll);
    this.warp = new InstancedMesh(
      new BoxGeometry(0.022, 1, 0.022),
      new MeshStandardMaterial({ color: '#fff3d9', roughness: 0.9 }),
      80,
    );
    this.warp.frustumCulled = false;
    scene.add(this.warp);

    for (const id of PIECES) this.shapes.set(id, beadGeometry(kit, id));
    scene.add(this.bands);
    this.ring = new Mesh(
      new TorusGeometry(0.5, 0.06, 10, 36),
      new MeshStandardMaterial({ color: '#ffd35a', emissive: '#ffa800', emissiveIntensity: 0.5 }),
    );
    this.ring.visible = false;
    scene.add(this.ring);
    for (let n = 0; n < LOOSE; n++) {
      const bead = new Bead(kit, this.shapes, this.glaze);
      scene.add(bead.root);
      this.loose.push({
        bead,
        at: -100,
        kind: 'miss',
        from: new Vector3(),
        to: new Vector3(),
        size: 1,
      });
    }
    // Where the ribbon rolls on unseen it really is rolled up.
    const coil = new Mesh(kit.cylinder, this.band);
    coil.castShadow = true;
    const lip = new Mesh(kit.cylinder, this.edge);
    const lip2 = new Mesh(kit.cylinder, this.edge);
    lip.scale.set(1.04, 0.09, 1.04);
    lip2.scale.copy(lip.scale);
    lip.position.y = 0.46;
    lip2.position.y = -0.46;
    this.coil.add(coil, lip, lip2);
    this.coil.visible = false;
    scene.add(this.coil);
    this.buildMirror();

    this.frames = [new StampFrame(kit, this.frameWood), new StampFrame(kit, this.frameWood)];
    for (const frame of this.frames) scene.add(frame.root);

    this.tiles = new InstancedMesh(this.shapes.get('tile')!, this.glaze, TILES);
    this.freshTiles = new InstancedMesh(this.shapes.get('fresh')!, this.glaze, TILES);
    for (const mesh of [this.tiles, this.freshTiles]) {
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      mesh.count = 0;
      scene.add(mesh);
    }
    this.stairFloor = new Mesh(new BoxGeometry(1, 0.13, 0.5), kit.mat(TONES.woodLight));
    this.stairFloor.castShadow = this.stairFloor.receiveShadow = true;
    this.stairFloor.visible = false;
    scene.add(this.stairFloor);

    scene.add(this.cloth);
    const strip = new BoxGeometry(1, 1, 0.05);
    this.rowEdges = new InstancedMesh(strip, this.edge, ROWS);
    this.rowBands = new InstancedMesh(strip, this.band, ROWS);
    const woven = [this.rowEdges, this.rowBands];
    for (const id of PIECES) {
      if (id === 'fresh') continue;
      const mesh = new InstancedMesh(clothBeadGeometry(kit, id), this.glaze, ROWS * ACROSS);
      this.clothBeads.set(id, mesh);
      woven.push(mesh);
    }
    for (const mesh of woven) {
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      mesh.count = 0;
      this.cloth.add(mesh);
    }

    this.tilda = new Tilda(kit);
    scene.add(this.tilda.root);
    this.shuttles = [makeShuttle(kit, false), makeShuttle(kit, true)];
    for (const shuttle of this.shuttles) {
      shuttle.visible = false;
      scene.add(shuttle);
    }
    this.thread = this.buildThread();
    scene.add(this.thread, this.fx);
  }

  // ---- Building ----------------------------------------------------------------------------

  private buildMirror() {
    this.mirror.add(new Mesh(new BoxGeometry(0.07, 1, 0.3), this.glass));
    for (const side of [-1, 1]) {
      const rim = new Mesh(new BoxGeometry(0.17, 0.09, 0.36), this.frameWood);
      rim.position.y = side * 0.5;
      const knob = this.kit.blob(this.frameWood, 0.11, 0.11, 0.11, 0, side * 0.56, 0.02);
      this.mirror.add(rim, knob);
    }
    this.mirror.traverse((part) => (part.castShadow = true));
    this.mirror.visible = false;
    this.scene.add(this.mirror);
  }

  /** The bonus thread: a golden band tied to the loom's right post, waving in the wind. */
  private buildThread() {
    const geometry = new PlaneGeometry(1, 1, 22, 1);
    (geometry.getAttribute('position') as BufferAttribute).setUsage(35048);
    const thread = new Mesh(
      geometry as BufferGeometry,
      new MeshStandardMaterial({
        color: '#ffc93c',
        emissive: '#ff9d00',
        emissiveIntensity: 0.28,
        roughness: 0.4,
        side: DoubleSide,
      }),
    );
    thread.frustumCulled = false;
    thread.castShadow = true;
    thread.visible = false;
    return thread;
  }

  /** The bunting and the lanterns, strung from the loom out to the trees. */
  private buildGarlands(half: number, top: number) {
    const key = Math.round(half * 100 + top * 7);
    if (key === this.garlandFor) return;
    this.garlandFor = key;
    for (const child of [...this.garlands.children]) this.garlands.remove(child);
    for (const lamp of this.lamps) lamp.material.dispose();
    this.lamps.length = 0;
    const { kit } = this;
    const cords: [Vector3, Vector3, number][] = [];
    for (const side of [-1, 1]) {
      const post = new Vector3(side * half, top, -0.1);
      cords.push([post, new Vector3(side * (half + 6.4), top + 1.1, -3), 0.75]);
    }
    cords.forEach(([from, to, sag], n) =>
      this.garlands.add(makeBunting(kit, `${key}-${n}`, from, to, sag)),
    );
    // Lanterns hang on a cord of their own behind the loom, from tree to tree.
    const left = new Vector3(-half - 2.2, top + 0.5, -4.2);
    const right = new Vector3(half + 2.2, top + 0.7, -4.2);
    const count = Math.max(5, Math.round((right.x - left.x) / 1.7));
    const a = new Vector3();
    const b = new Vector3();
    const cord = kit.bake(`cord-${key}`, () => {
      const group = new Group();
      for (let n = 0; n < 24; n++) {
        cordPoint(left, right, 0.9, n / 24, a);
        cordPoint(left, right, 0.9, (n + 1) / 24, b);
        group.add(kit.rod(kit.mat('#7d5a3c'), a, b, 0.02));
      }
      return group;
    });
    this.garlands.add(cord);
    for (let n = 0; n < count; n++) {
      cordPoint(left, right, 0.9, (n + 0.5) / count, a);
      const tone = LANTERNS[n % LANTERNS.length];
      const material = new MeshStandardMaterial({
        color: tone,
        emissive: tone,
        emissiveIntensity: 0.5,
        roughness: 0.6,
      });
      const lamp = new Mesh(kit.ball, material);
      lamp.scale.set(0.24, 0.29, 0.24);
      lamp.position.copy(a);
      lamp.position.y -= 0.34;
      const cap = kit.can(kit.mat('#7d5a3c'), 0.1, 0.07, a.x, a.y - 0.06, a.z);
      this.garlands.add(lamp, cap);
      this.lamps.push({ mesh: lamp, material, phase: n * 1.3 });
    }
  }

  // ---- State -------------------------------------------------------------------------------

  setState(frame: WeaverFrame) {
    const before = this.frame;
    this.frame = frame;
    const t = this.elapsed;
    const fresh = !before || before.turn !== frame.turn || before.kind !== frame.kind;
    if (!before || before.color !== frame.color) {
      const { band, edge } = CLOTHS[frame.color % CLOTHS.length];
      this.band.color.set(band);
      this.edge.color.set(edge);
      const other = CLOTHS[(frame.color + 2) % CLOTHS.length];
      this.band2.color.set(other.band);
      this.edge2.color.set(other.edge);
    }
    if (fresh) {
      this.glass.color.set(frame.swap ? '#c4a0ff' : GLASS);
      this.glass.emissive.set(frame.swap ? '#8a4dff' : '#9fdcff');
      this.glass.emissiveIntensity = frame.swap ? 0.6 : 0.25;
      this.turnAt = t;
      this.songAt = this.solvedAt = this.stampAt = -100;
      this.stamped = 0;
      this.towers.clear();
      for (const peg of this.pegs.values()) this.rest(peg);
      this.pegs.clear();
    }
    if (this.misses.take(frame.misses) && !fresh) this.toss(frame);
    if (this.songs.take(frame.songs) && !fresh) this.songAt = t;
    if (frame.stamp !== before?.stamp) {
      if (frame.stamp === 'clash') this.showClash(frame);
      if (frame.stamp === 'stamping') {
        this.stampAt = t;
        this.stamped = 0;
      }
    }
    const relaid =
      fresh ||
      before?.slots.length !== frame.slots.length ||
      before?.stairs.length !== frame.stairs.length ||
      before?.gapAfter !== frame.gapAfter;
    if (relaid) this.lay(fresh);
    this.dress(frame, fresh);
    if (frame.solved && !before?.solved && !fresh) this.solve(frame);
    if (frame.cloth !== before?.cloth) this.clothDirty = true;
    if (frame.gone && !before?.gone && !fresh) {
      this.goneAt = t;
      for (let n = 0; n < 40; n++) this.leaf(1.6);
      for (let n = 0; n < 12; n++) this.streak();
      this.gust.spill(t);
    }
    // A world built in the middle of a turn shows the basket as it lies.
    if (frame.gone && !frame.solved && fresh) this.gust.spill(t - 10);
    else if (fresh) this.gust.reset();
    if (frame.solved && !before?.solved) this.gust.tidy(t);
    if (!frame.gone && before?.gone) this.goneAt = -100;
    this.aim(frame);
  }

  /** Puts a peg and its bead away until another ribbon needs them. */
  private rest(peg: Peg) {
    peg.bead.root.visible = false;
    peg.pin.visible = false;
    this.spare.push(peg);
  }

  private pegFor(slot: SlotView): Peg {
    const peg = this.spare.pop();
    if (peg) {
      peg.slot = slot;
      peg.shakeAt = -100;
      peg.bead.show(null);
      return peg;
    }
    const bead = new Bead(this.kit, this.shapes, this.glaze);
    const pin = this.kit.can(this.kit.mat(TONES.woodLight), 1, 1);
    pin.rotation.x = Math.PI / 2;
    pin.castShadow = true;
    this.scene.add(bead.root, pin);
    return {
      bead,
      pin,
      slot,
      at: new Vector3(),
      to: new Vector3(),
      size: 1,
      toSize: 1,
      how: 'still',
      since: -100,
      shakeAt: -100,
    };
  }

  /** Lays the ribbon or the staircase out for this turn and this size of loom. */
  private lay(fresh: boolean) {
    const { frame, loom } = this;
    if (!frame) return;
    this.ribbon = placeRibbon(loom, frame.slots.length, frame);
    for (const child of [...this.bands.children] as Mesh[]) {
      child.geometry.dispose();
      this.bands.remove(child);
    }
    this.ribbon.bands.forEach(({ from, to, y, height }, row) => {
      const wide = to - from + 0.24;
      const upper = frame.pair && row === 0;
      const back = new Mesh(plaque(wide, height, 0.2), upper ? this.edge2 : this.edge);
      const front = new Mesh(
        plaque(wide - 0.13, height - 0.13, 0.15),
        upper ? this.band2 : this.band,
      );
      back.position.set((from + to) / 2, y, -0.1);
      front.position.set((from + to) / 2, y, -0.06);
      back.castShadow = back.receiveShadow = front.receiveShadow = true;
      this.bands.add(back, front);
    });
    const count = Math.max(1, frame.stairs.length);
    this.stairs = placeStairs(loom, count, tallestStep(frame.stairs), frame.gapAfter);
    const steps = frame.stairs.length > 0;
    this.stairFloor.visible = steps;
    this.stairFloor.scale.x = loom.inner + 0.3;
    this.stairFloor.position.set(0, this.stairs.floor - 0.065, 0.06);
    if (this.panel) {
      this.panel.geometry.dispose();
      this.scene.remove(this.panel);
      this.panel = undefined;
    }
    if (steps) {
      const top = loom.cloth.top - 0.08;
      const height = top - this.stairs.floor;
      this.panel = new Mesh(plaque(loom.inner + 0.1, height, 0.12), this.band);
      this.panel.position.set(0, this.stairs.floor + height / 2, -0.2);
      this.panel.receiveShadow = true;
      this.scene.add(this.panel);
    }
    const middle = this.ribbon.bands[0];
    if (middle) this.mirror.scale.y = middle.height + 0.42;
    this.mirror.position.set(0, middle?.y ?? 0, 0.12);
    const { gap } = this.ribbon;
    if (gap && frame.slots.length) {
      this.coil.position.set(gap.x, gap.y, 0.1);
      const wide = Math.min(0.34, this.ribbon.pitch * 0.36);
      this.coil.scale.set(wide, this.ribbon.gapHeight * 0.98, wide);
    }
    frame.slots.forEach((slot, index) => {
      const peg = this.pegs.get(slot.key);
      if (!peg) return;
      this.send(peg, index);
      if (fresh) peg.at.copy(peg.to);
    });
    this.clothDirty = true;
  }

  private send(peg: Peg, index: number) {
    const spot = this.ribbon.spots[index];
    if (!spot) return;
    peg.to.set(spot.x, spot.y, 0);
    peg.toSize = spot.size;
  }

  /** Hands every peg its slot, and starts the movement of the beads that changed. */
  private dress(frame: WeaverFrame, fresh: boolean) {
    const t = this.elapsed;
    let revealed = 0;
    const keys = new Set(frame.slots.map((slot) => slot.key));
    for (const [key, peg] of this.pegs)
      if (!keys.has(key)) {
        this.rest(peg);
        this.pegs.delete(key);
      }
    frame.slots.forEach((slot, index) => {
      let peg = this.pegs.get(slot.key);
      if (!peg) {
        peg = this.pegFor(slot);
        this.pegs.set(slot.key, peg);
        this.send(peg, index);
        peg.at.copy(peg.to);
        peg.size = peg.toSize;
        const what = whatOf(slot);
        peg.bead.show(what);
        peg.how = 'pop';
        // A new ribbon rolls out from the left; the far part of an old one proves itself.
        peg.since = fresh ? t + index * POP_STEP : t + 0.25 + revealed++ * PROOF_STEP;
        return;
      }
      const what = whatOf(slot);
      const was = peg.bead.what;
      peg.slot = slot;
      if (what === was) return;
      if (what === null) {
        // Taken off the ribbon.
        if (was !== null) this.drop(was, peg);
        peg.bead.show(null);
        return;
      }
      peg.bead.show(what);
      peg.how = frame.stamp === 'stamping' || frame.solved ? 'still' : 'thread';
      peg.since = t;
    });
    // Tiles: those added drop onto the tower, those taken away are gone at once.
    for (const stair of frame.stairs) {
      let tower = this.towers.get(stair.key);
      if (!tower) this.towers.set(stair.key, (tower = { tiles: 0, born: [] }));
      const tiles = stair.tiles ?? 0;
      const lead = fresh ? (stair.step - 1) * 0.12 : frame.solved ? (stair.step - 1) * 0.07 : 0;
      for (let n = tower.tiles; n < tiles; n++)
        tower.born[n] = t + lead + (tiles - tower.tiles > 1 ? (n - tower.tiles) * 0.035 : 0);
      tower.tiles = tiles;
    }
  }

  private air(): Loose {
    return this.loose.reduce((oldest, loose) => (loose.at < oldest.at ? loose : oldest));
  }

  /** A bead or number that does not fit flies in, bounces off its peg and falls. */
  private toss({ miss, slots }: WeaverFrame) {
    this.oopsAt = this.elapsed;
    if (!miss) return;
    const peg = this.pegs.get(slots[miss.slot]?.key ?? '');
    if (peg) peg.shakeAt = this.elapsed + (miss.what === null ? 0 : THREAD_SECONDS);
    if (miss.what === null) return;
    const loose = this.air();
    const mine = this.frame?.stairs.findIndex((stair) => stair.mine) ?? -1;
    if (peg) loose.to.copy(peg.to);
    else if (mine >= 0) {
      const foot = this.stairs.feet[mine];
      loose.to.set(foot.x, foot.y + 0.4, 0.2);
    } else if (this.ribbon.gap) {
      // No peg is asked for: it bounces off the roll that hides the rest of the ribbons.
      loose.to.set(this.ribbon.gap.x, this.ribbon.gap.y, 0.4);
    } else return;
    loose.bead.show(miss.what);
    loose.kind = 'miss';
    loose.at = this.elapsed;
    loose.size = peg?.toSize ?? 0.8;
    loose.from.set(loose.to.x * 0.4, -0.7, 1.6);
  }

  private drop(what: BeadId | number, peg: Peg) {
    const loose = this.air();
    loose.bead.show(what);
    loose.kind = 'off';
    loose.at = this.elapsed;
    loose.size = peg.toSize;
    loose.from.copy(peg.to);
    this.sparkle(peg.to, beadColor(what), 8);
  }

  /** The stamped piece shows what it would give; the pegs that differ shake their beads. */
  private showClash(frame: WeaverFrame) {
    this.stampAt = this.elapsed;
    this.oopsAt = this.elapsed + 0.3;
    for (const place of frame.clash) {
      const peg = this.pegs.get(frame.slots[place]?.key ?? '');
      if (peg) peg.shakeAt = this.elapsed + 0.45;
    }
  }

  private solve(frame: WeaverFrame) {
    const t = this.elapsed;
    this.solvedAt = t;
    this.shuttleAt = t + 0.1;
    this.confettiDue = frame.finale ? 90 : 0;
    if (frame.slots.length) {
      // The new row weaves itself out of copies of the ribbon's beads.
      this.rowAt = t + WEAVE_DELAY;
      this.rowSpots = this.ribbon.spots.map((spot) => new Vector3(spot.x, spot.y, 0.25));
    }
    this.wings.kick(9);
  }

  /** Tilda goes where the work is. */
  private aim(frame: WeaverFrame) {
    let x = 0;
    // The reward card pops up in the middle: she cheers beside it.
    if (frame.solved) x = this.hopTo < 0 ? -this.loom.inner : this.loom.inner;
    else if (frame.stairs.length) {
      const mine = frame.stairs.findIndex((stair) => stair.mine);
      x = this.stairs.feet[mine]?.x ?? 0;
    } else {
      const next = frame.slots.findIndex((slot) => slot.peg === 'next');
      if (next >= 0) x = this.ribbon.spots[next]?.x ?? 0;
      else if (frame.piece > 0) x = this.ribbon.spots[Math.min(frame.piece, 12) - 1]?.x ?? 0;
    }
    const reach = this.loom.inner / 2 - 0.45;
    const to = Math.max(-reach, Math.min(reach, x));
    if (Math.abs(to - this.hopTo) < 0.12) return;
    this.hopFrom = this.tilda.root.position.x;
    this.hopTo = to;
    this.hopAt = this.elapsed;
  }

  // ---- Layout ------------------------------------------------------------------------------

  protected override layout(aspect: number) {
    const loom = (this.loom = loomFor(this.width, this.height));
    const place = cameraPlace(loom);
    this.camera.position.set(place.x, place.y, place.z);
    this.camera.lookAt(0, loom.camera.y, 0);
    super.layout(aspect);

    const half = loom.inner / 2 + POST;
    const top = loom.beam + 0.12;
    this.posts.forEach((post, n) => {
      const x = (n ? 1 : -1) * half;
      post.position.set(x, 0, -0.12);
      post.scale.y = top;
      this.knobs[n].position.set(x, top, -0.12);
      this.feet[n].position.set(x, 0, -0.12);
    });
    const [upper, lower] = this.beams;
    upper.position.set(0, loom.beam, -0.12);
    lower.position.set(0, loom.work.bottom - 0.22, -0.12);
    upper.scale.x = lower.scale.x = half * 2 + 0.5;
    this.roll.position.set(0, loom.beam - 0.1, -0.06);
    this.roll.scale.set(0.2, loom.inner, 0.2);
    // The warp, from beam to beam.
    const from = loom.work.bottom - 0.2;
    const threads = loom.narrow ? 25 : 49;
    this.warp.count = threads;
    for (let n = 0; n < threads; n++) {
      this.matrix.makeScale(1, loom.beam - from, 1);
      this.matrix.setPosition(
        (n / (threads - 1) - 0.5) * (loom.inner - 0.1),
        (loom.beam + from) / 2,
        -0.17,
      );
      this.warp.setMatrixAt(n, this.matrix);
    }
    this.warp.instanceMatrix.needsUpdate = true;
    if (this.forest) this.scene.remove(this.forest);
    this.forest = makeForest(this.kit, half);
    this.scene.add(this.forest);
    this.buildGarlands(half, top + 0.25);
    this.gust.layout(loom);
    this.cloth.position.set(0, loom.cloth.top + 0.05, 0);
    this.lay(true);
    if (this.frame) {
      this.hopTo = NaN;
      this.aim(this.frame);
      this.tilda.root.position.x = this.hopTo || 0;
      this.hopFrom = this.hopTo = this.tilda.root.position.x;
    }
  }

  // ---- Every frame -------------------------------------------------------------------------

  protected update(dt: number, t: number) {
    const frame = this.frame;
    if (!frame) return;
    const calm = this.calm;
    this.gust.update(dt, t, calm, frame, this);
    this.rattle();
    this.drawPegs(frame, dt, t, calm);
    this.drawLoose(t);
    this.drawStamp(frame, dt, t);
    this.drawStairs(frame, t);
    this.drawCloth(frame, dt, t);
    this.drawTilda(frame, dt, t, calm);
    this.drawShuttle(frame, t);
    this.drawWeather(frame, dt, t, calm);
    this.fx.update(dt);
  }

  /** The frame of the loom shudders in the wind; the ribbon and its beads stay where they are. */
  private rattle() {
    const { lean } = this.gust;
    const half = this.loom.inner / 2 + POST;
    this.posts.forEach((post, n) => {
      const x = (n ? 1 : -1) * half;
      post.rotation.z = -lean / this.loom.beam;
      this.knobs[n].position.x = x + lean;
    });
    this.beams[0].position.x = this.roll.position.x = this.cloth.position.x = lean;
  }

  private drawPegs(frame: WeaverFrame, dt: number, t: number, calm: boolean) {
    const glide = calm ? 40 : 9;
    const unrolled = smooth((t - this.turnAt) / 0.35);
    this.bands.scale.x = calm ? 1 : 0.2 + 0.8 * unrolled;
    this.bands.visible = frame.slots.length > 0;
    let next: Peg | undefined;
    let index = -1;
    const song = t - this.songAt;
    const cheer = t - this.solvedAt;
    for (const slot of frame.slots) {
      index++;
      const peg = this.pegs.get(slot.key);
      if (!peg) continue;
      const { bead, pin, at, to } = peg;
      at.x = approach(at.x, to.x, glide, dt);
      at.y = approach(at.y, to.y, glide, dt);
      peg.size = approach(peg.size, peg.toSize, glide, dt);
      const age = t - peg.since;
      if (slot.peg === 'next') next = peg;
      pin.visible = true;
      pin.position.set(at.x, at.y, 0.02);
      const pinned = peg.size * 0.12 * (peg.how === 'pop' ? clamp01(age / 0.2) : 1);
      pin.scale.set(pinned, 0.16, pinned);
      const { root } = bead;
      root.visible = bead.what !== null && age >= 0;
      if (!root.visible) continue;
      let x = at.x;
      let y = at.y;
      let z = 0.13;
      let size = peg.size;
      let turn = 0;
      if (peg.how === 'pop') {
        size *= calm ? smooth(age / 0.2) : easeOutBack(age / POP_SECONDS);
        z += 0.5 * (1 - clamp01(age / POP_SECONDS));
      } else if (peg.how === 'thread' && age < THREAD_SECONDS + 0.4) {
        // From the basket in front of the loom, up in an arc and onto its peg.
        const k = clamp01(age / THREAD_SECONDS);
        const e = easeOut(k);
        x = at.x * (0.4 + 0.6 * e);
        y = -0.7 + (at.y + 0.7) * e + 0.5 * 4 * k * (1 - k);
        z = 0.13 + 1.5 * (1 - e);
        turn = (1 - e) * -2.4;
        size *= 1 + 0.25 * (1 - k);
        if (k >= 1) {
          size *= 1 + (1 - impactSquash(age, THREAD_SECONDS, 0.22, 0.4)) * -0.9;
          if (age - dt < THREAD_SECONDS) this.sparkle(at, beadColor(bead.what!), 14);
        }
      }
      // The ribbon is played: each bead hops on its note. A finished ribbon ripples with joy.
      if (song >= 0) {
        const hop = clamp01((song - index * SONG_SECONDS) / HOP_SECONDS);
        if (this.sings(frame, index)) {
          y += Math.sin(hop * Math.PI) * 0.2;
          z += Math.sin(hop * Math.PI) * 0.3;
          size *= 1 + Math.sin(hop * Math.PI) * 0.16;
        }
      }
      if (cheer >= 0 && !calm) {
        const hop = clamp01((cheer - 0.12 - index * 0.05) / 0.4);
        z += Math.sin(hop * Math.PI) * 0.35;
        turn += Math.sin(hop * Math.PI) * 0.35;
      }
      x += shake(t, peg.shakeAt, 0.6, 0.075);
      if (frame.stamp === 'clash') turn += shake(t, peg.shakeAt, 1.2, 0.4);
      root.position.set(x, y, z);
      root.rotation.z = turn;
      root.scale.setScalar(Math.max(0.001, size));
    }
    const { ring } = this;
    ring.visible = !!next && t - this.turnAt > 0.3;
    if (next && ring.visible) {
      const pulse = calm ? 0.5 : 0.5 + 0.5 * Math.sin(t * 4.2);
      ring.position.set(next.at.x, next.at.y, 0.06);
      ring.scale.setScalar(next.size * (0.92 + 0.08 * pulse));
      ring.material.emissiveIntensity = 0.35 + 0.65 * pulse;
    }
    this.mirrorUp = approach(this.mirrorUp, frame.mirror ? 1 : 0, 9, dt);
    this.mirror.visible = this.mirrorUp > 0.02;
    this.mirror.scale.x = this.mirror.scale.z = this.mirrorUp;
    this.coilOpen = approach(this.coilOpen, this.ribbon.gap && frame.slots.length ? 1 : 0, 9, dt);
    this.coil.visible = this.coilOpen > 0.02 && !!this.ribbon.gap;
    this.coil.rotation.y = calm ? 0 : Math.sin(t * 0.8) * 0.12;
  }

  /** A played ribbon stops at its first empty peg; one with holes just skips them. */
  private sings(frame: WeaverFrame, index: number) {
    if (frame.kind === 'holes') return frame.slots[index].peg === 'full';
    for (let n = 0; n <= index; n++) if (frame.slots[n].peg !== 'full') return false;
    return true;
  }

  private drawLoose(t: number) {
    for (const loose of this.loose) {
      const age = t - loose.at;
      const { root } = loose.bead;
      root.visible = age >= 0 && age < MISS_SECONDS + 0.25 && loose.bead.what !== null;
      if (!root.visible) continue;
      root.scale.setScalar(loose.size);
      if (loose.kind === 'miss') {
        const k = clamp01(age / THREAD_SECONDS);
        if (k < 1) {
          const e = easeOut(k);
          root.position.lerpVectors(loose.from, loose.to, e);
          root.position.y += 0.5 * 4 * k * (1 - k);
          root.position.z = 0.35 + 1.3 * (1 - e);
          root.rotation.z = (1 - e) * -2.4;
        } else {
          const f = age - THREAD_SECONDS;
          root.position.set(
            loose.to.x + f * 0.9,
            loose.to.y + 1.7 * f - 7.5 * f * f,
            0.35 + f * 1.8,
          );
          root.rotation.z = -f * 5;
        }
      } else {
        root.position.set(
          loose.from.x + age * 0.5,
          loose.from.y + 1.9 * age - 8 * age * age,
          0.2 + age * 1.8,
        );
        root.rotation.z = -age * 6;
      }
    }
  }

  /** The golden frame: round the piece, thumping along the ribbon, or showing a clash. */
  private drawStamp(frame: WeaverFrame, dt: number, t: number) {
    const size = frame.piece;
    const total = frame.slots.length;
    let first = 0;
    let lift = 0;
    let shown = size > 0 && !frame.solved && t - this.turnAt > 0.35;
    if (frame.stamp === 'stamping' && size > 0) {
      const age = t - this.stampAt;
      const step = Math.floor(age / STAMP_SECONDS);
      const copies = Math.ceil(total / size);
      const into = age / STAMP_SECONDS - step;
      const copy = Math.min(step, copies - 1);
      first = copy * size;
      lift = step >= copies ? 0 : Math.sin(clamp01(into / 0.62) * Math.PI) * 0.9;
      // It comes down at 62 % of each beat.
      const landed = Math.min(copies, step + (into >= 0.62 ? 1 : 0));
      while (this.stamped < landed) this.thump(frame, this.stamped++ * size, size);
      shown = step <= copies;
    } else if (frame.stamp === 'clash') {
      const age = t - this.stampAt;
      lift = Math.sin(clamp01(age / 0.4) * Math.PI) * 0.7;
      this.drawClash(frame, age);
    }
    const rects = shown ? frameRects(this.ribbon, first, Math.min(total, first + size)) : [];
    this.frames.forEach((stamp, n) => {
      const rect = rects[n];
      stamp.root.visible = !!rect;
      if (!rect) {
        this.frameSize[n].set(0, 0, 0);
        return;
      }
      const at = this.frameBox[n];
      const box = this.frameSize[n];
      const snap = box.x === 0 || frame.stamp === 'stamping' ? 60 : 16;
      at.x = approach(at.x, rect.x, snap, dt);
      at.y = approach(at.y, rect.y, snap, dt);
      box.x = approach(box.x || rect.width, rect.width, snap, dt);
      box.y = approach(box.y || rect.height, rect.height, snap, dt);
      stamp.setSize(box.x, box.y);
      stamp.root.position.set(at.x, at.y + lift * 0.3, FRAME_Z + lift);
    });
  }

  /** The frame lands: the beads under it are woven in with a thump. */
  private thump(frame: WeaverFrame, from: number, size: number) {
    for (let n = from; n < Math.min(frame.slots.length, from + size); n++) {
      const peg = this.pegs.get(frame.slots[n].key);
      const source = frame.slots[n % size];
      if (!peg || !source) continue;
      peg.bead.show(whatOf(source));
      peg.how = 'pop';
      peg.since = this.elapsed - 0.12;
      this.sparkle(peg.to, '#ffe28a', 5);
    }
    this.nod.kick(-5);
  }

  /** Beads the wrong piece would give drop onto the ones that differ, and tumble off. */
  private drawClash(frame: WeaverFrame, age: number) {
    const shown = clamp01((age - 0.4) / 0.22);
    const leaving = Math.max(0, age - (CLASH_SECONDS - 0.4));
    frame.clash.slice(0, LOOSE).forEach((place, n) => {
      const loose = this.loose[n];
      const peg = this.pegs.get(frame.slots[place]?.key ?? '');
      const source = frame.slots[place % Math.max(1, frame.piece)];
      if (!peg || !source) return;
      loose.at = -100;
      loose.bead.show(whatOf(source));
      const { root } = loose.bead;
      root.visible = shown > 0 && leaving < 0.4;
      root.scale.setScalar(peg.size * 0.74 * easeOutBack(shown));
      root.position.set(
        peg.at.x + peg.size * 0.3 + leaving * 0.6,
        peg.at.y + peg.size * 0.42 + 0.5 * (1 - shown) - leaving * leaving * 9,
        0.62 + leaving * 2,
      );
      root.rotation.z = -0.18 + Math.sin(age * 16) * 0.07 * (1 - clamp01((age - 0.6) / 0.8));
    });
  }

  private drawStairs(frame: WeaverFrame, t: number) {
    const { tiles, freshTiles, stairs, matrix } = this;
    let plain = 0;
    let bright = 0;
    const song = t - this.songAt;
    frame.stairs.forEach((stair, index) => {
      const tower = this.towers.get(stair.key);
      const foot = stairs.feet[index];
      if (!tower || !foot) return;
      const sway = stair.mine ? shake(t, this.oopsAt, 0.7, 0.07) : 0;
      for (let n = 0; n < tower.tiles; n++) {
        const age = t - (tower.born[n] ?? 0);
        if (age < 0) continue;
        const k = clamp01(age / 0.3);
        const lit = stair.mine || n >= tower.tiles - stair.fresh;
        let size = foot.size * (0.6 + 0.4 * easeOutBack(k));
        let z = 0.12;
        if (stair.fresh && lit && !stair.mine) {
          const beat = Math.sin(clamp01((song - index * 0.35) / 0.5) * Math.PI);
          size *= 1 + 0.12 * beat;
          z += 0.3 * beat;
        }
        this.spot.set(
          foot.x + sway * n * 0.4,
          foot.y + n * stairs.rise + (1 - easeOut(k)) * 1.1,
          z,
        );
        this.size.set((size / foot.size) * stairs.wide, size, size);
        matrix.compose(this.spot, this.turn.identity(), this.size);
        if (lit) {
          if (bright < TILES) freshTiles.setMatrixAt(bright++, matrix);
        } else if (plain < TILES) tiles.setMatrixAt(plain++, matrix);
      }
    });
    if (tiles.count || plain) tiles.instanceMatrix.needsUpdate = true;
    if (freshTiles.count || bright) freshTiles.instanceMatrix.needsUpdate = true;
    tiles.count = plain;
    freshTiles.count = bright;
  }

  // ---- The blanket -------------------------------------------------------------------------

  private drawCloth(frame: WeaverFrame, dt: number, t: number) {
    // Tiles need the room: the blanket rolls up onto the beam while a staircase is built.
    this.rolled = approach(this.rolled, frame.stairs.length ? 1 : 0, 8, dt);
    this.cloth.scale.y = Math.max(0.001, 1 - this.rolled);
    this.cloth.visible = this.rolled < 0.97 && frame.cloth.length > 0;
    this.roll.scale.x = this.roll.scale.z = 0.19 + 0.07 * this.rolled;
    this.cloth.rotation.x = this.calm ? 0 : Math.sin(t * 1.1) * 0.012 * (1 + 2 * this.wind);
    const flying = t - this.rowAt < 2.2;
    if (!flying && !this.clothDirty) return;
    this.clothDirty = false;
    const { loom, matrix, turn } = this;
    const rows = frame.cloth.slice(-loom.cloth.rows);
    const high = loom.cloth.rowHeight;
    const origin = this.cloth.position.y;
    const counts = new Map<PieceId, number>();
    turn.identity();
    rows.forEach((row, r) => {
      const last = r === rows.length - 1;
      const age = last ? t - this.rowAt : 100;
      const y = clothSpot(loom, r, 0).y - origin;
      const open = last ? smooth(age / 0.45) : 1;
      this.size.set(Math.max(0.001, loom.inner * open), high * 0.99, 1);
      matrix.compose(this.spot.set(0, y, -0.12), turn, this.size);
      this.rowEdges.setMatrixAt(r, matrix);
      this.size.set(Math.max(0.001, (loom.inner - 0.12) * open), high * 0.86, 1);
      matrix.compose(this.spot.set(0, y, -0.1), turn, this.size);
      this.rowBands.setMatrixAt(r, matrix);
      const across = ROW_BEADS * loom.cloth.repeats;
      for (let column = 0; column < across; column++) {
        const code = row[column % ROW_BEADS];
        const id =
          beadOfCode(code)?.id ??
          (code === DISC.code ? 'disc' : code === TILE.code ? 'tile' : null);
        if (!id) continue;
        const spot = clothSpot(loom, r, column);
        this.spot.set(spot.x, spot.y - origin, -0.05);
        let size = spot.size;
        if (last && age < 2) {
          const k = clamp01((age - column * WEAVE_STEP) / LIFT_SECONDS);
          if (k <= 0) continue;
          const from = this.rowSpots[column % Math.max(1, this.rowSpots.length)];
          if (from && k < 1) {
            const e = smooth(k);
            this.spot.set(
              from.x + (spot.x - from.x) * e,
              from.y + (spot.y - from.y) * e - origin,
              0.3 + Math.sin(k * Math.PI) * 1.1 - 0.35 * e,
            );
            size *= 1 + 0.9 * (1 - e);
          }
        }
        const mesh = this.clothBeads.get(id)!;
        const n = counts.get(id) ?? 0;
        counts.set(id, n + 1);
        this.size.setScalar(size);
        matrix.compose(this.spot, turn, this.size);
        mesh.setMatrixAt(n, matrix);
      }
    });
    this.rowEdges.count = this.rowBands.count = rows.length;
    this.rowEdges.instanceMatrix.needsUpdate = this.rowBands.instanceMatrix.needsUpdate = true;
    for (const [id, mesh] of this.clothBeads) {
      mesh.count = counts.get(id) ?? 0;
      mesh.instanceMatrix.needsUpdate = true;
    }
  }

  // ---- Tilda, the shuttle and the weather --------------------------------------------------

  private drawTilda(frame: WeaverFrame, dt: number, t: number, calm: boolean) {
    const { tilda, loom } = this;
    const { root, body, head, tail, beak } = tilda;
    const far = Math.abs(this.hopTo - this.hopFrom);
    // Far away she flies, close by she hops.
    const time = Math.min(0.75, 0.32 + far * 0.06);
    const k = clamp01((t - this.hopAt) / time);
    const e = smooth(k);
    root.position.x = this.hopFrom + (this.hopTo - this.hopFrom) * e;
    let y = loom.beam + 0.15;
    y += Math.sin(k * Math.PI) * Math.min(0.42, 0.14 + far * 0.05);
    let spread = k < 1 && far > 0.8 ? 0.85 : 0;
    let beat = k < 1 && far > 0.8 ? Math.sin(t * 34) * 0.3 : 0;
    const cheer = t - this.solvedAt;
    if (cheer >= 0 && cheer < 1.7) {
      // Two happy jumps with open wings.
      const jump = Math.abs(Math.sin(cheer * 5.4)) * Math.max(0, 1 - cheer / 1.7);
      if (!calm) y += jump * 0.36;
      spread = 1;
      beat = calm ? 0 : Math.sin(t * 26) * 0.35;
    }
    const oops = t - this.oopsAt;
    const sorry = oops >= 0 && oops < 1.3 ? Math.sin(clamp01(oops / 1.3) * Math.PI) : 0;
    if (sorry) spread = Math.max(spread, 0.22 * sorry);
    // The gust nearly takes her along: she flaps to keep her place on the beam.
    const blown = frame.gone && !frame.solved ? t - this.goneAt : 100;
    if (!calm && blown < 1.8) {
      spread = 1;
      beat = Math.sin(t * 30) * 0.4 * (1 - blown / 1.8);
      y += Math.sin(clamp01(blown / 1.8) * Math.PI) * 0.4;
      root.position.x += Math.sin(clamp01(blown / 1.8) * Math.PI) * 0.35;
    }
    root.position.x += this.gust.lean;
    root.position.y = y;
    root.position.z = -0.1;
    this.wings.step(dt, spread);
    tilda.setWings(Math.max(0, this.wings.value), beat);
    // She looks down at the work, over to the child now and then, and tilts her head at a miss.
    const idle = Math.sin(t * 0.37) > 0.55;
    this.nod.step(dt, cheer >= 0 && cheer < 1.7 ? -0.25 : idle ? 0 : 0.34);
    this.turnHead.step(
      dt,
      (this.hopTo - root.position.x) * 0.4 + (calm ? 0 : Math.sin(t * 0.8) * 0.22),
    );
    this.tiltHead.step(dt, sorry * 0.45 + (calm ? 0 : Math.sin(t * 0.53) * 0.07));
    head.rotation.set(this.nod.value * 0.7, this.turnHead.value, this.tiltHead.value);
    body.rotation.set(this.nod.value * 0.22, 0, calm ? 0 : Math.sin(t * 1.7) * 0.02);
    const breath = calm ? 0 : Math.sin(t * 2.4) * 0.012;
    const land = impactSquash(t, this.hopAt + time, 0.16, 0.4);
    body.scale.set(1 / Math.sqrt(land), land + breath, 1 / Math.sqrt(land));
    tail.rotation.x = 0.75 + (calm ? 0 : Math.max(0, Math.sin(t * 1.3)) ** 8 * 0.35) + sorry * 0.2;
    beak.rotation.x = cheer >= 0 && cheer < 1.4 ? 0.28 + Math.sin(t * 20) * 0.18 : sorry * 0.12;
    // A blink lasts a tenth of a second.
    if (t > this.blinkAt + 0.1) this.blinkAt = t + 2.2 + Math.random() * 2.6;
    tilda.setEyes(!calm && t >= this.blinkAt ? 0 : 1);
  }

  private drawShuttle(frame: WeaverFrame, t: number) {
    const k = (t - this.shuttleAt) / 0.62;
    const [plain, golden] = this.shuttles;
    const flying = k >= 0 && k <= 1;
    const gold = frame.golden || frame.finale;
    plain.visible = flying && !gold;
    golden.visible = flying && gold;
    if (!flying) return;
    const { loom } = this;
    const reach = loom.inner / 2 + 0.9;
    const shuttle = gold ? golden : plain;
    const y = frame.stairs.length ? this.stairs.floor + 0.35 : loom.work.top - 0.02;
    shuttle.position.set(-reach + 2 * reach * smooth(k), y + Math.sin(k * Math.PI) * 0.14, 0.75);
    shuttle.rotation.z = Math.cos(k * Math.PI) * 0.12;
    const spec = this.fx.spec.reset();
    spec.life = 0.55;
    spec.size = 0.2;
    spec.grow = -0.6;
    spec.shape = gold ? ParticleShape.Star : ParticleShape.Glow;
    spec.color.set(gold ? '#ffcf3d' : '#ff9ccb');
    for (let n = 0; n < 3; n++)
      this.fx.emit(
        shuttle.position.x - 0.5 - Math.random() * 0.3,
        y + (Math.random() - 0.5) * 0.12,
        0.75,
        -0.6,
        (Math.random() - 0.5) * 0.7,
        0,
      );
  }

  private drawWeather(frame: WeaverFrame, dt: number, t: number, calm: boolean) {
    const blowing = frame.timer === null ? 0 : 0.25 + 0.75 * (1 - frame.timer);
    this.wind = approach(this.wind, frame.gone ? 0.3 : blowing, 3, dt);
    this.lamps.forEach(({ mesh, material, phase }) => {
      mesh.rotation.z = calm
        ? 0
        : Math.sin(t * (1.2 + this.wind) + phase) * (0.06 + 0.22 * this.wind);
      const glow = frame.golden || frame.finale ? 1.25 : 0.55;
      const flicker = calm ? 0 : Math.sin(t * 2.1 + phase * 2) * 0.12;
      material.emissiveIntensity = approach(material.emissiveIntensity, glow + flicker, 4, dt);
    });
    this.drawThread(frame, dt, t, calm);
    if (!calm) {
      this.leafDue += dt * this.wind * (frame.timer !== null && frame.timer < 0.3 ? 16 : 3);
      while (this.leafDue > 1) {
        this.leafDue -= 1;
        this.leaf(0.5 + this.wind);
      }
      this.flyDue += dt * 2.2;
      while (this.flyDue > 1) {
        this.flyDue -= 1;
        this.firefly();
      }
    }
    if (this.confettiDue > 0) {
      const share = Math.min(this.confettiDue, Math.max(1, Math.round(dt * 80)));
      this.confettiDue -= share;
      this.confetti(share);
    }
  }

  private drawThread(frame: WeaverFrame, dt: number, t: number, calm: boolean) {
    const away = t - this.goneAt;
    const tied = frame.timer !== null && !frame.gone && !frame.solved;
    this.threadShown = approach(this.threadShown, tied ? 1 : 0, tied ? 6 : 12, dt);
    const flying = frame.gone && away >= 0 && away < 1.5;
    this.thread.visible = flying || this.threadShown > 0.03;
    if (!this.thread.visible) return;
    const { loom } = this;
    const x = loom.inner / 2 + POST;
    const y = loom.beam + 0.42;
    const long = loom.narrow ? 1.25 : 1.9;
    const position = this.thread.geometry.getAttribute('position') as BufferAttribute;
    const columns = position.count / 2;
    const speed = calm ? 0 : 3 + 6 * this.wind;
    for (let n = 0; n < columns; n++) {
      const k = n / (columns - 1);
      const wave = Math.sin(k * 7 - t * speed) * 0.17 * k * (0.5 + this.wind);
      // It droops while the air is still and stands out when the wind grows. On a narrow loom
      // it waves in over the beam, where there is room for it.
      const side = loom.narrow ? -1 : 1;
      const droop = (1 - this.wind) * 0.95 * k * k * long;
      const px = side * k * long * (0.55 + 0.45 * this.wind);
      for (const [row, half] of [
        [0, 0.085],
        [1, -0.085],
      ])
        position.setXYZ(
          row * columns + n,
          px,
          wave - droop + half * (1 - 0.35 * k),
          0.25 + wave * 0.8,
        );
    }
    position.needsUpdate = true;
    this.thread.geometry.computeVertexNormals();
    const fly = flying ? away : 0;
    this.thread.position.set(x + fly * fly * 5, y + fly * 1.4, 0.1 + fly);
    this.thread.rotation.z = fly * 1.4;
    this.thread.scale.setScalar(flying ? 1 : this.threadShown);
  }

  // ---- Particles ---------------------------------------------------------------------------

  private sparkle(at: Vector3, color: string, count: number) {
    const spec = this.fx.spec.reset();
    spec.shape = ParticleShape.Sparkle;
    spec.life = 0.55;
    spec.size = 0.26;
    spec.grow = -0.5;
    spec.drag = 3;
    spec.fall = 1.5;
    spec.color.set(color);
    for (let n = 0; n < count; n++) {
      const turn = (n / count) * Math.PI * 2 + Math.random() * 0.4;
      const speed = 1.3 + Math.random() * 1.4;
      this.fx.emit(at.x, at.y, 0.45, Math.cos(turn) * speed, Math.sin(turn) * speed, 0.4);
    }
  }

  private leaf(speed: number) {
    const { loom } = this;
    const spec = this.fx.spec.reset();
    spec.shape = ParticleShape.Crumb;
    spec.life = 2.4;
    spec.size = 0.16;
    spec.cover = 1;
    spec.fadeIn = 0.2;
    spec.curl = 0.9;
    spec.curlRate = 5;
    spec.color.set(['#8fcf5a', '#f2b04c', '#ef8f5c', '#ffd65c'][Math.floor(Math.random() * 4)]);
    this.fx.emit(
      -loom.inner / 2 - 1.5 - Math.random() * 2,
      1 + Math.random() * loom.beam,
      -0.8 + Math.random() * 2.2,
      (3.6 + Math.random() * 2.4) * speed * 1.4,
      (Math.random() - 0.4) * 0.9,
      0,
    );
  }

  /** A pale streak of air: the gust itself. */
  private streak() {
    const { loom } = this;
    const spec = this.fx.spec.reset();
    spec.shape = ParticleShape.Streak;
    spec.life = 0.7;
    spec.delay = Math.random() * 0.7;
    spec.size = 1.8;
    spec.alpha = 0.2;
    spec.fadeIn = 0.1;
    spec.color.set('#f4fbff');
    this.fx.emit(
      -loom.inner / 2 - 1,
      0.4 + Math.random() * (loom.beam + 0.6),
      0.5 + Math.random(),
      loom.inner * 1.7,
      0,
    );
  }

  private firefly() {
    const { loom } = this;
    const spec = this.fx.spec.reset();
    spec.life = 4;
    spec.size = 0.13;
    spec.fadeIn = 1;
    spec.alpha = 0.85;
    spec.twinkle = 0.7;
    spec.curl = 0.3;
    spec.curlRate = 1.6;
    spec.fall = -0.02;
    spec.color.set('#ffe58a');
    const side = Math.random() < 0.5 ? -1 : 1;
    this.fx.emit(
      side * (loom.inner * 0.3 + Math.random() * loom.inner * 0.6),
      0.4 + Math.random() * loom.beam,
      -2.4 + Math.random() * 1.6,
      (Math.random() - 0.5) * 0.3,
      0.12,
    );
  }

  private confetti(count: number) {
    const { loom } = this;
    const spec = this.fx.spec.reset();
    spec.shape = ParticleShape.Crumb;
    spec.life = 2.6;
    spec.size = 0.17;
    spec.cover = 1;
    spec.fall = 1.7;
    spec.drag = 0.7;
    spec.curl = 1;
    spec.curlRate = 7;
    for (let n = 0; n < count; n++) {
      spec.color.set(beadLook(BEAD_IDS[Math.floor(Math.random() * BEAD_IDS.length)]).color);
      this.fx.emit(
        (Math.random() - 0.5) * loom.inner,
        loom.beam + 1 + Math.random() * 0.6,
        0.4 + Math.random(),
        (Math.random() - 0.5) * 1.6,
        0.6 + Math.random(),
        0.2,
      );
    }
  }

  override dispose() {
    this.scene.environment?.dispose();
    super.dispose();
    this.glaze.dispose();
    this.kit.dispose();
  }
}

const beadColor = (what: BeadId | number) =>
  typeof what === 'number' ? '#ffe2a6' : beadLook(what).color;
