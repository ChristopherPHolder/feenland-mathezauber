import {
  Color,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  PointLight,
  ShapeGeometry,
  Vector3,
} from 'three';
import { aimFarCamera } from '../../shared/three/far-camera';
import { clamp01, easeOut, easeOutBack, EventCounter, smooth } from '../../shared/three/motion';
import { ParticleShape, ParticleSystem } from '../../shared/three/particles';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { followGone } from '../../shared/three/time-gone';
import { Kit } from '../../shared/three/toy-kit';
import { HIC, LID, type Lying, type RobotsFrame, WAKES } from './robots-frame';
import { centerOf, type RobotLayout, robotLayout, trackInset } from './robots-layout';
import { LAMP, MORNING, PART_COLORS, type Spark, WALL } from './robots-looks';
import {
  BEAM,
  makeBench,
  makeClock,
  makeHole,
  makeLamp,
  makeLid,
  makePart,
  makeShelf,
  makeTools,
  RobotModel,
  shapeOf,
} from './robots-models';
import { dayOf, faceOf, shakesOf, stripeOf, TALL, windowOf } from './robots-morning';
import { extentOf, type Part, poseCells } from './robots-parts';
import { Sunrise } from './robots-sunrise';

export interface RobotsState {
  readonly frame: RobotsFrame;
  readonly timed: boolean;
}

const NEVER = -100;
const DISTANCE = 60;
/** Pixels for one unit. */
const SCALE = 50;
const QUARTER = Math.PI / 2;
/** A new robot rolls in from the right. */
const ROLLS = 0.7;
/** The alarm clock rings this long. */
const RINGS = 1.9;
/** How far the left arm comes up to hold a hand before the eyes. */
const SHADES = 3.55;

interface Actor {
  readonly part: Part;
  readonly mesh: Mesh;
  /** In the belly, or on its way out of it. */
  lying: Lying | null;
  putAt: number;
  outAt: number;
}

/**
 * The Sleepy Robots: a workshop at night. The robot sleeps on the bench with its belly open. Parts
 * click into place, the lamp shines on a square, a hiccup throws a part out again. When the belly is
 * full the glass lid shuts, the eyes open, and the robot does what it is good at.
 */
