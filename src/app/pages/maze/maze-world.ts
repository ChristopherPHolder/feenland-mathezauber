import {
  AdditiveBlending,
  Color,
  Float32BufferAttribute,
  Group,
  HemisphereLight,
  type Material,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  RingGeometry,
} from 'three';
import { seeded } from '../../core/random';
import { made } from '../../shared/bits/bits-solid';
import { aimFarCamera } from '../../shared/three/far-camera';
import { approach, clamp01, easeOutBack, EventCounter, smooth } from '../../shared/three/motion';
import { Snores } from '../../shared/three/snores';
import { LightPool } from '../../shared/three/light-pool';
import { ParticleShape, ParticleSystem } from '../../shared/three/particles';
import type { Spread } from '../../shared/three/spread';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { followGone, goneOf } from '../../shared/three/time-gone';
import { Kit } from '../../shared/three/toy-kit';
import { apart, lineOf } from './maze-board';
import { type MazeFrame, PACE, SLIDE, walkSeconds } from './maze-frame';
import {
  DISTANCE,
  EDGE,
  type Layout,
  layoutFor,
  outside,
  PITCH,
  type Spot,
  spotOf,
} from './maze-layout';
import { HIGH, LOOK, OWN, SPINES } from './maze-look';
import { bookBits, catBits, hareBits, moleBits } from './maze-pictures';
import {
  buildBookcase,
  buildFurniture,
  buildHatch,
  buildPiece,
  buildPlanks,
  buildRim,
  buildWays,
  buildWing,
  FURNITURE,
} from './maze-props';
import { lightRadius } from './maze-sleep';
import { Sleepers } from './maze-sleepers';

export interface MazeState {
  readonly frame: MazeFrame;
  readonly timed: boolean;
}

const NEVER = -100;
const COS = Math.cos(PITCH);
/** Figures are drawn four units high; here a mole fits on a way. */
const FOLK = 0.225;
const BOOK = 0.15;
const CAT = 0.2;
/** They look up a little, so everybody can see their faces. */
const LEAN = -0.62;
const LOOKS = [0, 0, 1, 0, 2, 0, 3];
const FLYERS = 16;

/** Light on the floor: bright in the middle, nothing at the edge. */
const buildPool = () => {
  const disc = new RingGeometry(0, 1.35, 40, 8).rotateX(-Math.PI / 2);
  const at = disc.getAttribute('position');
  const light = Array.from({ length: at.count }, (_, n) => {
    const left = 1 - Math.min(1, Math.hypot(at.getX(n), at.getZ(n)) / 1.35);
    return [left * left, left * left, left * left];
  });
  return disc.setAttribute('color', new Float32BufferAttribute(light.flat(), 3));
};

/** One piece of floor on its way from here to there. */
interface Piece {
  readonly group: Group;
  readonly walls: Mesh;
  readonly ways: Mesh;
  open: number;
  from: Spot;
  to: Spot;
  at: number;
  /** It goes round over everybody's heads, or it leaves for good. */
  path: 'slide' | 'round' | 'out';
  glow: number;
}
interface Person {
  readonly group: Group;
  readonly figure: Mesh;
  tile: number;
  cells: readonly number[];
  walkAt: number;
  /** Where it jumped off, when its piece fell out of the library. */
  from: Spot | null;
  hopAt: number;
  /** Where it stood last, and which way it looks. */
  now: Spot;
  facing: number;
}

