import {
  BoxGeometry,
  CanvasTexture,
  CircleGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  InstancedMesh,
  Material,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  RepeatWrapping,
  Shape,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  Vector3,
} from 'three';
import { approach, easeOutBack, EventCounter, smooth } from '../../shared/three/motion';
import { disposeTree, Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { AntLine } from './picnic-ants';
import { ball, Critter, paint } from '../../shared/three/animals/critter';
import type { FoodOnBlanket, PicnicFrame } from './picnic-frame';
import { FRIENDS, type FriendKind } from './picnic-friends';
import { PicnicMeadow } from './picnic-meadow';
import { buildClock, buildJug, type MeasureModel } from './picnic-measure-models';
import { roundFood } from './picnic-levels';
import { enviesAfter, SEAT_OVAL, seatsRound } from './picnic-seats';
import { closeUpView } from './picnic-close-up';
import {
  layTable,
  onPlate,
  type Table,
  TABLE_BASKET,
  TABLE_FRIEND,
  TABLE_PLATE,
} from './picnic-table';
import { VESSEL_Y } from './picnic-vessels';
import {
  FOOD_Z,
  FOV,
  MAT_RADIUS,
  PIE_RADIUS,
  RING_SEAT,
  SIDE_X,
  STRIP_LENGTH,
} from './picnic-view';

/** The main blanket, centred on the origin. */
const BLANKET = { width: 6.4, depth: 4.2 };
/** The back blanket where the friends who joined the picnic stay. */
const BACK = { x: 0, z: -4.6, width: 7.4, depth: 1.5 };
const MAX_BERRIES = 64;
const BASKET_LAYER = 24;
const SERVE_TIME = 0.8;
/** So long somebody looks at the bigger piece after an uneven cut. */
const ENVIES = 2.2;
/** Round a pie of a comparison: how big it is, how long a bar is, how far out the plates lie. */
const SIDE_PIE = 0.9;
const SIDE_STRIP = 2.5;
const RING_PLATE = 1.16;
/** The widest arc of friends round one pie, in radians (about 115°). */
const RING_ARC = 2;
/** A plate's radius before a crowd shrinks it. */
const PLATE_RADIUS = 0.4;
/** A friend takes three bites of its piece, this long apart, and leaves crumbs on the plate. */
const BITES = [0.25, 0.75, 1.25];
const BITTEN = 0.18;
const CRUMBS_PER_BITE = 3;
const MAX_CRUMBS = 96;
/** A berry's way from the basket to its plate, in seconds, and how long after the one before. */
const FLIGHT = 0.45;
const NEXT_BERRY = 0.05;

/** A flat wedge from `start` to `end` (shares of a turn, clockwise from the far side). */
function wedgeShape(radius: number, start: number, end: number) {
  const shape = new Shape();
  shape.moveTo(0, 0);
  const steps = Math.max(2, Math.ceil((end - start) * 48));
  for (let i = 0; i <= steps; i++) {
    const turn = start + ((end - start) * i) / steps;
    const angle = turn * Math.PI * 2;
    // Shape space: x right, y away from the child (becomes -z once laid flat).
    shape.lineTo(Math.sin(angle) * radius, Math.cos(angle) * radius);
  }
  shape.lineTo(0, 0);
  return shape;
}

function checkerTexture(a: string, b: string, squares: number) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const g = canvas.getContext('2d')!;
  const step = 128 / squares;
  for (let y = 0; y < squares; y++)
    for (let x = 0; x < squares; x++) {
      g.fillStyle = (x + y) % 2 ? a : b;
      g.fillRect(x * step, y * step, step, step);
    }
  // Soft stripes across the light squares, like a woven cloth.
  g.fillStyle = '#ffffff22';
  for (let y = 0; y < 128; y += 4) g.fillRect(0, y, 128, 1);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = texture.wrapT = RepeatWrapping;
  return texture;
}

interface Piece {
  readonly mesh: Object3D;
  readonly home: Vector3;
  /** From the piece's origin to its middle: a wedge's origin is the tip at the pie's centre. */
  readonly middle: Vector3;
  readonly plate: Vector3 | null;
  /** The turn a wedge makes on its way so its crust faces the friend whose plate it lands on. */
  readonly turn: number;
}

/** Where the camera is, what it looks at, and how far the picture is moved up, in pixels. */
interface Pose {
  eyeY: number;
  eyeZ: number;
  lookY: number;
  lookZ: number;
  offset: number;
}

/** How small a piece is once it sits on a plate. */
const ON_PLATE = 0.65;

interface Heart {
  readonly mesh: Mesh;
  readonly born: number;
  readonly drift: number;
}

/**
 * The picnic in 3D: a clearing in the wood, a checked blanket in the middle with the share
 * on it (a pie or cake in wedges, a honey bar or ribbon in slices, or the berry basket), the
 * guests sitting round it with their plates, the ant line marching down its trail, the
 * golden spoon during a streak, and the friends who joined the picnic on a blanket at the back.
 * It only draws: the game decides everything and hands it a `PicnicFrame`.
 */
