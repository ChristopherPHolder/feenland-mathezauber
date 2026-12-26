import { Group, HemisphereLight, type Mesh, Mesh as Solid, MeshBasicMaterial } from 'three';
import { made } from '../../shared/bits/bits-solid';
import { aimFarCamera } from '../../shared/three/far-camera';
import {
  approach,
  clamp01,
  easeOutBack,
  EventCounter,
  shake,
  smooth,
} from '../../shared/three/motion';
import { ParticleShape, ParticleSystem } from '../../shared/three/particles';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { Kit } from '../../shared/three/toy-kit';
import { cakeBits, edgeBits, lampBits, plateBits, shelfBits, wallBits } from './picky-bits';
import { CLEARS, FLY, needsOf, type PickyFrame, turnOf } from './picky-frame';
import { mouthOf, pickyLayout, type PickyLayout, type Spot } from './picky-layout';
import { CLOTH, LIGHT, LOOKS, WALL } from './picky-looks';
import { awayAt, type Bite, biteAt, faceAt } from './picky-meal';
import { thingMesh } from './picky-models';
import { MonsterModel } from './picky-monster';
import { eats } from './picky-stages';
import type { ThingId } from './picky-things';
import { GROWLS, Hunger } from './picky-hunger';

export interface PickyState {
  readonly frame: PickyFrame;
  readonly timed: boolean;
}
const PITCH = 0.08;
const DISTANCE = 60;
const NEVER = Number.NEGATIVE_INFINITY;
const Z = {
  wall: -4,
  shelf: -3.6,
  lamp: -2.6,
  guest: -1.3,
  table: 0,
  plate: 0.06,
  thing: 0.5,
  fly: 1.6,
};
/** The things stand on the lower part of their place. */
const FOOT = 0.4;
const THING = 0.8;
/** How long the table shakes when the bell has rung. */
const SHAKES = 0.9;
const CONFETTI = ['#ffc21a', '#e7609c', '#8b5cd6', '#5fc6e8', '#8fd05a'];

interface Dish {
  readonly mesh: Mesh;
  /** Its place in a row, for what comes one after the other. */
  readonly n: number;
  from: Spot;
  to: Spot;
  at: number;
  /** It has come to the table just now, and grows. */
  fresh: boolean;
  /** Nobody wants it. */
  gone: boolean;
}

