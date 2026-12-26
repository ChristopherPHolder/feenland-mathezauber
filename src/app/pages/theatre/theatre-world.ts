import {
  type BufferGeometry,
  type CanvasTexture,
  Color,
  Group,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  PMREMGenerator,
  Vector3,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { approach, clamp01, EventCounter, shake, smooth } from '../../shared/three/motion';
import { ParticleShape, ParticleSystem } from '../../shared/three/particles';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { Kit } from '../../shared/three/toy-kit';
import { Crowd } from './theatre-crowd';
import { CURTAIN_SECONDS, type TheatreFrame } from './theatre-frame';
import {
  backdropTexture,
  boardTexture,
  clothGeometry,
  GATHERED,
  type House,
  makeBeam,
  makeBoardFrame,
  makeGuest,
  makeHouse,
  makeRail,
  makeScenery,
  makeTray,
} from './theatre-house';
import type { Place, PuppetKind } from './theatre-plays';
import { buttonPaint, Puppet } from './theatre-puppets';
import type { BoardSpot, ClothSpot, Tableau, ThingSpot, TraySpot } from './theatre-script';
import { makeBasket, makeDish, makeThing } from './theatre-things';

const DEG = Math.PI / 180;
const FOV = 26;
/** How deep everything stands: from the painted cloth forward to the striped one. */
const DEPTH = { puppet: -0.55, tray: -0.12, thing: 0.16, dish: 0.14, cloth: 0.62, board: 0.05 };
/** The part of the stage every screen shows, in stage units. */
const VIEW = { half: 5.02, top: 5.0, bottom: -0.42 };
const MOVE_SECONDS = 0.62;
/** Things set off one after the other, but the last one no later than this. */
const QUEUE_SECONDS = 0.32;
const DROP_SECONDS = 0.5;
const HIDDEN = { board: 3.4, tray: -3.2, cloth: 5.6 };
const GUEST_Z = 5.2;
/** The top of the number boards: with a timer, the time track lies above them. */
const BOARD_TOP = 4.12;
const GUESTS: readonly PuppetKind[] = ['bear', 'rabbit', 'hedgehog', 'mouse', 'fox', 'frog', 'owl'];
const CONFETTI = ['#ff6f91', '#ffd35c', '#6fc3e8', '#8fd46b', '#b98be0', '#ff9f4a'] as const;

/** Where something is, and where it is going. */
class Glide {
  readonly now = new Vector3();
  private readonly from = new Vector3();
  readonly to = new Vector3();
  private at = -100;
  /** How fast it moves sideways right now, for a puppet's walk. */
  speed = 0;

  constructor(
    x: number,
    y: number,
    scale: number,
    private readonly seconds = MOVE_SECONDS,
  ) {
    this.now.set(x, y, scale);
    this.from.copy(this.now);
    this.to.copy(this.now);
  }

  /** z carries the scale. */
  go(x: number, y: number, scale: number, t: number, delay: number, snap: boolean) {
    if (this.to.x === x && this.to.y === y && this.to.z === scale) {
      if (snap) this.now.copy(this.to);
      return;
    }
    this.to.set(x, y, scale);
    if (snap) {
      this.now.copy(this.to);
      this.from.copy(this.to);
      this.at = -100;
    } else {
      this.from.copy(this.now);
      this.at = t + delay;
    }
  }

  /** Moves on; gives back how far along it is, 0 to 1. */
  step(t: number): number {
    const k = clamp01((t - this.at) / this.seconds);
    const x = this.now.x;
    this.now.lerpVectors(this.from, this.to, smooth(k));
    this.speed = k > 0 && k < 1 ? (this.to.x - this.from.x) / this.seconds : 0;
    if (k >= 1) this.now.copy(this.to);
    if (x === this.now.x) this.speed = 0;
    return k;
  }
}

interface Actor {
  readonly key: string;
  readonly mesh: Group | Mesh;
  readonly glide: Glide;
}
interface PuppetActor extends Actor {
  readonly puppet: Puppet;
  act: Tableau['puppets'][number]['act'];
}
interface BoardActor extends Actor {
  readonly face: Mesh<BufferGeometry, MeshStandardMaterial>;
  readonly swing: number;
  painted: string;
  landed: number;
}
interface ClothActor extends Actor {
  readonly badge: Group;
  readonly face: Mesh<BufferGeometry, MeshStandardMaterial>;
  painted: string;
  landed: number;
}

/**
 * The Story Theatre in 3D: a little wooden puppet theatre with velvet curtains, painted cloths
 * and paper scenery. Glove puppets act the story with wooden things on a painted board; what
 * nobody knows is under a striped cloth. The audience sits in front, seen from behind: it
 * fidgets when its patience is over, and claps at every ending.
 *
 * It only draws the frame the game gives it. Everything eases from one tableau to the next, and
 * a new set is put up behind the closed curtain, where nobody sees it.
 */
export class TheatreWorld extends Stage implements StateWorld<TheatreFrame> {
  private readonly kit = new Kit();
  private readonly buttons = buttonPaint();
  private readonly house: House;
  private readonly set = new Group();
  private readonly backdrops = new Map<Place, CanvasTexture>();
  private scenery?: Mesh;
  private readonly tableau = new Group();

  private readonly puppets = new Map<string, PuppetActor>();
  private readonly things = new Map<string, Actor>();
  private readonly baskets = new Map<string, Actor>();
  private readonly trays = new Map<string, Actor>();
  private readonly boards = new Map<string, BoardActor>();
  private readonly cloths = new Map<string, ClothActor>();
  private readonly clothShapes = new Map<string, BufferGeometry>();
  private readonly stripes = new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.85,
    side: 2,
  });
  private readonly faceShape = new PlaneGeometry(1.36, 0.86);

  private readonly crowd: Crowd;
  private readonly heads: Group[] = [];
  private readonly guests: { root: Group; paws: Mesh[]; kind: PuppetKind }[] = [];
  private readonly beams = [makeBeam(), makeBeam()];
  private readonly fx = new ParticleSystem({ capacity: 700 });
  private readonly claps = new EventCounter();
  private readonly sighs = new EventCounter();
  private readonly dusk = new Color('#8fa4ff');
  private readonly noon = new Color('#fff0d8');
  private readonly ember = new Color('#ff9a5c');

  private frame?: TheatreFrame;
  private t = 0;
  private open = 0;
  private gold = 0;
  private night = 0;
  /** How bored the audience is: 0 at first, 1 when its patience is over. */
  private bored = 0;
  private overAt = -100;
  private wasOver = false;
  private cheerAt = -100;
  private sighAt = -100;
  private confettiDue = 0;
  private flowersDue = 0;
  private guestY = -1.5;
  /** No room under the stage: the audience's heads are right before it. */
  private tight = false;
  private readonly probe = new Vector3();

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, {
      fov: FOV,
      shadows: true,
      shadowSoftness: 4,
      toneMapping: 'neutral',
      exposure: 1.06,
      background: '#5d1128',
    });
    const { scene, kit } = this;
    // The big lamp hangs in the house, a little to the left; the room gives soft light.
    this.sun.color.copy(this.noon);
    this.sun.intensity = 2.3;
    this.sun.position.set(-4.5, 9.5, 14);
    this.sun.target.position.set(0, 1.6, -0.6);
    scene.add(this.sun.target);
    const { shadow } = this.sun;
    shadow.camera.left = -7.4;
    shadow.camera.right = 7.4;
    shadow.camera.top = 5.4;
    shadow.camera.bottom = -5.4;
    shadow.camera.near = 3;
    shadow.camera.far = 30;
    shadow.mapSize.set(2048, 2048);
    shadow.bias = -0.0006;
    shadow.normalBias = 0.025;
    this.fill.intensity = 0.75;
    const studio = new PMREMGenerator(this.renderer);
    scene.environment = studio.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.5;
    studio.dispose();

    this.house = makeHouse(kit);
    scene.add(this.house.root, this.set, this.tableau);

    this.beams.forEach((beam, index) => {
      const side = index ? 1 : -1;
      beam.scale.set(4.6, 6.4, 1);
      beam.position.set(side * 1.9, 2.4, 0.9);
      beam.rotation.z = side * 0.22;
      beam.renderOrder = 5;
      scene.add(beam);
    });

    GUESTS.forEach((kind, index) => {
      const { root, paws } = makeGuest(kit, kind);
      root.position.set((index - 3) * 1.86, 0, GUEST_Z);
      root.scale.setScalar(0.92);
      this.guests.push({ root, paws, kind });
      this.heads.push(root);
      scene.add(root);
    });
    this.crowd = new Crowd(kit);
    scene.add(this.crowd);
    scene.add(this.fx);
  }

  // ---- The frame -----------------------------------------------------------------------------

  setState(frame: TheatreFrame) {
    const before = this.frame;
    this.frame = frame;
    if (before?.timed !== frame.timed && this.height > 1) this.layout(this.width / this.height);
    // A new set goes up behind the curtain, so it stands at once instead of flying in.
    const fresh = !before || before.story !== frame.story || before.place !== frame.place;
    if (fresh) this.strike(frame.place);
    if (fresh || before.tableau !== frame.tableau || before.asked !== frame.asked)
      this.perform(frame.tableau, frame.asked, fresh || this.calm);
    if (!before) {
      this.open = frame.curtain ? 0 : 1;
      this.claps.take(frame.cheers);
      this.sighs.take(frame.slips);
    } else {
      if (this.claps.take(frame.cheers)) this.cheer(frame);
      if (this.sighs.take(frame.slips)) this.sighAt = this.t;
    }
  }

  /** Clears the stage and puts up the scenery of the next story. */
  private strike(place: Place) {
    for (const actors of [this.puppets, this.things, this.baskets, this.trays]) {
      for (const actor of actors.values()) this.tableau.remove(actor.mesh);
      actors.clear();
    }
    for (const actors of [this.boards, this.cloths] as const) {
      for (const actor of actors.values()) {
        this.tableau.remove(actor.mesh);
        actor.face.material.map?.dispose();
        actor.face.material.dispose();
      }
      actors.clear();
    }
    let cloth = this.backdrops.get(place);
    if (!cloth) this.backdrops.set(place, (cloth = backdropTexture(place)));
    this.house.backdrop.map = cloth;
    this.house.backdrop.needsUpdate = true;
    if (this.scenery) this.set.remove(this.scenery);
    this.scenery = makeScenery(this.kit, place);
    this.set.add(this.scenery);
  }

  /** Sends everybody and everything to its place in this tableau. */
  private perform(tableau: Tableau, asked: string, snap: boolean) {
    const { t } = this;
    this.tidy(tableau, snap);
    tableau.puppets.forEach((spot, index) => {
      const actor = this.actor(this.puppets, spot.id, spot.kind, () => {
        const puppet = new Puppet(this.kit, spot.kind, this.buttons, index + 1);
        puppet.root.position.z = DEPTH.puppet;
        const glide = new Glide(spot.x, spot.y, spot.scale, 0.85);
        return { key: spot.kind, mesh: puppet.root, glide, puppet, act: spot.act };
      });
      actor.act = spot.act;
      actor.glide.go(spot.x, spot.y, spot.scale, t, (index % 6) * 0.05, snap);
    });
    const moving = tableau.things.filter((spot) => this.moves(spot));
    const gap = Math.min(0.045, QUEUE_SECONDS / Math.max(1, moving.length));
    let queue = 0;
    for (const spot of tableau.things) {
      const key = `${spot.kind}-${spot.tint}`;
      const actor = this.actor(this.things, spot.id, key, () => ({
        key,
        mesh: makeThing(this.kit, spot.kind, spot.tint),
        glide: new Glide(spot.x, spot.y, spot.scale),
      }));
      const delay = this.moves(spot) ? queue++ * gap : 0;
      actor.glide.go(spot.x, spot.y, spot.scale, t, delay, snap);
    }
    for (const spot of tableau.baskets) {
      const actor = this.actor(this.baskets, spot.id, spot.kind, () => ({
        key: spot.kind,
        mesh: makeBasket(this.kit, spot.kind),
        glide: new Glide(spot.x, 0, spot.scale, 0.85),
      }));
      actor.glide.go(spot.x, 0, spot.scale, t, 0, snap);
    }
    for (const spot of tableau.trays) {
      const actor = this.actor(this.trays, spot.id, trayKey(spot), () => ({
        key: trayKey(spot),
        mesh: isDish(spot) ? makeDish(this.kit, spot.kind) : makeTray(this.kit, spot),
        glide: new Glide(spot.x, HIDDEN.tray, 1, 0.5),
      }));
      actor.glide.go(spot.x, spot.up ? 0 : HIDDEN.tray, 1, t, 0, snap);
    }
    for (const spot of tableau.boards) this.hang(spot, asked, snap);
    for (const spot of tableau.cloths) this.cover(spot, asked, snap);
  }

  /**
   * What this tableau does not know leaves: boards and cloths go up and trays go down, as they
   * came; puppets and things of another story are simply gone.
   */
  private tidy(tableau: Tableau, snap: boolean) {
    const clear = <A extends Actor>(
      actors: Map<string, A>,
      spots: readonly { readonly id: string }[],
      hidden?: number,
    ) => {
      const ids = new Set(spots.map((spot) => spot.id));
      for (const [id, { mesh, glide }] of actors) {
        if (ids.has(id)) continue;
        if (hidden !== undefined) glide.go(glide.to.x, hidden, glide.to.z, this.t, 0, snap);
        else {
          this.tableau.remove(mesh);
          actors.delete(id);
        }
      }
    };
    clear(this.puppets, tableau.puppets);
    clear(this.things, tableau.things);
    clear(this.baskets, tableau.baskets);
    clear(this.trays, tableau.trays, HIDDEN.tray);
    clear(this.boards, tableau.boards, 7);
    clear(this.cloths, tableau.cloths, HIDDEN.cloth);
  }

  private moves(spot: ThingSpot): boolean {
    const to = this.things.get(spot.id)?.glide.to;
    return !!to && (to.x !== spot.x || to.y !== spot.y || to.z !== spot.scale);
  }

  /** The actor with this id, made anew when it is not there or has become something else. */
  private actor<A extends Actor>(actors: Map<string, A>, id: string, key: string, make: () => A) {
    let actor = actors.get(id);
    if (actor && actor.key !== key) {
      this.tableau.remove(actor.mesh);
      actor = undefined;
    }
    if (!actor) {
      actor = make();
      actors.set(id, actor);
      this.tableau.add(actor.mesh);
    }
    return actor;
  }

  private hang(spot: BoardSpot, asked: string, snap: boolean) {
    const kind = spot.before ? 'cloud' : 'board';
    const actor = this.actor(this.boards, spot.id, kind, () => {
      const group = new Group();
      group.add(makeBoardFrame(this.kit, spot));
      const face = new Mesh(
        this.faceShape,
        new MeshStandardMaterial({ roughness: 0.85, transparent: false }),
      );
      face.position.z = spot.before ? 0.045 : 0.03;
      if (spot.before) face.scale.set(0.76, 0.74, 1);
      group.add(face);
      group.position.z = DEPTH.board;
      const glide = new Glide(spot.x, spot.y + HIDDEN.board, spot.scale, DROP_SECONDS);
      return {
        key: kind,
        mesh: group,
        glide,
        face,
        swing: spot.x * 1.7,
        painted: '',
        landed: -100,
      };
    });
    const text = spot.text ?? `${spot.value ?? asked}`;
    const look = [text, spot.value === null, spot.icon, spot.tint, spot.wedge, spot.times].join(
      '|',
    );
    if (actor.painted !== look) {
      const { material } = actor.face;
      material.map?.dispose();
      material.map = boardTexture(spot, text);
      material.needsUpdate = true;
      // Fredoka may still be on its way for the very first board.
      if (!document.fonts?.check('600 20px Fredoka'))
        void document.fonts?.load('600 20px Fredoka').then(() => {
          if (actor.painted !== look) return;
          material.map?.dispose();
          material.map = boardTexture(spot, text);
        });
      actor.painted = look;
    }
    const y = spot.y + (spot.down ? 0 : HIDDEN.board);
    if (y < actor.glide.to.y && !snap) actor.landed = this.t + DROP_SECONDS * 0.7;
    actor.glide.go(spot.x, y, spot.scale, this.t, 0, snap);
  }

  private cover(spot: ClothSpot, asked: string, snap: boolean) {
    const key = `${spot.width.toFixed(2)}x${spot.height.toFixed(2)}`;
    const actor = this.actor(this.cloths, spot.id, key, () => {
      const group = new Group();
      let shape = this.clothShapes.get(key);
      if (!shape) this.clothShapes.set(key, (shape = clothGeometry(spot.width, spot.height)));
      const cloth = new Mesh(shape, this.stripes);
      cloth.castShadow = true;
      cloth.receiveShadow = true;
      const rail = makeRail(this.kit, spot.width);
      rail.position.y = spot.height;
      const badge = new Group();
      const size = Math.min(0.56, spot.height * 0.4, spot.width * 0.38);
      badge.position.set(0, spot.height / 2, 0.13);
      badge.scale.setScalar(size);
      const rim = this.kit.blob(this.kit.mat('#8c1a42'), 1.09, 1.09, 0.08);
      const plate = this.kit.blob(this.kit.mat('#fffaf0'), 1, 1, 0.11);
      const face = new Mesh(
        new PlaneGeometry(2.25, 1.5),
        new MeshStandardMaterial({ transparent: true, roughness: 0.8 }),
      );
      face.position.z = 0.12;
      badge.add(rim, plate, face);
      group.add(cloth, rail, badge);
      group.position.z = DEPTH.cloth;
      const glide = new Glide(spot.x, HIDDEN.cloth, 1, DROP_SECONDS);
      return { key, mesh: group, glide, badge, face, painted: '', landed: -100 };
    });
    actor.badge.visible = spot.ask;
    if (spot.ask && actor.painted !== asked) {
      const { material } = actor.face;
      material.map?.dispose();
      material.map = this.badgeTexture(asked);
      material.needsUpdate = true;
      actor.painted = asked;
    }
    const y = spot.down ? 0 : HIDDEN.cloth;
    if (y < actor.glide.to.y && !snap) actor.landed = this.t + DROP_SECONDS * 0.8;
    actor.glide.go(spot.x, y, 1, this.t, 0, snap);
  }

  private badgeTexture(text: string): CanvasTexture {
    return boardTexture(
      {
        id: '',
        x: 0,
        y: 9,
        scale: 1,
        value: null,
        icon: null,
        tint: null,
        arrow: null,
        wedge: null,
        times: null,
        text: null,
        before: false,
        down: true,
      },
      text,
      true,
    );
  }

  // ---- The camera ------------------------------------------------------------------------------

  protected override layout(aspect: number) {
    super.layout(aspect);
    const tan = Math.tan((FOV / 2) * DEG);
    // The time track takes a strip off the top; the boards hang below it.
    const strip = this.frame?.timed ? Math.min(0.28, 48 / this.height) : 0;
    const least = Math.max(VIEW.top - VIEW.bottom, (BOARD_TOP - VIEW.bottom) / (1 - strip));
    // Upright boards have room to spare: more of the arch above, more of the audience below.
    const height = Math.max(least, (VIEW.half * 2) / aspect);
    const spare = height - least;
    const top = Math.max(VIEW.bottom + least + spare * 0.3, BOARD_TOP + height * strip);
    const bottom = top - height;
    const middle = (top + bottom) / 2;
    const distance = height / 2 / tan;
    // The edges are measured at the front of the stage.
    this.camera.position.set(0, middle + distance * 0.075, distance + 1.2);
    this.camera.lookAt(0, middle, 0.4);
    // Whatever the shape, only the tops of the audience's heads reach into the picture, so they
    // never hide what there is to count. Upright boards show more of them.
    this.camera.updateMatrixWorld();
    const eye = this.camera.position;
    const ray = this.probe.set(0, -1, 0.5).unproject(this.camera).sub(eye);
    const guests = eye.z - GUEST_Z;
    this.guestY = eye.y - (ray.y / ray.z) * guests - 0.26 + Math.min(0.5, spare * 0.2);
    this.tight = spare < 1.2;
    const reach = (height * aspect) / 2;
    this.guests.forEach(({ root }, index) => {
      const gap = Math.min(2.4, (reach * 2 * (guests / distance)) / 6.4);
      root.position.x = (index - 3) * Math.max(1.35, gap);
    });
  }

  // ---- Every frame -------------------------------------------------------------------------------

  protected update(dt: number, t: number) {
    this.t = t;
    const { frame } = this;
    if (!frame) return;
    const calm = this.calm;
    const ease = (now: number, to: number, rate: number) =>
      calm ? to : approach(now, to, rate, dt);

    // The curtain runs at an even pace, so the game can count on when it is closed.
    const goal = frame.curtain ? 0 : 1;
    const pace = dt / CURTAIN_SECONDS;
    this.open = calm ? goal : this.open + Math.max(-pace, Math.min(pace, goal - this.open));
    const drawn = smooth(this.open);
    const running = this.open > 0 && this.open < 1;
    const { twitch, bump } = this.impatience(frame, dt, t);
    this.house.halves.forEach((half, index) => {
      const side = index ? 1 : -1;
      half.scale.set(1 - drawn * (1 - GATHERED) + twitch, 1 - bump, 1 + drawn * 0.5);
      half.rotation.y = running || twitch > 0.012 ? side * 0.02 * Math.sin(t * 14) : 0;
      half.position.z = 1.32 + (running ? 0.02 * Math.sin(t * 11 + index) : 0);
    });

    const dark = frame.place === 'night' ? 1 : 0;
    this.night = this.open < 0.1 ? dark : ease(this.night, dark, 4);
    this.gold = ease(this.gold, frame.golden || frame.finale ? (frame.golden ? 1 : 0.55) : 0, 3);
    this.sun.color.copy(this.noon).lerp(this.dusk, this.night * 0.42 * drawn);
    // The big lamp sinks while everybody waits, and flickers near the end.
    const { bored } = this;
    const flicker = calm || bored < 0.75 ? 0 : Math.max(0, Math.sin(t * 23) * Math.sin(t * 7.3));
    this.sun.color.lerp(this.ember, bored * 0.55);
    this.sun.intensity = (2.3 - this.night * 0.65 * drawn) * (1 - bored * 0.52 - flicker * 0.2);
    this.scene.environmentIntensity = 0.5 - bored * 0.2;
    this.house.bulbs.emissiveIntensity =
      (1.1 + this.gold * 1.4 + (calm ? 0 : 0.12 * Math.sin(t * 5) * this.gold)) *
      (1 - bored * 0.5 - flicker * 0.4);
    this.beams.forEach((beam, index) => {
      const side = index ? 1 : -1;
      beam.material.opacity = this.gold * 0.34 * drawn;
      beam.visible = beam.material.opacity > 0.01;
      if (!calm) beam.rotation.z = side * (0.22 + 0.05 * Math.sin(t * 0.7 + index));
    });

    this.moveActors(dt, t, calm);
    this.moveAudience(dt, t, frame, calm);
    this.crowd.play(dt, t, this.waited(frame), this.heads, this.tight, calm);
    this.celebrate(dt, t, frame, calm);
    this.fx.update(dt);
  }

  /** The share of the audience's patience that is used up, 0 without a timer. */
  private waited(frame: TheatreFrame): number {
    return frame.restless ? 1 : frame.patience === null ? 0 : 1 - frame.patience;
  }

  /** The time runs out: the curtain twitches, and at the end it slips down with a bump. */
  private impatience(frame: TheatreFrame, dt: number, t: number) {
    const { calm } = this;
    const goal = this.waited(frame);
    this.bored = calm ? goal : approach(this.bored, goal, goal < this.bored ? 5 : 3, dt);
    if (frame.restless && !this.wasOver) this.overAt = t;
    this.wasOver = frame.restless;
    const over = this.wasOver ? 0.035 : 0;
    if (calm) return { twitch: over, bump: 0 };
    const since = t - this.overAt;
    const jolt = since < 1.1 ? Math.abs(Math.sin(since * 8)) * 0.12 * (1 - since / 1.1) : 0;
    const late = Math.max(0, this.bored - 0.6) / 0.4;
    const tug = this.wasOver ? 0 : late * 0.05 * Math.max(0, Math.sin(t * 5) * Math.sin(t * 1.9));
    return { twitch: over + jolt + tug, bump: shake(t, this.overAt, 1, 0.03) };
  }

  private moveActors(dt: number, t: number, calm: boolean) {
    for (const { glide, puppet, act } of this.puppets.values()) {
      glide.step(t);
      const { x, y, z: scale } = glide.now;
      const start = calm ? -1 : (t - this.overAt - 0.15) / 0.5;
      const jump = start > 0 && start < 1 ? Math.sin(start * Math.PI) * 0.5 : 0;
      puppet.root.position.set(x, y + jump, DEPTH.puppet - (scale < 0.9 ? 0.12 : 0));
      puppet.root.scale.setScalar(scale);
      puppet.root.visible = Math.abs(x) < 7.4;
      const look = act === 'happy' ? 0 : Math.max(-1, Math.min(1, -x / 2.6));
      if (puppet.root.visible) puppet.play(dt, t, act, look, glide.speed, calm);
    }
    for (const { mesh, glide } of this.things.values()) {
      const k = glide.step(t);
      const { x, y, z: scale } = glide.now;
      // Hand over hand: each thing hops to its new place.
      const far = Math.min(1, Math.abs(glide.to.x - x) + 0.35);
      const hop = k > 0 && k < 1 ? Math.sin(k * Math.PI) * 0.4 * far : 0;
      mesh.position.set(x, y + hop, DEPTH.thing + hop * 0.5);
      mesh.rotation.z = k > 0 && k < 1 ? Math.sin(k * Math.PI * 2) * 0.16 : 0;
      mesh.scale.setScalar(Math.max(0.0001, scale));
      mesh.visible = scale > 0.02 && Math.abs(x) < 7;
    }
    for (const { mesh, glide } of this.baskets.values()) {
      glide.step(t);
      const { x, z: scale } = glide.now;
      const jolt = Math.abs(Math.sin(t * 13)) * 0.05 * Math.min(1, Math.abs(glide.speed));
      mesh.position.set(x, jolt, DEPTH.dish);
      // Flat like all paper scenery, so a cloth hangs clear in front of it.
      const size = Math.max(0.0001, scale * 0.86);
      mesh.scale.set(size, size, size * 0.45);
      mesh.visible = scale > 0.02 && Math.abs(x) < 7.4;
    }
    for (const { mesh, glide, key } of this.trays.values()) {
      glide.step(t);
      mesh.position.set(glide.now.x, glide.now.y, key.startsWith('dish') ? DEPTH.dish : DEPTH.tray);
      if (key.startsWith('dish')) mesh.scale.set(1.08, 1.08, 0.5);
      mesh.visible = glide.now.y > HIDDEN.tray + 0.05;
    }
    for (const actor of this.boards.values()) {
      const { mesh, glide, landed, swing } = actor;
      glide.step(t);
      mesh.position.x = glide.now.x;
      const since = t - landed;
      const settle = !calm && since > 0 && since < 1.4 ? Math.exp(-since * 3.4) : 0;
      mesh.position.y = glide.now.y - Math.sin(since * 15) * 0.09 * settle;
      mesh.rotation.z = calm
        ? 0
        : 0.012 * Math.sin(t * 1.2 + swing) + Math.sin(since * 11) * 0.05 * settle;
      mesh.scale.setScalar(glide.now.z);
      mesh.visible = glide.now.y < glide.to.y + 3 && glide.now.y < 6.6;
    }
    for (const actor of this.cloths.values()) {
      const { mesh, glide, landed, badge } = actor;
      glide.step(t);
      const since = t - landed;
      const settle = !calm && since > 0 && since < 1.2 ? Math.exp(-since * 4) : 0;
      mesh.position.set(glide.now.x, glide.now.y, DEPTH.cloth);
      mesh.scale.y = 1 + Math.sin(since * 16) * 0.05 * settle;
      mesh.visible = glide.now.y < HIDDEN.cloth - 0.05;
      if (!calm) badge.rotation.z = Math.sin(t * 2.1) * 0.05;
    }
  }

  private moveAudience(dt: number, t: number, frame: TheatreFrame, calm: boolean) {
    // Bored, they turn to each other, wriggle ever faster and get up from their seats.
    const { bored } = this;
    const over = frame.restless && !calm ? 1 : 0;
    const wriggle = calm ? 0 : bored * bored;
    const since = t - this.cheerAt;
    const long = frame.finished ? 1e6 : 2.6;
    const joy = !calm && since >= 0 && since < long ? 1 : 0;
    const sigh = t - this.sighAt;
    const sag = !calm && sigh >= 0 && sigh < 0.9 ? Math.sin((sigh / 0.9) * Math.PI) : 0;
    this.guests.forEach(({ root, paws }, index) => {
      const beat = t * 9 + index * 1.7;
      const lift = Math.abs(Math.sin(beat * 0.5)) * 0.16 * joy;
      const rise =
        clamp01((bored - 0.35 - ((index * 3) % 7) * 0.07) * 5) * (this.tight ? 0.16 : 0.3);
      const stamp = Math.abs(Math.sin(t * 7 + index * 1.1)) * 0.16 * over;
      root.position.y = this.guestY + (index % 2 ? 0.1 : 0) + lift - sag * 0.06 + rise + stamp;
      root.rotation.y =
        (index % 2 ? -1 : 1) * bored * (calm ? 0.5 : 0.9 * Math.sin(t * 1.1 + index));
      root.rotation.z = calm
        ? 0
        : Math.sin(t * 0.8 + index * 2.1) * 0.025 +
          Math.sin(t * (2.5 + bored * 4) + index * 1.3) * 0.12 * wriggle +
          Math.sin(sigh * 9) * 0.05 * sag;
      paws.forEach((paw, at) => {
        const side = at ? 1 : -1;
        const target = joy ? 0.42 : over && index % 2 ? 0.3 : -0.75;
        paw.position.y = calm ? -0.75 : approach(paw.position.y, target, 10, dt);
        paw.position.x = side * (0.62 - joy * 0.3 - joy * 0.16 * Math.sin(beat * 1.6));
      });
    });
  }

  // ---- Applause ------------------------------------------------------------------------------------

  private cheer(frame: TheatreFrame) {
    this.cheerAt = this.t;
    if (this.calm) return;
    this.confetti(frame.finale ? 90 : 34);
    this.flowersDue = frame.finale ? 1.6 : frame.golden ? 0.7 : 0.35;
  }

  private celebrate(dt: number, t: number, frame: TheatreFrame, calm: boolean) {
    if (calm) return;
    if (frame.finished) {
      this.confettiDue -= dt;
      if (this.confettiDue <= 0) {
        this.confettiDue = 0.5;
        this.confetti(12);
      }
    }
    if (this.flowersDue > 0) {
      const before = Math.ceil(this.flowersDue * 9);
      this.flowersDue -= dt;
      if (Math.ceil(this.flowersDue * 9) < before) this.flower();
    }
    if (this.gold > 0.5 && Math.random() < dt * 9) {
      const spec = this.fx.spec.reset();
      spec.shape = ParticleShape.Sparkle;
      spec.life = 1.3;
      spec.size = 0.16;
      spec.color.set('#ffe7a0');
      this.fx.emit((Math.random() - 0.5) * 8, 1 + Math.random() * 3, 0.9, 0, -0.35, 0);
    }
  }

  /** Paper rain from the ceiling. */
  private confetti(count: number) {
    const spec = this.fx.spec.reset();
    spec.shape = ParticleShape.Disc;
    spec.fall = 1.7;
    spec.drag = 1.3;
    spec.cover = 1;
    for (let index = 0; index < count; index++) {
      spec.color.set(CONFETTI[index % CONFETTI.length]!);
      spec.life = 2.2 + Math.random();
      spec.size = 0.09 + Math.random() * 0.07;
      this.fx.emit(
        (Math.random() - 0.5) * 9,
        4.3 + Math.random() * 0.8,
        0.6 + Math.random() * 0.9,
        (Math.random() - 0.5) * 1.6,
        -0.6 - Math.random(),
        0,
      );
    }
  }

  /** A star somebody in the audience throws onto the stage. */
  private flower() {
    const spec = this.fx.spec.reset();
    spec.shape = ParticleShape.Star;
    spec.life = 1.25;
    spec.size = 0.26;
    spec.fall = 7;
    spec.cover = 1;
    spec.color.set(CONFETTI[Math.floor(Math.random() * CONFETTI.length)]!);
    this.fx.emit(
      (Math.random() - 0.5) * 7,
      this.guestY + 0.9,
      3.6,
      (Math.random() - 0.5) * 1.2,
      5.4 + Math.random() * 1.4,
      -2.6,
    );
  }

  override dispose() {
    this.scene.environment?.dispose();
    for (const texture of this.backdrops.values()) texture.dispose();
    for (const shape of this.clothShapes.values()) shape.dispose();
    this.faceShape.dispose();
    this.stripes.dispose();
    this.buttons.dispose();
    this.crowd.dispose();
    super.dispose();
    this.house.dispose();
    this.kit.dispose();
  }
}

const isDish = (spot: TraySpot) =>
  spot.kind === 'nest' || spot.kind === 'plate' || spot.kind === 'vase';
const trayKey = (spot: TraySpot) =>
  isDish(spot)
    ? `dish-${spot.kind}`
    : `${spot.kind}-${spot.width.toFixed(2)}-${spot.height.toFixed(2)}-${spot.rows}`;
