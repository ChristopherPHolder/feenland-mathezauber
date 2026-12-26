import {
  Group,
  HemisphereLight,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  RingGeometry,
  Vector3,
} from 'three';
import { seeded } from '../../core/random';
import { made } from '../../shared/bits/bits-solid';
import { aimFarCamera } from '../../shared/three/far-camera';
import { clamp01, easeOutBack, EventCounter, smooth } from '../../shared/three/motion';
import { ParticleShape, ParticleSystem } from '../../shared/three/particles';
import type { Spread } from '../../shared/three/spread';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { followGone } from '../../shared/three/time-gone';
import { Kit } from '../../shared/three/toy-kit';
import { FarmDusk } from './farm-dusk';
import { sleepyAt } from './farm-evening';
import { DUSK, type FarmFrame, FULL, NIGHT, WALK } from './farm-frame';
import {
  CELL,
  DISTANCE,
  goodAt,
  type Layout,
  layoutFor,
  PITCH,
  shapeOf,
  slotAt,
  type Spot,
  standsAt,
} from './farm-layout';
import { LOOK, OWN } from './farm-look';
import { BEAST_SIZE, beastBits, foxBits, goodBits, pigBits } from './farm-pictures';
import {
  buildBarn,
  buildFence,
  buildScenery,
  buildStraw,
  buildTray,
  buildTruck,
  buildWish,
  LOW,
  POND,
  SCENERY,
} from './farm-props';
import { type Beast, GIVES, GOODS, GROWS } from './farm-rules';

export interface FarmState {
  readonly frame: FarmFrame;
  readonly timed: boolean;
}

const NEVER = -100;
/** They look up a little, so everybody can see their faces. */
const LEAN = -0.42;
const MOST = 60;
/** How big an egg is in its tray. */
const ITEM = 0.29;
const FLY = 0.75;
const TRUCKS = ['#3f9a6a', '#d9594c', '#4a7fc4'];

interface Animal {
  readonly group: Group;
  readonly figure: Mesh;
  readonly beast: Beast;
  readonly from: Spot;
  readonly to: Spot;
  readonly size: number;
  readonly since: number;
  /** It has just grown: it was smaller until now. */
  readonly grownAt: number;
}
/** An egg in its tray, on its way there, or on its way out. */
interface Item {
  readonly from: Spot;
  readonly at: number;
  to: Spot & { readonly y: number };
  goneAt: number;
  gone: Spot | null;
}
interface Truck {
  readonly group: Group;
  readonly load: Group;
  comesAt: number;
  leavesAt: number;
  here: boolean;
}

