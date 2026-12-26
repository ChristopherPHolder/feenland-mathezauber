import {
  Color,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  type Object3D,
  RingGeometry,
} from 'three';
import { made } from '../../shared/bits/bits-solid';
import { aimFarCamera } from '../../shared/three/far-camera';
import { approach, clamp01 } from '../../shared/three/motion';
import { ParticleShape, ParticleSystem } from '../../shared/three/particles';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { Kit } from '../../shared/three/toy-kit';
import {
  crabBits,
  crewBits,
  duckBits,
  type Feels,
  hatBits,
  mouseBits,
  sharkBits,
} from './tub-animals';
import { type Board, type Cargo, drySeats, kilosOf } from './tub-boards';
import type { TubFrame } from './tub-frame';
import { BEHIND, foamGone } from './tub-foam';
import { FoamHeap } from './tub-foam-heap';
import { BEFORE, BOAT, CUBE, DECK, GLASS, HOLD, LINE, SEAT, tubLayout, type TubLayout } from './tub-layout'; // prettier-ignore
import { LOOK } from './tub-look';
import { type Happens, Tub } from './tub-motion';
import { bankBits, boatBits, cargoBits, cargoSign, leakBits, markOf, pieceBits, saltBits, stuffBits } from './tub-pictures'; // prettier-ignore
import { BACK, buildBath, buildBoard, buildFloor, buildGlass, buildLedge, buildMat, buildRaft, buildShelf, buildTap, buildWall, FEET, FRONT, WALL } from './tub-props'; // prettier-ignore
import { Water } from './tub-sheets';
import { weightOf } from './tub-stuff';
import { Surface } from './tub-water';

export interface TubState {
  readonly frame: TubFrame;
  readonly timed: boolean;
  /** 0: the shark is far away, at 1 it is here. */
  readonly evening: number;
}

const DISTANCE = 46;
const PITCH = (9 * Math.PI) / 180;
const FEELS = ['waits', 'glad', 'oh'] as const;
const CONFETTI = ['#ffc93c', '#ff8a66', '#5ab8e8', '#b48cf0', '#8fd05a'];
const DUSK = new Color('#8f9cf0');
const DAY = new Color('#fffaf2');

/** The same somebody with three faces. */
interface Doll {
  readonly group: Group;
  readonly looks: Readonly<Record<Feels, Object3D>>;
}
interface Thing {
  readonly group: Group;
  readonly doll?: Doll;
  /** The other way round, for pieces that are not the same on both sides. */
  readonly sides?: readonly [Object3D, Object3D];
  bubbles: number;
}

/**
 * The bathroom: the bath is cut open, so everything in the water can be seen from the side. Where
 * everything is, `Tub` says; the camera looks at it from the front and a little from above.
 */
