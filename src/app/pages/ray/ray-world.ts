import {
  AdditiveBlending,
  BufferGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  NormalBlending,
  type Object3D,
  RingGeometry,
  Shape,
  ShapeGeometry,
} from 'three';
import { seeded } from '../../core/random';
import { made } from '../../shared/bits/bits-solid';
import { line } from '../../shared/bits/bits';
import { aimFarCamera } from '../../shared/three/far-camera';
import { approach, clamp01, easeOutBack } from '../../shared/three/motion';
import { ParticleShape, ParticleSystem } from '../../shared/three/particles';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { followGone } from '../../shared/three/time-gone';
import { Kit } from '../../shared/three/toy-kit';
import { animalBits, batBits, sunBits } from './ray-animals';
import { BEAM } from './ray-beam';
import { type RayFrame, SPEED } from './ray-frame';
import { gateCell, type Point, PITCH, rayLayout, type RayLayout } from './ray-layout';
import { CHAINS, GLASS, LIGHT, LOOK } from './ray-look';
import { type Cell, fanOf, type Leg, type Put, STEP, type Tilt } from './ray-optics';
import {
  buildCart,
  buildGate,
  buildHall,
  buildLantern,
  buildMirror,
  buildPaneFrame,
  buildPillar,
  buildPlace,
  buildPlant,
  buildPlate,
  buildPlinth,
  buildPrism,
  buildRail,
  buildShutter,
  buildStand,
  buildStone,
} from './ray-props';

import { reachOf, wallEdge } from './ray-shade';

export interface RayState {
  readonly frame: RayFrame;
  readonly timed: boolean;
  /** 0: the sun is high, at 1 it sets. */
  readonly evening: number;
}

const DISTANCE = 60;
const [SIN, COS] = [Math.sin(PITCH), Math.cos(PITCH)];
/** Figures are drawn four units high; here an animal is about one cell. */
const SIZE = 0.235;
/** They look up a little, so everybody can see their faces. */
const LEAN = -0.38;
const CONFETTI = ['#ffc21a', '#e7609c', '#8b5cd6', '#5fc6e8', '#8fd05a'];
const PLANTS = 6;
/** Where the sun stands, and how high over the hall the wall hangs that nobody sees. */
const SUN = [-7, 18, 6] as const;
const OVER = 4;
/** How a mirror on a stand leans; a stone always lies the same way. */
const leanOf = (put: Put): Tilt | null => (put === 'stone' ? '/' : put);
const angleOf = (tilt: Tilt): number => (tilt === '/' ? Math.PI / 4 : -Math.PI / 4);

interface Turnable {
  readonly group: Group;
  readonly head: Group;
  angle: number;
  /** 0: there is none, 1: it stands. */
  there: number;
}
interface Sleeper {
  readonly group: Group;
  readonly asleep: Object3D;
  readonly awake: Object3D;
  lit: number;
  /** Seconds since it woke up. */
  since: number;
}
interface Beam {
  readonly leg: Leg;
  readonly key: string;
  readonly group: Group;
  readonly long: number;
  readonly spot: Mesh;
}

/**
 * The palace: a hall of old stone in the jungle, seen from above. Every cell stands where
 * `rayLayout` says, and the camera looks straight at them.
 */
