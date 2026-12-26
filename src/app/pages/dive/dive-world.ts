import {
  AdditiveBlending,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  HemisphereLight,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  PlaneGeometry,
} from 'three';
import { aimFarCamera } from '../../shared/three/far-camera';
import {
  approach,
  clamp01,
  easeOutBack,
  EventCounter,
  shake,
  smooth,
  Spring,
} from '../../shared/three/motion';
import { ParticleShape, ParticleSystem } from '../../shared/three/particles';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { Kit } from '../../shared/three/toy-kit';
import { Bubbles } from './dive-bubbles';
import type { CreatureId } from './dive-creatures';
import { DIVE, gathers, MISS_SECONDS, REVEAL, SINK, type DiveFrame } from './dive-frame';
import {
  boatPlace,
  boatSize,
  creaturePlace,
  depthY,
  layoutFor,
  scaleOf,
  swimmerPlace,
  wayPlace,
  WHALE_AWAY,
  whalePlace,
  type Layout,
} from './dive-layout';
import { sunAt, waterAt } from './dive-light';
import {
  makeAnimal,
  makeBoat,
  makeFlag,
  makePointer,
  makeRope,
  makeStation,
  makeWay,
  strip,
  type Animal,
} from './dive-models';
import { DiveWhale, WHALE_Z } from './dive-whale';

export interface DiveState {
  readonly frame: DiveFrame;
  /** The time track lies across the top. */
  readonly timed: boolean;
  /** How far the whale with the bubble has come, 0 to 1; null when there is no time to show. */
  readonly whale: number | null;
  /** The time is up: the bubble has popped. */
  readonly popped: boolean;
}

const DISTANCE = 60;
/** How deep things stand behind the rope, which hangs at 0. */
const WATER = -30;
const SKY = -14;
const REEF = -6;
const ROWS = 12;
const WAVES = 48;
const RAYS = 6;
const FISH = 16;
/** Little lights that drift in the deep, and the boat's lamp, its glow, and two eyes in the dark. */
const MOTES = 26;
const PINS = MOTES + 6;

/** One piece of the sea: everything that belongs to a stretch of rope, and moves away with it. */
interface Stretch {
  readonly root: Group;
  readonly stations: readonly { readonly at: number; readonly root: Group; readonly dome: Mesh }[];
}
interface Swims {
  readonly animal: Animal;
  /** Where it was brought to last, in pixels. */
  x: number;
  y: number;
}

/**
 * The deep sea beside the rope. The boat hangs at its depth with an arm that shows on the rope how
 * deep it is; with every new dive the water rushes by to another stretch of rope, brighter or
 * darker. An animal waits in the dark, only its eyes shine, until the boat's light finds it. The
 * page writes the numbers over it. With calm motion everything is simply in its place.
 */
export class DiveWorld extends Stage implements StateWorld<DiveState> {
  private readonly kit = new Kit();
  private readonly fx = new ParticleSystem({ capacity: 420, pinned: PINS });
  private readonly sky = new HemisphereLight('#e2f8ff', '#3a6fa8', 1.5);
  private readonly water = new Mesh(
    new PlaneGeometry(1, 1, 1, ROWS),
    new MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
  );
  /** Above the water, when the surface is in sight. */
  private readonly above = new Mesh(
    strip(WAVES),
    new MeshBasicMaterial({ color: '#dff6ff', toneMapped: false, side: DoubleSide }),
  );
  private readonly foam = new Mesh(
    strip(WAVES),
    new MeshBasicMaterial({ color: '#ffffff', toneMapped: false, side: DoubleSide }),
  );
  private readonly rays = new Mesh(
    strip(RAYS * 2, true),
    new MeshBasicMaterial({
      color: '#ffffff',
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      toneMapped: false,
    }),
  );
  private readonly shoal: InstancedMesh;
  private readonly air = new Bubbles(this.kit.smallBall, 90, '#e6fbff');
  private readonly boat = makeBoat(this.kit);
  private readonly pointer = makePointer(this.kit);
  private readonly flag = makeFlag(this.kit);
  private readonly beam: Mesh;
  private readonly misses = new EventCounter();
  private readonly strokes = new EventCounter();
  private readonly nod = new Spring(0, { frequency: 2.2, damping: 0.35 });
  private readonly glow = new Color('#fff0a8');
  private readonly eyes = new Color('#ffe98a');
  private readonly mote = new Color('#9ff5ff');
  private readonly dark = new Color('#0c1838');
  private readonly day = new Color('#ffffff');
  private readonly tint = new Color();
  private readonly tint2 = new Color();
  private readonly dummy = new Object3D();

  private readonly whale = new DiveWhale(this.kit, this.scene, this.fx);
  /** How far she has come, and how far on after the bubble popped. */
  private come = WHALE_AWAY;
  private after = 0;
  private rockedAt = -10;

