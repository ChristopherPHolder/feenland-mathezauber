import {
  Euler,
  Group,
  HemisphereLight,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  type Points,
  type PointsMaterial,
  Quaternion,
  Vector3,
} from 'three';
import { aimFarCamera } from '../../shared/three/far-camera';
import { approach, clamp01, easeOutBack, EventCounter, smooth } from '../../shared/three/motion';
import { ParticleShape, ParticleSystem } from '../../shared/three/particles';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { Kit } from '../../shared/three/toy-kit';
import { flightTime, type PlanetsFrame, SWEEP, TRIES } from './planets-frame';
import {
  MAP_SIZE,
  sizeLayout,
  type SizeLayout,
  type SkyLayout,
  skyLayout,
  trackInset,
  wideLayout,
} from './planets-layout';
import { colorOf, PATH_OPEN } from './planets-looks';
import {
  BodyModel,
  dashedRing,
  makeBelt,
  makeRocket,
  makeShine,
  makeStars,
  makeZip,
  PathLine,
  PlanetParts,
} from './planets-models';
import { paintSky } from './planets-paint';
import { type Body, EARTHS, pathOf, type Planet, PLANETS, YEAR_DAYS } from './planets-sky';

export interface PlanetsState {
  readonly frame: PlanetsFrame;
  readonly timed: boolean;
}

const NEVER = -100;
const DISTANCE = 60;
/** Pixels for one unit. The layout counts in pixels, so there is nothing to work out here. */
const SCALE = 50;
const BODIES: readonly Body[] = [...PLANETS, 'sun'];
const ROCKS = 110;
const GROWS = 0.55;
/** The step back that shows the whole system. */
const STEPS_BACK = 1.3;

/** What a body is up to. */
interface Actor {
  readonly model: BodyModel;
  /** Its place, or null while it lies in the box. */
  seat: number | null;
  /** When it came into its place, and when the comet took it away. */
  putAt: number;
  sweptAt: number;
  /** Where it was when that happened. */
  readonly from: Vector3;
  turn: number;
}

/**
 * The Runaway Planets: the solar system seen from above, with the Sun at the edge of the picture.
 * A planet in the wrong place glows with heat or turns blue with cold; one in the wrong ring swells
 * to its true size and pops out again. When all are back, the picture steps back and the planets
 * go round the Sun, the inner ones faster. With calm motion nothing moves but what the child does.
 */
