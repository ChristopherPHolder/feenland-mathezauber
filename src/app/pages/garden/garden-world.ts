import {
  AdditiveBlending,
  BufferGeometry,
  Color,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
} from 'three';
import { TextLabel } from '../../shared/three/labels';
import { approach, easeOutBack, EventCounter, shake, smooth } from '../../shared/three/motion';
import { ParticleShape, ParticleSystem } from '../../shared/three/particles';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { ArrowShapes, GroundArrow, WayArrows } from './garden-arrows';
import { GardenEvening } from './garden-evening';
import { RUN_HOP, type GardenFrame } from './garden-frame';
import {
  ALL_STONES,
  CAMERA,
  cameraPlace,
  cricketSpots,
  GardenPose,
  halfWidth,
  poseFor,
  project,
  STONE_TOP,
  stonePlace,
} from './garden-layout';
import { CHANGE, colOf, FIREFLIES, Link, rowOf, SIDE, stepFrom, STONES, WAYS } from './garden-math';
import { GardenKit, hash, MomoModel, STONE_THICK, TINT } from './garden-models';
import { buildScenery, LanternRow } from './garden-scenery';

/** How high a stone nobody has written on stands; a cut-out's stones rise to `STONE_TOP`. */
const BLANK_TOP = 0.08;
/** A stone finished earlier in the round stands a little proud of the blank ones. */
const LIT_TOP = 0.11;
/** A stone that shows its number without being part of a cut-out: a ruler, a stone turned up. */
const KNOWN_TOP = 0.1;
/** How much darker the blank stones go while a cut-out or a way has the stage. */
const DIMMED = 0.6;
/** The camera's flight from one cut-out to the next; a little longer when it also zooms. */
const SWOOP_SECONDS = 0.7;
const MOMO_SCALE = 0.86;
/** Along a way Momo lands on the start after `RUN_START` seconds, then once every `RUN_HOP`. */
const RUN_START = 0.12;
/** How long a stone tapped by mistake takes to turn over and show its number. */
const TURN_UP = 0.42;
/** The help label's height on screen in CSS pixels, whatever the zoom. */
const BADGE_PX = 40;
const BADGE_ASPECT = 224 / 120;
/**
 * The deepest the help label may lie on the ground. It is centred on the line between two rows
 * of stones, and numbers keep 0.33 clear of that line, so it never lies on one.
 */
const BADGE_DEEP = 0.6;
/** Fireflies caught this round that drift over the garden; more than this many look the same. */
const AMBIENT = 24;
/** Pinned particles: a halo and a body for each hovering firefly, then the drifting ones. */
const PINNED = FIREFLIES * 2 + AMBIENT;
/**
 * Where Momo waits when the game has no stone for her: on the pebble rim left of the garden,
 * as close to the stones as she gets without covering one. How far back along the rim depends
 * on the screen: see `findBeside`.
 */
const BESIDE_X = -5.25;

const DIRECTION: Record<Link, readonly [x: number, z: number]> = {
  right: [1, 0],
  left: [-1, 0],
  down: [0, 1],
  up: [0, -1],
  downRight: [1, 1],
  downLeft: [-1, 1],
  upRight: [1, -1],
  upLeft: [-1, -1],
};

/** What a step changes the number by, written with its sign: "+10", "−1". Never the number. */
export function changeText(link: Link): string {
  const change = CHANGE[link];
  return `${change < 0 ? '−' : '+'}${Math.abs(change)}`;
}

/**
 * The stone Momo rests on beside a cut-out: never one of its stones nor a lit one, since she
 * must not cover a number. The camera looks from the front, so a rabbit hides what is behind
 * her: left or right of the cut-out is best, behind it next, in front of it last.
 */
export function restStone(cells: readonly number[], lit: readonly number[]): number | null {
  if (!cells.length) return null;
  const taken = new Set([...cells, ...lit]);
  const rows = cells.map(rowOf);
  const middle = (Math.min(...rows) + Math.max(...rows)) / 2;
  let best: number | null = null;
  let bestScore = Infinity;
  for (const cell of cells)
    for (const way of WAYS) {
      const stone = stepFrom(cell, way);
      if (stone === null || taken.has(stone)) continue;
      const behind = stepFrom(stone, 'up');
      let score = way === 'left' || way === 'right' ? 0 : way === 'up' ? 4 : 9;
      if (behind !== null && taken.has(behind)) score += 6;
      score += Math.abs(rowOf(stone) - middle) * 0.6 + Math.abs(colOf(stone) - 4.5) * 0.1;
      if (score < bestScore) {
        bestScore = score;
        best = stone;
      }
    }
  return best;
}

type FlatMesh = Mesh<BufferGeometry, MeshBasicMaterial>;

/** A number lying on a stone: made the first time the stone shows it, then kept. */
interface StoneLabel {
  readonly mesh: FlatMesh;
  readonly label: TextLabel;
  /** How far it has faded in, 0 hidden to 1 shown. */
  alpha: number;
  wanted: boolean;
  /** When it appears (it stays hidden until then), for its pop. */
  shownAt: number;
  /** It turns up with its stone, like a card, instead of popping. */
  flip: boolean;
}

/** One hop Momo still has to make. */
interface Stop {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** Seconds she stays before the next hop. */
  readonly dwell: number;
  /** A happy backflip once she lands. */
  readonly flip: boolean;
  /** The moment on the world's clock she has to land by: a run along a way keeps a beat. */
  readonly by?: number;
  /** How long the hop takes and how high it goes, when its length should not decide. */
  readonly seconds?: number;
  readonly height?: number;
  /** What her landing sets off. */
  readonly land?: () => void;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * The Hundred Garden in 3D: a hundred stepping stones in a twilight lawn, seen from above.
 * The cut-out's stones rise out of the grass as pale moonstones and show their numbers lying
 * flat; the stone being written wears a pink ring and the typed digits; finished cut-outs keep
 * a soft glow. Momo the moon rabbit hops onto every stone written right and rests beside the
 * cut-out, fireflies hover over it, and lanterns stand along the rim.
 *
 * On a way turn chunky arrows lie between the way's stones (when the frame says so) and Momo
 * runs the way once it is answered, each stone turning up its number as she lands. On a find
 * turn the whole garden lies in view, a stone tapped by mistake turns over to show its number
 * in a rosy "not this one" tint, and Momo leaps across to the stone that was found.
 *
 * The camera stands exactly where `poseFor(frame.focus, …)` says once it has settled, so the
 * page's tap targets lie on the stones. It only draws; the game decides.
 */
export class GardenWorld extends Stage implements StateWorld<GardenFrame> {
  private readonly kit = new GardenKit();
  private frame?: GardenFrame;
  private readonly stones: InstancedMesh;
  private readonly halos: InstancedMesh;
  private readonly lanterns: LanternRow;
  /** Per stone, at index 1 … 100: how high its top stands, its colour and its glow. */
  private readonly top = new Float32Array(STONES + 1).fill(BLANK_TOP);
  private readonly topTo = new Float32Array(STONES + 1).fill(BLANK_TOP);
  private readonly tint = new Float32Array((STONES + 1) * 3);
  private readonly tintTo = new Float32Array((STONES + 1) * 3);
  private readonly glow = new Float32Array((STONES + 1) * 3);
  private readonly glowTo = new Float32Array((STONES + 1) * 3);
  private readonly pulseAt = new Float32Array(STONES + 1).fill(-10);
  private readonly turn = new Float32Array(STONES + 1);
  private readonly labels: (StoneLabel | undefined)[] = [];
  private readonly labelled: StoneLabel[] = [];
  /** When a stone last turned over to show its number. */
  private readonly turnedAt = new Float32Array(STONES + 1).fill(-10);
  private readonly ring: FlatMesh;
  private readonly question: FlatMesh;
  private readonly typed: FlatMesh;
  private readonly typedLabel = new TextLabel('', { ink: TINT.typed, width: 192, height: 192 });
  private readonly questionLabel = new TextLabel('?', { ink: '#8f7fe0', width: 192, height: 192 });
  private readonly arrowShapes = new ArrowShapes();
  /** The help arrow, its label, and the arrows of a way walked on the ground. */
  private readonly arrow = new GroundArrow(this.arrowShapes, '#ff8a1f');
  private readonly way = new WayArrows(this.arrowShapes);
  private readonly badge: FlatMesh;
  /** Where the help label lies: a point on a line between two rows, and the side it leans to. */
  private helpAt: { x: number; z: number; side: number } | null = null;
  private readonly badgeLabel = new TextLabel('', {
    ink: TINT.ink,
    fill: '#fff8dc',
    border: '#ff8a1f',
    width: 224,
    height: 120,
    radius: 0.45,
  });
  private readonly moonbeam: FlatMesh;
  private readonly momo: MomoModel;
  private readonly fx = new ParticleSystem({ capacity: 300, pinned: PINNED });
  private readonly evening: GardenEvening;
  private readonly night = { gone: null as number | null, dark: false };
  private readonly plan: Stop[] = [];
  private wait = 0;
  private restFacing = 0;

