import {
  BufferGeometry,
  Color,
  CustomBlending,
  DstColorFactor,
  Float32BufferAttribute,
  Group,
  HemisphereLight,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  RingGeometry,
  Shape,
  ShapeGeometry,
  TorusGeometry,
  Vector2,
  ZeroFactor,
} from 'three';
import { aimFarCamera } from '../../shared/three/far-camera';
import { approach, clamp01, easeOutBack } from '../../shared/three/motion';
import { ParticleShape, ParticleSystem } from '../../shared/three/particles';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { followGone } from '../../shared/three/time-gone';
import { Kit } from '../../shared/three/toy-kit';
import { type PaintFrame, SPEED } from './paint-frame';
import {
  type PaintLayout,
  paintLayout,
  PITCH,
  type Plot,
  plotsOf,
  pointOn,
  riverLine,
} from './paint-layout';
import { drumOf, laneOf, LOOK, RAINBOW, roadOf, TWO } from './paint-look';
import type { Point, Step, Street } from './paint-net';
import {
  buildBar,
  buildCone,
  buildFlag,
  buildKey,
  buildMouth,
  buildPlot,
  buildPosts,
  buildShop,
} from './paint-props';
import { dropsAt, frontAt, RIM, shadowOutline } from './paint-shadow';
import { PaintTruck } from './paint-truck';

export interface PaintState {
  readonly frame: PaintFrame;
  readonly timed: boolean;
  /** 0: the sky is clear, at 1 the rain cloud is there. */
  readonly cloud: number;
}

const DISTANCE = 60;
const [SIN, COS] = [Math.sin(PITCH), Math.cos(PITCH)];
/** A street in so many pieces: it is painted piece by piece. */
const PIECES = 22;
/** The truck is this long, in units. */
const TRUCK = 0.5;
/** So many drops fall at a time, for so long. */
const DROPS = 110;
const FALLS = 0.75;
const ONE_DROP = new Matrix4();
/** The sheet with the shadow hangs so far from the camera, as a share of the way to the town. */
const GLASS = 0.7;
const AWAY = DISTANCE * (1 - GLASS);
const CONFETTI = ['#ffc21a', '#e7609c', '#8b5cd6', '#5fc6e8', '#8fd05a'];

interface Lane {
  readonly mesh: Mesh<BufferGeometry, MeshStandardMaterial>;
  /** The paint on the corners at both ends, so one street runs into the next. */
  readonly caps: readonly [Mesh, Mesh];
  readonly step: Step;
}
interface Stand {
  readonly plot: Plot;
  readonly grey: Mesh;
  readonly bright: Mesh;
  /** 0 is paper, at 1 it has its colour. */
  lit: number;
}

/**
 * The town of Wet Paint!: a page of a colouring book, seen from above. Streets, corners and houses
 * stand where `paintLayout` says, on a flat ground, and the camera looks straight at them.
 */
