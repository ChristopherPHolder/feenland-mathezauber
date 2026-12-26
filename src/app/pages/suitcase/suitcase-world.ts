import { Color, Group, type Mesh, MeshBasicMaterial, PMREMGenerator, Vector3 } from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { dragonById, DRAGONS } from '../../core/dragons/dragons';
import { DragonModel } from '../../shared/three/dragons/dragon-model';
import { buildHero, type HeroModel } from '../../shared/three/hero/hero';
import {
  approach,
  bounce,
  clamp01,
  easeOut,
  easeOutBack,
  EventCounter,
  impactSquash,
  smooth,
  Spring,
} from '../../shared/three/motion';
import { ParticleShape, ParticleSystem } from '../../shared/three/particles';
import { disposeTree, Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import {
  ALONG_GAP,
  CHANGE_SECONDS,
  CLOSE_SECONDS,
  DROP_SECONDS,
  FLY_SECONDS,
  INHALE_SECONDS,
  type PlacedThing,
  SCATTER_SECONDS,
  STICKER_SECONDS,
  type SuitcaseFrame,
} from './suitcase-frame';
import {
  CAMERA_DISTANCE,
  CAMERA_PITCH,
  SHELF_Z,
  type SuitcaseLayout,
  suitcaseLayout,
  depthOf,
  unproject,
} from './suitcase-layout';
import { TRIPS } from './suitcase-levels';
import { Kit, middleOf, thingMesh } from './suitcase-models';
import {
  BED_WIDTH,
  buildBed,
  buildCase,
  buildPillows,
  buildShelf,
  buildView,
  buildWall,
  CASE,
  type CaseModel,
  LID_OPEN,
  WALL_Z,
  WINDOW,
} from './suitcase-room';
import { WaitingBalloon } from './suitcase-balloon';

/** The case lies on the bed with its middle here. */
const CASE_Z = -0.42;
/** A new thing is held up here for everyone to see. */
const SHOW = new Vector3(0, 1.72, 0.35);
const SHOW_SCALE = 1.15;
/** Two things that change places are held up this far left and right of it. */
const PAIR_SIDE = 0.72;
const PAIR_SCALE = 0.98;
/** The dragon on the right, the hero on the left. */
const DRAGON = new Vector3(1.58, 0.03, -0.62);
const DRAGON_SCALE = 0.8;
const HERO = new Vector3(-1.64, 0.03, -0.3);
const HERO_SCALE = 1.22;
/** In front of the shelf's boards: things on their way pass here. */
const AHEAD_Z = SHELF_Z + 0.85;
/** How big things are inside the case. */
const PACKED_SCALE = 0.56;
/** The last case: when it hops up on its end, and when they set off. */
const STAND_SECONDS = 0.95;
const TAKE_OFF = 2.15;

/** What a thing is doing: resting on the shelf, held up, or in the case. */
type Spot = 'shelf' | 'shown' | 'left' | 'right' | 'packed';

const heldUp = (spot: Spot) => spot === 'shown' || spot === 'left' || spot === 'right';

/** One thing on its way: every move starts where the thing is, however it got there. */
class Item {
  spot: Spot = 'shelf';
  readonly mesh: Mesh;
  /** Turns the thing round its own middle. */
  readonly pivot = new Group();
  readonly middle: number;
  readonly from = new Vector3();
  readonly to = new Vector3();
  fromScale = 1;
  toScale = 1;
  start = -100;
  length = 0;
  lift = 0;
  spins = 0;
  /** Lands with two little bounces: blown on to the shelf. */
  bounces = false;
  slipAt = -100;
  order = 0;
  cell = 0;

  constructor(mesh: Mesh) {
    this.mesh = mesh;
    this.middle = middleOf(mesh);
    mesh.position.y = -this.middle;
    this.pivot.add(mesh);
  }
}

/**
 * The packing room in 3D: the child's hero and their baby dragon on a cabin bed with an open
 * suitcase between them, a window on where the trip goes, and the shelf with the things. New
 * things float up over the case and drop in; the dragon breathes in and sneezes everything back
 * on to the shelf; what the child taps flies into the case; the lid falls shut. After the last
 * case it hops up on its end, gets its travel sticker, and they fly off through the window.
 *
 * It only draws the frame the game gives it. The camera is the one `suitcase-layout` describes,
 * so the page's buttons lie exactly on the things.
 */
export class SuitcaseWorld extends Stage implements StateWorld<SuitcaseFrame> {
  private readonly kit = new Kit();
  private frame?: SuitcaseFrame;
  private plan?: SuitcaseLayout;
  private count = 0;

  /** The room and the shelf are built for the screen's shape. */
  private readonly room = new Group();
  private view?: Group;
  private trip = '';
  private readonly balloon: WaitingBalloon;
  private timed = false;
  /** How late it is outside: 0 morning, 1 the balloon is gone. */
  private dusk = 0;
  private readonly morning = new Color('#fff0d8');
  private readonly evening = new Color('#ffbd86');
  private readonly blueHour = new Color('#c3c0f2');
  private readonly skyLight = new Color('#ffffff');
  private flutter = false;
  private readonly luggage: CaseModel;
  private readonly lid = new Spring(LID_OPEN, { frequency: 2.4, damping: 0.42 });
  private readonly squash = new Spring(1, { frequency: 3.4, damping: 0.32 });
  private readonly halo: Mesh;
  private readonly haloLight: MeshBasicMaterial;
  private glow = 0;

  private hero?: HeroModel;
  private heroKey = '';
  private dragon?: DragonModel;
  private dragonId = '';
  private readonly items = new Map<string, Item>();

  private readonly sneezes = new EventCounter();
  private readonly packs = new EventCounter();
  private readonly slips = new EventCounter();
  private readonly closes = new EventCounter();
  private sneezeAt = -100;
  private closeAt = -100;
  private slipAt = -100;
  private leaveAt = -100;
  private slapped = false;
  private thudded = true;
  private puffed = true;
  private cheer = 0;
  private wave = 0;
  private shrug = 0;
  private reach = 0;
  private trail = 0;
  private motes = 0;

  private readonly fx = new ParticleSystem({ capacity: 420 });
  private readonly at = new Vector3();

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, {
      shadows: true,
      shadowSoftness: 3,
      toneMapping: 'neutral',
      exposure: 1.02,
      background: '#f3dfe6',
    });
    const { kit, scene } = this;
    // Morning light from the window side, front left, and soft light from all round.
    this.sun.color.set('#fff0d8');
    this.sun.intensity = 2.3;
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.normalBias = 0.02;
    this.sun.shadow.mapSize.set(2048, 2048);
    scene.add(this.sun.target);
    this.fill.intensity = 0.65;
    const studio = new PMREMGenerator(this.renderer);
    scene.environment = studio.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.55;
    studio.dispose();

    this.luggage = buildCase(kit);
    this.luggage.root.position.set(0, 0, CASE_Z);
    scene.add(this.luggage.root, this.room);
    this.balloon = new WaitingBalloon(kit, this.fx);
    scene.add(this.balloon.group);

    // Rays behind the thing that is held up.
    this.haloLight = new MeshBasicMaterial({
      color: '#fff6cf',
      transparent: true,
      opacity: 0,
      depthWrite: false,
      toneMapped: false,
    });
    this.halo = this.kit.bake('halo', () => rays(this.kit));
    this.halo.material = this.haloLight;
    this.halo.visible = false;
    scene.add(this.halo, this.fx);
  }

  // ---- The screen's shape --------------------------------------------------------------------

  protected override layout(aspect: number) {
    super.layout(aspect);
    if (this.count) this.arrange();
  }

  /** Lays the room out for the screen: the camera, the shelf, the bed and where things stand. */
  private arrange() {
    const { width, height, camera } = this;
    const plan = suitcaseLayout(this.count, width, height, this.timed);
    this.plan = plan;
    const { lens } = plan;
    camera.fov = (2 * Math.atan(height / (2 * lens.focal)) * 180) / Math.PI;
    camera.aspect = width / height;
    camera.position.set(
      0,
      Math.sin(CAMERA_PITCH) * CAMERA_DISTANCE,
      Math.cos(CAMERA_PITCH) * CAMERA_DISTANCE,
    );
    camera.lookAt(0, 0, 0);
    camera.setViewOffset(width, height, width / 2 - lens.x, height / 2 - lens.y, width, height);

    // What the screen shows at the wall and at the shelf, in world units.
    const { shelf, beside, cells } = plan;
    const at = (x: number, y: number) => unproject(lens, x, y, SHELF_Z);
    const wallLeft = unproject(lens, 0, 0, WALL_Z).x;
    const shelfLeft = beside ? at(shelf.x, 0).x : at(0, 0).x - 0.5;
    const shelfRight = at(width, 0).x + 0.6;
    const planks = [...new Set(cells.map((cell) => cell.footY))].map(
      (footY) => at(cells[0].footX, footY).y,
    );
    const front = lens.focal / depthOf({ x: 0, y: planks[0], z: SHELF_Z + 0.32 });
    const label = cells[0].y + cells[0].h - cells[0].footY;
    const bottom = at(0, height).y - 1;

    // The wall and the bed are one size for every screen; only the shelf is made to measure.
    const { kit } = this;
    const wall = kit.bake('wall', () => buildWall(kit));
    const bed = kit.bake('bed', () => buildBed(kit));
    bed.position.x = beside ? shelfLeft - 0.12 - BED_WIDTH / 2 : 0;
    const pillows = kit.bake('pillows', () => buildPillows(kit));
    pillows.position.x = Math.min(wallLeft + 0.6, -2.35);
    const boards = kit.bake(`shelf-${this.count}-${width}x${height}-${this.timed}`, () =>
      buildShelf(kit, {
        left: shelfLeft,
        right: shelfRight,
        top: beside ? at(0, shelf.y - height * 0.035).y - 0.02 : -0.2,
        bottom,
        planks,
        lip: (label / front) * 0.96,
        z: SHELF_Z,
        free: beside,
      }),
    );
    boards.castShadow = pillows.castShadow = true;
    this.room.clear();
    this.room.add(wall, bed, pillows, boards);
    for (const part of [wall, bed, pillows, boards]) part.receiveShadow = true;

    // The sun's shadow map covers just what is on the screen.
    const left = Math.min(wallLeft, -3);
    const right = Math.max(shelfRight, 3);
    const low = Math.max(-9, bottom);
    const middle = { x: (left + right) / 2, y: (low + 3.6) / 2 };
    this.sun.position.set(middle.x - 4.5, middle.y + 9, 12);
    this.sun.target.position.set(middle.x, middle.y, 0);
    const reach = Math.max((right - left) / 2, (3.6 - low) / 2) + 1;
    const shade = this.sun.shadow.camera;
    shade.left = -reach;
    shade.right = reach;
    shade.top = reach;
    shade.bottom = -reach;
    shade.near = 1;
    shade.far = 34;
    shade.updateProjectionMatrix();

    for (const item of this.items.values()) if (item.spot === 'shelf') this.snap(item);
  }

  /** Where a thing rests, and how big it is there. */
  private rest(item: Item, out: Vector3): number {
    if (item.spot === 'shown') {
      out.copy(SHOW);
      return SHOW_SCALE;
    }
    if (item.spot === 'left' || item.spot === 'right') {
      out.copy(SHOW);
      out.x += item.spot === 'left' ? -PAIR_SIDE : PAIR_SIDE;
      return PAIR_SCALE;
    }
    if (item.spot === 'packed') {
      // Front row first, from the middle outwards, then a second row behind it.
      const { order } = item;
      const row = Math.floor(order / 5) % 2;
      const place = order % 5;
      const side = [0, -1, 1, -2, 2][place];
      out.set(
        side * 0.33 + (row ? 0.12 : 0),
        // Flat things stand on the others, so everything peeps over the edge.
        Math.max(0.12 + item.middle * PACKED_SCALE, 0.47) +
          row * 0.16 +
          Math.floor(order / 10) * 0.2,
        CASE_Z + (row ? -0.24 : 0.16) + (place % 2) * 0.05,
      );
      return PACKED_SCALE;
    }
    const plan = this.plan!;
    const cell = plan.cells[item.cell];
    const foot = unproject(plan.lens, cell.footX, cell.footY, SHELF_Z);
    // Scale for this row's depth, so every row's things look the same size.
    const scale = (plan.scale * depthOf(foot)) / depthOf({ x: 0, y: -1, z: SHELF_Z });
    out.set(foot.x, foot.y + item.middle * scale, SHELF_Z);
    return scale;
  }

  private snap(item: Item) {
    item.toScale = this.rest(item, item.to);
    item.start = -100;
    item.pivot.position.copy(item.to);
    item.pivot.scale.setScalar(item.toScale);
    item.pivot.rotation.set(0, 0, 0);
  }

  private send(
    item: Item,
    spot: Spot,
    length: number,
    lift: number,
    options: { delay?: number; spins?: number; bounces?: boolean } = {},
  ) {
    item.spot = spot;
    item.from.copy(item.pivot.position);
    item.fromScale = item.pivot.scale.x;
    item.toScale = this.rest(item, item.to);
    item.start = this.elapsed + (options.delay ?? 0);
    item.length = length;
    item.lift = lift;
    item.spins = options.spins ?? 0;
    item.bounces = options.bounces ?? false;
  }

  // ---- The game's frame ------------------------------------------------------------------------

  setState(frame: SuitcaseFrame) {
    const first = !this.frame;
    const before = this.frame;
    this.frame = frame;
    const now = this.elapsed;

    if (frame.trip !== this.trip) this.travel(frame);
    this.cast(frame);

    const ids = frame.things.map((one) => one.id).join();
    if (ids !== before?.things.map((one) => one.id).join()) this.stock(frame.things);
    if (this.count !== frame.cells || this.timed !== frame.timed) {
      this.count = frame.cells;
      this.timed = frame.timed;
      this.arrange();
      for (const item of this.items.values()) this.snap(item);
    }

    if (this.sneezes.take(frame.sneezes)) {
      this.sneezeAt = now;
      this.puffed = false;
    }
    const sneezing = now - this.sneezeAt < INHALE_SECONDS + SCATTER_SECONDS;
    if (this.slips.take(frame.slips)) {
      this.slipAt = now;
      const item = frame.slip ? this.items.get(frame.slip) : undefined;
      if (item) item.slipAt = now;
      this.dragon?.wiggle(now);
    }
    if (this.closes.take(frame.closes)) {
      this.closeAt = now;
      this.thudded = false;
    }
    if (frame.shown && frame.shown !== before?.shown) {
      if (frame.by === 'dragon') this.dragon?.cheer(now);
      this.dragon?.look(-0.6, -0.25, now, 1.2);
    }
    if (frame.pair && !before?.pair) {
      this.dragon?.cheer(now);
      this.dragon?.look(-0.6, -0.25, now, 2.4);
    }
    if (this.packs.take(frame.packs)) this.dragon?.look(-0.5, 0.1, now, 0.7);
    if (frame.leaving && !before?.leaving) {
      this.leaveAt = now;
      this.slapped = false;
      this.dragon?.look(-0.7, 0, now, 1.2);
    } else if (!frame.leaving && before?.leaving) this.leaveAt = -100;

    // Things that belong somewhere else now set off.
    const packed = frame.things.filter((one) => one.packed);
    let burst = 0;
    let flock = 0;
    for (const one of frame.things) {
      const item = this.items.get(one.id)!;
      const spot: Spot =
        frame.shown === one.id
          ? 'shown'
          : frame.pair?.[0] === one.id
            ? 'left'
            : frame.pair?.[1] === one.id
              ? 'right'
              : one.packed
                ? 'packed'
                : 'shelf';
      const moved = one.cell !== item.cell;
      if (spot === item.spot && !moved) continue;
      const from = item.spot;
      if (spot === 'packed') {
        const taken = new Set(
          packed.flatMap((other) => {
            const twin = this.items.get(other.id)!;
            return twin !== item && twin.spot === 'packed' ? [twin.order] : [];
          }),
        );
        item.order = 0;
        while (taken.has(item.order)) item.order++;
      }
      item.cell = one.cell;
      if (first) {
        item.spot = spot;
        this.snap(item);
      } else if (spot === 'left' || spot === 'right') {
        // Changing over: one goes over the top, the other under it.
        if (heldUp(from)) this.send(item, spot, CHANGE_SECONDS, spot === 'left' ? 0.62 : -0.5);
        else this.send(item, spot, 0.45, 0.5, { spins: 1 });
      } else if (spot === 'shown') this.send(item, spot, 0.45, 0.5, { spins: 1 });
      else if (spot === 'packed')
        this.send(
          item,
          spot,
          heldUp(from) ? DROP_SECONDS * 0.8 : FLY_SECONDS,
          heldUp(from) ? 0.15 : 1.1,
          // The dragon's own things follow one after the other.
          heldUp(from) ? {} : { spins: 1, delay: flock++ * ALONG_GAP },
        );
      else if (from === 'packed' && sneezing)
        this.send(item, spot, 0.78, 1.5, { delay: burst++ * 0.035, spins: 2, bounces: true });
      else this.send(item, spot, sneezing ? 0.7 : 0.42, sneezing ? 0.7 : 0.5, { bounces: true });
    }
  }

  /** Puts the trip's things on the shelf; what comes later drops on to it. */
  private stock(things: readonly PlacedThing[]) {
    const later = this.items.size > 0 && things.some((one) => this.items.has(one.id));
    for (const [id, item] of this.items)
      if (!things.some((one) => one.id === id)) {
        this.scene.remove(item.pivot);
        this.items.delete(id);
      }
    for (const one of things) {
      if (this.items.has(one.id)) continue;
      const item = new Item(thingMesh(this.kit, one));
      item.cell = one.cell;
      this.items.set(one.id, item);
      this.scene.add(item.pivot);
      if (!this.plan || this.plan.cells.length <= one.cell) continue;
      this.snap(item);
      if (!later) continue;
      item.pivot.position.y += 1.1;
      item.pivot.scale.setScalar(0.01);
      this.send(item, 'shelf', 0.7, 0, { bounces: true });
    }
  }

  private travel(frame: SuitcaseFrame) {
    this.trip = frame.trip;
    if (this.view) {
      this.scene.remove(this.view);
      const sky = this.view.children[0];
      disposeTree(sky);
    }
    this.view = buildView(this.kit, frame.trip);
    this.scene.add(this.view);
  }

  private cast(frame: SuitcaseFrame) {
    const key = JSON.stringify(frame.hero);
    if (key !== this.heroKey) {
      this.heroKey = key;
      if (this.hero) {
        this.scene.remove(this.hero.root);
        this.hero.dispose();
      }
      this.hero = buildHero(this.kit, frame.hero);
      this.hero.root.scale.setScalar(HERO_SCALE);
      this.scene.add(this.hero.root);
    }
    if (frame.dragon !== this.dragonId) {
      this.dragonId = frame.dragon;
      if (this.dragon) {
        this.scene.remove(this.dragon.root);
        disposeTree(this.dragon.root);
      }
      this.dragon = new DragonModel(dragonById(frame.dragon) ?? DRAGONS[0]);
      this.dragon.root.traverse((object) => (object.castShadow = true));
      this.scene.add(this.dragon.root);
    }
  }

  // ---- Every frame ------------------------------------------------------------------------------

  protected update(dt: number, t: number) {
    const frame = this.frame;
    if (!frame) return;
    const calm = this.calm;
    this.passTime(frame, dt, t, calm);
    this.moveCase(frame, dt, t, calm);
    this.moveThings(frame, dt, t, calm);
    this.moveDragon(dt, t, calm);
    this.moveHero(frame, dt, t, calm);
    this.sparkle(frame, dt, t, calm);
    this.fx.update(dt);
  }

  private moveCase(frame: SuitcaseFrame, dt: number, t: number, calm: boolean) {
    const { body, lid, stickers, root } = this.luggage;
    // The lid: thrown open with a wobble, dropped shut with a thud.
    const closing = t - this.closeAt;
    if (frame.open) this.lid.step(dt, LID_OPEN);
    else if (closing < CLOSE_SECONDS) {
      const fall = clamp01(closing / 0.42);
      this.lid.snap(LID_OPEN * (1 - fall * fall));
      if (fall >= 1 && !this.thudded) {
        this.thudded = true;
        if (!calm) this.squash.kick(-2.6);
        this.dust(calm);
      }
    } else this.lid.snap(0);
    // The wind rattles the open lid, the harder the later it is.
    const { fret, wind } = this.balloon;
    const rattle = calm || !frame.open ? 0 : Math.sin(t * 31) * 0.045 * fret;
    lid.rotation.x = Math.min(0, this.lid.value + rattle + (frame.open ? 0.05 * wind : 0));

    this.squash.step(dt, 1);
    const jolt = this.squash.value;
    const total = CASE.base + CASE.lid;
    const leave = t - this.leaveAt;
    const leaving = frame.leaving && leave >= 0;
    // It hops up, turns over in the air and lands on its end with the lid to the front.
    const stand = leaving ? smooth((leave - 0.1) / (STAND_SECONDS - 0.2)) : 0;
    const hop = leaving ? Math.sin(Math.PI * clamp01((leave - 0.05) / (STAND_SECONDS - 0.1))) : 0;
    const landed = leaving ? impactSquash(leave, STAND_SECONDS, 0.16, 0.5) : 1;
    const slap = leaving ? impactSquash(leave, STICKER_SECONDS, 0.1, 0.45) : 1;
    body.rotation.set(-stand * (Math.PI / 2), 0, 0);
    root.rotation.y = stand * Math.PI;
    body.position.y = total / 2 + stand * (CASE.d / 2 - total / 2) + hop * 0.75;
    const tall = jolt * landed * slap;
    root.scale.set(1 / Math.sqrt(tall), tall, 1 / Math.sqrt(tall));
    const off = leaving ? smooth((leave - TAKE_OFF) / 1.35) : 0;
    root.scale.multiplyScalar(this.flight(root.position.set(0, 0, CASE_Z), off, 0.12));
    if (off > 0) {
      root.rotation.z = calm ? 0 : Math.sin(t * 5) * 0.06;
    } else root.rotation.z = 0;
    root.visible = off < 1;

    // The stickers: every trip so far, and the new one slapped on in the finale.
    const trip = TRIPS.indexOf(frame.trip);
    stickers.forEach((sticker, index) => {
      const fresh = index === trip && leaving;
      if (!fresh) {
        sticker.visible = frame.stickers[index] ?? false;
        sticker.scale.setScalar(1);
        return;
      }
      const age = leave - STICKER_SECONDS + 0.22;
      sticker.visible = age > 0;
      sticker.scale.setScalar(calm ? 1 : 2.6 - 1.6 * easeOut(age / 0.22));
      if (age >= 0.22 && !this.slapped) {
        this.slapped = true;
        this.confetti(calm);
      }
    });
  }

  /**
   * The way out: up off the bed, small enough to fit through the window by the time it gets
   * there, then up and away over the roofs.
   */
  private flight(from: Vector3, share: number, side: number): number {
    if (share <= 0) return 1;
    const inside = smooth(share / 0.55);
    const outside = clamp01((share - 0.5) / 0.5);
    from.x += (WINDOW.x + side + outside * 0.5 - from.x) * inside;
    from.y += (WINDOW.y - 0.72 - from.y) * inside + 2.7 * outside ** 1.5;
    from.z += (WALL_Z - 0.5 - from.z) * inside * inside - outside * 1.4;
    return 1 - 0.52 * inside - 0.12 * outside;
  }

  private moveThings(frame: SuitcaseFrame, dt: number, t: number, calm: boolean) {
    const leaving = frame.leaving;
    const packedVisible = frame.open || t - this.closeAt < 0.34;
    let shown: Item | undefined;
    for (const item of this.items.values()) {
      const { pivot } = item;
      const age = t - item.start;
      const k = item.length ? clamp01(age / item.length) : 1;
      if (age < 0) continue;
      if (k < 1) {
        const go = item.spot === 'packed' ? k * k * (2 - k) : smooth(k);
        const back = heldUp(item.spot) && item.length !== CHANGE_SECONDS ? easeOutBack(k) : go;
        pivot.position.lerpVectors(item.from, item.to, item.bounces ? easeOut(k) : back);
        if (item.bounces) {
          // Up, over, and two little bounces on the board.
          // It stays in front of the boards until it is over its place.
          const drop = bounce(k);
          pivot.position.y =
            item.from.y +
            (item.to.y - item.from.y) * drop +
            item.lift * Math.sin(Math.PI * k) * (1 - k);
          pivot.position.z =
            item.from.z +
            (AHEAD_Z - item.from.z) * easeOut(k * 3) +
            (item.to.z - AHEAD_Z) * smooth((k - 0.5) / 0.4);
        } else {
          pivot.position.y += item.lift * Math.sin(Math.PI * k);
          // Out past the shelf's edge first, then over the case's front.
          pivot.position.z += (item.spot === 'packed' ? 0.95 : 0.8) * Math.sin(Math.PI * k) ** 0.6;
        }
        pivot.scale.setScalar(item.fromScale + (item.toScale - item.fromScale) * go);
        pivot.rotation.set(0, calm ? 0 : item.spins * Math.PI * 2 * go, 0);
      } else {
        pivot.position.copy(item.to);
        pivot.scale.setScalar(item.toScale);
        pivot.rotation.set(0, 0, 0);
        if (item.spot === 'packed') {
          const tuck = impactSquash(t, item.start + item.length, 0.3, 0.45);
          pivot.scale.set(item.toScale / Math.sqrt(tuck), item.toScale * tuck, item.toScale);
          pivot.rotation.set(
            -0.12,
            0.25 * (((item.order * 7) % 5) - 2) * 0.4,
            0.13 * (((item.order * 3) % 5) - 2) * 0.6,
          );
        }
      }
      if (heldUp(item.spot)) {
        shown = item;
        if (!calm && k >= 1) {
          pivot.position.y += Math.sin((t - item.start) * 3.2) * 0.05;
          pivot.rotation.y = Math.sin((t - item.start) * 2.4) * 0.3;
        }
      }
      // A wrong tap: it starts for the case, thinks better of it, and hops back.
      const slip = t - item.slipAt;
      if (slip >= 0 && slip < 0.65 && item.spot === 'shelf') {
        const share = Math.sin(Math.PI * clamp01(slip / 0.5));
        pivot.position.y += share * 0.28;
        pivot.position.z += share * 0.3;
        if (!calm) pivot.rotation.z = Math.sin(slip * 34) * 0.22 * (1 - slip / 0.65);
      }
      // The gust shakes everything alike, where it stands.
      const gust = this.balloon.since;
      if (gust > 0.1 && gust < 1.1 && !calm && k >= 1 && !heldUp(item.spot))
        pivot.rotation.z += Math.sin(gust * 26 + item.cell) * 0.13 * (1.1 - gust);
      pivot.visible = item.spot !== 'packed' || (packedVisible && !leaving);
    }
    // The light behind what is held up.
    this.glow = approach(this.glow, shown ? 1 : 0, 9, dt);
    this.halo.visible = this.glow > 0.02;
    // Golden for what comes along, cool for what stays at home.
    if (shown) this.haloLight.color.set(frame.takenOut ? '#c9dcff' : '#fff6cf');
    this.haloLight.opacity = this.glow * (frame.takenOut ? 0.8 : 0.5);
    this.halo.position.set(SHOW.x, SHOW.y, SHOW.z - 0.75);
    this.halo.rotation.z = calm ? 0 : t * 0.35;
    this.halo.scale.setScalar((0.7 + 0.35 * this.glow) * (frame.pair ? 1.35 : 1));
  }

  private moveDragon(dt: number, t: number, calm: boolean) {
    const { dragon } = this;
    if (!dragon) return;
    const { root } = dragon;
    root.position.copy(DRAGON);
    root.position.y += this.startled(0.12);
    root.rotation.set(0, -0.55, 0);
    let tall = DRAGON_SCALE;
    let wide = DRAGON_SCALE;
    const since = t - this.sneezeAt;
    if (since < INHALE_SECONDS) {
      // A deep breath: up and back, wobbling, bigger and bigger.
      const k = smooth(since / INHALE_SECONDS);
      tall *= 1 + 0.17 * k;
      wide *= 1 + 0.12 * k;
      root.rotation.z = -0.24 * k + (calm ? 0 : Math.sin(since * 30) * 0.02 * k);
      root.rotation.y -= 0.25 * k;
      dragon.look(-0.2, -0.5 * k, t, 0.1);
    } else if (since < INHALE_SECONDS + 0.75) {
      const k = clamp01((since - INHALE_SECONDS) / 0.75);
      const snap = Math.cos(k * Math.PI * 0.5) * Math.cos(k * 5);
      tall *= 1 - 0.2 * snap;
      wide *= 1 + 0.12 * snap;
      root.rotation.z = 0.36 * snap;
      root.rotation.y -= 0.6 * (1 - smooth((k - 0.5) * 2));
      dragon.look(-0.45, 0.35, t, 0.2);
      if (!this.puffed) {
        this.puffed = true;
        this.blast(calm);
      }
    } else if (
      !this.frame?.shown &&
      !this.frame?.pair &&
      !this.frame?.leaving &&
      t - this.slipAt > 1
    ) {
      // It watches the case, and now and then the child.
      dragon.look(Math.sin(t * 0.5) > 0.2 ? -0.35 : 0.35, 0.05, t, 0.3);
    }
    root.scale.set(wide, tall, wide);
    const leave = t - this.leaveAt;
    if (this.frame?.leaving) {
      if (leave > STICKER_SECONDS && leave < STICKER_SECONDS + dt * 1.5) dragon.cheer(t);
      const off = smooth((leave - TAKE_OFF) / 1.35);
      if (off > 0) {
        // It carries the case off: just over it, wings beating.
        this.at.set(DRAGON.x, DRAGON.y, DRAGON.z);
        const over = smooth((leave - TAKE_OFF) / 0.5);
        this.at.set(
          DRAGON.x * (1 - over),
          DRAGON.y + over * 1.15,
          DRAGON.z + (CASE_Z - DRAGON.z) * over,
        );
        // Perched on the handle, which comes down as the case gets smaller.
        const size = this.flight(this.at, off, 0.12);
        this.at.y -= (1 - size) * 0.1;
        root.position.copy(this.at);
        root.scale.multiplyScalar(size);
        root.rotation.y = -0.55 * (1 - over) + Math.PI * smooth(off * 1.4);
      }
      root.visible = off < 1;
    } else root.visible = true;
    dragon.update(t, true, calm);
  }

  private moveHero(frame: SuitcaseFrame, dt: number, t: number, calm: boolean) {
    const { hero } = this;
    if (!hero) return;
    const { since } = this.balloon;
    // "Oh no": arms up when the balloon is off without them.
    const slip = Math.min(t - this.slipAt, since >= 0 ? since : 100);
    const leave = t - this.leaveAt;
    const lifting = !!frame.shown && frame.by === 'hero';
    const proud = !frame.open && t - this.closeAt < 1.7;
    const heartwarm = frame.leaving && leave > STICKER_SECONDS;
    this.cheer = approach(this.cheer, proud || heartwarm ? 1 : 0, 9, dt);
    this.shrug = approach(this.shrug, slip < 1.1 ? 1 : 0, 9, dt);
    this.reach = approach(this.reach, lifting ? 1 : 0, 9, dt);
    this.wave = approach(this.wave, t < 2.2 ? 1 : 0, 6, dt);
    hero.gesture({
      cheer: this.cheer,
      shrug: this.shrug * (1 - this.cheer),
      cast: this.reach * (1 - this.cheer),
      wave: this.wave,
    });
    const { root } = hero;
    root.position.copy(HERO);
    root.rotation.y = 0.5;
    root.scale.setScalar(HERO_SCALE);
    root.position.y += (hero.flies ? 0.22 : 0.24) + this.startled(0.05);
    if (!calm)
      root.position.y += Math.sin(t * 1.9) * 0.045 + this.cheer * Math.abs(Math.sin(t * 7)) * 0.12;
    const head = since >= 0 && since < 1.8 ? 0.75 : lifting || frame.shown || frame.pair ? 0.25 : 0;
    hero.head.rotation.y = approach(hero.head.rotation.y, head, 6, dt);
    const off = frame.leaving ? smooth((leave - TAKE_OFF - 0.12) / 1.3) : 0;
    if (off > 0) {
      this.at.copy(root.position);
      const size = this.flight(this.at, off, -0.62);
      root.position.copy(this.at);
      root.scale.multiplyScalar(size);
      root.rotation.y = 0.5 + (Math.PI - 0.5) * smooth(off * 1.6);
    }
    root.visible = off < 1;
    hero.animate(t, calm, Math.max(this.cheer, this.reach));
  }

  /** The balloon waits, the wind gets up and the day goes by; then it is off without them. */
  private passTime(frame: SuitcaseFrame, dt: number, t: number, calm: boolean) {
    const { balloon } = this;
    const gone = frame.timer === null ? 0 : 1 - frame.timer;
    balloon.update(
      {
        timed: frame.timed,
        gone,
        packing: frame.packing,
        leaving: frame.leaving && t - this.leaveAt > TAKE_OFF - 0.5,
      },
      dt,
      t,
      calm,
    );
    if (balloon.since >= 0 !== this.flutter) {
      this.flutter = balloon.since >= 0;
      if (this.flutter && !calm) {
        this.lid.kick(3);
        this.dragon?.look(-0.7, -0.4, t, 1.6);
      }
    }
    this.dusk = calm ? gone : approach(this.dusk, gone, 3, dt);
    const { dusk } = this;
    const { color } = this.sun;
    if (balloon.since >= 0) color.lerpColors(this.evening, this.blueHour, dusk);
    else color.lerpColors(this.morning, this.evening, dusk);
    this.sun.intensity = 2.3 - 0.55 * dusk;
    const sky = this.view?.children[0] as Mesh | undefined;
    if (sky) {
      this.skyLight.set('#ffffff').lerp(color, dusk * 0.8);
      (sky.material as MeshBasicMaterial).color.copy(this.skyLight);
    }
  }

  /** How high the hero and the dragon jump when the balloon is off without them. */
  private startled(delay: number): number {
    const k = (this.balloon.since - delay) / 0.5;
    return this.calm || k <= 0 || k >= 1 ? 0 : Math.sin(k * Math.PI) * 0.32;
  }

  // ---- Sparks and puffs --------------------------------------------------------------------------

  private sparkle(frame: SuitcaseFrame, dt: number, t: number, calm: boolean) {
    if (calm) return;
    // Twinkles round whatever is held up, and round the case on a golden streak.
    this.trail += dt * ((frame.shown && !frame.takenOut) || frame.pair ? 14 : 0);
    this.motes += dt * (frame.golden && frame.open ? 11 : 0);
    const spec = this.fx.spec;
    while (this.trail > 1) {
      this.trail -= 1;
      spec.reset();
      spec.shape = ParticleShape.Sparkle;
      spec.life = 0.8;
      spec.size = 0.2;
      spec.twinkle = 0.4;
      spec.color.set('#ffd86b');
      const a = Math.random() * Math.PI * 2;
      this.fx.emit(
        SHOW.x + Math.cos(a) * (frame.pair ? 1.3 : 0.72),
        SHOW.y + Math.sin(a) * 0.72,
        SHOW.z + 0.1,
        Math.cos(a) * 0.4,
        Math.sin(a) * 0.4 + 0.2,
        0,
      );
    }
    while (this.motes > 1) {
      this.motes -= 1;
      spec.reset();
      spec.shape = ParticleShape.Star;
      spec.life = 1.3;
      spec.size = 0.16;
      spec.fall = -0.4;
      spec.twinkle = 0.5;
      spec.color.set('#ffc93c');
      this.fx.emit((Math.random() - 0.5) * 2, 0.2 + Math.random() * 0.4, CASE_Z + 0.6, 0, 0.5, 0.1);
    }
  }

  /** A-choo! A gust of puffs and stars from the dragon's nose over the case. */
  private blast(calm: boolean) {
    if (!calm) this.squash.kick(2.2);
    const spec = this.fx.spec;
    for (let index = 0; index < (calm ? 10 : 34); index++) {
      spec.reset();
      const star = index % 4 === 0;
      spec.shape = star ? ParticleShape.Star : ParticleShape.Smoke;
      spec.life = 0.55 + Math.random() * 0.5;
      spec.size = star ? 0.2 : 0.34;
      spec.grow = star ? 0 : 1.1;
      spec.drag = 1.8;
      spec.cover = star ? 0.2 : 0.75;
      spec.alpha = star ? 1 : 0.5;
      spec.color.set(star ? '#ffd35a' : ['#fffdf8', '#e4f3ff', '#ffe3ee'][index % 3]);
      this.fx.emit(
        DRAGON.x - 0.45,
        1.05 + (Math.random() - 0.5) * 0.2,
        DRAGON.z + 0.5,
        -2.6 - Math.random() * 4.4,
        (Math.random() - 0.42) * 2.6,
        (Math.random() - 0.3) * 1.6,
      );
    }
  }

  private dust(calm: boolean) {
    const spec = this.fx.spec;
    for (let index = 0; index < (calm ? 6 : 20); index++) {
      spec.reset();
      spec.shape = ParticleShape.Puff;
      spec.life = 0.55;
      spec.size = 0.2;
      spec.grow = 0.8;
      spec.drag = 2.5;
      spec.cover = 0.7;
      spec.color.set('#fff3df');
      const side = index % 2 ? 1 : -1;
      this.fx.emit(
        side * (0.4 + Math.random() * 0.55),
        0.46,
        CASE_Z + 0.6,
        side * (0.6 + Math.random() * 1.6),
        0.7 * Math.random(),
        0.7,
      );
    }
  }

  private confetti(calm: boolean) {
    const spec = this.fx.spec;
    const colors = ['#ff6f91', '#ffd34d', '#7ddf9b', '#7cc7ff', '#b79bff'];
    for (let index = 0; index < (calm ? 12 : 60); index++) {
      spec.reset();
      spec.shape = index % 3 ? ParticleShape.Crumb : ParticleShape.Star;
      spec.life = 1.2 + Math.random() * 0.7;
      spec.size = 0.1 + Math.random() * 0.08;
      spec.fall = 5;
      spec.drag = 0.8;
      spec.cover = 1;
      spec.color.set(colors[index % colors.length]);
      const a = Math.random() * Math.PI;
      const v = 1.6 + Math.random() * 3;
      this.fx.emit(
        Math.cos(a) * 0.5,
        0.7 + Math.random() * 0.3,
        CASE_Z + 0.6,
        Math.cos(a) * v,
        Math.sin(a) * v + 1,
        Math.random() * 1.2,
      );
    }
  }

  override dispose() {
    this.hero?.dispose();
    this.luggage.dispose();
    this.balloon.dispose();
    this.scene.environment?.dispose();
    super.dispose();
    this.kit.dispose();
  }
}

/** Twelve soft rays round a disc. */
function rays(kit: Kit): Group {
  const g = new Group();
  const light = kit.mat('#fff6cf');
  g.add(kit.blob(light, 0.62, 0.62, 0.001));
  for (let index = 0; index < 12; index++) {
    const ray = kit.blob(light, 0.07, 0.42, 0.001);
    const a = (index / 12) * Math.PI * 2;
    ray.position.set(Math.sin(a) * 0.78, Math.cos(a) * 0.78, 0);
    ray.rotation.z = -a;
    g.add(ray);
  }
  return g;
}
