import {
  CanvasTexture,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  PMREMGenerator,
  SRGBColorSpace,
  Vector3,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { storedHeroLook } from '../../core/players/hero';
import { buildHero, type HeroModel } from '../../shared/three/hero/hero';
import { approach, clamp01, EventCounter, shake, smooth } from '../../shared/three/motion';
import { ParticleShape, ParticleSystem } from '../../shared/three/particles';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { Kit } from '../../shared/three/toy-kit';
import type { ExpressFrame } from './express-frame';
import {
  CAMERA,
  cameraPlace,
  CAR,
  carX,
  engineX,
  PLATFORM,
  RIDER,
  unproject,
  type View,
  viewFor,
  wagonX,
  waitPitch,
  waitX,
} from './express-layout';
import { CAR_COLORS } from './express-map';
import { buildLuggage, buildPassenger } from './express-passengers';
import {
  buildCloud,
  buildSteamBank,
  buildExtra,
  buildLandmark,
  buildPole,
  buildStation,
  buildTree,
  buildTuft,
  type Land,
  LANDS,
  type StationModel,
} from './express-scenery';
import { isAnimal } from './express-things';
import { buildCar, buildEngine, buildWagon, type EngineModel, type Rolling } from './express-train';

/** The darker shade of each carriage, for its ends and wheels. */
const CAR_SHADES = ['#8e2219', '#1f4d8c', '#9a6c00', '#1f6640', '#54358c'] as const;
const CONFETTI = ['#ff6f91', '#ffd35c', '#6fc3e8', '#8fd46b', '#b98be0', '#ff9f4a'] as const;
/** From the whistle to the first turn of a wheel. */
const WHISTLE = 0.55;
const SPEED = 5.4;
/** The steam drifts over the picture, the train changes behind it, and it drifts on. */
const COVER = 0.42;
const COVERED = 0.95;
/** How long the train rolls into the next station once it can be seen again. */
const ROLL_IN = 1.15;
const HOP = 0.42;
/** Far enough that nothing pops up at the edge of a wide picture. */
const FIELD = 34;
const SLEEPERS = 90;
const SLEEPER = 0.5;

/** Something on the meadow that comes round again. */
interface Prop {
  readonly mesh: Mesh;
  readonly x: number;
}
/** A passenger or a piece of luggage, hopping between the platform and the train. */
interface Actor {
  readonly key: string;
  readonly root: Group;
  readonly bag: boolean;
  readonly from: Vector3;
  readonly to: Vector3;
  since: number;
  lift: number;
}

/**
 * The Riddle Express in 3D: a steam train at the platform of a little station, seen from the
 * side, so the engine is always the front. The game's frame says who sits where; the world lets
 * them hop in, and once every clue is kept the whistle blows, the signal turns green and the
 * land rolls past. Between two stops a bank of steam hides everything, and the next one appears.
 */
export class ExpressWorld extends Stage implements StateWorld<ExpressFrame> {
  private readonly kit = new Kit();
  private readonly train = new Group();
  private readonly engine: EngineModel;
  private readonly wagon: Rolling;
  private readonly cars: Rolling[];
  private readonly people = new Group();
  private readonly land = new Group();
  private readonly hills = new Group();
  private readonly landmark = new Group();
  private readonly clouds: Mesh[];
  private readonly meadow: Mesh;
  private readonly lawn: Mesh;
  private readonly sleepers: InstancedMesh;
  private readonly steam = buildSteamBank();
  private readonly fx = new ParticleSystem({ capacity: 900 });
  private hero?: HeroModel;

  private station?: StationModel;
  private props: Prop[] = [];
  private actors: Actor[] = [];
  private shownLand = -1;
  private shownStation = '';

  /** What the picture shows now, and what waits behind the steam. */
  private frame?: ExpressFrame;
  private coming?: ExpressFrame;
  private view: View = viewFor(0, 0, { mode: 'seat', size: 3, side: 'left' });
  private coverAt = -100;
  private swapped = true;
  private rollAt = -100;
  private rideAt = -100;
  private slipAt = -100;
  private cheerAt = -100;
  private spokeAt = -100;
  private speed = 0;
  private way = 0;
  private stationAt = 0;
  private puffs = 0;
  private sparks = 0;
  private signal = 0;
  private readonly cheers = new EventCounter();
  private readonly slips = new EventCounter();
  private readonly probe = new Vector3();
  private readonly matrix = new Matrix4();

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, {
      fov: CAMERA.fov,
      shadows: true,
      shadowSoftness: 3,
      toneMapping: 'neutral',
      exposure: 1,
      background: '#bfe4f7',
    });
    const { scene, kit } = this;
    this.sun.color.set('#fff2d8');
    this.sun.intensity = 2.5;
    this.sun.position.set(-4, 9, 8);
    const { shadow } = this.sun;
    shadow.camera.left = -9;
    shadow.camera.right = 9;
    shadow.camera.top = 6;
    shadow.camera.bottom = -6;
    shadow.camera.near = 2;
    shadow.camera.far = 24;
    shadow.mapSize.set(2048, 2048);
    shadow.bias = -0.0005;
    shadow.normalBias = 0.02;
    this.fill.intensity = 0.75;
    const studio = new PMREMGenerator(this.renderer);
    scene.environment = studio.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.5;
    studio.dispose();

    // The meadow behind the line, the lawn before it, the ballast, rails and sleepers.
    this.meadow = this.floor(FIELD * 2, 6.4, 0, -0.1, -3.9);
    this.lawn = this.floor(FIELD * 2, 12, 0, -0.8, 6.6);
    const bed = kit.bake('line', () => {
      const g = new Group();
      const stone = kit.mat('#b9a184');
      const bank = new Mesh(kit.cylinder, stone);
      bank.rotation.z = Math.PI / 2;
      bank.scale.set(0.62, FIELD * 2, 1.06);
      bank.position.y = -0.67;
      g.add(bank);
      for (const z of [-0.32, 0.36]) {
        const rail = kit.rod(
          kit.mat('#7d7472'),
          new Vector3(-FIELD, -0.012, z),
          new Vector3(FIELD, -0.012, z),
          0.028,
        );
        g.add(rail);
      }
      return g;
    });
    bed.receiveShadow = true;
    this.sleepers = new InstancedMesh(
      kit.shape('sleeper', () => kit.cylinder.clone()),
      kit.mat('#77563d'),
      SLEEPERS,
    );
    for (let index = 0; index < SLEEPERS; index++) {
      this.matrix.makeRotationX(Math.PI / 2);
      this.matrix.scale(this.probe.set(0.085, 1.16, 0.03));
      this.matrix.setPosition((index - SLEEPERS / 2) * SLEEPER, -0.05, 0.02);
      this.sleepers.setMatrixAt(index, this.matrix);
    }
    this.sleepers.frustumCulled = false;

    this.engine = buildEngine(kit);
    this.wagon = buildWagon(kit);
    this.cars = CAR_COLORS.map((color, index) => buildCar(kit, color, CAR_SHADES[index]!));
    this.train.add(this.engine.root, this.wagon.root, ...this.cars.map((car) => car.root));
    this.clouds = [0, 1, 2].map(() => buildCloud(kit));
    this.steam.visible = false;
    scene.add(
      this.hills,
      this.landmark,
      ...this.clouds,
      this.land,
      bed,
      this.sleepers,
      this.train,
      this.people,
      this.steam,
      this.fx,
    );
  }

  private floor(wide: number, deep: number, x: number, y: number, z: number): Mesh {
    const mesh = new Mesh(this.kit.plane, this.kit.mat('#8fcf6a'));
    mesh.rotation.x = -Math.PI / 2;
    mesh.scale.set(wide, deep, 1);
    mesh.position.set(x, y, z);
    mesh.receiveShadow = true;
    this.scene.add(mesh);
    return mesh;
  }

  // ---- The frame -------------------------------------------------------------------------------------

  setState(frame: ExpressFrame) {
    const now = this.elapsed;
    if (!this.frame) {
      this.show(frame);
      this.cheers.take(frame.cheers);
      this.slips.take(frame.slips);
      return;
    }
    const known = this.coming ?? this.frame;
    if (frame.riddle !== known.riddle) {
      // The next stop: behind the steam everything changes at once.
      if (this.calm) this.show(frame);
      else {
        this.coming = frame;
        this.coverAt = now;
        this.swapped = false;
      }
      this.cheers.take(frame.cheers);
      this.slips.take(frame.slips);
      return;
    }
    if (this.coming) {
      this.coming = frame;
      return;
    }
    const before = this.frame;
    this.frame = frame;
    if (frame.speaking && (frame.speaking !== before.speaking || frame.slips !== before.slips))
      this.spokeAt = now;
    if (this.slips.take(frame.slips)) this.slipAt = now;
    if (this.cheers.take(frame.cheers)) {
      this.cheerAt = now;
      this.rideAt = now;
      this.celebrate(frame);
    }
    this.seatAll(frame, false);
  }

  /** Builds a stop from nothing: its land, its station, the train and everybody in it. */
  private show(frame: ExpressFrame) {
    this.frame = frame;
    this.coming = undefined;
    this.speed = 0;
    this.stationAt = 0;
    this.signal = 0;
    this.rideAt = -100;
    this.buildLand(frame);
    this.reframe();
    const { mode, size, side } = frame;
    const turned = side === 'left' ? 0 : Math.PI;
    this.engine.root.rotation.y = turned;
    this.wagon.root.visible = mode === 'square';
    this.cars.forEach((car, index) => {
      car.root.visible = mode === 'seat' && index < size;
      car.root.position.x = carX(this.view, index);
      car.root.rotation.y = turned;
    });
    this.engine.root.position.x = engineX(this.view);
    this.wagon.root.position.x = wagonX(this.view);
    this.cast(frame);
    this.seatAll(frame, true);
    if (frame.riding) this.rideAt = this.elapsed - WHISTLE;
  }

  /** The people of this stop. */
  private cast(frame: ExpressFrame) {
    this.people.clear();
    this.hero?.dispose();
    this.hero = undefined;
    this.actors = [...frame.riders, ...frame.bags].map(({ thing }) => {
      const root = new Group();
      const bag = thing !== 'you' && !isAnimal(thing);
      if (thing === 'you') {
        this.hero = buildHero(this.kit, storedHeroLook(storage(this.host)));
        this.hero.root.scale.setScalar(1.06);
        root.add(this.hero.root);
      } else
        root.add(isAnimal(thing) ? buildPassenger(this.kit, thing) : buildLuggage(this.kit, thing));
      this.people.add(root);
      return {
        key: thing,
        root,
        bag,
        from: new Vector3(),
        to: new Vector3(),
        since: -100,
        lift: 0,
      };
    });
  }

  /** Sends everybody to their place; whoever changes it hops there. */
  private seatAll(frame: ExpressFrame, atOnce: boolean) {
    const placed = [...frame.riders, ...frame.bags];
    const tight = Math.min(1, waitPitch(this.view, frame.spots) / 0.98);
    placed.forEach(({ thing, car, wait }) => {
      const actor = this.actors.find((one) => one.key === thing);
      if (!actor) return;
      const to = this.probe;
      if (car === null) to.set(waitX(this.view, wait, frame.spots), PLATFORM.y, PLATFORM.z);
      else if (actor.bag) to.set(carX(this.view, car), CAR.roof + 0.04, 0.05);
      else to.set(carX(this.view, car), CAR.floor + 0.03, 0.1);
      const size = actor.bag ? (car === null ? 0.95 : 0.86) : RIDER * (car === null ? 1.16 : 1);
      actor.root.userData['size'] = size * (car === null ? tight : 1);
      if (atOnce || this.calm) {
        actor.since = -100;
        actor.from.copy(to);
        actor.to.copy(to);
      } else if (!actor.to.equals(to)) {
        actor.from.copy(actor.root.position);
        actor.to.copy(to);
        actor.since = this.elapsed;
      }
    });
  }

  // ---- The land ----------------------------------------------------------------------------------------

  private buildLand(frame: ExpressFrame) {
    const { kit } = this;
    const nr = frame.stop % LANDS.length;
    const land = LANDS[nr]!;
    const stop = `${nr}-${frame.big}`;
    if (stop !== this.shownStation) {
      this.shownStation = stop;
      if (this.station) this.scene.remove(this.station.root);
      this.station = buildStation(
        kit,
        frame.big,
        frame.big ? '#8a5fd0' : ['#c8653a', '#4f79b8', '#a8703a', '#3a9a94'][nr % 4]!,
        FIELD,
      );
      this.scene.add(this.station.root);
    }
    if (nr === this.shownLand) return;
    this.shownLand = nr;
    this.meadow.material = kit.mat(land.ground, { roughness: 0.95 });
    this.lawn.material = kit.mat(land.lawn, { roughness: 0.95 });
    this.paintSky(land);

    this.hills.clear();
    for (const [x, y, wide, high, z, near] of [
      [-13, 0, 6.5, 1.5, -10, false],
      [-4.5, 0, 5.2, 1.15, -10, false],
      [4.6, 0, 6, 1.4, -10, false],
      [13.5, 0, 6.4, 1.2, -10, false],
      [-9.5, 0, 5, 0.72, -8.4, true],
      [0.6, 0, 4.6, 0.55, -8.4, true],
      [9.8, 0, 5.4, 0.78, -8.4, true],
      [18, 0, 5, 0.6, -8.4, true],
      [-18, 0, 5, 0.6, -8.4, true],
    ] as const)
      this.hills.add(
        kit.blob(kit.mat(near ? land.near : land.far, { roughness: 1 }), wide, high, 1, x, y, z),
      );
    this.landmark.clear();
    this.landmark.add(buildLandmark(kit, land.landmark));

    this.land.clear();
    this.props = [];
    const plant = (mesh: Mesh, x: number, y: number, z: number, scale: number, turn = 0) => {
      mesh.position.set(x, y, z);
      mesh.scale.setScalar(scale);
      mesh.rotation.y = turn;
      this.land.add(mesh);
      this.props.push({ mesh, x });
    };
    const spread = (index: number, count: number) => (index / count - 0.5) * 2 * FIELD * 0.94;
    for (let n = 0; n < 20; n++)
      plant(
        buildTree(kit, land.tree),
        spread(n, 20) + ((n * 37) % 11) * 0.17,
        -0.1,
        -4.6 - ((n * 29) % 17) * 0.13,
        0.86 + ((n * 13) % 7) * 0.06,
        n * 1.7,
      );
    for (let n = 0; n < 8; n++)
      plant(buildExtra(kit, land.extra), spread(n, 8) + 2.3, -0.1, -3.5 - (n % 3) * 0.3, 0.9);
    for (let n = 0; n < 12; n++) plant(buildPole(kit), spread(n, 12) + 1.1, -0.1, -1.35, 1);
    for (let n = 0; n < 44; n++) {
      const front = n % 2 === 0;
      plant(
        buildTuft(kit, n % 4),
        spread(n, 44),
        front ? -0.8 : -0.1,
        front ? 1.5 + ((n * 7) % 9) * 0.28 : -1.1 - ((n * 5) % 7) * 0.3,
        1 + (n % 3) * 0.2,
        n,
      );
    }
  }

  private paintSky({ sky }: Land) {
    const canvas = this.host.ownerDocument.createElement('canvas');
    canvas.width = 2;
    canvas.height = 128;
    const context = canvas.getContext('2d');
    if (!context) return;
    const paint = context.createLinearGradient(0, 0, 0, 128);
    paint.addColorStop(0, sky[0]);
    paint.addColorStop(0.55, sky[1]);
    context.fillStyle = paint;
    context.fillRect(0, 0, 2, 128);
    const old = this.scene.background;
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    this.scene.background = texture;
    if (old instanceof CanvasTexture) old.dispose();
  }

  // ---- The camera --------------------------------------------------------------------------------------------

  protected override layout(aspect: number) {
    super.layout(aspect);
    this.reframe();
    if (this.frame) {
      this.engine.root.position.x = engineX(this.view);
      this.wagon.root.position.x = wagonX(this.view);
      this.cars.forEach((car, index) => (car.root.position.x = carX(this.view, index)));
      this.seatAll(this.frame, true);
      this.moveActors(this.elapsed);
    }
  }

  private reframe() {
    const { width, height, camera, frame } = this;
    this.view = viewFor(width, height, {
      mode: frame?.mode ?? 'seat',
      size: frame?.size ?? 3,
      side: frame?.side ?? 'left',
      bags: !!frame?.bags.length,
    });
    const { x, y, z } = cameraPlace(this.view);
    camera.position.set(x, y, z);
    camera.lookAt(0, 0, 0);
    camera.setViewOffset(width, height, 0, this.view.shift, width, height);
    camera.updateMatrixWorld();

    // Hills, clouds and the landmark fill whatever sky the picture has.
    const sky = Math.max(0.9, unproject(this.view, 0, 0, -9).y);
    this.hills.scale.y = Math.min(1.9, sky * 0.42);
    const edge = unproject(this.view, width, height * 0.3, -7.4).x;
    this.landmark.position.set(edge * 0.56, -0.1, -7.2);
    this.landmark.scale.setScalar(Math.min(1.35, sky * 0.36));
    this.clouds.forEach((cloud, index) => {
      const at = unproject(
        this.view,
        width * ([0.16, 0.52, 0.87][index] ?? 0.5),
        height * ([0.1, 0.055, 0.13][index] ?? 0.1),
        -9.4,
      );
      cloud.position.set(at.x, at.y, -9.4);
      cloud.scale.setScalar(Math.min(1, sky * 0.24));
    });
  }

  // ---- Every frame ---------------------------------------------------------------------------------------------

  protected update(dt: number, t: number) {
    const { frame, calm, view } = this;
    if (!frame) return;
    this.passSteam(t);
    const shown = this.frame!;
    const sign = view.side === 'left' ? 1 : -1;

    // The train picks up speed after its whistle; the land goes the other way.
    const age = t - this.rideAt;
    const riding = shown.riding && !calm;
    const wanted = riding && age > WHISTLE ? SPEED * smooth((age - WHISTLE) / 2.6) : 0;
    this.speed = riding ? wanted : approach(this.speed, 0, 5, dt);
    const rolling = t - this.rollAt;
    let step = this.speed * dt;
    if (rolling < ROLL_IN + dt && !riding) {
      // Rolling in: the platform comes to rest under everybody.
      const share = clamp01(rolling / ROLL_IN);
      const left = 3.1 * (1 - share) ** 2;
      const next = -left * sign;
      step = Math.abs(next - this.stationAt);
      this.stationAt = next;
    } else if (riding) this.stationAt += step * sign;
    this.way += step;
    this.moveLand(sign);

    const roll = this.way;
    this.engine.roll(roll);
    this.wagon.roll(roll);
    for (const car of this.cars) if (car.root.visible) car.roll(roll);

    // The engine breathes at the platform, chugs under way and coughs when a clue is not kept.
    const chug = this.speed / SPEED;
    const idle = calm ? 0 : Math.sin(t * 5.2) * 0.004;
    this.engine.boiler.position.y =
      idle + (calm ? 0 : Math.abs(Math.sin(roll * 3.8)) * 0.018 * chug);
    this.engine.root.position.y = calm ? 0 : shake(t, this.slipAt, 0.5, 0.025);
    this.cars.forEach((car, index) => {
      car.root.position.y = calm
        ? 0
        : Math.max(0, Math.sin(roll * 2.4 - index * 0.9)) * 0.022 * chug;
      car.root.rotation.z = calm ? 0 : Math.sin(roll * 1.7 - index * 0.8) * 0.006 * chug;
    });

    this.moveActors(t);
    this.moveStation(dt, t, shown);
    this.smoke(dt, t, shown);
    this.fx.update(dt);
  }

  /** The steam drifts past; when it hides everything, the next stop is built behind it. */
  private passSteam(t: number) {
    const age = t - this.coverAt;
    const { steam } = this;
    steam.visible = age < COVERED;
    if (!this.swapped && age >= COVER) {
      this.swapped = true;
      if (this.coming) this.show(this.coming);
      this.rollAt = t;
    }
    if (!steam.visible) return;
    const z = PLATFORM.front + 0.5;
    const low = unproject(this.view, 0, this.view.height, z);
    const high = unproject(this.view, this.view.width, 0, z);
    const wide = high.x - low.x;
    steam.scale.set((wide * 1.3) / 9, (high.y - low.y) / 4.4, 1);
    steam.material.uniforms['drift'].value = -age * 0.9;
    const sign = this.view.side === 'left' ? 1 : -1;
    const share = age < COVER ? age / COVER - 1 : (age - COVER) / (COVERED - COVER);
    steam.position.set(share * wide * 1.28 * sign, (low.y + high.y) / 2 + 0.05, z);
  }

  private moveLand(sign: number) {
    const way = this.way * sign;
    const wrap = FIELD * 1.88;
    for (const { mesh, x } of this.props) {
      const at = x + way;
      mesh.position.x = ((((at + wrap / 2) % wrap) + wrap) % wrap) - wrap / 2;
    }
    this.sleepers.position.x = way % SLEEPER;
    this.hills.position.x = Math.sin(way * 0.02) * 2.4;
    if (this.station) this.station.root.position.x = this.stationAt;
  }

  private moveActors(t: number) {
    const { calm, frame } = this;
    if (!frame) return;
    this.actors.forEach((actor, index) => {
      const { root, from, to, key } = actor;
      const share = calm ? 1 : clamp01((t - actor.since) / HOP);
      root.position.lerpVectors(from, to, smooth(share));
      if (share < 1) root.position.y += Math.sin(share * Math.PI) * 0.85;
      const picked = frame.picked === key;
      actor.lift = approach(actor.lift, picked ? 1 : 0, 14, 1 / 60);
      root.position.y += actor.lift * 0.13;
      // Everybody looks about; whoever speaks up hops, and all are glad when the train leaves.
      const talks = frame.speaking === key ? t - this.spokeAt : 100;
      const glad = t - this.cheerAt;
      let squash = 1;
      if (!calm) {
        if (talks < 1.8) root.position.y += Math.abs(Math.sin(talks * 7)) * 0.15 * (1 - talks / 2);
        if (glad > 0 && glad < 1.6)
          root.position.y += Math.abs(Math.sin(glad * 6 + index)) * 0.07 * (1 - glad / 1.6);
        squash = 1 + Math.sin(t * 2.2 + index * 1.7) * 0.012;
        const landed = t - actor.since - HOP;
        if (landed > 0 && landed < 0.24) squash -= Math.sin((landed / 0.24) * Math.PI) * 0.14;
        root.rotation.y = Math.sin(t * 0.7 + index * 2.1) * 0.16;
        root.rotation.z = actor.lift * Math.sin(t * 9) * 0.05;
      } else root.rotation.set(0, 0, 0);
      const size = root.userData['size'] as number;
      root.scale.set(size * (2 - squash), size * squash, size * (2 - squash));
      // Aboard, everybody rides along with their carriage.
      if (share === 1 && to.y > 0) {
        const car = this.cars[this.carAt(to.x)];
        if (car) root.position.y += car.root.position.y;
      }
    });
    this.hero?.animate(t, calm, t - this.cheerAt < 2 ? 1 : 0.2);
  }
  private carAt(x: number): number {
    return this.cars.findIndex(
      (car) => car.root.visible && Math.abs(car.root.position.x - x) < 0.1,
    );
  }

  private moveStation(dt: number, t: number, frame: ExpressFrame) {
    const { station, calm } = this;
    if (!station) return;
    const go = frame.riding ? 1 : 0;
    this.signal = calm ? go : approach(this.signal, go, 9, dt);
    // The signal stands before the engine, wherever that is.
    const signal = station.root.getObjectByName('signal')!;
    const front = this.view.side === 'left' ? -1 : 1;
    const nose = engineX(this.view) + front * 0.62;
    signal.position.x = nose;
    station.arm.rotation.z = this.signal * 0.75;
    station.red.scale.setScalar(0.055 * (1 - this.signal * 0.55));
    station.green.scale.setScalar(0.055 * (0.45 + this.signal * 0.75));
    // With a clock, its hand goes round once; without one it shows a lazy ten past ten.
    const share = frame.clock;
    station.hand.rotation.z = share === null ? -1.05 : -(1 - share) * Math.PI * 2;
    const near = share !== null && share < 0.2 && !calm;
    station.hand.scale.setScalar(near ? 1 + Math.sin(t * 9) * 0.12 : 1);
  }

  // ---- Steam ----------------------------------------------------------------------------------------------------------

  private place(at: readonly [number, number, number]): Vector3 {
    return this.engine.root.localToWorld(this.probe.set(...at));
  }

  private smoke(dt: number, t: number, frame: ExpressFrame) {
    if (this.calm) return;
    const { fx, speed } = this;
    const sign = this.view.side === 'left' ? 1 : -1;
    const chug = speed / SPEED;
    this.puffs += dt * (1.5 + chug * 6.5 + (frame.steam ? 2 : 0));
    while (this.puffs > 1) {
      this.puffs--;
      const at = this.place(this.engine.chimney);
      const spec = fx.spec.reset();
      spec.shape = ParticleShape.Smoke;
      spec.life = 1.3 + chug * 0.5;
      spec.size = 0.2 + chug * 0.12;
      spec.grow = 2 + chug;
      spec.fall = -0.18;
      spec.drag = 0.8;
      spec.alpha = 0.82;
      spec.fadeIn = 0.08;
      spec.cover = 1;
      spec.color.set(frame.steam ? '#fff0b8' : '#ffffff');
      fx.emit(
        at.x + (Math.random() - 0.5) * 0.05,
        at.y,
        at.z,
        sign * (0.12 + speed * 0.42) + (Math.random() - 0.5) * 0.15,
        0.75 + chug * 0.5,
        0,
      );
    }
    // The whistle, long and white.
    const since = t - this.rideAt;
    if (frame.riding && since > 0.05 && since < WHISTLE + 0.25)
      this.jet(this.engine.whistle, '#ffffff', 0, 1.7);
    // Steam hisses out by the wheels as it starts.
    if (frame.riding && since > WHISTLE && since < WHISTLE + 0.7) {
      this.jet([-0.86, 0.2, 0.42], '#ffffff', 0.6, 0.12);
    }
    // A cough, when somebody has to say their clue again.
    const cough = t - this.slipAt;
    if (cough > 0 && cough < 0.32) this.jet(this.engine.chimney, '#b9b4bd', 0, 0.7);
    // Full steam: sparks from the chimney.
    if (frame.steam) {
      this.sparks += dt * (4 + chug * 16);
      while (this.sparks > 1) {
        this.sparks--;
        const at = this.place(this.engine.chimney);
        const spec = fx.spec.reset();
        spec.shape = ParticleShape.Sparkle;
        spec.life = 0.9;
        spec.size = 0.12;
        spec.twinkle = 1;
        spec.fall = 1.1;
        spec.color.set(Math.random() < 0.5 ? '#ffcf3a' : '#ff9d2e');
        fx.emit(
          at.x,
          at.y,
          at.z + 0.05,
          sign * speed * 0.4 + (Math.random() - 0.5),
          1.3 + Math.random(),
          0.2,
        );
      }
    }
  }

  private jet(at: readonly [number, number, number], color: string, out: number, up: number) {
    const from = this.place(at);
    const spec = this.fx.spec.reset();
    spec.shape = ParticleShape.Smoke;
    spec.life = 0.65;
    spec.size = 0.1;
    spec.grow = 4;
    spec.drag = 1.6;
    spec.alpha = 0.75;
    spec.cover = 1;
    spec.color.set(color);
    this.fx.emit(
      from.x,
      from.y,
      from.z,
      (Math.random() - 0.5) * 0.6,
      up + Math.random() * 0.4,
      out + Math.random() * 0.3,
    );
  }

  private celebrate(frame: ExpressFrame) {
    if (this.calm) return;
    const { fx, view } = this;
    const count = frame.big ? 130 : 60;
    for (let piece = 0; piece < count; piece++) {
      const spec = fx.spec.reset();
      spec.shape = frame.big && piece % 4 === 0 ? ParticleShape.Star : ParticleShape.Crumb;
      spec.life = 1.7 + Math.random() * 1.1;
      spec.size = 0.1 + Math.random() * 0.07;
      spec.fall = 2.6;
      spec.drag = 1.1;
      spec.cover = 1;
      spec.color.set(CONFETTI[piece % CONFETTI.length]!);
      const x = (Math.random() - 0.5) * view.length;
      fx.emit(
        x,
        1.4 + Math.random() * 0.5,
        0.7,
        (Math.random() - 0.5) * 2,
        2.2 + Math.random() * 1.6,
        0.4,
      );
    }
  }

  override dispose() {
    this.scene.environment?.dispose();
    if (this.scene.background instanceof CanvasTexture) this.scene.background.dispose();
    this.hero?.dispose();
    super.dispose();
    this.kit.dispose();
  }
}

function storage(host: HTMLElement): Storage | undefined {
  try {
    return host.ownerDocument.defaultView?.localStorage;
  } catch {
    // Storage is blocked: the hero wears the default look.
    return undefined;
  }
}