/** The farm on a sunny day, seen from above. */
export class FarmWorld extends Stage implements StateWorld<FarmState> {
  private readonly kit = new Kit();
  private readonly land = new Group();
  private readonly farm = new Group();
  private readonly day = new HemisphereLight('#eaf7ff', '#7fae58', 1.35);
  private readonly evening = new FarmDusk(this.kit);
  private readonly fx = new ParticleSystem({ capacity: 320 });
  private readonly herds: Animal[][] = [[], []];
  /** Swapped for another animal, and on their way out. */
  private goers: { readonly one: Animal; readonly at: number }[] = [];
  private readonly items: Item[][] = [[], [], []];
  private leaving: { readonly good: number; readonly item: Item }[] = [];
  private readonly piles: readonly InstancedMesh[];
  private readonly wishes: InstancedMesh;
  private readonly gold = new MeshStandardMaterial({ color: LOOK.wish, emissive: LOOK.wish, emissiveIntensity: 0.6 }); // prettier-ignore
  private readonly shade = new MeshBasicMaterial({ color: '#17300f', transparent: true, opacity: 0.16, depthWrite: false }); // prettier-ignore
  private farmers: { readonly figure: Mesh; readonly spot: Spot }[] = [];
  private trucks: Truck[] = [];
  private at!: Layout;
  private state?: FarmState;
  private sized = false;
  private shape = '';
  private number = -1;
  private bornAt = NEVER;
  private places = 0;
  private readonly nights = new EventCounter();
  private nightAt = NEVER;
  private leaves = 0;
  private readonly noes = new EventCounter();
  private noAt = NEVER;
  private dark = 0;
  private dusk = 0;
  private nextBits = 0;

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { background: LOOK.grass, toneMapping: 'neutral', shadows: true, shadowSoftness: 3 }); // prettier-ignore
    const { scene, sun, fill, kit } = this;
    sun.position.set(-7, 14, 7);
    Object.assign(sun.shadow.camera, { near: 1, far: 60 });
    sun.shadow.bias = -0.0015;
    sun.shadow.mapSize.set(2048, 2048);
    fill.intensity = 0.35;
    this.piles = GOODS.map((good) => {
      const { geometry, material } = made(kit, good, () => goodBits(good));
      const pile = new InstancedMesh(geometry, material, MOST);
      pile.castShadow = true;
      pile.frustumCulled = false;
      pile.count = 0;
      return pile;
    });
    this.wishes = new InstancedMesh(kit.shape('wish', buildWish), this.gold, MOST);
    this.wishes.frustumCulled = false;
    this.wishes.count = 0;
    scene.add(
      this.day,
      this.land,
      this.evening.root,
      this.farm,
      this.wishes,
      ...this.piles,
      this.fx,
    );
  }

  override spread(around: Spread) {
    super.spread(around);
    if (this.state) this.setState(this.state);
  }
  protected override layout() {
    this.sized = true;
    if (!this.state) return;
    this.shape = '';
    this.setState(this.state);
  }
  setState(state: FarmState) {
    this.state = state;
    if (!this.sized) return;
    const { frame, timed } = state;
    const shape = [this.width, this.height, timed, JSON.stringify(shapeOf(frame)), ...Object.values(this.around)].join(' '); // prettier-ignore
    const moved = shape !== this.shape;
    if (moved) {
      this.shape = shape;
      this.furnish(frame, timed);
    }
    const fresh = frame.number !== this.number;
    const { places } = frame.farms[0]!;
    if (!fresh && !this.calm && places > this.places) this.sweep(this.places, places);
    this.places = places;
    const still = fresh || moved || this.calm;
    if (fresh) {
      this.number = frame.number;
      this.bornAt = this.elapsed;
      this.leaves = frame.leaves?.n ?? 0;
    }
    if (this.nights.take(frame.nights) && !fresh) this.nightAt = this.elapsed;
    if (fresh) this.nightAt = NEVER;
    if (this.noes.take(frame.noes)) this.noAt = this.elapsed;
    this.meet(frame, still);
    this.drive(frame, still, fresh);
    this.stack(frame, still);
  }

  // ---- The land ------------------------------------------------------------------------------------------

  private furnish(frame: FarmFrame, timed: boolean) {
    const { kit, land, width, height } = this;
    this.at = layoutFor(width, height, shapeOf(frame), { timed });
    const { scale, cy, yards, road, trays, front } = this.at;
    aimFarCamera(this.camera, this.at, { pitch: PITCH, distance: DISTANCE });
    // What can be seen, behind the bars and the desk as well.
    const { top, right, bottom, left } = this.around;
    const [west, east] = [left, right].map((more) => (width / 2 + more) / scale + 0.8) as [number, number]; // prettier-ignore
    const back = (cy + top) / scale / Math.sin(PITCH) + 1.4;
    const near = (height - cy + bottom) / scale / Math.sin(PITCH) + 0.4;
    const side = Math.max(west, east, back, near) + 1.5;
    Object.assign(this.sun.shadow.camera, { left: -side, right: side, top: side, bottom: -side });
    this.sun.shadow.camera.updateProjectionMatrix();
    land.clear();
    this.evening.place(this.at);
    const put = (mesh: Mesh, x: number, y: number, z: number, turn = 0) => {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.position.set(x, y, z);
      mesh.rotation.y = turn;
      land.add(mesh);
      return mesh;
    };
    const flat = (color: string, w: number, d: number, x: number, y: number, z: number) => {
      const mesh = put(new Mesh(kit.plane, kit.mat(color, { roughness: 1 })), x, y, z);
      mesh.rotation.x = -Math.PI / 2;
      mesh.scale.set(w, d, 1);
      mesh.castShadow = false;
    };
    const reach = side * 2 + 14;
    flat(LOOK.grass, reach, reach, 0, -0.02, 0);
    const random = seeded(7);
    // Lighter and darker stripes, as a mower leaves them.
    for (let x = -Math.ceil(side / 1.8) * 1.8; x < side; x += 3.6) flat(LOOK.grass2, 1.8, reach, x, -0.015, 0); // prettier-ignore
    flat(LOOK.road2, reach, 1.5, 0, 0, road);
    flat(LOOK.road, reach, 1.3, 0, 0.005, road);
    yards.forEach((yard, who) => {
      flat(LOOK.yard, yard.w, yard.d, yard.x, 0.01, yard.z);
      put(kit.bake(`fence ${who} ${yard.w} ${yard.d}`, () => buildFence(kit, yard, OWN[who]!)), yard.x, 0, yard.z); // prettier-ignore
      for (let n = 0; n < frame.farms[who]!.places; n++) {
        const { x, z } = standsAt(yard, n);
        const straw = put(
          kit.bake(`straw ${n % 3}`, () => buildStraw(kit, n % 3)),
          x,
          0.012,
          z,
        );
        straw.scale.setScalar(yard.size);
        straw.castShadow = false;
      }
    });
    for (const { x, z } of trays) put(kit.bake('tray', () => buildTray(kit)), x, 0, z); // prettier-ignore
    // The barns stand beside the farms, where there is room for one.
    const mine = yards[0]!;
    const taken: { x: number; z: number; r: number }[] = [];
    const barn = (who: number, x: number, z: number, size: number) => {
      const mesh = put(kit.bake(`barn ${who}`, () => who ? buildBarn(kit, '#4a7fc4', '#2f5a94') : buildBarn(kit, '#c2513e', '#8f3426')), x, 0, z, x < 0 ? 0.35 : -0.35); // prettier-ignore
      mesh.scale.setScalar(size);
      taken.push({ x, z, r: 1.5 * size });
    };
    const widest = Math.max(...yards.map(({ w }) => w), ...trays.map(({ x }) => Math.abs(x) * 2 + 1.8), yards[1] ? 0 : 4.4); // prettier-ignore
    if (west > widest / 2 + 1.1) barn(0, -widest / 2 - 1.55, mine.z - 0.2, 1);
    if (yards[1] && east > widest / 2 + 0.9) barn(1, widest / 2 + 1.1, yards[1].z, 0.8);
    if (!yards[1] && back + road > 1.6) barn(0, -Math.min(west - 1.4, 1.9), road - 1.75, 0.9);
    const behind = yards[1] ? yards[1].z - yards[1].d / 2 : road - 0.75;
    const step = Math.max(1.25, 88 / scale);
    let ponds = 0;
    for (let x = -Math.ceil(west / step) * step; x <= east + 0.3; x += step)
      for (let z = -back; z <= near + 0.4; z += step) {
        const [px, pz] = [x + (random() - 0.5) * step * 0.5, z + (random() - 0.5) * step * 0.5];
        const look = Math.floor(random() * SCENERY);
        const inside = Math.abs(px) < widest / 2 + 0.5 && pz > behind - 0.5 && pz < front + 0.35;
        const onRoad = Math.abs(pz - road) < 1.15;
        if (inside || onRoad || random() < 0.2) continue;
        if (taken.some((one) => Math.hypot(one.x - px, one.z - pz) < one.r + 0.35)) continue;
        // Nothing tall stands in front of the farm, where it would hide something.
        const low = pz > mine.z && Math.abs(px) < widest / 2 + 0.7;
        const wanted = low ? look % LOW : look;
        // Two ponds are enough.
        const kind = wanted === POND && ponds++ > 1 ? 0 : wanted;
        put(kit.bake(`scenery ${kind}`, () => buildScenery(kit, kind)), px, 0, pz, (random() - 0.5) * 0.8); // prettier-ignore
      }
  }

  // ---- Who is there -----------------------------------------------------------------------------------------

  private meet(frame: FarmFrame, still: boolean) {
    const { kit, at, farm, elapsed } = this;
    if (still) for (const { one } of this.goers.splice(0)) one.group.removeFromParent();
    frame.farms.forEach(({ herd }, who) => {
      const yard = at.yards[who];
      if (!yard) return;
      const old = this.herds[who]!;
      for (const { group } of old.splice(still ? 0 : herd.length)) group.removeFromParent();
      herd.forEach((beast, n) => {
        const before = old[n];
        if (before?.beast === beast) return;
        const grows = !!before && GROWS[before.beast] === beast;
        if (grows) before.group.removeFromParent();
        else if (before) this.goers.push({ one: before, at: elapsed });
        const size = BEAST_SIZE[beast] * yard.size;
        const figure = made(kit, beast, () => beastBits(beast), true);
        figure.scale.setScalar(size);
        figure.rotation.x = LEAN;
        const shadow = new Mesh(kit.shape('dot', () => new RingGeometry(0, 1, 24).rotateX(-Math.PI / 2)), this.shade); // prettier-ignore
        shadow.scale.set(size * 1.7, 1, size * 1.2);
        shadow.position.y = 0.03;
        const group = new Group();
        group.add(figure, shadow);
        farm.add(group);
        const to = standsAt(yard, n);
        const from = grows ? to : { x: yard.x, z: at.road };
        old[n] = { group, figure, beast, from, to, size, since: still || grows ? NEVER : elapsed, grownAt: grows ? elapsed : NEVER }; // prettier-ignore
      });
    });
    for (const herd of this.herds.slice(frame.farms.length)) for (const { group } of herd.splice(0)) group.removeFromParent(); // prettier-ignore
    if (!still && this.farmers.length) return;
    for (const { figure } of this.farmers) figure.removeFromParent();
    this.farmers = at.yards.map((yard, who) => {
      const figure = made(kit, who ? 'fox' : 'pig', who ? foxBits : pigBits, true);
      figure.scale.setScalar(0.24 * yard.size);
      figure.rotation.x = LEAN;
      farm.add(figure);
      return { figure, spot: at.farmers[who]! };
    });
  }
  private drive(frame: FarmFrame, still: boolean, fresh: boolean) {
    const { kit, farm } = this;
    if (still || this.trucks.length !== frame.trucks.length) {
      const before = this.trucks;
      for (const { group } of before) group.removeFromParent();
      this.trucks = frame.trucks.map((order, n) => {
        const comes = !!order && (fresh || before[n]?.here === false);
        const group = new Group();
        const truck = kit.bake(`truck ${n}`, () => buildTruck(kit, TRUCKS[n % 3]!));
        truck.castShadow = true;
        const load = new Group();
        for (let k = 0; k < 3; k++) {
          const crate = new Mesh(kit.shape('crate', () => kit.bake('tray', () => buildTray(kit)).geometry.clone()), kit.painted); // prettier-ignore
          crate.scale.set(0.42, 1.4, 0.5);
          crate.position.set(0.02 + k * 0.32, 0.52, 0);
          load.add(crate);
        }
        group.add(truck, load);
        farm.add(group);
        return { group, load, comesAt: comes ? this.elapsed : NEVER, leavesAt: NEVER, here: !!order }; // prettier-ignore
      });
      this.leaves = frame.leaves?.n ?? 0;
      return;
    }
    const left = frame.leaves && frame.leaves.n !== this.leaves ? frame.leaves : null;
    if (left) this.leaves = left.n;
    frame.trucks.forEach((order, n) => {
      const truck = this.trucks[n]!;
      if (left?.truck === n) Object.assign(truck, { leavesAt: this.elapsed, here: false });
      else if (order && !truck.here) Object.assign(truck, { comesAt: this.elapsed, here: true });
    });
  }

  // ---- Eggs, milk and wool ----------------------------------------------------------------------------------

  private stack(frame: FarmFrame, still: boolean) {
    const { at, elapsed } = this;
    const { goods, herd } = frame.farms[0]!;
    if (still) this.leaving = [];
    goods.forEach((count, good) => {
      const items = this.items[good]!;
      if (still) items.length = 0;
      while (items.length > count) {
        const item = items.pop()!;
        const truck = frame.leaves && at.trucks[frame.leaves.truck];
        const gone = frame.mood === 'full' && truck ? truck : { x: at.yards[0]!.x, z: at.road };
        Object.assign(item, { goneAt: elapsed + items.length * 0.02, gone });
        this.leaving.push({ good, item });
      }
      const givers = herd.flatMap((beast, n) => GIVES[beast][good] ? Array.from({ length: GIVES[beast][good]! }, () => n) : []); // prettier-ignore
      for (let n = items.length, k = 0; n < Math.min(count, MOST); n++, k++) {
        const from = givers.length ? standsAt(at.yards[0]!, givers[k % givers.length]!) : at.yards[0]!; // prettier-ignore
        items.push({ from, at: still ? NEVER : elapsed + k * 0.05, to: goodAt(at, good, n), goneAt: NEVER, gone: null }); // prettier-ignore
      }
    });
  }

  // ---- Every frame ---------------------------------------------------------------------------------------

  protected update(dt: number, t: number) {
    const { state, calm, fx } = this;
    if (!state) return;
    const { frame } = state;
    const night = (t - this.nightAt) / NIGHT;
    const asleep = night >= 0 && night < 1 ? Math.sin(Math.PI * clamp01(night)) ** 0.6 : 0;
    this.dark = calm ? (frame.mood === 'night' ? 0.8 : 0) : asleep;
    this.dusk = followGone(this.dusk, frame.gone, dt, calm, 2.5);
    this.evening.update(this.dusk, this.dark, t, calm, this.sun, this.day);
    this.herds.forEach((herd, who) => herd.forEach((one, n) => this.moveAnimal(one, who, n, frame, t))); // prettier-ignore
    this.goers = this.goers.filter(({ one, at }) => {
      const s = (t - at) / WALK;
      if (s >= 1) one.group.removeFromParent();
      else this.walkOut(one, clamp01(s));
      return s < 1;
    });
    this.moveFarmers(frame, t);
    this.moveTrucks(t);
    this.moveItems(t);
    this.ringWishes(frame, t);
    if (!calm && t > this.nextBits) this.bits(frame, t);
    fx.update(dt);
  }

  private moveAnimal(one: Animal, who: number, n: number, frame: FarmFrame, t: number) {
    const { calm, dark } = this;
    const { group, figure, from, to, size, since, grownAt } = one;
    const s = calm ? 1 : clamp01((t - since) / WALK);
    const born = calm || since !== NEVER ? 1 : easeOutBack(clamp01((t - this.bornAt - n * 0.06) / 0.4)); // prettier-ignore
    const going = s < 1;
    const party = frame.mood === 'party' || (frame.mood === 'full' && frame.glad === who);
    // They come through the gate first, and then go to their place.
    const x = from.x + (to.x - from.x) * smooth(s);
    const z = from.z + (to.z - from.z) * smooth(Math.min(1, s * 1.15));
    const night = t - this.nightAt - DUSK - (n % 6) * 0.03;
    const gives = !calm && night > 0 && night < 0.4 ? Math.sin((night / 0.4) * Math.PI) : 0;
    const hop = calm ? 0 : going ? Math.abs(Math.sin(s * Math.PI * 4)) * 0.2 : party ? Math.abs(Math.sin(t * 6 + n)) * 0.22 : gives * 0.24; // prettier-ignore
    group.position.set(x, hop, z);
    const grows = calm ? 1 : 0.6 + 0.4 * easeOutBack(clamp01((t - grownAt) / 0.5));
    group.scale.setScalar(Math.max(0.001, born * grows));
    const breathe = calm ? 0 : Math.sin(t * (2 - dark) + n * 1.3) * (0.02 + dark * 0.02);
    // In the evening they sit down one after the other, and only breathe.
    const sleepy = going || party ? 0 : sleepyAt(this.dusk, n, this.herds[who]!.length) * (1 - dark); // prettier-ignore
    const low = (dark + sleepy) * 0.16 * (1 - gives);
    figure.scale.set(size * (1 + low * 0.5 - breathe), size * (1 - low + breathe), size);
    figure.rotation.y = calm ? 0 : going ? Math.sign(to.x - from.x || 1) * 0.5 : Math.sin(t * 0.7 + n * 2.1) * 0.24 * (1 - dark) * (1 - sleepy); // prettier-ignore
    figure.rotation.z = going ? Math.sin(t * 15) * 0.07 : sleepy * (n % 2 ? 0.09 : -0.09);
  }
  /** Back to the stall, past the one that comes instead. */
  private walkOut({ group, figure, from, to }: Animal, s: number) {
    group.position.set(to.x + (from.x + 0.5 - to.x) * smooth(s), Math.abs(Math.sin(s * Math.PI * 4)) * 0.2, to.z + (from.z - to.z) * smooth(s)); // prettier-ignore
    group.scale.setScalar(1 - Math.max(0, s - 0.8) * 4);
    figure.rotation.y = Math.PI * 0.8;
  }
  private moveFarmers(frame: FarmFrame, t: number) {
    const { calm } = this;
    this.farmers.forEach(({ figure, spot }, who) => {
      const glad = !calm && (frame.mood === 'party' || frame.mood === 'full') && frame.glad === who;
      const no = who === 0 && t - this.noAt < 0.5 ? Math.sin((t - this.noAt) * 26) * 0.07 : 0;
      figure.position.set(spot.x + no, glad ? Math.abs(Math.sin(t * 6)) * 0.24 : 0, spot.z);
      figure.rotation.y = calm ? 0 : Math.sin(t * 0.9 + who * 2) * 0.2 + (who ? 0.2 : -0.2);
    });
  }
  private moveTrucks(t: number) {
    const { calm, at } = this;
    this.trucks.forEach((truck, n) => {
      const spot = at.trucks[n]!;
      const { group, load } = truck;
      const far = this.width / at.scale + 3;
      const comes = calm ? 1 : clamp01((t - truck.comesAt) / 1.1);
      const goes = calm ? (truck.here ? 0 : 1) : clamp01((t - truck.leavesAt - FULL * 0.42) / 1.3);
      const leaving = !truck.here;
      group.visible = !leaving || goes < 1;
      load.visible = leaving && t - truck.leavesAt > 0.6;
      const shake = calm || (comes >= 1 && !leaving) ? 0 : Math.sin(t * 40) * 0.012;
      group.position.set(spot.x + (1 - (1 - (1 - comes) ** 3)) * far - (leaving ? goes * goes * far * 1.4 : 0), shake, spot.z); // prettier-ignore
    });
  }
  private moveItems(t: number) {
    const { calm } = this;
    const born = calm ? 1 : clamp01((t - this.bornAt - 0.3) / 0.3);
    this.piles.forEach((pile, good) => {
      let k = 0;
      const show = (x: number, y: number, z: number, size: number, turn: number) => {
        if (k >= MOST) return;
        matrix.makeRotationY(turn).scale(scaled.setScalar(Math.max(0.0001, size)));
        pile.setMatrixAt(k++, matrix.setPosition(x, y, z));
      };
      this.items[good]!.forEach(({ from, to, at }, n) => {
        const s = calm ? 1 : clamp01((t - at) / FLY);
        if (s <= 0) return;
        const e = smooth(s);
        const size = ITEM * (0.5 + 0.5 * Math.min(1, s * 2)) * born;
        show(from.x + (to.x - from.x) * e, 0.15 + to.y + Math.sin(s * Math.PI) * 1.1, from.z + (to.z - from.z) * e, size, s < 1 ? s * 6 + n : 0); // prettier-ignore
      });
      for (const { good: kind, item } of this.leaving) {
        if (kind !== good) continue;
        const s = clamp01((t - item.goneAt) / 0.6);
        const [{ to }, gone] = [item, item.gone!];
        show(to.x + (gone.x - to.x) * smooth(s), 0.15 + Math.sin(s * Math.PI) * 1.2 + s * 0.4, to.z + (gone.z - to.z) * smooth(s), ITEM * (1 - Math.max(0, s - 0.7) * 2), s * 5); // prettier-ignore
      }
      pile.count = k;
      pile.instanceMatrix.needsUpdate = true;
    });
    this.leaving = this.leaving.filter(({ item }) => t - item.goneAt < 0.6);
  }
  /** Rings round every place that has to be full for the truck. */
  private ringWishes(frame: FarmFrame, t: number) {
    const { at, wishes, calm } = this;
    const order = frame.trucks.length === 1 && frame.mood !== 'party' ? frame.trucks[0] : null;
    let k = 0;
    if (order)
      for (const tray of at.trays)
        for (let n = 0; n < 10; n++) {
          if (tray.n * 10 + n >= order[tray.good]! || k >= MOST) break;
          const { x, z } = slotAt(tray, n);
          wishes.setMatrixAt(k++, matrix.makeTranslation(x, 0.122, z));
        }
    wishes.count = k;
    wishes.instanceMatrix.needsUpdate = true;
    this.gold.emissiveIntensity = calm ? 0.6 : 0.5 + Math.sin(t * 3) * 0.2;
  }

  /** Dust and stars where the yard has just got bigger. */
  private sweep(from: number, to: number) {
    const { fx, state } = this;
    const at = layoutFor(this.width, this.height, shapeOf(state!.frame), { timed: state!.timed });
    for (let n = from; n < to; n++) {
      const { x, z } = standsAt(at.yards[0]!, n);
      for (let k = 0; k < 12; k++) {
        const spec = fx.spec.reset();
        const turn = (k / 12) * Math.PI * 2;
        spec.shape = ParticleShape.Sparkle;
        spec.life = 0.9;
        spec.size = 0.26;
        spec.grow = -0.5;
        spec.color.set(k % 2 ? '#ffd23e' : '#fff6e2');
        fx.emit(x, 0.25, z, Math.cos(turn) * 1.1, 0.8, Math.sin(turn) * 0.9);
      }
    }
  }

  /** Fireflies at night, seeds in the air by day, and stars when a truck is full. */
  private bits(frame: FarmFrame, t: number) {
    const { fx, at } = this;
    // In the evening the fireflies come out as well.
    const dark = Math.max(this.dark, this.dusk - 0.5);
    const glad = frame.mood === 'full' || frame.mood === 'party';
    this.nextBits = t + (glad ? 0.05 : dark > 0.3 ? 0.06 : 0.35);
    const spec = fx.spec.reset();
    const wide = this.width / at.scale / 2;
    if (glad) {
      const party = frame.mood === 'party';
      const spot = party ? at.yards[frame.glad] ?? at.yards[0]! : (at.trucks[frame.leaves?.truck ?? 0] ?? { x: 0, z: 0 }); // prettier-ignore
      spec.shape = ParticleShape.Sparkle;
      spec.life = 1;
      spec.size = 0.24;
      spec.grow = -0.5;
      spec.color.set(['#ffd23e', '#ff9db0', '#6fd0ff', '#ffffff'][Math.floor(Math.random() * 4)]!);
      const turn = Math.random() * Math.PI * 2;
      const from = Math.random() * (party ? CELL.w * 2.4 : 0.9);
      fx.emit(spot.x + Math.cos(turn) * from, 0.7, spot.z + Math.sin(turn) * from, Math.cos(turn) * 0.7, 1.2, Math.sin(turn) * 0.7); // prettier-ignore
      return;
    }
    const night = dark > 0.3;
    spec.life = night ? 1.2 : 5;
    spec.size = night ? 0.11 : 0.06;
    spec.fadeIn = night ? 0.3 : 1;
    spec.fall = -0.03;
    spec.color.set(night ? '#fff3a0' : '#ffffff');
    fx.emit((Math.random() - 0.5) * wide * 2, 0.4 + Math.random(), (Math.random() - 0.5) * at.front * 2.4, 0.12, 0.06, 0.04); // prettier-ignore
  }

  override dispose() {
    super.dispose();
    this.fx.dispose();
    this.evening.dispose();
    for (const pile of [...this.piles, this.wishes]) pile.dispose();
    this.gold.dispose();
    this.shade.dispose();
    this.kit.dispose();
  }
}
const matrix = new Matrix4();
const scaled = new Vector3();
