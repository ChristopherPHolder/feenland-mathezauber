import {
  Color,
  Group,
  HemisphereLight,
  type Mesh as MeshType,
  Mesh,
  MeshBasicMaterial,
  RingGeometry,
} from 'three';
import { made } from '../../shared/bits/bits-solid';
import { aimFarCamera } from '../../shared/three/far-camera';
import { approach, clamp01 } from '../../shared/three/motion';
import { followGone, goneOf } from '../../shared/three/time-gone';
import { ParticleShape, ParticleSystem } from '../../shared/three/particles';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { Kit } from '../../shared/three/toy-kit';
import { artKey, thingBits } from './hotel-art';
import type { HotelFrame, Lying } from './hotel-frame';
import { FURNITURE, THING_Z, trolleyBits, WINDOW, WINDOW_BARS } from './hotel-furniture';
import { GUESTS, guestBits } from './hotel-guests';
import { among, type HotelLayout, hotelLayout, isInside, type Place } from './hotel-layout';
import { LOOK } from './hotel-look';
import { FACE } from './hotel-scene';
import type { Spot } from './hotel-room';
import { seepOpacity, seepRadius, seepSide } from './hotel-seep';
import { Sheet } from './hotel-sheet';

export interface HotelState {
  readonly frame: HotelFrame;
  readonly timed: boolean;
  /** 0 is dusk, at 1 it is midnight. */
  readonly night: number;
  /** Where the finger is that carries something, and the key of what it carries. */
  readonly drag: { readonly key: string; readonly x: number; readonly y: number } | null;
}

const CONFETTI = ['#ffc21a', '#e7609c', '#8b5cd6', '#5fc6e8', '#8fd05a'];
const DISTANCE = 60;
/** The eye looks down a little, so there is a floor to stand on. */
const PITCH = (12 * Math.PI) / 180;
const [SIN, COS] = [Math.sin(PITCH), Math.cos(PITCH)];
/** How far behind the furniture the wall is, and how far in front the trolley and the guest. */
const WALL = -0.1;
const GUEST_Z = 3.4;
/** … while it comes through the wall: before the window, behind the furniture, and flat. */
const WAIT_Z = 0.3;
const FLAT = 0.25;
const HELD_Z = 3;
/** The box of every thing is four units high. */
const BOX = 4;

interface Actor {
  readonly group: Group;
  mesh: MeshType;
  x: number;
  y: number;
  size: number;
  z: number;
  born: number;
}

/**
 * A room of The Ghost Hotel: three pieces of furniture and a shelf before a wall of plum wallpaper,
 * the moon in the window, a brass trolley with the things, and the guest who floats in to look.
 * Everything stands where `hotelLayout` says, and the camera looks straight at it.
 */