export class RayWorld extends Stage implements StateWorld<RayState> {
  private readonly kit = new Kit();
  private readonly hall = new Group();
  private readonly things = new Group();
  private readonly beams = new Group();
  private readonly garden = new Group();
  private readonly rings = new Group();
  private readonly lamp = new HemisphereLight('#cfe0ff', '#5c6b58', 1);
  private readonly fx = new ParticleSystem({ capacity: 420 });
  private readonly glows = new Map<string, MeshBasicMaterial>();
  private readonly ring = new MeshBasicMaterial({ color: '#fff0b0', transparent: true, opacity: 0.8, toneMapped: false, depthWrite: false }); // prettier-ignore
  private readonly pane = new MeshStandardMaterial({ color: '#c9f4ff', transparent: true, opacity: 0.5, roughness: 0.15, side: DoubleSide }); // prettier-ignore
  private readonly glasses = new Map<string, MeshStandardMaterial>();
  private readonly gems: { readonly mesh: Mesh; readonly material: MeshStandardMaterial; lit: number }[] = []; // prettier-ignore
  private mirrors: Turnable[] = [];
  private stands: (Turnable & { readonly place: Mesh })[] = [];
  private animals: Sleeper[] = [];
  private bats: (Sleeper & { readonly dreams: readonly Mesh[] })[] = [];
  /** Every window: its shutter, the day behind it, and how far it is open. */
  private shutters: { readonly mesh: Mesh; readonly day: Mesh; up: number }[] = [];
  /** The sun over every gate: asleep, shining, and as the moon. */
  private suns: { readonly group: Group; readonly looks: readonly Mesh[] }[] = [];
  private lanes: Beam[] = [];
  private at?: RayLayout;
  private state?: RayState;
  private sized = false;
  private built = '';
  private number = -1;
  /** How far the light has come, in cells. */
  private front = 0;
  private opened = 0;
  private warm = 0;
  private night = 0;
  /** How far the sun has gone down: the shadow of the wall. */
  private gone = 0;
  private readonly unseen = new MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: DoubleSide }); // prettier-ignore
  private readonly wall = new Mesh(this.kit.shape('shade', shadeShape), this.unseen);
  private nextBits = 0;
  private readonly away = { x: 0 };

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { background: LOOK.jungle, toneMapping: 'neutral', shadows: true, shadowSoftness: 4 }); // prettier-ignore
    const { scene, sun, fill } = this;
    sun.position.set(...SUN);
    fill.intensity = 0.35;
    Object.assign(sun.shadow.camera, { near: 1, far: 60 });
    sun.shadow.bias = -0.0015;
    sun.shadow.mapSize.set(2048, 2048);
    this.wall.castShadow = true;
    this.wall.frustumCulled = false;
    scene.add(this.lamp, this.garden, this.hall, this.fx, this.wall);
  }

  protected override layout() {
    this.sized = true;
    if (this.state) this.setState(this.state);
  }
  setState(state: RayState) {
    this.state = state;
    if (!this.sized) return;
    const { frame, timed } = state;
    const at = rayLayout(this.width, this.height, frame.board, { timed });
    this.at = at;
    const fresh = this.number !== frame.number;
    this.arrange(at, frame, fresh);
    if (fresh) {
      this.number = frame.number;
      this.front = 0;
      this.opened = frame.open ? 1 : 0;
      this.away.x = this.calm || this.elapsed < 0.4 ? 0 : (this.width / at.unit) * 1.2;
    }
    this.shine(frame);
  }

  // ---- From cells to the ground ------------------------------------------------------------------

  /** The place on the ground that shows at this pixel. */
  private onGround({ x, y }: Point): readonly [x: number, z: number] {
    const { unit } = this.at!;
    const up = (this.height / 2 - y) / unit;
    const near = (DISTANCE * SIN) / (DISTANCE * SIN - up * COS);
    return [((x - this.width / 2) / unit) * near, (-up * near) / SIN];
  }
  private readonly spot = (cell: Cell) => this.onGround(this.at!.place(cell));

  // ---- The hall ------------------------------------------------------------------------------------

  /** Everything that stands in a hall: new for every hall and every size. */
  private arrange(
    at: RayLayout,
    { board, number, tilts, put, at: cells, gates }: RayFrame,
    fresh: boolean,
  ) {
    // prettier-ignore
    const { width, height, kit, hall, things } = this;
    aimFarCamera(this.camera, { width, height, scale: at.unit, cx: width / 2, cy: height / 2 }, { pitch: PITCH, distance: DISTANCE }); // prettier-ignore
    const { left, right, top, bottom } = this.around;
    const key = [number, width, height, at.top, left, right, top, bottom].join(' ');
    if (this.built === key) return;
    this.built = key;
    const side = Math.max(width / 2 + Math.max(left, right), (height / 2 + Math.max(top, bottom)) / SIN) / at.unit + 1; // prettier-ignore
    Object.assign(this.sun.shadow.camera, { left: -side, right: side, top: side, bottom: -side });
    this.sun.shadow.camera.updateProjectionMatrix();
    const before = { animals: this.animals, bats: this.bats };
    hall.clear();
    things.clear();
    this.rings.clear();
    this.dropBeams();
    for (const { material } of this.gems.splice(0)) material.dispose();
    const add = <T extends Object3D>(one: T, cell: Cell): T => {
      const [x, z] = this.spot(cell);
      one.position.set(x, one.position.y, z);
      things.add(one);
      return one;
    };
    const baked = (name: string, build: () => Group) => {
      const mesh = kit.bake(name, build);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      return mesh;
    };

    const middle = { x: (board.cols - 1) / 2, y: (board.rows - 1) / 2 };
    const floor = baked(`hall ${at.cols} ${at.rows}`, () => buildHall(kit, at.cols, at.rows));
    const [mx, mz] = this.spot(middle);
    floor.position.set(mx, 0, mz);
    hall.add(floor, things, this.beams, this.rings);

    this.suns = [];
    this.shutters = board.suns.map((sun, n) => {
      const [dx, dy] = STEP[sun.way];
      const way = this.turnWay(at, dx, dy);
      const gate = new Group();
      // A gate in front has no roof, so nobody has to guess what is behind it.
      const near = way[1] < 0;
      const high = near ? 0.56 : way[1] > 0 ? 1.02 : 0.92;
      gate.add(baked(`gate ${high}`, () => buildGate(kit, high, !near)));
      const shutter = baked(`shutter ${high}`, () => buildShutter(kit, high));
      gate.add(shutter);
      // The day outside shines in at the back of the gate.
      const day = new Mesh(kit.plane, this.glow('gate', LOOK.sky, 0.95));
      day.scale.set(0.66, high * 0.95, 1);
      day.position.set(-0.2, high * 0.48, 0);
      day.rotation.y = Math.PI / 2;
      gate.add(day);
      gate.rotation.y = Math.atan2(-way[1], way[0]);
      add(gate, gateCell(sun));
      const face = new Group();
      const looks = (['sleeps', 'shines', 'moon'] as const).map((look) => {
        const mesh = made(kit, `sun ${look}`, () => sunBits(look), true);
        mesh.scale.setScalar(0.19);
        mesh.position.y = -0.38;
        face.add(mesh);
        return mesh;
      });
      face.rotation.x = -PITCH * 0.7;
      face.position.set(gate.position.x, near ? 0.3 : high + 0.4, gate.position.z + (near ? 0.34 : 0.12)); // prettier-ignore
      things.add(face);
      this.suns.push({ group: face, looks });
      return { mesh: shutter, day, up: gates[n] ? 1 : 0 };
    });

    /** Where something lies that goes from one cell to another, and how it is turned. */
    const across = <T extends Object3D>(one: T, from: Cell, to: Cell): T => {
      add(one, { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 });
      const [[ax, az], [bx, bz]] = [this.spot(from), this.spot(to)];
      one.rotation.y = Math.atan2(-(bz - az), bx - ax);
      return one;
    };
    for (const { rail } of board.mirrors) {
      if (!rail) continue;
      const long = rail.length - 1;
      across(baked(`rail ${long}`, () => buildRail(kit, long)), rail[0]!, rail.at(-1)!); // prettier-ignore
    }
    CHAINS.forEach((color, twin) => {
      const [a, b] = board.mirrors.filter((one) => one.twin === twin);
      if (!a || !b) return;
      const [[ax, az], [bx, bz]] = [this.spot(a), this.spot(b)];
      const long = Math.hypot(bx - ax, bz - az);
      const chain = across(new Group(), a, b);
      const links = Math.round(long / 0.19);
      for (let n = 1; n < links; n++) {
        const link = kit.blob(kit.mat(color), 0.085, 0.045, n % 2 ? 0.05 : 0.075);
        link.position.set((n / links - 0.5) * long, 0.04, 0);
        link.receiveShadow = true;
        chain.add(link);
      }
      for (const cell of [a, b]) add(baked(`plate ${color}`, () => buildPlate(kit, color)), cell); // prettier-ignore
    });
    for (const prism of board.prisms ?? []) {
      const side = (
        way: (typeof prism)['way'],
        tint: Parameters<typeof buildPrism>[1][number]['tint'],
        by = 1,
      ) => {
        // prettier-ignore
        const [x, z] = this.turnWay(at, ...STEP[way]);
        return { x: x * by, z: z * by, tint };
      };
      const sides = [...fanOf(prism).map(({ way, light }) => side(way, light)), side(prism.way, null, -1)]; // prettier-ignore
      add(baked(`prism ${sides.map(({ x, z, tint }) => `${x}${z}${tint}`).join(' ')}`, () => buildPrism(kit, sides)), prism); // prettier-ignore
    }

    const turnable = (cell: Cell, tilt: Tilt, half: boolean, there: number): Turnable => {
      const group = add(new Group(), cell);
      const head = new Group();
      if (half) {
        head.add(baked('pane', () => buildPaneFrame(kit)));
        const glass = new Mesh(kit.plane, this.pane);
        glass.scale.set(0.82, 0.44, 1);
        glass.position.y = BEAM;
        head.add(glass);
      } else head.add(baked('mirror', () => buildMirror(kit)));
      head.rotation.y = angleOf(tilt);
      group.add(head);
      return { group, head, angle: angleOf(tilt), there };
    };
    this.mirrors = board.mirrors.map((mirror, n) => {
      const one = turnable(cells[n]!, tilts[n]!, mirror.half, 1);
      one.group.add(mirror.rail ? baked('cart', () => buildCart(kit)) : baked('stand', () => buildStand(kit))); // prettier-ignore
      return one;
    });
    this.stands = board.stands.map((cell, n) => {
      const now = put[n] ?? null;
      const one = turnable(cell, leanOf(now) ?? '/', false, now ? 1 : 0);
      if (board.kind === 'shade') {
        one.head.clear();
        one.head.add(baked('stone', () => buildStone(kit)));
      }
      const place = baked('place', () => buildPlace(kit));
      one.group.add(place);
      return { ...one, place };
    });
    for (const cell of board.pillars)
      add(
        baked('pillar', () => buildPillar(kit)),
        cell,
      );
    for (const glass of board.glasses) {
      add(
        baked(`lantern ${glass.tint}`, () => buildLantern(kit, glass.tint)),
        glass,
      );
      let material = this.glasses.get(glass.tint);
      if (!material) {
        material = new MeshStandardMaterial({ color: GLASS[glass.tint], emissive: GLASS[glass.tint], emissiveIntensity: 0.35, transparent: true, opacity: 0.55, roughness: 0.2 }); // prettier-ignore
        this.glasses.set(glass.tint, material);
      }
      const cube = new Mesh(kit.shape('cube', () => new CylinderGeometry(0.4, 0.4, 0.56, 4, 1, false, Math.PI / 4)), material); // prettier-ignore
      cube.position.y = 0.4;
      add(cube, glass);
    }
    for (const cell of board.crystals) {
      add(
        baked('stand', () => buildStand(kit)),
        cell,
      );
      const material = new MeshStandardMaterial({ color: LOOK.crystal, emissive: LOOK.crystal, emissiveIntensity: 0, roughness: 0.25 }); // prettier-ignore
      const mesh = new Mesh(kit.sparkle, material);
      mesh.scale.set(0.2, 0.3, 0.2);
      mesh.castShadow = true;
      mesh.position.y = BEAM;
      add(mesh, cell);
      this.gems.push({ mesh, material, lit: 0 });
    }

    const figure = (
      cell: Cell,
      name: string,
      bits: (awake: boolean) => ReturnType<typeof animalBits>,
      foot: number,
    ): Sleeper => {
      // prettier-ignore
      const group = add(new Group(), cell);
      const [asleep, awake] = [false, true].map((on) => {
        const mesh = made(kit, `${name} ${on}`, () => bits(on), true);
        mesh.scale.setScalar(SIZE);
        mesh.rotation.x = LEAN;
        mesh.position.set(0, foot, 0.12);
        group.add(mesh);
        return mesh;
      }) as [Mesh, Mesh];
      return { group, asleep, awake, lit: 0, since: 0 };
    };
    this.animals = board.statues.map((statue, n) => {
      const { animal, tint } = statue;
      const one = figure(statue, `animal ${animal}`, (awake) => animalBits(animal, awake), 0.13);
      one.group.add(baked(`plinth ${tint}`, () => buildPlinth(kit, tint)));
      const old = before.animals[n];
      return fresh || !old ? one : { ...one, lit: old.lit, since: old.since };
    });
    this.bats = board.bats.map((cell, n) => {
      const one = figure(cell, 'bat', batBits, 0.06);
      one.group.add(baked('stand', () => buildStand(kit)));
      const dreams = [0, 1, 2].map(() => {
        const z = made(kit, 'dream', () => [line('#ffffff', [-0.4, -0.4], [0.4, -0.4], 0.2), line('#ffffff', [0.4, -0.4], [-0.4, 0.4], 0.2), line('#ffffff', [-0.4, 0.4], [0.4, 0.4], 0.2)]); // prettier-ignore
        z.rotation.x = LEAN;
        one.group.add(z);
        return z;
      });
      const old = before.bats[n];
      return { ...one, dreams, ...(fresh || !old ? {} : { lit: old.lit, since: old.since }) };
    });
    this.plant(at);
  }
  /** A step in the hall as a step on the ground. */
  private turnWay(at: RayLayout, dx: number, dy: number): readonly [number, number] {
    return at.turned ? [dy, dx] : [dx, dy];
  }

  /** The jungle all round the walls, always the same one for a size. */
  private plant(at: RayLayout) {
    const { garden, kit, width, height } = this;
    garden.clear();
    const ground = new Mesh(kit.plane, kit.mat(LOOK.jungle, { roughness: 1 }));
    ground.rotation.x = -Math.PI / 2;
    ground.scale.set(80, 80, 1);
    ground.position.y = -0.25;
    ground.receiveShadow = true;
    garden.add(ground);
    const random = seeded(11);
    const [w, d] = [width / at.unit / 2, height / at.unit / 2 / SIN];
    const [hx, hz] = [at.cols / 2 + 0.75, at.rows / 2 + 0.72];
    const [mx, mz] = this.onGround(at.place({ x: ((at.turned ? at.rows : at.cols) - 1) / 2, y: ((at.turned ? at.cols : at.rows) - 1) / 2 })); // prettier-ignore
    for (let x = -w - 0.4; x <= w + 0.4; x += 0.72)
      for (let z = -d - 0.8; z <= d + 0.6; z += 0.72) {
        const [px, pz] = [x + (random() - 0.5) * 0.5, z + (random() - 0.5) * 0.5];
        const [ox, oz] = [Math.abs(px - mx) - hx, Math.abs(pz - mz) - hz];
        const look = Math.floor(random() * PLANTS);
        const size = 0.8 + random() * 0.7;
        if (Math.max(ox, oz) < 0.12 + size * 0.22) continue;
        const plant = kit.bake(`plant ${look}`, () => buildPlant(kit, look));
        plant.castShadow = plant.receiveShadow = true;
        plant.position.set(px, -0.25, pz);
        plant.scale.setScalar(size);
        plant.rotation.y = random() * 6;
        garden.add(plant);
      }
  }

  // ---- The light -------------------------------------------------------------------------------------

  /** Something that shines: it adds its colour to what is behind it. */
  private glow(name: string, color: string, opacity: number, vertices = false) {
    const key = `${name} ${color} ${opacity}`;
    let material = this.glows.get(key);
    if (!material) {
      // White light adds up; coloured light has to keep its colour on the pale floor.
      const blending =
        color === LIGHT.red || color === LIGHT.blue || color === LIGHT.green
          ? NormalBlending
          : AdditiveBlending;
      material = new MeshBasicMaterial({ color, transparent: true, opacity, blending, depthWrite: false, toneMapped: false, vertexColors: vertices, side: DoubleSide }); // prettier-ignore
      material.userData['full'] = opacity;
      this.glows.set(key, material);
    }
    return material;
  }
  private dropBeams() {
    this.beams.clear();
    this.lanes = [];
  }
  /** One shining rod for every straight piece. What has not changed stays, and the light goes on from there. */
  private shine({ legs, board, moon }: RayFrame) {
    const { kit } = this;
    const keyOf = ({ from, to, way, light }: Leg) => [from.x, from.y, to.x, to.y, way, light, moon].join(' '); // prettier-ignore
    const now = new Map(legs.map((leg) => [keyOf(leg), leg]));
    const old = new Set(this.lanes.map(({ key }) => key));
    for (const [key, leg] of now) if (!old.has(key)) this.front = Math.min(this.front, leg.start);
    if (!legs.length) this.front = 0;
    this.lanes = this.lanes.filter((lane) => {
      if (now.has(lane.key)) return true;
      lane.group.removeFromParent();
      lane.spot.removeFromParent();
      return false;
    });
    for (const [key, leg] of now) {
      if (old.has(key)) continue;
      const [dx, dy] = STEP[leg.way];
      const outside = (cell: Cell) => cell.x < 0 || cell.y < 0 || cell.x >= board.cols || cell.y >= board.rows; // prettier-ignore
      // It comes in at the gate, and ends at the wall.
      const from = outside(leg.from) ? { x: leg.from.x + dx * 0.25, y: leg.from.y + dy * 0.25 } : leg.from; // prettier-ignore
      const back = outside(leg.to) ? 0.4 : leg.meets === 'stone' ? 0.3 : 0;
      const to = { x: leg.to.x - dx * back, y: leg.to.y - dy * back };
      const [[ax, az], [bx, bz]] = [this.spot(from), this.spot(to)];
      const long = Math.hypot(bx - ax, bz - az);
      const color = moon && leg.light === 'sun' ? LIGHT.moon : LIGHT[leg.light];
      const group = new Group();
      const tube = kit.shape('beam', () => new CylinderGeometry(1, 1, 1, 12, 1, true).rotateZ(-Math.PI / 2).translate(0.5, 0, 0)); // prettier-ignore
      for (const [name, r, tint, opacity] of [
        ['core', 0.035, '#ffffff', leg.light === 'sun' ? 0.95 : 0.6],
        ['soft', 0.075, color, leg.light === 'sun' ? 0.6 : 0.8],
        ['halo', 0.14, color, 0.3],
      ] as const) {
        // prettier-ignore
        const mesh = new Mesh(tube, this.glow(name, tint, opacity));
        mesh.scale.set(1, r, r);
        mesh.position.y = BEAM;
        mesh.renderOrder = 4;
        group.add(mesh);
      }
      const spill = new Mesh(kit.shape('spill', spillShape), this.glow('spill', color, 0.5, true));
      spill.position.y = 0.02;
      spill.renderOrder = 2;
      group.add(spill);
      group.position.set(ax, 0, az);
      group.rotation.y = Math.atan2(-(bz - az), bx - ax);
      const spot = new Mesh(kit.shape('spot', spotShape), this.glow('spot', color, 0.85, true));
      spot.position.set(bx, BEAM, bz);
      spot.rotation.x = -PITCH * 0.75;
      spot.renderOrder = 5;
      this.beams.add(group, spot);
      this.lanes.push({ leg, key, group, long, spot });
    }
  }

  // ---- Every frame -------------------------------------------------------------------------------------

  protected update(dt: number, t: number) {
    const { state, at, calm, fx, hall } = this;
    if (!state || !at) return;
    const { frame, evening } = state;
    const { mood, legs, open } = frame;
    const party = mood === 'party';
    const glad = mood === 'glad' || party;
    const move = (from: number, to: number, speed: number) => (calm ? to : approach(from, to, speed, dt)); // prettier-ignore

    this.away.x = mood === 'leaves' && !calm ? this.away.x - dt * 26 : move(this.away.x, 0, 7);
    hall.position.x = this.away.x;

    // The shutter goes up, and only then the light comes in.
    this.opened = calm ? (open ? 1 : 0) : clamp01(this.opened + (open ? dt * 3.2 : -dt * 3.2));
    this.shutters.forEach((one, n) => {
      const on = !!frame.gates[n];
      one.up = calm ? (on ? 1 : 0) : clamp01(one.up + (on ? dt * 3.2 : -dt * 3.2));
      one.mesh.scale.y = 1 - one.up * 0.9;
      one.mesh.position.y = one.up * 0.78;
      one.mesh.visible = one.up < 0.95;
      one.day.visible = one.up > 0.02;
    });
    this.suns.forEach(({ group, looks }, n) => {
      const { up } = this.shutters[n]!;
      const chosen = frame.board.kind === 'gate';
      const look = up < 0.5 ? (frame.moon && !(chosen && open) ? 2 : 0) : frame.moon ? 2 : 1;
      const out = chosen && !frame.gates[n] && frame.wrong.includes(n) ? 0.68 : 1;
      looks.forEach((mesh, k) => (mesh.visible = k === look));
      group.scale.setScalar(out * (1 + Math.sin(up * Math.PI) * 0.35 + (look && !calm ? Math.sin(t * 3 + n) * 0.03 : 0))); // prettier-ignore
      group.rotation.z = calm ? 0 : Math.sin(t * (look ? 1.6 : 0.8) + n) * (look ? 0.12 : 0.05);
    });
    const shows = legs.length > 0 && (this.opened > 0.6 || !open);
    this.front = !shows ? 0 : calm ? 1000 : this.front + dt * SPEED;
    this.lanes.forEach(({ leg, group, long, spot }, n) => {
      const share = clamp01((this.front - leg.start) / Math.max(0.5, long));
      group.visible = share > 0 && shows;
      group.scale.x = Math.max(0.001, share * long);
      spot.visible = share >= 1 && shows;
      const beat = calm ? 1 : 1 + Math.sin(t * 6 + n) * 0.08;
      spot.scale.setScalar((leg.meets === 'wall' || leg.meets === 'stone' ? 0.42 : 0.3) * beat);
      if (!calm && share >= 1 && Math.random() < dt * long * 2.2) this.mote(leg, long, group);
    });

    const settle = (one: Turnable, tilt: Tilt | null, wide = 1) => {
      if (tilt) one.angle = move(one.angle, angleOf(tilt), 13);
      one.there = calm ? (tilt ? 1 : 0) : clamp01(one.there + (tilt ? dt * 5 : -dt * 7));
      one.head.visible = one.there > 0.01;
      one.head.scale.setScalar(Math.max(0.001, easeOutBack(one.there)) * wide);
      one.head.rotation.y = one.angle;
      one.head.position.y = glad && !calm ? Math.abs(Math.sin(t * 5 + one.group.position.x)) * 0.04 : 0; // prettier-ignore
    };
    this.mirrors.forEach((one, n) => {
      settle(one, frame.tilts[n] ?? '/');
      // On its rail a mirror rolls to its next place.
      const [x, z] = this.spot(frame.at[n]!);
      one.group.position.x = move(one.group.position.x, x, 11);
      one.group.position.z = move(one.group.position.z, z, 11);
    });
    this.stands.forEach((one, n) => {
      settle(one, leanOf(frame.put[n] ?? null));
      one.place.position.y = 0;
    });

    this.gems.forEach((gem, n) => {
      const from = frame.shineAt[n];
      const on = shows && open && from !== null && from !== undefined && this.front >= from;
      gem.lit = move(gem.lit, on ? 1 : 0, 9);
      gem.material.emissiveIntensity = gem.lit * 0.9;
      gem.mesh.rotation.y = calm ? 0.5 : t * (0.5 + gem.lit * 1.6) + n;
      gem.mesh.position.y = BEAM + (calm ? 0 : Math.sin(t * 2 + n) * 0.03);
      if (on && !calm && Math.random() < dt * 5) this.sparkle(gem.mesh.position.x, BEAM + 0.1, gem.mesh.position.z, '#e3c8ff'); // prettier-ignore
    });
    this.animals.forEach((one, n) => {
      const from = frame.wakeAt[n];
      const on = shows && open && from !== null && from !== undefined && this.front >= from;
      this.rouse(one, on, dt);
      const { since, lit, awake, asleep, group } = one;
      const hop = !on || calm ? 0 : Math.abs(Math.sin(since * 6.5)) * (glad ? 0.2 : 0.2 * Math.max(0, 1 - since)); // prettier-ignore
      const shiver = frame.puzzled[n] && !calm && !on ? Math.sin(t * 5) * 0.05 : 0;
      const no = frame.wrong.includes(n);
      awake.position.y = 0.13 + hop;
      awake.scale.setScalar(SIZE * (1 + Math.sin(lit * Math.PI) * 0.35));
      awake.rotation.z = on && !calm ? Math.sin(since * 4 + n) * 0.06 : 0;
      asleep.rotation.z = shiver;
      group.scale.setScalar(move(group.scale.x, no && !on ? 0.72 : 1, 8));
    });
    this.bats.forEach((one, n) => {
      const from = frame.batAt[n];
      const on = shows && open && from !== null && from !== undefined && this.front >= from;
      this.rouse(one, on, dt);
      one.awake.position.set(on && !calm ? Math.sin(t * 34) * 0.012 : 0, 0.06 + (on && !calm ? Math.abs(Math.sin(t * 9)) * 0.1 : 0), 0.12); // prettier-ignore
      one.asleep.scale.y = SIZE * (calm ? 1 : 1 + Math.sin(t * 1.8 + n) * 0.03);
      one.dreams.forEach((dream, k) => {
        const p = calm ? 0.3 + k * 0.3 : (t * 0.35 + k / 3 + n * 0.2) % 1;
        dream.visible = !on && one.lit < 0.1;
        dream.position.set(0.24 + p * 0.22, 0.85 + p * 0.5, 0);
        dream.scale.setScalar(0.09 + p * 0.1 * (1 - p) * 4);
      });
    });

    // A ring round everything that can be tapped
    this.mark(frame, t);
    this.shade(frame, evening, at, dt);
    this.sky(frame, evening, glad, shows && open, dt);
    if (glad && !calm && t > this.nextBits) this.confetti(t, party);
    fx.update(dt);
  }
  private rouse(one: Sleeper, on: boolean, dt: number) {
    if (on && !one.since) {
      const { x, z } = one.group.position;
      if (!this.calm)
        for (let n = 0; n < 12; n++) this.sparkle(x + this.away.x, 0.5, z, n % 2 ? '#fff3b8' : '#ffc84a', 1.5); // prettier-ignore
    }
    one.since = on ? one.since + dt : 0;
    one.lit = this.calm ? (on ? 1 : 0) : clamp01(one.lit + (on ? dt * 3 : -dt * 5));
    one.asleep.visible = one.lit < 0.4;
    one.awake.visible = !one.asleep.visible;
  }
  private mark({ calls, board, wrong, lost, at }: RayFrame, t: number) {
    const { rings, kit, calm } = this;
    const cells: readonly Cell[] = lost ? [lost] : calls === 'mirrors' ? [...(board.kind === 'shade' ? [] : at), ...board.stands] : calls === 'statues' ? board.statues.filter((_, n) => !wrong.includes(n)) : []; // prettier-ignore
    // The ring round a window faces the child, like the sun in it.
    const faces = calls === 'gates' ? this.suns.filter((_, n) => !wrong.includes(n)) : [];
    const shape = kit.shape('ring', () => new RingGeometry(0.86, 1, 36).rotateX(-Math.PI / 2));
    while (rings.children.length < cells.length + faces.length) {
      const ring = new Mesh(shape, this.ring);
      ring.renderOrder = 3;
      rings.add(ring);
    }
    rings.children.forEach((ring, n) => {
      const cell = cells[n];
      const face = faces[n];
      ring.visible = !!cell || !!face;
      ring.rotation.x = face ? Math.PI / 2 - PITCH : 0;
      if (face) {
        const { x, y, z } = face.group.position;
        ring.position.set(x, y + 0.08, z + 0.16);
        ring.scale.setScalar(0.5 + (calm ? 0 : Math.sin(t * 4 + n * 0.5) * 0.03));
      }
      if (!cell) return;
      const [x, z] = this.spot(cell);
      ring.position.set(x, 0.015, z);
      ring.scale.setScalar((lost ? 0.6 : 0.49) + (calm ? 0 : Math.sin(t * 4 + n * 0.5) * 0.025));
    });
    this.ring.color.set(lost ? '#ff8fd0' : '#fff0b0');
    this.ring.opacity = calm ? 0.8 : 0.62 + Math.sin(t * 4) * 0.2;
  }

  /** The shadow of the wall comes over the hedges; the moon or a hall that is awake sends it off. */
  private shade({ mood, moon }: RayFrame, evening: number, at: RayLayout, dt: number) {
    this.gone = followGone(this.gone, mood === 'play' && !moon ? evening : null, dt, this.calm);
    const { wall, around, width } = this;
    wall.visible = this.gone > 0;
    if (!wall.visible) return;
    const half = (width / 2 + Math.max(around.left, around.right)) / at.unit;
    const [x, y, z] = SUN;
    wall.position.set(reachOf(this.gone, half) + (x / y) * OVER, OVER, (z / y) * OVER);
  }

  /** Dim while the shutter is closed, bright when everybody is awake, blue in the moonlight. */
  private sky({ moon }: RayFrame, evening: number, glad: boolean, lit: boolean, dt: number) {
    const { calm, sun, lamp } = this;
    const move = (from: number, to: number, speed: number) => (calm ? to : approach(from, to, speed, dt)); // prettier-ignore
    this.warm = move(this.warm, glad ? 1 : lit ? 0.45 : 0.22, 4);
    this.night = move(this.night, moon ? 1 : 0, 2);
    const day = this.warm * (1 - this.night * 0.45);
    lamp.intensity = 1.05 + day * 0.75 - Math.min(1, this.gone * 10) * 0.12;
    lamp.color.lerpColors(DUSK, DAY, day).lerp(MOON, this.night * 0.6);
    // A low sun shines hard, so the shadow of the wall shows on the hedges as well.
    const low = Math.min(1, this.gone * 10);
    sun.intensity = 0.85 + day * 1.7 + low * 0.95;
    sun.color.lerpColors(NOON, RED, evening * 0.75 * (1 - this.night)).lerp(MOON, this.night * 0.8);
    for (const [key, material] of this.glows)
      if (key.startsWith('gate')) material.opacity = this.opened * 0.95 * (1 - this.night * 0.5);
  }

  /** Dust that dances in the light. */
  private mote({ light }: Leg, long: number, group: Group) {
    const spec = this.fx.spec.reset();
    spec.life = 1.6;
    spec.size = 0.05;
    spec.fadeIn = 0.4;
    spec.fall = -0.04;
    spec.color.set(LIGHT[light]);
    const t = Math.random() * long;
    const { x, z } = group.position;
    const turn = group.rotation.y;
    const push = (Math.random() - 0.5) * 0.3;
    this.fx.emit(x + this.away.x + Math.cos(turn) * t + Math.sin(turn) * push, BEAM + (Math.random() - 0.5) * 0.3, z - Math.sin(turn) * t + Math.cos(turn) * push, 0.08, 0.05, 0.04); // prettier-ignore
  }
  private sparkle(x: number, y: number, z: number, color: string, speed = 0.7) {
    const spec = this.fx.spec.reset();
    spec.shape = ParticleShape.Sparkle;
    spec.life = 0.8;
    spec.size = 0.2;
    spec.grow = -0.6;
    spec.drag = 1.5;
    spec.color.set(color);
    const turn = Math.random() * Math.PI * 2;
    this.fx.emit(x, y, z, Math.cos(turn) * speed, Math.random() * speed, Math.sin(turn) * speed);
  }
  private confetti(t: number, party: boolean) {
    this.nextBits = t + (party ? 0.05 : 0.1);
    const { width, height, at } = this;
    const spec = this.fx.spec.reset();
    spec.shape = ParticleShape.Crumb;
    spec.cover = 1;
    spec.life = 2.6;
    spec.size = 0.13;
    spec.fall = 1.1;
    spec.drag = 0.6;
    spec.curl = 0.6;
    spec.curlRate = 1.3;
    spec.color.set(CONFETTI[Math.floor(Math.random() * CONFETTI.length)]!);
    this.fx.emit((Math.random() - 0.5) * (width / at!.unit), 4, (Math.random() - 0.6) * (height / at!.unit) * 1.2, (Math.random() - 0.5) * 0.4, -1.2, 0); // prettier-ignore
  }

  override dispose() {
    super.dispose();
    this.fx.dispose();
    for (const { material } of this.gems) material.dispose();
    for (const material of [
      this.ring,
      this.pane,
      this.unseen,
      ...this.glows.values(),
      ...this.glasses.values(),
    ])
      material.dispose();
    this.kit.dispose();
  }
}
const [DUSK, DAY, MOON, NOON, RED] = ['#9fb6dd', '#fff4dc', '#a9c4ff', '#fff1d6', '#ff9a5a'].map((one) => new Color(one)) as [Color, Color, Color, Color, Color]; // prettier-ignore