/** The library: a floor of pieces in a warm old hall, seen from above. */
export class MazeWorld extends Stage implements StateWorld<MazeState> {
  private readonly kit = new Kit();
  private readonly hall = new Group();
  private readonly floor = new Group();
  private readonly lamp = new HemisphereLight('#ffe9c9', '#7a4a34', 1.5);
  private readonly fx = new ParticleSystem({ capacity: 360 });
  private readonly pieces = new Map<number, Piece>();
  private leavers: Piece[] = [];
  private people: Person[] = [];
  private books: { readonly group: Group; readonly mesh: Mesh; readonly key: string; since: number }[] = []; // prettier-ignore
  private readonly flyers: { readonly group: Group; readonly wings: readonly Mesh[] }[] = [];
  private readonly glows: MeshBasicMaterial[] = [];
  /** The ways as they are, near the mole, and near the book. */
  private readonly plain = new MeshStandardMaterial({ color: LOOK.way, roughness: 0.9 });
  private readonly near = new MeshStandardMaterial({ color: LOOK.near, emissive: LOOK.near, emissiveIntensity: 0.5, roughness: 0.9 }); // prettier-ignore
  private readonly far = new MeshStandardMaterial({ color: LOOK.far, emissive: LOOK.far, emissiveIntensity: 0.45, roughness: 0.9 }); // prettier-ignore
  private readonly bar = new MeshBasicMaterial({ color: LOOK.near, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }); // prettier-ignore
  private readonly line = new Mesh(this.kit.plane, this.bar);
  private at: Layout = layoutFor(0, 0, 3);
  private state?: MazeState;
  private sized = false;
  private shape = '';
  private number = -1;
  private bornAt = NEVER;
  private walkN = 0;
  private partyAt = NEVER;
  private readonly noes = new EventCounter();
  private noAt = NEVER;
  private night = 0;
  private gone = 0;
  private readonly sleepers = new Sleepers(this.kit);
  private readonly pool = new LightPool({ dark: '#0d1030', warm: '#ffb84a', soft: 0.3 });
  private nextBits = 0;
  private cat: Mesh | null = null;
  private readonly purrs = new Snores(1, { color: '#ffffff', pitch: PITCH });

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { background: LOOK.hall, toneMapping: 'neutral', shadows: true, shadowSoftness: 3 }); // prettier-ignore
    const { scene, sun, fill } = this;
    sun.color.set('#fff0d0');
    sun.position.set(-6, 15, 6);
    Object.assign(sun.shadow.camera, { near: 1, far: 50 });
    sun.shadow.bias = -0.0015;
    sun.shadow.mapSize.set(2048, 2048);
    fill.intensity = 0.4;
    this.line.rotation.x = -Math.PI / 2;
    this.line.position.y = 0.04;
    this.line.renderOrder = 3;
    scene.add(
      this.lamp,
      this.hall,
      this.floor,
      this.line,
      this.fx,
      this.sleepers,
      this.pool,
      this.purrs,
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
  setState(state: MazeState) {
    this.state = state;
    if (!this.sized) return;
    const { frame, timed } = state;
    const shape = [
      this.width,
      this.height,
      frame.size,
      frame.gates.length,
      timed,
      ...Object.values(this.around),
    ].join(' ');
    if (shape !== this.shape) {
      this.shape = shape;
      this.furnish(frame, timed);
    }
    const fresh = frame.number !== this.number;
    if (fresh) this.clear(frame);
    this.lay(frame, fresh);
    this.meet(frame, fresh);
    this.shelve(frame);
    if (this.noes.take(frame.noes)) this.noAt = this.elapsed;
    if (frame.mood === 'party' && this.partyAt === NEVER) this.partyAt = this.elapsed;
    if (frame.mood !== 'party') this.partyAt = NEVER;
  }

  // ---- The hall ----------------------------------------------------------------------------------------

  private furnish({ size, gates }: MazeFrame, timed: boolean) {
    const { kit, hall, width, height } = this;
    this.at = layoutFor(width, height, size, { timed });
    const { scale, cy } = this.at;
    this.sleepers.settle(this.at, gates, timed);
    this.pool.around = this.around;
    aimFarCamera(this.camera, this.at, { pitch: PITCH, distance: DISTANCE });
    // What can be seen, behind the bars and the desk as well.
    const { top, right, bottom, left } = this.around;
    const [west, east] = [left, right].map((more) => (width / 2 + more) / scale + 0.6) as [number, number]; // prettier-ignore
    const back = (cy + top) / scale / Math.sin(PITCH) + 0.4;
    const front = (height - cy + bottom) / scale / Math.sin(PITCH);
    const side = Math.max(west, east, back, front) + 1.5;
    Object.assign(this.sun.shadow.camera, { left: -side, right: side, top: side, bottom: -side });
    this.sun.shadow.camera.updateProjectionMatrix();
    hall.clear();
    for (const glow of this.glows.splice(0)) glow.dispose();
    const put = (mesh: Mesh, x: number, y: number, z: number, turn = 0) => {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.position.set(x, y, z);
      mesh.rotation.y = turn;
      hall.add(mesh);
      return mesh;
    };
    const reach = Math.ceil(side / 2) * 2 + 2;
    const planks = put(kit.bake(`planks ${reach}`, () => buildPlanks(kit, reach, reach)), 0, -0.24, 0); // prettier-ignore
    planks.castShadow = false;
    put(
      kit.bake(`rim ${size}`, () => buildRim(kit, size)),
      0,
      0,
      0,
    );
    const random = seeded(size * 7 + 1);
    const edge = size / 2 + EDGE;
    // A wall of books at the back, where there is room for one.
    const wall = -back - 0.35;
    const gap = -edge - wall;
    if (gap > 1.2)
      for (let x = -Math.ceil(west / 1.3) * 1.3, n = 0; x <= east + 1.3; x += 1.3, n++)
        put(
          kit.bake(`case ${n % 4}`, () => buildBookcase(kit, n % 4)),
          x,
          -0.24,
          wall,
        );
    // On a phone the floor is small: then only a few things stand about.
    const step = Math.max(1.35, 92 / scale);
    for (let x = -Math.ceil(west / step) * step; x <= east + 0.3; x += step)
      for (let z = -back + (gap > 1.2 ? 1.1 : 0.3); z <= front + 0.4; z += step) {
        const [px, pz] = [x + (random() - 0.5) * step * 0.4, z + (random() - 0.5) * step * 0.4];
        const look = Math.floor(random() * FURNITURE);
        if (Math.max(Math.abs(px), Math.abs(pz)) < edge + 0.42 || random() < 0.12) continue;
        if (this.sleepers.taken(px, pz)) continue;
        // Nothing tall stands in front of the floor, where it would hide the arrows.
        const kind = pz > 0 && Math.abs(px) < edge + 0.6 ? look % 3 : look;
        put(kit.bake(`thing ${kind}`, () => buildFurniture(kit, kind)), px, -0.24, pz, kind < 3 || kind === 5 ? random() * 3 : (random() - 0.5) * 1.1); // prettier-ignore
        if (kind === 3) this.shimmer(px, pz);
      }
  }
  /** The light of a lamp on the floor round it. */
  private shimmer(x: number, z: number) {
    const glow = new MeshBasicMaterial({ color: '#ffb84a', vertexColors: true, transparent: true, opacity: 0.4, blending: AdditiveBlending, depthWrite: false, toneMapped: false }); // prettier-ignore
    this.glows.push(glow);
    const disc = new Mesh(this.kit.shape('pool', buildPool), glow);
    disc.position.set(x, -0.225, z);
    disc.renderOrder = 1;
    this.hall.add(disc);
  }

  // ---- The pieces ------------------------------------------------------------------------------------------

  private clear(frame: MazeFrame) {
    this.number = frame.number;
    this.bornAt = this.elapsed;
    this.walkN = frame.walk.n;
    for (const { group } of [...this.pieces.values(), ...this.leavers]) group.removeFromParent();
    this.pieces.clear();
    this.leavers = [];
    for (const { group } of this.people) group.removeFromParent();
    this.people = [];
    for (const { group } of this.books) group.removeFromParent();
    this.books = [];
    this.cat = null;
    this.purrs.at(0, 0, 0, 0, 0);
  }
  private walls(id: number, open: number): Mesh {
    const { kit } = this;
    const look = LOOKS[id % LOOKS.length]!;
    const mesh = kit.bake(`piece ${open} ${look}`, () => buildPiece(kit, open, look));
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }
  private ways(open: number, wide: number, material: Material): Mesh {
    const { kit } = this;
    const mesh = kit.bake(`ways ${open} ${wide}`, () => buildWays(kit, open, wide));
    mesh.material = material;
    mesh.receiveShadow = true;
    return mesh;
  }
  private lay(frame: MazeFrame, fresh: boolean) {
    const now = this.elapsed;
    const here = new Set(frame.tiles.map(({ id }) => id));
    const gate = frame.push?.gate;
    const settled = fresh || this.calm;
    for (const [id, piece] of this.pieces) {
      if (here.has(id)) continue;
      this.pieces.delete(id);
      if (!gate || settled) {
        piece.group.removeFromParent();
        continue;
      }
      Object.assign(piece, { from: this.placeOf(piece), to: outside(this.at, gate, 'out'), at: now, path: 'out' }); // prettier-ignore
      this.leavers.push(piece);
    }
    frame.tiles.forEach(({ id, open }, cell) => {
      const spot = spotOf(this.at, cell);
      const old = this.pieces.get(id);
      if (old) {
        if (old.to.x === spot.x && old.to.z === spot.z) return;
        const far = Math.abs(old.to.x - spot.x) + Math.abs(old.to.z - spot.z) > 1.5;
        const from = settled ? spot : this.placeOf(old);
        Object.assign(old, { from, to: spot, at: settled ? NEVER : now, path: far ? 'round' : 'slide' }); // prettier-ignore
        return;
      }
      const group = new Group();
      const walls = this.walls(id, open);
      const seam = this.ways(open, 0.045, this.kit.mat(LOOK.edge));
      seam.position.y = 0.002;
      const ways = this.ways(open, 0, this.plain);
      ways.position.y = 0.007;
      group.add(walls, seam, ways);
      if (frame.doors?.includes(id)) group.add(this.kit.bake('hatch', () => buildHatch(this.kit)));
      if (id === frame.cat) {
        // She lies on the shelf at the back of her piece, and that never moves.
        this.cat = made(this.kit, 'cat', catBits, true);
        this.cat.scale.setScalar(CAT);
        this.cat.position.set(0, HIGH + 0.03, -0.3);
        this.cat.rotation.x = LEAN * 0.75;
        group.add(this.cat);
        this.purrs.at(0, spot.x + 0.02, HIGH + 0.36, spot.z - 0.42, 0.24);
      }
      this.floor.add(group);
      const comes = !settled && gate;
      this.pieces.set(id, { group, walls, ways, open, from: comes ? outside(this.at, gate, 'in') : spot, to: spot, at: comes ? now : NEVER, path: 'slide', glow: 0 }); // prettier-ignore
    });
  }
  /** Where a piece is at this moment. */
  private placeOf({ from, to, at }: Piece): Spot {
    const s = smooth(clamp01((this.elapsed - at) / SLIDE));
    return { x: from.x + (to.x - from.x) * s, z: from.z + (to.z - from.z) * s };
  }

  // ---- Who is there -----------------------------------------------------------------------------------------

  private meet(frame: MazeFrame, fresh: boolean) {
    const { kit } = this;
    frame.at.forEach((tile, who) => {
      let one = this.people[who];
      if (!one) {
        const group = new Group();
        const figure = made(kit, who ? 'hare' : 'mole', who ? hareBits : moleBits, true);
        figure.scale.setScalar(FOLK);
        figure.rotation.x = LEAN;
        figure.position.z = 0.12;
        const ring = new Mesh(kit.shape('ring', () => new RingGeometry(0.17, 0.21, 32).rotateX(-Math.PI / 2)), kit.mat(OWN[who]!)); // prettier-ignore
        ring.position.y = 0.018;
        group.add(figure, ring);
        this.floor.add(group);
        one = { group, figure, tile, cells: [], walkAt: NEVER, from: null, hopAt: NEVER, now: { x: 0, z: 0 }, facing: 1 }; // prettier-ignore
        this.people[who] = one;
      }
      const walks = frame.walk.n !== this.walkN && frame.walk.who === who;
      if (walks) {
        one.cells = frame.walk.cells;
        one.walkAt = this.calm ? NEVER : this.elapsed;
      } else if (tile !== one.tile && !fresh && !this.calm) {
        one.from = one.now;
        one.hopAt = this.elapsed;
      }
      one.tile = tile;
    });
    this.walkN = frame.walk.n;
  }
  private shelve({ books }: MazeFrame) {
    const { kit } = this;
    const wanted = books.map(({ tile, kind, who }) => `${tile} ${kind} ${who}`);
    this.books = this.books.filter(({ key, group }) => {
      if (wanted.includes(key)) return true;
      group.removeFromParent();
      return false;
    });
    books.forEach(({ kind, who, shared }, n) => {
      const key = wanted[n]!;
      if (this.books.some((book) => book.key === key)) return;
      const group = new Group();
      const mesh = made(kit, `book ${kind}`, () => bookBits(kind), true);
      mesh.scale.setScalar(BOOK);
      mesh.rotation.x = LEAN * 0.8;
      const ring = new Mesh(kit.shape('halo', () => new RingGeometry(0.15, 0.2, 36).rotateX(-Math.PI / 2)), kit.mat(OWN[who], { emissive: OWN[who], emissiveIntensity: 0.6 })); // prettier-ignore
      ring.position.y = 0.02;
      group.add(mesh, ring);
      if (shared) {
        const outer = new Mesh(kit.shape('outer', () => new RingGeometry(0.2, 0.25, 36).rotateX(-Math.PI / 2)), kit.mat(OWN[1], { emissive: OWN[1], emissiveIntensity: 0.6 })); // prettier-ignore
        outer.position.y = 0.02;
        group.add(outer);
      }
      this.floor.add(group);
      this.books.push({ group, mesh, key, since: this.elapsed });
    });
  }

  // ---- Every frame ---------------------------------------------------------------------------------------

  protected update(dt: number, t: number) {
    const { state, calm, fx } = this;
    if (!state) return;
    const { frame } = state;
    this.movePieces(frame, dt, t);
    this.cat?.scale.set(CAT, CAT * (1 + (calm ? 0 : Math.sin(t * 1.7) * 0.045)), CAT);
    this.purrs.update(t, calm);
    this.people.forEach((one, who) => this.movePerson(one, who, frame, dt, t));
    this.moveBooks(frame, t);

    const { line, bar } = this;
    line.visible = !!frame.line;
    if (frame.line) {
      const across = frame.line.lie === 'row';
      const cells = lineOf(frame, frame.line).map((cell) => spotOf(this.at, cell));
      line.scale.set(across ? frame.size : 0.96, across ? 0.96 : frame.size, 1);
      line.position.set(across ? 0 : cells[0]!.x, 0.38, across ? cells[0]!.z : 0);
      bar.opacity = calm ? 0.42 : 0.38 + Math.sin(t * 4) * 0.12;
    }
    this.night = calm ? (frame.dark ? 1 : 0) : approach(this.night, frame.dark ? 1 : 0, 2.2, dt);
    this.lamp.intensity = 1.6 - this.night * 0.6;
    this.lamp.color.lerpColors(WARM, MOON, this.night);
    this.sun.intensity = 1.9 - this.night * 1.05;
    this.sun.color.lerpColors(SUN, MOON, this.night);
    for (const glow of this.glows) glow.opacity = 0.4 + this.night * 0.35 + (calm ? 0 : Math.sin(t * 3) * 0.03); // prettier-ignore
    this.gone = followGone(this.gone, goneOf(frame.light), dt, calm);
    this.sleepers.update(this.gone, frame.mood !== 'play', t, calm);
    this.pool.light(0, this.at.cx, this.at.cy, lightRadius(this.at, this.gone));
    this.pool.shine(0.62 * smooth(this.gone * 2.5));
    this.dance(frame, t);
    if (!calm && t > this.nextBits) this.dust(t, frame.mood !== 'play');
    fx.update(dt);
  }

  private movePieces(frame: MazeFrame, dt: number, t: number) {
    const { calm } = this;
    const half = (frame.size - 1) / 2;
    for (const [id, piece] of this.pieces) {
      const { group, ways, path } = piece;
      const { x, z } = this.placeOf(piece);
      const share = clamp01((t - piece.at) / SLIDE);
      const lift = path === 'round' ? Math.sin(share * Math.PI) * 1.25 : 0;
      // A new library is laid from the middle outwards.
      const wait = (Math.abs(piece.to.x) + Math.abs(piece.to.z)) / Math.max(1, half) / 6;
      const born = calm ? 1 : clamp01((t - this.bornAt - wait) / 0.42);
      group.position.set(x, lift - (1 - easeOutBack(born)) * 0.8, z);
      group.scale.setScalar(Math.max(0.001, born) * (path === 'round' ? 1 + Math.sin(share * Math.PI) * 0.12 : 1)); // prettier-ignore
      group.rotation.z = path === 'round' && !calm ? Math.sin(share * Math.PI) * 0.18 * Math.sign(piece.to.x - piece.from.x || 1) : 0; // prettier-ignore
      const near = frame.near.includes(id);
      const far = frame.far.includes(id);
      ways.material = near ? this.near : far ? this.far : this.plain;
      piece.glow = calm ? 1 : approach(piece.glow, near || far ? 1 : 0, 8, dt);
      ways.position.y = 0.007 + (near || far ? Math.sin(piece.glow * Math.PI) * 0.05 : 0);
    }
    const pulse = calm ? 0.5 : 0.45 + Math.sin(t * 4) * 0.15;
    this.near.emissiveIntensity = pulse;
    this.far.emissiveIntensity = pulse;
    this.leavers = this.leavers.filter((piece) => {
      const share = (t - piece.at) / SLIDE;
      const { x, z } = this.placeOf(piece);
      const fall = clamp01((share - 0.75) / 0.7);
      piece.group.position.set(x, -fall * 0.2, z);
      piece.group.scale.setScalar(Math.max(0.001, 1 - smooth(fall)));
      if (share < 1.5) return true;
      piece.group.removeFromParent();
      return false;
    });
  }

  private movePerson(one: Person, who: number, frame: MazeFrame, dt: number, t: number) {
    const { calm, at } = this;
    const piece = this.pieces.get(one.tile);
    const home = piece ? this.placeOf(piece) : one.now;
    let { x, z } = home;
    let up = piece?.group.position.y ?? 0;
    const walked = t - one.walkAt;
    let going = false;
    /** How much of them is to be seen: nothing while they are in the secret passage. */
    let seen = 1;
    if (walked < walkSeconds(one.cells.length)) {
      const n = Math.min(one.cells.length - 2, Math.floor(walked / PACE));
      const s = walked / PACE - n;
      const [a, b] = [spotOf(at, one.cells[n]!), spotOf(at, one.cells[n + 1]!)];
      const far = apart(at.size, one.cells[n]!, one.cells[n + 1]!);
      x = a.x + (b.x - a.x) * s;
      z = a.z + (b.z - a.z) * s;
      if (b.x !== a.x) one.facing = Math.sign(b.x - a.x);
      if (far > 1) seen = 0;
      else if (!far) {
        const down = n + 2 < one.cells.length && apart(at.size, one.cells[n + 1]!, one.cells[n + 2]!) > 1; // prettier-ignore
        seen = down ? 1 - s : s;
      }
      up = far === 1 ? Math.abs(Math.sin(s * Math.PI)) * 0.13 : (seen - 1) * 0.4;
      going = true;
    } else if (one.from) {
      const s = clamp01((t - one.hopAt) / SLIDE);
      x = one.from.x + (x - one.from.x) * smooth(s);
      z = one.from.z + (z - one.from.z) * smooth(s);
      up += Math.sin(s * Math.PI) * 1.1;
      if (s >= 1) one.from = null;
    }
    one.now = { x, z };
    // Two on one piece stand side by side.
    const shared = frame.at.length > 1 && frame.at[0] === frame.at[1] && !going;
    const born = calm ? 1 : easeOutBack(clamp01((t - this.bornAt - 0.55) / 0.35));
    const glad = frame.mood !== 'play' && frame.walk.who === who;
    const no = who === 0 && t - this.noAt < 0.5 ? Math.sin((t - this.noAt) * 26) * 0.07 : 0;
    const hop = glad && !calm ? Math.abs(Math.sin(t * 6.5)) * 0.2 : 0;
    one.group.position.set(x + (shared ? (who ? 0.17 : -0.17) : 0) + no, up + hop, z);
    one.group.scale.setScalar(Math.max(0.001, born * seen));
    const breathe = calm ? 0 : Math.sin(t * 2.2 + who) * 0.015;
    one.figure.scale.set(FOLK * (1 - breathe), FOLK * (1 + breathe), FOLK);
    one.figure.rotation.y = calm ? 0 : approach(one.figure.rotation.y, going ? one.facing * 0.5 : 0, 10, dt); // prettier-ignore
    one.figure.rotation.z = going ? Math.sin(t * 16) * 0.08 : 0;
  }

  private moveBooks(frame: MazeFrame, t: number) {
    const { calm } = this;
    frame.books.forEach(({ tile, who, shared }, n) => {
      const book = this.books.find(({ key }) => key === `${tile} ${frame.books[n]!.kind} ${who}`);
      if (!book) return;
      const piece = this.pieces.get(tile);
      const { group, mesh } = book;
      group.visible = !!piece;
      if (!piece) return;
      const { x, z } = this.placeOf(piece);
      const born = calm ? 1 : easeOutBack(clamp01((t - Math.max(book.since, this.bornAt + 0.45)) / 0.4)); // prettier-ignore
      const mine = frame.mood === 'found' && (shared || frame.walk.who === who) && frame.at[frame.walk.who] === tile; // prettier-ignore
      // Found: it is held up high, for everybody to see.
      const high = mine ? 0.86 : 0.1 + (calm ? 0 : Math.sin(t * 2.4 + n) * 0.035);
      group.position.set(x, piece.group.position.y, z - (mine ? 0.1 : 0));
      group.scale.setScalar(Math.max(0.001, born));
      mesh.position.y = calm ? high : approach(mesh.position.y, high, 9, 1 / 60);
      mesh.scale.setScalar(BOOK * (mine ? 1.45 : 1));
      mesh.rotation.y = calm ? 0 : mine ? Math.sin(t * 3) * 0.3 : Math.sin(t * 1.3 + n) * 0.22;
    });
  }

  /** The end of a round: books open like wings and fly round the hall. */
  private dance({ size }: MazeFrame, t: number) {
    const { kit, flyers, calm, partyAt } = this;
    const since = t - partyAt;
    const on = partyAt !== NEVER;
    if (on && !flyers.length)
      for (let n = 0; n < FLYERS; n++) {
        const color = SPINES[n % SPINES.length]!;
        const group = new Group();
        const wings = [1, -1].map((side) => {
          const wing = kit.bake(`wing ${color}`, () => buildWing(kit, color));
          wing.scale.x = side;
          wing.castShadow = true;
          group.add(wing);
          return wing;
        });
        this.scene.add(group);
        flyers.push({ group, wings });
      }
    flyers.forEach(({ group, wings }, n) => {
      group.visible = on;
      if (!on) return;
      const come = calm ? 1 : smooth((since - n * 0.07) / 0.9);
      const turn = (n / FLYERS) * Math.PI * 2 + (calm ? 0 : since * (0.7 + (n % 3) * 0.12));
      const far = (size / 2) * (0.45 + (n % 4) * 0.2);
      group.position.set(Math.cos(turn) * far, -0.2 + come * (1 + (n % 3) * 0.4), Math.sin(turn) * far); // prettier-ignore
      group.rotation.set(0.25, -turn, 0);
      group.scale.setScalar(Math.max(0.001, come) * 1.5);
      const flap = calm ? 0.5 : 0.35 + Math.sin(t * 11 + n) * 0.6;
      wings.forEach((wing, side) => (wing.rotation.z = side ? -flap : flap));
    });
  }

  /** Dust in the light of the lamps, and stars when a book is found. */
  private dust(t: number, glad: boolean) {
    const { fx, at, night } = this;
    this.nextBits = t + (glad ? 0.04 : 0.3);
    const spec = fx.spec.reset();
    const wide = this.width / at.scale / 2;
    if (glad) {
      const who = this.people[this.state!.frame.walk.who];
      const party = this.state!.frame.mood === 'party';
      const { x, z } = who?.now ?? { x: 0, z: 0 };
      spec.shape = ParticleShape.Sparkle;
      spec.life = 0.9;
      spec.size = 0.2;
      spec.grow = -0.5;
      spec.color.set(['#ffd23e', '#ff9db0', '#6fd0ff', '#ffffff'][Math.floor(Math.random() * 4)]!);
      const turn = Math.random() * Math.PI * 2;
      const from = party ? Math.random() * at.size * 0.6 : 0.2;
      fx.emit((party ? 0 : x) + Math.cos(turn) * from, 0.6, (party ? 0 : z) + Math.sin(turn) * from, Math.cos(turn) * 0.7, 1.1, Math.sin(turn) * 0.7); // prettier-ignore
      return;
    }
    spec.life = 4;
    spec.size = 0.05;
    spec.fadeIn = 1;
    spec.fall = -0.03;
    spec.color.set(night > 0.5 ? '#a9c4ff' : '#ffe9b0');
    fx.emit((Math.random() - 0.5) * wide * 2, 0.3 + Math.random() * COS * 2, (Math.random() - 0.5) * at.size * 1.6, 0.08, 0.04, 0.03); // prettier-ignore
  }

  override dispose() {
    super.dispose();
    this.fx.dispose();
    this.sleepers.release();
    this.purrs.geometry.dispose();
    this.purrs.material.dispose();
    this.pool.geometry.dispose();
    this.pool.material.dispose();
    for (const material of [this.plain, this.near, this.far, this.bar, ...this.glows])
      material.dispose();
    this.kit.dispose();
  }
}
const [WARM, SUN, MOON] = ['#ffe9c9', '#fff0d0', '#8fa8ff'].map((one) => new Color(one)) as [Color, Color, Color]; // prettier-ignore
