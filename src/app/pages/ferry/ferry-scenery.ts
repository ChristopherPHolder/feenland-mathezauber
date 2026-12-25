import {
  BoxGeometry,
  Color,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  Vector3,
} from 'three';
import { seeded } from '../../core/random';
import { approach, clamp01, easeOutBack, smooth } from '../../shared/three/motion';
import { ParticleShape, type ParticleSystem } from '../../shared/three/particles';
import type { Kit } from '../../shared/three/toy-kit';
import type { Harbour } from './ferry-frame';
import { ferrySize, ground, type Layout, type Point } from './ferry-layout';
import { lanternFits, QUAY_THINGS, spotsOnQuay } from './ferry-quay';
import { makeDrift, makeFir, makeIce, makeIgloo } from './ferry-models';
import {
  FLOES,
  HOUSE_PAINT,
  makeBollard,
  makeCargo,
  makeFloe,
  makeHole,
  makeHouse,
  makeLantern,
  makeSeal,
  makeSledge,
  makeSnowman,
  snowTexture,
} from './ferry-props';

/** What stands on the quay, in the order of `QUAY_THINGS`. */
const THINGS = { snowman: makeSnowman, cargo: makeCargo, sledge: makeSledge, hole: makeHole };
/** How many floes drift about, and how many seconds pass until the seal looks out again. */
const DRIFTING = 11;
const SEAL_EVERY = 11;
const SEAL_STAYS = 4.5;
const PLANKS = ['#c79060', '#b97f50', '#d3a071', '#c08859'] as const;

/** A boat on the water: its middle and half its size, in units of the world. */
export interface Afloat {
  readonly x: number;
  readonly z: number;
  readonly across: number;
  readonly deep: number;
}
interface Floe {
  readonly mesh: Mesh;
  x: number;
  z: number;
  size: number;
  /** How far a boat has pushed it. */
  pushX: number;
  pushZ: number;
  shown: number;
}
interface Standing {
  readonly mesh: Mesh;
  size: number;
  goal: number;
  shown: number;
}

/**
 * Everything round the ferries and the crowd: the quay with its jetty, the village on the far
 * shore, and what drifts on the water. Things on the quay stand only where no penguin does, and
 * the floes make way for a ferry.
 */
export class Scenery extends Group {
  /** Doors and lanterns, that shine at night. */
  readonly lights: Vector3[] = [];
  private readonly land = new Group();
  private readonly water = new Group();
  private readonly snow = snowTexture();
  private readonly foam = new MeshBasicMaterial({ color: '#f2fbff' });
  private readonly shallow = new MeshStandardMaterial({ color: '#8edbee', roughness: 0.5 });
  private readonly print = new MeshStandardMaterial({ color: '#b9d3e8', roughness: 1 });
  private readonly floes: Floe[];
  private readonly standing: Standing[];
  private readonly seal: Mesh;
  private readonly board: BoxGeometry;
  private readonly dummy = new Object3D();
  private readonly paper = new Color('#ffffff');
  private sealSpots: Vector3[] = [];
  private sealAt = 0;
  private sealSize = 0;
  private dived = true;

  constructor(private readonly kit: Kit) {
    super();
    this.board = kit.shape('board', () => new BoxGeometry(1, 1, 1)) as BoxGeometry;
    this.floes = Array.from({ length: DRIFTING }, (_, n) => {
      const mesh = makeFloe(kit, n % FLOES);
      mesh.receiveShadow = true;
      mesh.rotation.y = n * 1.7;
      this.water.add(mesh);
      return { mesh, x: 0, z: 0, size: 0, pushX: 0, pushZ: 0, shown: 0 };
    });
    this.standing = QUAY_THINGS.map(({ name }) => {
      const mesh = THINGS[name](kit);
      mesh.castShadow = mesh.receiveShadow = true;
      return { mesh, size: 0, goal: 0, shown: 0 };
    });
    this.seal = makeSeal(kit);
    this.seal.visible = false;
    this.add(this.land, this.water, this.seal, ...this.standing.map(({ mesh }) => mesh));
  }