export class RobotsWorld extends Stage implements StateWorld<RobotsState> {
  private readonly kit = new Kit();
  private readonly fx = new ParticleSystem({ capacity: 220 });
  /** Everything round the middle of the belly, one unit a square. */
  private readonly stand = new Group();
  /** By the number of the part; a part that never went in leaves its place empty. */
  private readonly actors: (Actor | undefined)[] = [];
  private readonly parts = new Group();
  private readonly glass = new MeshBasicMaterial({
    color: '#dff6ff',
    transparent: true,
    opacity: 0.16,
    toneMapped: false,
  });
  private readonly glow = new MeshBasicMaterial({
    color: LAMP,
    transparent: true,
    toneMapped: false,
  });
  private readonly shade = new MeshBasicMaterial({
    color: '#ffffff',
    transparent: true,
    opacity: 0.4,
    toneMapped: false,
  });
  private readonly mark = new Mesh(undefined, this.glow);
  private readonly ghost = new Mesh(undefined, this.shade);
  private readonly bench = makeBench(this.kit);
  private readonly tools = makeTools(this.kit);
  private readonly shelf = makeShelf(this.kit);
  private readonly lamp = makeLamp(this.kit);
  private readonly clock = makeClock(this.kit);
  private readonly sunrise = new Sunrise(this.kit);
  /** The sun on the sleeping face. */
  private readonly warm = new PointLight('#ffd98a', 0, 0, 1.2);
  private readonly wall = new Color(WALL.base);
  private readonly night = new Color(WALL.base);
  private readonly morning = new Color(MORNING);
  /** How much of the time has gone, and with it the night. */
  private gone = 0;
  private readonly snores: readonly Mesh[];
  private robot?: RobotModel;
  private hole?: Mesh;
  private lid?: Group;
  private friends: { readonly model: RobotModel; readonly side: number }[] = [];
  private state?: RobotsState;
  private at?: RobotLayout;
  private sized = false;
  private game = Number.NaN;
  private bornAt = NEVER;
  private readonly hiccups = new EventCounter();
  private hicAt = NEVER;
  private wokeAt = NEVER;
  private partyAt = NEVER;
  private clicked = NEVER;
  private clockAt = 0;
  private readonly v = new Vector3();

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { background: WALL.base, toneMapping: 'neutral' });
    const { scene, sun, fill, kit } = this;
    sun.position.set(-6, 10, 13);
    sun.intensity = 2;
    sun.color.set('#fff0d0');
    fill.intensity = 0.75;
    this.snores = [0, 1, 2].map(() => {
      const mesh = new Mesh(
        kit.plane,
        kit.label('z', 'z', { ink: '#ffffff', width: 96, height: 96 }),
      );
      this.stand.add(mesh);
      return mesh;
    });
    this.parts.add(this.mark, this.ghost);
    this.stand.add(this.parts);
    scene.add(new HemisphereLight('#fff6e4', '#5a4a80', 1.5), this.bench, this.tools, this.shelf);
    scene.background = this.wall;
    scene.add(this.lamp.root, this.clock.root, this.stand, this.fx, this.sunrise, this.warm);
  }

  protected override layout() {
    this.sized = true;
    if (!this.state) return;
    this.build(this.state);
    this.sync(this.state.frame);
  }
  setState(state: RobotsState) {
    const before = this.state;
    this.state = state;
    if (!this.sized) return;
    if (!before || before.timed !== state.timed || before.frame.game !== state.frame.game)
      this.build(state);
    this.sync(state.frame);
  }

  // ---- Building -------------------------------------------------------------------------------------------

  /** The same without a depth, for whatever takes only `x` and `y` from it at once. */
  private readonly flatWorld = (x: number, y: number) => this.toWorld(x, y, 0, this.v);
  private toWorld(x: number, y: number, z: number, into: Vector3) {
    return into.set((x - this.width / 2) / SCALE, (this.height / 2 - y) / SCALE, z);
  }

  private build({ frame, timed }: RobotsState) {
    const { width, height, kit } = this;
    aimFarCamera(
      this.camera,
      { width, height, scale: SCALE, cx: width / 2, cy: height / 2 },
      { pitch: 0, distance: DISTANCE },
    );
    const at = (this.at = robotLayout(width, height, frame.belly, { timed }));
    const size = at.cell / SCALE;
    this.stand.scale.setScalar(size);
    for (const old of [this.robot?.root, this.hole, this.lid]) old?.removeFromParent();
    const { belly } = frame;
    this.robot = new RobotModel(kit, frame.robot, belly.width, belly.height, at.head);
    this.hole = makeHole(kit, belly);
    this.lid = makeLid(kit, belly.cells, this.robot.look, this.glass);
    const corner = [-belly.width / 2, belly.height / 2] as const;
    this.hole.position.set(...corner, 0);
    this.lid.position.set(...corner, 0.5);
    this.parts.position.set(...corner, 0);
    this.stand.add(this.robot.root, this.hole, this.lid);
    this.friends.forEach(({ model }) => model.root.removeFromParent());
    this.friends = [];

    // The room: the bench under the feet, tools and jars left and right, the lamp above.
    const side = Math.max(size * 0.72, 0.62);
    const { left, right } = this.around;
    this.toWorld((width + right - left) / 2, at.floor, -1.5, this.bench.position);
    this.bench.scale.set((width + left + right + 80) / SCALE / 10, 1.2, 1);
    const reach = width / 2 / SCALE;
    const wall = Math.max(reach * 0.72, (belly.width / 2 + 2.3) * size);
    const high = this.toWorld(0, at.top + belly.height * at.cell * 0.12, 0, this.v).y;
    const pane = windowOf(at, belly);
    this.sunrise.hang(pane, 1 / SCALE, this.flatWorld);
    const face = faceOf(at, belly);
    this.toWorld(face.x, face.y, 2.2 * size, this.warm.position);
    this.warm.position.x -= 1.1 * size;
    this.warm.distance = 4.2 * size;
    // The tools hang below the window.
    const under = this.toWorld(0, pane.y + pane.size * (TALL / 2 + 0.14), 0, this.v).y;
    const half = side * 1.15 * 1.25;
    this.tools.position.set(-wall, Math.min(high, under - half), -4);
    this.shelf.position.set(wall, high, -4);
    this.tools.scale.setScalar(side * 1.15);
    this.shelf.scale.setScalar(side * 1.15);
    this.lamp.root.position.set(
      reach * 0.42,
      height / 2 / SCALE - (timed ? trackInset(height) / SCALE : 0) - side * 0.7,
      -3,
    );
    this.lamp.root.scale.setScalar(side * 0.9);
    const clock = Math.min(side * 0.62, 0.8);
    this.clock.root.scale.setScalar(clock);
    this.clock.root.position.set(
      -Math.min(reach - clock * 1.05, (belly.width / 2 + 2.6) * size),
      Math.max(this.bench.position.y, -height / 2 / SCALE) + clock * 0.98,
      1.5,
    );
    this.clockAt = this.clock.root.position.y;
    // Not behind the clock.
    this.tools.visible = this.tools.position.y - half > this.clockAt;
  }

  private place(actor: Actor, { part, pose, at: [x, y] }: Lying) {
    const { width, height } = extentOf(poseCells(part, pose));
    actor.mesh.position.set(x + width / 2, -y - height / 2, 0);
    actor.mesh.scale.set(pose.mirror ? -1 : 1, 1, 1);
    actor.mesh.rotation.set(0, 0, (pose.mirror ? 1 : -1) * pose.turn * QUARTER);
  }

  private sync(frame: RobotsFrame) {
    const now = this.elapsed;
    const fresh = frame.game !== this.game;
    if (fresh) {
      this.game = frame.game;
      this.bornAt = now;
      this.wokeAt = this.partyAt = this.hicAt = NEVER;
      this.hiccups.take(frame.hiccups);
      for (const actor of this.actors) actor?.mesh.removeFromParent();
      this.actors.length = 0;
    }
    if (this.hiccups.take(frame.hiccups)) this.hicAt = now;
    for (const lying of frame.lying) {
      let actor = this.actors[lying.piece];
      if (!actor) {
        const mesh = makePart(this.kit, lying.part, lying.rusty);
        actor = { part: lying.part, mesh, lying: null, putAt: NEVER, outAt: NEVER };
        this.actors[lying.piece] = actor;
        this.parts.add(mesh);
      }
      const moved = !actor.lying || actor.lying.at !== lying.at || actor.lying.pose !== lying.pose;
      if (moved) {
        actor.putAt = fresh ? NEVER : now;
        this.clicked = now;
        this.place(actor, lying);
        if (!fresh && !this.calm) this.sparkle(actor);
      }
      actor.lying = lying;
    }
    this.actors.forEach((actor, piece) => {
      if (!actor?.lying || frame.lying.some((one) => one.piece === piece)) return;
      actor.lying = null;
      // The child takes it out: it is in the hand at once. A hiccup throws it.
      actor.outAt = this.hicAt === now ? now : NEVER;
    });
    const awake = frame.mood !== 'sleep';
    if (awake && this.wokeAt === NEVER) this.wokeAt = now;
    if (frame.mood === 'party' && this.partyAt === NEVER) {
      this.partyAt = now;
      this.invite(frame);
    }
    this.outline(this.ghost, frame.preview ?? frame.hint);
    this.shade.color.set(
      frame.preview ? '#ffffff' : frame.hint ? PART_COLORS[frame.hint.part] : '#ffffff',
    );
    this.mark.visible = !!frame.corner;
    if (frame.corner) {
      const [x, y] = frame.corner;
      this.mark.geometry = this.flat('square', [[0, 0]], 0.08);
      this.mark.position.set(x, -y, 0.06);
    }
  }
  private flat(key: string, cells: readonly (readonly [number, number])[], inset: number) {
    return this.kit.shape(`flat ${key}`, () => new ShapeGeometry(shapeOf(cells, inset, 0.18), 4));
  }
  private outline(mesh: Mesh, lying: Lying | null) {
    mesh.visible = !!lying;
    if (!lying) return;
    const { part, pose, at } = lying;
    const turn = ((pose.turn % 4) + 4) % 4;
    mesh.geometry = this.flat(`${part} ${turn} ${pose.mirror}`, poseCells(part, pose), 0.07);
    mesh.position.set(at[0], -at[1], 0.07);
  }
  /** The others of the round come along, if there is room beside the big one. */
  private invite({ friends, belly }: RobotsFrame) {
    const { at } = this;
    if (!at) return;
    const free = this.width / 2 / at.cell - belly.width / 2 - 1.3;
    if (free < 1.6) return;
    const size = Math.min(0.72, free / 4.2);
    friends.slice(0, 2).forEach((robot, n) => {
      const model = new RobotModel(this.kit, robot, 2, 2);
      const side = n ? 1 : -1;
      model.wake(true);
      model.root.scale.setScalar(size);
      this.stand.add(model.root);
      this.friends.push({ model, side });
    });
  }

  // ---- Every frame ----------------------------------------------------------------------------------------

  protected update(dt: number, t: number) {
    const { state, robot, at } = this;
    if (!state || !robot || !at) return;
    const { frame } = state;
    this.roll(frame, at, t);
    for (const actor of this.actors) if (actor) this.act(actor, frame, t);
    this.dawn(frame, at, dt);
    this.lights(t);
    this.live(robot, frame, dt, t);
    this.shut(t);
    this.sleep(frame, robot, t);
    this.time(frame, t);
    this.fx.update(dt);
  }

  private roll({ belly }: RobotsFrame, at: RobotLayout, t: number) {
    const { x, y } = centerOf(at, belly);
    this.toWorld(x, y, 0, this.stand.position);
    this.stand.rotation.set(0, 0, 0);
    if (this.calm) return;
    const way = easeOut((t - this.bornAt) / ROLLS);
    this.stand.position.x += (1 - way) * (this.width / SCALE);
    // The whole robot gives a little when a part clicks in.
    const click = t - this.clicked;
    if (click > 0 && click < 0.25)
      this.stand.position.y -= Math.sin((click / 0.25) * Math.PI) * 0.04;
  }

  private act(actor: Actor, frame: RobotsFrame, t: number) {
    const { mesh, lying } = actor;
    const { calm } = this;
    if (!lying) {
      const gone = (t - actor.outAt) / HIC;
      mesh.visible = !calm && gone >= 0 && gone < 1;
      if (!mesh.visible) return;
      // Up, over, and down onto the table.
      mesh.position.y += (0.16 - gone * 0.42) * 1.1;
      mesh.position.z = 2.2;
      mesh.rotation.z += 0.16;
      return;
    }
    mesh.visible = true;
    const since = t - actor.putAt;
    const drop = calm ? 1 : clamp01(since / 0.2);
    mesh.position.z = (1 - easeOut(drop)) * 1.2;
    const big = 1 + (1 - easeOut(drop)) * 0.18;
    const mirror = lying.pose.mirror ? -1 : 1;
    let beat = 1;
    if (frame.mood !== 'sleep' && !calm && t - this.wokeAt > LID)
      beat = 1 + Math.max(0, Math.sin(t * 9 + lying.piece * 1.7)) * 0.045;
    mesh.scale.set(mirror * big * beat, big * beat, big);
    // The one that is in the way shakes its head.
    const wrong = frame.wrong === lying.piece;
    const straight = (lying.pose.mirror ? 1 : -1) * lying.pose.turn * QUARTER;
    mesh.rotation.z = straight + (wrong && !calm ? Math.sin(t * 16) * 0.06 : 0);
    if (wrong) mesh.position.z = 0.25;
  }

  /** The night goes by with the time: the sun rises, and its light comes down to the robot. */
  private dawn(frame: RobotsFrame, at: RobotLayout, dt: number) {
    this.gone = followGone(this.gone, frame.near ?? 0, dt, this.calm);
    const { gone, wall, night, morning, warm, lamp } = this;
    const day = dayOf(gone);
    wall.copy(night).lerp(morning, day * 0.8);
    lamp.beam.material.opacity = BEAM * (1 - day * 0.85);
    this.sunrise.show(gone, stripeOf(at, frame.belly, gone), 1 / SCALE, this.flatWorld);
    warm.intensity = smooth((gone - 0.72) / 0.28) * 9 * (at.cell / SCALE) ** 1.2;
  }

  private lights(t: number) {
    const { calm } = this;
    this.glow.opacity = calm ? 0.8 : 0.74 + Math.sin(t * 4.5) * 0.24;
    const low = this.state?.frame.preview ? 0.4 : 0.66;
    this.shade.opacity = calm ? low : low + Math.sin(t * 5) * 0.14;
    this.lamp.root.rotation.z = calm ? 0 : Math.sin(t * 0.7) * 0.02;
  }

  /** Awake: it does what it is good at. */
  private live(robot: RobotModel, frame: RobotsFrame, dt: number, t: number) {
    const { calm } = this;
    const since = t - this.wokeAt - LID;
    const awake = frame.mood !== 'sleep' && (calm || since > 0);
    robot.wake(awake);
    robot.root.position.set(0, 0, 0);
    robot.head.rotation.z = robot.head.position.x = 0;
    const neck = -robot.figure.head.y;
    robot.head.position.y = neck;
    const [left, right] = robot.arms;
    if (!awake) {
      // The sun is on its face: it turns away, holds a hand before its eyes and sleeps on.
      const late = this.hicAt === NEVER ? 0 : calm ? 1 : easeOut((t - this.hicAt - 0.6) / 0.7);
      const shades = late * this.gone ** 6;
      left.rotation.z = -SHADES * shades;
      right.rotation.z = 0;
      robot.head.rotation.z = -0.13 * shades;
      if (calm) return;
      robot.head.rotation.z += Math.sin(t * 0.9) * 0.05 - 0.05;
      robot.head.position.y = neck + Math.sin(t * 1.8) * 0.025;
      const hic = t - this.hicAt;
      if (hic < 0.5) {
        const jump = Math.sin((hic / 0.5) * Math.PI);
        robot.head.position.y += jump * 0.4;
        left.rotation.z -= jump * 0.8;
        right.rotation.z = jump * 0.8;
      }
      return;
    }
    const up = calm ? 1 : easeOutBack(clamp01(since / (WAKES - LID)));
    const wave = calm ? 0 : Math.sin(t * 9) * 0.22;
    left.rotation.z = -up * (2.05 + wave);
    right.rotation.z = up * (2.05 - wave);
    robot.gaze(calm ? 0 : Math.sin(t * 1.7) * 0.8, 0.1);
    if (calm) return;
    const { act, spark } = robot.look;
    this.stand.position.y += this.dance(act, since) * (this.at!.cell / SCALE);
    if (act === 'sway') this.stand.rotation.z = Math.sin(since * 5) * 0.06;
    if (act === 'nod') robot.head.rotation.z = Math.sin(since * 6) * 0.14;
    if (act === 'spin') this.stand.rotation.y = smooth((since - 0.5) / 1.4) * Math.PI * 2;
    if (Math.floor(t * 11) !== Math.floor((t - dt) * 11)) this.show(spark, t);
    const size = this.at!.cell / SCALE;
    for (const { model, side } of this.friends) {
      const come = easeOut((t - this.partyAt) / 0.8);
      const far = this.width / SCALE / size;
      const { belly } = frame;
      const home = belly.width / 2 + 1.3 + (far / 2 - belly.width / 2 - 1.3) * 0.46;
      const small = model.root.scale.y;
      const floor = -belly.height / 2 + (1 + 0.42) * small - 0.42;
      const hop = Math.abs(Math.sin(t * 5 + side)) * 0.24;
      model.root.position.set(side * (home + (1 - come) * far * 0.6), floor + hop, 0.6);
      model.arms[0].rotation.z = -2.05 - Math.sin(t * 9 + side) * 0.25;
      model.arms[1].rotation.z = 2.05 + Math.sin(t * 9 + side) * 0.25;
    }
  }
  private dance(act: string, since: number): number {
    if (act === 'hop') return Math.abs(Math.sin(since * 5)) * 0.42;
    if (act === 'fly') return smooth(since / 1.2) * 0.7 + Math.sin(since * 3) * 0.12;
    if (act === 'nod' || act === 'sway') return Math.abs(Math.sin(since * 5)) * 0.08;
    return 0;
  }

  /** The glass lid swings shut. */
  private shut(t: number) {
    const lid = this.lid!;
    const way = (t - this.wokeAt) / LID;
    lid.visible = this.wokeAt !== NEVER && way >= 0;
    if (!lid.visible) return;
    const shut = this.calm ? 1 : easeOutBack(clamp01(way));
    lid.rotation.y = (1 - shut) * -1.9;
  }

  private sleep(frame: RobotsFrame, robot: RobotModel, t: number) {
    const { x, y } = robot.figure.head;
    this.snores.forEach((mesh, n) => {
      const way = this.calm ? 0.25 + n * 0.25 : (t * 0.32 + n / 3) % 1;
      mesh.visible = frame.mood === 'sleep';
      const size = 0.3 + way * 0.42;
      mesh.scale.setScalar(size * Math.min(1, (1 - way) * 5, way * 8));
      mesh.position.set(
        x + 0.95 + way * 0.9 + Math.sin(way * 7) * 0.12,
        -y + this.at!.head * 1.1 + way * 1.1,
        1.2,
      );
    });
  }

  private time({ near }: RobotsFrame, t: number) {
    const { clock, calm } = this;
    clock.root.visible = this.state!.timed;
    if (!clock.root.visible) return;
    const way = near ?? 0;
    clock.hand.rotation.z = -way * Math.PI * 2;
    if (calm) {
      clock.root.rotation.z = 0;
      return;
    }
    // It trembles more and more, in little fits; then it rings, and is quiet.
    const since = t - this.hicAt;
    const fit = Math.max(0, Math.sin(t * 2.6)) ** 0.5;
    const shakes =
      since < RINGS ? 1 - (since / RINGS) ** 3 : way < 1 ? shakesOf(this.gone) * 0.6 * fit : 0;
    clock.root.rotation.z = Math.sin(t * 42) * 0.17 * shakes;
    clock.root.position.y = this.clockAt + Math.abs(Math.sin(t * 21)) * 0.1 * shakes;
  }

  // ---- Sparks -----------------------------------------------------------------------------------------------

  private sparkle({ mesh, part }: Actor) {
    const spec = this.fx.spec.reset();
    spec.shape = ParticleShape.Sparkle;
    spec.life = 0.5;
    spec.size = (0.36 * this.at!.cell) / SCALE;
    spec.cover = 0.2;
    this.parts.localToWorld(this.v.copy(mesh.position));
    const { x, y } = this.v;
    for (let n = 0; n < 9; n++) {
      const a = (n / 9) * Math.PI * 2;
      spec.color.set(n % 2 ? '#fff6c8' : PART_COLORS[part]);
      this.fx.emit(x, y, 2, Math.cos(a) * 2.2, Math.sin(a) * 2.2, 0);
    }
  }
  private show(spark: Spark, t: number) {
    const { at, robot } = this;
    if (!at || !robot) return;
    const size = at.cell / SCALE;
    const spec = this.fx.spec.reset();
    const side = Math.sin(t * 37);
    const { x, y } = this.stand.position;
    const top = y + (-robot.figure.head.y + 1.5 * at.head) * size;
    spec.life = 1.4;
    spec.size = size * 0.55;
    spec.cover = 0.9;
    switch (spark) {
      case 'note':
        spec.shape = ParticleShape.Note;
        spec.color.set(['#ffffff', '#ffe680', '#ffb3d6'][Math.floor(t * 11) % 3]!);
        this.fx.emit(x + side * size * 1.4, top, 2, side * 1.2, 1.4, 0);
        break;
      case 'bubble':
        spec.shape = ParticleShape.Disc;
        spec.alpha = 0.55;
        spec.life = 2.2;
        spec.size = size * (0.4 + Math.abs(side) * 0.5);
        spec.color.set('#e4f8ff');
        this.fx.emit(x, top, 2, side * 1.6, 0.9, 0);
        break;
      case 'star':
        spec.shape = ParticleShape.Star;
        spec.color.set('#ffe680');
        spec.fall = 3;
        this.fx.emit(x + side * size * 2, top - size, 2, side * 2.4, 2.6, 0);
        break;
      case 'drop':
        spec.shape = ParticleShape.Puff;
        spec.size = size * 0.26;
        spec.color.set('#8fd8ff');
        spec.fall = 6;
        this.fx.emit(x, top, 2, side * 2.6, 3.2, 0);
        break;
      case 'puff': {
        spec.shape = ParticleShape.Smoke;
        spec.grow = 0.9;
        spec.alpha = 0.7;
        spec.color.set('#fff6ec');
        const flies = robot.look.act === 'fly';
        const from = flies ? y - (this.state!.frame.belly.height / 2 + 0.9) * size : top;
        this.fx.emit(
          x + side * size * (flies ? 0.8 : 0.2),
          from,
          2,
          side * 0.5,
          flies ? -1.6 : 1.4,
          0,
        );
        break;
      }
    }
  }

  override dispose() {
    super.dispose();
    for (const material of [this.glass, this.glow, this.shade]) material.dispose();
    this.sunrise.dispose();
    this.kit.dispose();
  }
}