export class PaintWorld extends Stage implements StateWorld<PaintState> {
  private readonly kit = new Kit();
  private readonly town = new Group();
  private readonly roads = new Group();
  private readonly lanes = new Group();
  private readonly marks = new Group();
  private readonly plots = new Group();
  private readonly trucks: PaintTruck[] = [];
  private readonly sky = new Group();
  private readonly bow = new Group();
  private readonly rainCloud = new Group();
  private readonly lamp = new HemisphereLight('#ffffff', '#d8d2c4', 1.75);
  private readonly ground = new MeshStandardMaterial({ color: LOOK.paper, roughness: 0.95 });
  private readonly isles = new MeshStandardMaterial({ color: LOOK.island, roughness: 0.95 });
  private readonly wet = new MeshStandardMaterial({ vertexColors: true, roughness: 0.32 });
  private readonly ring = new MeshBasicMaterial({ color: LOOK.ring, transparent: true, opacity: 0.9, toneMapped: false }); // prettier-ignore
  private readonly arch: MeshBasicMaterial[] = [];
  private readonly wetAir = new MeshBasicMaterial({ color: '#4f9fe0', transparent: true, opacity: 0.75 }); // prettier-ignore
  /** The shadow of the cloud with its soft rim: a sheet of tinted glass before the whole town. */
  private readonly shade = new Group();
  private readonly tints = ['#e9eef8', '#c6d0e8'].map((color) => new MeshBasicMaterial({ color, blending: CustomBlending, blendSrc: DstColorFactor, blendDst: ZeroFactor, depthTest: false, depthWrite: false, transparent: true, toneMapped: false })); // prettier-ignore
  private readonly rain = new InstancedMesh(this.kit.cylinder, this.wetAir, DROPS);
  private readonly spray = new ParticleSystem({ capacity: 420 });
  private readonly geometries = new Set<BufferGeometry>();
  private stands: Stand[] = [];
  /** The key over its corner, and the bar of the gate. */
  private key?: Mesh;
  private bar?: Mesh;
  private painted: Lane[] = [];
  private at?: PaintLayout;
  private state?: PaintState;
  private sized = false;
  private built = '';
  private roadsKey = '';
  /** How far every truck has got along its own part of the trail, in streets. */
  private readonly done = [0, 0];
  private readonly rolled = [0, 0];
  private readonly heading = [0, 0];
  /** Two trucks on one corner stand side by side. */
  private readonly aside = [0, 0];
  private number = -1;
  private green = 0;
  private cloud = 0;
  private rainbow = 0;
  private nextBits = 0;
  private readonly away = { x: 0 };

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { background: LOOK.paper, toneMapping: 'neutral', shadows: true, shadowSoftness: 4 }); // prettier-ignore
    const { scene, sun, fill } = this;
    sun.position.set(-9, 20, 9);
    sun.intensity = 1.9;
    fill.intensity = 0.55;
    Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 60 });
    sun.shadow.bias = -0.0015;
    sun.shadow.mapSize.set(2048, 2048);
    this.buildSky();
    this.town.add(this.roads, this.lanes, this.marks, this.plots);
    scene.add(this.lamp, this.town, this.sky, this.spray);
  }

  protected override layout() {
    this.sized = true;
    if (this.state) this.setState(this.state);
  }
  setState(state: PaintState) {
    const fresh = this.number !== state.frame.number;
    this.state = state;
    if (!this.sized) return;
    const { frame, timed } = state;
    const at = paintLayout(this.width, this.height, frame.town, { timed });
    this.at = at;
    this.arrange(at, frame);
    this.layRoads(at, frame);
    if (fresh) {
      this.number = frame.number;
      this.done.fill(0);
      this.away.x = this.calm || this.elapsed < 0.4 ? 0 : (this.width / at.unit) * 1.2;
    }
    this.layPaint(at, frame);
    this.mark(at, frame);
  }

  // ---- From pixels to the ground ------------------------------------------------------------------

  /** The place on the ground that shows at this pixel. */
  private readonly onGround = (x: number, y: number): readonly [x: number, z: number] => {
    const { unit } = this.at!;
    const up = (this.height / 2 - y) / unit;
    const near = (DISTANCE * SIN) / (DISTANCE * SIN - up * COS);
    return [((x - this.width / 2) / unit) * near, (-up * near) / SIN];
  };
  /** The line of a street over the ground, from one corner to the other. */
  private line(
    at: PaintLayout,
    street: Street,
    from: number,
  ): readonly (readonly [number, number])[] {
    // prettier-ignore
    return Array.from({ length: PIECES + 1 }, (_, n) => {
      const t = n / PIECES;
      const { x, y } = pointOn(at, street, street.a === from ? t : 1 - t);
      return this.onGround(x, y);
    });
  }
  /** A band along this line. With colours it runs from the first to the second. */
  private band(
    line: readonly (readonly [number, number])[],
    wide: number,
    high: number,
    colors?: readonly [string, string],
  ) {
    // prettier-ignore
    const place: number[] = [];
    const normal: number[] = [];
    const tint: number[] = [];
    const index: number[] = [];
    const [from, to] = [new Color(colors?.[0]), new Color(colors?.[1])];
    line.forEach(([x, z], n) => {
      const [bx, bz] = line[Math.max(0, n - 1)]!;
      const [cx, cz] = line[Math.min(line.length - 1, n + 1)]!;
      const long = Math.hypot(cx - bx, cz - bz) || 1;
      const [sx, sz] = [(-(cz - bz) / long) * (wide / 2), ((cx - bx) / long) * (wide / 2)];
      place.push(x - sx, high, z - sz, x + sx, high, z + sz);
      normal.push(0, 1, 0, 0, 1, 0);
      if (colors) {
        const one = from.clone().lerp(to, n / (line.length - 1));
        tint.push(one.r, one.g, one.b, one.r, one.g, one.b);
      }
      if (n) {
        const k = n * 2;
        index.push(k - 2, k - 1, k, k - 1, k + 1, k);
      }
    });
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(place, 3));
    geometry.setAttribute('normal', new Float32BufferAttribute(normal, 3));
    if (colors) geometry.setAttribute('color', new Float32BufferAttribute(tint, 3));
    geometry.setIndex(index);
    this.geometries.add(geometry);
    return geometry;
  }
  private drop(group: Group) {
    group.traverse((one) => {
      if (one instanceof Mesh && this.geometries.delete(one.geometry)) one.geometry.dispose();
    });
    group.clear();
  }

  // ---- The town ------------------------------------------------------------------------------------

  /** The camera, the ground and the houses: new for every town and every size. */
  private arrange(at: PaintLayout, { town, number, at: trucks }: PaintFrame) {
    const { width, height, kit, plots } = this;
    aimFarCamera(this.camera, { width, height, scale: at.unit, cx: width / 2, cy: height / 2 }, { pitch: PITCH, distance: DISTANCE }); // prettier-ignore
    const key = [number, width, height, at.top].join(' ');
    if (this.built === key) return;
    this.built = key;
    this.roadsKey = '';
    this.cutShade(at);
    const side = Math.max(width, height / SIN) / at.unit / 2 + 1.5;
    Object.assign(this.sun.shadow.camera, { left: -side, right: side, top: side, bottom: -side });
    this.sun.shadow.camera.updateProjectionMatrix();
    plots.clear();
    const lit = new Map(this.stands.map(({ plot, lit }) => [`${plot.x} ${plot.y}`, lit]));
    const again = this.number === number;
    this.stands = plotsOf(town, at.turned).map((plot) => {
      const spot = at.place(plot);
      const [x, z] = this.onGround(spot.x, spot.y);
      const [grey, bright] = [false, true].map((color) => {
        const mesh = kit.bake(`${plot.kind} ${plot.look % 7} ${color}`, () => buildPlot(kit, plot, color)); // prettier-ignore
        mesh.position.set(x, 0, z);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        plots.add(mesh);
        return mesh;
      }) as [Mesh, Mesh];
      return { plot, grey, bright, lit: again ? (lit.get(`${plot.x} ${plot.y}`) ?? 0) : 0 };
    });
    const stand = (name: string, build: (kit: Kit) => Group, { x, y }: Point) => {
      const [sx, sz] = this.onGround(x, y);
      const mesh = kit.bake(name, () => build(kit));
      mesh.position.set(sx, 0, sz);
      mesh.castShadow = true;
      plots.add(mesh);
      return mesh;
    };
    for (const shop of town.shops) stand('shop', buildShop, at.corners[shop]!);
    if (town.goal !== undefined) stand('flag', buildFlag, at.corners[town.goal]!);
    for (const mouth of town.tunnel ?? []) stand('mouth', buildMouth, at.corners[mouth]!);
    this.key = this.bar = undefined;
    if (town.gate) {
      this.key = stand('key', buildKey, at.corners[town.gate.key]!);
      const street = town.streets[town.gate.street]!;
      const [a, middle, b] = [0.45, 0.5, 0.55].map((t) => pointOn(at, street, t)) as [Point, Point, Point]; // prettier-ignore
      const [[ax, az], [bx, bz]] = [this.onGround(a.x, a.y), this.onGround(b.x, b.y)];
      const posts = stand('posts', buildPosts, middle);
      const bar = stand('bar', buildBar, middle);
      posts.rotation.y = bar.rotation.y = Math.atan2(-(bz - az), bx - ax);
      bar.rotation.order = 'YXZ';
      // It turns around its own end, at the first post.
      bar.translateZ(-0.18);
      bar.position.y = 0.15;
      this.bar = bar;
    }
    while (this.trucks.length < trucks.length) {
      const truck = new PaintTruck(kit);
      truck.scale.setScalar(TRUCK);
      this.trucks.push(truck);
      this.town.add(truck);
    }
    if (!again) this.green = 0;
  }

  /** The white streets with their kerbs, the corners, the arrows and what is only planned. */
  private layRoads(at: PaintLayout, { town, streets }: PaintFrame) {
    const key = `${this.built} ${streets.join()}`;
    if (this.roadsKey === key) return;
    this.roadsKey = key;
    const { kit, roads } = this;
    this.drop(roads);
    const wide = (at.road / at.unit) * 1.0;
    const add = (geometry: BufferGeometry, color: string) => {
      const mesh = new Mesh(geometry, kit.mat(color, { roughness: 0.95 }));
      mesh.receiveShadow = true;
      roads.add(mesh);
      return mesh;
    };
    const floor = new Mesh(kit.plane, this.ground);
    floor.rotation.x = -Math.PI / 2;
    floor.scale.set(60, 60, 1);
    floor.position.y = -0.03;
    floor.receiveShadow = true;
    roads.add(floor);
    const disc = (x: number, z: number, r: number, y: number, color: string) => {
      const mesh = new Mesh(kit.disc, kit.mat(color, { roughness: 0.95 }));
      mesh.rotation.x = -Math.PI / 2;
      mesh.scale.setScalar(r);
      mesh.position.set(x, y, z);
      mesh.receiveShadow = true;
      roads.add(mesh);
      return mesh;
    };
    const river = riverLine(at, town);
    if (river)
      for (const [much, high, color] of [
        [0.42, -0.014, LOOK.shore],
        [0.34, -0.008, LOOK.river],
      ] as const)
        add(this.band(river.map(({ x, y }) => this.onGround(x, y)), much, high), color); // prettier-ignore
    town.streets.forEach((street, n) => {
      const how = streets[n]!;
      const line = this.line(at, street, street.a);
      if (how === 'gone') return;
      const closing = town.choice?.kind === 'close';
      if (how === 'plan' && !closing) {
        // Only planned: dashes in the sand
        for (let k = 1; k < PIECES - 1; k += 4)
          add(this.band(line.slice(k, k + 3), wide * 0.8, 0.012), LOOK.works);
        return;
      }
      add(this.band(line, wide + 0.07, town.lake ? 0.05 : 0.004), LOOK.kerb);
      add(this.band(line, wide, town.lake ? 0.06 : 0.01), roadOf(town, n));
      if (how === 'plan') {
        // It could be closed: cones stand on it
        for (const k of [7, 11, 15]) {
          const [x, z] = line[k]!;
          const cone = kit.bake('cone', () => buildCone(kit));
          cone.position.set(x, 0.01, z);
          cone.castShadow = true;
          roads.add(cone);
        }
      }
      const color = town.colors?.[n];
      if (color !== undefined || town.last === n)
        for (const k of [6, 11, 16]) {
          const [x, z] = line[k]!;
          const shape = color === undefined ? 'star' : color ? 'square' : 'spot';
          const tone = color === undefined ? LOOK.star : TWO[color].sign;
          const sign = new Mesh(
            kit.shape(shape, () => signShape(shape)),
            kit.mat(tone),
          );
          sign.position.set(x, 0.034, z);
          sign.scale.setScalar(wide * 0.36);
          roads.add(sign);
        }
      if (street.oneWay)
        for (const k of [7, 11, 15]) {
          const [[x, z], [nx, nz]] = [line[k - 1]!, line[k + 1]!];
          const arrow = new Mesh(kit.shape('arrow', arrowShape), kit.mat(LOOK.ink));
          arrow.position.set((x + nx) / 2, 0.034, (z + nz) / 2);
          arrow.rotation.y = Math.atan2(-(nz - z), nx - x);
          arrow.scale.setScalar(wide * 0.62);
          roads.add(arrow);
        }
    });
    for (const { x, y } of at.corners) {
      const [px, pz] = this.onGround(x, y);
      if (town.lake) {
        const isle = new Mesh(kit.cylinder, this.isles);
        isle.scale.set(0.36, 0.08, 0.36);
        isle.position.set(px, 0, pz);
        isle.receiveShadow = true;
        roads.add(isle);
        disc(px, pz, 0.41, -0.015, LOOK.shore);
      }
      const high = town.lake ? 0.062 : 0.012;
      disc(px, pz, at.plaza / at.unit + 0.035, high - 0.006, LOOK.kerb);
      disc(px, pz, at.plaza / at.unit, high, LOOK.plaza);
    }
  }

  /** One band of paint for every street that has been driven; it comes out from under the drum. */
  private layPaint(at: PaintLayout, { town, trail, at: trucks }: PaintFrame) {
    const { lanes } = this;
    const same = this.painted.length && this.painted[0]!.mesh.userData['key'] === this.built;
    let keep = 0;
    if (same)
      while (keep < this.painted.length && keep < trail.length && this.painted[keep]!.step.street === trail[keep]!.street && this.painted[keep]!.step.truck === trail[keep]!.truck) keep++; // prettier-ignore
    for (const { mesh, caps } of this.painted.splice(keep)) {
      for (const one of [mesh, ...caps]) one.removeFromParent();
      if (this.geometries.delete(mesh.geometry)) mesh.geometry.dispose();
    }
    if (!same) this.drop(lanes);
    for (let n = keep; n < trail.length; n++) {
      const step = trail[n]!;
      const k = trail.slice(0, n).filter(({ truck }) => truck === step.truck).length;
      const line = this.line(at, town.streets[step.street]!, step.from);
      const plain = step.over || town.colors;
      const colors = [laneOf(town, step, k, trucks.length), laneOf(town, step, plain ? k : k + 1, trucks.length)] as const; // prettier-ignore
      // A plank lies on the paint and is not as wide as the street.
      const high = (step.over ? 0.04 : 0.016) + (town.lake ? 0.055 : 0);
      const wide = (at.road / at.unit) * (step.over ? 0.6 : 1);
      const mesh = new Mesh(this.band(line, wide, high, colors), this.wet);
      mesh.receiveShadow = true;
      mesh.userData['key'] = this.built;
      const cap = (place: number, end: 0 | 1): Mesh => {
        const one = new Mesh(this.kit.disc, this.kit.mat(colors[end], { roughness: 0.32 }));
        one.rotation.x = -Math.PI / 2;
        one.scale.setScalar(wide / 2);
        one.position.set(line[place]![0], high + 0.001, line[place]![1]);
        one.receiveShadow = true;
        return one;
      };
      const caps = [cap(0, 0), cap(PIECES, 1)] as const;
      lanes.add(mesh, ...caps);
      this.painted.push({ mesh, caps, step });
    }
    trucks.forEach((_, truck) => {
      const own = trail.filter((step) => step.truck === truck).length;
      // Back again: the truck stands at the beginning of the street at once, and the paint is gone.
      this.done[truck] = Math.min(this.done[truck]!, own);
    });
  }

  /** Rings round the corners where it can go on. */
  private mark(at: PaintLayout, { next }: PaintFrame) {
    const { marks, kit } = this;
    const shape = kit.shape('ring', () => new RingGeometry(0.82, 1, 32).rotateX(-Math.PI / 2));
    while (marks.children.length < at.corners.length) marks.add(new Mesh(shape, this.ring));
    marks.children.forEach((ring, n) => {
      const corner = at.corners[n];
      // They stay as bright in the shadow as in the sun.
      ring.renderOrder = 32;
      ring.visible = !!corner && next.includes(n);
      if (!corner) return;
      const [x, z] = this.onGround(corner.x, corner.y);
      ring.position.set(x, 0.1, z);
    });
  }

  // ---- The sky ---------------------------------------------------------------------------------------

  private buildSky() {
    const { kit, rainCloud, bow, sky } = this;
    const puffs = kit.bake('cloud', () => {
      const all = new Group();
      const mat = kit.mat('#8794b0');
      for (const [x, y, z, r] of [
        [0, 0, 0, 0.75],
        [-0.8, -0.1, 0.1, 0.55],
        [0.85, -0.12, 0, 0.6],
        [0.35, 0.3, -0.2, 0.6],
        [-0.4, 0.22, -0.1, 0.5],
        [1.4, -0.2, 0.1, 0.35],
        [-1.3, -0.2, 0, 0.35],
      ] as const)
        all.add(kit.blob(mat, r, r * 0.75, r * 0.8, x, y, z));
      return all;
    });
    puffs.castShadow = true;
    rainCloud.add(puffs);
    rainCloud.visible = false;
    RAINBOW.filter((_, n) => n % 2 === 0).forEach((color, n) => {
      const material = new MeshBasicMaterial({ color, transparent: true, opacity: 0, toneMapped: false, depthWrite: false }); // prettier-ignore
      const arc = new Mesh(kit.shape(`arc ${n}`, () => new TorusGeometry(1 - n * 0.045, 0.024, 10, 72, Math.PI)), material); // prettier-ignore
      this.arch.push(material);
      bow.add(arc);
    });
    bow.visible = false;
    this.rain.visible = false;
    this.rain.frustumCulled = false;
    this.rain.renderOrder = 31;
    sky.add(rainCloud, bow, this.rain, this.shade);
  }

  /** The shadow has to be as big as the picture, with what shows behind the bars. */
  private cutShade({ unit }: PaintLayout) {
    const { shade, camera, width, height } = this;
    const { left, right, top, bottom } = this.around;
    this.drop(shade);
    this.tints.forEach((tint, n) => {
      const outline = shadowOutline((width + left + right) / unit + 2, (height + top + bottom) / unit, 1, n ? 0 : RIM); // prettier-ignore
      const geometry = new ShapeGeometry(new Shape(outline.map(([x, y]) => new Vector2(x, -y))));
      this.geometries.add(geometry);
      const sheet = new Mesh(geometry, tint);
      sheet.renderOrder = 30 + n * 0.1;
      sheet.frustumCulled = false;
      shade.add(sheet);
    });
    // Before the camera, so that one unit is as long as on the ground in the middle.
    shade.rotation.copy(camera.rotation);
    shade.scale.setScalar(GLASS);
  }

  // ---- Every frame -------------------------------------------------------------------------------------

  protected update(dt: number, t: number) {
    const { state, at, calm, spray, town: page } = this;
    if (!state || !at) return;
    const { frame } = state;
    const { mood, trail, town, turn } = frame;
    const party = mood === 'party';
    const glad = mood === 'glad' || party;
    const move = (from: number, to: number, speed: number) => (calm ? to : approach(from, to, speed, dt)); // prettier-ignore

    // One page is turned, and the next one comes.
    this.away.x = mood === 'leaves' && !calm ? this.away.x - dt * 26 : move(this.away.x, 0, 7);
    page.position.x = this.away.x;

    // The trucks drive along what has been drawn, one after the other piece by piece.
    const wetUpTo = new Map<number, number>();
    this.trucks.forEach((truck, n) => {
      const corner = frame.at[n];
      truck.visible = corner !== undefined && corner !== null;
      if (corner === undefined || corner === null) return;
      const own = trail.filter((step) => step.truck === n);
      const before = this.done[n]!;
      const behind = own.length - before;
      this.done[n] = calm ? own.length : Math.min(own.length, before + dt * SPEED * (1 + Math.max(0, behind - 1) * 1.5)); // prettier-ignore
      const done = this.done[n]!;
      const k = Math.min(Math.floor(done), own.length - 1);
      const part = clamp01(done - k);
      let [x, z] = this.onGround(at.corners[corner]!.x, at.corners[corner]!.y);
      if (own.length) {
        const step = own[k]!;
        const street = town.streets[step.street]!;
        const place = (share: number) => {
          const p = pointOn(at, street, street.a === step.from ? share : 1 - share);
          return this.onGround(p.x, p.y);
        };
        [x, z] = place(part);
        const [ax, az] = place(Math.max(0, part - 0.06));
        const [bx, bz] = place(Math.min(1, part + 0.06));
        const goal = Math.atan2(-(bz - az), bx - ax);
        const off = Math.atan2(Math.sin(goal - this.heading[n]!), Math.cos(goal - this.heading[n]!)); // prettier-ignore
        this.heading[n] = this.heading[n]! + (calm ? off : off * (1 - Math.exp(-14 * dt)));
      }
      this.rolled[n] = this.rolled[n]! + (done - before);
      trail.forEach((step, m) => {
        if (step.truck !== n) return;
        const nth = own.indexOf(step);
        wetUpTo.set(m, clamp01(done - nth));
      });
      // Who is next stands out: it bobs, and the other one waits.
      const drives = behind > 0.02;
      const hop = !calm && frame.at.length > 1 && n === turn && !drives && !glad ? Math.abs(Math.sin(t * 4)) * 0.06 : 0; // prettier-ignore
      // Out of the other end of the tunnel it comes bit by bit.
      const under = drives && !!town.tunnel && k > 0 && own[k]!.from !== own[k - 1]!.to;
      const out = under && !calm ? Math.min(1, 0.25 + part * 3) : 1;
      const together = !drives && frame.at.some((other, m) => m !== n && other === corner);
      this.aside[n] = move(this.aside[n]!, together ? (n ? 0.19 : -0.19) : 0, 6);
      const buzz = mood === 'stuck' && !calm && !drives ? Math.sin(t * 40) * 0.012 : 0;
      truck.position.set(x + buzz + this.aside[n]!, (town.lake ? 0.065 : 0.015) + hop, z);
      truck.rotation.y = this.heading[n]! + (glad && !calm ? Math.sin(t * 3 + n) * 0.25 : 0);
      truck.scale.setScalar(TRUCK * out * (frame.at.length > 1 && n !== turn && !glad ? 0.88 : 1));
      truck.wear(n ? '#8f8aa8' : frame.truck);
      truck.dip(drumOf(town, Math.max(0, Math.ceil(done) - (drives ? 1 : 0)), n, frame.at.length), calm ? 1 : Math.min(1, dt * 8)); // prettier-ignore
      truck.pose({ rolled: this.rolled[n]!, t: t + n * 2, mood: glad ? 'glad' : drives ? 'drive' : mood === 'stuck' ? 'stuck' : 'rest', calm }); // prettier-ignore
      if (drives && !calm) this.splash(x, z, drumOf(town, Math.floor(done), n, frame.at.length));
    });
    this.painted.forEach(({ mesh, caps }, m) => {
      const share = wetUpTo.get(m) ?? 0;
      mesh.geometry.setDrawRange(0, Math.round(share * PIECES) * 6);
      mesh.visible = caps[0].visible = share > 0;
      caps[1].visible = share === 1;
    });

    // The key is gone once the truck is there, and then the gate goes up.
    const { key, bar } = this;
    if (key && bar && town.gate) {
      const m = trail.findIndex(({ to }) => to === town.gate!.key);
      const got = frame.open && (m < 0 || (wetUpTo.get(m) ?? 0) === 1);
      key.visible = !got;
      key.position.y = 0.34 + (calm ? 0 : Math.sin(t * 2.4) * 0.04);
      key.rotation.y = calm ? 0 : Math.sin(t * 1.3) * 0.5;
      bar.rotation.x = move(bar.rotation.x, got ? -1.35 : 0, 6);
    }

    // A house gets its colour when the streets beside it have theirs.
    const isWet = (street: number) => {
      const m = trail.findIndex((step) => step.street === street);
      return m >= 0 && (wetUpTo.get(m) ?? 0) > 0.7;
    };
    const there = town.streets.flatMap((_, n) => (frame.streets[n] === 'there' ? [n] : []));
    this.stands.forEach((stand, n) => {
      const its = stand.plot.streets.filter((street) => there.includes(street));
      const lit = glad || (its.length > 0 && its.every(isWet));
      stand.lit = calm ? (lit ? 1 : 0) : clamp01(stand.lit + (lit ? dt * 2.6 : -dt * 5));
      const pop = lit ? 1 + Math.sin(stand.lit * Math.PI) * 0.28 : 1;
      const hop = glad && !calm ? Math.abs(Math.sin(t * 5 + n * 0.7)) * 0.07 : 0;
      stand.grey.visible = stand.lit < 0.5;
      stand.bright.visible = !stand.grey.visible;
      for (const mesh of [stand.grey, stand.bright]) {
        mesh.scale.setScalar(pop);
        mesh.position.y = hop;
      }
    });
    const share = there.length ? there.filter(isWet).length / there.length : 0;
    this.green = move(this.green, glad ? 1 : share * 0.45, 2.5);
    const [plain, full] = town.lake ? [LAKE, BLUE] : [PAPER, MEADOW];
    this.ground.color.lerpColors(plain, full, this.green);
    this.isles.color.lerpColors(ISLAND, ISLE, this.green);

    if (!calm) {
      const pulse = 1 + Math.sin(t * 5) * 0.08;
      this.marks.children.forEach((ring) => ring.scale.setScalar((at.plaza / at.unit) * 1.5 * pulse)); // prettier-ignore
      this.ring.opacity = 0.7 + Math.sin(t * 5) * 0.2;
    } else this.marks.children.forEach((ring) => ring.scale.setScalar((at.plaza / at.unit) * 1.5));
    this.marks.visible = !glad && mood !== 'leaves';

    this.weather(state, at, dt, t, glad);
    if (glad && !calm && t > this.nextBits) this.confetti(t, party);
    spray.update(dt);
  }

  /** The rain cloud comes closer; when it is there, it rains. After the work the sun makes a rainbow. */
  private weather(
    { frame, cloud, timed }: PaintState,
    at: PaintLayout,
    dt: number,
    t: number,
    glad: boolean,
  ) {
    // prettier-ignore
    const { rainCloud, bow, calm, width, height } = this;
    const move = (from: number, to: number, speed: number) => (calm ? to : approach(from, to, speed, dt)); // prettier-ignore
    const wide = width / at.unit;
    const tall = height / at.unit;
    this.cloud = followGone(this.cloud, cloud, dt, calm);
    const { left, right, top } = this.around;
    const front = frontAt(this.cloud, -left / at.unit, (width + right) / at.unit, 1) - wide / 2;
    const { shade } = this;
    shade.visible = this.cloud > 0;
    // The sheet lies in the picture: its corner is the upper left one.
    const [x, y] = [front * GLASS, (tall / 2 + top / at.unit) * GLASS];
    shade.position.set(x, SIN * AWAY + y * COS, COS * AWAY - y * SIN);
    rainCloud.visible = timed && (!glad || frame.rains);
    rainCloud.position.set(Math.min(0, front - 0.6), 3.2, -tall * 0.5 - 1.4);
    rainCloud.scale.setScalar(Math.min(1.1, wide * 0.16));
    this.sun.intensity = move(this.sun.intensity, frame.rains ? 1.6 : 1.9, 3);
    const drops = frame.rains ? DROPS : calm ? 0 : dropsAt(Math.min(0.99, this.cloud), DROPS);
    this.rain.visible = drops > 0;
    this.rain.count = drops;
    if (drops) this.pour(calm ? 0 : t, wide, tall, frame.rains ? wide * 0.55 : front - 0.1);
    this.rainbow = calm ? (glad && !frame.rains ? 1 : 0) : clamp01(this.rainbow + (glad && !frame.rains ? dt * 1.4 : -dt * 4)); // prettier-ignore
    bow.visible = this.rainbow > 0.01;
    const size = Math.min(wide * 0.46, tall * 0.72);
    bow.scale.set(size, size * easeOutBack(this.rainbow), size);
    // It stands behind the town and leans back, so it can be seen from above.
    bow.position.set(0, 0.05, -tall * 0.28);
    bow.rotation.x = -0.55 + (calm ? 0 : Math.sin(t) * 0.01);
    for (const material of this.arch) material.opacity = this.rainbow * 0.8;
  }

  /** Every drop falls again and again, each time in another place. */
  private pour(t: number, wide: number, tall: number, end: number) {
    const { rain } = this;
    for (let n = 0; n < DROPS; n++) {
      const time = t / FALLS + n * 0.618;
      const fall = Math.floor(time);
      const any = (k: number) => Math.abs(Math.sin((n + 1) * k + fall * 7.13) * 4375.5) % 1;
      // Only where the shadow is already.
      const start = -wide * 0.55;
      const [x, z] = [start + any(12.9) * (end - start), (any(78.2) - 0.5) * tall * 1.5];
      ONE_DROP.makeScale(0.013, 0.28, 0.013).setPosition(x, 3.4 * (1 - (time % 1)), z);
      rain.setMatrixAt(n, ONE_DROP);
    }
    rain.instanceMatrix.needsUpdate = true;
  }
  private splash(x: number, z: number, color: string) {
    if (Math.random() > 0.35) return;
    const spec = this.spray.spec.reset();
    spec.shape = ParticleShape.Disc;
    spec.cover = 1;
    spec.life = 0.45;
    spec.size = 0.07;
    spec.color.set(color);
    this.spray.emit(x + this.away.x, 0.12, z, (Math.random() - 0.5) * 1.6, 1.3, (Math.random() - 0.5) * 1.6); // prettier-ignore
  }
  private confetti(t: number, party: boolean) {
    this.nextBits = t + (party ? 0.05 : 0.1);
    const { width, height, at } = this;
    const spec = this.spray.spec.reset();
    spec.shape = ParticleShape.Crumb;
    spec.cover = 1;
    spec.life = 2.6;
    spec.size = 0.13;
    spec.fall = 1.1;
    spec.drag = 0.6;
    spec.curl = 0.6;
    spec.curlRate = 1.3;
    spec.color.set(CONFETTI[Math.floor(Math.random() * CONFETTI.length)]!);
    this.spray.emit((Math.random() - 0.5) * (width / at!.unit), 4, (Math.random() - 0.6) * (height / at!.unit) * 1.2, (Math.random() - 0.5) * 0.4, -1.2, 0); // prettier-ignore
  }

  override dispose() {
    super.dispose();
    this.spray.dispose();
    this.rain.dispose();
    for (const geometry of this.geometries) geometry.dispose();
    for (const material of [
      ...this.tints,
      this.ground,
      this.isles,
      this.wet,
      this.wetAir,
      this.ring,
      ...this.arch,
    ])
      material.dispose();
    for (const truck of this.trucks) truck.free();
    this.kit.dispose();
  }
}
const [PAPER, MEADOW, LAKE, BLUE, ISLAND, ISLE] = [LOOK.paper, LOOK.meadow, LOOK.lake, LOOK.blue, LOOK.island, LOOK.isle].map((one) => new Color(one)) as [Color, Color, Color, Color, Color, Color]; // prettier-ignore