  /** Lays the harbour out for this box. `ashore` penguins stand on the quay, below the sign. */
  build(at: Layout, { ashore, berths }: Harbour, settled: boolean) {
    this.clearLand();
    const { land } = this;
    const { width, height, quay, wide, shore } = at;
    const unit = Math.min(width, height) / 100;
    const point = (x: number, y: number): Vector3 => {
      const spot = ground(at, { x, y } satisfies Point);
      return new Vector3(spot.x, 0, spot.z);
    };
    const wavy = (n: number) => (Math.sin(n * 0.9) + Math.sin(n * 1.7 + 1)) * unit * 0.9;

    // ---- The two pieces of ice, each with shallow water and foam round it ----
    const quayRim = (grow: number): Vector3[] => {
      const rim: Vector3[] = [];
      if (wide) {
        const step = (height - quay.y + 24 * unit) / 42;
        const top = quay.y - 10 * unit - grow;
        for (let n = 0; n <= 78; n++)
          rim.push(point(quay.width + wavy(n / 2) * (1 + grow * 0.03) + grow, top + step * n));
        rim.push(point(-width * 0.4, top + step * 78), point(-width * 0.4, top));
      } else {
        for (let n = 0; n <= 48; n++)
          rim.push(point(-width * 0.06 + (width * 1.12 * n) / 48, quay.y + wavy(n / 2) - grow));
        rim.push(point(width * 1.3, height * 2.4), point(-width * 0.3, height * 2.4));
      }
      return rim;
    };
    const farRim = (grow: number): Vector3[] => {
      const rim: Vector3[] = [];
      for (let n = 0; n <= 102; n++)
        rim.push(
          point(-width * 0.1 + (width * 1.2 * n) / 48, shore + wavy(n / 2 + 5) * 0.7 + grow * 0.7),
        );
      rim.push(point(width * 2.5, -height * 0.9), point(-width * 0.4, -height * 0.9));
      return rim;
    };
    for (const rim of [quayRim, farRim]) {
      land.add(makeIce(rim(0), 0.6, this.snow));
      const shallow = makeIce(rim(4.2 * unit), 0.02);
      const foam = makeIce(rim(1.5 * unit), 0.02);
      for (const [mesh, material, lift] of [
        [shallow, this.shallow, 0.012],
        [foam, this.foam, 0.024],
      ] as const) {
        for (const old of mesh.material as MeshStandardMaterial[]) old.dispose();
        mesh.material = material;
        mesh.userData['laid'] = true;
        mesh.userData['lift'] = lift;
        this.water.add(mesh);
      }
    }

    // ---- The village: a wood, wooden houses and igloos ----
    const homes = Math.max(3, Math.min(7, Math.round(width / (shore * 2.6))));
    const houses: Place[][] = HOUSE_PAINT.map(() => []);
    const igloos: Place[] = [];
    const taken: { x: number; y: number; r: number }[] = [];
    const place = (x: number, y: number, size: number, turn = 0): Place => {
      const spot = ground(at, { x, y });
      return { x: spot.x, z: spot.z, size: size * spot.unit, turn };
    };
    const put = (n: number, x: number, y: number) => {
      const turn = (0.5 - Math.min(1, Math.max(0, x / width))) * 0.6;
      const wood = n % 3 !== 1;
      const spot = place(x, y, shore * (wood ? 0.42 : 0.4), turn);
      (wood ? houses[Math.floor(n / 3 + n) % HOUSE_PAINT.length]! : igloos).push(spot);
      taken.push({ x, y, r: shore * 0.85 });
      this.lights.push(new Vector3(spot.x, spot.size * 0.4, spot.z + spot.size * 1.2));
    };
    // Beside the box, behind the controls of a wide screen, the village goes on.
    for (let n = 0; n < (wide ? homes * 2 : homes); n++) {
      const x = width * ((n + 0.5) / homes) + (n % 2 ? 0.08 : -0.06) * shore;
      // The sign with the number stands on this shore.
      if (!wide || x > at.sign.x * 2 + shore * 0.3) put(n, x, shore * (n % 2 ? 0.86 : 0.72));
      put(n + 5, x + (width / homes) * 0.5, -shore * (n % 2 ? 0.75 : 1.1));
    }
    const random = seeded(5);
    const firs: Place[] = [];
    for (let n = 0; n < 220 && firs.length < 46; n++) {
      const x = width * (random() * 1.5 - 0.12);
      const y = shore * (0.72 - random() * 3.2);
      const size = shore * (0.34 + random() * 0.2);
      if (wide && y > 0 && x < at.sign.x * 2 + shore * 0.3) continue;
      if (taken.some((one) => Math.hypot(one.x - x, (one.y - y) * 1.4) < one.r)) continue;
      taken.push({ x, y, r: shore * 0.42 });
      firs.push(place(x, y, size, random() * 6));
    }
    this.plant(makeFir(this.kit), firs);
    this.plant(makeIgloo(this.kit), igloos);
    houses.forEach((spots, paint) => this.plant(makeHouse(this.kit, paint), spots));

    // ---- The jetty along the edge, and what stands on it ----
    const board = Math.max(6, unit * 2.4);
    const deep = unit * (wide ? 7.5 : 6);
    const long = wide ? height - quay.y + 20 * unit : width * 1.1;
    const from = wide ? quay.y - 4 * unit : -width * 0.05;
    const boards = Math.ceil(long / board);
    const planks = new Group();
    for (let n = 0; n < boards; n++) {
      const along = from + board * (n + 0.5);
      const off = ((n * 7) % 3) * 0.25 * unit;
      const [a, b] = wide
        ? [point(quay.width - deep + off, along), point(quay.width + 1.4 * unit - off, along)]
        : [point(along, quay.y - 1.4 * unit + off), point(along, quay.y + deep - off)];
      const plank = new Mesh(this.board, this.kit.mat(PLANKS[(n * 3) % PLANKS.length]!));
      const { unit: per } = ground(at, wide ? { x: 0, y: along } : { x: along, y: quay.y });
      const length = a.distanceTo(b);
      if (wide) plank.scale.set(length, 0.03, board * 1.22 * per);
      else plank.scale.set(board * 0.9 * per, 0.03, length);
      plank.position.set((a.x + b.x) / 2, 0.005, (a.z + b.z) / 2);
      planks.add(plank);
    }
    const jetty = this.kit.bake(`jetty ${width} ${height} ${wide}`, () => planks);
    jetty.receiveShadow = true;
    land.add(jetty);
    const posts: Place[] = [];
    const lanterns: Place[] = [];
    const every = Math.max(48, 15 * unit);
    for (let n = 0; n * every < long; n++) {
      const along = from + (n + 0.8) * every;
      const [x, y] = wide ? [quay.width, along] : [along, quay.y];
      if (n % 3 === (wide ? 2 : 0) && lanternFits(at, x, y, { ashore, berths })) {
        const spot = place(x, y, unit * 4.6);
        lanterns.push(spot);
        this.lights.push(new Vector3(spot.x, spot.size * 1.69, spot.z));
      } else posts.push(place(x, y, unit * 3.6));
    }
    this.plant(makeBollard(this.kit), posts);
    this.plant(makeLantern(this.kit), lanterns);

    // ---- The quay: footprints from the village path, drifts, and their things ----
    const prints: Place[] = [];
    const walks = wide
      ? [
          [-0.05, 0.55, 0.5, 0.42],
          [0.1, 1.1, 0.75, 0.72],
        ]
      : [
          [0.2, 1.1, 0.45, 0.4],
          [1.02, 0.85, 0.6, 0.45],
        ];
    for (const [x0, y0, x1, y1] of walks as [number, number, number, number][]) {
      const steps = Math.round(
        Math.hypot((x1 - x0) * quay.width, (y1 - y0) * quay.height) / (2.7 * unit),
      );
      for (let n = 0; n < steps; n++) {
        const k = n / steps;
        const x = quay.x + quay.width * (x0 + (x1 - x0) * k + Math.sin(k * 5) * 0.03);
        const y = quay.y + quay.height * (y0 + (y1 - y0) * k + Math.cos(k * 4) * 0.02);
        prints.push(place(x + (n % 2 ? 1 : -1) * unit * 0.6, y + (n % 2) * unit, unit * 0.62));
      }
    }
    this.stamp(prints);
    const drifts: Place[] = [
      place(quay.x + quay.width * 0.01, height * 1.0, 8 * unit),
      place(
        wide ? quay.width * 0.5 : width * 0.97,
        height * (wide ? 1.03 : 1.0),
        7 * unit,
        Math.PI,
      ),
    ];
    if (!wide) drifts.push(place(width * 0.03, quay.y + quay.height * 0.3, 5 * unit));
    this.plant(makeDrift(this.kit), drifts);

    spotsOnQuay(at, ashore).forEach((spot, n) => {
      const one = this.standing[n]!;
      one.goal = spot ? 1 : 0;
      if (spot) {
        const { x, z, size } = place(spot.x, spot.y, QUAY_THINGS[n]!.size * unit);
        one.mesh.position.set(x, 0, z);
        one.size = size;
      }
      if (settled) one.shown = one.goal;
    });

    // ---- On the water ----
    const sea = seeded(9);
    const room = wide
      ? { x: quay.width + 8 * unit, y: shore + 6 * unit, w: width * 0.9, h: height * 1.05 - shore }
      : { x: 0, y: shore + 4 * unit, w: width, h: quay.y - shore - 8 * unit };
    this.floes.forEach((floe, n) => {
      const col = n % 4;
      const row = Math.floor(n / 4);
      const spot = place(
        room.x + (room.w * (col + 0.2 + sea() * 0.6)) / 4,
        room.y + (room.h * (row + 0.15 + sea() * 0.7)) / 3,
        unit * (2.8 + sea() * sea() * 6),
      );
      Object.assign(floe, { x: spot.x, z: spot.z, size: spot.size, pushX: 0, pushZ: 0, shown: 0 });
    });
    this.sealSize = place(width / 2, height / 2, unit * 6.4).size;
    this.sealSpots = Array.from({ length: 24 }, (_, n) =>
      point(
        room.x + room.w * (0.1 + 0.8 * ((n * 0.37) % 1)),
        room.y + room.h * (0.1 + sea() * 0.75),
      ),
    ).filter(({ x, z }) =>
      this.floes.every((one) => Math.hypot(one.x - x, one.z - z) > one.size + this.sealSize),
    );
  }