export class PicnicWorld extends Stage implements StateWorld<PicnicFrame> {
  private frame?: PicnicFrame;
  /** Everybody in the picture, and the camera on its way between that and the food close up. */
  private wide: Pose = { eyeY: 8, eyeZ: 8, lookY: 0.35, lookZ: -0.9, offset: 0 };
  private pose: Pose = { ...this.wide };
  private wanted: Pose = this.wide;
  private closeKey = '';
  private shareIndex = -1;
  private foodKey = '';
  private guestKey = '';
  private joinedKey = '';
  private readonly foods = new Group();
  private pieces: Piece[] = [];
  private readonly covers = new Group();
  /** The lemonade jug or the picnic clock, on a measure share. */
  private measure: MeasureModel | null = null;
  private measureKey = '';
  private readonly guests = new Group();
  private critters: Critter[] = [];
  private readonly plates = new Group();
  private plateSpots: Vector3[] = [];
  /** On a comparison: the plates round the left pie and round the right one. */
  private sideSpots: Vector3[][] = [];
  private readonly joined = new Group();
  /** Two round blankets, one under each group of a comparison. */
  private readonly mats = new Group();
  private joinedCritters: Critter[] = [];
  private readonly basket = new Group();
  private readonly basketBerries: InstancedMesh;
  private readonly plateBerries: InstancedMesh;
  /** The plan of the plates and the basket while berries are shared. */
  private table: Table | null = null;
  /** Every berry on a plate: where it lies, and when it leaves the basket. */
  private berries: { readonly spot: Vector3; readonly at: number }[] = [];
  /** How many of them lie on each plate. */
  private berriesOn: readonly number[] = [];
  private landed = true;
  private readonly antLine: AntLine;
  private readonly crumbs: InstancedMesh;
  private crumbAt = -10;
  /** Which way each friend faces by itself, and how far it has turned after the biscuit. */
  private lookers: readonly Critter[] = [];
  private facing: number[] = [];
  private turned: number[] = [];
  /** Bites shown as crumbs on the plates, so they are only laid out again when it changes. */
  private crumbBites = -1;
  /** The flames on a big cake that nobody has cut yet. */
  private flames: Mesh[] = [];
  private readonly spoon = new Group();
  private spoonShow = 0;
  private readonly hearts: Heart[] = [];
  private readonly heartGeometry: ExtrudeGeometry;
  private readonly heartMaterial: MeshStandardMaterial;
  private servedAt = -10;
  private measureAt = -10;
  private munchAt = -10;
  private frownAt = -10;
  private readonly rights = new EventCounter();
  private readonly wrongs = new EventCounter();
  private readonly cuts = new EventCounter();
  private cutAt = -10;
  private readonly meadow = new PicnicMeadow();
  private readonly dummy = new Object3D();
  private readonly probe = new Vector3();