/** A star, a square on its tip or a round spot, flat on the street and one unit from middle to edge. */
function signShape(kind: 'star' | 'square' | 'spot'): BufferGeometry {
  const points = kind === 'star' ? 10 : kind === 'square' ? 4 : 20;
  const place = [0, 0, 0];
  for (let n = 0; n < points; n++) {
    const turn = (n / points) * Math.PI * 2 + Math.PI / 2;
    const r = kind === 'star' ? (n % 2 ? 0.55 : 1.25) : kind === 'square' ? 1.1 : 0.85;
    place.push(Math.cos(turn) * r, 0, -Math.sin(turn) * r);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(place, 3));
  geometry.setAttribute('normal', new Float32BufferAttribute(place.map((_, n) => (n % 3 === 1 ? 1 : 0)), 3)); // prettier-ignore
  geometry.setIndex(
    Array.from({ length: points }, (_, n) => [0, n + 1, ((n + 1) % points) + 1]).flat(),
  );
  return geometry;
}
/** An arrow head that lies on the street and points along +x. */
function arrowShape(): BufferGeometry {
  const geometry = new BufferGeometry();
  const points = [[-0.35, -0.5], [0.15, -0.5], [0.5, 0], [0.15, 0.5], [-0.35, 0.5], [0, 0]]; // prettier-ignore
  geometry.setAttribute('position', new Float32BufferAttribute(points.flatMap(([x, z]) => [x!, 0, z!]), 3)); // prettier-ignore
  geometry.setAttribute(
    'normal',
    new Float32BufferAttribute(
      points.flatMap(() => [0, 1, 0]),
      3,
    ),
  );
  geometry.setIndex([0, 5, 1, 1, 5, 2, 2, 5, 3, 3, 5, 4]);
  return geometry;
}