  update(
    dt: number,
    t: number,
    sea: {
      readonly y: number;
      readonly shown: boolean;
      readonly ebb: number;
      readonly bed: number;
    },
    boats: readonly Afloat[],
    calm: boolean,
    fx: ParticleSystem,
  ) {
    for (const child of this.water.children)
      if (child.userData['laid']) {
        child.position.y = sea.y + (child.userData['lift'] as number);
        child.visible = sea.shown;
      }
    for (const one of this.standing) {
      one.shown = calm ? one.goal : approach(one.shown, one.goal, 8, dt);
      one.mesh.visible = one.shown > 0.02;
      one.mesh.scale.setScalar(Math.max(0.001, one.size * one.shown));
    }
    const low = Math.max(sea.bed, sea.y);
    for (const [n, floe] of this.floes.entries()) this.drift(floe, n, dt, t, low, boats, calm);
    this.look(t, sea.y, sea.ebb < 0.5 && !calm, boats, fx);
  }

  /** A floe is pushed out of the way of a ferry; where there is no room left it goes under. */
  private drift(
    floe: Floe,
    n: number,
    dt: number,
    t: number,
    y: number,
    boats: readonly Afloat[],
    calm: boolean,
  ) {
    const { mesh, size } = floe;
    let pushX = 0;
    let pushZ = 0;
    let hidden = false;
    for (const boat of boats) {
      const across = boat.across + size;
      const deep = boat.deep + size;
      const dx = floe.x - boat.x;
      const dz = floe.z - boat.z;
      const inside = 1 - Math.hypot(dx / across, dz / deep);
      if (inside <= 0) continue;
      pushX += Math.sign(dx || 1) * inside * across * 0.35;
      pushZ += Math.sign(dz || 1) * inside * deep * 1.05;
    }
    const x = floe.x + pushX;
    const z = floe.z + pushZ;
    for (const boat of boats)
      if (
        Math.abs(x - boat.x) < boat.across + size * 0.75 &&
        Math.abs(z - boat.z) < boat.deep + size * 0.75
      )
        hidden = true;
    const speed = calm ? 1e3 : 4;
    floe.pushX = calm ? pushX : approach(floe.pushX, pushX, speed, dt);
    floe.pushZ = calm ? pushZ : approach(floe.pushZ, pushZ, speed, dt);
    floe.shown = calm ? +!hidden : approach(floe.shown, +!hidden, hidden ? 9 : 2, dt);
    mesh.visible = floe.shown > 0.02;
    const swell = calm ? 0 : Math.sin(t * 1.2 + n * 1.9);
    mesh.position.set(
      floe.x + floe.pushX + (calm ? 0 : Math.sin(t * 0.17 + n * 2.3) * 0.12),
      y + swell * 0.02 - (1 - floe.shown) * 0.12,
      floe.z + floe.pushZ,
    );
    mesh.rotation.z = swell * 0.03;
    mesh.rotation.y = n * 1.7 + (calm ? 0 : Math.sin(t * 0.13 + n) * 0.3);
    mesh.scale.setScalar(Math.max(0.001, size * (0.55 + 0.45 * floe.shown) * +mesh.visible));
  }