/** The wall whose shadow it is, lying flat: its edge runs along z, and all of it is to the left. */
function shadeShape(): BufferGeometry {
  const LONG = 22;
  const shape = new Shape();
  shape.moveTo(-60, LONG);
  shape.lineTo(-60, -LONG);
  for (const [out, along] of wallEdge(LONG)) shape.lineTo(out, along);
  shape.closePath();
  return new ShapeGeometry(shape).rotateX(Math.PI / 2);
}

/** Light on the floor under a beam: bright in the middle, nothing at the edges. One unit long along +x. */
function spillShape(): BufferGeometry {
  const geometry = new BufferGeometry();
  const rows = [[-0.42, 0], [-0.16, 0.35], [0, 0.6], [0.16, 0.35], [0.42, 0]] as const; // prettier-ignore
  geometry.setAttribute('position', new Float32BufferAttribute(rows.flatMap(([z]) => [0, 0, z, 1, 0, z]), 3)); // prettier-ignore
  geometry.setAttribute('color', new Float32BufferAttribute(rows.flatMap(([, b]) => [1, 1, 1, b, 1, 1, 1, b]), 4)); // prettier-ignore
  geometry.setIndex(rows.slice(1).flatMap((_, n) => [n * 2, n * 2 + 2, n * 2 + 1, n * 2 + 1, n * 2 + 2, n * 2 + 3])); // prettier-ignore
  return geometry;
}
/** A soft round spot of light, one unit wide. */
function spotShape(): BufferGeometry {
  const geometry = new BufferGeometry();
  const [place, tint, index]: [number[], number[], number[]] = [[0, 0, 0], [1, 1, 1, 1], []];
  const STEPS = 28;
  [
    [0.35, 0.5],
    [0.7, 0.14],
    [1, 0],
  ].forEach(([r, b], ring) => {
    // prettier-ignore
    for (let n = 0; n < STEPS; n++) {
      const turn = (n / STEPS) * Math.PI * 2;
      place.push(Math.cos(turn) * r!, Math.sin(turn) * r!, 0);
      tint.push(1, 1, 1, b!);
      const [here, next] = [1 + ring * STEPS + n, 1 + ring * STEPS + ((n + 1) % STEPS)];
      if (!ring) index.push(0, here, next);
      else index.push(here - STEPS, here, next, here - STEPS, next, next - STEPS);
    }
  });
  geometry.setAttribute('position', new Float32BufferAttribute(place, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(tint, 4));
  geometry.setIndex(index);
  return geometry;
}