export class HotelWorld extends Stage implements StateWorld<HotelState> {
  private readonly kit = new Kit();
  private readonly scenery = new Group();
  private readonly furniture = new Group();
  private readonly cast = new Group();
  private readonly rings = new Group();
  private readonly guests = new Group();
  private readonly lamp = new HemisphereLight('#fff0dc', '#5a4a78', 1.7);
  private readonly sheet = new Sheet(this.kit);
  private readonly ring = new MeshBasicMaterial({ color: '#ffd23e', transparent: true, opacity: 0.85, toneMapped: false }); // prettier-ignore
  private readonly prints = new Group();
  private readonly chalk = new MeshBasicMaterial({ color: '#f4ecff', transparent: true, opacity: 0.42 }); // prettier-ignore
  private readonly hidden = new MeshBasicMaterial({ colorWrite: false });
  private dusty = '';
  private readonly spray = new ParticleSystem({ capacity: 240 });
  private readonly actors = new Map<string, Actor>();
  private moon?: Mesh;
  private at?: HotelLayout;
  private state?: HotelState;
  private sized = false;
  private aimed = '';
  private night = 0;
  private clock = 0;
  private nextBits = 0;
  private mood = '';
  /** Pixels per unit, and the middle of the picture. */
  private px = 60;
  private eye = 100;
  /** The floor, in units, and how far in front the trolley stands. */
  private ground = 0;
  private trolley = 6;
  private gaps = 1.5;
  /** How much of the time until midnight has gone. */
  private gone = 0;
  /** Where the guest is, in pixels and in depth, how much of it has come in, and how flat it is. */
  private readonly ghost = { x: 0, y: 0, size: 100, z: WAIT_Z, seen: 0, flat: FLAT };

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { background: LOOK.wall, toneMapping: 'neutral', shadows: true, shadowSoftness: 5 }); // prettier-ignore
    const { scene, sun, fill } = this;
    sun.position.set(-7, 12, 16);
    sun.intensity = 1.7;
    fill.intensity = 0.6;
    const { camera } = sun.shadow;
    Object.assign(camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 50 });
    sun.shadow.bias = -0.0012;
    scene.add(this.lamp, this.scenery, this.furniture, this.prints, this.cast, this.rings, this.guests, this.spray); // prettier-ignore
  }

  protected override layout() {
    this.sized = true;
    if (this.state) this.setState(this.state);
  }
  setState(state: HotelState) {
    this.state = state;
    if (!this.sized) return;
    const { frame, timed } = state;
    const at = hotelLayout(this.width, this.height, {
      room: frame.room,
      things: frame.things.length,
      timed,
    });
    this.at = at;
    this.arrange(at, frame);
    this.dust(at, frame);
    this.mark(at, frame);
    this.invite(frame);
  }

  private toX = (x: number) => (x - this.width / 2) / this.px;
  private toY = (y: number) => (this.eye - y) / this.px;
  /** The point at the depth `z` that shows at this pixel, and how much smaller to be for being nearer. */
  private at3(x: number, y: number, z: number): readonly [x: number, y: number, near: number] {
    const up = this.toY(y);
    const near = (DISTANCE * COS - z) / (DISTANCE * COS + up * SIN);
    return [this.toX(x) * near, DISTANCE * SIN + near * (up * COS - DISTANCE * SIN), near];
  }
  /** How far in front something stands on the floor that shows at this height. */
  private standsAt(y: number): number {
    const up = this.toY(y);
    const near = (DISTANCE * SIN - this.ground) / (DISTANCE * SIN - up * COS);
    return DISTANCE * COS - near * (DISTANCE * COS + up * SIN);
  }
  private put(group: Group, x: number, y: number, size: number, z: number) {
    const [px, py, near] = this.at3(x, y, z);
    group.position.set(px, py, z);
    group.scale.setScalar(((size / this.px) * near) / BOX);
  }

  /** The camera, the wall, the furniture and the window: new for every room and every size. */
  private arrange(at: HotelLayout, { room }: HotelFrame) {
    const { width, height, kit, scenery, furniture, around } = this;
    this.px = at.unit;
    this.eye = height / 2;
    aimFarCamera(this.camera, { width, height, scale: this.px, cx: width / 2, cy: this.eye }, { pitch: PITCH, distance: DISTANCE }); // prettier-ignore
    const key = [width, height, around.top, around.bottom, at.floor, room.floor, at.tray.length, at.edge].join(' '); // prettier-ignore
    if (this.aimed === key) return;
    this.aimed = key;
    const { px } = this;
    const floor = this.at3(0, at.floor, THING_Z)[1];
    this.ground = floor;
    this.trolley = this.standsAt(at.tray[0]!.y + at.unit * 0.36) - 0.5;
    this.gaps = this.standsAt(at.spots['gap 0']!.y) - 0.15;
    const side = width / this.px / 2 + 1.5;
    Object.assign(this.sun.shadow.camera, { left: -side, right: side, top: side, bottom: -side });
    this.sun.shadow.camera.updateProjectionMatrix();
    const wide = ((width + around.left + around.right) / px) * 1.2 + 4;
    const tall = ((height + around.top + around.bottom) / px) * 1.3 + 4;
    scenery.clear();
    furniture.clear();
    const pane = (color: string, w: number, h: number, x: number, y: number, z: number) => {
      const mesh = new Mesh(kit.plane, kit.mat(color));
      mesh.scale.set(w, h, 1);
      mesh.position.set(x, y, z);
      mesh.receiveShadow = true;
      scenery.add(mesh);
      return mesh;
    };
    pane(LOOK.wall, wide, tall, 0, floor + tall / 2, WALL);
    const step = 0.6;
    const stripes = new Group();
    for (let n = 0; n * step < wide; n++) {
      const stripe = new Mesh(kit.plane, kit.mat(LOOK.stripe));
      stripe.scale.set(0.3, tall, 1);
      stripe.position.set(-wide / 2 + n * step, tall / 2, 0);
      stripes.add(stripe);
    }
    const paper = kit.bake(`stripes ${wide.toFixed(1)} ${tall.toFixed(1)}`, () => stripes);
    paper.position.set(0, floor, WALL + 0.01);
    paper.receiveShadow = true;
    scenery.add(paper);
    pane(LOOK.panel, wide, 0.8, 0, floor + 0.4, WALL + 0.02);
    const rail = new Mesh(
      kit.shape('rail', () => kit.plane.clone()),
      kit.mat(LOOK.rail),
    );
    rail.scale.set(wide, 0.09, 1);
    rail.position.set(0, floor + 0.83, WALL + 0.05);
    scenery.add(rail);
    // The floor comes towards us, down to the lower edge of the picture.
    const deep = 36;
    const planks = new Group();
    for (let n = 0; n * 0.9 < wide; n++) {
      const plank = new Mesh(kit.plane, kit.mat(n % 2 ? LOOK.floor : LOOK.plank));
      plank.rotation.x = -Math.PI / 2;
      plank.scale.set(0.9, deep, 1);
      plank.position.set(-wide / 2 + n * 0.9, 0, deep / 2 - 0.2);
      planks.add(plank);
    }
    const boards = kit.bake(`planks ${wide.toFixed(1)}`, () => planks);
    boards.position.y = floor;
    boards.receiveShadow = true;
    scenery.add(boards);
    const rug = new Mesh(kit.cylinder, kit.mat(LOOK.rug));
    const hem = new Mesh(kit.cylinder, kit.mat(LOOK.hem));
    const half = (width / px) * 0.44;
    rug.scale.set(half, 0.02, 0.8);
    hem.scale.set(half + 0.09, 0.016, 0.87);
    for (const one of [rug, hem]) {
      one.position.set(0, floor + 0.01, 0.75);
      one.receiveShadow = true;
      scenery.add(one);
    }

    const window = new Group();
    window.add(made(kit, 'window', () => WINDOW));
    for (const [x, y] of [
      [-0.5, 1.5],
      [0.45, 0.5],
      [-0.35, 0.35],
      [0.5, 1.65],
    ] as const) {
      // prettier-ignore
      const star = new Mesh(kit.disc, kit.mat(LOOK.star, { emissive: LOOK.star, emissiveIntensity: 0.8 })); // prettier-ignore
      star.scale.setScalar(0.04);
      star.position.set(x, y, 0.1);
      window.add(star);
    }
    const moon = new Mesh(kit.disc, kit.mat(LOOK.star, { emissive: LOOK.star, emissiveIntensity: 0.9 })); // prettier-ignore
    moon.scale.setScalar(0.26);
    window.add(
      moon,
      made(kit, 'bars', () => WINDOW_BARS, true),
    );
    this.moon = moon;
    const [wx, wy, wall] = this.at3(at.window.x, at.window.y, WALL);
    window.position.set(wx, wy, WALL);
    window.scale.setScalar((at.window.size / px / 2) * wall);
    scenery.add(window);

    const stand = (name: keyof typeof FURNITURE, x: number, y: number) => {
      const { back, front } = FURNITURE[name];
      const mesh = made(kit, `piece ${name}`, () => [...back, ...front], true);
      const [mx, my] = this.at3(x, y, THING_Z);
      mesh.position.set(mx, my, 0);
      mesh.scale.y = 1 / COS;
      furniture.add(mesh);
    };
    for (const { piece, x } of at.pieces) stand(piece, x, at.floor);
    stand('shelf', at.shelf.x, at.shelf.y);
    // The trolley: long enough for everything on it
    const long = Math.max(3, (at.tray.at(-1)!.x - at.tray[0]!.x + at.tray[0]!.size) / px + 0.4);
    const trolley = made(kit, `trolley ${long.toFixed(2)}`, () => trolleyBits(long), true);
    const [, ty, near] = this.at3(0, at.tray[0]!.y, this.trolley + 0.5);
    trolley.position.set(0, ty, this.trolley);
    trolley.scale.set(near, near, 1);
    furniture.add(trolley);
  }

  /** How far in front of the wall things lie in this place. */
  private depthOf(spot: Spot): number {
    if (spot.startsWith('gap') || spot === 'before sofa') return this.gaps;
    if (spot === 'on sofa') return 0.96;
    return isInside(spot) ? 0.42 : THING_Z - 0.15;
  }

  /** Prints in the dust, where things stood that have gone somewhere else. */
  private dust(at: HotelLayout, { prints, number }: HotelFrame) {
    const key = prints.map(({ key: one, spot }) => `${one} ${spot}`).join() + number + this.aimed;
    if (this.dusty === key) return;
    this.dusty = key;
    this.prints.clear();
    for (const { thing, spot, k, of } of prints) {
      const place = among(at.spots[spot]!, k, of);
      const group = new Group();
      // Drawn twice, so that its own parts do not show through each other.
      for (const [order, material] of [this.hidden, this.chalk].entries()) {
        const mesh = made(this.kit, artKey(thing), () => thingBits(thing));
        mesh.material = material;
        mesh.renderOrder = order + 1;
        group.add(mesh);
      }
      this.put(group, place.x, place.y, place.size, this.depthOf(spot) - 0.2);
      group.scale.z *= 0.15;
      this.prints.add(group);
    }
  }

  /** Rings of light on every place where something could go. */
  private mark(at: HotelLayout, { things }: HotelFrame) {
    const { rings, kit } = this;
    const spots = Object.values(at.spots);
    const shape = kit.shape('ring', () => new RingGeometry(0.8, 1, 32));
    while (rings.children.length < spots.length) rings.add(new Mesh(shape, this.ring));
    rings.visible = !!this.state?.drag || things.some(({ picked }) => picked);
    rings.children.forEach((ring, n) => {
      const place = spots[n];
      ring.visible = !!place;
      if (!place) return;
      const z = 1.9;
      const [x, y, near] = this.at3(place.x, place.y - place.size * 0.08, z);
      const wide = (place.size / this.px) * 0.48 * near;
      ring.position.set(x, y, z);
      ring.scale.set(wide, wide * 0.38, 1);
    });
  }

  /** The guest of this letter; at the end all of them. */
  private invite({ guest, guestMood, mood }: HotelFrame) {
    const key = mood === 'party' ? 'party' : `${guest} ${FACE[guestMood]}`;
    if (this.mood === key) return;
    this.mood = key;
    const { guests, kit } = this;
    guests.clear();
    const all = mood === 'party' ? GUESTS.map((_, n) => n + 1) : [guest];
    for (const n of all) {
      const face = mood === 'party' ? 'glad' : FACE[guestMood];
      const faces = face === 'sleepy' ? ([face, 'yawns'] as const) : [face];
      guests.add(this.sheet.dress(...faces.map((one) => made(kit, `guest ${n} ${one}`, () => guestBits(n, one))))); // prettier-ignore
    }
  }

  private actor({ key, thing }: Lying, number: number, goal: Place, z: number): Actor {
    const name = `${number} ${key}`;
    const there = this.actors.get(name);
    if (there) return there;
    const group = new Group();
    const mesh = made(this.kit, artKey(thing), () => thingBits(thing), true);
    group.add(mesh);
    this.cast.add(group);
    const actor: Actor = {
      group,
      mesh,
      x: goal.x,
      y: goal.y,
      size: goal.size,
      z,
      born: this.clock,
    };
    this.actors.set(name, actor);
    return actor;
  }

  protected update(dt: number, t: number) {
    const { state, at, calm, spray } = this;
    if (!state || !at) return;
    this.clock = t;
    const { frame, drag } = state;
    const { mood, guestMood, number } = frame;
    const party = mood === 'party';
    const move = (from: number, to: number, speed: number) => (calm ? to : approach(from, to, speed, dt)); // prettier-ignore

    // The moon climbs; when a guest is glad the light gets warmer.
    this.night = move(this.night, Math.min(1, state.night), 2.5);
    this.moon?.position.set(-0.45 + this.night * 0.45, 0.35 + this.night * 1.2, 0.11);
    const glad = guestMood === 'glad' || party;
    this.lamp.intensity = move(this.lamp.intensity, glad ? 2.3 : 1.75 - this.night * 0.35, 3);
    this.lamp.color.lerp(glad ? WARM : COOL, calm ? 1 : Math.min(1, dt * 3));

    const seen = new Set<string>();
    frame.things.forEach((one, order) => {
      const { spot, n, k, of, key, picked } = one;
      const held = drag?.key === key;
      const place = spot ? among(at.spots[spot]!, k, of) : at.tray[n]!;
      const depth = held ? HELD_Z : spot ? this.depthOf(spot) : this.trolley + 0.4;
      const goal = held ? { x: drag.x, y: drag.y + place.size * 0.5, size: place.size } : place;
      const actor = this.actor(one, number, goal, depth);
      seen.add(`${number} ${key}`);
      const speed = held ? 30 : 9;
      actor.x = move(actor.x, goal.x, speed);
      actor.y = move(actor.y, goal.y, speed);
      actor.size = move(actor.size, goal.size, speed);
      actor.z = move(actor.z, depth, 9);
      // On its way it flies in a small bow, before everything else.
      const way = clamp01(Math.hypot(actor.x - goal.x, actor.y - goal.y) / (at.unit * 1.2));
      const age = calm ? 1 : clamp01((t - actor.born - order * 0.06) / 0.35);
      const pop = age < 1 ? age * (1 + 0.5 * Math.sin(age * Math.PI)) : 1;
      const hop = calm ? 0 : glad && spot ? Math.abs(Math.sin(t * 6 + order)) * 0.1 : 0;
      const lift = (picked ? 0.22 : 0) + hop + (held ? 0 : Math.sin(Math.PI * way) * 0.18);
      this.put(actor.group, actor.x, actor.y - lift * actor.size, Math.max(0.01, actor.size * pop), actor.z + (held ? 0 : way * 1.6)); // prettier-ignore
      actor.mesh.rotation.y = calm ? 0 : picked ? Math.sin(t * 5) * 0.35 : Math.sin(t * 0.8 + order * 1.7) * 0.16; // prettier-ignore
      // Nobody has asked for this one.
      actor.mesh.rotation.z = calm || !one.extra ? 0 : Math.sin(t * 14) * 0.08;
    });
    for (const [key, actor] of this.actors)
      if (!seen.has(key)) {
        actor.group.removeFromParent();
        this.actors.delete(key);
      }
    if (!calm && this.rings.visible) this.ring.opacity = 0.6 + Math.sin(t * 5) * 0.25;

    // One room goes to the left, and the next one comes.
    const away = mood === 'leaves' && !calm;
    for (const group of [this.cast, this.prints, this.furniture])
      group.position.x = away ? group.position.x - dt * 26 : move(group.position.x, 0, 9);

    this.haunt(at, frame, dt, t);

    if ((party || guestMood === 'glad') && !calm && t > this.nextBits) {
      this.nextBits = t + (party ? 0.05 : 0.1);
      const spec = spray.spec.reset();
      spec.shape = ParticleShape.Crumb;
      spec.cover = 1;
      spec.life = 3;
      spec.size = 0.14;
      spec.fall = 1.1;
      spec.drag = 0.6;
      spec.curl = 0.6;
      spec.curlRate = 1.3;
      spec.color.set(CONFETTI[Math.floor(Math.random() * CONFETTI.length)]!);
      spray.emit((Math.random() - 0.5) * (this.width / this.px), this.eye / this.px + 0.6, 2.5, (Math.random() - 0.5) * 0.4, -1.2, 0.2); // prettier-ignore
    }
    spray.update(dt);
  }

  /** The guest comes through the wall as the time runs out, looks round, and goes again. */
  private haunt(at: HotelLayout, { guestMood, mood, light }: HotelFrame, dt: number, t: number) {
    const { guests, ghost, calm } = this;
    const move = (from: number, to: number, speed: number) => (calm ? to : approach(from, to, speed, dt)); // prettier-ignore
    if (mood === 'party') {
      ghost.seen = move(ghost.seen, 1, 4);
      const { children } = guests;
      // As many rows as make them biggest.
      const [size, rows, high] = [2, 3, 4, 5]
        .map((some) => {
          const each = (at.edge - at.top) / (some + 0.35);
          const across = (this.width / Math.ceil(children.length / some)) * 0.96;
          return [Math.min(across, each * 1.05), some, each] as const;
        })
        .reduce((most, one) => (one[0] > most[0] ? one : most));
      const cols = Math.ceil(children.length / rows);
      children.forEach((one, n) => {
        const row = Math.floor(n / cols);
        const inRow = row === rows - 1 ? children.length - cols * (rows - 1) : cols;
        const x = this.width / 2 + ((n % cols) - (inRow - 1) / 2) * (this.width / cols);
        const bob = calm ? 0 : Math.sin(t * 4 + n * 1.3) * size * 0.08;
        this.put(one as Group, x, at.top + high * (row + 1.1) + bob, size * ghost.seen + 0.01, GUEST_Z + row * 0.4); // prettier-ignore
        one.rotation.z = calm ? 0 : Math.sin(t * 3 + n) * 0.12;
      });
      this.sheet.show(99, 0.96, 0);
      return;
    }
    const [one] = guests.children as Group[];
    if (!one) return;
    this.gone = followGone(this.gone, goneOf(light), dt, calm);
    const { gone } = this;
    const out = guestMood === 'out';
    const waits = out || guestMood === 'waits';
    const goal = waits ? at.waits : at.guest;
    if (out && ghost.seen < 0.02) Object.assign(ghost, goal, { z: WAIT_Z, flat: FLAT });
    // All of it is there when it reads; before midnight as much as has come through the wall.
    ghost.seen = waits ? (gone > ghost.seen ? gone : move(ghost.seen, gone, 6)) : move(ghost.seen, 1, 6); // prettier-ignore
    ghost.x = move(ghost.x, goal.x, 4);
    ghost.y = move(ghost.y, goal.y, 4);
    ghost.size = move(ghost.size, goal.size, 4);
    ghost.z = move(ghost.z, waits ? WAIT_Z : GUEST_Z, 4);
    ghost.flat = move(ghost.flat, waits ? FLAT : 1, 4);
    const { seen } = ghost;
    one.visible = seen > 0.001;
    // It hangs in the wall by its hand at first, and only floats when it is through.
    const loose = calm ? 0 : waits ? seen * seen : 1;
    const bob = Math.sin(t * 2.4) * 0.05 * loose + (guestMood === 'glad' && !calm ? Math.abs(Math.sin(t * 6)) * -0.12 : 0); // prettier-ignore
    this.put(one, ghost.x, ghost.y + bob * ghost.size, ghost.size, ghost.z);
    one.scale.z *= ghost.flat;
    one.scale.x *= waits ? seepSide(at) : 1;
    one.rotation.y = calm || waits ? 0 : guestMood === 'reads' ? Math.sin(t * 2.2) * 0.45 : Math.sin(t * 1.3) * 0.12; // prettier-ignore
    one.rotation.z = guestMood === 'puzzled' && !calm ? 0.16 + Math.sin(t * 3) * 0.05 : Math.sin(t * 1.7) * 0.05 * loose; // prettier-ignore
    // At midnight it yawns, again and again.
    const yawns = calm || t % 3.6 < 2;
    const [face, yawn] = one.children;
    if (face && yawn) [face.visible, yawn.visible] = [!yawns, yawns];
    this.sheet.show(seepRadius(seen), seepOpacity(seen), calm ? 0 : t * 2);
  }

  override dispose() {
    super.dispose();
    this.spray.dispose();
    this.sheet.dispose();
    this.ring.dispose();
    this.chalk.dispose();
    this.hidden.dispose();
    this.kit.dispose();
  }
}
const WARM = new Color('#ffe2b8');
const COOL = new Color('#fff0dc');