  /** Every now and then the seal looks out of the water, where no ferry is. */
  private look(t: number, y: number, awake: boolean, boats: readonly Afloat[], fx: ParticleSystem) {
    const { seal, sealSize: s } = this;
    const turn = Math.floor(t / SEAL_EVERY);
    const since = t - turn * SEAL_EVERY - 2;
    const spot = this.sealSpots[(turn * 3) % this.sealSpots.length];
    const free =
      spot &&
      boats.every(
        (boat) =>
          Math.abs(spot.x - boat.x) > boat.across + s * 1.2 ||
          Math.abs(spot.z - boat.z) > boat.deep + s * 1.2,
      );
    if (!awake || !free || since < 0 || since > SEAL_STAYS) {
      if (!this.dived && spot && awake) this.splash(fx, seal.position, y, s);
      this.dived = true;
      seal.visible = false;
      return;
    }
    if (this.dived) {
      this.dived = false;
      this.sealAt = t;
      this.splash(fx, spot, y, s);
    }
    const up = easeOutBack(clamp01((t - this.sealAt) / 0.6));
    const down = smooth((since - SEAL_STAYS + 0.5) / 0.5);
    seal.visible = true;
    seal.position.set(
      spot.x,
      y - s * (1.15 - 0.95 * up + 1.1 * down) + Math.sin(t * 2) * 0.02,
      spot.z,
    );
    seal.scale.setScalar(s);
    // It looks to the left, to the right, and back.
    seal.rotation.y = Math.sin(clamp01((since - 0.8) / 2.6) * Math.PI * 2) * 0.7;
  }
  private splash(fx: ParticleSystem, { x, z }: Vector3, y: number, s: number) {
    const spec = fx.spec.reset();
    spec.shape = ParticleShape.Disc;
    spec.life = 0.6;
    spec.size = 0.3 * s;
    spec.cover = 0.9;
    spec.color.copy(this.paper);
    for (let n = 0; n < 7; n++) {
      const angle = (n / 7) * Math.PI * 2;
      fx.emit(
        x + Math.cos(angle) * 0.5 * s,
        y + 0.03,
        z + Math.sin(angle) * 0.5 * s,
        Math.cos(angle) * 1.1 * s,
        0.9 * s,
        Math.sin(angle) * 1.1 * s,
      );
    }
  }

