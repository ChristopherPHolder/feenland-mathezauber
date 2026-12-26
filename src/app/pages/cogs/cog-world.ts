import {
  CatmullRomCurve3,
  Color,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  type Object3D,
  RingGeometry,
  TubeGeometry,
  Vector3,
} from 'three';
import { made } from '../../shared/bits/bits-solid';
import { ball } from '../../shared/bits/bits';
import { aimFarCamera } from '../../shared/three/far-camera';
import { approach, clamp01, easeOutBack } from '../../shared/three/motion';
import { ParticleShape, ParticleSystem } from '../../shared/three/particles';
import type { Spread } from '../../shared/three/spread';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { followGone } from '../../shared/three/time-gone';
import { Kit } from '../../shared/three/toy-kit';
import { dancerBits, type Feels, hamsterBits, noteBits, paceBits, type Runs } from './cog-animals';
import { Candles } from './cog-candles';
import type { CogFrame } from './cog-frame';
import { type Peg, type Size, teethOf, type Way } from './cog-gears';
import {
  bubbleSide,
  cogLayout,
  type CogLayout,
  FLOOR,
  middleOf,
  PITCH,
  type Point,
} from './cog-layout';
import { DANCER_SIZE, hamsterSize, LOOK, WAYS } from './cog-look';
import { buildCog, buildComb, buildDish, buildDrum, buildFloor, buildPeg, buildPost, buildRoller, buildTable, COG, DRUM, lying } from './cog-props'; // prettier-ignore
import { alongBelt, arrowOutline, beltPath, type Corner, Drive, TELL, turnBy, WISH } from './cog-turn'; // prettier-ignore

export interface CogState {
  readonly frame: CogFrame;
  readonly timed: boolean;
  /** 0: the candles are new, at 1 they go out. */
  readonly evening: number;
}

const DISTANCE = 60;
const [SIN, COS] = [Math.sin(PITCH), Math.cos(PITCH)];
/** Figures look up a little, so everybody can see their faces. */
const LEAN = -0.42;
const CONFETTI = ['#ffc93c', '#ff8a66', '#5ab8e8', '#b48cf0', '#8fd05a'];
const NOTES = ['#ffc93c', '#ff9fc4', '#8fd8ff', '#c6a8ff'];
const MARKS = 14;
const DUSK = new Color('#a9b4ff');
const WARM = new Color('#fff0d8');

interface Wheel {
  readonly group: Group;
  readonly size: Size;
  readonly peg: boolean;
  /** How high its floor is. */
  readonly base: number;
  /** 0: there is none, 1: it lies there. */
  there: number;
  gone: boolean;
}
interface Doll {
  readonly group: Group;
  readonly turns: Group;
  readonly looks: Readonly<Record<Feels, Object3D>>;
  readonly sign: Object3D | null;
  low: number;
}
interface Strap {
  readonly mesh: Mesh;
  readonly path: readonly Corner[];
  readonly marks: readonly Mesh[];
}

/**
 * Inside the music box: cogs on a table of velvet, seen from above. Everything lies where
 * `cogLayout` says, and the camera looks straight at it.
 */
