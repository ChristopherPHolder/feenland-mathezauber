import {
  Color,
  Group,
  HemisphereLight,
  type InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  Vector3,
} from 'three';
import { aimFarCamera } from '../../shared/three/far-camera';
import { clamp01, easeOutBack, EventCounter, smooth } from '../../shared/three/motion';
import { ParticleShape, ParticleSystem } from '../../shared/three/particles';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { followGone } from '../../shared/three/time-gone';
import { Kit } from '../../shared/three/toy-kit';
import { BREEDS, type DogId, FOX } from './snow-breeds';
import { type Grid, sizeOf, type ThingId, xOf, yOf } from './snow-field';
import { PARTY, ropesOf, type SnowFrame, type Trip } from './snow-frame';
import type { Team } from './snow-game';
import { PITCH, project, type SnowLayout, snowLayout, UPRIGHT } from './snow-layout';
import { LIGHT, SKY, SNOW, TEAM } from './snow-looks';
import {
  CRUST,
  DogModel,
  makeArrow,
  makeBehind,
  makeCrust,
  makeField,
  makeFlag,
  makeGlowShape,
  makeHole,
  makeIce,
  makePeg,
  makePine,
  makePost,
  makeRope,
  makeSky,
  makeSledge,
  makeThing,
} from './snow-models';
import { type Pose, Runner } from './snow-runner';
import { SHADY, STORMY } from './snow-drifts';
import { SnowedIn } from './snow-snowed-in';

export interface SnowState {
  readonly frame: SnowFrame;
  /** The time track runs along the top of the scene. */
  readonly timed: boolean;
  /** There is a clock, wherever its track runs: only then the snow piles up. */
  readonly clock: boolean;
}

const NEVER = -100;
/** So far away that near and far are the same size: the buttons lie on a plain grid. */
const DISTANCE = 420;
const MOST = 64;
const HIDDEN = new Matrix4().makeScale(0, 0, 0);
const UP = new Vector3(0, 1, 0);
/** How far a dog stands turned from us, and how far it leans back. */
const ASIDE = 1.05;
const LEANS = 0.32;
/** The snowstorm blows over the field. */
const BLOWS = 1.4;

/**
 * Snow Dogs: a snowfield at the edge of a village, seen a little from above. A dog waits on the path
 * below it. Sent to a square it runs along the letters, turns, runs up, and digs.
 */