  /** The same thing in many places, in one draw. */
  private plant(mesh: Mesh, places: readonly Place[]) {
    if (!places.length) return;
    const many = new InstancedMesh(mesh.geometry, this.kit.painted, places.length);
    const { dummy } = this;
    places.forEach(({ x, z, size, turn }, n) => {
      dummy.position.set(x, 0, z);
      dummy.rotation.set(0, turn, 0);
      dummy.scale.setScalar(size);
      dummy.updateMatrix();
      many.setMatrixAt(n, dummy.matrix);
    });
    many.castShadow = many.receiveShadow = true;
    many.frustumCulled = false;
    this.land.add(many);
  }
  private stamp(places: readonly Place[]) {
    const many = new InstancedMesh(this.kit.disc, this.print, places.length);
    const { dummy } = this;
    places.forEach(({ x, z, size }, n) => {
      dummy.position.set(x, 0.012, z);
      dummy.rotation.set(-Math.PI / 2, 0, 0);
      dummy.scale.set(size * 0.75, size * 1.1, 1);
      dummy.updateMatrix();
      many.setMatrixAt(n, dummy.matrix);
    });
    many.receiveShadow = true;
    many.frustumCulled = false;
    this.land.add(many);
  }

  private clearLand() {
    this.lights.length = 0;
    const laid = this.water.children.filter((child) => child.userData['laid']) as Mesh[];
    for (const child of [...this.land.children, ...laid]) {
      if (child instanceof InstancedMesh) child.dispose();
      else if (child instanceof Mesh && Array.isArray(child.material)) {
        child.geometry.dispose();
        for (const material of child.material as MeshStandardMaterial[]) material.dispose();
      } else if (laid.includes(child as Mesh)) (child as Mesh).geometry.dispose();
    }
    this.water.remove(...laid);
    this.land.clear();
  }

  override dispose() {
    this.clearLand();
    this.snow.dispose();
    for (const material of [this.foam, this.shallow, this.print]) material.dispose();
  }
}

interface Place {
  readonly x: number;
  readonly z: number;
  readonly size: number;
  readonly turn: number;
}

/** Half of a ferry with this many seats, for `Afloat`. */
export const halfOf = (seats: number, s: number): Pick<Afloat, 'across' | 'deep'> => {
  const { width, height } = ferrySize(seats || 10);
  return { across: (width / 2) * s, deep: (height / 2) * 1.3 * s };
};
