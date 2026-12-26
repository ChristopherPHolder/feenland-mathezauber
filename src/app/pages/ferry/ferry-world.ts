import {
  Color,
  Group,
  HemisphereLight,
  type Mesh,
  MeshStandardMaterial,
  Object3D,
  MirroredRepeatWrapping,
  PlaneGeometry,
  Mesh as SolidMesh,
  Vector3,
} from 'three';
import { aimFarCamera } from '../../shared/three/far-camera';
import {
  approach,
  clamp01,
  easeOutBack,
  EventCounter,
  impactSquash,
  shake,
  smooth,
} from '../../shared/three/motion';
import { ParticleShape, ParticleSystem } from '../../shared/three/particles';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { Kit } from '../../shared/three/toy-kit';
import {
  boardSeconds,
  SAIL,
  type FerryFrame,
  type Harbour,
  HOP,
  hopAt,
  MISS_SECONDS,
  seatsOf,
  whereIs,
} from './ferry-frame';
import {
  DISTANCE,
  ferrySize,
  ground,
  type Layout,
  layoutFor,
  type Mooring,
  PITCH,
  placeAt,
  type Point,
  scaleOf,
  seatDeep,
} from './ferry-layout';
import {
  DECK,
  Flock,
  makeCrab,
  makeFerry,
  makePassenger,
  sandGeometry,
  seaTexture,
} from './ferry-models';
import { LATE_SCARF, scarfOf } from './ferry-penguin';
import { type Afloat, halfOf, Scenery } from './ferry-scenery';

/** The most penguins in one crowd. */
const MOST = 100;
/** The water goes this many boxes far, so that it fills the page round the harbour too. */
const AROUND = 3.6;
/** The sea lies this far below the ice. */
const SEA = -0.16;
const LAMPS = 48;
/** How far the water falls until it is out, and how deep the sand lies (it is a little hilly). */
const EBB = 0.5;
const SAND = -0.46;
/** The last part of the time, when the water sloshes about. */
const RESTLESS = 0.75;

interface Spot3 {
  readonly x: number;
  readonly z: number;
  /** Size of one seat in the world. */
  readonly s: number;
}
interface Boat {
  readonly root: Group;
  mesh: Mesh;
  seats: number;
  from: Spot3;
  to: Spot3;
  sailAt: number;
  x: number;
  z: number;
  s: number;
  y: number;
}
interface Bird {
  /** Its place as a word, to see when it changes. */
  key: string;
  /** Where it hopped off. */
  x: number;
  y: number;
  z: number;
  s: number;
  startAt: number;
  lasts: number;
  /** A hop goes high, a waddle stays on the ice. */
  hops: boolean;
  landed: boolean;
}

/**
 * The harbour. The crowd stands on the snow in fives and tens; penguins hop aboard one after the
 * other, ferry by ferry, and a full ferry sails to its lane, so that in the end the sum lies on the
 * water: three ferries of five, and two who wait. The page writes the numbers over it. With calm
 * motion everything is simply in its place.
 */
