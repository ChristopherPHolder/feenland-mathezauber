import {
  Color,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  PMREMGenerator,
  Quaternion,
  Vector3,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { storedHeroLook } from '../../core/players/hero';
import { buildHero, type HeroModel } from '../../shared/three/hero/hero';
import {
  approach,
  clamp01,
  easeOut,
  easeOutBack,
  EventCounter,
  smooth,
} from '../../shared/three/motion';
import { ParticleShape, ParticleSystem } from '../../shared/three/particles';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { Kit } from '../../shared/three/toy-kit';
import { buildEnvelope, type DragonPose, PostDragon } from './post-dragon';
import { HOUSE_LOOKS } from './post-art';
import type { Flying, PostFrame } from './post-frame';
import { buildRainbow, CompassSigns, onRainbow, StopBadges } from './post-marks';
import { buildHouse, type HouseModel } from './post-houses';
import {
  buildChevron,
  buildCloud,
  buildDuck,
  buildFlag,
  buildGarden,
  buildGoal,
  buildGround,
  buildMillPole,
  buildMillWheel,
  buildOffice,
  buildPointer,
  buildPond,
  buildSign,
  Cat,
  fieldX,
  fieldZ,
  HALF,
  Rain,
  TILE,
} from './post-scenery';
import { buildUmbrella, openUmbrella, PostStorm } from './post-storm';
import {
  type Field,
  type Heading,
  houseAt,
  isMove,
  next,
  same,
  SIZE,
  type Villager,
  type Village,
} from './post-village';

const DEG = Math.PI / 180;
/** How steeply the child looks down: fields stay countable, fronts and doors stay visible. */
const TILT = 57 * DEG;
const FOV = 26;
/** How high the dragon flies over a garden, and how far above a roof. */
const CRUISE = 0.5;
const OVER_ROOF = 0.32;
/** In front of a door or on the pad it stands to the front of the field. */
const PORCH: Readonly<Record<'house' | 'office', readonly [number, number]>> = {
  house: [-0.36, 0.5],
  office: [0, 0.5],
};
const CONFETTI = ['#ff6f91', '#ffd35c', '#6fc3e8', '#8fd46b', '#b98be0', '#ff9f4a'] as const;
const PETALS = ['#ff9dc2', '#ffffff', '#ffe27a'] as const;
/** Houses are a little smaller than built, so the field behind one stays in sight. */
const TOWN = 0.86;
const DOTS = 120;
/** Everything the picture has to show, whatever its shape. */
const FRAME_POINTS: readonly Vector3[] = [
  new Vector3(-HALF - 0.5, 0, HALF + 0.75),
  new Vector3(HALF + 0.5, 0, HALF + 0.75),
  new Vector3(-HALF - 0.5, 2.45, -HALF),
  new Vector3(HALF + 0.5, 2.45, -HALF),
];

/** The signs for north, east, south and west stand further out. */
const COMPASS_POINTS: readonly Vector3[] = [
  new Vector3(-HALF - 1.05, 0, 0),
  new Vector3(HALF + 1.05, 0, 0),
  new Vector3(0, 0, HALF + 1.1),
  new Vector3(0, 2.7, -HALF - 0.5),
];

/** A house in the village, with its door and whoever lives there. */
interface Home {
  readonly who: Villager;
  readonly model: HouseModel;
  readonly umbrella: Group;
  open: number;
}
interface Loose {
  readonly root: Group;
  readonly at: Field;
  taken: boolean;
  takenAt: number;
}
interface Windy {
  readonly wheel: Mesh;
  readonly marks: readonly Mesh[];
  readonly to: Heading;
  readonly at: Field;
}
interface Dot {
  readonly x: number;
  readonly z: number;
  readonly from: number;
}

/** What the dragon's head does; see `DragonPose`. */
interface Head {
  nod: number;
  look: number;
  tilt: number;
  shut: boolean;
}

/** One movement of the dragon, from where it is to where it goes. */
interface Motion {
  readonly kind: Flying;
  readonly at: number;
  readonly seconds: number;
  readonly from: Vector3;
  readonly to: Vector3;
  readonly turnFrom: number;
  readonly turnTo: number;
}

/**
 * The dragon's village in 3D: twenty-five gardens on an island in the clouds, with houses nobody
 * can mistake for another, a pond with ducks, a cat on its hut and toy windmills where the wind
 * blows. The camera never turns with the dragon, or left and right would lose their riddle.
 *
 * It only draws the frame the game gives it: which card is flown, how long that takes, and what
 * the village makes of the landing.
 */
export class PostWorld extends Stage implements StateWorld<PostFrame> {
  private readonly kit = new Kit();
  private readonly dragon: PostDragon;
  private readonly hero: HeroModel;
  private readonly town = new Group();
  private readonly signs = new Group();
  private readonly compass = new CompassSigns(this.kit);
  private readonly badges = new StopBadges(this.kit);
  private readonly chevron: Mesh;
  private readonly wanted = new Group();
  private readonly wantedLetter: { plain: Mesh; express: Mesh };
  private readonly goal: Mesh;
  private readonly pointer: Mesh;
  /** Where the cards laid so far lead. */
  private readonly ghost: PostDragon;
  private ghostTurn = 0;
  private readonly gift: Mesh;
  private readonly clouds: { mesh: Mesh; home: Vector3; phase: number }[] = [];
  private readonly rainClouds: { mesh: Mesh; side: number; x: number; z: number }[] = [];
  private readonly rain = new Rain();
  private readonly storm = new PostStorm();
  private readonly heroUmbrella: Group;
  /** How far the dragon's rain hat is on. */
  private hat = 0;
  /** The last quarter before the rain, 0 to 1. */
  private restless = 0;
  /** It has rained on this letter. */
  private soaked = false;
  private readonly fx = new ParticleSystem({ capacity: 700 });
  private readonly dots: InstancedMesh;

  private homes: Home[] = [];
  private loose: Loose[] = [];
  private windy: Windy[] = [];
  private cats: { cat: Cat; at: Field; hissAt: number }[] = [];
  private ducks: { mesh: Mesh; x: number; z: number; phase: number }[] = [];
  private flag?: Mesh;
  private trail: Dot[] = [];

  private frame?: PostFrame;
  private motion?: Motion;
  private readonly at = new Vector3();
  private turn = 0;
  private alt = 0;
  private landedAt = -100;
  private bumpAt = -100;
  private cheerAt = -100;
  private slipAt = -100;
  private splashed = false;
  private gloom = 0;
  private motes = 0;
  private readonly cheers = new EventCounter();
  private readonly slips = new EventCounter();
  private readonly day = new Color('#a8dcf5');
  private readonly dull = new Color('#6d87a8');
  private readonly sky = new Color('#a8dcf5');
  private readonly warm = new Color('#fff3d9');
  private readonly cold = new Color('#c3d4f0');
  private readonly probe = new Vector3();
  private readonly matrix = new Matrix4();
  private readonly still = new Quaternion();

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, {
      fov: FOV,
      shadows: true,
      shadowSoftness: 3,
      toneMapping: 'neutral',
      exposure: 0.98,
      background: '#a8dcf5',
    });
    const { scene, kit } = this;
    this.sun.color.set('#fff3d9');
    this.sun.intensity = 2.5;
    // High up, so every shadow lies close to the field its owner is over.
    this.sun.position.set(-3.4, 13, 4.6);
    const { shadow } = this.sun;
    shadow.camera.left = -7.2;
    shadow.camera.right = 7.2;
    shadow.camera.top = 7;
    shadow.camera.bottom = -7;
    shadow.camera.near = 4;
    shadow.camera.far = 24;
    shadow.mapSize.set(2048, 2048);
    shadow.bias = -0.0005;
    shadow.normalBias = 0.025;
    this.fill.intensity = 0.7;
    const studio = new PMREMGenerator(this.renderer);
    scene.environment = studio.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.5;
    studio.dispose();

    scene.add(
      buildGround(kit),
      this.town,
      this.signs,
      this.compass.root,
      this.badges.root,
      this.fx,
      this.rain.root,
      this.storm.root,
    );
    this.buildSigns();
    this.buildSky();

    this.dragon = new PostDragon(kit);
    this.dragon.root.scale.setScalar(0.96);
    this.hero = buildHero(kit, storedHeroLook(storage(host)));
    this.hero.root.scale.setScalar(0.66);
    this.heroUmbrella = buildUmbrella(kit, '#3f7fd0');
    this.chevron = buildChevron(kit, '#2b4aa0', 'heading');
    this.dots = new InstancedMesh(kit.smallBall, kit.mat('#fff3b0', { roughness: 0.6 }), DOTS);
    this.dots.count = 0;
    this.dots.frustumCulled = false;
    this.gift = buildEnvelope(kit);
    this.gift.visible = false;

    this.wantedLetter = { plain: buildEnvelope(kit), express: buildEnvelope(kit, true) };
    this.wanted.add(this.wantedLetter.plain, this.wantedLetter.express);
    this.goal = buildGoal(kit);
    this.goal.receiveShadow = true;
    this.pointer = buildPointer(kit);
    this.ghost = new PostDragon(kit);
    this.ghost.root.scale.setScalar(0.96);
    this.ghost.root.visible = false;
    this.ghost.haunt(0.5);
    scene.add(
      this.dragon.root,
      this.hero.root,
      this.heroUmbrella,
      this.chevron,
      this.dots,
      this.gift,
      this.wanted,
      this.goal,
      this.pointer,
      this.ghost.root,
    );
  }

  /** Letters along the front and numbers up the left side, for the fields with names. */
  private buildSigns() {
    const { kit, signs } = this;
    const put = (text: string, x: number, z: number) => {
      const sign = new Group();
      const face = new Mesh(
        kit.plane,
        kit.label(`name-${text}`, text, { ink: '#26315c', width: 128, height: 128 }),
      );
      face.position.set(0, 0.3, 0.055);
      face.rotation.x = -0.5;
      face.scale.setScalar(0.56);
      sign.add(buildSign(kit), face);
      sign.position.set(x, 0, z);
      signs.add(sign);
    };
    for (let nr = 0; nr < SIZE; nr++) {
      put(String.fromCharCode(65 + nr), fieldX(nr), HALF + 0.42);
      put(`${SIZE - nr}`, -HALF - 0.36, fieldZ(nr) + 0.1);
    }
    signs.visible = false;
  }

  private buildSky() {
    const { kit, scene } = this;
    const put = (kind: number, x: number, y: number, z: number, size: number) => {
      const mesh = buildCloud(kit, kind);
      mesh.position.set(x, y, z);
      mesh.scale.setScalar(size);
      this.clouds.push({ mesh, home: new Vector3(x, y, z), phase: x * 1.3 + z });
      scene.add(mesh);
    };
    const edge = HALF + 1.25;
    // Behind, at the sides, and lower down in front, where they must not hide anything.
    [-5.4, -2.6, 0.4, 3.2, 5.8].forEach((x, nr) => put(nr, x, -0.35, -edge - 0.3, 1.15));
    [-3.4, -0.4, 2.7].forEach((z, nr) => {
      put(nr + 1, -edge - 0.55, -0.75, z, 1.05);
      put(nr, edge + 0.55, -0.75, z + 0.7, 1.05);
    });
    [-4.6, -1.4, 1.9, 5].forEach((x, nr) => put(nr + 1, x, -1.6, edge + 0.6, 1.1));
    for (const [x, y, z, size, kind] of [
      [-9.5, -2.5, -4, 1.6, 2],
      [9.8, -2.5, -5, 1.6, 0],
      [-10, -3, 3.4, 1.5, 0],
      [10.2, -3, 2.6, 1.5, 2],
      [-4, -2, -10.5, 1.8, 2],
      [4.6, -2, -11, 1.8, 0],
      [0, -4, 10.5, 1.8, 2],
      [-8, -4, 9.5, 1.6, 1],
      [8, -4, 9.8, 1.6, 0],
    ] as const)
      put(kind, x, y, z, size);
    for (const [side, x, z, kind] of [
      [-1, -3.1, -5.5, 2],
      [1, 0.4, -5.9, 0],
      [1, 3.7, -5.4, 2],
    ] as const) {
      const mesh = buildCloud(kit, kind, true);
      mesh.scale.setScalar(1.05);
      this.rainClouds.push({ mesh, side, x, z });
      scene.add(mesh);
    }
  }

  // ---- The village ---------------------------------------------------------------------------

  private build(village: Village) {
    const { kit, town } = this;
    town.clear();
    this.homes = village.houses.map(({ who, at }) => {
      const model = buildHouse(kit, who);
      model.root.position.set(fieldX(at.x), 0, fieldZ(at.y) - 0.1);
      model.root.scale.setScalar(TOWN);
      town.add(model.root);
      const umbrella = buildUmbrella(kit, HOUSE_LOOKS[who].roof);
      umbrella.position.set(0.1, 1.02, -0.04);
      model.villager.add(umbrella);
      return { who, model, umbrella, open: 0 };
    });
    const place = (mesh: Mesh | Group, { x, y }: Field, dx = 0, dz = 0, up = 0) => {
      mesh.position.set(fieldX(x) + dx, up, fieldZ(y) + dz);
      town.add(mesh);
      return mesh;
    };
    place(buildOffice(kit), village.office);
    this.flag = buildFlag(kit);
    place(this.flag, village.office, -0.61, -0.42, 1.6);
    this.hero.root.position.set(
      fieldX(village.office.x) + 0.72,
      0,
      fieldZ(village.office.y) + 0.42,
    );
    this.hero.root.rotation.y = -0.25;
    this.ducks = [];
    village.ponds.forEach((pond, nr) => {
      place(buildPond(kit), pond);
      for (let duck = 0; duck < 2 - (nr ? 1 : 0); duck++) {
        const mesh = buildDuck(kit);
        town.add(mesh);
        this.ducks.push({ mesh, x: fieldX(pond.x), z: fieldZ(pond.y), phase: duck * 2.6 + nr });
      }
    });
    this.cats = village.cats.map((at) => {
      const cat = new Cat(kit);
      place(cat.root, at);
      return { cat, at, hissAt: -100 };
    });
    this.windy = village.winds.map(({ at, to }) => {
      place(buildMillPole(kit), at, -0.66, -0.62);
      const wheel = place(buildMillWheel(kit), at, -0.66, -0.55, 0.8) as Mesh;
      const marks = [0, 1, 2].map(() => {
        const mark = buildChevron(kit);
        mark.rotation.y = -to * (Math.PI / 2);
        town.add(mark);
        return mark;
      });
      return { wheel, marks, to, at };
    });
    if (village.rainbow) town.add(buildRainbow(kit, village.rainbow));
    // Gardens on every field where nothing stands.
    const taken = [
      ...village.houses.map(({ at }) => at),
      village.office,
      ...village.ponds,
      ...village.cats,
    ];
    for (let y = 0; y < SIZE; y++)
      for (let x = 0; x < SIZE; x++) {
        if (taken.some((at) => same(at, { x, y }))) continue;
        const garden = buildGarden(kit, (x * 7 + y * 3 + village.seed) >>> 0);
        place(garden, { x, y });
        if (village.winds.some(({ at }) => same(at, { x, y }))) garden.scale.setScalar(0.96);
      }
  }

  private scatter(frame: PostFrame) {
    for (const { root } of this.loose) this.scene.remove(root);
    this.loose = frame.loose.map(({ at, taken }) => {
      const root = new Group();
      root.add(buildEnvelope(this.kit));
      this.scene.add(root);
      return { root, at, taken, takenAt: -100 };
    });
  }

  setState(frame: PostFrame) {
    const before = this.frame;
    this.frame = frame;
    const reframed = !!frame.timed !== !!before?.timed || !!frame.compass !== !!before?.compass;
    if (reframed && this.height) this.layout(this.width / this.height);
    if (!before || before.village.seed !== frame.village.seed) this.build(frame.village);
    const newLetter = !before || before.letter !== frame.letter;
    if (newLetter) {
      this.scatter(frame);
      this.gift.visible = false;
      this.soaked = false;
    }
    frame.loose.forEach(({ taken }, index) => {
      const loose = this.loose[index];
      if (!loose || loose.taken === taken) return;
      loose.taken = taken;
      loose.takenAt = taken ? this.t : -100;
    });
    if (newLetter || before.beat !== frame.beat) this.begin(frame, !before);
    if (before?.trail !== frame.trail) this.dotTrail(frame);
    this.signs.visible = frame.names;
    this.compass.show(frame.compass);
    const served = this.badges.show(frame, this.houseSpot, this.t);
    if (served && !this.calm && frame.landing !== 'home')
      this.confetti(served.x, served.z + 0.5, 16, 0.7);
    const cheered = this.cheers.take(frame.cheers);
    if (cheered) this.cheer(frame);
    if (this.slips.take(frame.slips)) this.slipAt = this.t;
    if (frame.rain) this.soaked = true;
  }

  private t = 0;
  private readonly houseSpot = (who: Villager) => {
    const { model } = this.homes.find((home) => home.who === who)!;
    const { x, z } = model.root.position;
    return { x, z, roof: model.top * TOWN };
  };

  /** Where the dragon stands on a field: in the middle, or to the front where a door is. */
  private spot(field: Field, out: Vector3, resting: boolean): Vector3 {
    const village = this.frame!.village;
    const porch = !resting
      ? null
      : houseAt(village, field)
        ? PORCH.house
        : same(field, village.office)
          ? PORCH.office
          : null;
    return out.set(fieldX(field.x) + (porch?.[0] ?? 0), 0, fieldZ(field.y) + (porch?.[1] ?? 0));
  }

  /** The dragon sets off for the next thing it does. */
  private begin(frame: PostFrame, first: boolean) {
    const { flying, pose, spin } = frame;
    const resting =
      flying === 'wait' || flying === 'back' || flying === 'arrive' || flying === 'glide';
    const to = this.spot(pose, new Vector3(), resting);
    if (first || flying === 'arrive') {
      this.at.copy(to);
      this.turn = spin;
      this.dragon.settle(Math.PI - (spin * Math.PI) / 2);
      this.alt = 0;
    }
    const seconds =
      flying === 'wait' ? 0.42 : flying === 'arrive' ? 0.7 : Math.max(0.12, frame.ms / 1000);
    this.motion = {
      kind: flying,
      at: this.t,
      seconds,
      from: this.at.clone(),
      to,
      turnFrom: this.turn,
      turnTo: spin,
    };
    if (flying === 'wait') {
      this.landedAt = this.t;
      this.splashed = false;
    } else this.landedAt = -100;
    if (flying === 'cat') {
      const ahead = next(pose, pose.heading);
      for (const one of this.cats) if (same(one.at, ahead)) one.hissAt = this.t + seconds * 0.4;
    }
    if (flying === 'cat' || flying === 'edge') this.bumpAt = this.t + seconds * 0.45;
  }

  /** Dots along the way flown so far; the last stretch appears as the dragon flies it. */
  private dotTrail({ trail, ms, flying }: PostFrame) {
    this.trail = [];
    const live = isMove(flying);
    for (let leg = 1; leg < trail.length; leg++) {
      const from = trail[leg - 1]!;
      const to = trail[leg]!;
      // Over the rainbow there is nothing to walk along.
      if (Math.abs(to.x - from.x) + Math.abs(to.y - from.y) > 1) continue;
      const last = live && leg === trail.length - 1;
      for (let dot = 0; dot < 3; dot++) {
        const share = (dot + 0.5) / 3;
        this.trail.push({
          x: fieldX(from.x) + (to.x - from.x) * TILE * share,
          z: fieldZ(from.y) + (to.y - from.y) * TILE * share,
          from: last ? this.t + (ms / 1000) * share : -100,
        });
      }
    }
  }

  // ---- The camera ------------------------------------------------------------------------------

  protected override layout(aspect: number) {
    this.camera.clearViewOffset();
    super.layout(aspect);
    const { width, height } = this;
    // The time track lies across the top: the village keeps below it.
    const track = !this.frame?.timed ? 0 : width < 440 || height < 330 ? 38 : 48;
    const room = { x: width * 0.965, y: (height - track) * 0.955 };
    let distance = 14;
    let box = this.aim(distance);
    while ((box.right - box.left > room.x || box.bottom - box.top > room.y) && distance < 120) {
      distance *= 1.02;
      box = this.aim(distance);
    }
    this.camera.setViewOffset(
      width,
      height,
      (box.left + box.right) / 2 - width / 2,
      (box.top + box.bottom - height - track) / 2,
      width,
      height,
    );
  }

  private aim(distance: number) {
    const { camera } = this;
    camera.position.set(0, Math.sin(TILT) * distance, Math.cos(TILT) * distance);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    const box = { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity };
    for (const point of this.frame?.compass ? [...FRAME_POINTS, ...COMPASS_POINTS] : FRAME_POINTS) {
      const { x, y } = this.probe.copy(point).project(camera);
      box.left = Math.min(box.left, ((x + 1) / 2) * this.width);
      box.right = Math.max(box.right, ((x + 1) / 2) * this.width);
      box.top = Math.min(box.top, ((1 - y) / 2) * this.height);
      box.bottom = Math.max(box.bottom, ((1 - y) / 2) * this.height);
    }
    return box;
  }

  // ---- Every frame -------------------------------------------------------------------------------

  protected update(dt: number, t: number) {
    this.t = t;
    const { frame } = this;
    if (!frame) return;
    const { calm } = this;
    const late = frame.rain || frame.sky === null ? 0 : clamp01((0.25 - frame.sky) / 0.2);
    this.restless = calm ? 0 : approach(this.restless, late, 3, dt);
    this.fly(dt, t, frame, calm);
    this.haunt(dt, t, frame, calm);
    this.moveHomes(dt, t, frame, calm);
    this.moveLetters(t, frame, calm);
    this.moveVillage(dt, t, frame, calm);
    this.moveSky(dt, t, frame, calm);
    this.moveHero(t, frame, calm);
    this.fx.update(dt);
  }

  /** How high the dragon flies here: over the gardens, and well over a roof or a cat. */
  private airway(x: number, z: number): number {
    let high = CRUISE;
    const over = (at: Field, top: number) => {
      const far = Math.hypot(x - fieldX(at.x), (z - fieldZ(at.y)) * 0.9);
      high = Math.max(high, CRUISE + (top + OVER_ROOF - CRUISE) * smooth((1.75 - far) / 1.05));
    };
    const { village } = this.frame!;
    for (const { who, model } of this.homes)
      over(village.houses.find((house) => house.who === who)!.at, model.top * TOWN);
    over(village.office, 1.25);
    return high;
  }

  private fly(dt: number, t: number, frame: PostFrame, calm: boolean) {
    const motion = this.motion!;
    const { at, dragon } = this;
    const { kind, from, to } = motion;
    const k = clamp01((t - motion.at) / motion.seconds);
    // Mostly even, a little soft: cards alike in a row join into one flight.
    const go = kind === 'ahead' ? k * 0.75 + smooth(k) * 0.25 : smooth(k);
    const landing = kind === 'wait' && frame.landing !== null;
    const since = t - this.landedAt;
    let lift = 0;
    let roll = 0;
    let pitch = 0;
    let hop = 0;
    const slide = kind === 'slid' ? onRainbow(k) : null;
    at.lerpVectors(from, to, slide ? slide.along : go);

    if (kind === 'cat' || kind === 'edge') {
      // Out to the edge of the field, a fright, and back.
      const dash = k < 0.45 ? smooth(k / 0.45) : 1 - smooth((k - 0.45) / 0.55);
      const out = (kind === 'cat' ? 0.62 : 0.72) * dash;
      at.x += Math.round(Math.sin((frame.spin * Math.PI) / 2)) * out;
      at.z -= Math.round(Math.cos((frame.spin * Math.PI) / 2)) * out;
      pitch = k > 0.45 ? 0.55 * (1 - k) : -0.15;
    }
    const spinning = motion.turnTo - motion.turnFrom;
    this.turn = motion.turnFrom + spinning * smooth(kind === 'glide' ? k * 2 : k);
    if ((kind === 'left' || kind === 'right') && !calm)
      roll = -spinning * 0.55 * Math.sin(k * Math.PI);
    if (kind === 'ahead') pitch = -0.12;
    if (kind === 'blown' && !calm) {
      roll = 0.35 * Math.sin(k * Math.PI * 3) * (1 - k * 0.5);
      lift = 0.25 * Math.sin(k * Math.PI);
    }
    if (slide && !calm) roll = Math.sin(k * Math.PI * 4) * 0.16;
    if (kind === 'back') lift = 0.5 * Math.sin(k * Math.PI);
    if (kind === 'glide') lift = 0.8 * Math.sin(k * Math.PI);

    // Down on the ground while the child thinks and after a landing; up in the air for a flight.
    const inAir =
      kind !== 'wait' && kind !== 'arrive' && !((kind === 'back' || kind === 'glide') && k > 0.72);
    const bumped = landing && (frame.landing === 'cat' || frame.landing === 'edge');
    const pond = landing && frame.landing === 'pond';
    const ground = pond
      ? -0.2
      : bumped
        ? 0.35
        : same(frame.pose, frame.village.office) && !inAir
          ? 0.07
          : 0;
    const target = inAir ? this.airway(at.x, at.z) : ground;
    // It sits on the rainbow, whatever stands below.
    if (slide) this.alt = Math.max(CRUISE * (1 - k), slide.up + 0.12);
    else this.alt = approach(this.alt, target, inAir ? 9 : 8, dt);

    let head: Head = {
      nod: 0,
      look: 0,
      tilt: 0,
      shut: false,
    };
    if (kind === 'arrive' && !calm) {
      // The dragon drops in from above for the next letter.
      this.alt = (1 - easeOut(k)) * 2.4;
    }
    if (landing) {
      const react = this.react(frame, since, calm);
      ({ roll, pitch, hop } = react);
      head = react.head;
    } else if (!inAir && !calm) {
      // Waiting: it looks round at the child now and then.
      const glance = (t % 7) / 7;
      head.look = glance > 0.7 && glance < 0.88 ? 0.55 : glance > 0.2 && glance < 0.32 ? -0.4 : 0;
      head.tilt = glance > 0.45 && glance < 0.6 ? 0.18 : 0;
      if (this.restless > 0.3) {
        // The first drops: it looks up, one lands on its nose, and it ducks.
        const drop = (t % 1.9) / 1.9;
        head.nod = drop < 0.45 ? 0.5 : -0.35;
        head.tilt = 0;
        head.shut = drop > 0.45 && drop < 0.7;
        if (drop > 0.45 && drop < 0.7) roll = Math.sin(t * 38) * 0.07;
      } else if (frame.rain) {
        // Under its hat it is fine: now and then it shakes the water off.
        const shake = t % 4.6;
        head.look *= 0.6;
        if (shake < 0.6) roll = Math.sin(shake * 34) * 0.09 * (1 - shake / 0.6);
      }
    }
    const hat = frame.rain || (landing && this.soaked) ? 1 : 0;
    this.hat = calm ? hat : approach(this.hat, hat, hat ? 7 : 12, dt);
    dragon.wearHat(calm ? this.hat : easeOutBack(this.hat));

    const bob = calm ? 0 : inAir ? Math.sin(t * 5.2) * 0.035 : 0;
    const breath = calm || inAir ? 0 : Math.sin(t * 2.4) * 0.008;
    dragon.root.position.set(at.x, this.alt + lift + bob + hop, at.z);
    const facing = Math.PI - (this.turn * Math.PI) / 2;
    dragon.root.rotation.y = facing;
    dragon.body.position.y = 0.42 + breath;
    const cheerful = landing && frame.landing === 'home' && since < 2.4;
    const flapping = inAir || (kind === 'arrive' && k < 0.9) || bumped || hop > 0.02;
    dragon.animate(
      dt,
      t,
      facing,
      {
        beat: inAir
          ? kind === 'glide'
            ? 1.6
            : lift > 0 || pitch > 0
              ? 3.4
              : 2.5
          : flapping
            ? 3.2
            : 1,
        swing: flapping || cheerful ? 1 : 0.1,
        spread: flapping || cheerful ? 1 : 0.12,
        pitch,
        roll,
        ...head,
        standing: !inAir && !pond && !bumped,
      },
      calm,
    );
    dragon.letter.visible = !(frame.landing === 'home');

    // The mark on the ground: which field the dragon is over, and which way it looks. No more.
    const reach = 1 + (calm ? 0 : Math.sin(t * 3) * 0.03);
    const [sin, cos] = [Math.sin(facing), Math.cos(facing)];
    const porchZ = inAir ? 0 : at.z - fieldZ(frame.pose.y);
    this.chevron.position.set(
      at.x + sin * reach,
      0.075,
      at.z + cos * (reach + (cos < 0 ? porchZ * 0.2 : 0)),
    );
    this.chevron.rotation.y = facing + Math.PI;
    this.chevron.visible = !landing;
    if (inAir && !calm && frame.tailwind && Math.random() < dt * 26)
      this.sparkle(at.x, this.alt + 0.4, at.z);
    if (slide && !calm && Math.random() < dt * 30) this.sparkle(at.x, this.alt + 0.2, at.z);
    if (kind === 'blown' && !calm && Math.random() < dt * 40)
      this.puff(at.x, this.alt + 0.3, at.z, '#ffffff', 0.18);
  }

  /** The see-through dragon steps on with every card; the mark on the ground goes with it. */
  private haunt(dt: number, t: number, { ghost: way }: PostFrame, calm: boolean) {
    const { ghost, chevron } = this;
    const { root } = ghost;
    if (!way) {
      root.visible = false;
      return;
    }
    const to = this.spot(way.pose, this.probe, true);
    const facing = Math.PI - (way.pose.heading * Math.PI) / 2;
    if (!root.visible) {
      // It steps out of the real dragon.
      root.position.copy(this.at);
      this.ghostTurn = Math.PI - (this.turn * Math.PI) / 2;
      ghost.settle(this.ghostTurn);
      root.visible = true;
    }
    const lead = Math.atan2(Math.sin(facing - this.ghostTurn), Math.cos(facing - this.ghostTurn));
    this.ghostTurn = calm ? facing : approach(this.ghostTurn, this.ghostTurn + lead, 11, dt);
    root.position.set(
      calm ? to.x : approach(root.position.x, to.x, 11, dt),
      calm ? 0 : Math.abs(Math.sin(t * 2.4)) * 0.05,
      calm ? to.z : approach(root.position.z, to.z, 11, dt),
    );
    root.rotation.y = this.ghostTurn;
    ghost.animate(dt, t, this.ghostTurn, GHOST_POSE, calm);
    chevron.position.set(
      root.position.x + Math.sin(this.ghostTurn),
      0.075,
      root.position.z + Math.cos(this.ghostTurn),
    );
    chevron.rotation.y = this.ghostTurn + Math.PI;
  }

  /** What the dragon makes of its landing. Funny, never sad. */
  private react(frame: PostFrame, since: number, calm: boolean) {
    const out = {
      roll: 0,
      pitch: 0,
      hop: 0,
      head: { nod: 0, look: 0, tilt: 0, shut: false },
    };
    const { head } = out;
    const { at } = this;
    switch (frame.landing) {
      case 'home': {
        if (!calm && since < 2.2)
          out.hop = Math.abs(Math.sin(since * 5.2)) * 0.32 * (1 - since / 2.2);
        head.look = -0.35 * Math.sign(Math.cos((this.turn * Math.PI) / 2) || 1);
        head.shut = since > 0.5 && since < 1.5;
        break;
      }
      case 'door':
      case 'forgot':
        // It starts back, then scratches its head.
        out.pitch = !calm && since < 0.7 ? 0.5 * Math.sin((since / 0.7) * Math.PI) : 0;
        head.tilt = since > 0.7 ? 0.4 : 0;
        break;
      case 'pond':
        if (!this.splashed && since > 0.18) {
          this.splashed = true;
          this.splash(at.x, at.z);
        }
        if (!calm) {
          out.roll = Math.sin(since * 3.2) * 0.12;
          out.hop = Math.sin(since * 4) * 0.035;
        }
        head.shut = since < 1;
        head.tilt = since > 1 ? 0.3 : 0;
        break;
      case 'meadow':
        if (!this.splashed && since > 0.22) {
          this.splashed = true;
          this.petals(at.x, at.z);
        }
        // It sits down in the grass and looks about.
        out.pitch = calm ? 0.15 : since < 0.6 ? -0.5 * Math.sin((since / 0.6) * Math.PI) : 0.18;
        head.look = since > 0.7 ? Math.sin((since - 0.7) * 5) * 0.6 : 0;
        break;
      case 'cat':
        head.shut = false;
        head.nod = -0.2;
        if (!calm) out.roll = Math.sin(since * 34) * 0.05 * Math.max(0, 1 - since);
        break;
      case 'edge':
        head.shut = since < 0.5;
        if (!calm) out.roll = Math.sin(since * 5) * 0.16 * Math.max(0, 1 - since / 1.8);
        break;
      default:
        head.tilt = 0.42;
        head.nod = 0.1;
    }
    return out;
  }

  private moveHomes(dt: number, t: number, frame: PostFrame, calm: boolean) {
    const { door, landing, rain, stops = [] } = frame;
    for (const home of this.homes) {
      // In the rain everybody comes out to look, under an umbrella.
      // Whoever has got a letter on the way stays at the door and waves.
      const served = stops.some(({ who, done }) => done && who === home.who);
      const goal = rain || served || home.who === door ? 1 : 0;
      home.open = calm ? goal : approach(home.open, goal, goal ? 6 : 9, dt);
      const { model, open } = home;
      model.door.rotation.y = -1.9 * smooth(open * 1.4);
      model.villager.visible = open > 0.12;
      if (!model.villager.visible) continue;
      const step = easeOut((open - 0.12) / 0.88);
      const [ix, , iz] = model.inside;
      const [ox, , oz] = model.outside;
      const called = home.who === door;
      const happy = served || (called && landing === 'home');
      const beat = calm ? 0 : t;
      const { umbrella } = home;
      openUmbrella(umbrella, this.storm.wet * step, t + ox * 9, calm);
      model.villager.position.set(
        ix + (ox - ix) * step,
        happy ? Math.abs(Math.sin(beat * 6)) * 0.14 : 0,
        iz + (oz - iz) * step,
      );
      model.villager.scale.setScalar(0.55 + 0.45 * step);
      // Glad and turned to the dragon, or shaking its head: this letter is for somebody else.
      model.villager.rotation.y =
        -0.35 +
        (happy || calm
          ? 0
          : called
            ? Math.sin(beat * 8) * 0.38 * (landing === 'forgot' ? 0.3 : 1)
            : Math.sin(beat * 1.1 + ix * 7 + home.model.root.position.x) * 0.3);
    }
  }

  private moveLetters(t: number, frame: PostFrame, calm: boolean) {
    const { dragon, wanted, goal, pointer, gift } = this;
    for (const { root, at, taken, takenAt } of this.loose) {
      const x = fieldX(at.x);
      const z = fieldZ(at.y);
      const float = calm ? 0 : Math.sin(t * 2.2 + x) * 0.06;
      const k = taken ? clamp01((t - takenAt - 0.12) / 0.38) : 0;
      root.visible = k < 1;
      // Scooped up, it hops into the satchel.
      root.position.set(
        x + (dragon.root.position.x - x) * k,
        0.5 + float + Math.sin(k * Math.PI) * 0.5 + this.alt * k,
        z + (dragon.root.position.z - z) * k,
      );
      const missed = frame.landing === 'forgot' && !calm ? Math.abs(Math.sin(t * 6)) * 0.25 : 0;
      root.position.y += taken ? 0 : missed;
      root.scale.setScalar(0.98 * (1 - 0.8 * k));
      root.rotation.set(-0.5, calm ? 0.2 : Math.sin(t * 1.1 + z) * 0.5, 0.08);
    }

    // The field the letter goes to lights up, and an arrow with the letter points at the house.
    const home =
      frame.to && frame.landing !== 'home' ? this.homes.find(({ who }) => who === frame.to) : null;
    // A mail round has its numbers instead.
    this.badges.animate(t, calm, this.houseSpot);
    wanted.visible = goal.visible = pointer.visible = !!home && !frame.stops?.length;
    if (home) {
      const { x, z } = home.model.root.position;
      const bob = calm ? 0 : Math.abs(Math.sin(t * 3)) * 0.22;
      const roof = home.model.top * TOWN + 0.06 + bob;
      pointer.position.set(x, roof, z);
      pointer.rotation.x = -0.55;
      wanted.position.set(x, roof + 0.92, z - 0.5);
      wanted.rotation.set(-0.55, calm ? 0 : Math.sin(t * 1.3) * 0.3, 0);
      wanted.scale.setScalar(0.92);
      this.wantedLetter.plain.visible = !frame.express;
      this.wantedLetter.express.visible = frame.express;
      goal.position.set(x, 0.03, z + 0.1);
      goal.scale.setScalar(1 + (calm ? 0 : Math.sin(t * 3) * 0.02));
    }

    // Delivered: the letter goes from the dragon to whoever lives here.
    const to = frame.landing === 'home' ? this.homes.find(({ who }) => who === frame.to) : null;
    gift.visible = !!to;
    if (to) {
      const k = calm ? 1 : smooth((t - this.landedAt - 0.35) / 0.55);
      const { x, z } = to.model.root.position;
      const from = dragon.root.position;
      const [ox, , oz] = to.model.outside;
      gift.position.set(
        from.x + (x + ox - from.x) * k,
        0.5 + Math.sin(k * Math.PI) * 0.6 + 0.62 * k,
        from.z + 0.2 + (z + oz + 0.02 - from.z - 0.2) * k,
      );
      gift.scale.setScalar(0.62);
      gift.rotation.set(-0.45, calm ? 0 : (1 - k) * 6, 0.1);
    }

    this.dots.count = Math.min(DOTS, this.trail.length);
    this.trail.slice(0, DOTS).forEach((dot, index) => {
      const pop = calm ? 1 : easeOutBack((t - dot.from) / 0.25);
      const size = t < dot.from ? 0 : 0.13 * pop;
      this.matrix.compose(
        this.probe.set(dot.x, 0.05, dot.z),
        this.still,
        this.scaleOf.set(size, size * 0.5, size),
      );
      this.dots.setMatrixAt(index, this.matrix);
    });
    this.dots.instanceMatrix.needsUpdate = true;
  }
  private readonly scaleOf = new Vector3();

  private moveVillage(dt: number, t: number, frame: PostFrame, calm: boolean) {
    if (this.flag)
      this.flag.rotation.y = calm
        ? 0
        : Math.sin(t * 2.6) * 0.3 + Math.sin(t * 17) * 0.3 * this.restless;
    for (const { cat, at, hissAt } of this.cats) {
      const since = t - hissAt;
      const hiss = since >= 0 && since < 1.6 ? 1 - since / 1.6 : 0;
      const [dx, dz] = [this.at.x - fieldX(at.x), this.at.z - fieldZ(at.y)];
      // Only with its eyes: the cat watches the dragon go by.
      const turn = Math.max(-1, Math.min(1, dx / (Math.abs(dz) + 2)));
      cat.animate(dt, t, hiss, turn, calm);
      cat.cat.rotation.y = hiss * Math.atan2(dx, dz) * 0.7;
    }
    const wet = frame.landing === 'pond' && same(frame.pose, pondOf(frame));
    this.ducks.forEach(({ mesh, x, z, phase }, index) => {
      const turn = (calm ? 0 : t * 0.28) + phase;
      if (wet && index === 0 && t - this.landedAt > 0.5) {
        // One of them takes the dragon for an island.
        const { position } = this.dragon.root;
        const facing = this.dragon.root.rotation.y;
        mesh.position.set(
          position.x + Math.sin(facing) * 0.42,
          position.y + 1.42,
          position.z + Math.cos(facing) * 0.42,
        );
        mesh.rotation.y = calm ? 0 : Math.sin(t * 2) * 0.5;
        return;
      }
      const wide = wet ? 0.62 : 0.4;
      mesh.position.set(
        x + Math.sin(turn) * wide,
        0.05 +
          (calm ? 0 : Math.sin(t * 2.4 + phase) * 0.012) +
          // Lovely weather for ducks.
          (calm ? 0 : Math.abs(Math.sin(t * 5 + phase)) * 0.13 * this.storm.wet),
        z + Math.cos(turn) * wide * 0.8,
      );
      mesh.rotation.y = turn + Math.PI / 2;
    });
    for (const { wheel, marks, to, at } of this.windy) {
      wheel.rotation.z = calm ? 0.3 : -t * 5;
      const [dx, dz] = [Math.sin(to * (Math.PI / 2)), -Math.cos(to * (Math.PI / 2))];
      marks.forEach((mark, index) => {
        const k = calm ? (index + 0.5) / 3 : (t * 0.55 + index / 3) % 1;
        const along = (k - 0.5) * 1.5;
        mark.position.set(fieldX(at.x) + dx * along, 0.075, fieldZ(at.y) + dz * along);
        const size = Math.min(1, Math.sin(k * Math.PI) * 1.8);
        mark.scale.set(Math.max(0.001, size), 1, Math.max(0.001, size));
      });
    }
  }

  private moveSky(dt: number, t: number, frame: PostFrame, calm: boolean) {
    for (const { mesh, home, phase } of this.clouds) {
      const wobble = t - this.bumpAt;
      const near = frame.landing === 'edge' || frame.flying === 'edge';
      const close = near ? Math.max(0, 1 - this.at.distanceTo(home) / 4.2) : 0;
      const hit =
        !calm && wobble > 0 && wobble < 1.2
          ? close * Math.sin(wobble * 16) * (1 - wobble / 1.2)
          : 0;
      mesh.position.x = home.x + (calm ? 0 : Math.sin(t * 0.22 + phase) * 0.14);
      mesh.position.y = home.y + (calm ? 0 : Math.sin(t * 0.5 + phase) * 0.05);
      mesh.scale.y = mesh.scale.x * (1 + hit * 0.35);
    }
    const heavy = frame.rain ? 1 : frame.sky === null ? 0 : clamp01(1 - frame.sky) * 0.9;
    this.gloom = calm ? heavy : approach(this.gloom, heavy, 2, dt);
    const { gloom } = this;
    const { storm, restless } = this;
    storm.update(dt, t, calm, {
      restless,
      rain: frame.rain,
      sunny: this.soaked && frame.landing === 'home',
    });
    const { wet } = storm;
    for (const { mesh, side, x, z } of this.rainClouds) {
      const push = Math.sin(t * 9 + x) * 0.07 * restless;
      mesh.position.set(
        x + side * (1 - gloom) * 11 + push,
        1.15 + (calm ? 0 : Math.sin(t + x) * 0.05),
        z,
      );
      mesh.scale.setScalar(0.85 + 0.3 * gloom + 0.25 * wet);
      mesh.visible = gloom > 0.03;
    }
    const dim = clamp01(Math.max(0, gloom - 0.25) * 0.8 + wet * 0.5);
    this.sky.copy(this.day).lerp(this.dull, dim);
    (this.scene.background as Color).copy(this.sky);
    this.sun.intensity = 2.5 - dim * 1.35;
    this.sun.color.copy(this.warm).lerp(this.cold, dim);
    this.fill.intensity = 0.7 - dim * 0.15;
    this.scene.environmentIntensity = 0.5 - dim * 0.12;
    this.rain.animate(dt, t, frame.rain ? 1 : restless * 0.4, calm);
    if (restless > 0.2 && Math.random() < dt * 14 * restless) this.gust();
    if (frame.finished && !calm) {
      this.motes -= dt;
      if (this.motes <= 0) {
        this.motes = 0.5;
        this.confetti(0, 0, 14, 5);
      }
    }
  }

  private moveHero(t: number, frame: PostFrame, calm: boolean) {
    const { heroUmbrella, hero } = this;
    heroUmbrella.position.copy(hero.root.position);
    heroUmbrella.position.x += 0.06;
    heroUmbrella.position.y += 1.34;
    openUmbrella(heroUmbrella, this.storm.wet, t, calm);
    const cheer = t - this.cheerAt;
    const slip = t - this.slipAt;
    const glad = cheer >= 0 && cheer < 2.4;
    this.hero.gesture({
      cheer: glad ? 1 : 0,
      shrug: slip >= 0 && slip < 1.6 ? 1 : 0,
      wave: !glad && frame.flying === 'arrive' && t - (this.motion?.at ?? 0) < 1.6 ? 1 : 0,
    });
    this.hero.animate(t, calm, glad ? 1 : 0.2);
  }

  // ---- Little effects --------------------------------------------------------------------------------

  private cheer(frame: PostFrame) {
    this.cheerAt = this.t;
    if (this.calm) return;
    const { x, z } = this.motion!.to;
    this.confetti(x, z, frame.express ? 80 : 34, frame.express ? 2.6 : 1.1);
    const spec = this.fx.spec.reset();
    spec.shape = ParticleShape.Star;
    spec.cover = 1;
    spec.size = 0.26;
    spec.fall = 5;
    for (let star = 0; star < (frame.tailwind ? 16 : 7); star++) {
      spec.life = 0.9 + Math.random() * 0.5;
      spec.color.set(star % 2 ? '#ffd23f' : '#fff0a8');
      const turn = Math.random() * Math.PI * 2;
      this.fx.emit(
        x,
        0.9,
        z,
        Math.cos(turn) * 1.8,
        3.2 + Math.random() * 1.6,
        Math.sin(turn) * 1.4,
      );
    }
  }

  private confetti(x: number, z: number, count: number, wide: number) {
    const spec = this.fx.spec.reset();
    spec.shape = ParticleShape.Disc;
    spec.fall = 2.2;
    spec.drag = 1.2;
    spec.cover = 1;
    for (let index = 0; index < count; index++) {
      spec.color.set(CONFETTI[index % CONFETTI.length]!);
      spec.life = 1.6 + Math.random();
      spec.size = 0.09 + Math.random() * 0.06;
      this.fx.emit(
        x + (Math.random() - 0.5) * wide * 2,
        1.6 + Math.random(),
        z + (Math.random() - 0.5) * wide,
        (Math.random() - 0.5) * 2.4,
        1.4 + Math.random() * 2,
        (Math.random() - 0.5) * 2,
      );
    }
  }

  private splash(x: number, z: number) {
    if (this.calm) return;
    const spec = this.fx.spec.reset();
    spec.shape = ParticleShape.Disc;
    spec.fall = 9;
    spec.cover = 0.9;
    for (let drop = 0; drop < 70; drop++) {
      const turn = Math.random() * Math.PI * 2;
      const out = 0.8 + Math.random() * 1.7;
      spec.color.set(drop % 3 ? '#e8f8ff' : '#8fd4f5');
      spec.life = 0.7 + Math.random() * 0.4;
      spec.size = 0.08 + Math.random() * 0.12;
      this.fx.emit(
        x + Math.cos(turn) * 0.3,
        0.15,
        z + Math.sin(turn) * 0.3,
        Math.cos(turn) * out,
        2.6 + Math.random() * 2.4,
        Math.sin(turn) * out,
      );
    }
  }

  private petals(x: number, z: number) {
    if (this.calm) return;
    const spec = this.fx.spec.reset();
    spec.shape = ParticleShape.Disc;
    spec.fall = 1.6;
    spec.drag = 1.8;
    spec.cover = 1;
    spec.curl = 0.5;
    spec.curlRate = 5;
    for (let petal = 0; petal < 34; petal++) {
      const turn = Math.random() * Math.PI * 2;
      spec.color.set(petal % 4 ? PETALS[petal % PETALS.length]! : '#8fd46b');
      spec.life = 1.2 + Math.random() * 0.7;
      spec.size = 0.08 + Math.random() * 0.06;
      this.fx.emit(x, 0.15, z, Math.cos(turn) * 2, 2 + Math.random() * 1.6, Math.sin(turn) * 1.8);
    }
  }

  /** A breath of wind before the rain, with a leaf now and then. */
  private gust() {
    const spec = this.fx.spec.reset();
    const leaf = Math.random() < 0.35;
    spec.shape = leaf ? ParticleShape.Crumb : ParticleShape.Streak;
    spec.life = 1.1;
    spec.size = leaf ? 0.13 : 0.6;
    spec.cover = leaf ? 1 : 0;
    spec.alpha = leaf ? 1 : 0.16;
    spec.curl = leaf ? 0.9 : 0;
    spec.curlRate = 7;
    spec.fadeIn = 0.15;
    spec.color.set(leaf ? '#8fd46b' : '#ffffff');
    this.fx.emit(
      -HALF - 1 + Math.random() * 4,
      0.6 + Math.random() * 1.2,
      (Math.random() - 0.5) * HALF * 2,
      8 + Math.random() * 3,
      0.1,
      0.4,
    );
  }

  private sparkle(x: number, y: number, z: number) {
    const spec = this.fx.spec.reset();
    spec.shape = ParticleShape.Sparkle;
    spec.life = 0.8;
    spec.size = 0.24;
    spec.color.set('#ffd75a');
    this.fx.emit(x + (Math.random() - 0.5) * 0.7, y, z + (Math.random() - 0.5) * 0.5, 0, -0.3, 0);
  }
  private puff(x: number, y: number, z: number, color: string, size: number) {
    const spec = this.fx.spec.reset();
    spec.shape = ParticleShape.Puff;
    spec.life = 0.5;
    spec.size = size;
    spec.cover = 1;
    spec.color.set(color);
    this.fx.emit(
      x + (Math.random() - 0.5) * 1.2,
      y + Math.random() * 0.5,
      z + (Math.random() - 0.5) * 1.2,
    );
  }

  override dispose() {
    this.scene.environment?.dispose();
    this.hero.dispose();
    this.ghost.dispose();
    this.rain.dispose();
    this.storm.dispose();
    this.dots.dispose();
    super.dispose();
    this.kit.dispose();
  }
}

/** How the see-through dragon stands: quite still, it is only a thought. */
const GHOST_POSE: DragonPose = {
  beat: 1,
  swing: 0.1,
  spread: 0.12,
  pitch: 0,
  roll: 0,
  nod: 0,
  look: 0,
  tilt: 0,
  shut: false,
  standing: true,
};

/** The pond the dragon is in, if it is in one. */
const pondOf = ({ village, pose }: PostFrame): Field =>
  village.ponds.find((pond) => same(pond, pose)) ?? { x: -1, y: -1 };

function storage(host: HTMLElement): Storage | undefined {
  try {
    return host.ownerDocument.defaultView?.localStorage;
  } catch {
    // Storage is blocked: the hero wears the default look.
    return undefined;
  }
}