export class SnowWorld extends Stage implements StateWorld<SnowState> {
  private readonly kit = new Kit();
  private readonly spray = new ParticleSystem({ capacity: 260 });
  /** The falling snow, on a sheet of its own in front of everything. */
  private readonly flakes = new ParticleSystem({ capacity: 420 });
  private readonly air = new Group();
  /** From the lower left corner of the field; one unit a square, and up the field is away from us. */
  private readonly board = new Group();
  /** Drawings that stand upright, square to the screen. */
  private readonly behind = new Group();
  private readonly light = new MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  private readonly sky = makeSky(this.kit, this.light);
  private readonly village = makeBehind(this.kit);
  private readonly snowed = new SnowedIn(this.kit);
  /** How much of the time is gone, as the snow shows it. */
  private gone = 0;
  private readonly clear = new Color('#ffffff');
  private readonly grey = new Color(STORMY);
  private readonly fair = new Color(SNOW.ground);
  private readonly shady = new Color(SHADY);
  private readonly earth = new MeshStandardMaterial({ color: SNOW.ground, roughness: 0.9 });
  private readonly ground: Mesh;
  private readonly path: Mesh;
  private readonly glow = new MeshBasicMaterial({
    color: '#ffffff',
    transparent: true,
    opacity: 0.6,
    depthWrite: false,
    toneMapped: false,
  });
  private readonly glows: InstancedMesh;
  private readonly flag = makeFlag(this.kit);
  private readonly peg = makePeg(this.kit);
  private readonly post = makePost(this.kit);
  private readonly posts = [0, 1, 2, 3, 4].map(() => makePost(this.kit));
  private readonly ropes = [0, 1, 2, 3].map(() => makeRope(this.kit));
  private readonly arrows = Array.from({ length: 12 }, () => makeArrow(this.kit));
  /** The trees that stand on the field itself. */
  private readonly wood = Array.from({ length: 14 }, () => makePine(this.kit));
  private readonly ice = makeIce(this.kit);
  private readonly pines = Array.from({ length: 10 }, () => makePine(this.kit));
  private readonly sledge = makeSledge(this.kit);
  private readonly models = new Map<string, DogModel>();
  private readonly runners: Record<Team, Runner> = {
    me: new Runner([0, -1], -1),
    fox: new Runner([5, -1], -1),
  };
  /** Of this kind of field: squares or crossings. */
  private crust?: InstancedMesh;
  private hollow?: InstancedMesh;
  private field?: Mesh;
  private points?: boolean;
  private things: { readonly mesh: Mesh; readonly squares: readonly number[]; size: number }[] = [];
  private finds = new Map<number, Mesh>();
  private state?: SnowState;
  private at?: SnowLayout;
  private sized = false;
  private game = Number.NaN;
  private bornAt = NEVER;
  /** When the snow on a square went, and when it came back. */
  private dugAt: number[] = [];
  private filledAt: number[] = [];
  private open = new Set<number>();
  private trip = 0;
  private seen = 0;
  private readonly storms = new EventCounter();
  private stormAt = NEVER;
  private doneAt = NEVER;
  private readonly v = new Vector3();
  private readonly q = new Quaternion();
  private readonly s = new Vector3();
  private readonly m = new Matrix4();
  private readonly c = new Color();

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { background: SKY.high, toneMapping: 'neutral' });
    const { scene, sun, fill, kit } = this;
    sun.position.set(-6, 12, 7);
    sun.intensity = 2.1;
    sun.color.set('#fffaf0');
    fill.intensity = 0.6;
    const sheet = kit.shape('sheet', () => {
      const made = new PlaneGeometry(1, 1);
      made.rotateX(-Math.PI / 2);
      return made;
    });
    this.ground = new Mesh(sheet, this.earth);
    this.path = new Mesh(sheet, kit.mat(SNOW.path));
    this.glows = makeHole(kit, false, MOST);
    this.glows.geometry = makeGlowShape(kit, false);
    this.glows.material = this.glow;
    this.glows.renderOrder = 5;
    this.behind.rotation.x = -PITCH;
    this.behind.add(this.sky, this.village, this.snowed.banks);
    this.air.rotation.x = -PITCH;
    this.air.add(this.flakes);
    this.board.add(this.ground, this.path, this.glows, this.flag, this.peg, this.post, this.sledge);
    this.board.add(...this.posts, ...this.ropes, ...this.arrows, ...this.pines, this.spray);
    this.board.add(...this.wood, this.ice, this.snowed.drifts, ...this.snowed.tall);
    scene.add(new HemisphereLight('#f4f9ff', '#c9dcf8', 2.3));
    scene.add(this.board, this.behind, this.air);
  }

  protected override layout() {
    this.sized = true;
    if (!this.state) return;
    this.build(this.state);
    this.sync(this.state.frame);
  }
  setState(state: SnowState) {
    const before = this.state;
    this.state = state;
    if (!this.sized) return;
    if (!before || before.timed !== state.timed || before.frame.game !== state.frame.game)
      this.build(state);
    this.sync(state.frame);
  }

  // ---- Building -------------------------------------------------------------------------------------------

  private build({ frame, timed }: SnowState) {
    const { width, height, kit, board } = this;
    const { grid } = frame;
    const { columns, rows, points } = grid;
    const at = (this.at = snowLayout(width, height, grid, { timed, edge: !!frame.edge }));
    const middle = project(at, columns / 2, rows / 2);
    aimFarCamera(
      this.camera,
      { width, height, scale: at.cell, cx: middle.x, cy: middle.y },
      { pitch: PITCH, distance: DISTANCE },
    );
    board.position.set(-columns / 2, 0, rows / 2);
    if (points !== this.points) {
      this.points = points;
      this.crust?.removeFromParent();
      this.hollow?.removeFromParent();
      this.crust?.dispose();
      this.hollow?.dispose();
      this.crust = makeCrust(kit, points, MOST);
      this.hollow = makeHole(kit, points, MOST);
      this.glows.geometry = makeGlowShape(kit, points);
      board.add(this.crust, this.hollow);
    }
    this.field?.removeFromParent();
    this.field = makeField(kit, columns, rows, points);
    board.add(this.field);

    // The snow goes on beyond the scene, behind the header and the desk.
    const { left, right, top, bottom } = this.around;
    const wide = (width + left + right + 160) / at.cell;
    const centre = ((width + right - left) / 2 - at.left) / at.cell;
    const far = rows + (at.bottom - at.horizon - rows * at.high) / at.high;
    const low = -((height + bottom + 60 - at.bottom) / at.high);
    this.ground.position.set(centre, -0.03, -(far + low) / 2);
    this.ground.scale.set(wide, 1, far - low);
    this.path.position.set(centre, -0.02, -at.lane + 0.02);
    this.path.scale.set(wide, 1, 0.94);

    this.behind.position.set(centre - columns / 2, 0, rows / 2 - far);
    const tall = Math.max(70, at.horizon) / at.cell;
    this.village.scale.set(tall, tall, 1);
    this.snowed.banks.scale.copy(this.village.scale);
    this.sky.scale.set(wide, (at.horizon + top + 40) / at.cell, 1);
    this.sky.position.z = -4;
    this.air.position.set(centre - columns / 2, 14 * Math.sin(PITCH), 14 * UPRIGHT);

    const roomy = at.left / at.cell > 2.4;
    this.pines.forEach((pine, n) => {
      const side = n % 2 ? 1 : -1;
      const row = Math.floor(n / 2);
      const x = side < 0 ? -1.75 - (row % 2) * 0.95 : columns + 1.3 + (row % 2) * 0.95;
      pine.visible = roomy;
      pine.position.set(x, 0, -(rows - 0.4 - row * (rows / 4.6)));
      pine.scale.setScalar(0.86 + ((n * 7) % 5) * 0.07);
      pine.rotation.y = n;
    });
    this.runners.me.settle([at.home, at.lane], at.lane);
    this.runners.fox.settle([at.den, at.lane], at.lane);
    for (const model of this.models.values()) model.root.visible = false;
  }
  private modelOf(id: DogId | 'fox'): DogModel {
    let model = this.models.get(id);
    if (!model) {
      const fox = id === 'fox';
      model = new DogModel(this.kit, id, fox ? FOX : BREEDS[id], fox ? TEAM.fox : TEAM.me);
      this.models.set(id, model);
      this.board.add(model.root);
    }
    return model;
  }

  private sync(frame: SnowFrame) {
    const now = this.elapsed;
    const { grid, holes } = frame;
    if (frame.game !== this.game) {
      this.game = frame.game;
      this.bornAt = now;
      this.doneAt = this.stormAt = NEVER;
      this.storms.take(frame.storms);
      this.dugAt = Array.from({ length: sizeOf(grid) }, () => NEVER);
      this.filledAt = [...this.dugAt];
      this.open = new Set(holes.map(({ n }) => n));
      this.trip = frame.trip?.id ?? this.trip;
      this.seen = frame.last?.id ?? this.seen;
      for (const { mesh } of this.things) mesh.removeFromParent();
      for (const mesh of this.finds.values()) mesh.removeFromParent();
      this.finds.clear();
      this.things = frame.things.map(({ id, at, long, up }) => {
        const mesh = this.lay(id, grid, at, up);
        return {
          mesh,
          squares: Array.from({ length: long }, (_, k) => at + k * (up ? grid.columns : 1)),
          size: 1,
        };
      });
    }
    for (const { n, id } of frame.finds)
      if (!this.finds.has(n)) this.finds.set(n, this.lay(id, grid, n, false));
    if (this.storms.take(frame.storms)) this.stormAt = now;
    const open = new Set(holes.map(({ n }) => n));
    for (const n of open)
      if (!this.open.has(n)) {
        this.dugAt[n] = now;
        this.throwSnow(grid, n);
      }
    for (const n of this.open) if (!open.has(n)) this.filledAt[n] = now;
    this.open = open;
    if (frame.trip && frame.trip.id !== this.trip) {
      this.trip = frame.trip.id;
      this.runs(frame.trip, grid);
    }
    if (frame.last && frame.last.id !== this.seen) {
      this.seen = frame.last.id;
      this.runners[frame.last.by].finds(frame.last.outcome);
    }
    if (frame.mood === 'play') this.doneAt = NEVER;
    else if (this.doneAt === NEVER) this.doneAt = now;
  }
  /** A dog stops at the lower edge of its square: it digs in front of its paws. */
  private runs({ by, to }: Trip, grid: Grid) {
    this.runners[by].go(this.elapsed, [xOf(grid, to) + 0.5, yOf(grid, to) + 0.22]);
  }
  private lay(id: ThingId, grid: Grid, at: number, up: boolean): Mesh {
    const mesh = makeThing(this.kit, id);
    // Its upper left corner; what lies up the field begins at the bottom.
    mesh.position.set(xOf(grid, at), 0.03, -yOf(grid, at) - (up ? 0 : 1));
    if (up) mesh.rotation.y = Math.PI / 2;
    this.board.add(mesh);
    return mesh;
  }

  // ---- Every frame ----------------------------------------------------------------------------------------

  protected update(dt: number, t: number) {
    const { state, at, crust, hollow } = this;
    if (!state || !at || !crust || !hollow) return;
    const { frame } = state;
    this.cover(frame, crust, hollow, t);
    this.shine(frame, t);
    this.stand(frame, t);
    this.move(frame, at, t);
    this.pile(state, at, dt);
    this.snow(at, dt, t);
    this.spray.update(dt);
    this.flakes.update(dt);
  }
  private put(
    mesh: InstancedMesh,
    n: number,
    x: number,
    y: number,
    z: number,
    size: number,
    turn = 0,
  ) {
    this.m.compose(
      this.v.set(x, y, z),
      this.q.setFromAxisAngle(UP, turn),
      this.s.setScalar(Math.max(size, 0.0001)),
    );
    mesh.setMatrixAt(n, this.m);
  }

  private cover({ grid }: SnowFrame, crust: InstancedMesh, hollow: InstancedMesh, t: number) {
    const { calm, open } = this;
    const size = sizeOf(grid);
    crust.count = hollow.count = size;
    for (let n = 0; n < size; n++) {
      const [x, z] = [xOf(grid, n) + 0.5, -yOf(grid, n) - 0.5];
      const born = calm ? 1 : smooth(clamp01((t - this.bornAt - (x - z) * 0.03) / 0.35));
      const since = open.has(n) ? t - this.dugAt[n]! : t - this.filledAt[n]!;
      const share = calm ? 1 : smooth(clamp01(since / 0.4));
      const left = open.has(n) ? 1 - share : share;
      // Every heap lies a little differently, so it looks like snow and not like tiles.
      const turn = ((n * 7) % 4) * (Math.PI / 2);
      if (left * born > 0.01) this.put(crust, n, x, 0, z, left * born, turn);
      else crust.setMatrixAt(n, HIDDEN);
      crust.setColorAt(n, this.c.setScalar(0.95 + ((n * 13) % 7) * 0.008));
      this.put(hollow, n, x, 0.01, z, 1);
      if (!open.has(n) && left > 0.98) hollow.setMatrixAt(n, HIDDEN);
    }
    crust.instanceMatrix.needsUpdate = hollow.instanceMatrix.needsUpdate = true;
    if (crust.instanceColor) crust.instanceColor.needsUpdate = true;
  }

  private shine({ grid, help, cursor, mark, mood, things }: SnowFrame, t: number) {
    const { calm, glows, open } = this;
    const size = sizeOf(grid);
    glows.count = size;
    this.glow.opacity = calm ? 0.62 : 0.56 + Math.sin(t * 5) * 0.2;
    const lit = new Set(mood === 'play' ? help?.squares : []);
    // The way through the snow, along to the letter and up to the square.
    for (let n = 0; n < size; n++) {
      const color = lit.has(n)
        ? LIGHT.help
        : mood === 'play' && (cursor === n || mark === n)
          ? mark === n
            ? LIGHT.help
            : LIGHT.cursor
          : null;
      if (!color) {
        glows.setMatrixAt(n, HIDDEN);
        continue;
      }
      const high = open.has(n) ? 0.06 : grid.points ? 0.3 : CRUST + 0.08;
      this.put(glows, n, xOf(grid, n) + 0.5, high, -yOf(grid, n) - 0.5, grid.points ? 0.8 : 1);
      glows.setColorAt(n, this.c.set(color));
    }
    glows.instanceMatrix.needsUpdate = true;
    if (glows.instanceColor) glows.instanceColor.needsUpdate = true;
    // Something long that is out hops up, and at the end everything does, one after the other.
    this.things.forEach(({ mesh, squares }, k) => {
      const out = squares.every((n) => open.has(n));
      mesh.visible = squares.some((n) => open.has(n));
      const last = Math.max(...squares.map((n) => this.dugAt[n]!));
      const hop = out ? pop(t - last - 0.35) + this.wave(t, k) : 0;
      mesh.position.y = 0.03 + (calm ? 0 : hop * 0.5);
    });
    let k = things.length;
    for (const [n, mesh] of this.finds) {
      const since = t - this.dugAt[n]! - 0.3;
      const size = calm ? 1 : easeOutBack(clamp01(since / 0.35));
      mesh.scale.setScalar(Math.max(0.001, size));
      mesh.position.y = 0.03 + (calm ? 0 : pop(since) * 0.5 + this.wave(t, k++) * 0.5);
    }
  }
  /** Everything that was found hops once more when the field is done. */
  private wave(t: number, k: number) {
    return this.doneAt === NEVER ? 0 : pop(t - this.doneAt - 0.6 - k * 0.16);
  }

  private stand(frame: SnowFrame, t: number) {
    const { calm } = this;
    const { grid, flag, mark, poles, post, holes, mood } = frame;
    const place = (mesh: Mesh, n: number, y = 0) =>
      mesh.position.set(xOf(grid, n) + 0.5, y, -yOf(grid, n) - 0.5);
    this.flag.visible = flag !== null;
    if (flag !== null) {
      place(this.flag, flag);
      this.flag.rotation.y = calm ? 0 : Math.sin(t * 2.4) * 0.22;
      this.flag.scale.setScalar(calm ? 1 : easeOutBack(clamp01((t - this.bornAt - 0.2) / 0.4)));
    }
    this.peg.visible = mark !== null;
    if (mark !== null) place(this.peg, mark, calm ? 0 : Math.abs(Math.sin(t * 3)) * 0.08);
    this.posts.forEach((mesh, n) => {
      mesh.visible = n < poles.length;
      if (mesh.visible) place(mesh, poles[n]!);
    });
    this.post.visible = post !== null;
    if (post !== null) {
      const since = t - this.dugAt[post]! - 0.35;
      place(this.post, post);
      this.post.scale.setScalar(calm ? 1 : Math.max(0.001, easeOutBack(clamp01(since / 0.4))));
    }
    // Ropes hang between two posts that stand in one line.
    const ropes = ropesOf(frame);
    this.ropes.forEach((rope, k) => {
      const pair = ropes[k];
      rope.visible = !!pair;
      if (!pair) return;
      const [a, b] = pair;
      const across = yOf(grid, a) === yOf(grid, b);
      const up = !across;
      const long = across ? xOf(grid, b) - xOf(grid, a) : yOf(grid, b) - yOf(grid, a);
      const fresh = a === post || b === post;
      const share = fresh && !calm ? smooth(clamp01((t - this.dugAt[post!]! - 0.7) / 0.5)) : 1;
      place(rope, a);
      rope.rotation.y = up ? Math.PI / 2 : 0;
      rope.scale.set(Math.max(0.001, long * share), 1, 1);
    });
    this.ice.visible = !!frame.axis;
    if (frame.axis) {
      const { way, at } = frame.axis;
      const long = way === 'column' ? grid.rows : grid.columns;
      const middle = long / 2 + 0.1;
      const on = at + 0.5;
      this.ice.position.set(way === 'column' ? on : middle, 0, way === 'column' ? -middle : -on);
      this.ice.rotation.y = way === 'column' ? Math.PI / 2 : 0;
      this.ice.scale.set(long, 1, 1);
    }
    // A tree leans aside when a dog runs through under it.
    const dog = this.runners.me.pose(t);
    this.wood.forEach((tree, k) => {
      const n = frame.trees[k];
      tree.visible = n !== undefined;
      if (n === undefined) return;
      place(tree, n, CRUST * 0.6);
      const off = dog.x - tree.position.x;
      const near = clamp01(1 - Math.hypot(off, dog.y + tree.position.z) / 0.9);
      tree.scale.setScalar(0.46);
      tree.rotation.set(0, n, calm ? 0 : smooth(near) * (off > 0 ? 0.7 : -0.7));
    });
    // Which way the dog's nose pointed, in every hole.
    const noses = holes.filter(({ nose }) => nose);
    this.arrows.forEach((arrow, n) => {
      const hole = noses[n];
      arrow.visible = !!hole && mood === 'play';
      if (!hole) return;
      place(arrow, hole.n, 0.05);
      arrow.rotation.y = Math.atan2(hole.nose!.y, hole.nose!.x);
      const since = t - this.dugAt[hole.n]! - 0.3;
      const size = calm ? 1 : easeOutBack(clamp01(since / 0.3));
      const last = n === noses.length - 1 && !calm ? 1 + Math.sin(t * 5) * 0.07 : 1;
      arrow.scale.setScalar(Math.max(0.001, size * last * (grid.points ? 0.8 : 1)));
    });
  }

  private move({ dog, fox, mood }: SnowFrame, at: SnowLayout, t: number) {
    const party = mood === 'party' ? t - this.doneAt : -1;
    const mine = this.modelOf(dog);
    for (const [id, model] of this.models) model.root.visible = id === dog || (id === 'fox' && fox);
    const roomy = at.left / at.cell > 2.4;
    this.sledge.visible = party >= 0 || roomy;
    this.sledge.scale.setScalar(0.8);
    this.sledge.rotation.y = 0;
    this.sledge.position.set(-2.4, 0, -at.lane - 0.02);
    if (party >= 0) {
      // The whole load drives home along the path.
      const share = this.calm ? 0.5 : clamp01(party / (PARTY * 0.72));
      const from = -at.left / at.cell - 2.4;
      const x = from + (this.width / at.cell + 4.8) * share;
      this.sledge.position.x = x - 1.5;
      this.pose(mine, { x, y: at.lane, dx: 1, dy: 0, act: 'runs', since: party }, t);
    } else this.pose(mine, this.runners.me.pose(t), t);
    if (fox) this.pose(this.modelOf('fox'), this.runners.fox.pose(t), t, -1);
  }
  private pose(model: DogModel, { x, y, dx, dy, act, since }: Pose, t: number, side = 1) {
    const { calm } = this;
    const { root, head, tail, legs, size } = model;
    root.position.set(x, 0, -y);
    root.scale.setScalar(size * 1.12);
    const moves = !!dx || !!dy;
    // Who stands still stands half sideways and looks round at us. All lean back a little, because
    // from up here a dog would be mostly back.
    const turn = moves ? Math.atan2(dx, -dy) : side * ASIDE;
    const looks = moves ? 0 : -side * ASIDE * 0.8;
    root.rotation.set(-LEANS, turn, 0);
    head.rotation.set(moves ? 0 : -0.15, looks, 0);
    tail.rotation.set(0, calm ? 0 : Math.sin(t * (act === 'glad' ? 22 : 7)) * 0.5, 0);
    legs.forEach((leg) => leg.rotation.set(0, 0, 0));
    if (calm) return;
    switch (act) {
      case 'runs':
        legs.forEach((leg, n) => {
          leg.rotation.x = Math.sin(since * 26 + (n === 0 || n === 3 ? 0 : Math.PI)) * 0.85;
        });
        root.position.y = Math.abs(Math.sin(since * 26)) * 0.07;
        head.rotation.x = Math.sin(since * 26) * 0.08;
        break;
      case 'digs':
        legs[0]!.rotation.x = Math.sin(since * 46) * 1 - 0.5;
        legs[1]!.rotation.x = Math.sin(since * 46 + Math.PI) * 1 - 0.5;
        head.rotation.x = 0.45;
        break;
      case 'glad':
        root.position.y = Math.abs(Math.sin(since * 9)) * 0.3;
        head.rotation.z = Math.sin(since * 9) * 0.12;
        break;
      case 'sad':
        head.rotation.y = looks + Math.sin(since * 13) * 0.5;
        break;
      case 'waits':
        // Now and then it looks out over the field.
        if (Math.sin(t * 0.6) > 0.7) head.rotation.y = side * 0.3;
        head.rotation.z = Math.sin(t * 0.9) * 0.08;
        root.scale.y *= 1 + Math.sin(t * 3) * 0.012;
        break;
    }
  }

  // ---- Snow in the air ------------------------------------------------------------------------------------

  /** The snow gets deeper as the time runs out, and melts again when everything is found. */
  private pile({ frame, clock }: SnowState, at: SnowLayout, dt: number) {
    this.gone = followGone(this.gone, frame.near, dt, this.calm);
    const spare = (Math.max(this.around.left, this.around.right) + 20) / at.cell;
    this.snowed.show(clock ? this.gone : null, at, frame.grid, spare);
    this.earth.color.lerpColors(this.fair, this.shady, this.gone);
    this.light.color.lerpColors(this.clear, this.grey, this.gone);
    this.sun.intensity = 2.1 - this.gone * 0.55;
  }

  private snow(at: SnowLayout, dt: number, t: number) {
    if (this.calm) return;
    const blows = t - this.stormAt < BLOWS;
    // Thicker and thicker, and after the storm only a little.
    const close = this.gone > 0.995 ? 0.25 : this.gone;
    const [wide, tall] = [this.width / at.cell, this.height / at.cell];
    const middle = project(at, this.state!.frame.grid.columns / 2, this.state!.frame.grid.rows / 2);
    const top = middle.y / at.cell + 0.4;
    const wind = blows ? wide * 1.3 : 0.2 + close * wide * 0.22;
    let count = (blows ? 260 : 7 + close * 120) * dt;
    const spec = this.flakes.spec;
    for (; count > 0; count--) {
      if (count < 1 && Math.random() > count) break;
      spec.reset();
      const streak = blows && Math.random() < 0.55;
      spec.shape = streak
        ? ParticleShape.Streak
        : blows && Math.random() < 0.3
          ? ParticleShape.Smoke
          : ParticleShape.Disc;
      spec.life = blows ? 1.1 : 5;
      spec.size = streak
        ? 0.5
        : spec.shape === ParticleShape.Smoke
          ? 2.4
          : 0.07 + Math.random() * (0.08 + close * 0.07);
      spec.alpha = spec.shape === ParticleShape.Smoke ? 0.7 : 0.95;
      spec.cover = 1;
      spec.color.set('#ffffff');
      const down = blows ? tall * 0.35 : 0.9 + Math.random() * 0.6 + close;
      const x =
        (Math.random() - 0.5) * wide * 1.4 - this.air.position.x - wind * (blows ? 0.6 : 1.4);
      const y = blows ? top - Math.random() * tall : top + 0.4;
      this.flakes.emit(x, y, 0, wind, -down, 0);
    }
  }
  private throwSnow(grid: Grid, n: number) {
    if (this.calm) return;
    const spec = this.spray.spec.reset();
    for (let k = 0; k < 14; k++) {
      const side = (k / 13) * 2 - 1;
      spec.shape = k % 3 ? ParticleShape.Puff : ParticleShape.Smoke;
      spec.life = 0.5 + (k % 4) * 0.1;
      spec.size = k % 3 ? 0.17 : 0.5;
      spec.fall = 9;
      spec.cover = 1;
      spec.alpha = 0.95;
      spec.delay = (k % 5) * 0.06;
      spec.color.set(k % 2 ? '#ffffff' : '#dbe8f7');
      this.spray.emit(
        xOf(grid, n) + 0.5 + side * 0.25,
        0.3,
        -yOf(grid, n) - 0.4,
        side * 1.9,
        2.2 + (k % 3) * 0.9,
        0.8,
      );
    }
  }

  override dispose() {
    super.dispose();
    this.snowed.dispose();
    for (const mesh of [this.crust, this.hollow, this.glows]) mesh?.dispose();
    this.glow.dispose();
    this.light.dispose();
    this.earth.dispose();
    this.kit.dispose();
  }
}
/** Up and down again, once. */
const pop = (since: number) => (since > 0 && since < 0.5 ? Math.sin((since / 0.5) * Math.PI) : 0);
