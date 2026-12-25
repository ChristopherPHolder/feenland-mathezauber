import {
  Color,
  Group,
  HemisphereLight,
  type InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  Quaternion,
  Vector3,
} from 'three';
import { aimFarCamera } from '../../shared/three/far-camera';
import { approach, clamp01, easeOutBack, EventCounter, smooth } from '../../shared/three/motion';
import { ParticleShape, ParticleSystem } from '../../shared/three/particles';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { Kit } from '../../shared/three/toy-kit';
import { BLOWS, type DigFrame, FALLS } from './dig-frame';
import type { Square } from './dig-game';
import { type DigLayout, digLayout } from './dig-layout';
import { squaresOf } from './dig-lines';
import { KATS, SAND, SKY } from './dig-looks';
import {
  KatModel,
  makeBeetle,
  makeCloud,
  makeFar,
  makeFlags,
  makeGlowShape,
  makeGround,
  makeSand,
  makeSky,
  makeStones,
  makeSun,
  makeWall,
} from './dig-models';
import { GLAZES } from './dig-pictures';

export interface DigState {
  readonly frame: DigFrame;
  readonly timed: boolean;
}

const NEVER = -100;
const DISTANCE = 60;
/** Pixels for one unit. */
const SCALE = 50;
/** The biggest wall. */
const MOST = 64;
/** The storm against the height of the scene. */
const CLOUD = 0.21;
const HIDDEN = new Matrix4().makeScale(0, 0, 0);
const FORWARD = new Vector3(0, 0, 1);

/**
 * The Meerkat Dig: an old wall in the desert under a crust of sand. Where the brush goes the sand
 * trickles down, and a glazed stone shows, or a beetle that lived there. When all the stones are
 * found the rest falls off, and the whole mosaic shines.
 */