  private readonly hops = new EventCounter();
  private readonly wobbles = new EventCounter();
  private readonly solves = new EventCounter();
  private readonly runs = new EventCounter();
  private wobbleAt = -10;
  private selected: number | null = null;
  /** Find: the stone tapped last by mistake, and every stone tapped by mistake this turn. */
  private poked: number | null = null;
  private readonly nopes = new Set<number>();
  /** Find: the stone that was found, lit from the moment Momo lands on it. */
  private found: number | null = null;
  /** Stones the frame shows already that wait for Momo to land before they turn up. */
  private readonly pending = new Set<number>();
  /** Momo has run this turn's way: she rests by its end, not by its start. */
  private ran = false;
  private restLookX = 0;
  private restLookZ = 0;
  private beside = { x: BESIDE_X, z: 0.5 };
  /** How wide the hovering fireflies circle, and how far in front of the middle. */
  private orbit = 1;
  private orbitFront = 0.3;
  private helpKey = '';
  private cellsKey = '';
  private focusKey = '';
  private phase: GardenFrame['phase'] | '' = '';
  private turnSeen = -1;
  /** The fireflies of this turn were caught: they have swirled off. */
  private caught = false;
  private hovering = 0;
  private readonly presence = new Float32Array(FIREFLIES);
  private ambient = 0;
  /** The middle of the cut-out and how far it reaches, for what hovers over it. */
  private centreX = 0;
  private centreZ = 0;
  private reach = 1;
  private moonlight = 0;
  private sparkleDue = 0;
  /** A clock that stands still under calm motion: idle drifting follows it. */
  private drift = 0;

  private pose: GardenPose = poseFor(ALL_STONES);
  private poseFrom: GardenPose = this.pose;
  private poseTo: GardenPose = this.pose;
  private swoop = 1;
  private swoopSeconds = SWOOP_SECONDS;
  private sized = false;

  private readonly matrix = new Matrix4();
  private readonly quaternion = new Quaternion();
  private readonly tumble = new Quaternion();
  private readonly across = new Vector3(1, 0, 0);
  private readonly position = new Vector3();
  private readonly scale = new Vector3(1, 1, 1);
  private readonly up = new Vector3(0, 1, 0);
  private readonly color = new Color();
  private readonly blank = new Color(TINT.blank);
  private readonly blankCool = new Color('#7d9bab');
  private readonly cell = new Color(TINT.cell).multiplyScalar(0.97);
  private readonly lit = new Color(TINT.lit);
  /** A stone that shows its number outside a cut-out: pale, but quieter than a cut-out's. */
  private readonly known = new Color('#d3e2e6');
  /** A stone tapped by mistake: rosy, "not this one". */
  private readonly nope = new Color('#f2aaa2');
  private readonly gold = new Color('#ffe07a');
  private readonly goldGlow = new Color(TINT.gold);
  private readonly moonGlow = new Color('#bfd4ff');
  private readonly warmGlow = new Color(TINT.lantern);
  private readonly fireflyGlow = new Color('#eaff6a');
  private readonly fireflyBody = new Color('#b9e62a');
  private readonly ringColor = new Color(TINT.ring);
  private readonly slipColor = new Color(TINT.slip);
  private readonly sunCalm = new Color('#e4ecff');
  private readonly fillCalm = new Color('#b9c8ff');

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { fov: CAMERA.fov, background: TINT.night });
    const kit = this.kit;
    this.sun.color.copy(this.sunCalm);
    this.sun.intensity = 2;
    this.sun.position.set(-4, 10, 5);
    this.fill.color.copy(this.fillCalm);
    this.fill.intensity = 1.75;

    this.lanterns = buildScenery(kit, this.scene);