export class TubWorld extends Stage implements StateWorld<TubState> {
  private readonly kit = new Kit();
  private readonly tub = new Tub();
  private readonly room = new Group();
  /** The bath with everything in it. */
  private readonly bath = new Group();
  private readonly lamp = new HemisphereLight('#ffffff', '#ecd9d2', 1.6);
  private readonly fx = new ParticleSystem({ capacity: 420 });
  private readonly glow = new MeshBasicMaterial({ color: '#fff3b0', transparent: true, opacity: 0.85, toneMapped: false, depthWrite: false }); // prettier-ignore
  private readonly pane = new MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.1, toneMapped: false, depthWrite: false }); // prettier-ignore
  private readonly white = new MeshBasicMaterial({ color: '#ffffff', toneMapped: false });
  private readonly red = new MeshBasicMaterial({ color: LOOK.line, toneMapped: false });
  private readonly shark = new Group();
  private readonly foam = new FoamHeap(this.fx);
  private readonly hat = made(this.kit, 'foam hat', hatBits);
  private readonly pool = new Surface(-8, 8, 9);
  private waters: Water[] = [];
  private things: Thing[] = [];
  private hero?: Doll;
  private mother?: Doll;
  private raft?: Group;
  private boat?: Group;
  private rings: { readonly mesh: Mesh; readonly x: number }[] = [];
  private at?: TubLayout;
  private state?: TubState;
  private sized = false;
  private built = '';
  private number = -1;
  private night = 0;
  private near = 0;
  private up = 0;
  private nextBits = 0;
  private away = 0;

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { background: LOOK.tile2, toneMapping: 'neutral', shadows: true, shadowSoftness: 5 }); // prettier-ignore
    const { scene, sun, fill } = this;
    sun.position.set(-5, 11, 20);
    fill.intensity = 0.4;
    Object.assign(sun.shadow.camera, { near: 1, far: 60 });
    sun.shadow.bias = -0.0012;
    sun.shadow.normalBias = 0.03;
    sun.shadow.mapSize.set(2048, 2048);
    const { shark } = this;
    shark.add(
      made(this.kit, 'shark', () => sharkBits()),
      this.hat,
    );
    // What is seen from above at an angle is a little lower: the picture must fit the buttons.
    this.room.scale.y = this.bath.scale.y = this.fx.scale.y = 1 / Math.cos(PITCH);
    scene.add(this.lamp, this.room, this.bath, this.fx);
  }

  protected override layout() {
    this.sized = true;
    if (this.state) this.setState(this.state);
  }
  setState(state: TubState) {
    this.state = state;
    if (!this.sized) return;
    const { frame, timed } = state;
    const at = tubLayout(this.width, this.height, frame.board, { timed });
    this.at = at;
    const fresh = this.number !== frame.number;
    this.tub.take(frame, at, this.calm);
    this.arrange(at, frame);
    if (fresh) {
      this.number = frame.number;
      this.away = this.calm || this.elapsed < 0.4 ? 0 : (this.width / at.unit) * 1.15;
    }
  }

  // ---- The bathroom ------------------------------------------------------------------------------------

  private baked(name: string, build: () => Group) {
    const mesh = this.kit.bake(name, build);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }
  /** Three faces, only one of which shows. */
  private doll(name: string, bits: (feels: Feels) => ReturnType<typeof crabBits>): Doll {
    const group = new Group();
    const look = (feels: Feels) => {
      const mesh = made(this.kit, `${name} ${feels}`, () => bits(feels), true);
      group.add(mesh);
      return mesh;
    };
    return { group, looks: { waits: look('waits'), glad: look('glad'), oh: look('oh') } };
  }
  private arrange(at: TubLayout, frame: TubFrame) {
    const { width, height, kit, room, bath } = this;
    const { unit, half, floor, top, low } = at;
    const { board, number } = frame;
    const zero = at.place({ x: 0, y: 0 });
    aimFarCamera(this.camera, { width, height, scale: unit, cx: zero.x, cy: zero.y }, { pitch: PITCH, distance: DISTANCE }); // prettier-ignore
    const key = [number, width, height, unit, zero.y].join(' ');
    if (this.built === key) return;
    this.built = key;
    const side = Math.max(width, height) / unit / 2 + 2;
    Object.assign(this.sun.shadow.camera, { left: -side, right: side, top: side, bottom: -side });
    this.sun.shadow.camera.updateProjectionMatrix();

    room.clear();
    bath.clear();
    for (const water of this.waters.splice(0)) water.dispose();
    this.rings = [];
    this.raft = this.boat = undefined;
    this.mother = undefined;
    const wide = Math.ceil(width / unit / 2) * 2 + 4;
    const [high, deep] = [Math.ceil(top) + 4, Math.floor(floor - FEET) - 1];
    const wall = this.baked(`wall ${wide} ${high} ${deep}`, () => buildWall(kit, wide, high, deep));
    wall.position.z = WALL;
    wall.castShadow = false;
    room.add(wall);

    for (const { from, to, y } of at.shelves) {
      const shelf = this.baked(`shelf ${(to - from).toFixed(2)}`, () => buildShelf(kit, to - from));
      shelf.position.set(from, y, 0);
      bath.add(shelf);
    }
    if (board.kind === 'rise') this.glass(at, board, frame, wide, low);
    else {
      const ground = this.baked(`floor ${wide}`, () => buildFloor(kit, wide, 30));
      ground.castShadow = false;
      ground.position.set(0, floor - FEET, WALL);
      const mat = this.baked(`mat ${half.toFixed(2)}`, () => buildMat(kit, half));
      mat.position.set(0, floor - FEET, 0.1);
      room.add(ground, mat);
      bath.add(this.baked(`bath ${half.toFixed(2)} ${floor.toFixed(2)}`, () => buildBath(kit, half, floor))); // prettier-ignore
      const tap = this.baked('tap', () => buildTap(kit));
      tap.position.set(half * 0.56, 1.25, WALL);
      bath.add(tap);
      this.waters.push(new Water({ from: -half, to: half, floor, back: BACK, front: FRONT }));
      if (board.kind === 'raft') this.deck(board);
      else if (board.kind === 'load') this.load(board);
      else this.gaps(at, board);
    }
    for (const water of this.waters) bath.add(...water.sheets);
    this.foam.settle(bath, at, board);

    this.things = this.tub.bodies.map((_, n) => {
      const thing = this.thing(board, n);
      bath.add(thing.group);
      return thing;
    });
    this.hero = this.doll(...this.star(board));
    bath.add(this.hero.group, this.shark);
  }
  private star(board: Board): Parameters<TubWorld['doll']> {
    if (board.kind === 'rise') return ['duckling', (feels) => duckBits(feels)];
    return board.kind === 'hop' && board.wants === 'sink' ? ['crab', crabBits] : ['captain', mouseBits]; // prettier-ignore
  }
  /** A light ring: here something goes. */
  private ring(x: number, y: number, z: number, wide: number, into: Object3D) {
    const shape = this.kit.shape('ring', () => new RingGeometry(0.8, 1, 36));
    const mesh = new Mesh(shape, this.glow);
    mesh.position.set(x, y, z);
    mesh.scale.setScalar(wide);
    mesh.rotation.x = -Math.PI / 2 + 0.22;
    mesh.renderOrder = 7;
    into.add(mesh);
    this.rings.push({ mesh, x });
    return mesh;
  }
  private gaps({ gaps, floor, half }: TubLayout, board: Extract<Board, { kind: 'hop' }>) {
    const floats = board.wants === 'float';
    for (const x of gaps) this.ring(x, floats ? 0.06 : floor + 0.06, 0, 0.62, this.bath);
    if (board.salt) {
      const heap = made(this.kit, 'salt', saltBits, true);
      heap.position.set(half - 1.1, floor + 0.02, -0.45);
      this.bath.add(heap);
    }
    if (!floats) return;
    for (const side of [-1, 1]) {
      const bank = made(this.kit, `bank ${side}`, () => bankBits(side), true);
      bank.position.x = side * (half - 0.72);
      this.bath.add(bank);
    }
  }
  private deck(board: Extract<Board, { kind: 'raft' }>) {
    const { seats, wet } = board;
    const raft = new Group();
    raft.add(this.baked(`raft ${seats}`, () => buildRaft(this.kit, seats)));
    for (const seat of drySeats(board)) this.ring(seat * SEAT, 0.1, 0, 0.5, raft);
    for (const seat of wet ?? []) {
      const leak = made(this.kit, 'leak', leakBits);
      leak.position.set(seat * SEAT, 0.06, 0.1);
      raft.add(leak);
    }
    this.raft = raft;
    this.bath.add(raft);
  }
  /** The boat with its lines, and whatever is on it from the start. */
  private load({ goal, start }: Extract<Board, { kind: 'load' }>) {
    const boat = new Group();
    boat.add(made(this.kit, `boat ${goal}`, () => boatBits(goal), true));
    this.says(boat, `${goal} kg`, 0.95, -markOf(goal), 0.8, BOAT - 0.8);
    start.forEach((one, n) => {
      const cargo = this.cargo(one);
      cargo.position.x = HOLD[n]!;
      boat.add(cargo);
    });
    this.boat = boat;
    this.bath.add(boat);
  }
  private cargo({ kilos, look }: Cargo): Group {
    const group = new Group();
    group.add(made(this.kit, `cargo ${look}`, () => cargoBits(look), true));
    this.says(group, `${kilos} kg`, 0.92, cargoSign[look], 0.6);
    return group;
  }
  /** The big glass on its board, the lines on it, and the step where the mother waits. */
  private glass(
    { glass, ledge }: TubLayout,
    board: Extract<Board, { kind: 'rise' }>,
    frame: TubFrame,
    wide: number,
    low: number,
  ) {
    // prettier-ignore
    const { bath, kit, room } = this;
    const side = GLASS / 2;
    const plank = this.baked('plank', () => buildBoard(kit, glass - 1.3, glass + 1.7));
    const right = glass + side + 0.1;
    const long = wide / 2 - right;
    const step = this.baked(`step ${long}`, () => buildLedge(kit, long));
    step.position.set(right, ledge, 0);
    const high = ledge + 0.6;
    const jar = this.baked(`glass ${high.toFixed(2)}`, () => buildGlass(kit, high));
    jar.position.x = glass;
    jar.castShadow = false;
    bath.add(plank, step, jar);
    const pane = new Mesh(kit.plane, this.pane);
    pane.scale.set(GLASS, high, 1);
    pane.position.set(glass, high / 2, 0.62);
    pane.renderOrder = 6;
    bath.add(pane);
    for (let n = 0; n <= board.goal; n++) {
      const goal = n === board.goal;
      const tick = new Mesh(kit.plane, goal ? this.red : this.white);
      const long = goal ? GLASS : 0.36;
      tick.scale.set(long, goal ? 0.09 : 0.055, 1);
      tick.position.set(glass - side + long / 2, BEFORE + n * LINE, 0.67);
      tick.renderOrder = 7;
      bath.add(tick);
    }
    this.waters.push(new Water({ from: glass - side, to: glass + side, floor: 0.05, back: -0.58, front: 0.58 }, { columns: 15 })); // prettier-ignore
    const behind = new Water({ from: -wide / 2, to: wide / 2, floor: low - 9, back: WALL + 0.05, front: 1.6 }, { columns: 9, thin: 0.55 }); // prettier-ignore
    this.waters.push(behind);
    for (const [n, goal] of frame.start.entries()) {
      const piece = board.start[n]!;
      const mesh = made(kit, `piece ${piece.cubes} ${piece.made} ${goal.flip}`, () => pieceBits(piece, goal.flip), true); // prettier-ignore
      mesh.position.set(glass + goal.x, goal.y + 0.05, 0);
      bath.add(mesh);
    }
    const mother = this.doll('mother', (feels) => duckBits(feels, false));
    mother.group.position.set(right + 2.1, ledge, 0);
    mother.group.scale.x = -1;
    this.mother = mother;
    bath.add(mother.group);
    room.updateMatrixWorld();
  }
  private thing(board: Board, n: number): Thing {
    const { kit } = this;
    const group = new Group();
    if (board.kind === 'hop') {
      const id = board.things[n]!;
      group.add(made(kit, `stuff ${id}`, () => stuffBits(id), true));
      return { group, bubbles: 0 };
    }
    if (board.kind === 'rise') {
      const piece = board.pieces[n]!;
      const side = (flip: boolean) => made(kit, `piece ${piece.cubes} ${piece.made} ${flip}`, () => pieceBits(piece, flip), true); // prettier-ignore
      const sides = [side(false), side(true)] as const;
      group.add(...sides);
      if (board.kilos) this.says(group, `${kilosOf(piece)} kg`, 1.15, piece.cubes > 2 ? CUBE : CUBE / 2, 0.62); // prettier-ignore
      return { group, sides, bubbles: 0 };
    }
    if (board.kind === 'load') return { group: this.cargo(board.cargo[n]!), bubbles: 0 };
    const who = board.crew[n] ?? board.aboard[n - board.crew.length]!.who;
    const doll = this.doll(who, (feels) => crewBits(who, feels));
    group.add(doll.group);
    this.says(group, `${weightOf(who)}`, 0.5, 0.12, 0.72);
    return { group, doll, bubbles: 0 };
  }
  /** A number on a white sign. */
  private says(into: Group, text: string, wide: number, y: number, z: number, x = 0) {
    const width = Math.round(wide * 220);
    const material = this.kit.label(`says ${text}`, text, { width, height: 104, ink: LOOK.ink, fill: '#ffffff', radius: 0.5 }); // prettier-ignore
    const mesh = new Mesh(this.kit.plane, material);
    mesh.scale.set(wide, 0.47, 1);
    mesh.position.set(x, y, z);
    mesh.renderOrder = 8;
    into.add(mesh);
  }

  // ---- Every frame -------------------------------------------------------------------------------------

  protected update(dt: number, t: number) {
    const { state, at, calm, fx, bath, tub } = this;
    if (!state || !at) return;
    const { frame, evening } = state;
    const { board, hold, mood } = frame;
    const party = mood === 'party';
    this.away = mood === 'leaves' && !calm ? this.away - dt * 26 : calm ? 0 : approach(this.away, 0, 7, dt); // prettier-ignore
    bath.position.x = fx.position.x = this.away;

    tub.step(dt);
    for (const one of tub.happened.splice(0)) this.happens(one);
    this.pool.step(dt);
    const [first, second] = this.waters;
    first?.follow(tub.water, tub.level, calm, t, this.night);
    second?.follow(this.pool, BEHIND, calm, t, this.night);

    this.things.forEach((thing, n) => {
      const body = tub.bodies[n];
      if (!body) return;
      const { group, sides, doll } = thing;
      const held = hold === n;
      const up = held ? 0.12 + (calm ? 0 : Math.abs(Math.sin(t * 5)) * 0.12) : 0;
      group.position.set(body.x, body.y + up, body.phase === 'rest' || body.phase === 'arc' ? 0.1 : 0); // prettier-ignore
      group.rotation.z = -body.turn;
      sides?.forEach((side, k) => (side.visible = body.flip === !!k));
      if (doll) {
        const wet = body.phase === 'water' || (body.phase === 'arc' && body.goal.at === 'float');
        this.face(doll, wet ? 'oh' : tub.hero.mood === 'hops' ? 'glad' : tub.hero.mood);
      }
      // What sinks leaves its air behind.
      const sinks = body.phase === 'water' && body.goal.at !== 'float' && body.speed < -0.4 && !this.lies(n); // prettier-ignore
      if (sinks && !calm && t > thing.bubbles) {
        thing.bubbles = t + 0.09;
        this.bubble(body.x + (Math.random() - 0.5) * 0.5, body.y + 0.5);
      }
    });
    const { hero } = tub;
    if (this.hero) {
      const { group } = this.hero;
      group.position.set(hero.x, hero.y, 0.12);
      group.rotation.z = -hero.turn;
      this.face(this.hero, hero.mood === 'hops' ? 'glad' : hero.mood);
    }
    if (this.mother) {
      this.face(this.mother, frame.solved ? 'glad' : hero.mood === 'oh' ? 'oh' : 'waits');
      const y = at.ledge + (frame.solved && !calm && hero.mood === 'glad' ? Math.abs(Math.sin(t * 6)) * 0.2 : 0); // prettier-ignore
      this.mother.group.position.y = y;
    }
    if (this.raft) {
      this.raft.position.y = DECK + tub.water.at(0, calm) * 0.7;
      this.raft.rotation.z = -tub.lean;
    }
    if (this.boat) this.boat.position.y = tub.deck + tub.water.at(0, calm) * 0.5;
    this.mark(frame, t);
    this.foam.update(foamGone(frame, evening), dt, t, calm);
    this.swim(board, evening, frame.late, dt, t);
    this.light(evening, frame.late, dt);
    if (party && !calm && t > this.nextBits) this.confetti(t);
    fx.update(dt);
  }
  private lies(n: number): boolean {
    const { goal, y } = this.tub.bodies[n]!;
    return y <= (goal.at === 'glass' ? goal.y : this.at!.floor) + 0.01;
  }
  private face({ looks }: Doll, feels: Feels) {
    for (const one of FEELS) looks[one].visible = one === feels;
  }
  /** Rings where something may go. */
  private mark({ board, goals, solved, hold }: TubFrame, t: number) {
    if (board.kind === 'rise' || board.kind === 'load') return;
    let first = true;
    this.rings.forEach(({ mesh, x }) => {
      const taken = goals.some((goal) =>
        board.kind === 'raft'
          ? goal.at === 'seat' && Math.abs(goal.seat * SEAT - x) < 0.01
          : goal.at === (board.wants === 'float' ? 'float' : 'sink') && Math.abs(goal.x - x) < 0.01,
      );
      const open = !solved && !taken && (board.kind === 'raft' ? hold !== null || !!board.take : board.wants === 'sink' || first); // prettier-ignore
      if (open) first = false;
      mesh.visible = open;
      mesh.scale.setScalar((board.kind === 'raft' ? 0.5 : 0.62) + (this.calm ? 0 : Math.sin(t * 4 + x) * 0.04)); // prettier-ignore
    });
    this.glow.opacity = this.calm ? 0.85 : 0.68 + Math.sin(t * 4) * 0.2;
  }
  /** The wind-up shark swims to and fro behind everything, and every time it is a little closer. */
  private swim(board: Board, evening: number, late: boolean, dt: number, t: number) {
    const { shark, calm, at, tub } = this;
    const rises = board.kind === 'rise';
    const here = this.state!.timed || late;
    shark.visible = here && (late || evening > 0.12);
    if (!shark.visible) return;
    const to = late ? 1 : clamp01((evening - 0.12) / 0.88) * 0.85;
    this.near = calm ? to : approach(this.near, to, 3, dt);
    const { near } = this;
    const far = rises ? 3.6 : at!.half - 1.3;
    const turns = late || calm ? 0 : t * (0.5 + near * 0.7);
    const x = late
      ? rises
        ? at!.glass + 2.3
        : at!.half - 2.4
      : calm
        ? far
        : Math.cos(turns) * far;
    const side = Math.sin(turns) > 0 ? -1 : 1;
    // In the end it comes up with a hat of foam on its head, high enough to leave the places on a
    // raft clear.
    this.up = late ? (calm ? 1 : approach(this.up, 1, 4, dt)) : 0;
    const size = 0.5 + near * 0.5 + this.up * 0.2;
    shark.position.x = calm ? x : approach(shark.position.x, x, late ? 4 : 12, dt);
    // Only its fin looks out of the water, until it is here.
    const level = rises ? BEHIND : tub.water.at(shark.position.x, calm);
    this.hat.visible = late;
    shark.position.y = level - 0.95 * size + near * 0.28 + this.up * (board.kind === 'raft' ? 1.6 : 0.72) + (late && !calm ? Math.sin(t * 3) * 0.05 : 0); // prettier-ignore
    shark.position.z = rises ? -0.6 + near : -0.95 + near * 0.35;
    shark.scale.set(size * (late ? 1 : side), size, size * 0.7);
  }
  private light(evening: number, late: boolean, dt: number) {
    const { sun, lamp } = this;
    this.night = this.calm ? +late : approach(this.night, late ? 1 : 0, 2, dt);
    const { night } = this;
    sun.intensity = 1.9 - evening * 0.4 * (1 - night) - night * 1.1;
    lamp.intensity = 2.1 - evening * 0.25 * (1 - night) - night * 0.5;
    sun.color.lerpColors(DAY, DUSK, night);
    lamp.color.lerpColors(DAY, DUSK, night * 0.8);
  }

  // ---- Drops and bubbles -----------------------------------------------------------------------------------

  private happens({ what, x, y, power }: Happens) {
    const spec = this.fx.spec.reset();
    if (what === 'thud') {
      for (let n = 0; n < 7; n++) this.bubble(x + (Math.random() - 0.5) * 0.9, y + 0.2);
      return;
    }
    const many = Math.round(14 + power * 26);
    spec.shape = ParticleShape.Disc;
    spec.cover = 0.9;
    spec.fall = 9;
    spec.hold = 0.7;
    for (let n = 0; n < many; n++) {
      spec.color.set(n % 3 ? '#e4f8ff' : LOOK.water);
      spec.size = 0.08 + Math.random() * 0.13;
      spec.life = 0.5 + Math.random() * 0.45;
      const off = Math.random() * 2 - 1;
      this.fx.emit(x + off * 0.3, y + 0.05, 0.3 + Math.random() * 0.5, off * (1.2 + power * 1.6), (2 + Math.random() * 3) * (0.6 + power * 0.6), 0); // prettier-ignore
    }
  }
  private bubble(x: number, y: number) {
    const spec = this.fx.spec.reset();
    spec.shape = ParticleShape.Glow;
    spec.cover = 0.35;
    spec.color.set('#e8fbff');
    spec.size = 0.1 + Math.random() * 0.12;
    spec.life = 0.55 + Math.random() * 0.5;
    spec.curl = 0.4;
    spec.curlRate = 6;
    this.fx.emit(x, y, 0.5, 0, 1.6 + Math.random(), 0);
  }
  private confetti(t: number) {
    this.nextBits = t + 0.05;
    const { width, at } = this;
    const spec = this.fx.spec.reset();
    spec.shape = ParticleShape.Crumb;
    spec.cover = 1;
    spec.life = 2.8;
    spec.size = 0.16;
    spec.fall = 1.4;
    spec.drag = 0.5;
    spec.curl = 0.6;
    spec.curlRate = 1.3;
    spec.color.set(CONFETTI[Math.floor(Math.random() * CONFETTI.length)]!);
    this.fx.emit((Math.random() - 0.5) * (width / at!.unit), at!.top + 0.4, 1.2, (Math.random() - 0.5) * 0.4, -1.8, 0); // prettier-ignore
  }

  override dispose() {
    super.dispose();
    this.fx.dispose();
    this.foam.dispose();
    for (const water of this.waters) water.dispose();
    for (const material of [this.glow, this.pane, this.white, this.red]) material.dispose();
    this.kit.dispose();
  }
}