export class DigWorld extends Stage implements StateWorld<DigState> {
  private readonly kit = new Kit();
  private readonly fx = new ParticleSystem({ capacity: 420 });
  /** From the upper left corner of the squares, one unit a square. */
  private readonly board = new Group();
  private readonly sand: InstancedMesh = makeSand(this.kit, MOST);
  private readonly stones: InstancedMesh = makeStones(this.kit, MOST);
  private readonly flags: InstancedMesh = makeFlags(this.kit, MOST);
  private readonly glow = new MeshBasicMaterial({
    color: '#ffffff',
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
    toneMapped: false,
  });
  private readonly glows: InstancedMesh;
  private readonly beetle = makeBeetle(this.kit);
  private readonly light = new MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  private readonly sky = makeSky(this.kit, this.light);
  private readonly far = makeFar(this.kit);
  private readonly sunny = makeSun(this.kit);
  private readonly ground = makeGround(this.kit);
  private readonly cloud = makeCloud(this.kit);
  private readonly kats = KATS.map((_, index) => new KatModel(this.kit, index));
  private wall?: Mesh;
  private state?: DigState;
  private at?: DigLayout;
  private sized = false;
  private game = Number.NaN;
  private bornAt = NEVER;
  /** What every square looked like last, and when that changed. */
  private was: Square[] = [];
  private changed: number[] = [];
  private readonly slips = new EventCounter();
  private slipAt = NEVER;
  private readonly storms = new EventCounter();
  private stormAt = NEVER;
  private dugAt = NEVER;
  private doneAt = NEVER;
  private digger = 0;
  private cloudX = 0;
  private readonly v = new Vector3();
  private readonly q = new Quaternion();
  private readonly s = new Vector3();
  private readonly m = new Matrix4();
  private readonly c = new Color();

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { background: SKY.high, toneMapping: 'neutral' });
    const { scene, sun, fill, kit } = this;
    sun.position.set(-7, 9, 12);
    sun.intensity = 2.1;
    sun.color.set('#ffe9c4');
    fill.intensity = 0.7;
    this.glows = makeStones(kit, MOST);
    this.glows.geometry = makeGlowShape(kit);
    this.glows.material = this.glow;
    this.glows.renderOrder = 5;
    this.beetle.visible = false;
    this.board.add(this.sand, this.stones, this.flags, this.glows, this.beetle);
    scene.add(new HemisphereLight('#fff6e4', '#b07a48', 1.45));
    scene.add(this.sky, this.far, this.sunny, this.ground, this.cloud, this.board);
    scene.add(...this.kats.map(({ root }) => root), this.fx);
  }

  protected override layout() {
    this.sized = true;
    if (!this.state) return;
    this.build(this.state);
    this.sync(this.state.frame);
  }
  setState(state: DigState) {
    const before = this.state;
    this.state = state;
    if (!this.sized) return;
    if (!before || before.timed !== state.timed || before.frame.game !== state.frame.game)
      this.build(state);
    this.sync(state.frame);
  }

  // ---- Building -------------------------------------------------------------------------------------------

  private toWorld(x: number, y: number, z: number, into: Vector3) {
    return into.set((x - this.width / 2) / SCALE, (this.height / 2 - y) / SCALE, z);
  }

  private build({ frame, timed }: DigState) {
    const { width, height, kit } = this;
    aimFarCamera(
      this.camera,
      { width, height, scale: SCALE, cx: width / 2, cy: height / 2 },
      { pitch: 0, distance: DISTANCE },
    );
    const { clues, picture } = frame.task;
    const at = (this.at = digLayout(width, height, clues, { timed }));
    this.toWorld(at.left, at.top, 0, this.board.position);
    this.board.scale.setScalar(at.cell / SCALE);
    this.wall?.removeFromParent();
    this.wall = makeWall(kit, {
      columns: picture.width,
      rows: picture.height,
      beside: at.beside,
      above: at.above,
    });
    this.board.add(this.wall);

    // The desert goes on beyond the scene, behind the header and the desk.
    const { left, right } = this.around;
    const middle = (width + right - left) / 2;
    const wide = (width + left + right + 160) / SCALE;
    // Things far away stand a little higher on the screen: the ground covers their feet.
    this.toWorld(middle, at.ground + SCALE * 0.8, -12, this.sky.position);
    this.sky.scale.set(wide * 1.3, (height / SCALE) * 1.7, 1);
    this.toWorld(middle, at.ground + SCALE * 0.6, -8, this.far.position);
    const far = Math.max(wide / 10, height / SCALE / 7);
    this.far.scale.set(far * 1.16, far * 1.1, 1);
    this.toWorld(
      width * 0.88,
      Math.max(height * 0.2, (timed ? 90 : 40) + 10),
      -10,
      this.sunny.position,
    );
    this.sunny.scale.setScalar(Math.min(1, height / SCALE / 9));
    this.toWorld(middle, at.ground, 0, this.ground.position);
    this.ground.scale.set((wide * 1.1) / 10, 1.4, 1);
    this.cloud.scale.setScalar((height / SCALE) * CLOUD);
    this.kats.forEach(({ root }, n) => {
      const stand = at.stands[n];
      root.visible = !!stand;
      if (!stand) return;
      this.toWorld(stand.x, stand.y, 2.4, root.position);
      root.scale.setScalar(at.tall / SCALE / 2.05);
    });
  }

  private sync(frame: DigFrame) {
    const now = this.elapsed;
    if (frame.game !== this.game) {
      this.game = frame.game;
      this.bornAt = now;
      this.doneAt = this.slipAt = this.stormAt = this.dugAt = NEVER;
      this.slips.take(frame.slips);
      this.storms.take(frame.storms);
      this.was = [...frame.squares];
      this.changed = frame.squares.map(() => NEVER);
      this.cloudX = 0;
    }
    if (this.slips.take(frame.slips)) this.slipAt = now;
    const blown = this.storms.take(frame.storms);
    if (blown) this.stormAt = now;
    frame.squares.forEach((square, n) => {
      if (square === this.was[n]) return;
      const covered = (one: Square) => one === 'sand' || one === 'flag';
      if (covered(this.was[n]!) && !covered(square)) {
        this.crumble(n);
        if (square === 'stone') {
          this.dugAt = now;
          this.digger = this.nearest(n);
        }
      }
      this.was[n] = square;
      this.changed[n] = now;
    });
    if (frame.mood !== 'dig' && this.doneAt === NEVER) {
      this.doneAt = now;
      frame.squares.forEach((square, n) => {
        if (square === 'sand' || square === 'flag') this.crumble(n);
      });
    }
  }
  private nearest(n: number): number {
    const { at, state } = this;
    if (!at || !state) return 0;
    const x = at.left + ((n % state.frame.task.picture.width) + 0.5) * at.cell;
    const far = at.stands.map((stand) => Math.abs(stand.x - x));
    return far.indexOf(Math.min(...far));
  }

  // ---- Every frame ----------------------------------------------------------------------------------------

  protected update(dt: number, t: number) {
    const { state, at } = this;
    if (!state || !at) return;
    const { frame } = state;
    this.lay(frame, t);
    this.shine(frame, t);
    this.scuttle(frame, t);
    this.blow(frame, at, dt, t);
    this.live(frame, at, t);
    for (const mesh of [this.sand, this.stones, this.flags, this.glows])
      mesh.instanceMatrix.needsUpdate = true;
    this.fx.update(dt);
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
      this.q.setFromAxisAngle(FORWARD, turn),
      this.s.setScalar(Math.max(size, 0.0001)),
    );
    mesh.setMatrixAt(n, this.m);
  }

  private lay({ task, squares, wrong, mood }: DigFrame, t: number) {
    const { calm } = this;
    const { width, squares: glazes, ground } = task.picture;
    const done = mood !== 'dig';
    for (const mesh of [this.sand, this.stones, this.flags, this.glows])
      mesh.count = squares.length;
    for (const [n, square] of squares.entries()) {
      for (const mesh of [this.sand, this.stones, this.flags]) mesh.setMatrixAt(n, HIDDEN);
      const x = (n % width) + 0.5;
      const y = -Math.floor(n / width) - 0.5;
      const covered = square === 'sand' || square === 'flag';
      const since = t - this.changed[n]!;
      // Every crust lies a little differently, so it looks like sand and not like tiles.
      const lies = (n * 7) % 4;
      const turn = (lies * Math.PI) / 2;
      this.sand.setColorAt(n, this.c.setScalar(0.94 + ((n * 13) % 7) * 0.012));
      if (covered && !done) {
        const grow = calm ? 1 : smooth(clamp01((t - this.bornAt - n * 0.008) / 0.3));
        const back = calm || since > 0.4 ? 1 : smooth(since / 0.4);
        this.put(this.sand, n, x, y, 0, grow * back, turn);
      } else if (!calm) {
        const from = done && covered ? t - this.doneAt - this.wave(n, width) : since;
        const gone = from / FALLS;
        if (gone < 1 && gone >= 0)
          this.put(this.sand, n, x, y - gone * gone * 1.5, 0.3 + gone, 1 - gone * 0.7, turn + gone);
        else if (gone < 0) this.put(this.sand, n, x, y, 0, 1, turn);
      }
      if (square === 'flag' && !done) {
        const up = calm ? 1 : easeOutBack(clamp01(since / 0.25));
        const shake = wrong === n && !calm ? Math.sin(t * 16) * 0.24 : 0;
        this.put(this.flags, n, x, y, 0.06, up, shake);
      }
      const glaze = square === 'stone' ? glazes[n]! : done ? (glazes[n] ?? ground) : null;
      if (!glaze) continue;
      const shown = square === 'stone' ? since : t - this.doneAt - this.wave(n, width) - 0.25;
      let size = calm ? 1 : easeOutBack(clamp01(shown / 0.3));
      let high = 0;
      if (done && !calm) {
        // Light runs over the finished mosaic, again and again.
        const beat = (t - this.doneAt) * 1.1 - this.wave(n, width) * 1.6 - 0.7;
        const way = beat % 1.6;
        if (beat > 0 && way < 0.35) high = Math.sin((way / 0.35) * Math.PI);
      }
      size *= 1 + high * 0.07;
      this.put(this.stones, n, x, y, 0.03 + high * 0.16, size);
      this.c.set(GLAZES[glaze]);
      if (high) this.c.lerp(WHITE, high * 0.35);
      this.stones.setColorAt(n, this.c);
    }
    for (const mesh of [this.sand, this.stones])
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }
  /** Things happen from the upper left to the lower right. */
  private readonly wave = (n: number, width: number) =>
    ((n % width) + Math.floor(n / width)) * 0.05;

  private shine({ task, squares, line, hint, cursor, mood }: DigFrame, t: number) {
    const { calm } = this;
    const { width } = task.picture;
    const looks = new Set(line ? squaresOf(task.clues, line) : []);
    this.glow.opacity = calm ? 0.55 : 0.5 + Math.sin(t * 5) * 0.2;
    for (let n = 0; n < squares.length; n++) {
      const covered = squares[n] === 'sand' || squares[n] === 'flag';
      const color =
        mood !== 'dig' || !covered
          ? null
          : hint?.square === n
            ? hint.is === 'stone'
              ? '#3fae52'
              : '#e0454f'
            : hint
              ? null
              : looks.has(n)
                ? '#ffb300'
                : cursor === n
                  ? '#ffffff'
                  : null;
      if (!color) {
        this.glows.setMatrixAt(n, HIDDEN);
        continue;
      }
      this.put(this.glows, n, (n % width) + 0.5, -Math.floor(n / width) - 0.5, 0.42, 1);
      this.glows.setColorAt(n, this.c.set(color));
    }
    if (this.glows.instanceColor) this.glows.instanceColor.needsUpdate = true;
  }

  /** The beetle looks up, and runs off to the side. */
  private scuttle({ slip, task }: DigFrame, t: number) {
    const { beetle } = this;
    const since = t - this.slipAt;
    beetle.visible = slip !== null && since < (this.calm ? 1.2 : 2);
    if (!beetle.visible || slip === null) return;
    const { width } = task.picture;
    const x = (slip % width) + 0.5;
    const way = x < width / 2 ? -1 : 1;
    const y = -Math.floor(slip / width) - 0.5;
    const runs = this.calm ? 0 : Math.max(0, since - 0.55);
    const far = runs * runs * 5;
    beetle.position.set(x + way * far, y, 0.5);
    const pop = this.calm ? 1 : easeOutBack(clamp01(since / 0.25));
    beetle.scale.setScalar(1.15 * pop);
    beetle.rotation.z = runs
      ? (-way * Math.PI) / 2 + Math.sin(t * 40) * 0.12
      : this.calm
        ? 0
        : Math.sin(t * 18) * 0.12;
  }

  private blow({ near, mood }: DigFrame, at: DigLayout, dt: number, t: number) {
    const { cloud, calm } = this;
    const { frame } = this.state!;
    cloud.visible = near !== null && mood === 'dig';
    const blows = t - this.stormAt;
    const storm = blows < BLOWS && !calm;
    if (cloud.visible) {
      // From far outside until it towers over the wall, higher than the whole scene.
      const start = this.width + 70;
      const goal =
        start - (near ?? 0) * (start - at.left - frame.task.picture.width * at.cell * 0.3);
      this.cloudX = this.cloudX ? approach(this.cloudX, goal, 3, dt) : goal;
      this.toWorld(this.cloudX, at.ground, -2.6, cloud.position);
      const breath = calm ? 0 : Math.sin(t * 2.4) * 0.03;
      cloud.scale.setScalar((this.height / SCALE) * CLOUD * (1 + breath));
    }
    if (calm || mood !== 'dig') return;
    const spec = this.fx.spec.reset();
    // Dust rolls ahead of the storm, so its edge is never a hard line.
    if (cloud.visible && Math.random() < dt * 26) {
      const size = cloud.scale.x;
      spec.shape = ParticleShape.Smoke;
      spec.life = 1.3;
      spec.size = size * (1.1 + Math.random() * 0.8);
      spec.alpha = 0.5;
      spec.cover = 0.9;
      spec.color.set(Math.random() < 0.5 ? SAND.light : SAND.base);
      const high = Math.random() * 5;
      const { x, y, z } = cloud.position;
      this.fx.emit(x + size * (0.2 + high * 0.22), y + size * high, z + 1.4, -size * 0.5, 0.15, 0);
    }
    const wind = storm ? 1 : Math.max(0, ((near ?? 0) - 0.55) / 0.45) * 0.35;
    if (!wind) return;
    // Streaks of sand fly past on the wind.
    spec.reset();
    const grains = storm ? 7 : Math.random() < wind ? 1 : 0;
    for (let n = 0; n < grains; n++) {
      spec.shape = storm && n % 3 === 0 ? ParticleShape.Smoke : ParticleShape.Streak;
      spec.life = 0.9;
      spec.size = spec.shape === ParticleShape.Smoke ? 1.7 : 0.5;
      spec.alpha = spec.shape === ParticleShape.Smoke ? 0.55 : 0.8;
      spec.cover = 0.9;
      spec.color.set(n % 2 ? SAND.base : SAND.dark);
      const { x, y } = this.toWorld(this.width + 30, Math.random() * at.ground, 3, this.v);
      this.fx.emit(x, y, 3, -(this.width / SCALE) * (1 + Math.random() * 0.6), -0.4, 0);
    }
  }

  private live({ mood, near, squares }: DigFrame, at: DigLayout, t: number) {
    const { calm } = this;
    const done = mood !== 'dig';
    const ducks = !done && (t - this.stormAt < BLOWS + 0.3 || (near ?? 0) > 0.86);
    const digs = !done && t - this.dugAt < 0.45;
    const lost = !done && t - this.slipAt < 1.1;
    this.kats.forEach((kat, n) => {
      const stand = at.stands[n];
      if (!stand) return;
      const { root, head, arms } = kat;
      this.toWorld(stand.x, stand.y, 2.4, root.position);
      const size = at.tall / SCALE / 2.05;
      root.scale.setScalar(size);
      head.rotation.set(0, 0, 0);
      const [left, right] = arms;
      left.rotation.z = right.rotation.z = 0;
      kat.face(done ? 'cheer' : ducks ? 'duck' : 'watch');
      if (done) {
        const up = calm ? 0 : Math.abs(Math.sin((t - this.doneAt) * 6 + n * 1.1));
        root.position.y += up * size * 0.42;
        left.rotation.z = -2.6 + up * 0.3;
        right.rotation.z = 2.6 - up * 0.3;
        return;
      }
      if (ducks) {
        root.scale.y = size * 0.72;
        left.rotation.z = -2.75;
        right.rotation.z = 2.75;
        if (!calm) root.position.x += Math.sin(t * 34) * 0.015;
        return;
      }
      if (calm) return;
      // They turn to where something happens, or else look about, each in its own time.
      const about = Math.sin(t * 0.55 + n * 2.3);
      head.rotation.y = Math.abs(about) > 0.45 ? Math.sign(about) * 0.55 : 0;
      head.rotation.z = Math.sin(t * 0.9 + n) * 0.05;
      root.scale.y = size * (1 + Math.sin(t * 2.2 + n * 1.7) * 0.012);
      if (digs && this.digger === n) {
        left.rotation.z = -1.9 + Math.sin(t * 34) * 0.5;
        right.rotation.z = 1.9 + Math.sin(t * 34) * 0.5;
      }
      if (lost) head.rotation.z = Math.sin(t * 15) * 0.16;
      // The first ones wait with their arms on their hips until something is found.
      if (!digs && squares.every((square) => square !== 'stone')) {
        left.rotation.z = -0.25;
        right.rotation.z = 0.25;
      }
    });
  }

  // ---- Sand that flies --------------------------------------------------------------------------------------

  private crumble(n: number) {
    const { at, state } = this;
    if (this.calm || !at || !state) return;
    const { width } = state.frame.task.picture;
    const spec = this.fx.spec.reset();
    this.toWorld(
      at.left + ((n % width) + 0.5) * at.cell,
      at.top + (Math.floor(n / width) + 0.5) * at.cell,
      1.5,
      this.v,
    );
    const { x, y } = this.v;
    const size = at.cell / SCALE;
    for (let k = 0; k < 7; k++) {
      const side = (k / 6) * 2 - 1;
      spec.shape = k % 3 ? ParticleShape.Crumb : ParticleShape.Puff;
      spec.life = 0.75;
      spec.size = size * (k % 3 ? 0.16 : 0.42);
      spec.fall = 9;
      spec.cover = 0.95;
      spec.color.set(k % 2 ? SAND.base : SAND.dark);
      this.fx.emit(x + side * size * 0.35, y, 1.5, side * 1.5, 0.8 + (k % 3) * 0.7, 0);
    }
  }

  override dispose() {
    super.dispose();
    for (const mesh of [this.sand, this.stones, this.flags, this.glows]) mesh.dispose();
    this.glow.dispose();
    this.light.dispose();
    this.kit.dispose();
  }
}
const WHITE = new Color('#ffffff');
