import {
  Color,
  Euler,
  Group,
  HemisphereLight,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  Quaternion,
  type Texture,
  Vector3,
} from 'three';
import { aimFarCamera } from '../../shared/three/far-camera';
import { approach, clamp01, easeOutBack, EventCounter, smooth } from '../../shared/three/motion';
import { ParticleShape, ParticleSystem } from '../../shared/three/particles';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { Kit } from '../../shared/three/toy-kit';
import { BUTTERFLIES } from './jam-butterflies';
import { flowersOf, HATCH, type JamFrame, LEAVE, shownAt } from './jam-frame';
import {
  alongWay,
  ballsOf,
  berryAt,
  cellAt,
  cocoonAt,
  DISTANCE,
  flowerAt,
  groundAt,
  headsOn,
  type Layout,
  layoutFor,
  lengthOf,
  middleOf,
  PITCH,
  type Spot,
  wayOut,
} from './jam-layout';
import { type Crawler, isBird } from './jam-leaf';
import { CHAIN, colorOf } from './jam-looks';
import {
  BODY,
  type Flyer,
  GROUND,
  LeafStamps,
  makeBerry,
  makeBranch,
  makeFlower,
  makeFlyer,
  makeHat,
  makeLadybird,
  makeLeaf,
  makePlant,
  mossTexture,
} from './jam-models';

import { SnailTrail } from './jam-snail';
import { bitesOf } from './jam-snail-way';

export interface JamState {
  readonly frame: JamFrame;
  readonly timed: boolean;
  /** How much of the snail's time is gone, 0 to 1; null while no clock runs. */
  readonly snail: number | null;
}

const NEVER = -100;
/** One tile of the moss picture is this wide. */
const MOSS = 13;
/** How long a new leaf takes to unfold, and the old one to roll up. */
const GROW = 0.6;
/** The snail has arrived; then it takes one bite after the other. */
const SNAIL = 0.45;
const BITE = 0.26;

/** One caterpillar in motion. */
interface Body {
  one: Crawler;
  /** Where in its lane it is shown, in cells. */
  at: number;
  /** Which lane that is; only the ladybird's changes. */
  lane: number;
  /** How fast, and how far its feet have got. */
  speed: number;
  walked: number;
  /** Its way over the branch, once it leaves. */
  leaves: { readonly at: number; readonly way: readonly Spot[]; readonly long: number } | null;
  bumpAt: number;
  bumpWay: number;
  readonly color: Color;
  readonly light: Color;
  readonly dark: Color;
}

/**
 * Caterpillar Jam: a big leaf high over the moss, full of caterpillars who hump along when they
 * are pulled. Whoever gets free runs over the branch and spins a cocoon, the leaf rolls up, and at
 * the end all the cocoons burst into butterflies. With calm motion everything keeps still but what
 * the child does.
 */