  // Materials for the food, shared by every piece.
  private readonly crust = paint('#d99a4e', { roughness: 0.75 });
  private readonly filling = paint('#f4c77d', { roughness: 0.7 });
  private readonly cream = paint('#8f7fe0', { roughness: 0.4 });
  private readonly jam = paint('#e2526e', { roughness: 0.35 });
  private readonly sponge = paint('#fff1d6', { roughness: 0.8 });
  private readonly flame = paint('#ffd84a', { emissive: '#ff9a1f', emissiveIntensity: 0.9 });
  private readonly frosting = paint('#fbd3e2', { roughness: 0.5 });
  private readonly honey = paint('#f6c24a', { roughness: 0.35, metalness: 0.05 });
  private readonly honeySide = paint('#d8962a', { roughness: 0.5 });
  private readonly ribbon = paint('#7fc4ef', { roughness: 0.5 });
  private readonly ribbonJam = paint('#b06ad9', { roughness: 0.5 });
  private readonly cloth = paint('#8fbfea', { roughness: 0.9 });
  private readonly plateMaterial = paint('#ffffff', { roughness: 0.35 });
  private readonly plateRim = paint('#8fc6ec', { roughness: 0.4 });
  private readonly laterRim = paint('#f2b632', { roughness: 0.4 });
  private readonly cherry = paint('#d81e45', { roughness: 0.25 });

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { fov: FOV, background: '#bfe6ff', shadows: true });
    this.fill.intensity = 1.5;
    this.sun.intensity = 2.2;
    this.sun.position.set(-4, 12, 7);
    this.sun.shadow.camera.left = -9;
    this.sun.shadow.camera.right = 9;
    this.sun.shadow.camera.top = 9;
    this.sun.shadow.camera.bottom = -9;

    this.scene.add(this.meadow.root);
    // The blanket.
    const blanket = new Mesh(
      new PlaneGeometry(BLANKET.width, BLANKET.depth),
      new MeshStandardMaterial({ map: checkerTexture('#e2526e', '#fff7f0', 8), roughness: 1 }),
    );
    (blanket.material.map as CanvasTexture).repeat.set(2, 1.3);
    blanket.rotation.x = -Math.PI / 2;
    blanket.position.y = 0.01;
    blanket.receiveShadow = true;
    const back = new Mesh(
      new PlaneGeometry(BACK.width, BACK.depth),
      new MeshStandardMaterial({ map: checkerTexture('#6fae5b', '#fff7e0', 8), roughness: 1 }),
    );
    (back.material.map as CanvasTexture).repeat.set(3, 0.6);
    back.rotation.x = -Math.PI / 2;
    back.position.set(BACK.x, 0.01, BACK.z);
    back.receiveShadow = true;
    this.scene.add(blanket, back, this.foods, this.covers, this.guests, this.plates, this.joined);
    // Two round blankets for "Who gets more?", in their own colours so each group reads as one.
    (['#f2b632', '#5ea7e0'] as const).forEach((colour, side) => {
      const mat = new Mesh(
        new CircleGeometry(MAT_RADIUS, 40),
        new MeshStandardMaterial({ map: checkerTexture(colour, '#fffaf0', 8), roughness: 1 }),
      );
      (mat.material.map as CanvasTexture).repeat.set(1.6, 1.6);
      mat.rotation.x = -Math.PI / 2;
      mat.position.set(side ? SIDE_X : -SIDE_X, 0.02, FOOD_Z);
      mat.receiveShadow = true;
      this.mats.add(mat);
    });
    this.mats.visible = false;
    this.scene.add(this.mats);

    // The berry basket and the berries, instanced.
    const weave = paint('#d9a35b', { roughness: 0.9 });
    const tub = new Mesh(new CylinderGeometry(0.75, 0.6, 0.55, 24, 1, true), weave);
    tub.position.y = 0.28;
    tub.castShadow = true;
    const bottom = new Mesh(new CircleGeometry(0.61, 24), paint('#8a5a2c', { roughness: 1 }));
    bottom.rotation.x = -Math.PI / 2;
    bottom.position.y = 0.02;
    const arc = new Shape();
    arc.absarc(0, 0, 0.75, 0, Math.PI, false);
    arc.absarc(0, 0, 0.68, Math.PI, 0, true);
    const handle = new Mesh(
      new ExtrudeGeometry(arc, { depth: 0.06, bevelEnabled: false }),
      paint('#9b6a35', { roughness: 0.9 }),
    );
    handle.position.set(0, 0.5, -0.03);
    this.basket.add(tub, bottom, handle);
    this.basket.position.set(0, 0, 0.5);
    this.basket.scale.setScalar(TABLE_BASKET);
    this.scene.add(this.basket);
    const berry = new SphereGeometry(0.075, 10, 8);
    const berryPaint = paint('#c4234a', { roughness: 0.3 });
    this.basketBerries = new InstancedMesh(berry, berryPaint, MAX_BERRIES);
    this.plateBerries = new InstancedMesh(berry, berryPaint, MAX_BERRIES);
    this.basketBerries.castShadow = this.plateBerries.castShadow = true;
    this.scene.add(this.basketBerries, this.plateBerries);

    // The ant line on its trail, and the biscuit it carries off when it arrives.
    this.antLine = new AntLine(BLANKET.width / 2);
    this.scene.add(this.antLine.root);
    // Crumbs the friends leave on their plates.
    this.crumbs = new InstancedMesh(new BoxGeometry(0.05, 0.035, 0.045), this.crust, MAX_CRUMBS);
    this.crumbs.count = 0;
    this.scene.add(this.crumbs);

    // The golden spoon.
    const gold = paint('#ffd23f', {
      metalness: 0.7,
      roughness: 0.25,
      emissive: '#7a5200',
      emissiveIntensity: 0.3,
    });
    const bowl = ball(gold, 0.28, 0, 0, 0, [0.8, 0.25, 1.1], 18);
    const stem = new Mesh(new CylinderGeometry(0.05, 0.07, 1.1, 10), gold);
    stem.rotation.x = Math.PI / 2;
    stem.position.z = 0.75;
    this.spoon.add(bowl, stem);
    this.spoon.position.set(0, 2.4, -0.4);
    this.spoon.visible = false;
    this.scene.add(this.spoon);

    // Hearts that float up from happy friends.
    const heart = new Shape();
    heart.moveTo(0, -0.12);
    heart.bezierCurveTo(-0.22, 0.02, -0.12, 0.18, 0, 0.08);
    heart.bezierCurveTo(0.12, 0.18, 0.22, 0.02, 0, -0.12);
    this.heartGeometry = new ExtrudeGeometry(heart, { depth: 0.05, bevelEnabled: false });
    this.heartMaterial = paint('#ff5c86', { emissive: '#ff2f6a', emissiveIntensity: 0.35 });
  }

  setState(frame: PicnicFrame) {
    const first = !this.frame;
    this.frame = frame;
    if (frame.share !== this.shareIndex) {
      this.shareIndex = frame.share;
      this.servedAt = -10;
      this.crumbAt = -10;
    }
    this.seat(frame);
    const joinedKey = frame.joined.join(',');
    if (joinedKey !== this.joinedKey) {
      this.joinedKey = joinedKey;
      this.buildJoined(frame.joined);
    }
    const foodKey = JSON.stringify(frame.foods) + frame.share;
    if (foodKey !== this.foodKey) {
      this.foodKey = foodKey;
      this.buildFoods(frame.foods);
    }
    const measureKey = JSON.stringify(frame.measure) + frame.share;
    if (measureKey !== this.measureKey) {
      this.measureKey = measureKey;
      this.buildMeasure(frame.measure);
    }
    if (frame.served && this.servedAt < 0) this.servedAt = this.elapsed;
    if (frame.crumbGone && this.crumbAt < 0) this.crumbAt = this.elapsed;
    const rights = this.rights.take(frame.rights);
    const wrongs = this.wrongs.take(frame.wrongs);
    const cuts = this.cuts.take(frame.cuts);
    if (!first) {
      if (rights) {
        this.munchAt = this.elapsed + SERVE_TIME * 0.7;
        this.burstHearts();
      }
      if (wrongs) this.frownAt = this.elapsed;
      if (cuts) this.cutAt = this.elapsed;
    }
    this.layoutBerries();
    const closeKey = frame.close
      ? `${frame.close} ${frame.guests.length} ${frame.timed} ${JSON.stringify(frame.table)}`
      : '';
    if (closeKey !== this.closeKey) {
      // Glides close and back; between two close views the marks are already in their new place.
      const still = !!closeKey && !!this.closeKey;
      this.closeKey = closeKey;
      this.takeAim(first || still);
    }
    if (frame.finished) this.burstHearts();
    this.draw();
  }

  // ---- Building ---------------------------------------------------------------------------------

  /** Puts the friends and their plates in their places, when either has changed. */
  private seat(frame: PicnicFrame) {
    // Round a pie or a cake alone they sit closer than round a bar or a jug.
    const round = frame.foods.length === 1 && roundFood(frame.foods[0].food);
    const table =
      frame.close === 'deal' && frame.table
        ? layTable(frame.guests.length, frame.table, this.width, this.height, frame.timed)
        : null;
    const pair = frame.kind === 'compare';
    const guestKey = JSON.stringify([
      frame.sides ?? frame.guests,
      pair,
      round,
      table?.plates,
      table?.basket,
      frame.berries?.later,
    ]);
    if (guestKey === this.guestKey) return;
    this.guestKey = guestKey;
    this.table = table;
    if (table) this.buildTable(frame.guests, table, frame.berries?.later ?? 0);
    else if (frame.sides) this.buildSides(frame.sides, true);
    else if (pair) this.buildSides([frame.guests.slice(0, 1), frame.guests.slice(1, 2)], false);
    else this.buildGuests(frame.guests, round);
    this.mats.visible = pair;
    // Between the two blankets the biscuit lies in the middle, clear of both fractions; berries
    // are shared behind it.
    this.antLine.root.position.set(pair ? 0.7 : 0, 0, pair ? 0.12 : table ? table.front - 1.55 : 0);
    // New plates: the food is laid again so its pieces know where to go.
    this.foodKey = '';
  }

  /** Sharing berries: the plates in rows, a friend behind each; nobody sits at one for later. */
  private buildTable(kinds: readonly FriendKind[], table: Table, later: number) {
    this.clear(this.guests, true);
    this.clear(this.plates);
    this.critters = [];
    this.sideSpots = [];
    this.plateSpots = table.plates.map(({ x, z }, index) => {
      const spot = new Vector3(x, 0.03, z);
      const saved = index >= kinds.length - later;
      this.plates.add(this.plate(TABLE_PLATE, spot, saved ? this.laterRim : this.plateRim));
      if (saved) {
        this.plates.add(this.lunchBox(x, z - TABLE_PLATE - 0.2));
        return spot;
      }
      const critter = new Critter(kinds[index], index);
      critter.root.position.set(x, 0, z - TABLE_PLATE - 0.17);
      critter.root.scale.setScalar(TABLE_FRIEND);
      this.critters.push(critter);
      this.guests.add(critter.root);
      return spot;
    });
    this.basket.position.set(table.basket.x, 0, table.basket.z);
  }

  /** Behind a plate for later: the lunch box its berries go home in. */
  private lunchBox(x: number, z: number) {
    const box = new Group();
    const tin = new Mesh(new BoxGeometry(0.62, 0.26, 0.36), this.cloth);
    tin.position.y = 0.13;
    const lid = new Mesh(new BoxGeometry(0.66, 0.06, 0.4), this.laterRim);
    lid.position.y = 0.29;
    const knob = ball(this.laterRim, 0.06, 0, 0.35, 0, [1, 0.8, 1], 10);
    tin.castShadow = lid.castShadow = true;
    box.add(tin, lid, knob);
    box.position.set(x, 0, z);
    return box;
  }

  /**
   * The guests sit round the food, each facing it with a plate of its own in front of it, so
   * "everyone gets one piece" is a plate per friend.
   */
  private buildGuests(kinds: readonly FriendKind[], round: boolean) {
    this.clear(this.guests, true);
    this.clear(this.plates);
    this.critters = [];
    this.plateSpots = [];
    this.sideSpots = [];
    const seats = seatsRound(kinds.length, FOOD_Z, round);
    kinds.forEach((kind, index) => {
      const seat = seats[index];
      const critter = new Critter(kind, index);
      critter.root.position.set(seat.x, 0, seat.z);
      critter.root.rotation.y = seat.facing;
      critter.root.scale.setScalar(seat.scale);
      this.critters.push(critter);
      this.guests.add(critter.root);
      const spot = new Vector3(seat.plateX, 0.03, seat.plateZ);
      this.plates.add(this.plate(PLATE_RADIUS * seat.scale, spot));
      this.plateSpots.push(spot);
    });
  }

  /** A picnic plate: a white well with a raised blue rim. */
  private plate(radius: number, spot: Vector3, edge = this.plateRim) {
    const plate = new Group();
    const well = new Mesh(
      new CylinderGeometry(radius * 0.86, radius * 0.72, 0.035, 28),
      this.plateMaterial,
    );
    well.position.y = -0.005;
    well.receiveShadow = true;
    const rim = new Mesh(new TorusGeometry(radius * 0.9, radius * 0.11, 8, 32), edge);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.02;
    rim.scale.z = 0.55;
    rim.castShadow = true;
    rim.receiveShadow = true;
    plate.add(well, rim);
    plate.position.copy(spot);
    return plate;
  }

  /**
   * "Who gets more?": each pie's friends sit in an arc round its far side, each with a plate, so
   * three friends round one pie and eight round the other can be seen without counting. The more
   * friends, the smaller they sit and the smaller their plates. When each side is one friend's
   * several pieces there are no plates.
   */
  private buildSides(sides: readonly (readonly FriendKind[])[], plates: boolean) {
    this.clear(this.guests, true);
    this.clear(this.plates);
    this.critters = [];
    this.plateSpots = [];
    this.sideSpots = sides.map((kinds, side) => {
      const centreX = side ? SIDE_X : -SIDE_X;
      const count = kinds.length;
      // The inner ends stop short of the middle so the two groups stay apart.
      const step = count > 1 ? Math.min(0.7, RING_ARC / (count - 1)) : 0;
      const gap = RING_SEAT * step;
      const scale = count > 1 ? Math.min(0.78, Math.max(0.42, gap / 0.86)) : 0.78;
      const plateRadius = count > 1 ? Math.min(0.3, Math.max(0.12, gap * 0.42)) : 0.3;
      const spots = kinds.map((kind, index) => {
        const angle = (index - (count - 1) / 2) * step;
        const critter = new Critter(kind, index + side * 10);
        critter.root.position.set(
          centreX + Math.sin(angle) * RING_SEAT,
          0,
          FOOD_Z - Math.cos(angle) * RING_SEAT,
        );
        // Facing their pie.
        critter.root.rotation.y = -angle;
        critter.root.scale.setScalar(scale);
        this.critters.push(critter);
        this.guests.add(critter.root);
        if (!plates) return null;
        const spot = new Vector3(
          centreX + Math.sin(angle) * RING_PLATE,
          0.03,
          FOOD_Z - Math.cos(angle) * RING_PLATE,
        );
        this.plates.add(this.plate(plateRadius + 0.03, spot));
        return spot;
      });
      return spots.filter((spot) => !!spot);
    });
  }

  private buildJoined(kinds: readonly FriendKind[]) {
    this.clear(this.joined, true);
    this.joinedCritters = kinds.map((kind, index) => {
      const critter = new Critter(kind, index + 20);
      // Two rows, the back one between the friends in front, so all of them can be seen.
      const x = BACK.x - (BACK.width - 1) / 2 + ((BACK.width - 1) * (index + 0.5)) / FRIENDS.length;
      critter.root.position.set(x, 0, BACK.z + (index % 2 ? -0.42 : 0.3));
      critter.root.scale.setScalar(0.62);
      this.joined.add(critter.root);
      return critter;
    });
  }

  private buildMeasure(measure: PicnicFrame['measure']) {
    if (this.measure) {
      this.scene.remove(this.measure.root);
      disposeTree(this.measure.root);
    }
    this.measure = measure
      ? measure.unit === 'litre'
        ? buildJug(measure.share)
        : buildClock(measure.share)
      : null;
    if (!this.measure) return;
    this.measure.root.position.set(0, VESSEL_Y, FOOD_Z);
    this.scene.add(this.measure.root);
    this.measureAt = this.elapsed;
  }

  private buildFoods(foods: readonly FoodOnBlanket[]) {
    this.clear(this.foods);
    this.clear(this.covers);
    this.pieces = [];
    this.flames = [];
    const spread = foods.length > 1 ? SIDE_X : 0;
    foods.forEach((food, foodIndex) => {
      const centre = new Vector3(foods.length > 1 ? (foodIndex ? spread : -spread) : 0, 0, FOOD_Z);
      if (food.covered) {
        const dome = ball(this.cloth, 0.95, centre.x, 0, centre.z, [1, 0.75, 1], 24);
        this.covers.add(dome);
        return;
      }
      const made =
        food.food === 'pie' || food.food === 'cake'
          ? this.roundPieces(food, centre, foods.length > 1 ? SIDE_PIE : PIE_RADIUS)
          : this.stripPieces(food, centre, foods.length > 1 ? SIDE_STRIP : STRIP_LENGTH);
      // On a comparison with friends round each pie, every friend gets a slice of their own pie.
      const spots = this.sideSpots[foodIndex];
      made.forEach((piece, index) => {
        this.foods.add(piece.mesh);
        this.pieces.push(spots ? this.onPlate(piece, spots[index], centre) : piece);
      });
      // Pieces go to the plates in order once served (a comparison stays on its blankets).
      // A ribbon that is measured stays whole.
      if (foods.length === 1 && this.frame?.kind !== 'measure')
        this.pieces = this.pieces.map((piece, index) =>
          this.onPlate(piece, this.plateSpots[index], centre),
        );
    });
  }

  /**
   * Sends a piece to a plate. A wedge turns on the way so it points from the food toward the
   * plate, crust out, and its middle (not its tip) lands on the plate.
   */
  private onPlate(piece: Piece, spot: Vector3 | undefined, centre: Vector3): Piece {
    if (!spot) return piece;
    const out = piece.middle.length();
    if (!out) {
      const plate = spot.clone();
      plate.y = piece.home.y;
      return { ...piece, plate };
    }
    const facing = Math.atan2(spot.x - centre.x, -(spot.z - centre.z));
    const middle = Math.atan2(piece.middle.x, -piece.middle.z);
    const plate = new Vector3(
      spot.x - Math.sin(facing) * out * ON_PLATE,
      piece.home.y,
      spot.z + Math.cos(facing) * out * ON_PLATE,
    );
    return { ...piece, plate, turn: middle - facing };
  }

  private roundPieces(food: FoodOnBlanket, centre: Vector3, radius: number): Piece[] {
    const cake = food.food === 'cake';
    const height = cake ? 0.42 : 0.2;
    const total = food.sizes.reduce((a, b) => a + b, 0) || 1;
    const cut = food.sizes.length > 1;
    let start = 0;
    return food.sizes.map((size, index) => {
      const share = size / total;
      const middle = (start + share / 2) * Math.PI * 2;
      const geometry = new ExtrudeGeometry(
        cut
          ? wedgeShape(radius, start, start + share)
          : (() => {
              const s = new Shape();
              s.absarc(0, 0, radius, 0, Math.PI * 2, false);
              return s;
            })(),
        {
          depth: height,
          bevelEnabled: true,
          bevelThickness: 0.03,
          bevelSize: 0.03,
          bevelSegments: 2,
          curveSegments: 36,
        },
      );
      geometry.rotateX(-Math.PI / 2);
      const top: Material = food.shaded[index]
        ? this.jam
        : food.second?.[index]
          ? this.cream
          : cake
            ? this.frosting
            : this.filling;
      const side: Material = cake ? this.sponge : this.crust;
      const mesh = new Mesh(geometry, [top, side]);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      const group = new Group();
      group.add(mesh);
      // Eaten: its place on the blanket stays empty.
      group.visible = !food.gone?.[index];
      if (cake && !cut)
        for (const [x, z] of [
          [0, -0.4],
          [-0.35, 0.25],
          [0.35, 0.25],
        ])
          group.add(ball(this.cherry, 0.09, x, height + 0.1, z, [1, 1, 1], 10));
      if (this.frame?.cake && !cut) this.lightCandles(group, height, radius);
      const away = cut ? 0.07 : 0;
      const home = new Vector3(
        centre.x + Math.sin(middle) * away,
        0.05,
        centre.z - Math.cos(middle) * away,
      );
      group.position.copy(home);
      start += share;
      // A thin wedge's middle sits about halfway out; a half pie's a little nearer the tip.
      const out = cut ? radius * (share > 0.3 ? 0.42 : 0.55) : 0;
      const middleAt = new Vector3(Math.sin(middle) * out, 0, -Math.cos(middle) * out);
      return { mesh: group, home, middle: middleAt, plate: null, turn: 0 };
    });
  }

  /** The last share of a round comes with candles. They go out at the first cut. */
  private lightCandles(cake: Group, height: number, radius: number) {
    [-0.55, -0.22, 0.22, 0.55].forEach((along, index) => {
      const x = along * radius;
      const z = -(0.55 - Math.abs(along) * 0.5) * radius;
      const wax = new Mesh(new CylinderGeometry(0.045, 0.045, 0.34, 12), index % 2 ? this.jam : this.cream); // prettier-ignore
      wax.position.set(x, height + 0.17, z);
      const flame = ball(this.flame, 0.07, x, height + 0.43, z, [0.8, 1.5, 0.8], 10);
      this.flames.push(flame);
      cake.add(wax, flame);
    });
  }

  private stripPieces(food: FoodOnBlanket, centre: Vector3, length: number): Piece[] {
    const ribbon = food.food === 'ribbon';
    const depth = ribbon ? 0.34 : 0.9;
    const height = ribbon ? 0.05 : 0.28;
    const total = food.sizes.reduce((a, b) => a + b, 0) || 1;
    const gap = food.sizes.length > 1 ? 0.07 : 0;
    const usable = length - gap * (food.sizes.length - 1);
    let x = centre.x - length / 2;
    return food.sizes.map((size, index) => {
      const width = (usable * size) / total;
      const jam = food.shaded[index];
      const plain = ribbon ? this.ribbon : this.honey;
      const top = jam
        ? ribbon
          ? this.ribbonJam
          : this.jam
        : food.second?.[index]
          ? this.cream
          : plain;
      const side = ribbon ? top : this.honeySide;
      const mesh = new Mesh(new BoxGeometry(width, height, depth), [
        side,
        side,
        top,
        side,
        side,
        side,
      ]);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      const home = new Vector3(x + width / 2, 0.05 + height / 2, centre.z);
      mesh.position.copy(home);
      mesh.visible = !food.gone?.[index];
      x += width + gap;
      return { mesh, home, middle: new Vector3(), plate: null, turn: 0 };
    });
  }

  /** Puts the berries in the basket and plans the ones on the plates, rows of five on each. */
  private layoutBerries() {
    const berries = this.frame?.berries;
    this.basket.visible = !!berries;
    const left = Math.min(berries?.basket ?? 0, MAX_BERRIES);
    const { x, z } = this.basket.position;
    for (let i = 0; i < left; i++) {
      // A sunflower spiral, layer on layer, fills the basket evenly.
      const layer = Math.floor(i / BASKET_LAYER);
      const angle = i * 2.39996;
      const radius = 0.5 * Math.sqrt(((i % BASKET_LAYER) + 0.5) / BASKET_LAYER);
      this.dummy.position.set(
        x + Math.cos(angle) * radius,
        0.26 + layer * 0.1,
        z + Math.sin(angle) * radius,
      );
      this.dummy.updateMatrix();
      this.basketBerries.setMatrixAt(i, this.dummy.matrix);
    }
    this.basketBerries.count = left;
    this.basketBerries.instanceMatrix.needsUpdate = true;

    const before = this.berries;
    const had = this.berriesOn;
    this.berries = [];
    this.berriesOn = berries?.plates ?? [];
    // Where each plate's berries started in the list before.
    let start = 0;
    berries?.plates.forEach((count, plate) => {
      const spot = this.plateSpots[plate];
      if (!spot) return;
      const [from, old] = [start, had[plate] ?? 0];
      start += old;
      for (let i = 0; i < count; i++) {
        const { x, y } = onPlate(i, count);
        this.berries.push({
          spot: new Vector3(spot.x + x * TABLE_PLATE, 0.09, spot.z + y * TABLE_PLATE),
          // The new handful flies, plate after plate; the others are there or on their way.
          at:
            i < old && before[from + i]
              ? before[from + i].at
              : this.calm
                ? -10
                : this.elapsed + (i - old) * NEXT_BERRY * 2 + plate * NEXT_BERRY,
        });
      }
    });
    this.landed = false;
    this.flyBerries(this.elapsed);
  }

  /** Every berry on its plate, or on its way there from the basket. */
  private flyBerries(t: number) {
    if (this.landed) return;
    this.landed = true;
    const { x, z } = this.basket.position;
    this.berries.slice(0, MAX_BERRIES).forEach(({ spot, at }, index) => {
      const way = Math.max(0, Math.min(1, (t - at) / FLIGHT));
      if (way < 1) this.landed = false;
      const go = smooth(way);
      this.dummy.position.set(
        x + (spot.x - x) * go,
        0.4 + (spot.y - 0.4) * go + Math.sin(way * Math.PI) * 0.7,
        z + (spot.z - z) * go,
      );
      this.dummy.updateMatrix();
      this.plateBerries.setMatrixAt(index, this.dummy.matrix);
    });
    this.plateBerries.count = Math.min(this.berries.length, MAX_BERRIES);
    this.plateBerries.instanceMatrix.needsUpdate = true;
  }

  private burstHearts() {
    if (this.calm) return;
    const spots = this.critters.length ? this.critters : this.joinedCritters;
    spots.slice(0, 8).forEach((critter, index) => {
      const mesh = new Mesh(this.heartGeometry, this.heartMaterial);
      mesh.position.copy(critter.root.position).add(new Vector3(0, 1.3, 0.2));
      this.scene.add(mesh);
      this.hearts.push({
        mesh,
        born: this.elapsed + index * 0.12 + SERVE_TIME * 0.6,
        drift: (index % 3) - 1,
      });
    });
  }

  /**
   * Empties a group. Friends own their materials and are freed whole; food, plates and covers
   * share this world's materials, so only their shapes are freed.
   */
  private clear(group: Group, own = false) {
    for (const child of [...group.children]) {
      group.remove(child);
      if (own) disposeTree(child);
      else
        child.traverse((object) => {
          if (object instanceof Mesh) object.geometry.dispose();
        });
    }
  }

  // ---- Camera -----------------------------------------------------------------------------------

  protected override layout(aspect: number) {
    this.camera.clearViewOffset();
    super.layout(aspect);
    // Pull back until the blanket, the guests' heads and the back blanket all fit.
    const points = [
      new Vector3(-BLANKET.width / 2, 0, BLANKET.depth / 2),
      new Vector3(BLANKET.width / 2, 0, BLANKET.depth / 2),
      new Vector3(-SEAT_OVAL.x - 0.2, 1.3, FOOD_Z),
      new Vector3(SEAT_OVAL.x + 0.2, 1.3, FOOD_Z),
      new Vector3(0, 1.4, FOOD_Z - SEAT_OVAL.z),
      new Vector3(-BACK.width / 2 + 0.6, 0.9, BACK.z),
      new Vector3(BACK.width / 2 - 0.6, 0.9, BACK.z),
    ];
    // Wide boxes look across the meadow; tall ones look down on the blanket so it fills the
    // height instead of leaving a band of empty grass above the friends.
    const pitch = aspect > 1.6 ? 0.62 : aspect < 1 ? 0.78 : 0.72;
    let distance = 6;
    for (let tries = 0; tries < 80; tries++) {
      this.aim(distance, pitch);
      const fits = points.every((point) => {
        const p = this.probe.copy(point).project(this.camera);
        return Math.abs(p.x) < 0.94 && p.y < 0.92 && p.y > -0.95;
      });
      if (fits) break;
      distance *= 1.05;
    }
    // A tall box has room to spare above and below: centre the picnic in it, a touch low so
    // the trees and the sky show above the friends.
    let top = -Infinity;
    let bottom = Infinity;
    for (const point of points) {
      const p = this.probe.copy(point).project(this.camera);
      top = Math.max(top, p.y);
      bottom = Math.min(bottom, p.y);
    }
    const middle = (top + bottom) / 2 + 0.08;
    const { y, z } = this.camera.position;
    this.wide = { ...this.wide, eyeY: y, eyeZ: z, offset: (-middle * this.height) / 2 };
    this.takeAim(true);
  }

  private aim(distance: number, pitch: number) {
    this.camera.position.set(0, 0.2 + Math.sin(pitch) * distance, 0.2 + Math.cos(pitch) * distance);
    this.camera.lookAt(0, this.wide.lookY, this.wide.lookZ);
    this.camera.updateMatrixWorld();
  }

  /** Close to the food while a child cuts or reads it, back to everybody once it is shared. */
  private takeAim(now: boolean) {
    const closeUp = this.frame?.close;
    if (closeUp) {
      const { guests, timed, table } = this.frame!;
      const { width, height } = this;
      const view = closeUpView(closeUp, guests.length, width, height, timed, table);
      this.wanted = {
        eyeY: view.eye.y,
        eyeZ: view.eye.z,
        lookY: view.look.y,
        lookZ: view.look.z,
        offset: -view.shift,
      };
    } else this.wanted = this.wide;
    if (now || this.calm) this.pose = { ...this.wanted };
    this.point();
  }

  private point() {
    const { width, height } = this;
    this.camera.position.set(0, this.pose.eyeY, this.pose.eyeZ);
    this.camera.lookAt(0, this.pose.lookY, this.pose.lookZ);
    this.camera.setViewOffset(width, height, 0, this.pose.offset, width, height);
    this.camera.updateMatrixWorld();
  }

  private follow(dt: number) {
    let away = 0;
    for (const key of ['eyeY', 'eyeZ', 'lookY', 'lookZ', 'offset'] as const) {
      away = Math.max(away, Math.abs(this.wanted[key] - this.pose[key]));
      this.pose[key] = approach(this.pose[key], this.wanted[key], 7, dt);
    }
    if (!away) return;
    if (away < 0.004) this.pose = { ...this.wanted };
    this.point();
  }

  // ---- Every frame ------------------------------------------------------------------------------

  protected update(dt: number, t: number) {
    const frame = this.frame;
    if (!frame) return;
    const calm = this.calm;
    this.meadow.update(t, calm);
    this.follow(dt);
    // Pieces: parted while cutting, carried to the plates once served.
    const served = this.servedAt >= 0 ? smooth((t - this.servedAt) / SERVE_TIME) : 0;
    const cutPop = t - this.cutAt < 0.3 ? Math.sin(((t - this.cutAt) / 0.3) * Math.PI) * 0.05 : 0;
    // Once on the plates, the friends eat: each bite leaves the piece smaller and crumbs about.
    const bites = this.bitesTaken(t);
    this.layoutCrumbs(bites);
    this.pieces.forEach((piece, index) => {
      const lift = served > 0 && served < 1 && piece.plate ? Math.sin(served * Math.PI) * 0.8 : 0;
      const target = piece.plate && served > 0 ? piece.plate : piece.home;
      const from = piece.home;
      const s = piece.plate ? served : 0;
      piece.mesh.position.set(
        from.x + (target.x - from.x) * s,
        from.y + (target.y - from.y) * s + lift + cutPop,
        from.z + (target.z - from.z) * s,
      );
      const shrink = piece.plate ? 1 - s * (1 - ON_PLATE) : 1;
      const eaten = piece.plate ? 1 - bites * BITTEN : 1;
      piece.mesh.scale.set(shrink * eaten, shrink, shrink * eaten);
      piece.mesh.rotation.y = piece.turn * s;
      // A slip makes the pieces wobble.
      const frown = t - this.frownAt;
      piece.mesh.rotation.z =
        frown < 0.8 && !calm ? Math.sin(frown * 30 + index) * 0.06 * (1 - frown / 0.8) : 0;
    });
    this.flyBerries(t);
    // The jug fills and the clock's hour runs when a share starts.
    this.measure?.fill(calm ? 1 : smooth((t - this.measureAt) / 1.1));
    this.flames.forEach((flame, index) => {
      const flicker = calm
        ? 0
        : Math.sin(t * 11 + index * 2) * 0.5 + Math.sin(t * 17 + index) * 0.5;
      flame.scale.set(0.8, 1.5 + flicker * 0.22, 0.8);
      flame.rotation.z = flicker * 0.12;
    });
    // Friends.
    const mood = {
      calm,
      munchAt: this.munchAt,
      frownAt: this.frownAt,
      dancing: frame.finished && !calm,
    };
    this.critters.forEach((critter, index) =>
      critter.update(t, frame.named && !index ? { ...mood, waves: 3.4 } : mood),
    );
    this.lookAfter(dt, frame, calm);
    for (const critter of this.joinedCritters)
      critter.update(t, {
        calm,
        munchAt: -10,
        frownAt: -10,
        dancing: frame.finished && !calm,
        waves: 9,
      });
    // Plates wobble at a slip.
    const frown = t - this.frownAt;
    this.plates.children.forEach((plate, index) => {
      plate.rotation.z =
        frown < 0.8 && !calm ? Math.sin(frown * 26 + index) * 0.12 * (1 - frown / 0.8) : 0;
    });
    // The ant line.
    this.antLine.update(
      t,
      frame.ants,
      this.crumbAt >= 0 ? t - this.crumbAt : -1,
      frame.served,
      calm,
    );
    // The golden spoon.
    this.spoonShow = approach(this.spoonShow, frame.golden ? 1 : 0, 6, dt);
    this.spoon.visible = this.spoonShow > 0.02;
    this.spoon.scale.setScalar(Math.max(0.001, easeOutBack(this.spoonShow)));
    this.spoon.rotation.set(0.4, calm ? 0.6 : t * 1.4, 0.3);
    this.spoon.position.y = 2.4 + (calm ? 0 : Math.sin(t * 2) * 0.12);
    // Hearts float up and fade.
    for (let i = this.hearts.length - 1; i >= 0; i--) {
      const heart = this.hearts[i];
      const age = t - heart.born;
      heart.mesh.visible = age >= 0;
      if (age < 0) continue;
      heart.mesh.position.y += dt * 0.9;
      heart.mesh.position.x += Math.sin(age * 4) * dt * 0.3 * heart.drift;
      heart.mesh.scale.setScalar(Math.min(1, age * 4) * (1 - Math.max(0, age - 1.1) / 0.5));
      heart.mesh.rotation.y = Math.sin(age * 3) * 0.5;
      if (age > 1.6) {
        this.scene.remove(heart.mesh);
        this.hearts.splice(i, 1);
      }
    }
  }

  /**
   * The friends turn their heads after the biscuit while the ants parade it past them. After an
   * uneven cut whoever has the smallest piece looks over at the biggest one, which says what is
   * wrong and not where the cut belongs.
   */
  private lookAfter(dt: number, frame: PicnicFrame, calm: boolean) {
    if (this.lookers !== this.critters) {
      this.lookers = this.critters;
      this.facing = this.critters.map((critter) => critter.root.rotation.y);
      this.turned = this.critters.map(() => 0);
    }
    const looking = frame.crumbGone && !frame.served && frame.ants !== null;
    const { prize } = this.antLine;
    const envy = this.elapsed - this.frownAt < ENVIES ? enviesAfter(frame) : null;
    this.critters.forEach((critter, index) => {
      const { position, rotation } = critter.root;
      const facing = this.facing[index]!;
      let turn = 0;
      const goal = index === envy?.from ? this.critters[envy.to]!.root.position : looking ? prize : null; // prettier-ignore
      if (goal) {
        const at = Math.atan2(goal.x - position.x, goal.z - position.z) - facing;
        turn = Math.max(-0.8, Math.min(0.8, Math.atan2(Math.sin(at), Math.cos(at))));
      }
      this.turned[index] = approach(this.turned[index]!, turn, calm ? 40 : 6, dt);
      rotation.y = facing + this.turned[index]!;
    });
  }

  /** How many bites each friend has taken of its piece: none until the share is served. */
  private bitesTaken(t: number) {
    if (this.servedAt < 0) return 0;
    const munch = t - this.munchAt;
    return BITES.filter((at) => munch >= at).length;
  }

  /** Crumbs round every eaten piece: a few more at each bite. */
  private layoutCrumbs(bites: number) {
    if (bites === this.crumbBites) return;
    this.crumbBites = bites;
    let count = 0;
    this.pieces.forEach((piece, plate) => {
      if (!piece.plate || !piece.mesh.visible) return;
      for (let i = 0; i < bites * CRUMBS_PER_BITE && count < MAX_CRUMBS; i++, count++) {
        const angle = plate * 1.9 + i * 2.39996;
        const radius = 0.16 + ((i * 7 + plate * 3) % 5) * 0.035;
        this.dummy.position.set(
          piece.plate.x + Math.cos(angle) * radius,
          0.06,
          piece.plate.z + Math.sin(angle) * radius * 0.8,
        );
        this.dummy.rotation.set(0, angle, (i % 3) * 0.3);
        this.dummy.updateMatrix();
        this.crumbs.setMatrixAt(count, this.dummy.matrix);
      }
    });
    this.crumbs.count = count;
    this.crumbs.instanceMatrix.needsUpdate = true;
  }

  override dispose() {
    this.heartGeometry.dispose();
    this.heartMaterial.dispose();
    this.meadow.dispose();
    super.dispose();
  }
}
