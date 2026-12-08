import {
  AdditiveBlending,
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  Group,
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
import type { GardenFrame } from './garden-frame';
import {
  ALL_STONES,
  CAMERA,
  cameraPlace,
  GardenPose,
  poseFor,
  STONE_TOP,
  stonePlace,
} from './garden-layout';
import { CHANGE, colOf, FIREFLIES, Link, rowOf, SIDE, stepFrom, STONES, WAYS } from './garden-math';
import { GardenKit, hash, MomoModel, TINT } from './garden-models';
import { buildScenery, LanternRow } from './garden-scenery';

/** How high a stone nobody has written on stands; a cut-out's stones rise to `STONE_TOP`. */
const BLANK_TOP = 0.08;
/** A stone finished earlier in the round stands a little proud of the blank ones. */
const LIT_TOP = 0.11;
/** The camera's flight from one cut-out to the next. */
const SWOOP_SECONDS = 0.7;
const MOMO_SCALE = 0.86;
/** Fireflies caught this round that drift over the garden; more than this many look the same. */
const AMBIENT = 24;
/** Pinned particles: a halo and a body for each hovering firefly, then the drifting ones. */
const PINNED = FIREFLIES * 2 + AMBIENT;
/** Where Momo waits when the game has no stone for her: on the grass left of the front rows. */
const BESIDE = { x: -5.38, z: 3.5 } as const;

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

/** A flat arrow along a curve from `a` over `c` to `b` on the ground, `width` wide. */
function arrowGeometry(
  a: readonly [number, number],
  c: readonly [number, number],
  b: readonly [number, number],
  width: number,
  head: number,
): BufferGeometry {
  const steps = 14;
  const positions: number[] = [];
  const index: number[] = [];
  const point = (t: number): [number, number] => [
    (1 - t) ** 2 * a[0] + 2 * t * (1 - t) * c[0] + t * t * b[0],
    (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * c[1] + t * t * b[1],
  ];
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
  // The shaft stops where the head begins.
  const shaftEnd = 1 - Math.min(0.6, head / Math.max(0.01, length));
  let normal: [number, number] = [0, 0];
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * shaftEnd;
    const [x, z] = point(t);
    const [x2, z2] = point(t + 0.01);
    const run = Math.hypot(x2 - x, z2 - z) || 1;
    normal = [-(z2 - z) / run, (x2 - x) / run];
    positions.push(x + (normal[0] * width) / 2, 0, z + (normal[1] * width) / 2);
    positions.push(x - (normal[0] * width) / 2, 0, z - (normal[1] * width) / 2);
    if (i > 0) {
      const at = i * 2;
      index.push(at - 2, at, at - 1, at - 1, at, at + 1);
    }
  }
  const [bx, bz] = point(shaftEnd);
  const base = positions.length / 3;
  positions.push(bx + normal[0] * width * 1.5, 0, bz + normal[1] * width * 1.5);
  positions.push(bx - normal[0] * width * 1.5, 0, bz - normal[1] * width * 1.5);
  positions.push(b[0], 0, b[1]);
  index.push(base, base + 2, base + 1);
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setIndex(index);
  return geometry;
}

/** A number lying on a stone: made the first time the stone shows it, then kept. */
interface StoneLabel {
  readonly mesh: Mesh<BufferGeometry, MeshBasicMaterial>;
  readonly label: TextLabel;
  /** How far it has faded in, 0 hidden to 1 shown. */
  alpha: number;
  wanted: boolean;
  /** When it last appeared, for its pop. */
  shownAt: number;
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
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * The Hundred Garden in 3D: a hundred stepping stones in a twilight lawn, seen from above.
 * The cut-out's stones rise out of the grass as pale moonstones and show their numbers lying
 * flat; the stone being written wears a pink ring and the typed digits; finished cut-outs keep
 * a soft glow. Momo the moon rabbit hops onto every stone written right and rests beside the
 * cut-out, fireflies hover over it, and lanterns stand along the rim.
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
  private readonly ring: Mesh<BufferGeometry, MeshBasicMaterial>;
  private readonly question: Mesh<BufferGeometry, MeshBasicMaterial>;
  private readonly typed: Mesh<BufferGeometry, MeshBasicMaterial>;
  private readonly typedLabel = new TextLabel('', { ink: TINT.typed, width: 192, height: 192 });
  private readonly questionLabel = new TextLabel('?', { ink: '#8f7fe0', width: 192, height: 192 });
  private readonly arrow = new Group();
  private readonly arrowBody: Mesh<BufferGeometry, MeshBasicMaterial>;
  private readonly arrowEdge: Mesh<BufferGeometry, MeshBasicMaterial>;
  private readonly badge: Mesh<BufferGeometry, MeshBasicMaterial>;
  private readonly badgeLabel = new TextLabel('', {
    ink: TINT.ink,
    fill: '#fff8dc',
    border: '#ff8a1f',
    width: 224,
    height: 120,
    radius: 0.45,
  });
  private readonly moonbeam: Mesh<BufferGeometry, MeshBasicMaterial>;
  private readonly momo: MomoModel;
  private readonly fx = new ParticleSystem({ capacity: 300, pinned: PINNED });
  private readonly plan: Stop[] = [];
  private wait = 0;
  private restFacing = 0;

  private readonly hops = new EventCounter();
  private readonly wobbles = new EventCounter();
  private readonly solves = new EventCounter();
  private wobbleAt = -10;
  private selected: number | null = null;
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
  private sized = false;

  private readonly matrix = new Matrix4();
  private readonly quaternion = new Quaternion();
  private readonly position = new Vector3();
  private readonly scale = new Vector3(1, 1, 1);
  private readonly up = new Vector3(0, 1, 0);
  private readonly color = new Color();
  private readonly blank = new Color(TINT.blank);
  private readonly blankCool = new Color('#7d9bab');
  private readonly cell = new Color(TINT.cell).multiplyScalar(0.93);
  private readonly lit = new Color(TINT.lit);
  private readonly gold = new Color('#ffe07a');
  private readonly goldGlow = new Color(TINT.gold);
  private readonly moonGlow = new Color('#bfd4ff');
  private readonly warmGlow = new Color(TINT.lantern);
  private readonly fireflyGlow = new Color('#eaff6a');
  private readonly fireflyBody = new Color('#b9e62a');
  private readonly ringColor = new Color(TINT.ring);
  private readonly slipColor = new Color(TINT.slip);
  private readonly fillCalm = new Color('#b9c8ff');

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { fov: CAMERA.fov, background: TINT.night });
    const kit = this.kit;
    this.sun.color.set('#e4ecff');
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

    // The help arrow: a dark edge under an orange body, and the step's change on a badge.
    this.arrowEdge = new Mesh(
      new BufferGeometry(),
      new MeshBasicMaterial({
        color: '#3a1d5c',
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
      }),
    );
    this.arrowBody = new Mesh(
      new BufferGeometry(),
      new MeshBasicMaterial({ color: '#ff8a1f', transparent: true, depthWrite: false }),
    );
    this.badge = new Mesh(
      kit.flat,
      new MeshBasicMaterial({ map: this.badgeLabel.texture, transparent: true, depthWrite: false }),
    );
    this.badge.scale.set(0.5, 1, 0.27);
    this.arrowEdge.renderOrder = 6;
    this.arrowBody.renderOrder = 7;
    this.badge.renderOrder = 8;
    this.arrow.add(this.arrowEdge, this.arrowBody, this.badge);
    this.arrow.visible = false;
    this.scene.add(this.arrow);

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
    this.momo.place(BESIDE.x, 0, BESIDE.z);
    this.scene.add(this.momo.shadow, this.momo.root);
    this.scene.add(this.fx);
    this.fx.hide();
  }

  setState(frame: GardenFrame) {
    const first = !this.frame;
    const before = this.frame;
    this.frame = frame;
    const t = this.elapsed;
    const hopped = this.hops.take(frame.hops) > 0;
    const wobbled = this.wobbles.take(frame.wobbles) > 0;
    const solved = this.solves.take(frame.solves) > 0;
    const cellsKey = frame.cells.join(',');
    const newCells = cellsKey !== this.cellsKey;
    const newTurn = frame.turn !== this.turnSeen || newCells;
    this.cellsKey = cellsKey;
    this.turnSeen = frame.turn;
    if (newTurn) this.caught = false;

    this.retarget(frame);
    this.aim(frame, first);
    this.showLabels(frame, t, first);
    this.showHelp(frame);

    // The stone being written.
    this.selected = frame.selected;
    this.typedLabel.update(frame.typed);
    if (wobbled) {
      this.wobbleAt = t;
      this.momo.shake();
    }

    // Fireflies: one flies off when the count drops while the child is still writing.
    const hovering = frame.cells.length ? Math.max(0, Math.min(FIREFLIES, frame.fireflies)) : 0;
    if (!newTurn && frame.phase === 'play' && hovering < this.hovering && !this.calm)
      for (let i = hovering; i < this.hovering; i++) this.flyOff(i);
    this.hovering = hovering;
    this.ambient = Math.min(AMBIENT, Math.max(0, frame.jar));

    if (solved) {
      this.caught = true;
      frame.cells.forEach((stone, index) => (this.pulseAt[stone] = t + 0.25 + index * 0.09));
      if (!this.calm) this.swirl();
    }

    this.planMomo(frame, before, { first, hopped, solved, newCells });
    this.phase = frame.phase;
    this.lanterns.show(frame.lanterns);
  }

  // ---- Stones ----------------------------------------------------------------------------------

  /** A blank stone's own mossy colour, a touch darker while a cut-out has the stage. */
  private blankTint(stone: number, dimmed: boolean) {
    const shade = (0.9 + hash(stone, 22) * 0.2) * (dimmed ? 0.78 : 1);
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
    for (const stone of frame.lit) this.target(stone, LIT_TOP, this.lit, this.warmGlow, 0.5);
    for (const stone of frame.cells)
      if (frame.golden) this.target(stone, STONE_TOP, this.gold, this.goldGlow, 1);
      else this.target(stone, STONE_TOP, this.cell, this.moonGlow, frame.finale ? 0.7 : 0.4);
    if (staged) {
      const places = frame.cells.map(stonePlace);
      const xs = places.map((p) => p.x);
      const zs = places.map((p) => p.z);
      this.centreX = (Math.min(...xs) + Math.max(...xs)) / 2;
      this.centreZ = (Math.min(...zs) + Math.max(...zs)) / 2;
      this.reach = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs));
    }
  }

  /** Moves every stone towards its target and writes the instances. */
  private writeStones(dt: number) {
    const t = this.elapsed;
    const twinkle = this.phase === 'complete' && !this.calm;
    const ease = dt > 0 ? 1 - Math.exp(-11 * dt) : 1;
    for (let stone = 1; stone <= STONES; stone++) {
      const i = stone * 3;
      this.top[stone] = lerp(this.top[stone]!, this.topTo[stone]!, ease);
      for (let k = 0; k < 3; k++) {
        this.tint[i + k] = lerp(this.tint[i + k]!, this.tintTo[i + k]!, ease);
        this.glow[i + k] = lerp(this.glow[i + k]!, this.glowTo[i + k]!, ease);
      }
      const { x, z } = stonePlace(stone);
      // A finished cut-out's stones bob up one after another.
      const age = t - this.pulseAt[stone]!;
      const pulse = age > 0 && age < 0.4 ? Math.sin((age / 0.4) * Math.PI) : 0;
      const shiver = stone === this.selected ? shake(t, this.wobbleAt, 0.45, 0.055) : 0;
      this.quaternion.setFromAxisAngle(this.up, this.turn[stone]!);
      this.position.set(x + shiver, this.top[stone]! + pulse * 0.09, z);
      this.matrix.compose(this.position, this.quaternion, this.scale);
      this.stones.setMatrixAt(stone - 1, this.matrix);
      const bright = 1 + pulse * 0.25;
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

  /** Numbers lie only on stones the frame shows or has lit; every other stone stays blank. */
  private showLabels(frame: GardenFrame, t: number, first: boolean) {
    for (const label of this.labelled) label.wanted = false;
    const show = (stone: number) => {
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
        label = { mesh, label: text, alpha: 0, wanted: false, shownAt: -10 };
        this.labels[stone] = label;
        this.labelled.push(label);
      }
      if (label.alpha < 0.01 && !label.wanted) label.shownAt = first ? -10 : t;
      label.wanted = true;
    };
    for (const stone of frame.lit) show(stone);
    for (const stone of frame.shown) show(stone);
  }

  private writeLabels(dt: number) {
    const t = this.elapsed;
    for (let stone = 1; stone <= STONES; stone++) {
      const label = this.labels[stone];
      if (!label) continue;
      label.alpha = approach(label.alpha, label.wanted ? 1 : 0, label.wanted ? 16 : 10, dt);
      const visible = label.alpha > 0.01;
      label.mesh.visible = visible;
      if (!visible) continue;
      const pop = this.calm ? 1 : 0.55 + 0.45 * easeOutBack((t - label.shownAt) / 0.32);
      const age = t - this.pulseAt[stone]!;
      const pulse = age > 0 && age < 0.4 ? Math.sin((age / 0.4) * Math.PI) * 0.09 : 0;
      label.mesh.material.opacity = label.alpha;
      label.mesh.scale.set(0.8 * pop, 1, 0.8 * pop);
      label.mesh.position.y = this.top[stone]! + pulse + 0.006;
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

  // ---- The help arrow --------------------------------------------------------------------------

  private showHelp(frame: GardenFrame) {
    const help = frame.phase === 'play' ? frame.help : null;
    const key = help ? `${help.from}>${help.to}` : '';
    if (key === this.helpKey) return;
    this.helpKey = key;
    this.arrow.visible = !!help;
    if (!help) return;
    const from = stonePlace(help.from);
    const [dx, dz] = DIRECTION[help.link];
    const run = Math.hypot(dx, dz);
    const ux = dx / run;
    const uz = dz / run;
    let a: [number, number];
    let b: [number, number];
    let c: [number, number];
    let badgeX: number;
    let badgeZ: number;
    if (run > 1) {
      // A slanted step: straight across the corner the two stones share. The badge lies
      // beside it on one of the other two stones at that corner, a blank one if there is one.
      a = [from.x + ux * 0.38, from.z + uz * 0.38];
      b = [from.x + dx - ux * 0.38, from.z + dz - uz * 0.38];
      c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      const numbered = new Set([...frame.shown, ...frame.lit]);
      const beside = (side: number) => {
        const x = c[0] - uz * 0.36 * side;
        const z = c[1] + ux * 0.36 * side;
        const stone = Math.round(z + (SIDE - 1) / 2) * SIDE + Math.round(x + (SIDE - 1) / 2) + 1;
        return { x, z, free: !numbered.has(stone) };
      };
      const spot = [beside(1), beside(-1)].find((option) => option.free) ?? beside(1);
      badgeX = spot.x;
      badgeZ = spot.z;
    } else {
      // A step to the side arcs past the back of the stones, a step up or down past their
      // right (their left on the right rim), so it never crosses a number.
      const sx = dx !== 0 ? 0 : colOf(help.from) === SIDE - 1 ? -1 : 1;
      const sz = dx !== 0 ? -1 : 0;
      const off = dx !== 0 ? 0.3 : 0.37;
      a = [from.x + sx * off + ux * 0.06, from.z + sz * off + uz * 0.06];
      b = [from.x + dx + sx * off - ux * 0.06, from.z + dz + sz * off - uz * 0.06];
      c = [from.x + dx / 2 + sx * (off + 0.5), from.z + dz / 2 + sz * (off + 0.5)];
      // The badge sits on the top of the arc: where four stones meet, clear of every number.
      badgeX = 0.25 * a[0] + 0.5 * c[0] + 0.25 * b[0];
      badgeZ = 0.25 * a[1] + 0.5 * c[1] + 0.25 * b[1];
    }
    this.arrowBody.geometry.dispose();
    this.arrowEdge.geometry.dispose();
    this.arrowBody.geometry = arrowGeometry(a, c, b, 0.09, 0.2);
    this.arrowEdge.geometry = arrowGeometry(a, c, b, 0.15, 0.2);
    this.arrowBody.position.y = STONE_TOP + 0.022;
    this.arrowEdge.position.y = STONE_TOP + 0.02;
    this.badgeLabel.update(changeText(help.link));
    this.badge.position.set(badgeX, STONE_TOP + 0.03, badgeZ);
  }

  // ---- Momo ------------------------------------------------------------------------------------

  private stopAt(stone: number, dwell: number, flip = false): Stop {
    const { x, z } = stonePlace(stone);
    return { x, y: this.topTo[stone]!, z, dwell, flip };
  }

  /** Where Momo rests for this frame: beside the cut-out, or beside the garden. */
  private restStop(frame: GardenFrame): Stop {
    const stone = frame.cells.length ? restStone(frame.cells, frame.lit) : null;
    if (stone !== null) return this.stopAt(stone, 0);
    if (frame.momo !== null && !frame.lit.includes(frame.momo) && !frame.cells.length)
      return this.stopAt(frame.momo, 0);
    return { x: BESIDE.x, y: 0, z: BESIDE.z, dwell: 0, flip: false };
  }

  private planMomo(
    frame: GardenFrame,
    before: GardenFrame | undefined,
    event: { first: boolean; hopped: boolean; solved: boolean; newCells: boolean },
  ) {
    const rest = this.restStop(frame);
    // At rest she turns to the cut-out, but never so far that her face is lost.
    const towards = frame.cells.length
      ? Math.atan2(this.centreX - rest.x, this.centreZ - rest.z)
      : 0.35;
    this.restFacing = Math.max(-1.05, Math.min(1.05, towards));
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
      this.plan.length = 0;
      lap.forEach((stone, index) =>
        this.plan.push(this.stopAt(stone, 0.12, index === lap.length - 1)),
      );
      this.plan.push(rest);
      return;
    }
    if (event.hopped && frame.momo !== null) {
      this.plan.length = 0;
      this.plan.push(this.stopAt(frame.momo, event.solved ? 0.9 : 0.34, event.solved), rest);
      return;
    }
    if (event.solved) {
      const at = this.momo.root.position;
      this.plan.unshift({ x: at.x, y: at.y, z: at.z, dwell: 0.8, flip: true });
      return;
    }
    if (event.newCells || before?.phase !== frame.phase) {
      // Keep a flip she still owes, then go to the new place.
      const owed = this.plan.filter((stop) => stop.flip).slice(0, 1);
      this.plan.length = 0;
      this.plan.push(...owed, rest);
    }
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
        };
        if (near) land();
        else momo.hopTo(next.x, next.y, next.z, land);
      } else if (!this.plan.length) momo.facing = this.restFacing;
    }
    momo.update(dt, calm);
  }

  // ---- Fireflies and sparkles ------------------------------------------------------------------

  /** Where hovering firefly `index` is right now. */
  private hoverPoint(index: number, out: Vector3): Vector3 {
    const t = this.drift;
    // They circle the cut-out rather than cross it, so their light never lies on a number.
    const turn = t * 0.55 + (index * Math.PI * 2) / FIREFLIES;
    const r = 0.95 + this.reach * 0.5;
    return out.set(
      this.centreX + Math.cos(turn) * r,
      0.75 + Math.sin(t * 1.9 + index * 2.1) * 0.12,
      this.centreZ + Math.sin(turn) * r * 0.8 + 0.3,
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
      fx.pin(slot, x, y, z, size, this.fireflyGlow, 0.7 * glimmer, ParticleShape.Glow, 0.3);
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
    const key = frame.focus.join(',');
    if (key === this.focusKey) return;
    this.focusKey = key;
    this.poseTo = poseFor(frame.focus.length ? frame.focus : ALL_STONES, this.width, this.height);
    if (first || !this.sized || this.calm) {
      this.pose = this.poseTo;
      this.swoop = 1;
      this.place();
      return;
    }
    this.poseFrom = this.pose;
    this.swoop = 0;
  }

  protected override layout(aspect: number) {
    super.layout(aspect);
    const focus = this.frame?.focus.length ? this.frame.focus : ALL_STONES;
    this.poseTo = poseFor(focus, this.width, this.height);
    this.sized = true;
    // A resize is not a flight: the tap targets move at once, so the camera does too.
    this.pose = this.poseTo;
    this.swoop = 1;
    this.place();
  }

  private place() {
    const at = cameraPlace(this.pose);
    this.camera.position.set(at.x, at.y, at.z);
    this.camera.lookAt(this.pose.x, 0, this.pose.z);
  }

  private fly(dt: number) {
    if (this.swoop >= 1) return;
    this.swoop = Math.min(1, this.swoop + dt / SWOOP_SECONDS);
    if (this.swoop >= 1) {
      this.pose = this.poseTo;
      this.place();
      return;
    }
    const from = this.poseFrom;
    const to = this.poseTo;
    const e = smooth(this.swoop);
    // A small rise in the middle makes it a swoop rather than a slide.
    const far = Math.hypot(to.x - from.x, to.z - from.z);
    const lift = Math.sin(this.swoop * Math.PI) * Math.min(2.2, far * 0.22);
    this.pose = {
      x: lerp(from.x, to.x, e),
      z: lerp(from.z, to.z, e),
      distance: lerp(from.distance, to.distance, e) + lift,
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
    this.moveMomo(dt);
    this.writeFireflies(dt);
    this.sprinkle(dt);
    this.fx.update(dt);
    this.lanterns.update(this.drift);

    // The help arrow breathes; the badge holds still so it stays readable.
    if (this.arrow.visible) {
      const beat = this.calm ? 1 : 0.78 + 0.22 * Math.sin(t * 5);
      this.arrowBody.material.opacity = beat;
    }

    // Moonlight for the moon piece, warm light for a golden streak.
    const staged = !!frame && frame.cells.length > 0 && frame.phase !== 'complete';
    this.moonlight = approach(this.moonlight, frame?.finale && staged ? 1 : 0, 3, dt);
    const beam = this.moonbeam;
    beam.visible = this.moonlight > 0.01;
    if (beam.visible) {
      const size = (this.reach + 5.5) * (1 + (this.calm ? 0 : Math.sin(t * 1.1) * 0.03));
      beam.position.x = this.centreX;
      beam.position.z = this.centreZ;
      beam.scale.set(size, 1, size);
      beam.material.opacity = this.moonlight * 0.55;
    }
    this.fill.intensity = 1.75 + this.moonlight * 0.45;
    this.lanterns.moon(this.moonlight);
  }

  override dispose() {
    super.dispose();
    this.kit.dispose();
    for (const label of this.labelled) label.label.texture.dispose();
    this.typedLabel.texture.dispose();
    this.questionLabel.texture.dispose();
    this.badgeLabel.texture.dispose();
  }
}