/** The dining room of The Picky Monsters: who comes to dinner, and what is on the table. */
export class PickyWorld extends Stage implements StateWorld<PickyState> {
  private readonly kit = new Kit();
  /** From the middle of the far edge of the table; one unit a cell, and up is up. */
  private readonly room = new Group();
  private readonly walls = new Group();
  private readonly table = new Group();
  private readonly plates = new Group();
  private readonly cake: Mesh;
  private readonly hunger = new Hunger(this.kit.painted);
  private readonly spray = new ParticleSystem({ capacity: 320 });
  private readonly dishes = new Map<ThingId, Dish>();
  private guests: {
    readonly look: number;
    readonly model: MonsterModel;
    since: number;
    turn: number;
  }[] = [];
  private bites: Mesh[] = [];
  private glows: Mesh[] = [];
  private readonly materials: Readonly<
    Record<'help' | 'cursor' | 'chosen' | 'inside', MeshBasicMaterial>
  >;
  private state?: PickyState;
  private at?: PickyLayout;
  private needs = '';
  private sized = false;
  private game = Number.NaN;
  private meal = Number.NaN;
  private mealAt = NEVER;
  private burst = false;
  private readonly bells = new EventCounter();
  private bellAt = NEVER;
  private partyAt = NEVER;
  private nextBits = 0;

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { background: WALL.low, toneMapping: 'neutral', shadows: true });
    const { scene, sun, fill, room } = this;
    sun.position.set(-5, 11, 15);
    sun.intensity = 2;
    sun.color.set('#fff3dc');
    fill.intensity = 0.7;
    Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 44 });
    sun.shadow.bias = -0.002;
    const flat = (color: string, opacity: number) =>
      new MeshBasicMaterial({
        color,
        transparent: true,
        opacity,
        depthWrite: false,
        toneMapped: false,
      });
    this.materials = {
      help: flat(LIGHT.help, 1),
      cursor: flat(LIGHT.cursor, 0.9),
      chosen: flat(LIGHT.chosen, 1),
      inside: flat(LIGHT.inside, 0.85),
    };
    this.cake = made(this.kit, 'cake', () => cakeBits, true);
    this.cake.visible = false;
    room.add(this.walls, this.table, this.plates, this.cake, this.spray);
    scene.add(new HemisphereLight('#ffffff', '#f3dcc0', 1.9), room);
  }

  protected override layout() {
    this.sized = true;
    if (!this.state) return;
    this.frameUp(this.state);
    this.sync(this.state.frame);
  }
  setState(state: PickyState) {
    const before = this.state;
    this.state = state;
    if (!this.sized) return;
    if (!before || this.needs !== keyOf(state)) this.frameUp(state);
    this.sync(state.frame);
  }
  /** Puts it where the layout says, however far in front or behind it is. */
  private put(one: Mesh | Group, { x, y }: Spot, z: number) {
    one.position.set(x, -y + z * Math.tan(PITCH), z);
  }

  // ---- Building -------------------------------------------------------------------------------------------

  private frameUp(state: PickyState) {
    const { width, height, kit, walls, table, plates } = this;
    this.needs = keyOf(state);
    const needs = needsOf(state.frame, state.timed);
    const at = (this.at = pickyLayout(width, height, needs));
    aimFarCamera(
      this.camera,
      { width, height, scale: at.cell, cx: at.cx, cy: at.cy },
      { pitch: PITCH, distance: DISTANCE },
    );
    // The room goes on beyond the scene, behind the header and the desk.
    const { left, right, top, bottom } = this.around;
    const wide = (width + left + right + 240) / at.cell;
    const middle = (width + right - left) / 2 / at.cell - at.cx / at.cell;
    const up = (at.cy + top) / at.cell + 2;
    const down = (height + bottom - at.cy) / at.cell + 2;
    const sheet = (color: string, w: number, h: number, x: number, y: number, z: number) => {
      const mesh = new Solid(kit.plane, kit.mat(color));
      mesh.scale.set(w, h, 1);
      mesh.position.set(x, y, z);
      return mesh;
    };
    walls.clear();
    walls.add(sheet(WALL.low, wide * 1.2, up + 3, middle, up / 2 - 1.5, Z.wall - 0.05));
    const from = Math.floor((middle - wide / 2) / 2);
    const count = Math.ceil(wide / 2) + 1;
    for (let n = 0; n < count; n++) {
      for (let row = 0; row * 5.5 < up; row++) {
        const paper = made(kit, 'wall', () => wallBits);
        this.put(paper, { x: (from + n) * 2, y: -row * 5.5 }, Z.wall);
        paper.receiveShadow = true;
        walls.add(paper);
      }
    }
    const reach = at.guests.at(-1)!.x + at.guests[0]!.size;
    const half = width / at.cell / 2;
    for (const side of [-1, 1]) {
      // Beside the monsters, when there is room.
      if (half > reach + 1.1) {
        const shelf = made(kit, 'shelf', () => shelfBits, true);
        shelf.scale.setScalar(Math.min(1.15, (half - reach) * 0.42));
        this.put(shelf, { x: side * ((half + reach) / 2 + 0.05), y: -1.35 }, Z.shelf);
        walls.add(shelf);
        continue;
      }
      const lamp = made(kit, 'lamp', () => lampBits);
      const high = at.cy / at.cell;
      this.put(lamp, { x: side * Math.min(half * 0.66, reach + 1.2), y: -high + 0.62 }, Z.lamp);
      walls.add(lamp);
    }

    table.clear();
    const cloth = kit.bake(`cloth ${Math.ceil(wide)} ${Math.ceil(down)}`, () => {
      const all = new Group();
      const [columns, rows] = [Math.ceil(wide), Math.ceil(down)];
      all.add(sheet(CLOTH.base, columns + 2, rows, 0, -rows / 2, 0));
      for (let n = 0; n <= columns; n++)
        all.add(sheet(CLOTH.check, 0.5, rows, n - columns / 2, -rows / 2, 0.01));
      for (let m = 0; m < rows; m++) {
        all.add(sheet(CLOTH.check, columns + 2, 0.5, 0, -m - 0.5, 0.012));
        for (let n = 0; n <= columns; n++)
          all.add(sheet(CLOTH.cross, 0.5, 0.5, n - columns / 2, -m - 0.5, 0.02));
      }
      return all;
    });
    cloth.position.set(Math.round(middle), 0, Z.table);
    cloth.receiveShadow = true;
    table.add(cloth);
    for (let n = 0; n < count; n++) {
      const edge = made(kit, 'edge', () => edgeBits, true);
      this.put(edge, { x: (from + n) * 2, y: 0 }, Z.table + 0.03);
      table.add(edge);
    }

    plates.clear();
    const party = state.frame.mood === 'party';
    this.glows = [];
    if (!party)
      this.glows = at.places.map((spot) => {
        const plate = made(kit, 'plate', () => plateBits);
        plate.receiveShadow = true;
        this.put(plate, { x: spot.x, y: spot.y + FOOT }, Z.plate);
        const glow = new Solid(kit.disc, this.materials.help);
        this.put(glow, spot, Z.plate + 0.12);
        glow.scale.setScalar(0.52);
        glow.visible = false;
        const inside = new Solid(kit.disc, this.materials.inside);
        inside.scale.setScalar(0.86);
        inside.position.z = 0.01;
        glow.add(inside);
        plates.add(plate, glow);
        return glow;
      });
    this.cake.visible = party;
    if (party) {
      const { x, y } = at.places[1]!;
      this.put(this.cake, { x, y: y + 0.5 }, 0.9);
    }
    // Whatever is here already is at once where it belongs now.
    for (const dish of this.dishes.values()) dish.at = NEVER;
    this.guests.forEach(({ model }, n) => this.stand(model, n));
  }
  private stand({ root, hands }: MonsterModel, n: number) {
    const spot = this.at?.guests[n];
    if (!spot) return;
    for (const one of [root, hands]) one.scale.setScalar(spot.size);
    this.put(root, spot, Z.guest);
    this.put(hands, spot, 0.02);
  }

  private sync(frame: PickyFrame) {
    const { at, dishes, room, kit } = this;
    if (!at) return;
    const now = this.elapsed;
    const fresh = frame.game !== this.game;
    if (fresh) {
      this.game = frame.game;
      for (const { mesh } of dishes.values()) mesh.removeFromParent();
      dishes.clear();
    }
    if (this.guests.map(({ look }) => look).join() !== frame.guests.join()) {
      for (const { model } of this.guests) {
        model.root.removeFromParent();
        model.hands.removeFromParent();
      }
      this.guests = frame.guests.map((look, n) => {
        const model = new MonsterModel(kit, look, this.hunger.material);
        room.add(model.root, model.hands);
        this.stand(model, n);
        return { look, model, since: now + n * 0.1, turn: 1 };
      });
    }
    const { meal } = frame;
    if ((meal?.n ?? Number.NaN) !== this.meal && meal) {
      this.meal = meal.n;
      this.mealAt = now;
      this.burst = false;
      for (const bite of this.bites) bite.removeFromParent();
      // One for each who may get it.
      this.bites = frame.guests.map(() => {
        const bite = thingMesh(kit, meal.id);
        bite.visible = false;
        room.add(bite);
        return bite;
      });
    }
    if (this.bells.take(frame.bells)) this.bellAt = now;
    if (frame.mood !== 'party') this.partyAt = NEVER;
    else if (this.partyAt === NEVER) this.partyAt = now;

    const here = new Set<ThingId>();
    frame.table.forEach((id, n) => {
      if (!id || frame.mood === 'party') return;
      here.add(id);
      const to = at.places[n]!;
      const there = dishes.get(id);
      if (there) {
        if (there.to.x !== to.x || there.to.y !== to.y) {
          there.from = there.to;
          there.to = to;
          there.at = there.at === NEVER ? NEVER : now;
        }
        return;
      }
      const mesh = thingMesh(kit, id);
      room.add(mesh);
      dishes.set(id, { mesh, n, from: to, to, at: now + n * 0.05, fresh: true, gone: false });
    });
    for (const [id, dish] of dishes) {
      if (here.has(id) || dish.gone) continue;
      if (id === meal?.id) {
        // Somebody tastes it: from now on it is a bite.
        dish.mesh.removeFromParent();
        dishes.delete(id);
        continue;
      }
      dish.gone = true;
      dish.at = now;
    }
    const lit = new Set(frame.mood === 'play' ? frame.help?.places : []);
    this.glows.forEach((glow, n) => {
      const kind = lit.has(n)
        ? 'help'
        : frame.chosen === n
          ? 'chosen'
          : frame.cursor === n && frame.table[n]
            ? 'cursor'
            : null;
      glow.visible = kind !== null;
      if (kind) glow.material = this.materials[kind];
    });
  }

  // ---- Every frame ----------------------------------------------------------------------------------------

  protected update(dt: number, t: number) {
    const { state, at } = this;
    if (!state || !at) return;
    const { frame } = state;
    this.served(frame, at, t);
    for (const [id, dish] of this.dishes) this.dish(id, dish, frame, t);
    this.hunger.update(frame.near, t - this.bellAt < GROWLS, dt, t, this.calm);
    this.guests.forEach((_, n) => this.guest(n, frame, at, dt, t));
    this.glows.forEach((glow) =>
      glow.scale.setScalar(this.calm ? 0.52 : 0.52 + Math.sin(t * 5) * 0.02),
    );
    // The tummy has rumbled, and everything jumps.
    this.room.position.y = this.calm ? 0 : shake(t, this.bellAt, SHAKES, 0.09);
    this.party(frame, at, t);
    this.spray.update(dt);
  }

  private show(mesh: Mesh, bite: Bite | null, z: number, size = 1) {
    mesh.visible = !!bite;
    if (!bite) return;
    const scale = THING * bite.size * size;
    mesh.scale.setScalar(Math.max(0.001, scale));
    mesh.rotation.z = -bite.turn;
    this.put(mesh, { x: bite.x, y: bite.y + FOOT * bite.size }, z);
  }
  private dish(id: ThingId, dish: Dish, frame: PickyFrame, t: number) {
    const { calm } = this;
    const { mesh, from, to, n } = dish;
    if (dish.gone) {
      const away = calm ? null : awayAt(to, n, t - dish.at, CLEARS);
      this.show(mesh, away, Z.fly);
      if (away) return;
      mesh.removeFromParent();
      this.dishes.delete(id);
      return;
    }
    if (dish.fresh) {
      const s = calm ? 1 : clamp01((t - dish.at) / 0.4);
      if (s >= 1) dish.fresh = false;
      this.show(mesh, { ...to, size: easeOutBack(s), turn: 0 }, Z.thing);
      return;
    }
    const s = calm ? 1 : clamp01((t - dish.at) / 0.6);
    const hop = Math.sin(s * Math.PI);
    const spot = {
      x: from.x + (to.x - from.x) * smooth(s),
      y: from.y + (to.y - from.y) * smooth(s) - hop * 0.7,
    };
    const chosen = frame.chosen === frame.table.indexOf(id) && frame.mood === 'play';
    const wiggle = chosen && !calm ? Math.sin(t * 6) * 0.08 : 0;
    this.show(mesh, { ...spot, size: chosen ? 1.12 : 1, turn: wiggle }, s < 1 ? Z.fly : Z.thing);
  }
  private served({ meal }: PickyFrame, at: PickyLayout, t: number) {
    if (!meal) {
      for (const bite of this.bites) bite.visible = false;
      return;
    }
    // Without motion it is simply gone, and the faces and the desk say how it was.
    const since = this.calm ? 99 : t - this.mealAt;
    this.bites.forEach((bite, n) => this.show(bite, biteAt(meal, at, n, since), Z.fly));
    if (this.burst || since < FLY || this.calm) return;
    this.burst = true;
    this.guests.forEach(({ look }, n) => {
      if (eats(meal.who, n) && eats(meal.to, n)) this.crumbs(mouthOf(at, n), LOOKS[look]!.belly);
    });
  }

  private guest(n: number, frame: PickyFrame, at: PickyLayout, dt: number, t: number) {
    const { calm, guests } = this;
    const guest = guests[n]!;
    const { model, since } = guest;
    const spot = at.guests[n];
    if (!spot) return;
    const { root, hands } = model;
    const { meal, mood, asked } = frame;
    const age = this.calm ? Math.max(FLY + 0.3, t - this.mealAt) : t - this.mealAt;
    const face = meal ? faceAt(meal, n, age) : null;
    const party = mood === 'party';
    const glad = party || (mood === 'glad' && (asked === null || asked === n));
    if (glad) model.shows('glad', 'chew');
    else if (face) model.shows(face.gaze, face.mouth);
    // The time is up, and it is too hungry to wait any longer.
    else if (t - this.bellAt < GROWLS) model.shows('open', 'open');
    else {
      const beat = (t * 0.23 + n * 0.37) % 1;
      model.shows(beat > 0.965 && !calm ? 'shut' : 'open', 'smile');
    }
    // It looks at what is being chosen, or at the other one while that one eats.
    const look = frame.chosen ?? frame.cursor ?? (meal && age < FLY ? meal.place : null);
    const goal = look === null ? null : at.places[look];
    const wander = calm ? 0 : Math.sin(t * 0.6 + n * 2);
    model.looksAt(
      goal ? Math.max(-1, Math.min(1, (goal.x - spot.x) / 2)) : wander * 0.7,
      goal ? 1 : 0.3,
    );
    model.chews(face?.chews && !calm ? Math.max(0, Math.sin(t * 22)) * face.chews : 0);
    const comes = calm ? 1 : easeOutBack(clamp01((t - since) / 0.6));
    const breath = calm ? 0 : Math.sin(t * 1.9 + n * 1.3) * 0.012;
    const { hunger } = this;
    // The tummy rumbles; near the end steam comes out of the ears, and at the end a lot.
    const rumble = hunger.rumble * (n % 2 ? -1 : 1);
    if (hunger.begins && hunger.near > 0.6) this.steam(spot, 2);
    if (!calm && this.bellAt !== NEVER && t - this.bellAt < dt) this.steam(spot, 7);
    const hop = glad && !calm ? Math.abs(Math.sin(t * 5.4 + n * 0.9)) * 0.2 : 0;
    const munch = face?.chews && !calm ? Math.sin(t * 22) * 0.02 * face.chews : 0;
    guest.turn = calm ? turnOf(frame, n) : approach(guest.turn, turnOf(frame, n), 9, dt);
    const size = spot.size * guest.turn;
    hands.scale.setScalar(size);
    root.scale.set(size * (1 - breath + rumble), size * (1 + breath - munch - rumble), size);
    this.put(root, { x: spot.x, y: spot.y + (1 - comes) * 2.4 * size - hop * size }, Z.guest);
    const lean = face?.shakes && !calm ? Math.sin(t * 24) * 0.09 * face.shakes : 0;
    const sways = party && !calm ? Math.sin(t * 2.7 + n) * 0.08 : 0;
    root.rotation.z = calm ? 0 : approach(root.rotation.z, lean + sways, 18, dt);
    // The hands stay on the table and drum on it when it is hungry.
    const drums = Math.abs(rumble) * 1.6;
    hands.visible = comes > 0.55;
    this.put(hands, { x: spot.x, y: spot.y - drums - hop * size * 0.5 }, 0.02);
  }

  private steam({ x, y, size }: Spot & { readonly size: number }, puffs: number) {
    const spec = this.spray.spec.reset();
    spec.shape = ParticleShape.Smoke;
    spec.cover = 0.75;
    spec.alpha = 0.8;
    spec.life = 0.9;
    spec.size = 0.26 * size;
    spec.grow = 1;
    spec.color.set('#ffffff');
    for (const side of [-1, 1])
      for (let n = 0; n < puffs; n++) {
        const off = Math.random();
        spec.delay = n * 0.07;
        this.spray.emit(x + side * 0.72 * size, -y + 1.5 * size, Z.guest + 0.2, side * (0.7 + off), 0.5 + off * 0.5, 0); // prettier-ignore
      }
  }
  private crumbs({ x, y }: Spot, color: string) {
    const spec = this.spray.spec.reset();
    spec.shape = ParticleShape.Crumb;
    spec.cover = 1;
    spec.life = 0.8;
    spec.size = 0.17;
    spec.fall = 3;
    spec.color.set(color);
    for (let n = 0; n < 12; n++) {
      const a = (n / 12) * Math.PI * 2;
      this.spray.emit(x, -y, 0.6, Math.cos(a) * 1.5, Math.sin(a) * 1.2 + 0.8, 0);
    }
  }
  private party({ mood }: PickyFrame, at: PickyLayout, t: number) {
    if (mood !== 'party' || this.calm || t < this.nextBits) return;
    this.nextBits = t + 0.05;
    const wide = this.width / at.cell;
    const spec = this.spray.spec.reset();
    spec.shape = ParticleShape.Crumb;
    spec.cover = 1;
    spec.life = 3.2;
    spec.size = 0.16;
    spec.fall = 0.9;
    spec.drag = 0.6;
    spec.curl = 0.8;
    spec.curlRate = 1.3;
    spec.color.set(CONFETTI[Math.floor(Math.random() * CONFETTI.length)]!);
    const x = -at.cx / at.cell + Math.random() * wide;
    this.spray.emit(x, at.cy / at.cell + 0.4, 1.4, (Math.random() - 0.5) * 0.5, -0.8, 0);
  }

  override dispose() {
    super.dispose();
    this.spray.dispose();
    this.hunger.dispose();
    for (const material of Object.values(this.materials)) material.dispose();
    this.kit.dispose();
  }
}
const keyOf = ({ frame, timed }: PickyState) => Object.values(needsOf(frame, timed)).join();