export class FerryWorld extends Stage implements StateWorld<FerryFrame> {
  private readonly kit = new Kit();
  private readonly fx = new ParticleSystem({ capacity: 460, pinned: LAMPS });
  private readonly flock = new Flock(this.kit, MOST, scarfOf);
  private readonly scenery = new Scenery(this.kit);
  private readonly fleet = new Group();
  private readonly sky = new HemisphereLight('#ffffff', '#a9d7ee', 1.15);
  private readonly seaMaterial = new MeshStandardMaterial({ map: seaTexture(), roughness: 0.55 });
  private readonly sea = new SolidMesh(new PlaneGeometry(1, 1), this.seaMaterial);
  private readonly sandMaterial = new MeshStandardMaterial({ vertexColors: true, roughness: 1 });
  private readonly sand = new SolidMesh(sandGeometry(), this.sandMaterial);
  /** Plain sand round the hilly bank, for a canvas that reaches past the harbour's box. */
  private readonly flats = new SolidMesh(
    new PlaneGeometry(1, 1),
    new MeshStandardMaterial({ color: '#dcbb80', roughness: 1 }),
  );
  private readonly crabs: Mesh[] = [];
  /** How far the tide has gone out: 0 full, 1 out. */
  private ebb = 0;
  private stranded = false;
  private strandedAt = -10;
  private readonly birds: Bird[] = Array.from({ length: MOST }, () => ({
    key: '',
    x: 0,
    y: 0,
    z: 0,
    s: 0,
    startAt: 0,
    lasts: HOP,
    hops: false,
    landed: true,
  }));
  private readonly dummy = new Object3D();
  private readonly white = new Color('#ffffff');
  private readonly lamp = new Color('#ffcf5a');
  private readonly dust = new Color('#f4dca4');
  private readonly scarf = new Color();
  private readonly misses = new EventCounter();
  private readonly noon = new Color('#fff4dc');
  private readonly moon = new Color('#a9b8f5');
  private readonly seaDay = new Color('#ffffff');
  private readonly seaNight = new Color('#93a6dc');
  private boats: Boat[] = [];
  private berths: Boat[] = [];
  private special?: Mesh;
  private frame?: FerryFrame;
  private at?: Layout;
  private sized = false;
  private turnKey = '';
  private missAt = -10;
  private happyAt = -10;
  private berthAt = 0;
  private mooredAt = -10;
  private dusk = 0;

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { background: '#dff2fb', shadows: true, shadowSoftness: 3 });
    const { scene, sun, fill } = this;
    sun.intensity = 2.1;
    sun.position.set(-5, 14, 7);
    // The camera is far away and the scene small in its shadow map: without this it shades itself.
    sun.shadow.bias = -0.0015;
    sun.shadow.normalBias = 0.05;
    fill.color.set('#cfe4ff');
    fill.intensity = 0.55;
    this.sea.rotation.x = -Math.PI / 2;
    const waves = this.seaMaterial.map!;
    waves.wrapS = waves.wrapT = MirroredRepeatWrapping;
    waves.center.set(0.5, 0.5);
    waves.repeat.setScalar(AROUND / 1.5);
    this.sea.position.y = SEA;
    this.sea.receiveShadow = true;
    this.sand.rotation.x = this.flats.rotation.x = -Math.PI / 2;
    this.sand.receiveShadow = true;
    for (let n = 0; n < 3; n++) {
      const crab = makeCrab(this.kit);
      crab.castShadow = true;
      crab.visible = false;
      this.crabs.push(crab);
    }
    scene.add(
      this.sky,
      this.flats,
      this.sand,
      this.sea,
      this.scenery,
      this.fleet,
      this.fx,
      ...this.crabs,
    );
    scene.add(this.flock.birds, this.flock.scarves);
  }

  protected override layout() {
    this.sized = true;
    if (!this.frame) return;
    this.turnKey = '';
    this.sync(this.frame, true);
  }

  setState(frame: FerryFrame) {
    const last = this.frame;
    this.frame = frame;
    if (this.sized) this.sync(frame, false, last);
  }

  // ---- Bringing the scene in line with the frame --------------------------------------------------

  private sync(frame: FerryFrame, settled: boolean, last?: FerryFrame) {
    const key = `${frame.turn} ${JSON.stringify(frame.harbour)}`;
    const now = this.elapsed;
    if (key !== this.turnKey) {
      this.turnKey = key;
      this.arrive(frame, settled);
      this.misses.take(frame.misses);
      return;
    }
    if (this.misses.take(frame.misses)) this.missAt = now;
    if (frame.mood === 'happy' && last?.mood !== 'happy') this.happyAt = now + boardSeconds(frame);
    if (frame.mood !== 'happy') this.happyAt = -10;
    if (frame.moored !== last?.moored) this.mooredAt = now;
    if (!last || frame.convoy !== last.convoy) this.sail(frame, last);
  }

  /** A new crowd: another shore, empty lanes, and penguins that waddle in from the land. */
  private arrive(frame: FerryFrame, settled: boolean) {
    const at = (this.at = layoutFor(this.width, this.height, frame.harbour));
    const now = this.elapsed;
    aimFarCamera(
      this.camera,
      {
        width: at.width,
        height: at.height,
        scale: scaleOf(at),
        cx: at.width / 2,
        cy: at.height / 2,
      },
      { pitch: PITCH, distance: DISTANCE },
    );
    this.build(at, frame.harbour, settled);
    this.fleet.clear();
    this.boats = frame.convoy.map((ferry, n) => {
      const lane = this.spot(at.lanes[n]!);
      return this.boat(seatsOf(ferry), ferry.seats === 0, lane, lane, -10);
    });
    this.berths = frame.harbour.berths.map((seats, n) => {
      const berth = this.spot(at.berths[n]!);
      return this.boat(seats, false, berth, berth, -10);
    });
    this.berthAt = settled ? -10 : now;
    this.mooredAt = -10;
    this.missAt = -10;
    this.happyAt = frame.mood === 'happy' ? now : -10;
    if (this.special) this.scene.remove(this.special);
    this.special = undefined;
    if (frame.passenger) {
      this.special = makePassenger(this.kit, frame.passenger, scarfOf(0));
      this.special.castShadow = true;
      this.scene.add(this.special);
    }
    this.dress(frame);
    for (let i = 0; i < frame.n; i++) {
      const bird = this.birds[i]!;
      const spot = whereIs(frame, i);
      bird.key = JSON.stringify(spot);
      bird.landed = true;
      if (settled || this.calm || !('place' in spot)) {
        bird.startAt = -10;
        continue;
      }
      // They come from the land: from below, or from the left.
      const home = this.placeOf(at, spot.place);
      const far = at.wide ? { x: -(home.s * 4), z: 0 } : { x: 0, z: home.s * 4.5 };
      bird.x = home.x + far.x;
      bird.z = home.z + far.z;
      bird.y = 0;
      bird.s = home.s;
      bird.hops = false;
      bird.startAt = now + (spot.place % 10) * 0.02 + Math.floor(spot.place / 10) * 0.07;
      bird.lasts = 0.75;
    }
  }

  /** Everybody's scarf; the latecomers' are easy to spot. */
  private dress({ n, late }: FerryFrame) {
    const { scarves } = this.flock;
    for (let i = 0; i < n; i++)
      scarves.setColorAt(i, this.scarf.set(i >= n - late ? LATE_SCARF : scarfOf(i)));
    if (scarves.instanceColor) scarves.instanceColor.needsUpdate = true;
  }
  /** Latecomers run in from the land, past the empty quay. */
  private late(at: Layout, from: number, to: number) {
    for (let i = from; i < to; i++) {
      const { x, z, s } = this.placeOf(at, (i - from) % 10);
      this.birds[i]!.key = '';
      this.standing[i] = at.wide
        ? { x: x - 5 * s, y: 0, z: z + s, s }
        : { x, y: 0, z: z + 5 * s, s };
    }
  }

  private boat(seats: number, open: boolean, from: Spot3, to: Spot3, sailAt: number): Boat {
    const root = new Group();
    const mesh = makeFerry(this.kit, seats, open, this.frame?.harbour.cargo);
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
    this.fleet.add(root);
    return {
      root,
      mesh,
      seats: open ? 0 : seats,
      from,
      to,
      sailAt,
      x: from.x,
      z: from.z,
      s: from.s,
      y: 0,
    };
  }

  /** Ferries cast off, line up, fill or come back. */
  private sail(frame: FerryFrame, last?: FerryFrame) {
    const { at } = this;
    if (!at) return;
    const now = this.elapsed;
    const { calm } = this;
    const before = last?.convoy ?? [];
    const { convoy, harbour } = frame;
    // Ferries that were full already keep their crew; only the others wait for theirs.
    let from = 0;
    while (from < before.length && from < convoy.length && before[from]!.aboard) from++;
    for (const boat of this.boats.splice(convoy.length)) this.fleet.remove(boat.root);
    const alone = harbour.busy && convoy.length === before.length + 1;
    convoy.forEach((ferry, n) => {
      const seats = seatsOf(ferry);
      const old = this.boats[n];
      if (old) {
        if (old.seats === ferry.seats) return;
        // The seats are known now: the open deck gets its cushions.
        old.root.remove(old.mesh);
        old.mesh = makeFerry(this.kit, seats, ferry.seats === 0, harbour.cargo);
        old.mesh.castShadow = old.mesh.receiveShadow = true;
        old.root.add(old.mesh);
        old.seats = ferry.seats;
        return;
      }
      const lane = this.spot(at.lanes[n]!);
      if (calm) {
        this.boats[n] = this.boat(seats, ferry.seats === 0, lane, lane, -10);
      } else if (alone) {
        // It fills up at the quay first.
        const berth = Math.max(0, harbour.berths.indexOf(ferry.seats));
        this.boats[n] = this.boat(
          seats,
          false,
          this.spot(at.berths[berth]!),
          lane,
          now + boardSeconds(frame, n) + 0.1,
        );
      } else {
        const outside = { ...lane, x: this.edge() + lane.s * ferrySize(seats).width };
        this.boats[n] = this.boat(seats, ferry.seats === 0, outside, lane, now + n * 0.06);
      }
    });
    const done = boardSeconds(frame, from);
    if (last && frame.n > last.n) {
      this.late(at, last.n, frame.n);
      this.dress(frame);
    }
    for (let i = 0; i < frame.n; i++) {
      const bird = this.birds[i]!;
      const spot = whereIs(frame, i);
      const key = JSON.stringify(spot);
      if (key === bird.key) continue;
      const waits = 'place' in spot;
      const wasAboard = bird.key.includes('ferry');
      bird.key = key;
      const { x, y, z, s } = this.standing[i]!;
      Object.assign(bird, { x, y, z, s });
      bird.hops = !waits || wasAboard;
      bird.lasts = HOP;
      bird.landed = false;
      bird.startAt = calm
        ? -10
        : now + (waits ? (wasAboard ? (i % 10) * 0.03 : done * 0.75) : hopAt(frame, i, from));
    }
  }

  /** Where each penguin was drawn last: a new way starts there. */
  private readonly standing = Array.from({ length: MOST }, () => ({ x: 0, y: 0, z: 0, s: 1 }));

  private edge(): number {
    const { at } = this;
    return at ? ground(at, { x: at.width, y: at.height / 2 }).x : 6;
  }
  private spot({ x, y, q }: Mooring): Spot3 {
    const { x: gx, z, unit } = ground(this.at!, { x, y });
    return { x: gx, z, s: q * unit };
  }
  private placeOf(at: Layout, place: number): Spot3 {
    const { x, z, unit } = ground(at, placeAt(at, place));
    return { x, z, s: at.p * unit };
  }

  // ---- The land -------------------------------------------------------------------------------------

  private build(at: Layout, harbour: Harbour, settled: boolean) {
    const { width, height } = at;
    this.scenery.build(at, harbour, settled);
    const point = (x: number, y: number): Vector3 => {
      const spot = ground(at, { x, y } satisfies Point);
      return new Vector3(spot.x, 0, spot.z);
    };
    // The sea lies under everything.
    const middle = point(width / 2, height / 2);
    const wideBy = point(width, 0).x - point(0, 0).x;
    const deepBy = point(0, height).z - point(0, 0).z;
    this.sea.position.set(middle.x, SEA, middle.z);
    this.sea.scale.set(wideBy * AROUND, deepBy * AROUND, 1);
    this.flats.position.set(middle.x, SAND - 0.12, middle.z);
    this.flats.scale.copy(this.sea.scale);
    this.sand.position.set(middle.x, SAND, middle.z);
    this.sand.scale.set(wideBy * 1.5, deepBy * 1.5, 1);
    this.crabs.forEach((crab, n) => {
      const { x, y } = at.lanes[Math.min(n, at.lanes.length - 1)]!;
      const spot = ground(at, { x, y });
      crab.position.set(spot.x, SAND, spot.z);
      crab.scale.setScalar(Math.max(9, Math.min(width, height) * 0.032) * spot.unit);
      crab.userData['home'] = spot.x;
    });
    const reach = Math.max(wideBy, deepBy) * 0.75;
    const { camera } = this.sun.shadow;
    Object.assign(camera, { left: -reach, right: reach, top: reach, bottom: -reach });
    camera.near = 1;
    camera.far = 40;
    camera.updateProjectionMatrix();
  }

  // ---- Every frame -------------------------------------------------------------------------------------

  protected update(dt: number, t: number) {
    const { frame, at, calm } = this;
    if (!frame || !at) return;
    this.light(frame, dt);
    this.tide(frame, dt, t);
    this.floatBerths(frame, t);
    this.boats.forEach((boat, n) => this.float(boat, n, t));
    const { birds, scarves } = this.flock;
    birds.count = scarves.count = frame.n;
    for (let i = 0; i < frame.n; i++) this.move(frame, at, i, t);
    birds.instanceMatrix.needsUpdate = true;
    scarves.instanceMatrix.needsUpdate = true;
    this.glow(frame, t);
    this.surround(dt, t);
    if (!calm)
      this.seaMaterial.map!.offset.set(Math.sin(t * 0.21) * 0.012, Math.sin(t * 0.05) * 0.1);
    this.fx.update(dt);
  }

  /** What drifts on the water makes way for the ferries. */
  private surround(dt: number, t: number) {
    const boats: Afloat[] = [];
    for (const { root, x, z, s, seats } of [...this.berths, ...this.boats])
      if (root.visible) boats.push({ x, z, ...halfOf(seats, s) });
    const { sea, ebb } = this;
    this.scenery.update(
      dt,
      t,
      { y: sea.position.y, shown: sea.visible, ebb, bed: SAND + 0.06 },
      boats,
      this.calm,
      this.fx,
    );
  }

  /** Day, or the hour of the night ferry. */
  private light(frame: FerryFrame, dt: number) {
    const { sun, sky, seaMaterial } = this;
    this.dusk = this.calm ? +frame.night : approach(this.dusk, +frame.night, 3, dt);
    const { dusk } = this;
    sun.color.lerpColors(this.noon, this.moon, dusk);
    sun.intensity = 2.1 - dusk * 0.95;
    sky.intensity = 1.15 - dusk * 0.35;
    this.fill.intensity = 0.55 - dusk * 0.05;
    seaMaterial.color.lerpColors(this.seaDay, this.seaNight, dusk);
  }

  /**
   * The time as the tide: the water falls, sandbanks come up, and when it is out the ferries lie
   * on the sand and the crabs come out. A right answer brings the water back in one big wave.
   */
  private tide(frame: FerryFrame, dt: number, t: number) {
    const { calm, sea } = this;
    const goal = frame.tide === null ? 0 : 1 - frame.tide;
    const back = goal < this.ebb;
    this.ebb = calm ? goal : approach(this.ebb, goal, back ? 5 : 3, dt);
    const out = frame.tide === 0;
    if (out !== this.stranded) {
      this.stranded = out;
      this.strandedAt = t;
      if (out && !calm) for (const boat of [...this.boats, ...this.berths]) this.thud(boat);
    }
    const slosh =
      calm || out || goal < RESTLESS
        ? 0
        : Math.sin(t * 6) * 0.035 * ((goal - RESTLESS) / (1 - RESTLESS));
    sea.position.y = SEA - this.ebb * EBB + slosh;
    sea.visible = this.ebb < 0.995;
    this.crabs.forEach((crab, n) => {
      const since = t - this.strandedAt - 0.3 - n * 0.35;
      crab.visible = out && (calm || since > 0);
      if (!crab.visible || calm) return;
      const home = crab.userData['home'] as number;
      const walk = since * (n % 2 ? -1.1 : 1.1);
      crab.position.x = home + Math.sin(walk) * crab.scale.x * 5;
      crab.position.y = SAND + 0.02 + Math.abs(Math.sin(since * 13)) * crab.scale.x * 0.25;
      crab.rotation.z = Math.sin(since * 13) * 0.12;
    });
  }
  /** The height a ferry floats at: on the water, or on the sand when there is none left. */
  private afloat(): number {
    return Math.max(SAND + 0.08, this.sea.position.y);
  }
  /** Aground, a ferry leans to one side. */
  private lean(n: number, t: number): number {
    if (!this.stranded) return 0;
    const k = this.calm ? 1 : easeOutBack(clamp01((t - this.strandedAt) / 0.5));
    return (n % 2 ? -1 : 1) * 0.13 * k;
  }
  private thud({ x, z, s, seats, root }: Boat) {
    if (!root.visible) return;
    const { width } = ferrySize(seats || 10);
    const spec = this.fx.spec.reset();
    spec.shape = ParticleShape.Puff;
    spec.life = 0.7;
    spec.size = 0.7 * s;
    spec.grow = 1;
    spec.cover = 0.9;
    spec.color.copy(this.dust);
    for (let n = 0; n < 8; n++) {
      const side = (n / 7 - 0.5) * width * s;
      this.fx.emit(x + side, SAND + 0.1, z + 0.8 * s, side * 0.8, 0.5 * s, 0.7 * s);
    }
  }

  private floatBerths(frame: FerryFrame, t: number) {
    const { calm } = this;
    // The place at the quay is taken by the ferry that fills up right now.
    const taken = new Set(
      this.boats
        .filter(({ from, to, sailAt }) => from.x !== to.x && t < sailAt + SAIL * 0.55)
        .map(({ seats }) => seats),
    );
    this.berths.forEach((boat, n) => {
      const born = calm ? 1 : easeOutBack(clamp01((t - this.berthAt - n * 0.08) / 0.5));
      const shown = frame.harbour.busy
        ? frame.moored && !(frame.harbour.berths.length > 0 && taken.has(boat.seats))
        : frame.moored;
      const goal = shown ? 1 : 0;
      const pop = (boat.root.userData['pop'] as number | undefined) ?? 1;
      const next = calm || goal < pop ? goal : approach(pop, goal, 7, 1 / 60);
      boat.root.userData['pop'] = next;
      const scale = boat.to.s * born * next;
      boat.root.visible = scale > 0.01;
      const called = frame.called === null || frame.called === n;
      const nudge = called && !calm ? shake(t, this.missAt, MISS_SECONDS, 0.12) * boat.to.s : 0;
      boat.root.position.set(
        boat.to.x + nudge,
        this.afloat() + this.swell(n + 3, t) * boat.to.s,
        boat.to.z,
      );
      boat.root.scale.setScalar(Math.max(0.001, scale));
      boat.root.rotation.z = this.lean(n, t) + (calm ? 0 : Math.sin(t * 1.1 + n) * 0.012);
    });
  }
  private swell(n: number, t: number): number {
    if (this.calm || this.stranded) return 0;
    return Math.sin(t * (1.5 + this.ebb * 3) + n * 1.3) * (0.035 + this.ebb * 0.04);
  }

  private float(boat: Boat, n: number, t: number) {
    const { from, to, sailAt, root } = boat;
    const k = smooth((t - sailAt) / SAIL);
    boat.x = from.x + (to.x - from.x) * k;
    boat.z = from.z + (to.z - from.z) * k;
    boat.s = from.s + (to.s - from.s) * k;
    boat.y = this.afloat() + this.swell(n, t) * boat.s;
    root.position.set(boat.x, boat.y, boat.z);
    root.scale.setScalar(boat.s);
    root.rotation.z = this.lean(n, t) + (this.calm ? 0 : Math.sin(t * 1.1 + n * 0.8) * 0.014);
    if (k > 0.05 && k < 0.9 && !this.calm && Math.random() < 0.5) this.foam(boat);
    if (k > 0.02 && k < 1 && !this.calm && Math.random() < 0.16) this.smoke(boat);
  }
  /** A little white cloud out of the funnel. */
  private smoke({ x, y, z, s, seats }: Boat) {
    const spec = this.fx.spec.reset();
    spec.shape = ParticleShape.Puff;
    spec.life = 1.1;
    spec.size = 0.3 * s;
    spec.grow = 1.4;
    spec.alpha = 0.85;
    spec.cover = 0.6;
    spec.color.copy(this.white);
    const { width, height } = ferrySize(seats || 10);
    this.fx.emit(
      x - (width / 2 - 0.5) * s,
      y + 1.2 * s,
      z - height * 0.35 * s,
      -0.3 * s,
      0.7 * s,
      0,
    );
  }
  private foam({ x, z, s, seats }: Boat) {
    const spec = this.fx.spec.reset();
    spec.shape = ParticleShape.Disc;
    spec.life = 0.8;
    spec.size = 0.5 * s;
    spec.grow = 0.8;
    spec.alpha = 0.7;
    spec.cover = 0.9;
    spec.color.copy(this.white);
    const { width } = ferrySize(seats || 10);
    this.fx.emit(
      x + (Math.random() - 0.5) * width * s,
      SEA + 0.03,
      z + 0.9 * s * (0.6 + Math.random()),
      0,
      0,
      0.2,
    );
  }

  /** Where penguin `i` belongs now: its place on the ice, or its seat, which moves with the ferry. */
  private goal(
    frame: FerryFrame,
    at: Layout,
    i: number,
    out: { x: number; y: number; z: number; s: number },
  ) {
    const spot = whereIs(frame, i);
    if ('place' in spot) {
      const { x, z, s } = this.placeOf(at, spot.place);
      out.x = x;
      out.y = 0;
      out.z = z;
      out.s = s;
      return;
    }
    const boat = this.boats[spot.ferry];
    if (!boat) return;
    const seat = seatDeep(boat.seats || spot.of, spot.seat);
    out.x = boat.x + seat.x * boat.s;
    out.y = boat.y + DECK * boat.s;
    out.z = boat.z + (seat.z + 0.08) * boat.s;
    out.s = boat.s;
  }
  private readonly aim = { x: 0, y: 0, z: 0, s: 1 };

  private move(frame: FerryFrame, at: Layout, i: number, t: number) {
    const { dummy, calm, aim } = this;
    const bird = this.birds[i]!;
    this.goal(frame, at, i, aim);
    const waits = bird.key.includes('place');
    const k = clamp01((t - bird.startAt) / bird.lasts);
    const go = smooth(k);
    const x = bird.x + (aim.x - bird.x) * go;
    const z = bird.z + (aim.z - bird.z) * go;
    const s = bird.s + (aim.s - bird.s) * go;
    let y = bird.y + (aim.y - bird.y) * go;
    let roll = 0;
    let turn = 0;
    let squash = 1;
    const moving = k > 0 && k < 1;
    if (moving && bird.hops) {
      const far = Math.hypot(aim.x - bird.x, aim.z - bird.z);
      y += Math.sin(k * Math.PI) * Math.min(0.5 * s + far * 0.16, 1.5 * s);
      roll = Math.sin(k * Math.PI) * -0.25 * Math.sign(aim.x - bird.x);
    } else if (moving) {
      // Left foot, right foot.
      roll = Math.sin(t * 17 + i) * 0.16;
      y += Math.abs(Math.sin(t * 17 + i)) * 0.06 * s;
    }
    if (k >= 1 && !bird.landed) {
      bird.landed = true;
      if (bird.hops && !calm && i % 2 === 0) this.puff(x, y, z, s);
    }
    if (!calm) {
      if (bird.hops) squash = impactSquash(t, bird.startAt + bird.lasts, 0.2, 0.35);
      if (!moving) {
        turn = Math.sin(t * 0.7 + i * 2.1) * 0.16;
        // Now and then somebody cannot wait any longer.
        const beat = (t * 0.45 + i * 0.373) % 7;
        if (waits && beat < 0.4) y += Math.sin((beat / 0.4) * Math.PI) * 0.16 * s;
        // The ferries hit the sand: everybody jumps.
        const bump = (t - this.strandedAt - (i % 5) * 0.05) / 0.45;
        if (this.stranded && bump > 0 && bump < 1) y += Math.sin(bump * Math.PI) * 0.45 * s;
        const since = t - this.happyAt;
        if (this.happyAt > 0 && since > 0 && since < 2.6 && !waits)
          y += Math.abs(Math.sin(since * 7 + i * 0.6)) * 0.22 * s;
      }
      const no = t - this.missAt;
      if (no > 0 && no < MISS_SECONDS && waits)
        turn += Math.sin(no * 16) * 0.55 * (1 - no / MISS_SECONDS);
    }
    const last = this.standing[i]!;
    last.x = x;
    last.y = y;
    last.z = z;
    last.s = s;
    const special = i === 0 && this.special ? this.special : null;
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, turn, roll);
    dummy.scale.set(s / Math.sqrt(squash), s * squash, s / Math.sqrt(squash));
    if (special) {
      special.position.copy(dummy.position);
      special.rotation.copy(dummy.rotation);
      special.scale.copy(dummy.scale).multiplyScalar(1.12);
      if (!calm && Math.random() < 0.06) this.twinkle(x, y + s, z, s);
      dummy.scale.setScalar(0);
    }
    dummy.updateMatrix();
    this.flock.birds.setMatrixAt(i, dummy.matrix);
    this.flock.scarves.setMatrixAt(i, dummy.matrix);
  }

  private puff(x: number, y: number, z: number, s: number) {
    const spec = this.fx.spec.reset();
    spec.shape = ParticleShape.Puff;
    spec.life = 0.45;
    spec.size = 0.4 * s;
    spec.grow = 0.6;
    spec.cover = 0.7;
    spec.color.copy(this.white);
    for (const side of [-1, 1])
      this.fx.emit(
        x + side * 0.25 * s,
        y + 0.05 * s,
        z + 0.2 * s,
        side * 0.9 * s,
        0.4 * s,
        0.4 * s,
      );
  }
  private twinkle(x: number, y: number, z: number, s: number) {
    const spec = this.fx.spec.reset();
    spec.shape = ParticleShape.Sparkle;
    spec.life = 0.8;
    spec.size = 0.5 * s;
    spec.color.copy(this.lamp);
    this.fx.emit(
      x + (Math.random() - 0.5) * 1.4 * s,
      y + (Math.random() - 0.2) * s,
      z + 0.4 * s,
      0,
      0.4 * s,
      0,
    );
  }

  /** Lamps at the bows and light in the doors of the igloos, at night. */
  private glow(_: FerryFrame, t: number) {
    const { dusk, calm } = this;
    let slot = 0;
    const light = (x: number, y: number, z: number, size: number, alpha: number) => {
      if (slot >= LAMPS) return;
      const beat = calm ? 1 : 0.92 + 0.08 * Math.sin(t * 6 + slot * 2.1);
      this.fx.pin(slot++, x, y, z, size, this.lamp, alpha * beat * dusk);
    };
    for (const { x, y, z } of this.scenery.lights) light(x, y, z, 1.6, 0.75);
    for (const { root, x, y, z, s, seats } of [...this.berths, ...this.boats]) {
      if (!root.visible) continue;
      const { width } = ferrySize(seats || 10);
      light(x + (width / 2 - 0.3) * s, y + (DECK + 0.5) * s, z, 2 * s, 0.7);
    }
    while (slot < LAMPS) this.fx.pin(slot++, 0, 0, 0, 0, this.lamp, 0);
  }

  override dispose() {
    this.scenery.dispose();
    this.seaMaterial.map?.dispose();
    this.sand.geometry.dispose();
    this.sandMaterial.dispose();
    this.flats.geometry.dispose();
    this.flats.material.dispose();
    super.dispose();
    this.kit.dispose();
  }
}