    // The stones: one instanced mesh, each with its own height and colour.
    this.stones = new InstancedMesh(
      kit.stone,
      new MeshStandardMaterial({ map: kit.stoneMap, roughness: 0.92 }),
      STONES,
    );
    this.stones.frustumCulled = false;
    this.halos = new InstancedMesh(
      kit.flat,
      new MeshBasicMaterial({
        map: kit.glowMap,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
      STONES,
    );
    this.halos.frustumCulled = false;
    this.halos.renderOrder = 1;
    for (let stone = 1; stone <= STONES; stone++) {
      const { x, z } = stonePlace(stone);
      this.turn[stone] = (hash(stone, 21) - 0.5) * 0.1;
      this.blankTint(stone, false);
      this.tint.set(this.tintTo.subarray(stone * 3, stone * 3 + 3), stone * 3);
      this.matrix.makeScale(1.95, 1, 1.95).setPosition(x, 0.016, z);
      this.halos.setMatrixAt(stone - 1, this.matrix);
      this.halos.setColorAt(stone - 1, this.color.setRGB(0, 0, 0));
    }
    this.evening = new GardenEvening(kit, this.scene, this.fx);
    this.writeStones(0);
    this.scene.add(this.halos, this.stones);

    const decal = (map: MeshBasicMaterial['map'], order: number, color = '#ffffff') => {
      const mesh = new Mesh(
        kit.flat,
        new MeshBasicMaterial({ map, color, transparent: true, depthWrite: false }),
      );
      mesh.renderOrder = order;
      mesh.visible = false;
      this.scene.add(mesh);
      return mesh;
    };
    this.ring = decal(kit.ringMap, 4, TINT.ring);
    this.question = decal(this.questionLabel.texture, 5);
    this.typed = decal(this.typedLabel.texture, 5);
    this.question.scale.set(0.8, 1, 0.8);
    this.typed.scale.set(0.8, 1, 0.8);

    // The help arrow's label says what the step changes, and keeps its size on screen.
    this.badge = new Mesh(
      kit.flat,
      new MeshBasicMaterial({ map: this.badgeLabel.texture, transparent: true, depthWrite: false }),
    );
    this.badge.renderOrder = 9;
    this.badge.visible = false;
    this.arrow.group.position.y = STONE_TOP + 0.02;
    this.scene.add(this.way.root, this.arrow.group, this.badge);

    // Moonlight on the moon piece: a pool of cool light on the lawn around the cut-out.
    this.moonbeam = new Mesh(
      kit.flat,
      new MeshBasicMaterial({
        map: kit.glowMap,
        color: '#9fc0ff',
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
    );
    this.moonbeam.position.y = 0.012;
    this.moonbeam.visible = false;
    this.scene.add(this.moonbeam);

    this.momo = new MomoModel(kit);
    this.momo.root.scale.setScalar(MOMO_SCALE);
    this.momo.place(this.beside.x, 0.03, this.beside.z);
    this.scene.add(this.momo.shadow, this.momo.root);
    this.scene.add(this.fx);
    this.fx.hide();
  }

  setState(frame: GardenFrame) {
    const first = !this.frame;
    const before = this.frame;
    this.frame = frame;
    const t = this.elapsed;
    const calm = this.calm;
    const find = frame.task === 'find';
    const hopped = this.hops.take(frame.hops) > 0;
    const wobbled = this.wobbles.take(frame.wobbles) > 0;
    const solved = this.solves.take(frame.solves) > 0;
    const ran = this.runs.take(frame.runs) > 0 && !!frame.route;
    const cellsKey = frame.cells.join(',');
    const newCells = cellsKey !== this.cellsKey;
    const newTurn = frame.turn !== this.turnSeen || newCells;
    this.cellsKey = cellsKey;
    this.turnSeen = frame.turn;
    if (newTurn || frame.phase === 'complete') {
      this.caught = false;
      this.ran = false;
      this.found = null;
      this.poked = null;
      this.nopes.clear();
      this.pending.clear();
    }

    // A world built in the middle of a finished turn shows it as it ended.
    if (first && frame.phase === 'solved') {
      this.ran = frame.task === 'way';
      if (find) this.found = frame.momo;
    }

    // A way that was answered: its stones turn up one by one as Momo lands on them.
    if (ran && frame.route) {
      this.ran = true;
      const known = new Set([...(before?.shown ?? []), ...frame.lit]);
      if (!calm) for (const stone of frame.route) if (!known.has(stone)) this.pending.add(stone);
    }
    // A stone that was found lights when Momo lands on it.
    const crossing = hopped && find && frame.momo !== null;
    if (crossing && frame.momo !== null) {
      if (calm) this.found = frame.momo;
      else this.pending.add(frame.momo);
    }
    // A stone tapped by mistake turns over and shows its number.
    const poked = frame.poked !== null && (frame.poked !== this.poked || wobbled);
    if (frame.poked !== null) this.nopes.add(frame.poked);
    this.poked = frame.poked;

    this.retarget(frame);
    this.aim(frame, first);
    this.showLabels(frame, t, first);
    this.showHelp(frame);
    // A way walked on the ground: an arrow between each pair of its stones.
    this.way.show(frame.arrows && frame.phase !== 'complete' ? frame.route : null, t, first);

    if (poked && frame.poked !== null && !first && !calm) {
      this.turnedAt[frame.poked] = t;
      const label = this.labels[frame.poked];
      if (label) {
        label.shownAt = t + TURN_UP * 0.5;
        label.flip = true;
      }
    }

    // The stone being written.
    this.selected = frame.selected;
    this.typedLabel.update(frame.typed);
    if (wobbled) {
      this.wobbleAt = t;
      this.momo.shake();
    }

    // Fireflies: one flies off when the count drops while the child is still writing.
    const staged = frame.cells.length > 0 || find;
    const hovering = staged ? Math.max(0, Math.min(FIREFLIES, frame.fireflies)) : 0;
    if (!newTurn && frame.phase === 'play' && hovering < this.hovering && !calm)
      for (let i = hovering; i < this.hovering; i++) this.flyOff(i);
    this.hovering = hovering;
    this.ambient = Math.min(AMBIENT, Math.max(0, frame.jar));

    // A family's stones bob up as they are found, and all in a row once it is complete.
    if (find && before && !newTurn && !solved)
      for (const stone of frame.lit) if (!before.lit.includes(stone)) this.pulseAt[stone] = t;

    if (solved) {
      this.caught = true;
      frame.ribbon.forEach((stone, index) => (this.pulseAt[stone] = t + 0.35 + index * 0.08));
      // After a run the stones have bobbed already, one by one.
      if (!ran)
        frame.cells.forEach((stone, index) => (this.pulseAt[stone] = t + 0.25 + index * 0.09));
      if (!calm) this.swirl();
    }

    this.planMomo(frame, before, { first, hopped, solved, ran, crossing, newTurn });
    this.phase = frame.phase;
    const fell = !!frame.dark && !this.night.dark;
    const rose = !frame.dark && this.night.dark;
    this.night.gone = frame.evening ?? null;
    this.night.dark = !!frame.dark;
    if (fell) {
      this.evening.fall(cricketSpots(frame, this.pose, this.width / this.height), t);
      if (!calm && !first) this.momo.shake();
    }
    if (rose) {
      this.evening.clear(t);
      if (solved && !calm) this.swarm();
    }
    this.lanterns.show(frame.lanterns);
  }

  // ---- Stones ----------------------------------------------------------------------------------

  /** A blank stone's own mossy colour, darker while a cut-out has the stage. */
  private blankTint(stone: number, dimmed: boolean) {
    const shade = (0.9 + hash(stone, 22) * 0.2) * (dimmed ? DIMMED : 1);
    this.color.copy(this.blank).lerp(this.blankCool, hash(stone, 23) * 0.6);
    this.tintTo[stone * 3] = this.color.r * shade;
    this.tintTo[stone * 3 + 1] = this.color.g * shade;
    this.tintTo[stone * 3 + 2] = this.color.b * shade;
  }

  private target(stone: number, top: number, tint: Color, glow: Color, strength: number) {
    this.topTo[stone] = top;
    this.tintTo[stone * 3] = tint.r;
    this.tintTo[stone * 3 + 1] = tint.g;
    this.tintTo[stone * 3 + 2] = tint.b;
    this.glowTo[stone * 3] = glow.r * strength;
    this.glowTo[stone * 3 + 1] = glow.g * strength;
    this.glowTo[stone * 3 + 2] = glow.b * strength;
  }

  /** Where every stone should stand and how it should look for this frame. */
  private retarget(frame: GardenFrame) {
    const staged = frame.cells.length > 0;
    for (let stone = 1; stone <= STONES; stone++) {
      this.topTo[stone] = BLANK_TOP;
      this.blankTint(stone, staged);
      this.glowTo[stone * 3] = this.glowTo[stone * 3 + 1] = this.glowTo[stone * 3 + 2] = 0;
    }
    // Numbers outside a cut-out lie on pale stones: rulers, anchors, a way Momo has run.
    for (const stone of frame.shown) {
      if (this.pending.has(stone)) continue;
      if (this.nopes.has(stone)) this.target(stone, KNOWN_TOP, this.nope, this.slipColor, 0.16);
      else this.target(stone, KNOWN_TOP, this.known, this.moonGlow, 0.1);
    }
    for (const stone of frame.lit) this.target(stone, LIT_TOP, this.lit, this.warmGlow, 0.5);
    for (const stone of frame.cells)
      if (frame.golden) this.target(stone, STONE_TOP, this.gold, this.goldGlow, 1);
      else this.target(stone, STONE_TOP, this.cell, this.moonGlow, frame.finale ? 0.85 : 0.6);
    if (this.found !== null) this.target(this.found, LIT_TOP, this.lit, this.warmGlow, 0.9);
    if (staged) {
      const places = frame.cells.map(stonePlace);
      const xs = places.map((p) => p.x);
      const zs = places.map((p) => p.z);
      this.centreX = (Math.min(...xs) + Math.max(...xs)) / 2;
      this.centreZ = (Math.min(...zs) + Math.max(...zs)) / 2;
      this.reach = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs));
      // They circle the cut-out rather than cross it, so their light never lies on a number.
      this.orbit = 0.95 + this.reach * 0.5;
      this.orbitFront = 0.3;
    } else {
      // With no cut-out the fireflies keep Momo company beside the garden, clear of the stones.
      this.centreX = this.beside.x - 0.12;
      this.centreZ = this.beside.z;
      this.reach = 0;
      this.orbit = 0.3;
      this.orbitFront = 0;
    }
  }

  /** How high a stone's top stands right now, with its bob. */
  private readonly topOf = (stone: number) =>
    this.top[stone]! + this.bob(stone, this.elapsed) * 0.09;

  /** How far a finished cut-out's stone has bobbed up right now, 0 to 1. */
  private bob(stone: number, t: number): number {
    const age = t - this.pulseAt[stone]!;
    return age > 0 && age < 0.4 ? Math.sin((age / 0.4) * Math.PI) : 0;
  }

  /** Moves every stone towards its target and writes the instances. */
  private writeStones(dt: number) {
    const t = this.elapsed;
    const calm = this.calm;
    const twinkle = this.phase === 'complete' && !calm;
    const ease = dt > 0 ? 1 - Math.exp(-11 * dt) : 1;
    const half = STONE_THICK / 2;
    for (let stone = 1; stone <= STONES; stone++) {
      const i = stone * 3;
      this.top[stone] = lerp(this.top[stone]!, this.topTo[stone]!, ease);
      for (let k = 0; k < 3; k++) {
        this.tint[i + k] = lerp(this.tint[i + k]!, this.tintTo[i + k]!, ease);
        this.glow[i + k] = lerp(this.glow[i + k]!, this.glowTo[i + k]!, ease);
      }
      const { x, z } = stonePlace(stone);
      // A finished cut-out's stones bob up one after another.
      const pulse = this.bob(stone, t);
      let shiver = 0;
      if (stone === this.selected) shiver = shake(t, this.wobbleAt, 0.45, 0.055);
      else if (stone === this.poked) shiver = shake(t, this.wobbleAt + TURN_UP * 0.8, 0.4, 0.05);
      this.quaternion.setFromAxisAngle(this.up, this.turn[stone]!);
      this.position.set(x + shiver, this.top[stone]! + pulse * 0.09, z);
      // A stone tapped by mistake hops up and turns over, about its own middle.
      const turned = (t - this.turnedAt[stone]!) / TURN_UP;
      if (turned > 0 && turned < 1 && !calm) {
        const angle = smooth(turned) * Math.PI;
        this.quaternion.multiply(this.tumble.setFromAxisAngle(this.across, angle));
        this.position.y += Math.sin(turned * Math.PI) * 0.34 - half + half * Math.cos(angle);
        this.position.z += half * Math.sin(angle);
      }
      this.matrix.compose(this.position, this.quaternion, this.scale);
      this.stones.setMatrixAt(stone - 1, this.matrix);
      const shines = this.glow[i]! + this.glow[i + 1]! + this.glow[i + 2]! > 0.12;
      const bright = (1 + pulse * 0.25) * (shines ? 1 + this.evening.darkness * 0.75 : 1);
      this.color.setRGB(
        this.tint[i]! * bright,
        this.tint[i + 1]! * bright,
        this.tint[i + 2]! * bright,
      );
      this.stones.setColorAt(stone - 1, this.color);
      const flicker = 1 + pulse * 1.6 + (twinkle ? Math.sin(t * 3.1 + stone * 1.7) * 0.35 : 0);
      this.color.setRGB(
        this.glow[i]! * flicker,
        this.glow[i + 1]! * flicker,
        this.glow[i + 2]! * flicker,
      );
      this.halos.setColorAt(stone - 1, this.color);
    }
    this.stones.instanceMatrix.needsUpdate = true;
    if (this.stones.instanceColor) this.stones.instanceColor.needsUpdate = true;
    if (this.halos.instanceColor) this.halos.instanceColor.needsUpdate = true;
  }

  // ---- Numbers ---------------------------------------------------------------------------------

  private labelFor(stone: number): StoneLabel {
    let label = this.labels[stone];
    if (!label) {
      const text = new TextLabel(String(stone), { ink: TINT.ink, width: 192, height: 192 });
      const mesh = new Mesh(
        this.kit.flat,
        new MeshBasicMaterial({
          map: text.texture,
          transparent: true,
          opacity: 0,
          depthWrite: false,
        }),
      );
      const { x, z } = stonePlace(stone);
      mesh.position.set(x, 0, z);
      mesh.renderOrder = 3;
      mesh.visible = false;
      this.scene.add(mesh);
      label = { mesh, label: text, alpha: 0, wanted: false, shownAt: -10, flip: false };
      this.labels[stone] = label;
      this.labelled.push(label);
    }
    return label;
  }

  /**
   * Numbers lie only on stones the frame shows or has lit; every other stone stays blank. A
   * stone still waiting for Momo keeps its number down until she lands.
   */
  private showLabels(frame: GardenFrame, t: number, first: boolean) {
    for (const label of this.labelled) label.wanted = false;
    const show = (stone: number) => {
      if (this.pending.has(stone)) return;
      const label = this.labelFor(stone);
      if (label.alpha < 0.01 && !label.wanted) {
        label.shownAt = first ? -10 : t;
        label.flip = false;
      }
      label.wanted = true;
    };
    for (const stone of frame.lit) show(stone);
    for (const stone of frame.shown) show(stone);
  }

  /** Momo has landed on a stone that was waiting for her: it turns up its number. */
  private reveal(stone: number) {
    const frame = this.frame;
    if (!this.pending.delete(stone) || !frame) return;
    this.retarget(frame);
    this.pulseAt[stone] = this.elapsed;
    if (!frame.shown.includes(stone) && !frame.lit.includes(stone)) return;
    const label = this.labelFor(stone);
    label.wanted = true;
    label.flip = false;
    label.shownAt = this.elapsed;
  }

  private writeLabels(dt: number) {
    const t = this.elapsed;
    for (let stone = 1; stone <= STONES; stone++) {
      const label = this.labels[stone];
      if (!label) continue;
      label.alpha = approach(label.alpha, label.wanted ? 1 : 0, label.wanted ? 16 : 10, dt);
      const age = t - label.shownAt;
      const visible = label.alpha > 0.01 && age >= 0;
      label.mesh.visible = visible;
      if (!visible) continue;
      const pop = this.calm ? 1 : 0.55 + 0.45 * easeOutBack(age / 0.32);
      const turn = this.calm || !label.flip ? pop : Math.max(0.02, easeOutBack(age / 0.3));
      label.mesh.material.opacity = label.alpha;
      label.mesh.scale.set(0.8 * (label.flip ? 1 : pop), 1, 0.8 * turn);
      label.mesh.position.y = this.top[stone]! + this.bob(stone, t) * 0.09 + 0.006;
    }
  }

  /** The ring, the question mark and the typed digits on the stone being written. */
  private writeSelected() {
    const stone = this.selected;
    const t = this.elapsed;
    const shown = stone !== null && this.frame?.phase === 'play';
    this.ring.visible = shown;
    const typing = shown && !!this.frame?.typed;
    this.typed.visible = typing;
    this.question.visible = shown && !typing;
    if (!shown || stone === null) return;
    const { x, z } = stonePlace(stone);
    const shiver = shake(t, this.wobbleAt, 0.45, 0.055);
    const y = this.top[stone]!;
    const slipping = t - this.wobbleAt < 0.45;
    const beat = this.calm ? 0.5 : 0.5 + 0.5 * Math.sin(t * 4.2);
    this.ring.position.set(x + shiver, y + 0.004, z);
    this.ring.scale.setScalar(1.04 + beat * 0.035);
    this.ring.scale.y = 1;
    this.ring.material.color.copy(slipping ? this.slipColor : this.ringColor);
    this.ring.material.opacity = 0.8 + beat * 0.2;
    this.typed.position.set(x + shiver, y + 0.008, z);
    this.question.position.set(x + shiver, y + 0.008, z);
    this.question.material.opacity = 0.6 + beat * 0.4;
  }

  // ---- Arrows: the help arrow and a way's arrows -------------------------------------------------

  /**
   * The help arrow: short and chunky in the gap between the known stone and the one being
   * written, so it covers neither number. Its label lies on the line between two rows of stones,
   * which no number reaches, and `writeBadge` keeps it a readable size on screen.
   */
  private showHelp(frame: GardenFrame) {
    const help = frame.phase === 'play' ? frame.help : null;
    const key = help ? `${help.from}>${help.to}` : '';
    if (key === this.helpKey) return;
    this.helpKey = key;
    this.arrow.group.visible = !!help;
    this.badge.visible = !!help;
    this.helpAt = null;
    if (!help) return;
    const from = stonePlace(help.from);
    const [dx, dz] = DIRECTION[help.link];
    this.arrow.aim(from.x, from.z, dx, dz);
    this.badgeLabel.update(changeText(help.link));
    if (dz === 0) {
      // A step to the side: the label lies over the arrow, on the line behind the two stones.
      this.helpAt = { x: from.x + dx / 2, z: from.z - 0.5, side: 0 };
    } else if (dx === 0) {
      // A step up or down: beside the arrow, on the side with fewer numbers next to it (the
      // right when it is a tie), and never out over the rim.
      const numbered = new Set([...frame.shown, ...frame.lit]);
      const crowd = (way: 'left' | 'right') =>
        [help.from, help.to].filter((stone) => {
          const next = stepFrom(stone, way);
          return next === null || numbered.has(next);
        }).length;
      const side = crowd('left') < crowd('right') ? -1 : 1;
      this.helpAt = { x: from.x, z: from.z + dz / 2, side };
    } else {
      // A slanted step crosses the corner four stones share: the label lies on the known
      // stone's side of it, away from the arrow's head.
      this.helpAt = { x: from.x + dx / 2, z: from.z + dz / 2, side: -dx };
    }
    this.writeBadge();
  }

  /** Keeps the help label `BADGE_PX` high on screen at any zoom, beside or over its arrow. */
  private writeBadge() {
    const at = this.helpAt;
    if (!at) return;
    const { pose, width, height } = this;
    const y = STONE_TOP + 0.03;
    const here = project(pose, at.x, y, at.z, width, height);
    const perX = Math.abs(project(pose, at.x + 1, y, at.z, width, height).x - here.x);
    const perZ = Math.abs(project(pose, at.x, y, at.z + 1, width, height).y - here.y);
    if (!(perX > 1 && perZ > 1)) return;
    const deep = Math.min(BADGE_DEEP, BADGE_PX / perZ);
    const wide = (deep * perZ * BADGE_ASPECT) / perX;
    this.badge.scale.set(wide, 1, deep);
    this.badge.position.set(at.x + at.side * (0.22 + wide / 2), y, at.z);
  }

  // ---- Momo ------------------------------------------------------------------------------------

  private stopAt(stone: number, dwell: number, flip = false): Stop {
    const { x, z } = stonePlace(stone);
    return { x, y: this.topTo[stone]!, z, dwell, flip };
  }

  /**
   * Where Momo rests for this frame, and what she looks at from there. Beside the cut-out; by
   * the start of a way until she has run it, then by its end; beside the garden on a find turn,
   * where she covers no stone that could be tapped, and next to the stone once it is found.
   */
  private restStop(frame: GardenFrame): Stop {
    const beside = (stones: readonly number[], avoid: readonly number[]) => {
      const stone = stones.length ? restStone(stones, avoid) : null;
      if (stone === null) return null;
      const places = stones.map(stonePlace);
      this.restLookX = places.reduce((sum, p) => sum + p.x, 0) / places.length;
      this.restLookZ = places.reduce((sum, p) => sum + p.z, 0) / places.length;
      return this.stopAt(stone, 0);
    };
    let stop: Stop | null = null;
    if (frame.phase === 'complete') stop = null;
    else if (frame.task === 'way' && frame.route?.length) {
      // Chosen without a look at the way itself, so where she sits says nothing about it.
      const anchor = this.ran ? frame.route.at(-1)! : frame.route[0]!;
      stop = beside([anchor], [...frame.lit, ...frame.cells, ...frame.shown]);
    } else if (frame.task === 'find') {
      if (frame.phase === 'solved' && frame.momo !== null)
        stop = beside([frame.momo], [...frame.lit, ...frame.shown]);
    } else stop = beside(frame.cells, frame.lit);
    if (stop) return stop;
    this.restLookX = 0;
    this.restLookZ = this.beside.z;
    return { x: this.beside.x, y: 0.03, z: this.beside.z, dwell: 0, flip: false };
  }

  private planMomo(
    frame: GardenFrame,
    before: GardenFrame | undefined,
    event: {
      first: boolean;
      hopped: boolean;
      solved: boolean;
      ran: boolean;
      crossing: boolean;
      newTurn: boolean;
    },
  ) {
    const rest = this.restStop(frame);
    // At rest she turns to what she waits by, but never so far that her face is lost.
    const towards = Math.atan2(this.restLookX - rest.x, this.restLookZ - rest.z);
    this.restFacing = Math.max(-1.05, Math.min(1.05, towards));
    const plan = this.plan;
    if (event.first) {
      this.momo.place(rest.x, rest.y, rest.z);
      this.momo.facing = this.restFacing;
      this.momo.root.rotation.y = this.restFacing;
      return;
    }
    if (frame.phase === 'complete' && before?.phase !== 'complete') {
      // A victory lap over the lit stones, a flip on the last, then off to the side.
      const lit = [...frame.lit].sort((a, b) => a - b);
      const every = Math.max(1, Math.ceil(lit.length / 6));
      const lap = lit.filter((_, index) => index % every === 0);
      plan.length = 0;
      lap.forEach((stone, index) => plan.push(this.stopAt(stone, 0.12, index === lap.length - 1)));
      plan.push(rest);
      return;
    }
    if (event.ran && frame.route) {
      // The whole way, hop by hop on a steady beat; each landing turns up its stone.
      const route = frame.route;
      const start = this.elapsed + RUN_START;
      plan.length = 0;
      this.wait = 0;
      route.forEach((stone, index) => {
        const last = index === route.length - 1;
        const { x, z } = stonePlace(stone);
        const y = frame.cells.includes(stone) ? STONE_TOP : KNOWN_TOP;
        plan.push({
          x,
          y,
          z,
          dwell: last ? 0.36 : 0,
          flip: false,
          by: start + index * RUN_HOP,
          height: index === 0 ? 0.24 : 0.42,
          land: () => this.arrive(stone, index, last),
        });
      });
      plan.push({ ...rest, flip: event.solved });
      return;
    }
    if (event.crossing && frame.momo !== null) {
      this.cross(frame.momo, { ...rest, flip: event.solved });
      return;
    }
    if (event.hopped && frame.momo !== null) {
      // Onto the stone written right, and off it again before she hides its number for long:
      // the flip for a finished cut-out happens beside it.
      plan.length = 0;
      plan.push(this.stopAt(frame.momo, event.solved ? 0.3 : 0.34), {
        ...rest,
        flip: event.solved,
      });
      return;
    }
    if (event.solved) {
      // On her way already: she flips where she ends up. Otherwise right where she rests.
      const last = plan.pop() ?? rest;
      plan.push({ ...last, flip: true });
      return;
    }
    const travelling = plan.some((stop) => stop.land);
    if (event.newTurn || (before?.phase !== frame.phase && !travelling)) {
      // Keep a flip she still owes, then go to the new place.
      const owed = plan.filter((stop) => stop.flip).slice(0, 1);
      plan.length = 0;
      plan.push(...owed.map((stop) => ({ ...stop, land: undefined })), rest);
    }
  }

  /** Momo lands on stone `index` of the way she is running. */
  private arrive(stone: number, index: number, last: boolean) {
    this.reveal(stone);
    this.pulseAt[stone] = this.elapsed;
    this.way.pass(index - 1, this.elapsed);
    if (last && !this.calm) {
      const { x, z } = stonePlace(stone);
      this.burst(x, this.topTo[stone]!, z);
    }
  }

  /** Across the garden to the stone that was found, in two or three big hops. */
  private cross(target: number, rest: Stop) {
    const from = this.momo.root.position;
    const to = stonePlace(target);
    const far = Math.hypot(to.x - from.x, to.z - from.z);
    const hops = far > 6.5 ? 3 : far > 2.4 ? 2 : 1;
    const plan = this.plan;
    plan.length = 0;
    this.wait = 0;
    const pace = { seconds: 0.36, height: 0.5 + (far / hops) * 0.14 };
    for (let hop = 1; hop < hops; hop++) {
      // She touches down on the stone nearest to the straight line.
      const col = Math.round(lerp(from.x, to.x, hop / hops) + (SIDE - 1) / 2);
      const row = Math.round(lerp(from.z, to.z, hop / hops) + (SIDE - 1) / 2);
      const stone =
        Math.max(0, Math.min(SIDE - 1, row)) * SIDE + Math.max(0, Math.min(SIDE - 1, col)) + 1;
      if (stone !== target) plan.push({ ...this.stopAt(stone, 0), ...pace });
    }
    plan.push({
      x: to.x,
      y: LIT_TOP,
      z: to.z,
      dwell: 0.4,
      flip: false,
      ...pace,
      land: () => {
        this.found = target;
        this.pending.add(target);
        this.reveal(target);
        if (!this.calm) this.burst(to.x, LIT_TOP, to.z);
      },
    });
    plan.push(rest);
  }

  private moveMomo(dt: number) {
    const momo = this.momo;
    const calm = this.calm;
    if (!momo.busy) {
      this.wait -= dt;
      const next = this.wait <= 0 ? this.plan.shift() : undefined;
      if (next) {
        const here = momo.root.position;
        const near = Math.hypot(next.x - here.x, next.z - here.z) < 0.02;
        const land = () => {
          this.wait = calm ? 0 : next.dwell;
          if (next.flip) momo.flip();
          if (!calm && !near) this.puff(next.x, next.y, next.z);
          next.land?.();
        };
        if (near) land();
        else {
          const seconds = next.by === undefined ? next.seconds : next.by - this.elapsed;
          momo.hopTo(next.x, next.y, next.z, land, {
            seconds: seconds === undefined ? undefined : Math.max(0.1, seconds),
            height: next.height,
          });
        }
      } else if (!this.plan.length) {
        momo.facing = this.restFacing;
        // Nothing left to land on: no stone may go on waiting for her.
        if (this.pending.size) for (const stone of [...this.pending]) this.reveal(stone);
      }
    }
    momo.update(dt, calm);
  }

  // ---- Fireflies and sparkles ------------------------------------------------------------------

  /** Where hovering firefly `index` is right now. */
  private hoverPoint(index: number, out: Vector3): Vector3 {
    const t = this.drift;
    const turn = t * 0.55 + (index * Math.PI * 2) / FIREFLIES;
    const r = this.orbit;
    return out.set(
      this.centreX + Math.cos(turn) * r,
      0.75 + Math.sin(t * 1.9 + index * 2.1) * 0.12,
      this.centreZ + Math.sin(turn) * r * 0.8 + this.orbitFront,
    );
  }

  /** A firefly that waited too long flies off over the garden. */
  private flyOff(index: number) {
    const from = this.hoverPoint(index, this.position);
    const spec = this.fx.spec.reset();
    spec.life = 1.5;
    spec.size = 0.3;
    spec.hold = 0.3;
    spec.twinkle = 0.5;
    spec.curl = 0.5;
    spec.curlRate = 7;
    spec.cover = 0.5;
    spec.color.copy(this.fireflyGlow);
    this.fx.emit(from.x, from.y, from.z, index % 2 ? 1.6 : -1.6, 1.3, -1.1);
  }

  /** The fireflies still there when a cut-out is done swirl up and away to the jar. */
  private swirl() {
    const spec = this.fx.spec.reset();
    for (let index = 0; index < this.hovering; index++) {
      const from = this.hoverPoint(index, this.position);
      for (let k = 0; k < 7; k++) {
        spec.life = 1.1 + k * 0.05;
        spec.delay = k * 0.05;
        spec.size = k === 0 ? 0.32 : 0.16;
        spec.hold = 0.4;
        spec.twinkle = 0.3;
        spec.curl = 1.6;
        spec.curlRate = 9;
        spec.fall = -1.2;
        spec.cover = k === 0 ? 0.5 : 0.2;
        spec.shape = k === 0 ? ParticleShape.Glow : ParticleShape.Sparkle;
        spec.color.copy(this.fireflyGlow);
        this.fx.emit(from.x, from.y, from.z, 0, 1.6, -0.5);
      }
    }
  }

  /** Solved in the dark after all: a swarm of fireflies comes back and lights the garden. */
  private swarm() {
    const spec = this.fx.spec.reset();
    const far = this.pose.distance * 0.5;
    for (let k = 0; k < 34; k++) {
      const turn = hash(k, 81) * Math.PI * 2;
      const out = far * (0.55 + hash(k, 82) * 0.5);
      spec.life = 1.5 + hash(k, 83) * 0.7;
      spec.delay = hash(k, 84) * 0.35;
      spec.size = 0.3 + hash(k, 85) * 0.22;
      spec.hold = 0.55;
      spec.fadeIn = 0.2;
      spec.twinkle = 0.35;
      spec.curl = 0.9;
      spec.curlRate = 5;
      spec.fall = -0.5;
      spec.cover = 0.35;
      spec.shape = k % 3 ? ParticleShape.Glow : ParticleShape.Sparkle;
      spec.color.copy(this.fireflyGlow);
      const [dx, dz] = [Math.cos(turn), Math.sin(turn)];
      this.fx.emit(
        this.centreX + dx * out,
        0.5,
        this.centreZ + dz * out * 0.7,
        -dx * out * 0.55,
        0.5,
        -dz * out * 0.4,
      );
    }
  }

  /** A puff of sparkles where Momo lands. */
  private puff(x: number, y: number, z: number) {
    const spec = this.fx.spec.reset();
    spec.life = 0.55;
    spec.size = 0.17;
    spec.drag = 2.4;
    spec.fall = 2;
    spec.hold = 0.3;
    spec.shape = ParticleShape.Sparkle;
    spec.color.set(this.frame?.golden ? TINT.gold : '#fff7d0');
    for (let k = 0; k < 9; k++) {
      const turn = (k / 9) * Math.PI * 2;
      this.fx.emit(x, y + 0.08, z, Math.cos(turn) * 1.5, 1.1, Math.sin(turn) * 1.5);
    }
  }

  /** The bigger sparkle for the end of a way and for a stone that was found. */
  private burst(x: number, y: number, z: number) {
    const spec = this.fx.spec.reset();
    spec.drag = 2;
    spec.hold = 0.35;
    spec.shape = ParticleShape.Sparkle;
    for (let k = 0; k < 22; k++) {
      const turn = (k / 22) * Math.PI * 2;
      const inner = k % 2 === 0;
      spec.life = inner ? 0.75 : 1;
      spec.size = inner ? 0.2 : 0.28;
      spec.fall = inner ? 2 : 0.6;
      spec.twinkle = inner ? 0 : 0.4;
      spec.color.set(inner ? '#fff7d0' : TINT.gold);
      const out = inner ? 2.3 : 1.3;
      this.fx.emit(x, y + 0.1, z, Math.cos(turn) * out, inner ? 1.3 : 2.4, Math.sin(turn) * out);
    }
  }

  private writeFireflies(dt: number) {
    const fx = this.fx;
    const staged = this.phase === 'play' || this.phase === 'solved';
    for (let index = 0; index < FIREFLIES; index++) {
      const here = staged && !this.caught && index < this.hovering ? 1 : 0;
      this.presence[index] = approach(this.presence[index]!, here, here ? 5 : 9, dt);
      const shown = this.presence[index]!;
      const at = this.hoverPoint(index, this.position);
      const glimmer = 0.8 + 0.2 * Math.sin(this.drift * 5.3 + index * 1.9);
      fx.pin(index * 2, at.x, at.y, at.z, 0.36, this.fireflyGlow, shown * 0.3 * glimmer);
      fx.pin(index * 2 + 1, at.x, at.y, at.z, 0.17, this.fireflyBody, shown, ParticleShape.Puff, 1);
    }
    // The ones in the jar drift round the edge of whatever the camera frames, clear of the
    // cut-out in the middle.
    const pose = this.pose;
    const spanX = pose.distance * 0.34;
    const spanZ = pose.distance * 0.24;
    const size = 0.22 + pose.distance * 0.014;
    // On a find turn every stone is there to be read and tapped: they glimmer more faintly.
    const strength = this.frame?.task === 'find' && this.phase !== 'complete' ? 0.35 : 0.7;
    const t = this.drift;
    for (let index = 0; index < AMBIENT; index++) {
      const slot = FIREFLIES * 2 + index;
      if (index >= this.ambient) {
        fx.pin(slot, 0, 0, 0, 0, this.fireflyGlow, 0);
        continue;
      }
      const a = hash(index, 31);
      const b = hash(index, 32);
      const turn = a * Math.PI * 2 + t * (0.05 + b * 0.05) * (index % 2 ? 1 : -1);
      const out = 0.72 + 0.26 * Math.sin(t * (0.21 + a * 0.2) + b * 6.28);
      const x = pose.x + Math.cos(turn) * spanX * out;
      const z = pose.z + Math.sin(turn) * spanZ * out;
      const y = 0.6 + hash(index, 33) * 0.5 + Math.sin(t * 1.3 + index) * 0.1;
      const glimmer = 0.55 + 0.45 * Math.sin(t * (2.2 + a) + index * 2.4);
      fx.pin(slot, x, y, z, size, this.fireflyGlow, strength * glimmer, ParticleShape.Glow, 0.3);
    }
  }

  /** Sparkles that come and go on their own: lit stones at the end, gold dust, moon dust. */
  private sprinkle(dt: number) {
    const frame = this.frame;
    if (!frame || this.calm) return;
    this.sparkleDue -= dt;
    if (this.sparkleDue > 0) return;
    const spec = this.fx.spec.reset();
    spec.shape = ParticleShape.Sparkle;
    spec.hold = 0.3;
    if (frame.phase === 'complete' && frame.lit.length) {
      this.sparkleDue = 0.09;
      const stone = frame.lit[Math.floor(Math.random() * frame.lit.length)]!;
      const { x, z } = stonePlace(stone);
      spec.life = 0.8;
      spec.size = 0.2;
      spec.fall = -0.5;
      spec.color.set('#fff3b8');
      this.fx.emit(
        x + (Math.random() - 0.5) * 0.6,
        0.3,
        z + (Math.random() - 0.5) * 0.6,
        0,
        0.5,
        0,
      );
      return;
    }
    if (frame.phase !== 'play' || !frame.cells.length || !(frame.golden || frame.finale)) {
      this.sparkleDue = 0.2;
      return;
    }
    this.sparkleDue = 0.16;
    const stone = frame.cells[Math.floor(Math.random() * frame.cells.length)]!;
    const { x, z } = stonePlace(stone);
    spec.life = 1.1;
    spec.size = 0.13;
    spec.fall = frame.golden ? -0.4 : 0.25;
    spec.curl = 0.25;
    spec.curlRate = 4;
    spec.color.set(frame.golden ? TINT.gold : '#dbe7ff');
    // Along the rim of the stone, so the dust never drifts across its number.
    const side = Math.random() < 0.5 ? -1 : 1;
    this.fx.emit(
      x + side * 0.42,
      frame.golden ? 0.2 : 0.9,
      z + (Math.random() - 0.5) * 0.8,
      0,
      frame.golden ? 0.5 : -0.1,
      0,
    );
  }

  // ---- The camera ------------------------------------------------------------------------------

  /** Heads the camera for the frame's focus: a swoop, or at once the first time and when calm. */
  private aim(frame: GardenFrame, first: boolean) {
    const key = frame.focus.join(',') + (frame.timed ? '|timed' : '');
    if (key === this.focusKey) return;
    this.focusKey = key;
    this.poseTo = poseFor(
      frame.focus.length ? frame.focus : ALL_STONES,
      this.width,
      this.height,
      frame.timed,
    );
    if (first || !this.sized || this.calm) {
      this.pose = this.poseTo;
      this.swoop = 1;
      this.place();
      return;
    }
    this.poseFrom = this.pose;
    this.swoop = 0;
    // Out to the whole garden or back in is further than to the next cut-out: give it time.
    const zoom = Math.abs(Math.log(this.poseTo.distance / this.pose.distance));
    this.swoopSeconds = SWOOP_SECONDS + Math.min(0.4, zoom * 0.35);
  }

  /**
   * Picks Momo's place on the rim beside the whole garden. A phone shows hardly any lawn round
   * the garden, least of all at the front, so she moves back along the rim until all of her is
   * on screen.
   */
  private findBeside() {
    const { width, height } = this;
    const pose = poseFor(ALL_STONES, width, height, this.frame?.timed);
    let z = 0.5;
    for (; z > -4.5; z -= 1) {
      const middle = project(pose, 0, 0.3, z, width, height).x;
      const perUnit = project(pose, 1, 0.3, z, width, height).x - middle;
      // The lawn's x at the left edge of the screen, in this row.
      if (-middle / perUnit + 0.6 <= BESIDE_X) break;
    }
    const before = this.beside;
    this.beside = { x: BESIDE_X, z };
    const at = this.momo.root.position;
    if (!this.plan.length && Math.hypot(at.x - before.x, at.z - before.z) < 0.05)
      this.momo.place(BESIDE_X, 0.03, z);
    if (this.frame) this.retarget(this.frame);
  }

  protected override layout(aspect: number) {
    super.layout(aspect);
    this.findBeside();
    const focus = this.frame?.focus.length ? this.frame.focus : ALL_STONES;
    this.poseTo = poseFor(focus, this.width, this.height, this.frame?.timed);
    this.sized = true;
    // A resize is not a flight: the tap targets move at once, so the camera does too.
    this.pose = this.poseTo;
    this.swoop = 1;
    this.place();
  }

  /** The lawn in view: its middle, and half its width there. */
  private readonly seen = { x: 0, z: 0, distance: 1, tilt: 0, half: 1 };
  private view() {
    return Object.assign(this.seen, this.pose, {
      half: halfWidth(this.pose, this.width / this.height),
    });
  }

  private place() {
    const at = cameraPlace(this.pose);
    this.camera.position.set(at.x, at.y, at.z);
    this.camera.lookAt(this.pose.x, 0, this.pose.z);
  }

  private fly(dt: number) {
    if (this.swoop >= 1) return;
    this.swoop = Math.min(1, this.swoop + dt / this.swoopSeconds);
    if (this.swoop >= 1) {
      this.pose = this.poseTo;
      this.place();
      return;
    }
    const from = this.poseFrom;
    const to = this.poseTo;
    const e = smooth(this.swoop);
    // A small rise in the middle makes it a swoop rather than a slide; a flight that zooms
    // needs none. The distance changes by equal shares, so zooming in does not rush at the end.
    const far = Math.hypot(to.x - from.x, to.z - from.z);
    const alike = Math.min(from.distance, to.distance) / Math.max(from.distance, to.distance);
    const lift = Math.sin(this.swoop * Math.PI) * Math.min(2.2, far * 0.22) * alike ** 2;
    this.pose = {
      x: lerp(from.x, to.x, e),
      z: lerp(from.z, to.z, e),
      distance: from.distance * (to.distance / from.distance) ** e + lift,
      tilt: lerp(from.tilt, to.tilt, e),
    };
    this.place();
  }

  protected update(dt: number, t: number) {
    const frame = this.frame;
    if (!this.calm) this.drift += dt;
    this.fly(dt);
    this.writeStones(dt);
    this.writeLabels(dt);
    this.writeSelected();
    this.way.write(t, this.calm, this.topOf);
    this.moveMomo(dt);
    this.writeFireflies(dt);
    this.sprinkle(dt);
    this.fx.update(dt);
    this.lanterns.update(this.drift);

    // The help arrow breathes; its label holds still so it stays readable.
    if (this.arrow.group.visible) {
      const beat = this.calm ? 0 : Math.sin(t * 5);
      this.arrow.body.material.opacity = 0.89 + 0.11 * beat;
      this.arrow.group.scale.setScalar(1 + 0.05 * beat);
      this.writeBadge();
    }

    // Moonlight for the moon piece, warm light for a golden streak. The pool of light lies
    // around a cut-out; a find turn has none and keeps its stones easy to read.
    const staged = !!frame && frame.cells.length > 0 && frame.phase !== 'complete';
    const moonlit = !!frame?.finale && (staged || frame.task === 'find');
    const night = this.night.dark && staged;
    this.moonlight = approach(this.moonlight, moonlit ? 1 : night ? 0.8 : 0, 3, dt);
    const beam = this.moonbeam;
    beam.visible = this.moonlight > 0.01 && staged;
    if (beam.visible) {
      const size = (this.reach + 5.5) * (1 + (this.calm ? 0 : Math.sin(t * 1.1) * 0.03));
      beam.position.x = this.centreX;
      beam.position.z = this.centreZ;
      beam.scale.set(size, 1, size);
      beam.material.opacity = this.moonlight * 0.55;
    }
    this.sun.color.copy(this.sunCalm);
    this.sun.intensity = 2;
    this.fill.color.copy(this.fillCalm);
    this.fill.intensity = 1.75 + this.moonlight * 0.45;
    this.evening.update(dt, t, this.calm, this.night, this.view(), this.sun, this.fill);
    this.lanterns.moon(this.moonlight);
  }

  override dispose() {
    super.dispose();
    this.evening.dispose();
    this.kit.dispose();
    this.arrowShapes.dispose();
    for (const label of this.labelled) label.label.texture.dispose();
    this.typedLabel.texture.dispose();
    this.questionLabel.texture.dispose();
    this.badgeLabel.texture.dispose();
  }
}