export class PlanetsWorld extends Stage implements StateWorld<PlanetsState> {
  private readonly kit = new Kit();
  private readonly parts = new PlanetParts();
  private readonly fx = new ParticleSystem({ capacity: 260 });
  private readonly backdrop = paintSky();
  private readonly stars: readonly Points[] = [
    makeStars(this.parts.glow, 130, 3.2, 3),
    makeStars(this.parts.glow, 60, 5.5, 5),
    makeStars(this.parts.glow, 22, 9, 9),
  ];
  private readonly actors = new Map<Body, Actor>();
  private readonly star = new BodyModel(this.kit, this.parts, 'sun');
  private readonly shine = makeShine(this.parts.glow, 1);
  private readonly lines = PLANETS.map(() => new PathLine());
  private readonly dashes = dashedRing();
  /** For the rings of the giants, whose line would be as thick as a finger. */
  private readonly fineDashes = dashedRing(34, 0.045);
  private readonly openMaterial = new MeshBasicMaterial({
    color: PATH_OPEN,
    transparent: true,
    toneMapped: false,
  });
  private readonly marks = PLANETS.map(() => new Mesh(this.dashes, this.openMaterial));
  private readonly rings = PLANETS.map(() => new PathLine(1));
  private readonly belt = makeBelt(this.kit, ROCKS);
  private readonly moon: Mesh;
  private readonly rocket = makeRocket(this.kit);
  private readonly zip = makeZip(this.kit, this.parts.glow);
  private readonly hemisphere = new HemisphereLight('#f2ecff', '#7d74c8', 1.5);
  private readonly sky = new Group();
  private state?: PlanetsState;
  private sized = false;
  private near: SkyLayout | null = null;
  private far: SkyLayout | null = null;
  private row: SizeLayout | null = null;
  private game = Number.NaN;
  private bornAt = NEVER;
  private readonly sweeps = new EventCounter();
  private sweepAt = NEVER;
  private readonly misses = new EventCounter();
  private missAt = NEVER;
  private readonly flights = new EventCounter();
  private flightAt = NEVER;
  private flightFrom: Planet | null = null;
  private rocketAt: Planet | null = null;
  private doneAt = NEVER;
  private comes = 0;
  private readonly m = new Matrix4();
  private readonly q = new Quaternion();
  private readonly e = new Euler();
  private readonly v = new Vector3();
  private readonly w = new Vector3();
  private readonly s = new Vector3();

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { background: '#141233', toneMapping: 'neutral' });
    const { scene, sun, fill, kit, parts } = this;
    scene.background = this.backdrop;
    sun.intensity = 2;
    sun.color.set('#fff0cf');
    fill.intensity = 0.7;
    for (const body of BODIES) {
      const model = new BodyModel(kit, parts, body);
      this.actors.set(body, {
        model,
        seat: null,
        putAt: NEVER,
        sweptAt: NEVER,
        from: new Vector3(),
        turn: body.length,
      });
      scene.add(model.root);
    }
    this.moon = kit.blob(kit.mat('#dedbe8'), 1, 1, 1);
    this.stars.forEach((some) => (some.position.z = -40));
    this.sky.add(this.shine, this.star.root, this.belt, this.moon, ...this.lines);
    this.star.root.visible = true;
    scene.add(this.hemisphere, ...this.stars, this.sky, ...this.marks, ...this.rings);
    scene.add(this.rocket.root, this.zip, this.fx);
  }

  protected override layout() {
    this.sized = true;
    if (!this.state) return;
    this.build(this.state);
  }
  setState(state: PlanetsState) {
    const before = this.state;
    this.state = state;
    if (!this.sized) return;
    if (
      !before ||
      !this.row === !this.near ||
      before.timed !== state.timed ||
      before.frame.game !== state.frame.game
    )
      this.build(state);
    this.sync(state.frame);
  }

  private build({ frame, timed }: PlanetsState) {
    const { width, height } = this;
    aimFarCamera(
      this.camera,
      { width, height, scale: SCALE, cx: width / 2, cy: height / 2 },
      { pitch: 0, distance: DISTANCE },
    );
    if (frame.kind === 'sky') {
      this.near = skyLayout(width, height, frame.seats.length, { timed });
      this.far = wideLayout(this.near, timed ? trackInset(height) : 0);
      this.row = null;
      // Light comes from where the Sun is.
      if (this.near.upright) this.sun.position.set(0, -14, 13);
      else this.sun.position.set(-14, 1, 13);
    } else {
      this.near = this.far = null;
      this.row = sizeLayout(width, height, frame.rings, { timed });
      this.sun.position.set(-7, 9, 14);
    }
  }

  // ---- Bringing the scene in line with the frame ------------------------------------------------

  private sync(frame: PlanetsFrame) {
    const now = this.elapsed;
    const fresh = frame.game !== this.game;
    if (fresh) {
      this.game = frame.game;
      this.bornAt = now;
      this.doneAt = this.missAt = this.flightAt = NEVER;
      this.sweeps.take(frame.sweeps);
      this.misses.take(frame.misses);
      this.flights.take(frame.flights);
      this.sweepAt = NEVER;
      this.rocketAt = this.flightFrom = frame.rocket;
    }
    if (this.sweeps.take(frame.sweeps)) this.sweepAt = now;
    if (this.misses.take(frame.misses)) this.missAt = now;
    if (this.flights.take(frame.flights)) {
      this.flightFrom = this.rocketAt;
      this.flightAt = now;
    }
    this.rocketAt = frame.rocket;
    for (const [body, actor] of this.actors) {
      const seat = frame.seats.findIndex((one) => one.body === body);
      const next = seat < 0 ? null : seat;
      if (next === actor.seat && !fresh) continue;
      if (fresh) actor.sweptAt = NEVER;
      else if (next === null) {
        // Off with the comet.
        actor.from.copy(actor.model.root.position);
        actor.sweptAt = now;
      }
      if (next !== null) {
        actor.putAt = fresh ? NEVER : now;
        if (!fresh && !this.calm) this.sparkle(this.place(next, this.v), body);
      }
      actor.seat = next;
    }
    if (frame.mood === 'done' || frame.mood === 'party') {
      if (this.doneAt === NEVER) this.doneAt = now;
    } else this.doneAt = NEVER;
  }

  // ---- Places, in units ------------------------------------------------------------------------------

  private toWorld(x: number, y: number, z: number, into: Vector3) {
    return into.set((x - this.width / 2) / SCALE, (this.height / 2 - y) / SCALE, z);
  }
  /** How far the picture has stepped back, from 0 to 1. */
  private stepped(): number {
    if (this.doneAt === NEVER || !this.near) return 0;
    return this.calm ? 1 : smooth((this.elapsed - this.doneAt - 0.5) / STEPS_BACK);
  }
  private mix(near: number, far: number) {
    return near + (far - near) * this.stepped();
  }
  /** The place of a seat right now. Once all are back, it goes round the Sun. */
  private place(seat: number, into: Vector3): Vector3 {
    const { near, far, row } = this;
    if (row) {
      const { x, y } = row.spots[seat]!;
      return this.toWorld(x, y, 0, into);
    }
    if (!near || !far) return into.set(0, 0, 0);
    const path = this.mix(near.paths[seat]!, far.paths[seat]!);
    const angle = near.angles[seat]! + this.travelled(seat);
    return this.toWorld(
      this.mix(near.sun.x, far.sun.x) + Math.cos(angle) * path,
      this.mix(near.sun.y, far.sun.y) - Math.sin(angle) * path,
      0,
      into,
    );
  }
  /** Real years, squeezed together: Neptune would not seem to move at all otherwise. */
  private travelled(seat: number): number {
    if (this.calm || this.doneAt === NEVER) return 0;
    const since = Math.max(0, this.elapsed - this.doneAt - 0.9);
    const run = since < 1 ? (since * since) / 2 : since - 0.5;
    return run * 1.9 * (YEAR_DAYS.mercury / YEAR_DAYS[PLANETS[seat]!]) ** 0.5;
  }
  /** How big somebody is right now, in units. */
  private radius(body: Body): number {
    if (this.row) return (EARTHS[body] * this.row.earth) / 2 / SCALE;
    const unit = this.near ? this.mix(this.near.unit, this.far!.unit) : 0;
    return (unit * (body === 'sun' ? 1 : MAP_SIZE[body])) / SCALE;
  }

  // ---- Every frame ----------------------------------------------------------------------------------

  protected update(dt: number, t: number) {
    const { state } = this;
    if (!state) return;
    const { frame } = state;
    this.night(t);
    this.system(frame, t);
    for (const actor of this.actors.values()) this.act(actor, frame, dt, t);
    this.empty(frame, t);
    this.fly(frame, dt, t);
    this.comet(frame, dt, t);
    this.fx.update(dt);
  }

  private night(t: number) {
    const { left, right, top, bottom } = this.around;
    const far = ((DISTANCE + 40) / DISTANCE / SCALE) * 1.06;
    const [wide, high] = [this.width + left + right, this.height + top + bottom];
    this.stars.forEach((some, n) => {
      some.scale.set(wide * far, high * far, 1);
      some.position.x = ((right - left) / 2) * far;
      some.position.y = ((top - bottom) / 2) * far;
      (some.material as PointsMaterial).opacity = this.calm
        ? 0.9
        : 0.78 + 0.22 * Math.sin(t * (0.7 + n * 0.5) + n * 2);
    });
  }

  /** The Sun, the paths and the rocks between Mars and Jupiter. */
  private system(frame: PlanetsFrame, t: number) {
    const { near, far, calm } = this;
    this.sky.visible = !!near;
    if (!near || !far) return;
    const x = this.mix(near.sun.x, far.sun.x);
    const y = this.mix(near.sun.y, far.sun.y);
    const r = this.mix(near.sun.r, far.sun.r) / SCALE;
    this.toWorld(x, y, 0, this.v);
    // A flat Sun: near the edge of the picture its ball would bulge into the planets.
    this.star.root.position.set(this.v.x, this.v.y, -r * 0.3 - 0.5);
    this.star.root.scale.set(r, r, r * 0.3);
    this.star.pose(calm ? 0 : t * 0.03, 'fine');
    const beat = calm ? 1 : 1 + Math.sin(t * 1.1) * 0.012;
    this.shine.position.set(this.v.x, this.v.y, -r * 0.3 - 1);
    this.shine.scale.setScalar(r * 2.75 * beat);
    this.lines.forEach((line, n) => {
      line.visible = n < near.paths.length;
      if (!line.visible) return;
      line.position.set(this.v.x, this.v.y, -0.6);
      line.draw(this.mix(near.paths[n]!, far.paths[n]!) / SCALE, 1.8 / SCALE);
    });

    this.belt.visible = near.paths.length > 4;
    if (this.belt.visible) {
      const inner = this.mix(near.paths[3]!, far.paths[3]!) / SCALE;
      const outer = this.mix(near.paths[4]!, far.paths[4]!) / SCALE;
      const drift = calm ? 0 : t * 0.012;
      // As many of them in the piece of the ring that shows as in the whole ring from afar.
      const half = this.mix(
        Math.asin(Math.min(1, (Math.max(near.width, near.height) * 0.6) / (inner * SCALE))),
        Math.PI,
      );
      const middle = near.upright ? Math.PI / 2 : 0;
      const size = ((outer - inner) / 9) * this.mix(1, 0.8);
      for (let n = 0; n < ROCKS; n++) {
        const way = ((n * 0.618 + drift) % 1) * 2 - 1;
        const a = middle + way * half;
        const away = inner + (outer - inner) * (0.42 + ((n * 0.377) % 1) * 0.2);
        const big = size * (0.35 + ((n * 0.73) % 1) * 0.65);
        this.q.setFromEuler(this.e.set(n, n * 2 + (calm ? 0 : t * 0.4), n * 3));
        this.w.set(this.v.x + Math.cos(a) * away, this.v.y + Math.sin(a) * away, -0.4);
        this.belt.setMatrixAt(n, this.m.compose(this.w, this.q, this.s.setScalar(big)));
      }
      this.belt.instanceMatrix.needsUpdate = true;
    }

    const earth = this.actors.get('earth')!;
    this.moon.visible = earth.seat !== null && frame.kind === 'sky';
    if (this.moon.visible) {
      const size = this.radius('earth');
      const a = calm ? 0.8 : t * 0.9;
      const at = earth.model.root;
      this.moon.scale.setScalar(size * 0.26 * Math.min(1, at.scale.x / size));
      this.moon.position.set(
        at.position.x + Math.cos(a) * size * 1.5,
        at.position.y + Math.sin(a) * size * 0.55,
        Math.sin(a) * -size,
      );
    }
  }

  private act(actor: Actor, frame: PlanetsFrame, dt: number, t: number) {
    const { model, seat } = actor;
    const { root, body } = model;
    const { calm } = this;
    const { miss, mood } = frame;
    const size = this.radius(body);
    const own = body.length + body.charCodeAt(1) * 0.1;
    if (!calm) actor.turn += dt * (body === 'jupiter' ? 0.8 : 0.4);

    // A try in the wrong place: it comes, does not like it, and is gone again.
    const tries = t - this.missAt;
    if (seat === null && miss?.body === body && tries < TRIES && mood === 'play') {
      root.visible = true;
      root.rotation.z = 0;
      this.place(miss.place, root.position);
      root.position.z = 1.4;
      const come = calm ? 1 : easeOutBack(clamp01(tries / 0.3));
      const go = calm ? 1 : 1 - smooth((tries - TRIES + 0.25) / 0.25);
      const first = this.row ? Math.max(size, 0.4) : size;
      root.scale.setScalar(Math.max(0.001, (first + (size - first) * come) * come * go));
      const hurts = !calm && tries > 0.25;
      if (hurts) root.position.x += Math.sin(tries * 46) * 0.05;
      const feels = miss.verdict === 'hot' || miss.verdict === 'cold' ? miss.verdict : 'ouch';
      model.pose(actor.turn, feels, 0.6 * smooth((tries - 0.15) / 0.4));
      if (hurts && feels !== 'ouch' && Math.floor(t * 14) !== Math.floor((t - dt) * 14))
        this.steam(root.position, size, feels);
      return;
    }

    if (seat === null) {
      const gone = t - actor.sweptAt;
      root.visible = !calm && gone >= 0 && gone < SWEEP;
      if (!root.visible) return;
      // It is whirled away behind the comet, spinning and getting smaller.
      const way = clamp01((gone - 0.2) / (SWEEP - 0.2));
      const swirl = way * 9 + own;
      root.position.set(
        actor.from.x - way * way * 7 + Math.sin(swirl) * way * 1.6,
        actor.from.y - way * 4 + Math.cos(swirl) * way * 1.6,
        2 + way * 3,
      );
      root.rotation.z = way * 11;
      root.scale.setScalar(Math.max(0.001, size * (1 - way)));
      model.pose(actor.turn, 'ouch');
      return;
    }

    root.visible = true;
    root.rotation.z = 0;
    this.place(seat, root.position);
    const since = t - actor.putAt;
    let big = size;
    if (!calm && since < GROWS) {
      // On a path it pops up; in a ring it swells from the size it had in the box.
      const from = this.row ? 0.42 : 0;
      big = from + (size - from) * easeOutBack(clamp01(since / GROWS));
    }
    root.position.z = 0;
    const cheers = mood === 'done' || mood === 'party';
    if (!calm) {
      const hop =
        this.row && cheers
          ? Math.abs(Math.sin(t * 3 + seat * 0.7)) * Math.min(0.16, size * 0.3)
          : 0;
      root.position.y += Math.sin(t * 1.2 + own) * size * (this.row ? 0.01 : 0.05) + hop;
      // The planet the rocket lands on gives a little.
      const landed = t - this.flightAt - this.flightLasts();
      if (frame.rocket === body && landed > 0 && landed < 0.5)
        big *= 1 - Math.sin((landed / 0.5) * Math.PI) * 0.12;
    }
    if (this.row) {
      // A big one stands behind the small ones, and still fills its ring exactly.
      const back = (DISTANCE + size) / DISTANCE;
      root.position.set(root.position.x * back, root.position.y * back, -size);
      big *= back;
    }
    root.scale.setScalar(Math.max(0.001, big));
    model.pose(actor.turn, 'fine');
  }

  /** The places that wait for somebody. */
  private empty(frame: PlanetsFrame, t: number) {
    const { near, row, calm } = this;
    const beat = calm ? 1 : 1 + Math.sin(t * 3.2) * 0.05;
    this.openMaterial.opacity = calm ? 0.95 : 0.8 + Math.sin(t * 3.2) * 0.2;
    this.marks.forEach((mark, n) => {
      const seat = frame.seats[n];
      mark.visible = !!seat?.open && frame.mood === 'play';
      if (!mark.visible) return;
      this.place(n, mark.position);
      mark.position.z = 0.1;
      const r = near ? near.unit * 0.95 : Math.max(20, row!.spots[n]!.r + 3);
      mark.geometry = r > 48 ? this.fineDashes : this.dashes;
      mark.scale.setScalar((r / SCALE) * beat);
      mark.rotation.z = calm ? 0 : t * 0.25;
    });
    this.rings.forEach((ring, n) => {
      ring.visible = !!row && n < row.spots.length;
      if (!ring.visible) return;
      this.place(n, ring.position);
      ring.position.z = 0.05;
      ring.draw((Math.max(2, row!.spots[n]!.r) + 2) / SCALE, 2.6 / SCALE);
    });
  }

  // ---- The rocket ----------------------------------------------------------------------------------------

  private flightLasts(): number {
    const { flightFrom, rocketAt } = this;
    if (!flightFrom || !rocketAt) return 0;
    return flightTime(Math.abs(pathOf(flightFrom) - pathOf(rocketAt)));
  }
  /** It stands on the upper side of a planet. */
  private landing(planet: Planet, tall: number, into: Vector3) {
    this.place(pathOf(planet), into);
    into.y += this.radius(planet) * 0.88 + tall * 0.36;
    into.z = 1.2;
    return into;
  }
  private fly(frame: PlanetsFrame, dt: number, t: number) {
    const { root, fire } = this.rocket;
    const { near, flightFrom, calm } = this;
    root.visible = !!frame.rocket && !!near;
    if (!frame.rocket || !near) return;
    const tall = (this.mix(near.unit, this.far!.unit * 1.5) * 1.35) / SCALE;
    root.scale.setScalar(tall);
    const lasts = this.flightLasts();
    const way = calm ? 1 : clamp01((t - this.flightAt) / lasts);
    const to = this.landing(frame.rocket, tall, this.v);
    if (way >= 1 || !flightFrom || flightFrom === frame.rocket) {
      root.position.copy(to);
      root.rotation.z = calm ? 0 : Math.sin(t * 1.4) * 0.05;
      fire.visible = false;
      return;
    }
    const from = this.landing(flightFrom, tall, this.w);
    const along = smooth(way);
    const lift = Math.min(2.2, from.distanceTo(to) * 0.3 + 0.5);
    root.position.lerpVectors(from, to, along);
    // Over the top of the way it goes in a bow, and comes down on its tail.
    root.position.y += Math.sin(way * Math.PI) * lift;
    root.position.z = 2.4;
    const [dx, dy] = [to.x - from.x, to.y - from.y];
    const lean = Math.atan2(dx, Math.abs(dy) * 0.4 + 2) * 1.2;
    root.rotation.z = -lean * Math.sin(way * Math.PI);
    fire.visible = true;
    fire.scale.setScalar(0.85 + Math.sin(t * 40) * 0.2);
    if (Math.floor(t * 34) === Math.floor((t - dt) * 34)) return;
    const spec = this.fx.spec.reset();
    spec.shape = ParticleShape.Puff;
    spec.life = 0.7;
    spec.size = tall * 0.22;
    spec.grow = 1;
    spec.alpha = 0.5;
    spec.cover = 0.4;
    spec.color.set('#e6e0ff');
    const { x, y } = root.position;
    this.fx.emit(x + Math.sin(root.rotation.z) * tall * 0.5, y - tall * 0.5, 2.2, 0, -0.3, 0);
  }

  // ---- The comet -----------------------------------------------------------------------------------------

  private comet({ look, near, mood }: PlanetsFrame, dt: number, t: number) {
    const { zip, calm } = this;
    const [w, h] = [this.width / SCALE, this.height / SCALE];
    const size = Math.max(0.62, Math.min(1.15, Math.min(w, h) * 0.13));
    const since = t - this.sweepAt;
    zip.scale.set(-size, size, size);
    if (since < SWEEP && !calm) {
      // Right through the middle, from the upper right to the lower left.
      const way = since / (SWEEP * 0.8);
      zip.visible = way < 1.25;
      zip.position.set(w * (0.62 - way * 1.35), h * (0.42 - way * 0.82), 5);
      zip.rotation.z = 0.55;
      // Mirrored: it is made to fly to the right, and here it comes the other way.
      zip.scale.set(-size * 1.7, size * 1.7, size * 1.7);
      this.trail(zip.position, dt, t);
      this.comes = 0;
      return;
    }
    // It lurks in the upper corner, and comes closer with the time.
    const wants = look ? 0.7 : mood === 'play' && near !== null ? near : 0;
    this.comes = calm ? wants : approach(this.comes, wants, 2.5, dt);
    zip.visible = look || this.comes > 0.02;
    if (!zip.visible) return;
    const inset = this.state!.timed ? trackInset(this.height) / SCALE : 0;
    const bob = calm ? 0 : Math.sin(t * 2.6) * 0.07;
    // Its nose looks round the edge of the picture first.
    zip.position.set(
      w / 2 + size * 0.5 - this.comes * size * 1.35,
      h / 2 - inset - size * (look ? 0.75 : 0.85) + bob,
      4,
    );
    const hurry = near !== null && near > 0.75 && !calm ? Math.sin(t * 34) * 0.05 : 0;
    zip.rotation.z = 0.25 + hurry;
  }

  // ---- Sparkles --------------------------------------------------------------------------------------------

  private trail({ x, y, z }: Vector3, dt: number, t: number) {
    if (Math.floor(t * 50) === Math.floor((t - dt) * 50)) return;
    const spec = this.fx.spec.reset();
    spec.shape = ParticleShape.Sparkle;
    spec.life = 0.9;
    spec.size = 0.42;
    spec.cover = 0.1;
    for (let n = 0; n < 3; n++) {
      spec.color.set(n ? '#bff0ff' : '#fff6c8');
      const off = Math.sin(t * 90 + n * 2) * 0.7;
      this.fx.emit(x + off, y + Math.cos(t * 70 + n) * 0.6, z - 0.5, 1 + off, 0.8, 0);
    }
  }
  private sparkle({ x, y }: Vector3, body: Body) {
    const spec = this.fx.spec.reset();
    spec.shape = ParticleShape.Sparkle;
    spec.life = 0.8;
    spec.size = 0.3;
    spec.cover = 0.2;
    const speed = 1.2 + this.radius(body) * 1.4;
    for (let n = 0; n < 12; n++) {
      const a = (n / 12) * Math.PI * 2;
      spec.color.set(n % 2 ? '#fff6c8' : colorOf(body));
      this.fx.emit(x, y, 1.6, Math.cos(a) * speed, Math.sin(a) * speed, 0);
    }
  }
  private steam({ x, y }: Vector3, size: number, feels: 'hot' | 'cold') {
    const spec = this.fx.spec.reset();
    const hot = feels === 'hot';
    spec.shape = hot ? ParticleShape.Smoke : ParticleShape.Sparkle;
    spec.life = 0.8;
    spec.size = size * (hot ? 0.8 : 0.45);
    spec.grow = hot ? 0.8 : 0;
    spec.alpha = hot ? 0.75 : 1;
    spec.cover = hot ? 0.8 : 0.2;
    spec.color.set(hot ? '#fff1e4' : '#e4faff');
    const side = Math.sin(this.elapsed * 31);
    this.fx.emit(x + side * size * 0.8, y + size * 0.7, 2, side * 0.3, hot ? 1.1 : -0.7, 0);
  }

  override dispose() {
    super.dispose();
    for (const { model } of this.actors.values()) model.dispose();
    this.star.dispose();
    this.dashes.dispose();
    this.fineDashes.dispose();
    this.openMaterial.dispose();
    this.backdrop.dispose();
    this.parts.dispose();
    this.kit.dispose();
  }
}
