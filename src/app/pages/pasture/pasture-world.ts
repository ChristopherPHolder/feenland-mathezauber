import { Group, Mesh, MeshBasicMaterial, type Matrix4, type Object3D } from 'three';
import {
  approach,
  clamp01,
  easeOut,
  easeOutBack,
  EventCounter,
  smooth,
} from '../../shared/three/motion';
import { aimFarCamera } from '../../shared/three/far-camera';
import { ParticleShape, ParticleSystem } from '../../shared/three/particles';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { Dweller, type Spot } from './pasture-dweller';
import { PastureEvening } from './pasture-evening';
import { PIECE_SECONDS, type PastureFrame } from './pasture-frame';
import { Land } from './pasture-land';
import {
  cellMiddle,
  DISTANCE,
  layoutFor,
  pegsOf,
  PITCH,
  unproject,
  worldX,
  worldZ,
  type Layout,
} from './pasture-layout';
import { lightHill } from './pasture-light';
import {
  growPanel,
  Kit,
  makeBrook,
  makeBush,
  makeHalfSod,
  LAWN_LOOKS,
  makeLawn,
  makePanel,
  makePeg,
  makePennant,
  makePond,
  makePuff,
  makeRock,
  makeSod,
  noise,
  makeSoil,
  makeTree,
  makeWall,
  placePanel,
  placeSlant,
  placeWall,
  ringGeometry,
  SOD_LOOKS,
  SOD_TOP,
} from './pasture-models';
import {
  boxOf,
  colOf,
  halfCell,
  halfCorner,
  placeOfEdge,
  rowOf,
  walkOrder,
  type Edges,
  type Grid,
} from './pasture-shapes';
import type { Fun } from './pasture-tasks';

const DROP = 0.34;
const LIFT = 0.2;
const RISE = 0.3;
const PETALS = ['#ff9cc0', '#ffe066', '#ffffff', '#b9a2f5', '#8bd76c'];

interface Tile {
  readonly mesh: Mesh;
  /** When it came down, or went up again. */
  since: number;
  gone: boolean;
  /** Part of a mown lawn, without the sides of its tile. */
  readonly mown: boolean;
}
interface Piece {
  readonly mesh: Mesh;
  readonly at: Matrix4;
  since: number;
}

/**
 * The hillside in play. It draws the frame the game hands it and never decides anything: tiles
 * drop where grass was laid, the fence rises where it stands, and when an order is done the
 * dragon hops in and does what it wished for.
 */
export class PastureWorld extends Stage implements StateWorld<PastureFrame> {
  private readonly kit = new Kit();
  private readonly land = new Land(this.kit, this.sun, this.fill);
  private readonly fx = new ParticleSystem({ capacity: 500 });
  private readonly evening = new PastureEvening(this.kit, this.fx);
  private readonly ground = new Group();
  private readonly grass = new Group();
  private readonly fenceRoot = new Group();
  private readonly props = new Group();
  private readonly clouds = new Group();
  private readonly pegs = new Group();