export class CogWorld extends Stage implements StateWorld<CogState> {
  private readonly kit = new Kit();
  private readonly drive = new Drive();
  private readonly room = new Group();
  /** The machine; its own steps of size, the corner of the table at (0, 0). */
  private readonly machine = new Group();
  private readonly plate = new Group();
  private readonly lamp = new HemisphereLight('#fff0dc', '#8a5a6a', 1.5);
  private readonly fx = new ParticleSystem({ capacity: 360 });
  private readonly ring = new MeshBasicMaterial({ color: LOOK.ring, transparent: true, opacity: 0.8, toneMapped: false, depthWrite: false }); // prettier-ignore
  private readonly white = new MeshBasicMaterial({ color: '#ffffff', toneMapped: false });
  private readonly ink = new MeshBasicMaterial({ color: LOOK.ink, toneMapped: false });
  private readonly right = new MeshBasicMaterial({ color: WAYS[1], toneMapped: false });
  private readonly left = new MeshBasicMaterial({ color: WAYS[-1], toneMapped: false });
  private readonly tubes: TubeGeometry[] = [];
  private wheels: (Wheel | null)[] = [];
  private leaving: Wheel[] = [];
  private pegs: Mesh[] = [];
  private rings: Mesh[] = [];
  private dolls: Doll[] = [];
  private straps: Strap[] = [];
  private clips: Object3D[] = [];
  /** How the belts lie. */
  private crossed = '';
  private ran = false;
  /** Where the hamster runs, and how far through its hop it is. */
  private readonly home = { from: 0, x: 0, y: 0, z: 0, oldX: 0, oldZ: 0, hop: 1 };
  private tells: (Object3D | null)[] = [];
  private wishes: Object3D[] = [];
  private numbers = new Map<string, Mesh>();
  private readonly hamster = new Group();
  private readonly poses = {} as Record<Runs, Mesh>;
  private roller?: Mesh;
  private rolled = 0;
  private readonly candles = new Candles(this.kit, () =>
    this.baked('dish', () => buildDish(this.kit)),
  );
  private gone = 0;
  private readonly notes: { readonly mesh: Mesh; life: number; x: number; z: number }[] = [];
  private nextNote = 0;
  private nextBits = 0;
  private at?: CogLayout;
  private state?: CogState;
  private sized = false;
  private built = '';
  private number = -1;
  private warm = 0;
  private night = 0;
  private readonly away = { x: 0 };

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { background: '#5f2c17', toneMapping: 'neutral', shadows: true, shadowSoftness: 4 }); // prettier-ignore
    const { scene, sun, fill, kit } = this;
    sun.position.set(-6, 18, 5);
    fill.intensity = 0.35;
    Object.assign(sun.shadow.camera, { near: 1, far: 60 });
    sun.shadow.bias = -0.0012;
    sun.shadow.normalBias = 0.02;
    sun.shadow.mapSize.set(2048, 2048);
    for (const look of ['sits', 'a', 'b', 'dizzy'] as const) {
      const mesh = made(kit, `hamster ${look}`, () => hamsterBits(look), true);
      this.poses[look] = mesh;
      this.hamster.add(mesh);
    }
    for (let n = 0; n < 7; n++) {
      const mesh = made(kit, `note ${n % NOTES.length}`, () => noteBits(NOTES[n % NOTES.length]!));
      mesh.visible = false;
      this.notes.push({ mesh, life: 1, x: 0, z: 0 });
      scene.add(mesh);
    }
    this.plate.add(this.machine);
    scene.add(this.lamp, this.room, this.plate, this.fx, this.candles.pool);
  }

  override spread(around: Spread) {
    super.spread(around);
    if (this.state) this.setState(this.state);
  }
  protected override layout() {
    this.sized = true;
    if (this.state) this.setState(this.state);
  }
  setState(state: CogState) {
    this.state = state;
    if (!this.sized) return;
    const { frame, timed } = state;
    const at = cogLayout(this.width, this.height, frame.board, { timed });
    this.at = at;
    const fresh = this.number !== frame.number;
    const { turns, steps, stuck, spots, board } = frame;
    this.drive.take(frame.number, spots, board.belts, { turns, steps, stuck });
    if (frame.runs && !this.ran && frame.rounds) this.drive.again();
    this.ran = frame.runs;
    this.arrange(at, frame, fresh);
    this.strap(frame);
    if (fresh) {
      this.number = frame.number;
      this.away.x = this.calm || this.elapsed < 0.4 ? 0 : (this.width / at.unit) * 1.2;
    }
    this.lay(frame);
    this.house(frame, at.turned);
    this.point(frame);
  }

  // ---- From the table to the ground ------------------------------------------------------------------

  /** The place on the ground that shows at this pixel. */
  private onGround({ x, y }: Point): readonly [x: number, z: number] {
    const { unit } = this.at!;
    const up = (this.height / 2 - y) / unit;
    const near = (DISTANCE * SIN) / (DISTANCE * SIN - up * COS);
    return [((x - this.width / 2) / unit) * near, (-up * near) / SIN];
  }

  /** The pixel where a place on the ground shows: `onGround` the other way round. */
  private showsAt(x: number, z: number): Point {
    const { unit } = this.at!;
    const near = DISTANCE / (DISTANCE - z * COS);
    return { x: this.width / 2 + x * near * unit, y: this.height / 2 + z * SIN * near * unit };
  }

  // ---- The machine -------------------------------------------------------------------------------------

  private baked(name: string, build: () => Group) {
    const mesh = this.kit.bake(name, build);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }
  /** Everything that lies there: new for every machine and every size. */
  private arrange(at: CogLayout, frame: CogFrame, fresh: boolean) {
    const { width, height, kit, machine, room, plate } = this;
    const { board, number } = frame;
    aimFarCamera(this.camera, { width, height, scale: at.unit, cx: width / 2, cy: height / 2 }, { pitch: PITCH, distance: DISTANCE }); // prettier-ignore
    const key = [number, width, height, at.top, ...Object.values(this.around)].join(' ');
    if (this.built === key) return;
    this.built = key;
    const side = Math.max(width, height / SIN) / at.unit / 2 + 1;
    Object.assign(this.sun.shadow.camera, { left: -side, right: side, top: side, bottom: -side });
    this.sun.shadow.camera.updateProjectionMatrix();

    room.clear();
    plate.clear();
    machine.clear();
    const [mx, mz] = this.onGround(at.place({ x: board.width / 2, y: board.height / 2 }));
    plate.position.set(0, 0, mz);
    const [fw, fd] = [Math.ceil(width / at.unit) + 4, Math.ceil(height / at.unit / SIN) + 4];
    const floor = this.baked(`floor ${fw} ${fd}`, () => buildFloor(kit, fw, fd));
    floor.castShadow = false;
    // The candles' light falls on it before anything else is drawn.
    floor.renderOrder = -2;
    room.add(floor);
    const table = this.baked(`table ${at.wide.toFixed(2)} ${at.deep.toFixed(2)}`, () => buildTable(kit, at.wide, at.deep)); // prettier-ignore
    table.position.x = mx;
    plate.add(table, machine);
    machine.position.x = mx;
    machine.rotation.y = at.turned ? -Math.PI / 2 : 0;

    // Behind the table: the drum with its comb. The candles have a place of their own.
    const long = Math.max(2, at.wide - 2.6);
    const roller = this.baked(`roller ${long.toFixed(1)}`, () => buildRoller(kit, long));
    roller.position.set(mx, 0.3, -at.deep / 2 - 1.35);
    const comb = this.baked(`comb ${long.toFixed(1)}`, () => buildComb(kit, long));
    comb.position.set(mx, 0, -at.deep / 2 - 1.35);
    this.roller = roller;
    plate.add(roller, comb);
    this.candles.stand(plate, at, mx, this.around, (x, z) => this.showsAt(x, z + mz));

    // From here on everything lies as on the board, its middle at the origin.
    const spot = ({ x, y }: Peg): readonly [number, number] => [x - board.width / 2, y - board.height / 2]; // prettier-ignore
    const flat = kit.shape('ring', () => new RingGeometry(0.84, 1, 40).rotateX(-Math.PI / 2));
    this.pegs = board.pegs.map((peg) => {
      const mesh = this.baked('peg', () => buildPeg(kit));
      const [x, z] = spot(peg);
      mesh.position.set(x, 0.09, z);
      machine.add(mesh);
      return mesh;
    });
    this.rings = [...board.cogs, ...board.pegs].map((place) => {
      const mesh = new Mesh(flat, this.ring);
      const [x, z] = spot(place);
      mesh.position.set(x, 0.12, z);
      mesh.renderOrder = 3;
      mesh.visible = false;
      machine.add(mesh);
      return mesh;
    });
    this.straps = [];
    this.crossed = '';
    for (const { a, b } of board.belts)
      for (const cog of [board.cogs[a]!, board.cogs[b]!]) {
        const drum = this.baked(`drum ${cog.size}`, () => buildDrum(kit, cog.size));
        const [x, z] = spot(cog);
        drum.position.set(x, 0, z);
        machine.add(drum);
      }
    // Where a belt can be tapped there is a light ring, wide enough to see through how it lies.
    this.clips = (board.kind === 'twist' ? board.belts : []).map((belt) => {
      const clip = new Mesh(flat, this.ring);
      const [x, z] = spot(middleOf(belt, board.cogs));
      clip.position.set(x, COG.high + DRUM / 2, z);
      clip.renderOrder = 3;
      machine.add(clip);
      return clip;
    });
    for (const cog of board.cogs) {
      if (!cog.floor) continue;
      const post = this.baked('post', () => buildPost(kit));
      const [x, z] = spot(cog);
      post.position.set(x, 0, z);
      machine.add(post);
    }
    const before = fresh ? [] : this.wheels;
    this.wheels = [];
    this.leaving = [];
    this.wheels = frame.spots.map((cog, n) => {
      const one = cog ? this.wheel(cog.size, spot(cog), n >= board.cogs.length, cog.floor) : null;
      if (one) one.there = fresh ? (one.peg ? 0 : 1) : (before[n]?.there ?? 1);
      return one;
    });

    this.wishes = [];
    this.dolls = board.dancers.map(({ at: seat, who, pace, times }) => {
      const group = new Group();
      const turning = new Group();
      const tilt = new Group();
      tilt.rotation.x = LEAN;
      const look = (feels: Feels) => {
        const mesh = made(kit, `who ${who} ${feels}`, () => dancerBits(who, feels), true);
        turning.add(mesh);
        return mesh;
      };
      const looks = { waits: look('waits'), dances: look('dances'), cross: look('cross') };
      turning.scale.setScalar(DANCER_SIZE);
      tilt.add(turning);
      group.add(tilt);
      // Always as the child sees it, however the table lies.
      group.rotation.y = -machine.rotation.y;
      let sign: Object3D | null = null;
      if (pace) {
        const side = bubbleSide(at, board, seat);
        sign = made(kit, `pace ${pace} ${side}`, () => [ball('#ffffff', 0, -1, 2.9, 2.6, { z: -0.25, deep: 0.12 }), ball('#ffffff', -side, 0.35, 0.6, 0.55, { z: -0.25, deep: 0.1 }), ...paceBits(pace)]); // prettier-ignore
        sign.scale.setScalar(0.36);
        sign.rotation.x = -PITCH * 0.72;
        sign.position.set(0.95 * side, 1.62, -0.35);
        group.add(sign);
      } else if (times) {
        sign = this.label('wish', `${times}×`, 0.8);
        sign.position.set(0.95 * bubbleSide(at, board, seat), 1.62, -0.35);
        group.add(sign);
      }
      const place = board.cogs[seat] ?? board.pegs[seat - board.cogs.length]!;
      const [x, z] = spot(place);
      group.position.set(x, 0, z);
      machine.add(group);
      return { group, turns: turning, looks, sign, low: this.seat(frame, seat) };
    });
    this.hamster.rotation.set(0, -machine.rotation.y, 0);
    this.home.from = -1;
    for (const pose of Object.values(this.poses)) pose.rotation.x = LEAN;
    machine.add(this.hamster);
    this.tells = [];
    this.numbers.clear();
  }
  /** The belts, drawn anew whenever one of them is crossed. */
  private strap({ board }: CogFrame) {
    const { kit, machine } = this;
    const crossed = board.belts.map((belt) => +belt.crossed).join('');
    if (this.crossed === crossed) return;
    this.crossed = crossed;
    for (const { mesh, marks } of this.straps) for (const old of [mesh, ...marks]) old.removeFromParent(); // prettier-ignore
    for (const old of this.tubes.splice(0)) old.dispose();
    this.straps = board.belts.map((belt) => {
      const path = beltPath(board.cogs[belt.a]!, board.cogs[belt.b]!, belt.crossed);
      const y = COG.high + DRUM / 2;
      const [ox, oy] = [board.width / 2, board.height / 2];
      const curve = new CatmullRomCurve3(path.map(([px, py]) => new Vector3(px - ox, y, py - oy)), true, 'centripetal'); // prettier-ignore
      const tube = new TubeGeometry(curve, path.length * 3, 0.085, 6, true);
      this.tubes.push(tube);
      const mesh = new Mesh(tube, kit.mat(LOOK.belt));
      mesh.castShadow = true;
      machine.add(mesh);
      const marks = Array.from({ length: MARKS }, () => {
        const mark = kit.blob(kit.mat(LOOK.mark), 0.1, 0.06, 0.06);
        mark.position.y = y + 0.075;
        machine.add(mark);
        return mark;
      });
      return { mesh, path, marks };
    });
  }
  /** A sign with a few letters, looking at the child. */
  private label(kind: string, text: string, big: number, width = 176) {
    const material = this.kit.label(`${kind} ${text}`, text, { width, height: 128, ink: LOOK.ink, fill: '#ffffff', radius: 0.42 }); // prettier-ignore
    const mesh = new Mesh(this.kit.plane, material);
    mesh.scale.set((big * width) / 128, big, 1);
    mesh.rotation.x = -PITCH;
    mesh.renderOrder = 6;
    return mesh;
  }
  private wheel(size: Size, [x, z]: readonly [number, number], peg: boolean, floor?: 1): Wheel {
    const group = new Group();
    group.add(this.baked(`cog ${size}`, () => buildCog(this.kit, size)));
    group.position.set(x, 0, z);
    this.machine.add(group);
    return { group, size, peg, base: floor ? FLOOR : 0, there: 0, gone: false };
  }
  /** How high somebody stands here. */
  private seat({ spots, board }: CogFrame, n: number) {
    const spot = spots[n];
    if (!spot) return 0.62;
    return (
      COG.high +
      (spot.floor ? FLOOR : 0) +
      (board.belts.some(({ a, b }) => a === n || b === n) ? DRUM + 0.03 : 0.08)
    );
  }

  /** A cog more, or a cog less. */
  private lay({ spots, board }: CogFrame) {
    spots.forEach((cog, n) => {
      const old = this.wheels[n] ?? null;
      if (old?.size === cog?.size && !old?.gone) return;
      if (old) {
        old.gone = true;
        this.leaving.push(old);
      }
      this.wheels[n] = cog ? this.wheel(cog.size, [cog.x - board.width / 2, cog.y - board.height / 2], true) : null; // prettier-ignore
    });
  }
  /** An arrow that goes round, lying over a cog. */
  private arrow(way: Way, r: number, wish: boolean): Group {
    const group = new Group();
    const thick = wish ? 0.24 : 0.2;
    const shape = (more: number) =>
      this.kit.shape(`arrow ${way} ${r.toFixed(2)} ${thick} ${more}`, () => lying(arrowOutline(way, r, thick, more))); // prettier-ignore
    const back = new Mesh(shape(0.08), wish ? this.white : this.ink);
    const front = new Mesh(shape(0), wish ? (way > 0 ? this.right : this.left) : this.white);
    front.position.y = 0.02;
    group.add(back, front);
    // Open at the back, as the child sees it.
    group.rotation.y = -this.machine.rotation.y;
    return group;
  }
  /** The arrows: which way somebody wants to go, and which way the cogs do. */
  private point(frame: CogFrame) {
    const { machine, calm } = this;
    const { board, spots, runs, stuck } = frame;
    const place = (n: number) => spots[n] ?? board.pegs[n - board.cogs.length]!;
    for (const old of [...this.tells, ...this.wishes]) old?.removeFromParent();
    const put = (group: Group, n: number, y: number) => {
      const { x, y: z } = place(n);
      group.position.set(x - board.width / 2, y, z - board.height / 2);
      machine.add(group);
      return group;
    };
    const belted = (n: number) => board.belts.some(({ a, b }) => a === n || b === n);
    const up = (n: number) =>
      COG.high + (spots[n]?.floor ? FLOOR : 0) + (belted(n) ? DRUM + 0.08 : 0.13);
    this.tells = frame.turns.map((turn, n) => {
      const way = frame.tells[n] ?? (calm && runs && !stuck && turn ? (Math.sign(turn) as Way) : null); // prettier-ignore
      const spot = spots[n];
      return way && spot ? put(this.arrow(way, TELL(spot.size), false), n, up(n)) : null;
    });
    this.wishes = board.dancers.flatMap(({ at, way }) => way ? [put(this.arrow(way, WISH(spots[at]?.size ?? 1), true), at, up(at) + 0.02)] : []); // prettier-ignore
  }

  /** The hamster sits at the front of its cog; onto another one it hops. */
  private house({ from, board }: CogFrame, turned: boolean) {
    const { home, hamster } = this;
    if (home.from === from) return;
    const hops = home.from >= 0 && !this.calm;
    const { x, y, size, floor } = board.cogs[from]!;
    const down = size * 0.4;
    Object.assign(home, {
      from,
      oldX: hamster.position.x,
      oldZ: hamster.position.z,
      x: x - board.width / 2 + (turned ? down : 0),
      y: COG.high + (floor ? FLOOR : 0),
      z: y - board.height / 2 + (turned ? 0 : down),
      hop: hops ? 0 : 1,
    });
    hamster.scale.setScalar(hamsterSize(size));
  }

  // ---- Every frame -------------------------------------------------------------------------------------

  protected update(dt: number, t: number) {
    const { state, at, calm, fx, plate, drive } = this;
    if (!state || !at) return;
    const { frame, evening } = state;
    const { mood, runs, stuck, rounds, board, moods, wrong } = frame;
    const party = mood === 'party';
    const glad = mood === 'glad' || party;
    const move = (from: number, to: number, speed: number) => (calm ? to : approach(from, to, speed, dt)); // prettier-ignore

    this.away.x = mood === 'leaves' && !calm ? this.away.x - dt * 26 : move(this.away.x, 0, 7);
    plate.position.x = this.away.x;

    const before = drive.turned;
    if (runs) drive.step(turnBy(dt, drive.turned, rounds, calm));
    const moves = drive.turned > before;
    const jams = runs && !!stuck;
    // Nobody can go on: everything trembles.
    const shake = (n: number) => (jams && frame.turns[n] && !calm ? Math.sin(t * 46 + n * 2) * 0.022 : 0); // prettier-ignore

    this.wheels.forEach((wheel, n) => {
      if (!wheel) return;
      wheel.there = calm ? 1 : clamp01(wheel.there + dt * 5);
      wheel.group.rotation.y = -drive.angle(n) + shake(n);
      wheel.group.position.y = wheel.base + (wheel.peg ? (1 - easeOutBack(wheel.there)) * 0.9 : 0);
      wheel.group.scale.setScalar(Math.max(0.001, wheel.peg ? 0.5 + wheel.there * 0.5 : 1));
    });
    this.leaving = this.leaving.filter((wheel) => {
      wheel.there = calm ? 0 : wheel.there - dt * 6;
      if (wheel.there <= 0) {
        wheel.group.removeFromParent();
        return false;
      }
      wheel.group.position.y = (1 - wheel.there) * 1.2;
      wheel.group.scale.setScalar(Math.max(0.001, wheel.there));
      return true;
    });
    this.straps.forEach(({ path, marks }, n) =>
      alongBelt(path, MARKS, drive.strand(n)).forEach(({ x, y, turn }, k) => {
        const mark = marks[k]!;
        mark.position.x = x - board.width / 2;
        mark.position.z = y - board.height / 2;
        mark.rotation.y = -turn;
      }),
    );

    this.dolls.forEach((doll, n) => {
      const { at: seat } = board.dancers[n]!;
      const feels: Feels = party || moods[n] === 'dances' ? 'dances' : moods[n] ? 'cross' : 'waits';
      for (const [key, look] of Object.entries(doll.looks)) look.visible = key === feels;
      doll.low = move(doll.low, this.seat(frame, seat), 12);
      const hop = feels === 'dances' && glad && !calm ? Math.abs(Math.sin(t * 5.2 + n)) * 0.2 : 0;
      doll.group.position.y = doll.low + hop;
      doll.turns.rotation.y = -drive.spin(seat) + shake(seat) * 3 + (feels === 'waits' && !calm ? Math.sin(t * 1.4 + n * 2) * 0.16 : 0); // prettier-ignore
      const out = wrong.includes(n) && board.kind === 'pick' && !runs;
      doll.group.scale.setScalar(move(doll.group.scale.x, out ? 0.62 : 1, 8));
      // The count takes the place of the sign with the wish.
      if (doll.sign && rounds) doll.sign.visible = !runs;
      if (doll.sign) doll.sign.position.y = 1.62 + (calm ? 0 : Math.sin(t * 2.2 + n) * 0.04);
    });
    const look: Runs = jams ? 'dizzy' : !runs || calm || (rounds && !moves) ? 'sits' : Math.floor(t * 9) % 2 ? 'a' : 'b'; // prettier-ignore
    for (const [key, pose] of Object.entries(this.poses)) pose.visible = key === look;
    const { home } = this;
    home.hop = clamp01(home.hop + dt * 2.6);
    this.hamster.position.x = home.oldX + (home.x - home.oldX) * home.hop;
    this.hamster.position.z = home.oldZ + (home.z - home.oldZ) * home.hop;
    this.hamster.position.y = home.y + 0.04 + Math.sin(home.hop * Math.PI) * 1.6 + (look === 'sits' && glad && !calm ? Math.abs(Math.sin(t * 6)) * 0.14 : 0); // prettier-ignore
    this.poses.dizzy.rotation.z = calm ? 0 : Math.sin(t * 5) * 0.1;

    const bob = (one: Object3D | null, by: number) => {
      if (one && !calm) one.scale.setScalar(1 + Math.sin(t * 3.4) * by);
    };
    this.wishes.forEach((one) => bob(one, 0.035));
    this.tells.forEach((one, n) => bob(one, n ? 0.05 : 0.02));
    this.count(frame);

    this.mark(frame, t);
    if (this.roller) {
      this.rolled += moves && glad ? dt * 1.1 : 0;
      this.roller.rotation.x = this.rolled;
    }
    this.sky(frame, evening, glad, dt, t);
    if (glad && moves && !calm) {
      if (t > this.nextNote) this.sing(t);
      if (party && t > this.nextBits) this.confetti(t);
    }
    this.notes.forEach((note, n) => {
      note.life = Math.min(1, note.life + dt / 1.9);
      note.mesh.visible = note.life < 1;
      const p = note.life;
      note.mesh.position.set(note.x + Math.sin(p * 7 + n) * 0.25, 0.9 + p * 2.1, note.z - p * 0.6);
      note.mesh.scale.setScalar(0.42 * Math.sin(Math.min(1, p * 1.15) * Math.PI));
      note.mesh.rotation.set(-PITCH * 0.7, 0, Math.sin(p * 9 + n) * 0.25);
    });
    fx.update(dt);
  }

  /** Teeth, and how often somebody has been round, as numbers over the cogs. */
  private count({ spots, teeth, rounds, runs, board, from }: CogFrame) {
    const seen = new Set<string>();
    const say = (key: string, text: string, n: number, up: number, down: number, big: number) => {
      const spot = spots[n];
      if (!spot) return;
      const id = `${key} ${n} ${text}`;
      seen.add(id);
      if (this.numbers.has(id)) return;
      const mesh = this.label(key, text, big, key === 'round' ? 128 : 176);
      const turned = this.at!.turned;
      const holder = new Group();
      holder.position.set(spot.x - board.width / 2 + (turned ? down : 0), up + (spot.floor ? FLOOR : 0), spot.y - board.height / 2 + (turned ? 0 : down)); // prettier-ignore
      holder.rotation.y = -this.machine.rotation.y;
      holder.add(mesh);
      this.machine.add(holder);
      this.numbers.set(id, mesh);
    };
    if (teeth) spots.forEach((spot, n) => spot && say('teeth', `${teethOf(spot.size)}`, n, 0.75, spot.size * 0.72, 0.5)); // prettier-ignore
    // First so often, then what has been counted.
    if (rounds && !runs) say('often', `${rounds}×`, from, 2.1, -0.5, 0.8);
    if (rounds && runs) for (const n of [from, board.dancers[0]!.at]) say('round', `${this.drive.rounds(n)}`, n, 2.3, -0.7, 0.8); // prettier-ignore
    for (const [id, mesh] of this.numbers)
      if (!seen.has(id)) {
        mesh.parent?.removeFromParent();
        this.numbers.delete(id);
      }
  }
  /** Light rings where a tap does something. */
  private mark({ calls, board, open, hold, spots, out, loose: taps }: CogFrame, t: number) {
    const pegs = board.cogs.length;
    this.rings.forEach((ring, n) => {
      const loose = taps.includes(n);
      const free = calls === 'pegs' && n >= pegs && !!hold && open.includes(n - pegs);
      ring.visible = free || (loose && out === n);
      const size = free ? 0.5 : (board.cogs[n]?.size ?? 1);
      ring.scale.setScalar(size + (this.calm ? 0 : Math.sin(t * 4 + n) * 0.035));
      const wheel = loose && spots[n] ? this.wheels[n] : null;
      // What can be taken out lifts a little, one after the other.
      if (wheel && !this.calm) wheel.group.position.y = Math.max(0, Math.sin(t * 2.4 - n * 0.9)) ** 6 * 0.14; // prettier-ignore
    });
    this.clips.forEach((clip, n) => {
      clip.visible = calls === 'belts';
      clip.scale.setScalar(0.92 + (this.calm ? 0 : Math.sin(t * 3.4 - n) * 0.06));
    });
    this.ring.opacity = this.calm ? 0.8 : 0.66 + Math.sin(t * 4) * 0.2;
  }

  /** The candles burn down; when they are out, the box plays in the light of the night. */
  private sky({ late }: CogFrame, evening: number, glad: boolean, dt: number, t: number) {
    const { calm, sun, lamp } = this;
    const move = (from: number, to: number, speed: number) => (calm ? to : approach(from, to, speed, dt)); // prettier-ignore
    this.warm = move(this.warm, glad ? 1 : 0.55, 4);
    this.night = move(this.night, late ? 1 : 0, 2);
    const lit = 1 - this.night;
    lamp.intensity = 1.05 + this.warm * 0.55 - this.night * 0.35 - evening * lit * 0.25;
    lamp.color.lerpColors(WARM, DUSK, this.night * 0.85);
    sun.intensity = 1 + this.warm * 1.1 - this.night * 0.75 - evening * lit * 0.35;
    sun.color.lerpColors(WARM, DUSK, this.night);
    this.gone = followGone(this.gone, evening, dt, calm);
    this.candles.update(this.gone, late, this.away.x, t, calm, this.fx);
  }
  private sing(t: number) {
    this.nextNote = t + 0.32;
    const note = this.notes.find(({ life }) => life >= 1);
    if (!note || !this.dolls.length) return;
    const doll = this.dolls[Math.floor(Math.random() * this.dolls.length)]!;
    const { x, z } = doll.group.getWorldPosition(new Vector3());
    note.life = 0;
    note.x = x + (Math.random() - 0.5) * 1.8;
    note.z = z - 0.4;
  }
  private confetti(t: number) {
    this.nextBits = t + 0.05;
    const { width, height, at } = this;
    const spec = this.fx.spec.reset();
    spec.shape = ParticleShape.Crumb;
    spec.cover = 1;
    spec.life = 2.6;
    spec.size = 0.14;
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
    for (const tube of this.tubes) tube.dispose();
    for (const material of [this.ring, this.white, this.ink, this.right, this.left]) material.dispose(); // prettier-ignore
    this.candles.dispose();
    this.kit.dispose();
  }
}