  private stretch?: Stretch;
  private gone?: Stretch;
  private animal?: Animal & { readonly id: CreatureId };
  private swims: Swims[] = [];
  private state?: DiveState;
  private at?: Layout;
  private sized = false;
  private turnKey = '';
  private turnAt = -10;
  /** Which way the water rushes: 1 on the way down. */
  private way = 1;
  private missAt = -10;
  private happyAt = -10;
  private found = true;
  private lit = 0;
  private boatY = 0;
  private lean = 0;
  /** What stretch of the sea the colours show: from, to, as shares of the whole. */
  private span: [number, number] = [0, 1];
  private painted = [-1, -1];
  private bubbles = 0;

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { background: '#1f74b4' });
    const { scene, sun, fill, kit } = this;
    sun.position.set(-4, 9, 12);
    sun.color.set('#f4feff');
    fill.color.set('#cfeaff');
    fill.intensity = 0.7;
    this.shoal = new InstancedMesh(
      kit.shape('little fish', () => {
        const mesh = kit.bake('little fish', () => {
          const parts = new Group();
          const white = kit.mat('#ffffff');
          const tail = new Mesh(kit.cone, white);
          tail.scale.set(0.34, 0.5, 0.12);
          tail.rotation.z = -Math.PI / 2;
          tail.position.x = 0.62;
          parts.add(kit.blob(white, 0.6, 0.3, 0.16), tail);
          return parts;
        });
        return mesh.geometry.clone();
      }),
      new MeshBasicMaterial({ transparent: true, opacity: 0.4, toneMapped: false }),
      FISH,
    );
    this.shoal.frustumCulled = false;
    this.beam = new Mesh(
      strip(1),
      new MeshBasicMaterial({
        vertexColors: true,
        blending: AdditiveBlending,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: DoubleSide,
        toneMapped: false,
      }),
    );
    // Bright at the lamp, and nothing any more behind the animal.
    this.beam.geometry.setAttribute(
      'color',
      new Float32BufferAttribute([1, 0.9, 0.55, 1, 0.9, 0.55, 0, 0, 0, 0, 0, 0], 3),
    );
    for (const mesh of [this.water, this.above, this.foam, this.rays, this.beam])
      mesh.frustumCulled = false;
    scene.add(this.sky, this.water, this.rays, this.above, this.foam, this.shoal, this.beam);
    scene.add(this.boat.root, this.boat.arm, this.pointer, this.flag, this.air, this.fx);
  }

  protected override layout() {
    this.sized = true;
    if (!this.state) return;
    this.sync(this.state.frame, true);
  }

  setState(state: DiveState) {
    const last = this.state;
    this.state = state;
    if (this.sized) this.sync(state.frame, false, last?.frame);
  }

  // ---- Bringing the scene in line with the frame --------------------------------------------------

  private sync(frame: DiveFrame, settled: boolean, last?: DiveFrame) {
    const now = this.elapsed;
    const { turn, rope, marks, kind, stations } = frame;
    const key = JSON.stringify([
      turn,
      rope,
      kind,
      marks.length,
      stations.map((one) => one.at),
      this.state!.timed,
    ]);
    const first = this.turnKey === '';
    const newTurn = first || (!!last && last.turn !== turn);
    if (key !== this.turnKey || settled) {
      this.turnKey = key;
      this.arrive(frame, newTurn && !first && !this.calm ? last : undefined);
      this.misses.take(frame.misses);
      this.strokes.take(frame.strokes);
      if (newTurn) {
        this.turnAt = first ? -10 : now;
        this.happyAt = frame.mood === 'happy' ? now - 10 : -10;
        this.found = true;
        this.lit = frame.mood === 'happy' ? 1 : 0;
        this.missAt = -10;
      }
    }
    if (this.misses.take(frame.misses)) {
      this.missAt = now;
      this.nod.kick(3);
    }
    if (this.strokes.take(frame.strokes) && last && last.boat !== null && frame.boat !== null)
      this.jet(frame.boat > last.boat ? 1 : -1);
    if (frame.mood === 'happy' && last && last.mood !== 'happy' && last.turn === turn) {
      this.happyAt = now;
      this.found = false;
      this.missAt = -10;
    }
  }

  private arrive(frame: DiveFrame, before?: DiveFrame) {
    const { state, scene, kit } = this;
    const at = (this.at = layoutFor(this.width, this.height, state!.timed));
    aimFarCamera(
      this.camera,
      {
        width: at.width,
        height: at.height,
        scale: scaleOf(at),
        cx: at.width / 2,
        cy: at.height / 2,
      },
      { pitch: 0, distance: DISTANCE },
    );
    this.placeWater(at);
    if (this.gone) this.clear(this.gone);
    this.gone = undefined;
    if (this.stretch) {
      if (before) this.gone = this.stretch;
      else this.clear(this.stretch);
    }
    if (before) this.way = frame.rope.from >= before.rope.from ? 1 : -1;
    const root = new Group();
    const unit = this.long(at.unit);
    const rope = makeRope(
      kit,
      frame.marks.map((mark) => ({
        y: this.y(depthY(at, frame.rope, mark.at)),
        half: unit * [0.2, 0.32, 0.46][mark.size]!,
        named: mark.size === 2,
      })),
      {
        // It hangs from a buoy where the surface is in sight, and ends at a stone on the floor.
        top: this.y(frame.rope.from === 0 ? at.rope.top - at.unit * 0.3 : -at.height * 2),
        bottom: this.y(
          frame.rope.to === frame.sea ? at.rope.bottom + at.unit * 0.7 : at.height * 3,
        ),
        unit,
        buoy: frame.rope.from === 0,
        stone: frame.rope.to === frame.sea,
      },
    );
    rope.position.x = this.x(at.rope.x);
    root.add(rope);
    const stations = frame.stations.map(({ at: depth }) => {
      const station = makeStation(kit);
      station.root.scale.setScalar(unit * 1.15);
      station.root.position.set(this.x(at.rope.x), this.y(depthY(at, frame.rope, depth)), 0);
      root.add(station.root);
      return { at: depth, ...station };
    });
    if (frame.way) {
      const { x, from, to } = wayPlace(at, frame.rope, frame.way);
      const way = makeWay(kit, this.y(to) - this.y(from), unit);
      way.position.set(this.x(x), this.y(from), 0.2);
      root.add(way);
    }
    this.reef(root, frame, at);
    scene.add(root);
    this.stretch = { root, stations };

    // Who waits in the dark here, or is to be brought into order.
    if (this.animal) this.drop(this.animal);
    this.animal = undefined;
    if (!gathers(frame.kind) || frame.special) {
      this.animal = { ...makeAnimal(kit, frame.creature), id: frame.creature };
      scene.add(this.animal.root);
    }
    for (const { animal } of this.swims) this.drop(animal);
    this.swims = frame.swimmers.map((one, n) => {
      const animal = makeAnimal(kit, one.id);
      scene.add(animal.root);
      return { animal, ...swimmerPlace(at, frame.rope, frame.swimmers, n) };
    });
    if (!before) {
      this.boatY = boatPlace(at, frame).y;
      this.span = this.spanOf(frame);
    }
  }
  private clear({ root, stations }: Stretch) {
    root.removeFromParent();
    for (const { dome } of stations) (dome.material as MeshBasicMaterial).dispose();
    root.traverse((object) => {
      if (object instanceof InstancedMesh) object.dispose();
    });
  }
  private drop({ root, skin }: Animal) {
    root.removeFromParent();
    skin.dispose();
  }

  // Pixels of the box to units of the world, for something `z` units nearer than the rope.
  private long(px: number, z = 0): number {
    return (px / scaleOf(this.at!)) * ((DISTANCE - z) / DISTANCE);
  }
  private x(px: number, z = 0): number {
    return this.long(px - this.at!.width / 2, z);
  }
  private y(px: number, z = 0): number {
    return this.long(this.at!.height / 2 - px, z);
  }

  // ---- The water ------------------------------------------------------------------------------------

  private spanOf({ rope, sea }: DiveFrame): [number, number] {
    // The rope covers the picture, and the picture a little more.
    return [rope.from / sea, rope.to / sea];
  }

  private placeWater({ width, height }: Layout) {
    const position = this.water.geometry.getAttribute('position');
    for (let row = 0; row <= ROWS; row++)
      for (const side of [0, 1])
        position.setXYZ(
          row * 2 + side,
          this.x(side ? width * 4 : -width * 3, WATER),
          this.y(this.rowY(row, height), WATER),
          WATER,
        );
    position.needsUpdate = true;
    this.painted = [-1, -1];
  }
  /** One row above and one below; the others over the picture. */
  private rowY(row: number, height: number) {
    return row === 0 ? -height * 2 : row === ROWS ? height * 3 : ((row - 1) / (ROWS - 2)) * height;
  }
  private paintWater() {
    const [from, to] = this.span;
    if (Math.abs(this.painted[0]! - from) + Math.abs(this.painted[1]! - to) < 0.002) return;
    this.painted = [from, to];
    const colors: number[] = [];
    for (let row = 0; row <= ROWS; row++) {
      const share = clamp01((row - 1) / (ROWS - 2));
      this.tint.set(waterAt(from + (to - from) * share));
      for (let side = 0; side < 2; side++) colors.push(this.tint.r, this.tint.g, this.tint.b);
    }
    this.water.geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
    const sun = sunAt((from + to) / 2);
    this.sun.intensity = 1.5 + sun * 0.8;
    this.sky.intensity = 1.15 + sun * 0.6;
    this.sky.color.set('#8fb6ff').lerp(this.tint2.set('#e2f8ff'), sun);
    (this.rays.material as MeshBasicMaterial).opacity = 0.13 * sunAt(from * 1.4);
  }

  /** The surface with its waves, and the rays of the sun below it. */
  private surface(at: Layout, t: number) {
    const [from, to] = this.span;
    // As the colours change, the surface sinks into the picture or rises out of it.
    const gone = (from / Math.max(1e-6, to - from)) * (at.rope.bottom - at.rope.top) * 1.2;
    const y = at.rope.top - at.unit * 0.12 - gone;
    const seen = y > -at.height;
    this.above.visible = this.foam.visible = seen;
    const wide = at.width * 5;
    if (seen) {
      const top = this.y(-at.height * 2, SKY);
      const foam = this.long(4, SKY);
      const air = this.above.geometry.getAttribute('position');
      const edge = this.foam.geometry.getAttribute('position');
      for (let n = 0; n <= WAVES; n++) {
        const px = at.width / 2 + (n / WAVES - 0.5) * wide;
        const wave = Math.sin(px / 38 + t * 1.1) * 3 + Math.sin(px / 71 - t * 0.7) * 3.5;
        const x = this.x(px, SKY);
        const wy = this.y(y + wave, SKY);
        air.setXYZ(n * 2, x, top, SKY);
        air.setXYZ(n * 2 + 1, x, wy, SKY);
        edge.setXYZ(n * 2, x, wy + foam * 0.6, SKY + 0.1);
        edge.setXYZ(n * 2 + 1, x, wy - foam, SKY + 0.1);
      }
      air.needsUpdate = true;
      edge.needsUpdate = true;
    }
    const position = this.rays.geometry.getAttribute('position');
    for (let n = 0; n < RAYS; n++) {
      const px = at.width * (((n * 0.618) % 1) * 1.6 - 0.35);
      const sway = Math.sin(t * 0.35 + n * 2) * 14;
      const half = at.width * (0.03 + 0.03 * ((n * 0.37) % 1));
      const start = Math.max(y, -at.height * 0.4);
      const end = at.height + this.around.bottom + at.unit;
      const lean = (end - start) * 0.28;
      const z = WATER + 4;
      position.setXYZ(n * 4, this.x(px - half, z), this.y(start, z), z);
      position.setXYZ(n * 4 + 1, this.x(px + half, z), this.y(start, z), z);
      position.setXYZ(n * 4 + 2, this.x(px - half * 2 + lean + sway, z), this.y(end, z), z);
      position.setXYZ(n * 4 + 3, this.x(px + half * 2 + lean + sway, z), this.y(end, z), z);
    }
    position.needsUpdate = true;
    this.rays.visible = (this.rays.material as MeshBasicMaterial).opacity > 0.004;
  }

  /** The scene may go on past its box, up to the edges of the page. */
  private edge(side: number, { width }: Layout) {
    return side > 0 ? width + this.around.right : -this.around.left;
  }
  /** Rocks and weeds down both sides, and the floor where the sea ends. */
  private reef(root: Group, { rope, sea, turn }: DiveFrame, at: Layout) {
    const { kit, dummy, tint, tint2 } = this;
    const count = 46;
    const rocks = new InstancedMesh(kit.smallBall, kit.mat('#ffffff', { roughness: 1 }), count);
    const deep = (rope.from + rope.to) / 2 / sea;
    for (let n = 0; n < count; n++) {
      const side = n % 2 ? 1 : -1;
      const row = Math.floor(n / 2) / (count / 2);
      const py = (row * 2 - 0.5) * at.height;
      const size =
        Math.min(at.width, at.height) * (0.1 + 0.09 * Math.abs(Math.sin(n * 2.3 + turn)));
      const out = Math.sin(n * 1.7 + turn) * size * 0.35;
      const px = this.edge(side, at) + side * (size * 0.55 + out);
      dummy.position.set(this.x(px, REEF), this.y(py, REEF), REEF);
      dummy.rotation.set(n, n * 2, n * 0.7);
      dummy.scale.set(this.long(size, REEF), this.long(size * 1.15, REEF), this.long(size, REEF));
      dummy.updateMatrix();
      rocks.setMatrixAt(n, dummy.matrix);
      tint.set(waterAt(deep)).lerp(tint2.set(n % 3 ? '#5b4b86' : '#3f3a72'), 0.55);
      rocks.setColorAt(n, tint);
    }
    rocks.frustumCulled = false;
    root.add(rocks);
    // Corals and weeds on the rocks: bright near the top, glowing ones further down.
    const colors = ['#ff8fb0', '#ffb454', '#8fe0a0', '#c59bff'];
    const corals = new InstancedMesh(kit.smallBall, kit.mat('#ffffff', { roughness: 0.8 }), 40);
    for (let n = 0; n < 40; n++) {
      const side = n % 2 ? 1 : -1;
      const bush = Math.floor(n / 5);
      const px = this.edge(side, at) - side * at.unit * (0.1 - (n % 5) * 0.16);
      const py = at.height * (0.12 + bush * 0.115) - (n % 3) * at.unit * 0.3;
      dummy.position.set(this.x(px, REEF + 2), this.y(py, REEF + 2), REEF + 2);
      dummy.rotation.set(0, 0, side * (0.4 - (n % 5) * 0.2));
      const s = this.long(at.unit * 0.1, REEF + 2);
      dummy.scale.set(s, s * (3 + (n % 3)), s);
      dummy.updateMatrix();
      corals.setMatrixAt(n, dummy.matrix);
      corals.setColorAt(n, tint.set(colors[(bush + turn) % 4]!));
    }
    corals.frustumCulled = false;
    root.add(corals);
    if (rope.to < sea) return;
    const ground = new InstancedMesh(kit.smallBall, kit.mat('#7d6a9c', { roughness: 1 }), 22);
    for (let n = 0; n < 22; n++) {
      const px = at.width * (n / 7 - 1);
      const r = at.width * 0.16;
      const y = at.rope.bottom + at.unit * 0.95 + r * 0.42 + Math.sin(n * 2.1) * at.unit * 0.2;
      dummy.position.set(this.x(px, -2.5), this.y(y, -2.5), -2.5);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(this.long(r * 1.3, -2.5), this.long(r * 0.5, -2.5), 1.6);
      dummy.updateMatrix();
      ground.setMatrixAt(n, dummy.matrix);
    }
    ground.frustumCulled = false;
    const below = new Mesh(kit.plane, kit.mat('#7d6a9c', { roughness: 1 }));
    const level = at.rope.bottom + at.unit * 0.95 + at.width * 0.09;
    below.scale.set(this.long(at.width * 6, -2.6), this.long(at.height * 3, -2.6), 1);
    below.position.set(0, this.y(level + at.height * 1.5, -2.6), -2.6);
    root.add(ground, below);
  }

  // ---- Every frame -------------------------------------------------------------------------------------

  protected update(dt: number, t: number) {
    const { state, at, calm } = this;
    if (!state || !at) return;
    const { frame } = state;
    const goal = this.spanOf(frame);
    const since = t - this.turnAt;
    const come = calm ? 1 : smooth(since / SINK);
    this.span = [0, 1].map((n) => (calm ? goal[n]! : approach(this.span[n]!, goal[n]!, 5, dt))) as [
      number,
      number,
    ];
    this.paintWater();
    // The old stretch leaves and the new one comes: down below when we go deeper.
    const far = at.height * 1.5;
    const off = -(1 - come) * this.way * this.long(far);
    if (this.stretch) this.stretch.root.position.y = off;
    if (this.gone) {
      this.gone.root.position.y = off + this.way * this.long(far);
      if (come >= 1) {
        this.clear(this.gone);
        this.gone = undefined;
      }
    }
    this.surface(at, calm ? 0 : t);
    const happy = frame.mood === 'happy' ? t - this.happyAt : -1;
    this.sail(frame, at, dt, t, happy, come);
    this.meet(frame, at, dt, t, happy, come);
    this.order(frame, at, dt, t, off);
    this.visit(state, at, dt, t);
    this.drift(at, dt, t, come);
    if (!calm) this.air.step(dt);
    this.fx.update(dt);
  }

  /** The boat goes to its depth, bobs, and shows with its arm where on the rope it is. */
  private sail(frame: DiveFrame, at: Layout, dt: number, t: number, happy: number, come: number) {
    const { boat, pointer, flag, calm } = this;
    const { root, screw, captain, eyes, arm } = boat;
    const place = boatPlace(at, frame);
    const before = this.boatY;
    const rate = happy >= 0 ? 3.6 : frame.kind === 'pumps' ? 6 : 15;
    this.boatY = calm ? place.y : approach(this.boatY, place.y, rate, dt);
    const speed = dt > 0 ? (this.boatY - before) / dt / at.height : 0;
    this.lean = calm ? 0 : approach(this.lean, Math.max(-0.35, Math.min(0.35, speed * 0.5)), 7, dt);
    const bob = calm ? 0 : Math.sin(t * 1.7) * at.unit * 0.05;
    // The popped bubble rocks the boat like a wave, and that dies away.
    const rock = t - this.rockedAt;
    const waves = rock < 3 ? Math.sin(rock * 5) * 0.28 * Math.max(0, 1 - rock / 3) ** 2 : 0;
    const wobble = calm
      ? 0
      : shake(t, this.missAt, MISS_SECONDS, 0.12) + this.nod.step(dt) * 0.04 + waves;
    const scale = this.long(at.unit) * boatSize(frame);
    const x = this.x(place.x);
    const y = this.y(this.boatY + bob);
    root.position.set(x, y, 0.4);
    root.rotation.set(0, 0, -this.lean + wobble);
    root.scale.setScalar(scale);
    if (!calm) screw.rotation.x += dt * (4 + Math.abs(speed) * 60);
    // Okta looks where the boat is going, shakes her head after a slip, and hops when it is right.
    const no = t - this.missAt;
    const sad = !calm && no > 0 && no < MISS_SECONDS;
    captain.rotation.y = sad ? Math.sin(no * 15) * 0.5 * (1 - no / MISS_SECONDS) : 0;
    const joy = !calm && happy > DIVE ? Math.abs(Math.sin((happy - DIVE) * 6)) * 0.06 : 0;
    captain.position.y = -0.02 + Math.min(joy, 0.06);
    const blink = !calm && t % 4.3 < 0.13;
    eyes.scale.y = blink ? 0.15 : 1;
    eyes.position.y = blink ? 0.085 : 0;
    eyes.position.x = happy > 0 ? 0.02 : -0.012;
    // The arm. Its tip is exactly at the depth: it never bobs.
    const shows = frame.boat !== null;
    arm.visible = pointer.visible = shows;
    if (shows) {
      const tipX = this.x(at.rope.x + at.unit * 0.5);
      const tipY = this.y(this.boatY);
      pointer.position.set(tipX, tipY, 0.5);
      pointer.scale.setScalar(this.long(at.unit) * 0.95);
      const fromX = tipX + this.long(at.unit) * 0.45;
      const toX = x - scale * 0.95;
      arm.position.set(toX, y, 0.4);
      const [dx, dy] = [toX - fromX, y - tipY];
      arm.scale.set(Math.hypot(dx, dy), scale, scale);
      arm.rotation.z = Math.atan2(dy, dx);
    }
    // Where a rough guess was wanted.
    const { truth } = frame;
    const pop = truth === null ? 0 : calm ? 1 : clamp01((happy - DIVE * 0.4) / 0.4);
    flag.visible = pop > 0;
    if (truth !== null && pop > 0) {
      flag.position.set(this.x(at.rope.x), this.y(depthY(at, frame.rope, truth)), 0.7);
      flag.scale.setScalar(this.long(at.unit) * easeOutBack(pop));
    }
    for (const { at: depth, dome } of this.stretch?.stations ?? []) {
      const one = frame.stations.find((station) => station.at === depth);
      const lit = !!one?.lit && happy > DIVE * 0.8;
      const mat = dome.material as Mesh['material'] & { color: Color; emissive: Color };
      mat.color.set(lit ? '#ffe27a' : one?.wanted ? '#ff9dc1' : '#9fd8ea');
      mat.emissive.set(lit ? '#c98a1a' : '#000000');
    }
    // Bubbles from the screw, more of them when it goes fast.
    if (!calm && come > 0.5) {
      this.bubbles += dt * (1.2 + Math.abs(speed) * 26);
      while (this.bubbles > 1) {
        this.bubbles--;
        this.blow(x - scale * 1.25, y, 0.13 + Math.random() * 0.16);
      }
    }
  }

  /** The animal in the dark, and the light that finds it. */
  private meet(frame: DiveFrame, at: Layout, dt: number, t: number, happy: number, come: number) {
    const { animal, calm, fx, beam, boat } = this;
    const lamp = { x: boat.root.position.x, y: boat.root.position.y };
    const scale = boat.root.scale.x;
    const goal = happy >= (calm ? 0 : DIVE) ? 1 : 0;
    this.lit = calm ? goal : approach(this.lit, goal, 7, dt);
    const { lit } = this;
    fx.pin(0, lamp.x + scale * 1.28, lamp.y, 0.9, scale * (1.2 + lit), this.glow, 0.7);
    beam.visible = false;
    if (!animal) {
      for (let n = 1; n < 6; n++) fx.pin(n, 0, 0, 0, 0, this.glow, 0);
      if (happy >= DIVE && !this.found) this.celebrate(at, frame);
      return;
    }
    const alone = gathers(frame.kind);
    const place = alone ? at.creature : creaturePlace(at, frame);
    const travel = calm ? 1 : happy < 0 ? 0 : smooth(happy / DIVE);
    const px = at.creature.x + (place.x - at.creature.x) * travel;
    const py = at.creature.y + (place.y - at.creature.y) * travel;
    const { root, tail, skin, pulses } = animal;
    const size = this.long(at.unit) * (frame.special ? 1.62 : 1.28);
    const pop = calm ? 1 : 1 + Math.sin(clamp01((happy - DIVE) / REVEAL) * Math.PI) * 0.16;
    const shy = alone && happy < DIVE * (calm ? 0 : 1);
    root.visible = !shy;
    const x = this.x(px);
    const y = this.y(py) + (calm ? 0 : Math.sin(t * 1.3 + 1) * size * 0.06);
    root.position.set(x, y, 0);
    const breath = pulses && !calm ? Math.sin(t * 3) * 0.05 : 0;
    root.scale.set(size * pop * (1 + breath), size * pop * (1 - breath), size * pop);
    root.rotation.set(0, calm ? 0 : Math.sin(t * 0.7) * 0.16, calm ? 0 : Math.sin(t * 1.1) * 0.05);
    if (tail) tail.rotation.y = calm ? 0 : Math.sin(t * (4 + lit * 3)) * 0.5;
    skin.color.copy(this.dark).lerp(this.day, lit);
    skin.emissive.copy(this.dark).multiplyScalar(0.5 * (1 - lit));
    // Two eyes in the dark, that blink now and then.
    const open = !calm && t % 3.7 < 0.14 ? 0 : 1;
    const eyes = (1 - lit) * come * open * (shy ? 0 : 1);
    for (const n of [0, 1])
      fx.pin(
        1 + n,
        x - size * (0.52 - n * 0.3),
        y + size * 0.12,
        1.2,
        size * 0.34,
        this.eyes,
        eyes,
      );
    fx.pin(3, x, y, -1, size * 4.4, this.glow, lit * 0.42);
    fx.pin(4, x, y, -1.2, size * 3, this.eyes, (1 - lit) * 0.1 * come);
    fx.pin(5, 0, 0, 0, 0, this.glow, 0);
    if (lit > 0.01 && !alone) {
      beam.visible = true;
      (beam.material as MeshBasicMaterial).opacity = 0.45 * lit;
      const position = beam.geometry.getAttribute('position');
      const fromX = lamp.x + scale * 1.28;
      position.setXYZ(0, fromX, lamp.y + scale * 0.1, -0.6);
      position.setXYZ(1, fromX, lamp.y - scale * 0.2, -0.6);
      position.setXYZ(2, x + size * 2.6, y + size * 2.1 * lit, -0.6);
      position.setXYZ(3, x + size * 2.6, y - size * 2.1 * lit, -0.6);
      position.needsUpdate = true;
    }
    if (happy >= DIVE && !this.found) this.celebrate(at, frame);
  }

  /** The animals that look for their place on the rope. */
  private order(frame: DiveFrame, at: Layout, dt: number, t: number, off: number) {
    const { calm, swims } = this;
    swims.forEach((swim, n) => {
      const one = frame.swimmers[n];
      if (!one) return;
      const goal = swimmerPlace(at, frame.rope, frame.swimmers, n);
      const [fromX, fromY] = [swim.x, swim.y];
      swim.x = calm ? goal.x : approach(swim.x, goal.x, 4, dt);
      swim.y = calm ? goal.y : approach(swim.y, goal.y, 4, dt);
      const fast = Math.hypot(swim.x - fromX, swim.y - fromY) / Math.max(1e-3, dt) / at.width;
      const { root, tail, skin, pulses } = swim.animal;
      const size = this.long(at.unit) * 0.86;
      const bob = calm ? 0 : Math.sin(t * 1.4 + n * 2) * size * 0.05;
      const breath = pulses && !calm ? Math.sin(t * 3 + n) * 0.05 : 0;
      root.position.set(this.x(swim.x), this.y(swim.y) + bob + off, 0.6 + n * 0.05);
      root.scale.set(size * (1 + breath), size * (1 - breath), size);
      root.rotation.y = calm ? 0 : Math.sin(t * 0.8 + n) * 0.18;
      if (tail) tail.rotation.y = calm ? 0 : Math.sin(t * (4 + fast * 12) + n) * 0.5;
      skin.color.setScalar(1);
    });
  }

  /** The whale brings the time: she comes nearer, and when the bubble pops the boat rocks. */
  private visit({ frame, whale, popped }: DiveState, at: Layout, dt: number, t: number) {
    const { calm } = this;
    const goal = whale ?? WHALE_AWAY;
    // The next dive begins while she is still on her way out: then she comes back from there.
    const home = whale === null;
    this.come = calm ? goal : approach(this.come, goal, home ? 2.2 : 3, dt);
    if (home && this.come < WHALE_AWAY + 0.03) this.come = WHALE_AWAY;
    this.after = calm ? (popped ? 1 : 0) : approach(this.after, popped ? 1 : 0, 2.5, dt);
    const { x, y } = boatPlace(at, frame);
    const place = whalePlace(at, { x, y: calm ? y : this.boatY }, this.come, this.after);
    const pops = this.whale.update(
      {
        place: {
          ...place,
          x: this.x(place.x, WHALE_Z),
          y: this.y(place.y, WHALE_Z),
          long: this.long(place.long, WHALE_Z),
          bubble: this.long(place.bubble, WHALE_Z),
        },
        popped,
        home,
        water: this.tint.set(waterAt((this.span[0] + this.span[1]) / 2)),
      },
      dt,
      t,
      calm,
    );
    if (!pops || calm) return;
    this.rockedAt = t;
    const { x: px, y: py } = this.whale.tip;
    const r = this.long(place.bubble);
    for (let n = 0; n < 26; n++) {
      const angle = (n / 26) * Math.PI * 2;
      const push = 1.5 + Math.random() * 2;
      const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
      this.blow(px + cos * r, py + sin * r, r * 0.45, 0.8, cos * push, sin * push);
    }
  }

  private drift(at: Layout, dt: number, t: number, come: number) {
    const { calm, shoal, dummy, fx } = this;
    const deep = (this.span[0] + this.span[1]) / 2;
    // A shoal crosses far away.
    const across = at.width * 2.4;
    for (let n = 0; n < FISH; n++) {
      const px =
        at.width * 1.7 - (((calm ? 9 : t) * 26 + (n % 8) * 42 + (n > 7 ? 700 : 0)) % across);
      const py =
        at.height * (n > 7 ? 0.72 : 0.3) +
        Math.sin(n * 2.4) * at.unit * 1.1 +
        (calm ? 0 : Math.sin(t * 1.2 + n) * 5);
      const z = REEF - 5;
      dummy.position.set(this.x(px, z), this.y(py, z), z);
      dummy.rotation.set(0, calm ? 0 : Math.sin(t * 7 + n) * 0.3, 0);
      dummy.scale.setScalar(this.long(at.unit * (0.2 + (n % 3) * 0.05), z));
      dummy.updateMatrix();
      shoal.setMatrixAt(n, dummy.matrix);
    }
    shoal.instanceMatrix.needsUpdate = true;
    (shoal.material as MeshBasicMaterial).opacity = 0.42 - deep * 0.2;
    // Little lights in the deep.
    for (let n = 0; n < MOTES; n++) {
      const px = at.width * (((n * 0.618) % 1) * 1.8 - 0.4);
      const py = at.height * (((n * 0.377 + (calm ? 0 : t * 0.008)) % 1) * 1.3 - 0.15);
      const beat = calm ? 0.8 : 0.55 + 0.45 * Math.sin(t * (0.9 + (n % 5) * 0.25) + n);
      const alpha = clamp01(deep * 1.8 - 0.2) * beat * 0.8;
      const z = REEF + 3;
      const size = this.long(at.unit * (0.16 + (n % 4) * 0.06), z);
      fx.pin(6 + n, this.x(px, z), this.y(py, z), z, size, this.mote, alpha);
    }
    if (calm) return;
    // The water rushes by while it goes down.
    const rush = come < 1 ? 60 : 1.6;
    if (Math.random() < rush * dt) {
      const px = at.width * (Math.random() * 1.4 - 0.2);
      const z = Math.random() * 3 - 2;
      this.blow(this.x(px, z), this.y(at.height * (come < 1 ? Math.random() : 1.05), z), 0.2, z);
    }
  }

  private blow(x: number, y: number, size: number, z = 0.2, vx = 0, vy = 0) {
    this.air.blow(x, y, z, size / 2, vx, vy);
  }
  /** A stroke of a pump: water shoots out of the boat the other way. */
  private jet(down: number) {
    if (this.calm) return;
    const { x, y } = this.boat.root.position;
    const s = this.boat.root.scale.x;
    for (let n = 0; n < 9; n++)
      this.blow(
        x + (Math.random() - 0.5) * s * 1.4,
        y + down * s * 0.5,
        0.24,
        0.8,
        (Math.random() - 0.5) * 0.8,
        down * (1.5 + Math.random() * 1.8),
      );
  }

  /** The light has found somebody. */
  private celebrate(at: Layout, frame: DiveFrame) {
    this.found = true;
    if (this.calm) return;
    const burst = (x: number, y: number, count: number, speed: number) => {
      const spec = this.fx.spec.reset();
      spec.life = 1.2;
      spec.size = 0.42;
      for (let n = 0; n < count; n++) {
        spec.shape = n % 3 ? ParticleShape.Sparkle : ParticleShape.Star;
        spec.color.copy(n % 2 ? this.glow : this.mote);
        const angle = (n / count) * Math.PI * 2;
        const v = speed * (0.6 + Math.random() * 0.7);
        this.fx.emit(x, y, 1.6, Math.cos(angle) * v, Math.sin(angle) * v + 0.4, 0);
      }
    };
    if (this.animal) {
      const { x, y } = this.animal.root.position;
      burst(x, y, frame.special ? 44 : 24, frame.special ? 3.4 : 2.5);
    }
    for (const { x, y } of this.swims) burst(this.x(x), this.y(y), 9, 1.6);
    if (this.swims.length === 0 && !this.animal) burst(0, this.y(at.height / 2), 20, 2);
  }

  override dispose() {
    for (const one of [this.stretch, this.gone]) if (one) this.clear(one);
    if (this.animal) this.drop(this.animal);
    for (const { animal } of this.swims) this.drop(animal);
    for (const mesh of [this.water, this.above, this.foam, this.rays, this.beam]) {
      mesh.geometry.dispose();
      (mesh.material as MeshBasicMaterial).dispose();
    }
    (this.shoal.material as MeshBasicMaterial).dispose();
    this.shoal.dispose();
    this.air.dispose();
    this.whale.dispose();
    super.dispose();
    this.kit.dispose();
  }
}