  private at: Layout = layoutFor(0, 0, { cols: 5, rows: 4 });
  private sized = false;
  private frame?: PastureFrame;
  private groundKey = '';
  private tiles = new Map<number, Tile>();
  private leaving: Tile[] = [];
  private pieces = new Map<number, Piece>();
  private dweller?: Dweller;
  private who = '';
  private readonly slips = new EventCounter();
  private slipAt = -9;
  /** When the order was done, and when the dragon has arrived. */
  private doneAt = -9;
  private playFrom = Infinity;
  private fun: Fun | null = null;
  private step = 0;
  private stepAt = 0;
  private bush?: Mesh;
  private readonly rings: Mesh[] = [];
  private readonly ringPaint = new MeshBasicMaterial({
    color: '#e9fbff',
    transparent: true,
    opacity: 0.8,
    depthWrite: false,
  });
  private share = 1;

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, {
      fov: 12,
      shadows: true,
      shadowSoftness: 3,
      toneMapping: 'neutral',
      background: '#e4f6ff',
    });
    lightHill(this, 7.5);
    this.scene.add(
      this.land.root,
      this.ground,
      this.pegs,
      this.grass,
      this.fenceRoot,
      this.props,
      this.clouds,
      this.evening.root,
      this.fx,
    );
  }

  protected override layout() {
    const grid = this.frame?.grid ?? this.at.grid;
    this.at = layoutFor(this.width, this.height, grid, this.frame?.timed);
    // The backdrop hangs on the camera, so the camera is aimed first.
    aimFarCamera(this.camera, this.at, { pitch: PITCH, distance: DISTANCE });
    this.evening.layout(this.at);
    const keep = this.frame?.timed ? this.evening.places : [];
    this.land.layout(this.at, this.camera, keep, this.around);
    this.sized = true;
    if (this.frame) {
      this.groundKey = '';
      this.sync(this.frame, true);
    }
  }

  setState(frame: PastureFrame) {
    const first = !this.frame;
    const { grid } = this.at;
    const moved = !!frame.timed !== !!this.frame?.timed;
    this.frame = frame;
    if (!this.sized) return;
    if (moved || frame.grid.cols !== grid.cols || frame.grid.rows !== grid.rows) {
      this.layout();
      return;
    }
    this.sync(frame, first);
  }

  // ---- Bringing the scene in line with the frame ---------------------------------------------------

  private sync(frame: PastureFrame, still: boolean) {
    const now = this.elapsed;
    const key = `${frame.turn}|${frame.grid.cols}x${frame.grid.rows}|${frame.plot.join()}|${frame.things.map(({ what, cell }) => what + cell).join()}|${frame.wall}|${frame.brook}|${frame.halves?.join()}`;
    const fresh = key !== this.groundKey;
    if (fresh) {
      this.evening.settle();
      this.groundKey = key;
      this.buildGround(frame);
      this.settle();
    }
    this.syncTiles(frame, still || fresh);
    this.syncFence(frame, still);
    this.syncClouds(frame, still || fresh);
    this.syncDragon(frame, still);
    this.pegs.visible = frame.pegs;
    if (this.slips.take(frame.misses) && !still) this.slipAt = now;
    if (!still) return;
    this.share = frame.sun ?? 1;
    this.land.tint(this.share);
  }

  private buildGround(frame: PastureFrame) {
    const { kit, ground, props, pegs, grid } = { ...this, grid: frame.grid };
    ground.clear();
    props.clear();
    pegs.clear();
    for (const [, tile] of this.tiles) tile.mesh.removeFromParent();
    for (const tile of this.leaving) tile.mesh.removeFromParent();
    for (const [, piece] of this.pieces) piece.mesh.removeFromParent();
    this.tiles.clear();
    this.leaving = [];
    this.pieces.clear();
    this.rings.length = 0;
    for (const cell of frame.plot) {
      const soil = makeSoil(kit, cell);
      this.put(soil, grid, cell);
      soil.receiveShadow = true;
      ground.add(soil);
    }
    const wet = frame.things.filter(({ what }) => what === 'pond').map(({ cell }) => cell);
    if (wet.length) {
      const { col, row, wide, high } = boxOf(grid, wet);
      const pond = makePond(kit, wide, high);
      pond.position.set(worldX(grid, col + wide / 2), 0, worldZ(grid, row + high / 2));
      props.add(pond);
      for (let n = 0; n < 2; n++) {
        const ring = new Mesh(ringGeometry(kit), this.ringPaint);
        ring.position.copy(pond.position).setY(0.11);
        ring.visible = false;
        props.add(ring);
        this.rings.push(ring);
      }
    }
    for (const { what, cell } of frame.things) {
      if (what === 'pond') continue;
      const thing = what === 'rock' ? makeRock(kit) : makeTree(kit, cell);
      this.put(thing, grid, cell);
      if (what === 'tree') thing.scale.setScalar(1.08);
      thing.castShadow = thing.receiveShadow = true;
      props.add(thing);
    }
    if (frame.wall)
      for (let col = 0; col < grid.cols; col++) {
        const stones = makeWall(kit, col);
        placeWall(stones, worldX(grid, col + 0.5), worldZ(grid, 0) - 0.04);
        stones.castShadow = stones.receiveShadow = true;
        props.add(stones);
      }
    if (frame.brook)
      props.add(makeBrook(kit, frame.brook === 'up' ? grid.rows : grid.cols, frame.brook));
    const marked = frame.cells.length && frame.pegs ? frame.cells : [];
    for (const { x, z } of pegsOf(grid, marked)) {
      const peg = makePeg(kit);
      peg.position.set(x, 0, z);
      peg.castShadow = true;
      pegs.add(peg);
    }
  }
  private put(mesh: Object3D, grid: Grid, cell: number) {
    const { x, z } = cellMiddle(grid, cell);
    mesh.position.set(x, 0, z);
  }

  private syncTiles(frame: PastureFrame, still: boolean) {
    const now = this.elapsed;
    const calm = this.calm || still;
    const want = new Set(frame.cells);
    for (const [cell, tile] of this.tiles) {
      if (want.has(cell)) {
        if (tile.mown === frame.mown) continue;
        // The lawn turns into tiles, so they can be counted.
        tile.mesh.removeFromParent();
        this.tiles.delete(cell);
        continue;
      }
      this.tiles.delete(cell);
      if (calm) tile.mesh.removeFromParent();
      else {
        tile.gone = true;
        tile.since = now;
        this.leaving.push(tile);
        this.crumbs(tile.mesh.position.x, tile.mesh.position.z, 5);
      }
    }
    const halves = new Map(frame.halves?.map((half) => [halfCell(half), halfCorner(half)]));
    for (const cell of frame.cells) {
      if (this.tiles.has(cell)) continue;
      const corner = halves.get(cell);
      const shade = ((colOf(frame.grid, cell) + rowOf(frame.grid, cell)) % 2) as 0 | 1;
      const mesh = frame.mown
        ? makeLawn(this.kit, Math.floor(noise(cell * 3 + 1) * LAWN_LOOKS))
        : corner === undefined
          ? makeSod(this.kit, shade, cell % SOD_LOOKS)
          : makeHalfSod(this.kit, shade, corner);
      this.put(mesh, frame.grid, cell);
      mesh.castShadow = !frame.mown;
      mesh.receiveShadow = true;
      this.grass.add(mesh);
      this.tiles.set(cell, { mesh, since: calm ? -9 : now, gone: false, mown: frame.mown });
    }
  }

  private syncFence(frame: PastureFrame, still: boolean) {
    const now = this.elapsed;
    // A slanted corner has its own piece from corner to corner, under a number below zero.
    const slants = frame.fun ? (frame.halves ?? []).map((half) => -1 - half) : [];
    const want = new Set([...frame.fence, ...slants]);
    for (const [edge, piece] of this.pieces)
      if (!want.has(edge)) {
        piece.mesh.removeFromParent();
        this.pieces.delete(edge);
      }
    const fresh = frame.fence.filter((edge) => !this.pieces.has(edge));
    const corners = slants.filter((slant) => !this.pieces.has(slant));
    if (!fresh.length && !corners.length) return;
    // One piece the child has just put up; or a whole fence, which builds itself once round.
    const inOrder: Edges = fresh.length > 2 ? walkOrder(frame.grid, fresh) : fresh;
    const slow = frame.fun !== null && !this.calm && !still;
    [...inOrder, ...corners].forEach((edge, n) => {
      const mesh = makePanel(this.kit);
      if (edge < 0) {
        const { x, z } = cellMiddle(frame.grid, halfCell(-1 - edge));
        placeSlant(mesh, x, 0.05, z, halfCorner(-1 - edge));
      } else {
        const { x, z, across } = placeOfEdge(frame.grid, edge);
        placePanel(mesh, worldX(frame.grid, x), 0.05, worldZ(frame.grid, z), across);
      }
      mesh.castShadow = mesh.receiveShadow = true;
      this.fenceRoot.add(mesh);
      this.pieces.set(edge, {
        mesh,
        at: mesh.matrix.clone(),
        since: still || this.calm ? -9 : slow ? now + 0.3 + n * PIECE_SECONDS : now,
      });
    });
  }

  private syncClouds(frame: PastureFrame, still: boolean) {
    if (still || frame.cloud.length > this.clouds.children.length) {
      this.clouds.clear();
      for (const cell of frame.cloud) {
        const puff = makePuff(this.kit, cell);
        const { x, z } = cellMiddle(frame.grid, cell);
        puff.position.set(x, 0.62, z - 0.18);
        puff.castShadow = true;
        this.clouds.add(puff);
      }
      this.cloudAway = 0;
    }
    this.cloudGone = !frame.cloud.length;
  }
  private cloudGone = true;
  private cloudAway = 0;

  // ---- The dragon ------------------------------------------------------------------------------------

  private waitingSpot(): { spot: Spot; size: number } {
    const { dragon } = this.at;
    const spot = unproject(this.at, dragon.x, dragon.y);
    return { spot, size: dragon.size / this.at.scale };
  }

  private syncDragon(frame: PastureFrame, still: boolean) {
    const { dragon } = frame;
    const key = dragon ? `${frame.turn}|${dragon.who.id}|${dragon.stage}` : '';
    if (key !== this.who) {
      this.dweller?.dispose();
      this.dweller = undefined;
      this.who = key;
      this.settle();
      if (dragon) {
        this.dweller = new Dweller(dragon.who, dragon.stage);
        this.dweller.root.traverse((part) => {
          if (part instanceof Mesh) part.castShadow = true;
        });
        this.scene.add(this.dweller.root);
        const { spot, size } = this.waitingSpot();
        if (still || this.calm) this.dweller.place(spot, size);
        else {
          // It comes hopping over the ridge from the side.
          const from = unproject(this.at, -this.at.dragon.size, this.at.dragon.y);
          this.dweller.place(from, size);
          this.dweller.hop({ x: (from.x + spot.x) / 2, z: spot.z }, this.elapsed, { time: 0.36 });
          this.dweller.hop(spot, this.elapsed, { time: 0.36 });
        }
      }
    }
    if (!this.dweller) return;
    if (still && !frame.fun) {
      const { spot, size } = this.waitingSpot();
      this.dweller.place(spot, size);
    }
    if (frame.fun && !this.fun) this.moveIn(frame, frame.fun, still);
    else if (!frame.fun && this.fun) this.settle();
  }

  /** Forgets the little scene at the end of an order. */
  private settle() {
    this.fun = null;
    this.playFrom = Infinity;
    this.step = 0;
    this.bush?.removeFromParent();
    this.bush = undefined;
    for (const ring of this.rings) ring.visible = false;
    for (const flag of this.flags) flag.removeFromParent();
    this.flags = [];
    if (this.dweller) {
      this.dweller.curlGoal = 0;
      this.dweller.duck = 0;
      this.dweller.ground = 0;
    }
  }
  private flags: Mesh[] = [];

  private moveIn(frame: PastureFrame, fun: Fun, still: boolean) {
    const dweller = this.dweller!;
    const now = this.elapsed;
    this.fun = fun;
    this.doneAt = still ? -9 : now;
    const home = this.startOf(frame.grid, fun);
    const size = this.sizeFor(fun);
    if (frame.finale) this.raiseFlags(frame);
    if (still || this.calm) {
      dweller.ground = SOD_TOP;
      dweller.place(home, size);
      this.arrive(frame, fun, now);
      return;
    }
    dweller.model.cheer(now);
    const wait = 0.35 + frame.fence.length * PIECE_SECONDS;
    const from = dweller.spot;
    const middle = { x: (from.x + home.x) / 2, z: (from.z + home.z) / 2 };
    const between = Math.sqrt(dweller.tall * size);
    dweller.hop(middle, now, { wait, time: 0.5, high: 1, size: between });
    dweller.hop(home, now, {
      wait: 0.02,
      time: 0.55,
      high: 1.1,
      size,
      landed: () => {
        dweller.ground = SOD_TOP;
        this.petals(home, frame.finale ? 34 : 18);
        dweller.model.wiggle(this.elapsed);
        this.arrive(frame, fun, this.elapsed + 0.55);
      },
    });
  }
  private startOf(grid: Grid, { play, cells }: Fun): Spot {
    if (play === 'nap') {
      const spots = cells.map((cell) => cellMiddle(grid, cell));
      return {
        x: spots.reduce((sum, { x }) => sum + x, 0) / spots.length,
        z: spots.reduce((sum, { z }) => sum + z, 0) / spots.length + 0.22,
      };
    }
    const { x, z } = cellMiddle(grid, cells[0]);
    return { x, z: z + 0.2 };
  }
  private sizeFor({ play }: Fun): number {
    return play === 'nap' ? 1.5 : play === 'hide' ? 0.98 : 1.08;
  }
  private raiseFlags(frame: PastureFrame) {
    const { col, row, wide } = boxOf(frame.grid, frame.cells);
    for (const x of [col, col + wide]) {
      const flag = makePennant(this.kit);
      flag.position.set(worldX(frame.grid, x), 0.02, worldZ(frame.grid, row));
      flag.castShadow = true;
      this.scene.add(flag);
      this.flags.push(flag);
    }
  }

  private arrive(frame: PastureFrame, fun: Fun, now: number) {
    this.playFrom = now;
    this.stepAt = now;
    this.step = 0;
    if (fun.play === 'hide') {
      this.bush = makeBush(this.kit, 1);
      const { x, z } = cellMiddle(frame.grid, fun.cells[0]);
      this.bush.position.set(x, SOD_TOP, z + 0.36);
      this.bush.castShadow = true;
      this.scene.add(this.bush);
    }
    if (fun.play === 'nap') this.dweller!.curlGoal = 1;
  }

  /** What the dragon does in its new home, over and over. */
  private play(now: number) {
    const { fun, frame, dweller } = this;
    if (!fun || !frame || !dweller || now < this.playFrom) return;
    const since = now - this.playFrom;
    const { grid } = frame;
    switch (fun.play) {
      case 'dash': {
        if (this.calm || dweller.busy || now < this.stepAt) return;
        // Along the line and back again, quick little leaps with dust behind them.
        const ahead = this.step % 2 === 0;
        const line = ahead ? fun.cells.slice(1) : [...fun.cells].reverse().slice(1);
        for (const cell of line) {
          const { x, z } = cellMiddle(grid, cell);
          dweller.hop({ x, z: z + 0.2 }, now, {
            time: 0.19,
            high: 0.13,
            wait: 0,
            landed: () => this.dust(dweller.spot),
          });
        }
        this.step++;
        this.stepAt = now + line.length * 0.19 + 1.1;
        return;
      }
      case 'nap':
        if (now > this.stepAt + 1.5 && !this.calm) {
          this.stepAt = now;
          this.snore(dweller.spot);
        }
        return;
      case 'hide': {
        // Down behind the bush, and up again to peep.
        const wave = (since * 0.42) % 1;
        const peep = wave < 0.16 || (wave > 0.62 && wave < 0.84);
        dweller.duck = approach(dweller.duck, this.calm ? 0.25 : peep ? 0 : 1, 9, 1 / 60);
        if (this.bush) {
          const grown = easeOutBack(clamp01(since / 0.4));
          this.bush.scale.setScalar((this.calm ? 1 : grown) * 1.35);
          this.bush.rotation.z = this.calm ? 0 : Math.sin(now * 13) * 0.035 * (peep ? 0 : 1);
        }
        return;
      }
      case 'drink': {
        const pond = frame.things.filter(({ what }) => what === 'pond').map(({ cell }) => cell);
        const from = cellMiddle(grid, fun.cells[0]);
        const to = pond
          .map((cell) => cellMiddle(grid, cell))
          .sort(
            (a, b) =>
              Math.hypot(a.x - from.x, a.z - from.z) - Math.hypot(b.x - from.x, b.z - from.z),
          )[0];
        dweller.face(Math.max(-1.5, Math.min(1.5, (to.x - from.x) * 1.4)));
        if (this.calm) return;
        const sip = Math.sin(since * 2.2) > 0.1;
        dweller.model.look(0, sip ? 0.5 : -0.1, now, 0.3);
        this.rings.forEach((ring, n) => {
          const t = (since * 0.7 + n / 2) % 1;
          ring.visible = true;
          ring.position.x = to.x;
          ring.position.z = to.z;
          ring.scale.set(0.05 + t * 0.28, 1, 0.05 + t * 0.24);
        });
        this.ringPaint.opacity = 0.75;
        return;
      }
      case 'romp': {
        if (this.calm || dweller.busy || now < this.stepAt) return;
        const cell = fun.cells[++this.step % fun.cells.length];
        const { x, z } = cellMiddle(grid, cell);
        dweller.hop({ x, z: z + 0.2 }, now, {
          time: 0.4,
          high: 0.4,
          landed: () => this.dust(dweller.spot),
        });
        this.stepAt = now + 0.95;
      }
    }
  }

  // ---- Sparks and dust ------------------------------------------------------------------------------------

  private crumbs(x: number, z: number, count: number) {
    const spec = this.fx.spec.reset();
    spec.shape = ParticleShape.Crumb;
    spec.life = 0.5;
    spec.size = 0.1;
    spec.fall = 6;
    spec.cover = 1;
    for (let n = 0; n < count; n++) {
      spec.color.set(n % 2 ? '#7a4f2c' : '#6cc458');
      const a = Math.random() * Math.PI * 2;
      this.fx.emit(
        x + Math.cos(a) * 0.4,
        0.12,
        z + Math.sin(a) * 0.4,
        Math.cos(a) * 0.8,
        1.6,
        Math.sin(a) * 0.8,
      );
    }
  }
  private dust({ x, z }: Spot) {
    if (this.calm) return;
    const spec = this.fx.spec.reset();
    spec.shape = ParticleShape.Puff;
    spec.life = 0.55;
    spec.size = 0.2;
    spec.grow = 0.8;
    spec.drag = 3;
    spec.alpha = 0.65;
    spec.cover = 1;
    spec.color.set('#f3f7da');
    for (const side of [-1, 1]) this.fx.emit(x + side * 0.12, 0.2, z + 0.1, side * 0.8, 0.5, 0.1);
  }
  private petals({ x, z }: Spot, count: number) {
    const spec = this.fx.spec.reset();
    spec.life = 1.5;
    spec.fall = 2.2;
    spec.drag = 1.1;
    spec.cover = 1;
    spec.curl = 0.6;
    spec.curlRate = 1.3;
    spec.hold = 0.7;
    for (let n = 0; n < count; n++) {
      spec.shape = n % 4 === 0 ? ParticleShape.Star : ParticleShape.Disc;
      spec.size = 0.1 + Math.random() * 0.09;
      spec.color.set(PETALS[n % PETALS.length]);
      const a = (n / count) * Math.PI * 2;
      const speed = 1 + Math.random() * 1.6;
      this.fx.emit(
        x,
        0.35,
        z,
        Math.cos(a) * speed,
        2 + Math.random() * 1.6,
        Math.sin(a) * speed * 0.7,
      );
    }
  }
  /** How sleepy the waiting dragon is: 0 by day, 1 in the dark. */
  private get sleepy(): number {
    const sun = this.frame?.sun ?? 1;
    return sun <= 0 ? 1 : Math.min(0.9, clamp01((0.25 - sun) / 0.2));
  }
  private nods(t: number): boolean {
    return !this.calm && this.sleepy < 1 && t % 1.9 < 0.95;
  }

  private snore({ x, z }: Spot, big = 1) {
    const spec = this.fx.spec.reset();
    spec.shape = ParticleShape.Disc;
    spec.life = 2.1;
    spec.size = 0.13;
    spec.grow = 0.9;
    spec.alpha = 0.75;
    spec.cover = 1;
    spec.fadeIn = 0.3;
    spec.curl = 0.25;
    spec.curlRate = 0.7;
    spec.color.set('#ffffff');
    this.fx.emit(x + 0.35 * big, 0.9 * big, z - 0.5 * big, 0.12, 0.42, -0.2);
  }

  // ---- Every frame ---------------------------------------------------------------------------------------------

  protected override update(dt: number, t: number) {
    const { frame, dweller } = this;
    if (!frame) return;
    for (const { mesh, since } of this.tiles.values()) {
      const age = t - since;
      if (age > DROP + 0.4) {
        if (mesh.position.y !== 0) mesh.position.y = 0;
        mesh.scale.setScalar(1);
        continue;
      }
      const k = clamp01(age / DROP);
      mesh.position.y = (1 - easeOut(k)) * 1.1;
      const land = clamp01((age - DROP * 0.7) / 0.4);
      const flat = 0.16 * Math.sin(land * Math.PI) * (1 - land);
      mesh.scale.set(1 + flat, 1 - flat * 2, 1 + flat);
    }
    this.leaving = this.leaving.filter(({ mesh, since }) => {
      const k = clamp01((t - since) / LIFT);
      mesh.position.y = easeOut(k) * 0.9;
      mesh.scale.setScalar(1 - k * 0.75);
      if (k >= 1) mesh.removeFromParent();
      return k < 1;
    });
    for (const { mesh, at, since } of this.pieces.values()) {
      const age = t - since;
      if (age > RISE + 0.1 && mesh.userData['done']) continue;
      mesh.visible = age >= 0;
      growPanel(mesh, at, Math.max(0.02, easeOutBack(clamp01(age / RISE))));
      mesh.userData['done'] = age > RISE;
    }
    if (this.cloudGone && this.clouds.children.length) {
      this.cloudAway += dt / 0.9;
      const k = this.calm ? 1 : smooth(clamp01(this.cloudAway));
      this.clouds.position.set(k * 2.5, k * 1.4, 0);
      for (const puff of this.clouds.children) puff.scale.setScalar(Math.max(0.01, 1 - k));
      if (k >= 1) this.clouds.clear();
    } else if (this.clouds.children.length) {
      this.clouds.position.set(this.calm ? 0 : Math.sin(t * 0.7) * 0.05, 0, 0);
      this.clouds.children.forEach((puff, n) =>
        puff.scale.setScalar(1 + (this.calm ? 0 : Math.sin(t * 1.1 + n * 1.7) * 0.03)),
      );
    }

    if (dweller) {
      const slip = t - this.slipAt;
      if (slip >= 0 && slip < 0.85) {
        // It shakes its head: not quite.
        dweller.model.look(Math.sin(slip * 15) * 0.55, 0.05, t, 0.1);
      } else if (!this.fun && !dweller.busy && this.sleepy > 0 && this.nods(t)) {
        // Its head sinks, and comes up with a start.
        dweller.model.look(0.1, 0.55, t, 0.1);
      } else if (!this.fun && !dweller.busy) {
        // Waiting, it looks over to where its meadow grows.
        const toPlot = this.at.wide ? 0.55 : 0.35;
        if (Math.sin(t * 0.6) > 0.2) dweller.model.look(toPlot, -0.12, t, 0.2);
      }
      // Beside its bare plot it falls asleep in the dark; a slip or the last tile wakes it.
      if (!this.fun) dweller.curlGoal = this.sleepy === 1 && slip > 1.6 ? 1 : 0;
      if (dweller.curlGoal && !this.fun && !this.calm && t > this.stepAt + 1.8) {
        this.stepAt = t;
        this.snore(dweller.spot, dweller.tall / 1.5);
      }
      this.play(t);
      dweller.update(t, dt, this.calm);
    }
    for (const flag of this.flags) {
      flag.scale.setScalar(this.calm ? 1 : easeOutBack(clamp01((t - this.doneAt - 0.2) / 0.4)));
      flag.rotation.y = this.calm ? 0 : Math.sin(t * 3 + flag.position.x) * 0.16;
    }

    const goal = frame.sun ?? 1;
    if (Math.abs(goal - this.share) > 0.002) {
      this.share = this.calm ? goal : approach(this.share, goal, 2.5, dt);
      this.land.tint(this.share);
    }
    this.land.update(dt, this.calm);
    this.scene.environmentIntensity = 0.38 - 0.16 * this.land.night;
    this.evening.update(
      dt,
      t,
      this.calm,
      { sun: frame.sun, night: this.land.night, timed: !!frame.timed },
      this.sun,
    );
    this.fx.update(dt);
  }

  override dispose() {
    this.land.dispose();
    this.scene.environment?.dispose();
    this.ringPaint.dispose();
    super.dispose();
    this.kit.dispose();
  }
}