export class JamWorld extends Stage implements StateWorld<JamState> {
  private readonly kit = new Kit();
  private readonly stamps = new LeafStamps(this.kit);
  private readonly fx = new ParticleSystem({ capacity: 420 });
  private readonly moss: Texture;
  /** Everything that lies on the leaf, and the leaf itself: it grows out of the branch. */
  private readonly leaf = new Group();
  private blade?: Group;
  private branch?: Mesh;
  private readonly flowers = new Map<string, Mesh>();
  private readonly hats = { A: makeHat(this.kit, 'A'), B: makeHat(this.kit, 'B') };
  private readonly snail = new SnailTrail(this.leaf, this.kit, this.fx);
  private readonly bird = makeLadybird(this.kit);
  private readonly berry = makeBerry(this.kit);
  /** When Rosa has eaten her strawberry. */
  private eatenAt = NEVER;
  private readonly plants: Mesh[] = [];
  private flyers: Flyer[] = [];
  private bodies = new Map<string, Body>();
  private state?: JamState;
  private at: Layout = layoutFor(0, 0, { cols: 5, rows: 5 });
  private sized = false;
  private shape = '';
  private game = -1;
  private around0 = '';
  private readonly bumps = new EventCounter();
  private bornAt = NEVER;
  private rollAt = Infinity;
  private bittenAt = NEVER;
  private hatchAt = NEVER;
  private bites = 0;
  /** When the cocoon in each place was spun. */
  private spunAt: number[] = [];
  private readonly m = new Matrix4();
  private readonly none = new Matrix4();
  private readonly q = new Quaternion();
  private readonly e = new Euler();
  private readonly v = new Vector3();
  private readonly s = new Vector3();
  private readonly tint = new Color();

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { background: '#35824c', toneMapping: 'neutral' });
    const { scene, sun, fill, kit } = this;
    sun.color.set('#fff3cf');
    sun.intensity = 2.5;
    sun.position.set(-6, 13, 5);
    fill.color.set('#eaffe6');
    fill.intensity = 1.1;
    scene.add(new HemisphereLight('#ffffff', '#8fd07a', 0.95));
    this.moss = mossTexture();
    this.moss.repeat.set(140 / MOSS, 140 / MOSS);
    const ground = new Mesh(new PlaneGeometry(140, 140), new MeshBasicMaterial({ map: this.moss }));
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = GROUND;
    scene.add(ground, this.leaf, this.stamps.root, this.fx, this.hats.A, this.hats.B);
    this.leaf.add(this.bird, this.berry);
    for (let n = 0; n < 8; n++) {
      const plant = makePlant(kit, n);
      this.plants.push(plant);
      scene.add(plant);
    }
  }

  protected override layout() {
    this.sized = true;
    if (!this.state) return;
    this.shape = '';
    this.sync(this.state);
  }
  setState(state: JamState) {
    this.state = state;
    if (this.sized) this.sync(state);
  }

  // ---- Bringing the scene in line with the frame ------------------------------------------------

  private sync(state: JamState) {
    const { frame } = state;
    const now = this.elapsed;
    const { cols, rows } = frame.start;
    const duo = flowersOf(frame.start).length > 1;
    const shape = `${cols}x${rows} ${duo} ${state.timed} ${frame.start.berry}`;
    if (shape !== this.shape) {
      this.shape = shape;
      this.build(state, duo);
    }
    if (frame.game !== this.game) {
      this.game = frame.game;
      this.open(frame);
    }
    this.meet(frame);
    if (frame.leaf.berry) this.eatenAt = NEVER;
    else if (frame.start.berry && this.eatenAt === NEVER) this.eatenAt = this.calm ? now - 9 : now;
    if (this.bumps.take(frame.bumps) && frame.bump) {
      const body = this.bodies.get(frame.bump.id);
      if (body) [body.bumpAt, body.bumpWay] = [now, frame.bump.way];
    }
    if (!frame.bitten) this.bittenAt = NEVER;
    else if (this.bittenAt === NEVER) this.bittenAt = this.calm ? now - 9 : now;
    if (frame.mood === 'hatch' && this.hatchAt === NEVER) this.hatch(frame);
  }

  /** The leaf, the branch and the camera, for this size of leaf and of screen. */
  private build({ frame, timed }: JamState, duo: boolean) {
    const { kit, scene, leaf } = this;
    this.at = layoutFor(this.width, this.height, frame.start, {
      timed,
      duo,
      berry: frame.start.berry,
    });
    aimFarCamera(this.camera, this.at, { pitch: PITCH, distance: DISTANCE });
    this.around0 = '';
    if (this.blade) leaf.remove(this.blade);
    if (this.branch) scene.remove(this.branch);
    this.blade = makeLeaf(kit, frame.start);
    this.branch = makeBranch(kit, frame.start, duo);
    leaf.add(this.blade);
    scene.add(this.branch);
  }
  /** A new leaf with new caterpillars. */
  private open(frame: JamFrame) {
    const now = this.elapsed;
    this.bornAt = now;
    this.rollAt = Infinity;
    this.bittenAt = NEVER;
    this.bites = 0;
    this.snail.settle(frame.start);
    this.eatenAt = NEVER;
    this.bodies = new Map();
    this.spunAt = frame.cocoons.map(() => NEVER);
    if (frame.mood !== 'hatch') {
      this.hatchAt = NEVER;
      for (const { root } of this.flyers) this.scene.remove(root);
      this.flyers = [];
    }
    for (const flower of this.flowers.values()) this.scene.remove(flower);
    this.flowers.clear();
    for (const one of flowersOf(frame.start)) {
      const flower = makeFlower(this.kit, colorOf(one.id));
      const { x, z } = flowerAt(frame.start, one);
      flower.position.set(x, 0.1, z);
      this.flowers.set(one.id, flower);
      this.scene.add(flower);
    }
  }
  /** Who is on the leaf, and who has just got free. */
  private meet(frame: JamFrame) {
    const now = this.elapsed;
    for (const one of frame.leaf.crawlers) {
      const body = this.bodies.get(one.id);
      if (!body) {
        const color = new Color(colorOf(one.id));
        this.bodies.set(one.id, {
          one,
          at: one.at,
          lane: one.lane,
          speed: 0,
          walked: 0,
          leaves: null,
          bumpAt: NEVER,
          bumpWay: 0,
          color,
          light: color.clone().lerp(new Color('#ffffff'), 0.28),
          dark: color.clone().multiplyScalar(0.62),
        });
        continue;
      }
      body.one = one;
      // Taken back: it is on the leaf again.
      body.leaves = null;
    }
    this.spunAt.length = Math.min(this.spunAt.length, frame.cocoons.length + frame.out.length);
    frame.out.forEach((id, n) => {
      const body = this.bodies.get(id);
      const slot = frame.cocoons.length + n;
      if (!body) {
        this.spunAt[slot] ??= NEVER;
        return;
      }
      if (body.leaves) return;
      const last = Math.max(
        NEVER,
        ...[...this.bodies.values()].map(({ leaves }) => leaves?.at ?? NEVER),
      );
      const at = this.calm ? now - LEAVE : Math.max(now + 0.15, last + 0.6);
      const way = wayOut(frame.start, { ...body.one, at: body.at }, slot, frame.total);
      body.leaves = { at, way, long: lengthOf(way) };
      this.spunAt[slot] = at + LEAVE;
    });
    if (frame.mood === 'free' && this.rollAt === Infinity)
      this.rollAt = Math.max(...this.spunAt.slice(frame.cocoons.length)) + 0.12;
  }

  private hatch(frame: JamFrame) {
    this.hatchAt = this.elapsed;
    const count = frame.cocoons.length + frame.out.length;
    const look = BUTTERFLIES[frame.fly - 1]!;
    this.flyers = Array.from({ length: count }, () => makeFlyer(this.kit, frame.fly, look));
    for (const { root } of this.flyers) {
      root.visible = false;
      this.scene.add(root);
    }
  }

  // ---- Every frame ----------------------------------------------------------------------------------

  protected update(dt: number, t: number) {
    const { state, stamps } = this;
    if (!state) return;
    const { frame } = state;
    this.unfold(frame, t);
    stamps.begin();
    this.drops(frame, t);
    for (const id of ['A', 'B'] as const) this.hats[id].visible = false;
    this.bird.visible = false;
    for (const body of this.bodies.values())
      if (isBird(body.one)) this.roam(body, frame, dt, t);
      else this.crawl(body, frame, dt, t);
    this.chain();
    this.treat(frame, t);
    this.cocoons(frame, t);
    this.snack(state, dt, t);
    stamps.end();
    this.bloom(frame, t);
    this.fly(frame, t);
    this.garden(t);
    this.fx.update(dt);
  }

  /** A matrix at a place, with a turn round the upright axis. */
  private local(x: number, y: number, z: number, scale: number, turn = 0) {
    this.q.setFromEuler(this.e.set(0, turn, 0));
    return this.m.compose(this.v.set(x, y, z), this.q, this.s.setScalar(scale));
  }
  private oval(x: number, y: number, z: number, w: number, h: number, d: number, turn = 0) {
    this.q.setFromEuler(this.e.set(0, turn, 0));
    return this.m.compose(this.v.set(x, y, z), this.q, this.s.set(w, h, d));
  }

  /** The leaf grows out of the branch, and rolls up when nobody needs it any more. */
  private unfold(frame: JamFrame, t: number) {
    const { leaf, calm, at } = this;
    const open = calm ? 1 : easeOutBack(clamp01((t - this.bornAt) / GROW));
    const shut = calm ? (t > this.rollAt ? 0 : 1) : 1 - smooth((t - this.rollAt) / 0.4);
    const size = Math.max(0.001, frame.mood === 'hatch' ? 0 : open * shut);
    const stem = at.grid.cols / 2 + 0.9;
    leaf.visible = size > 0.01;
    leaf.scale.setScalar(size);
    const sway = calm ? 0 : Math.sin(t * 0.9) * 0.008;
    leaf.position.set(stem * (1 - size), sway * 3, 0);
    leaf.rotation.set(0, (1 - size) * 0.5, sway + (1 - open) * 0.4);
    leaf.updateMatrixWorld(true);
  }

  private drops({ start }: JamFrame, t: number) {
    const { stamps, leaf, calm } = this;
    start.drops.forEach((cell, n) => {
      const { x, z } = cellAt(start, cell);
      const wobble = calm ? 0 : Math.sin(t * 2.1 + n * 2) * 0.012;
      const to = leaf.matrixWorld;
      stamps.shades.put(to, this.oval(x + 0.05, 0.035, z + 0.05, 0.44, 1, 0.42));
      stamps.drops.put(to, this.oval(x, 0.2, z, 0.39 + wobble, 0.31 - wobble, 0.39 + wobble));
      stamps.shines.put(to, this.oval(x - 0.13, 0.42, z - 0.1, 0.1, 0.04, 0.06, 0.5));
      stamps.shines.put(to, this.oval(x + 0.14, 0.33, z + 0.17, 0.04, 0.03, 0.04));
    });
  }

  /** One caterpillar, from its tail to its feelers. */
  private crawl(body: Body, frame: JamFrame, dt: number, t: number) {
    const { stamps, calm, leaf } = this;
    const { one, leaves } = body;
    const { cols, rows } = frame.start;
    const { count, gap } = ballsOf(one);
    const shown = shownAt(frame, one);
    const held = !leaves && shown !== one;
    const gone = leaves ? clamp01((t - leaves.at) / LEAVE) : 0;
    if (gone >= 1) return;

    // Where it is, and how fast it got there.
    const before = body.at;
    if (!leaves) {
      body.at = calm ? shown.at : approach(body.at, shown.at, held ? 28 : 11, dt);
    }
    const speed = leaves ? (gone > 0 ? 3 : 0) : Math.abs(body.at - before) / Math.max(dt, 1e-3);
    body.speed = approach(body.speed, Math.min(3, speed), 14, dt);
    body.walked += body.speed * dt;
    const hump = calm ? 0 : clamp01(body.speed / 1.6);

    const bump = t - body.bumpAt;
    const shove = bump < 0.3 ? Math.sin((bump / 0.3) * Math.PI) * 0.13 * body.bumpWay : 0;
    const calls = !calm && frame.calls.includes(one.id) && !held;
    const call = calls ? Math.max(0, Math.sin(t * 4.5)) * Math.sin(t * 24) * 0.05 : 0;
    const head = headsOn(one);
    const middle = middleOf({ cols, rows }, one, body.at + shove + call);
    const across = one.lie === 'across';
    const order = [...this.bodies.keys()].indexOf(one.id);
    const born = calm ? 1 : easeOutBack(clamp01((t - this.bornAt - 0.3 - order * 0.045) / 0.35));
    const lift = held ? 0.1 : 0;
    const to = leaf.matrixWorld;
    const lit = frame.lit.includes(one.id);
    const glow = lit ? 1 + (calm ? 0 : Math.sin(t * 6) * 0.1) : 0;
    // Spun in: on its last steps it gets smaller, and the cocoon grows.
    const wrap = 1 - smooth((gone - 0.86) / 0.14);
    const size = Math.max(0.001, born * wrap * (held ? 1.05 : 1));

    for (let n = 0; n < count; n++) {
      const off = (n - (count - 1) / 2) * gap;
      let [x, z] = across ? [middle.x + off * head, middle.z] : [middle.x, middle.z + off * head];
      let [dx, dz] = across ? [head, 0] : [0, head];
      let up = 0;
      if (leaves && gone > 0) {
        const spot = alongWay(leaves.way, smooth(gone) * leaves.long + off);
        ({ x, z, dx, dz } = spot);
        // Up onto the branch.
        const over = Math.max(x - cols / 2 - 0.25, -z - rows / 2 - 0.25);
        up = smooth(over / 0.45) * 0.2;
      }
      const isHead = n === count - 1;
      const r = (isHead ? 0.345 : BODY - (n === 0 ? 0.045 : 0)) * size;
      const wave = Math.max(0, Math.sin(body.walked * 6.5 - n * 1.15));
      const breath = calm ? 0 : Math.sin(t * 2 + n * 0.6 + order) * 0.008;
      const y =
        r +
        up +
        lift +
        wave * hump * 0.2 +
        breath +
        (lit ? Math.abs(Math.sin(t * 5)) * (calm ? 0 : 0.05) : 0);
      stamps.shades.put(to, this.oval(x + 0.05, 0.03 + up, z + 0.06, r * 1.08, 1, r * 1.02));
      if (lit) stamps.glows.put(to, this.oval(x, 0.036, z, 0.44 * glow, 1, 0.44 * glow));
      const ball = n % 2 ? body.light : body.color;
      stamps.balls.put(to, this.oval(x, y, z, r, r * 0.98, r), isHead ? body.color : ball);
      // Two little feet under every part, which take turns.
      if (!isHead)
        for (const side of [-1, 1]) {
          const step = Math.sin(body.walked * 13 - n * 1.15 + side) * 0.05 * hump;
          stamps.feet.put(
            to,
            this.oval(
              x - dz * side * r * 0.82 + dx * step,
              0.07 * size + up,
              z + dx * side * r * 0.82 + dz * step,
              0.085 * size,
              0.075 * size,
              0.085 * size,
            ),
            body.dark,
          );
        }
      if (isHead) this.face(body, x, y, z, dx, dz, r / 0.345, t);
    }
  }
  /** The ladybird trips from cell to cell and turns towards where she goes. */
  private roam(body: Body, frame: JamFrame, dt: number, t: number) {
    const { bird, calm, stamps, leaf } = this;
    const { one } = body;
    const to = shownAt(frame, one);
    const held = to !== one;
    const [col, row] = [body.at, body.lane];
    body.at = calm ? to.at : approach(col, to.at, held ? 20 : 10, dt);
    body.lane = calm ? to.lane : approach(row, to.lane, held ? 20 : 10, dt);
    const speed = Math.hypot(body.at - col, body.lane - row) / Math.max(dt, 1e-3);
    body.speed = approach(body.speed, Math.min(3, speed), 14, dt);
    body.walked += body.speed * dt;
    const { cols, rows } = frame.start;
    const { x, z } = middleOf({ cols, rows }, { ...one, lane: body.lane }, body.at);
    const bump = t - body.bumpAt;
    const shove = bump < 0.3 ? Math.sin((bump / 0.3) * Math.PI * 2) * 0.07 : 0;
    const call =
      !calm && !held && frame.calls.includes(one.id) ? Math.max(0, Math.sin(t * 4.5)) : 0;
    const lit = frame.lit.includes(one.id);
    const born = calm ? 1 : easeOutBack(clamp01((t - this.bornAt - 0.5) / 0.35));
    const go = calm ? 0 : clamp01(body.speed / 1.6);
    const hop = Math.abs(Math.sin(body.walked * 9)) * 0.09 * go + call * 0.08 + (held ? 0.08 : 0);
    const size = Math.max(0.001, born * (held ? 1.08 : 1));
    bird.visible = true;
    bird.position.set(x + shove, 0.03 + hop, z);
    // Always so that the child sees her face, but leaning to where she goes.
    const lean = calm ? 0 : clamp01(speed / 2) * Math.sign(body.at - col) * 0.5;
    const look = calm ? 0 : Math.sin(t * 0.9) * 0.14;
    bird.rotation.set(-0.12, lean + look + Math.sin(t * 24) * call * 0.12, 0);
    bird.scale.setScalar(size);
    const on = leaf.matrixWorld;
    stamps.shades.put(on, this.oval(x + 0.05, 0.03, z + 0.07, 0.4 * size, 1, 0.37 * size));
    if (!lit) return;
    const glow = 0.5 * (1 + (calm ? 0 : Math.sin(t * 6) * 0.1));
    stamps.glows.put(on, this.oval(x, 0.036, z, glow, 1, glow));
  }
  /** The daisies that tie the two friends together. */
  private chain() {
    const { stamps, leaf, tint } = this;
    const [a, b] = [this.bodies.get('s'), this.bodies.get('t')];
    if (!a || !b || !leaf.visible) return;
    const from = middleOf(this.at.grid, a.one, a.at);
    const to = middleOf(this.at.grid, b.one, b.at);
    for (const [k, up] of CHAIN) {
      const x = from.x + (to.x - from.x) * k;
      const z = from.z + (to.z - from.z) * k;
      stamps.balls.put(leaf.matrixWorld, this.oval(x, up, z, 0.115, 0.05, 0.115), WHITE);
      stamps.balls.put(
        leaf.matrixWorld,
        this.oval(x, up + 0.035, z, 0.055, 0.045, 0.055),
        tint.set('#ffd23e'),
      );
    }
  }
  /** The strawberry waits at the end of Rosa's row, until it is munched away in three bites. */
  private treat({ start }: JamFrame, t: number) {
    const { berry, calm } = this;
    const rosa = start.berry && flowersOf(start).find(({ id }) => id === 'A');
    const since = this.eatenAt === NEVER ? 0 : t - this.eatenAt;
    const left = 1 - Math.floor(clamp01(since / 0.42) * 3) / 3;
    berry.visible = !!rosa && left > 0.01;
    if (!rosa || !berry.visible) return;
    const { x, z } = berryAt(start, rosa);
    const beat = calm || since ? 1 : 1 + Math.sin(t * 3.2) * 0.06;
    berry.position.set(x + (1 - left) * 0.12, 0.02, z);
    berry.rotation.set(0.1, calm ? 0 : Math.sin(t * 1.3) * 0.15 + since * 9 * left, 0);
    berry.scale.setScalar(1.12 * beat * left);
    this.stamps.shades.put(
      this.leaf.matrixWorld,
      this.oval(x + 0.04, 0.02, z + 0.06, 0.28 * left, 1, 0.26 * left),
    );
  }
  /** The face looks where the caterpillar goes, but always up at the child as well. */
  private face(
    { one, bumpAt }: Body,
    x: number,
    y: number,
    z: number,
    dx: number,
    dz: number,
    size: number,
    t: number,
  ) {
    const { stamps, leaf, calm } = this;
    const look = calm ? 0 : Math.sin(t * 0.7 + one.lane * 2) * 0.12;
    const shaken = t - bumpAt < 0.5 ? Math.sin((t - bumpAt) * 34) * 0.18 : 0;
    // To the right: turned by a good half; upwards: she looks back over her shoulder.
    const turn = dx * 0.75 + look + shaken + (dz < -0.5 ? 0.35 : 0);
    this.q.setFromEuler(this.e.set(-0.72 + Math.max(0, dz) * 0.12, turn, -dx * 0.12, 'YXZ'));
    this.m.compose(this.v.set(x, y, z), this.q, this.s.setScalar(size));
    this.e.order = 'XYZ';
    if (one.id === 'A' || one.id === 'B') {
      const hat = this.hats[one.id];
      hat.visible = size > 0.05;
      hat.matrixAutoUpdate = false;
      hat.matrix.multiplyMatrices(leaf.matrixWorld, this.m);
      hat.matrixWorldNeedsUpdate = true;
    }
    stamps.faces.put(leaf.matrixWorld, this.m);
  }

  private cocoons(frame: JamFrame, t: number) {
    const { stamps, calm, tint } = this;
    [...frame.cocoons, ...frame.out].forEach((id, n) => {
      const age = t - (this.spunAt[n] ?? NEVER);
      if (age < 0) return;
      const { x, z } = cocoonAt(frame.start, n, frame.total);
      if (age < 0.05 && !calm) this.spin(x, z, colorOf(id));
      const wait = frame.mood === 'hatch' ? t - this.hatchAt - this.wake0(n) : -1;
      if (wait > 0) return;
      const born = calm ? 1 : easeOutBack(clamp01(age / 0.45));
      // Shortly before it opens it rocks.
      const rock =
        frame.mood === 'hatch' && !calm
          ? Math.sin(t * 26 + n) * 0.12
          : calm
            ? 0
            : Math.sin(t * 1.4 + n) * 0.03;
      this.q.setFromEuler(this.e.set(-0.75, 0, rock));
      this.m.compose(this.v.set(x, 0.34, z), this.q, this.s.setScalar(born * 0.95));
      stamps.cocoons.put(this.none, this.m, tint.set(colorOf(id)).lerp(WHITE, 0.45));
    });
  }
  /** When the nth cocoon opens, after the start of the hatching. */
  private readonly wake0 = (n: number) => 0.55 + n * 0.14;

  /** The snail on its way, and at the end its bites out of the edge. */
  private snack({ frame, snail }: JamState, dt: number, t: number) {
    const { calm, stamps, leaf } = this;
    const late = this.bittenAt === NEVER ? null : t - this.bittenAt;
    this.snail.update(snail, late, dt, t, calm);
    if (late === null) return;
    const bites = bitesOf(frame.start);
    const eaten = Math.max(0, Math.min(bites.length, Math.floor((late - SNAIL) / BITE) + 1));
    bites
      .slice(0, eaten)
      .forEach(([x, z, r]) => stamps.bites.put(leaf.matrixWorld, this.oval(x, 0.05, z, r, 1, r)));
    if (eaten > this.bites && !calm) this.crumbs(bites[eaten - 1]!);
    this.bites = eaten;
  }

  /** The flowers call: "here!", and bow when somebody has come. */
  private bloom({ out }: JamFrame, t: number) {
    for (const [id, flower] of this.flowers) {
      const body = this.bodies.get(id);
      const there = out.includes(id) && (!body?.leaves || t > body.leaves.at + LEAVE * 0.5);
      const beat = this.calm ? 1 : 1 + Math.sin(t * 3.2 + (id === 'B' ? 1.5 : 0)) * 0.07;
      const born = this.calm ? 1 : easeOutBack(clamp01((t - this.bornAt - 0.25) / 0.5));
      flower.scale.setScalar(Math.max(0.001, (there ? 0.8 : 1.22 * beat) * born));
      flower.rotation.set(0.35, this.calm ? 0 : Math.sin(t * 1.1) * 0.25, 0);
    }
  }

  /** Out of the cocoons, once round over the empty branch, and away over the top. */
  private fly(frame: JamFrame, t: number) {
    const { flyers, calm, at } = this;
    const count = flyers.length;
    flyers.forEach(({ root, wings }, n) => {
      const age = t - this.hatchAt - this.wake0(n);
      const was = root.visible;
      root.visible = calm ? t - this.hatchAt < HATCH : age > 0 && age < HATCH;
      if (!root.visible) return;
      const from = cocoonAt(frame.start, n, frame.total);
      if (!was && !calm) this.burst(from, frame.fly);
      const ring = (n / count) * Math.PI * 2;
      const { cols, rows } = at.grid;
      const angle = ring + (calm ? 0 : age * 0.9);
      const [wide, deep] = [cols * (count > 1 ? 0.33 : 0.05), rows * (count > 1 ? 0.27 : 0.05)];
      const out = calm ? 1 : smooth(age / 1.3);
      const away = calm ? 0 : smooth((t - this.hatchAt - HATCH + 1.3) / 1.4);
      const x = from.x + (-0.4 + Math.cos(angle) * wide - from.x) * out;
      const z = from.z + (Math.sin(angle) * deep - from.z) * out - away * (rows + 7);
      const bob = calm ? 0 : Math.sin(t * 3.1 + n * 2) * 0.16;
      root.position.set(x, 0.5 + out * 1.1 + bob, z);
      const turn = calm ? 0 : Math.sin(t * 1.3 + n * 1.7) * 0.35 * (1 - away);
      root.rotation.set(0.5, turn, calm ? 0 : Math.sin(t * 2.3 + n) * 0.12);
      const most = count > 4 ? 0.95 : count > 1 ? 1.15 : 1.6;
      root.scale.setScalar(Math.max(0.001, (calm ? 1 : easeOutBack(clamp01(age / 0.7))) * most));
      const flap = calm ? 0.25 : 0.42 + Math.sin(t * 13 + n * 1.3) * 0.62;
      wings[0].rotation.z = flap;
      wings[1].rotation.z = -flap;
    });
  }

  /** Plants at the edges of the picture, down on the ground. */
  private garden(t: number) {
    const { plants, at, calm } = this;
    const { top, right, bottom, left } = this.around;
    const key = `${top} ${right} ${bottom} ${left} ${this.width} ${this.height}`;
    if (key !== this.around0) {
      this.around0 = key;
      const wide = this.width + left + right;
      const high = this.height + top + bottom;
      const spots = [
        [0.05, 0.16, 1],
        [0.03, 0.52, 0.9],
        [0.08, 0.93, 1.05],
        [0.97, 0.6, 0.85],
        [0.94, 0.95, 1],
        [0.96, 0.2, 0.9],
        [0.45, 0.03, 0.8],
        [0.5, 0.99, 0.75],
      ] as const;
      plants.forEach((plant, n) => {
        const [x, y, size] = spots[n]!;
        const spot = groundAt(at, x * wide - left, y * high - top);
        plant.position.set(spot.x, GROUND, spot.z);
        plant.scale.setScalar(size * Math.min(1.25, 60 / at.scale + 0.3));
      });
    }
    plants.forEach((plant, n) => {
      plant.rotation.z = calm ? 0 : Math.sin(t * 0.8 + n * 1.9) * 0.04;
    });
  }

  // ---- Sparkles --------------------------------------------------------------------------------------------

  private spin(x: number, z: number, color: string) {
    const spec = this.fx.spec.reset();
    spec.shape = ParticleShape.Sparkle;
    spec.life = 0.8;
    spec.size = 0.26;
    spec.alpha = 1;
    spec.cover = 0.3;
    for (let n = 0; n < 6; n++) {
      const a = (n / 6) * Math.PI * 2;
      spec.color.set(n % 2 ? '#fff6c8' : color);
      this.fx.emit(x, 0.5, z, Math.cos(a) * 1.1, 0.9, Math.sin(a) * 1.1);
    }
  }
  private burst({ x, z }: Spot, kind: number) {
    const { wing, mark, edge } = BUTTERFLIES[kind - 1]!;
    const spec = this.fx.spec.reset();
    spec.life = 1.1;
    spec.size = 0.3;
    spec.alpha = 1;
    for (let n = 0; n < 20; n++) {
      const a = (n / 20) * Math.PI * 2;
      const fast = 1 + (n % 3) * 0.7;
      spec.shape = n % 2 ? ParticleShape.Sparkle : ParticleShape.Puff;
      spec.cover = n % 2 ? 0.3 : 0.9;
      spec.color.set([wing, mark, '#fff6c8', edge][n % 4]!);
      this.fx.emit(x, 0.6, z, Math.cos(a) * fast, 1.2, Math.sin(a) * fast);
    }
  }
  private crumbs([x, z]: readonly [number, number, number]) {
    const spec = this.fx.spec.reset();
    spec.shape = ParticleShape.Puff;
    spec.life = 0.6;
    spec.size = 0.2;
    spec.fall = 5;
    spec.alpha = 1;
    spec.cover = 0.9;
    spec.color.set('#a9e07a');
    for (let n = 0; n < 7; n++)
      this.fx.emit(x + (n - 3) * 0.06, 0.15, z, (n - 3) * 0.35, 1.6 + (n % 3) * 0.4, 0.7);
  }

  override dispose() {
    super.dispose();
    this.stamps.dispose();
    this.snail.dispose();
    this.moss.dispose();
    this.kit.dispose();
  }
}
const WHITE = new Color('#ffffff');
