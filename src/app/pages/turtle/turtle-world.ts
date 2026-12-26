import {
  Color,
  Euler,
  Group,
  HemisphereLight,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  Quaternion,
  type Texture,
  TorusGeometry,
  Vector3,
} from 'three';
import { aimFarCamera } from '../../shared/three/far-camera';
import {
  approach,
  clamp01,
  easeOut,
  easeOutBack,
  EventCounter,
  impactSquash,
  smooth,
} from '../../shared/three/motion';
import { ParticleShape, ParticleSystem } from '../../shared/three/particles';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { Kit } from '../../shared/three/toy-kit';
import { DROP, MOST_ANIMALS, type TurtleFrame, WALK } from './turtle-frame';
import { beside, coveredBy, isField, regionsOf, type Shell, type Turn } from './turtle-land';
import { COS, DISTANCE, type Layout, layoutFor, PITCH, RIM, SIN, spotAt } from './turtle-layout';
import {
  FIELD_TOP,
  HECTOR,
  LandStamps,
  makeGull,
  makeIslet,
  MATILDA,
  seaTexture,
  Turtle,
  WATER,
} from './turtle-models';

export interface TurtleState {
  readonly frame: TurtleFrame;
  readonly timed: boolean;
}

/** The most fields two shells have. */
const MOST = 50;
/** The hovering tile is this high over the shell. */
const HOVER = 0.5;
/** From one field to the next, when a landscape grows together. */
const WAVE = 0.07;
const GULL = 2.4;
/** One tile of the water picture is this wide. */
const SEA = 9;

/** One shell with its land: when each field landed, bounced, and got its animals. */
interface Land {
  readonly group: Group;
  readonly turtle: Turtle;
  readonly shell: Shell;
  readonly landsAt: number[];
  readonly bouncesAt: number[];
  /** Per field and animal. */
  readonly bornAt: number[];
}
const NEVER = -100;

/**
 * Turtle Land: Matilda lies in shallow water under a glass-clear sea, and the land grows on her
 * shell. A tile drops with a thump and a wave runs through the landscape it joins; animals pop out
 * of their houses; at the end she gets up and wades off with everybody on her back. With calm
 * motion everything keeps still but what the child does.
 */
export class TurtleWorld extends Stage implements StateWorld<TurtleState> {
  private readonly kit = new Kit();
  private readonly stamps = new LandStamps(this.kit, MOST);
  private readonly fx = new ParticleSystem({ capacity: 360 });
  private readonly sea: Mesh;
  private readonly water: Texture;
  private readonly isles: Mesh[] = [];
  private readonly islesHome: Vector3[] = [];
  private readonly foam: Mesh[] = [];
  private readonly gull = makeGull(this.kit);
  private own?: Land;
  private rival?: Land;
  private state?: TurtleState;
  private at: Layout = layoutFor(0, 0, { cols: 4, rows: 3 });
  private sized = false;
  private key = '';
  private around0 = '';
  private readonly laid = new EventCounter();
  private readonly misses = new EventCounter();
  private readonly cheers = new EventCounter();
  private readonly gulls = new EventCounter();
  private missAt = NEVER;
  private cheerAt = NEVER;
  private gullAt = NEVER;
  private walkAt = NEVER;
  /** The two halves of the tile in the child's hand. */
  private readonly hand = [new Vector3(), new Vector3()] as const;
  private holding = false;
  private yaw = 0;
  private walked = 0;
  private readonly m = new Matrix4();
  private readonly q = new Quaternion();
  private readonly e = new Euler();
  private readonly v = new Vector3();
  private readonly s = new Vector3();
  private readonly tint = new Color();

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { background: '#3fbfd4', toneMapping: 'neutral' });
    const { scene, sun, fill } = this;
    sun.color.set('#fff4d6');
    sun.intensity = 2.5;
    sun.position.set(-6, 14, 7);
    fill.color.set('#e6f6ff');
    fill.intensity = 1.15;
    scene.add(new HemisphereLight('#ffffff', '#ffe2b0', 0.95));
    this.water = seaTexture();
    this.water.repeat.set(140 / SEA, 140 / SEA);
    this.sea = new Mesh(new PlaneGeometry(140, 140), new MeshBasicMaterial({ map: this.water }));
    this.sea.rotation.x = -Math.PI / 2;
    this.sea.position.y = WATER - 0.02;
    scene.add(this.sea, this.stamps.root, this.fx, this.gull.root);
    for (let n = 0; n < 5; n++) {
      const isle = makeIslet(this.kit, n);
      this.isles.push(isle);
      this.islesHome.push(new Vector3());
      scene.add(isle);
    }
    this.gull.root.visible = false;
  }

  protected override layout() {
    this.sized = true;
    if (this.state) this.build(this.state);
  }

  setState(state: TurtleState) {
    this.state = state;
    if (this.sized) this.sync(state);
  }

  // ---- Bringing the scene in line with the frame ------------------------------------------------

  private sync(state: TurtleState) {
    const { frame } = state;
    const { cols, rows } = frame.shell;
    const key = `${frame.game} ${cols}x${rows} ${!!frame.rival} ${state.timed}`;
    if (key !== this.key) {
      this.key = key;
      this.build(state);
      this.laid.take(frame.laid);
      this.misses.take(frame.misses);
      this.cheers.take(frame.cheers);
      this.gulls.take(frame.gulls);
      this.walkAt = NEVER;
      this.walked = 0;
      return;
    }
    const now = this.elapsed;
    this.lands(this.own!, frame.shell, frame.last, frame.animals);
    if (frame.rival && this.rival) this.lands(this.rival, frame.rival, frame.rivalLast, null);
    this.laid.take(frame.laid);
    if (this.misses.take(frame.misses)) this.missAt = now;
    if (this.cheers.take(frame.cheers)) this.cheerAt = now;
    if (this.gulls.take(frame.gulls)) this.gullAt = now;
    if (frame.mood === 'walk' && this.walkAt === NEVER) this.walkAt = now;
  }

  /** What is new on a shell since the last frame. */
  private lands(
    land: Land,
    shell: Shell,
    last: readonly number[],
    animals: readonly number[] | null,
  ) {
    const now = this.elapsed;
    const before = land.shell;
    const fresh = last.filter((at) => isField(shell.spots[at]!) && !isField(before.spots[at]!));
    // From the tile just laid a wave runs out through the landscapes it has joined.
    const away = fresh.length ? this.steps(shell, fresh) : [];
    fresh.forEach((at) => (land.landsAt[at] = now + DROP));
    away.forEach((steps, at) => {
      if (steps > 0) land.bouncesAt[at] = now + DROP + steps * WAVE;
    });
    if (fresh.length && !this.calm) this.joined(land, shell, fresh, away);
    animals?.forEach((count, at) => {
      for (let n = 0; n < MOST_ANIMALS; n++) {
        const slot = at * MOST_ANIMALS + n;
        if (n >= count) land.bornAt[slot] = Infinity;
        else if (land.bornAt[slot] === Infinity) {
          const steps = away[at] ?? -1;
          const wait = steps >= 0 ? DROP + 0.25 + steps * WAVE : (at % 7) * 0.09;
          land.bornAt[slot] = now + (this.calm ? 0 : wait + n * 0.09);
        }
      }
    });
    (land as { shell: Shell }).shell = shell;
  }
  /** How many fields away each field of the same landscape is; -1 for the others. */
  private steps(shell: Shell, from: readonly number[]): number[] {
    const away = shell.spots.map(() => -1);
    const open = [...from];
    const joined = new Set(
      regionsOf(shell)
        .filter(({ fields }) => from.some((at) => fields.includes(at)))
        .flatMap(({ fields }) => fields),
    );
    from.forEach((at) => (away[at] = 0));
    for (let at = open.shift(); at !== undefined; at = open.shift()) {
      const field = shell.spots[at]!;
      for (const turn of [0, 1, 2, 3] as const) {
        const next = beside(shell, at, turn as Turn);
        const other = next === null ? null : shell.spots[next]!;
        if (next === null || away[next]! >= 0 || !other || !joined.has(next)) continue;
        // Over a rainbow the wave runs on.
        if (isField(other) && isField(field) && other.land !== field.land) continue;
        away[next] = away[at]! + 1;
        open.push(next);
      }
    }
    return away;
  }

  private build(state: TurtleState) {
    const { frame, timed } = state;
    const { cols, rows } = frame.shell;
    this.at = layoutFor(this.width, this.height, { cols, rows }, { timed, rival: !!frame.rival });
    aimFarCamera(this.camera, this.at, { pitch: PITCH, distance: DISTANCE });
    this.around0 = '';
    for (const land of [this.own, this.rival]) if (land) this.scene.remove(land.group);
    for (const foam of this.foam.splice(0)) foam.geometry.dispose();
    this.own = this.make(frame.shell, frame.animals, false);
    this.rival = undefined;
    if (frame.rival && this.at.rival) {
      this.rival = this.make(frame.rival, null, true);
      const { x, z, size } = this.at.rival;
      this.rival.group.position.set(x, 0, z);
      this.rival.group.scale.setScalar(size);
    }
  }
  private make(shell: Shell, animals: readonly number[] | null, rival: boolean): Land {
    const { kit, scene } = this;
    const group = new Group();
    const turtle = new Turtle(kit, shell, rival ? HECTOR : MATILDA, this.at.aside);
    group.add(turtle.root);
    // A ring of foam where she lies in the water.
    const foam = new Mesh(
      new TorusGeometry(1, 0.045, 4, 48),
      kit.mat('#eafffb', { transparent: true, opacity: 0.55, roughness: 1 }),
    );
    foam.rotation.x = -Math.PI / 2;
    foam.scale.set(shell.cols / 2 + RIM + 0.55, shell.rows / 2 + RIM + 0.55, 0.2);
    foam.position.y = WATER;
    this.foam.push(foam);
    group.add(foam);
    scene.add(group);
    return {
      group,
      turtle,
      shell,
      landsAt: shell.spots.map(() => NEVER),
      bouncesAt: shell.spots.map(() => NEVER),
      bornAt: shell.spots.flatMap((_, at) =>
        Array.from({ length: MOST_ANIMALS }, (_unused, n) =>
          n < (animals?.[at] ?? 0) ? NEVER : Infinity,
        ),
      ),
    };
  }

  // ---- Every frame ----------------------------------------------------------------------------------

  protected update(dt: number, t: number) {
    const { state, own, rival, calm, stamps } = this;
    if (!state || !own) return;
    const { frame } = state;
    this.place(own, frame, dt, t);
    if (rival) this.swim(rival, dt, t);
    stamps.begin();
    this.draws(own, frame, t);
    if (rival) this.draws(rival, null, t);
    this.hold(frame, dt, t);
    this.rings(frame, t);
    stamps.end();
    this.waves(t);
    this.fly(t);
    if (!calm && this.cheerAt === t) this.missAt = NEVER;
    this.fx.update(dt);
  }

  /** Matilda: her breath in the water, her head, and at the end her walk. */
  private place({ group, turtle }: Land, frame: TurtleFrame, dt: number, t: number) {
    const { calm, at } = this;
    const since = this.walkAt === NEVER ? 0 : t - this.walkAt;
    const up = calm ? Math.min(1, since) : smooth(clamp01((since - 0.35) / 0.8));
    const go = calm ? 0 : clamp01((since - 1.1) / (WALK - 1.1));
    const step = go > 0 ? Math.sin(since * 6.2) : 0;
    // First the water runs past her, then she leaves the picture.
    const speed = go > 0 ? 1.9 * smooth(go * 4) : 0;
    this.walked += speed * dt;
    const leave = clamp01((since - WALK + 1.15) / 1.15);
    const far = this.width / at.scale / 2 + at.grid.cols;
    group.position.set(
      calm ? 0 : leave * leave * far,
      (calm ? 0 : Math.sin(t * 1.15) * 0.025) + up * 0.34 + Math.abs(step) * 0.09,
      0,
    );
    // She looks where she goes: to the right.
    const turn = at.aside ? 0 : smooth(clamp01((since - 0.5) / 0.9)) * (calm ? 0 : 1);
    group.rotation.set(
      (calm ? 0 : Math.sin(t * 0.9) * 0.006) + step * 0.012,
      turn * (Math.PI / 2),
      calm ? 0 : Math.sin(t * 0.7) * 0.006 + step * 0.03,
    );
    turtle.move(
      t,
      calm ? 0 : go > 0 ? 2.2 : 0.35 + up,
      !calm && t % 4.3 < 0.13,
      go > 0 ? 3.1 : 1.1,
    );

    // Her head: to the tile in the hand, a shake for a wrong number, a nod for a right one.
    const { head } = turtle;
    const miss = t - this.missAt;
    const cheer = t - this.cheerAt;
    const held = frame.held && spotAt(at.grid, frame.held.place.at);
    const look = held
      ? at.aside
        ? -held.z * 0.12
        : held.x * 0.13
      : calm
        ? 0
        : Math.sin(t * 0.5) * 0.12;
    this.yaw = approach(this.yaw, look, 5, dt);
    head.rotation.set(
      -0.5 -
        up * 0.12 +
        (cheer < 1 ? Math.sin(cheer * 12) * 0.16 * (1 - cheer) : 0) +
        (calm ? 0 : Math.sin(t * 0.8) * 0.03),
      this.yaw +
        (miss < 0.85 ? Math.sin(miss * 15) * 0.32 * (1 - miss / 0.85) : 0) -
        // Lying across she still turns her face to the child.
        (at.aside ? 0.85 * (1 - go * 0.7) : turn * 0.6),
      at.aside ? -0.12 : 0,
      'YXZ',
    );
    if (go > 0 && leave < 1 && Math.floor(since * 9) !== Math.floor((since - dt) * 9))
      this.splash();
  }
  private swim({ group, turtle }: Land, dt: number, t: number) {
    const { calm, at } = this;
    group.position.y = calm ? 0 : Math.sin(t * 1.05 + 2) * 0.02;
    turtle.move(t + 1.7, calm ? 0 : 0.4, !calm && (t + 2) % 5.1 < 0.13, 1);
    turtle.head.rotation.set(
      -0.5,
      at.aside ? -0.7 : Math.sin(t * 0.45) * (calm ? 0 : 0.2),
      0,
      'YXZ',
    );
  }

  /** A matrix at a place on a shell. */
  private local(x: number, y: number, z: number, scale: number, turn = 0, squash = 1) {
    this.q.setFromEuler(this.e.set(0, turn, 0));
    return this.m.compose(
      this.v.set(x, y, z),
      this.q,
      this.s.set(scale / Math.sqrt(squash), scale * squash, scale / Math.sqrt(squash)),
    );
  }

  /** Everything that lies and lives on one shell. */
  private draws(land: Land, frame: TurtleFrame | null, t: number) {
    const { stamps, calm } = this;
    const { shell, group } = land;
    group.updateMatrixWorld(true);
    const to = group.matrixWorld;
    const height = (at: number) => {
      const left = land.landsAt[at]! - t;
      if (left > 0) return calm ? 0 : HOVER * easeOut(left / DROP);
      const wave = t - land.bouncesAt[at]!;
      return !calm && wave > 0 && wave < 0.4 ? Math.sin((wave / 0.4) * Math.PI) * 0.13 : 0;
    };
    const dancing = !!frame && t - this.cheerAt < 1.4;
    shell.spots.forEach((spot, at) => {
      const { x, z } = spotAt(shell, at);
      if (spot === 'stone') return stamps.stones.put(to, this.local(x, 0, z, 1, at));
      if (spot === null) {
        stamps.empties.put(to, this.local(x, 0, z, 1));
        const guest = shell.guests?.[at];
        if (!guest) return;
        // A patch of what it is waiting for, and now and then a little jump.
        const jump = calm ? 0 : Math.max(0, Math.sin(t * 2.4 + at) - 0.55) * 0.3;
        stamps.fields[guest].put(to, this.local(x, 0, z, 0.68));
        stamps.animals[guest].put(
          to,
          this.local(x, FIELD_TOP * 0.68 + jump, z + 0.12, 1.45, Math.sin(at) * 0.3),
        );
        return;
      }
      const y = height(at);
      const squash = calm ? 1 : impactSquash(t, land.landsAt[at]!, 0.3, 0.55);
      const field = isField(spot) ? spot : null;
      const lies = field ? stamps.fields[field.land] : stamps.rainbows;
      lies.put(to, this.local(x, y, z, 1, 0, squash));
      if (frame?.falls.includes(at) && land.landsAt[at]! <= t)
        stamps.falls.put(to, this.local(x, 0, z, 1, at % shell.cols ? 0 : Math.PI));
      for (const turn of [0, 1] as const) {
        if (!field) break;
        const next = beside(shell, at, turn);
        const other = next === null ? null : shell.spots[next]!;
        if (next === null || !isField(other) || other.land !== field.land) continue;
        // The gap closes when both are down.
        if (land.landsAt[at]! > t || land.landsAt[next]! > t) continue;
        stamps.bridges[field.land].put(
          to,
          this.local(
            x + (turn ? 0 : 0.5),
            Math.min(y, height(next)),
            z + (turn ? 0.5 : 0),
            1,
            turn ? Math.PI / 2 : 0,
          ),
        );
      }
      const houses = field?.houses ?? 0;
      for (let n = 0; n < houses; n++)
        stamps.houses.put(
          to,
          this.local(
            x + houseAt(n, houses),
            y + FIELD_TOP * squash,
            z + 0.3,
            houses > 2 ? 0.92 : 1.08,
            (n - (houses - 1) / 2) * -0.15,
            squash,
          ),
        );
      let shown = 0;
      while (shown < MOST_ANIMALS && land.bornAt[at * MOST_ANIMALS + shown]! < Infinity) shown++;
      for (let n = 0; n < shown; n++) {
        const age = t - land.bornAt[at * MOST_ANIMALS + n]!;
        if (age < 0) continue;
        const own = at * 2.7 + n * 1.9;
        const beat = dancing ? Math.abs(Math.sin(t * 9 + own)) * 0.16 : 0;
        const idle = calm ? 0 : Math.max(0, Math.sin(t * 1.7 + own) - 0.86) * 0.7;
        const born = calm ? 1 : clamp01(age / 0.4);
        const arc = Math.sin(born * Math.PI) * 0.25;
        const place = animalAt(n, shown, houses > 0 || !field);
        const kind = field?.land ?? frame!.visitors[at]![n]!;
        stamps.animals[kind].put(
          to,
          this.local(
            x + place.x,
            y + FIELD_TOP + arc + (calm ? 0 : beat) + idle * (kind === 'lake' ? 0.15 : 1),
            z + place.z,
            Math.max(0.001, easeOutBack(born)) * (shown > 2 ? 0.88 : 1.08),
            Math.sin(own) * 0.35 + (calm ? 0 : Math.sin(t * 0.8 + own) * 0.12),
          ),
        );
      }
    });
  }

  /** The tile in the hand: it glides from spot to spot. */
  private hold({ held, shell }: TurtleFrame, dt: number, t: number) {
    const covered = held && coveredBy(shell, held.place);
    if (!held || !covered) {
      this.holding = false;
      return;
    }
    const { calm, stamps } = this;
    const to = this.own!.group.matrixWorld;
    const lift = HOVER + (calm ? 0 : Math.sin(t * 3.2) * 0.035);
    covered.forEach((spot, half) => {
      const field = held.tile.halves[half]!;
      const at = this.hand[half]!;
      const { x, z } = spotAt(shell, spot);
      const quick = calm || !this.holding ? 1e3 : 16;
      at.set(approach(at.x, x, quick, dt), lift, approach(at.z, z, quick, dt));
      stamps.fields[field.land].put(to, this.local(at.x, at.y, at.z, 1));
      for (let n = 0; n < field.houses; n++)
        stamps.houses.put(
          to,
          this.local(at.x + houseAt(n, field.houses), at.y + FIELD_TOP, at.z + 0.3, 1),
        );
    });
    const [a, b] = this.hand;
    if (held.tile.halves[0].land === held.tile.halves[1].land)
      stamps.bridges[held.tile.halves[0].land].put(
        to,
        this.local(
          (a.x + b.x) / 2,
          lift,
          (a.z + b.z) / 2,
          1,
          Math.abs(a.x - b.x) < Math.abs(a.z - b.z) ? Math.PI / 2 : 0,
        ),
      );
    this.holding = true;
  }

  /** Light round the spots under the tile, the fields it would join, and the ones that count. */
  private rings({ held, shell, counting }: TurtleFrame, t: number) {
    const { calm, stamps, tint } = this;
    const to = this.own!.group.matrixWorld;
    const beat = calm ? 1 : 0.985 + Math.sin(t * 5) * 0.025;
    const ring = (at: number, y: number, color: string) => {
      const { x, z } = spotAt(shell, at);
      stamps.rings.put(to, this.local(x, y, z, beat), tint.set(color));
    };
    if (counting) for (const at of counting.fields) ring(at, FIELD_TOP + 0.02, '#ffd21f');
    if (!held) return;
    for (const at of held.joins) ring(at, FIELD_TOP + 0.02, '#ffd21f');
    for (const at of coveredBy(shell, held.place) ?? [])
      ring(at, HOVER + FIELD_TOP + 0.02, '#ff4f93');
  }

  /** Islands at the edges of the picture; they fall behind when she walks. */
  private waves(t: number) {
    const { at, calm, isles, islesHome, water, foam } = this;
    const { top, right, bottom, left } = this.around;
    const key = `${top} ${right} ${bottom} ${left}`;
    if (key !== this.around0) {
      this.around0 = key;
      const wide = this.width + left + right;
      const high = this.height + top + bottom;
      const spots = at.aside
        ? [
            [0.04, 0.2],
            [0.95, 0.12],
            [0.5, 0.03],
            [0.03, 0.8],
            [0.97, 0.75],
          ]
        : [
            [0.05, 0.13],
            [0.96, 0.17],
            [0.5, 0.02],
            [0.04, 0.72],
            [0.97, 0.68],
          ];
      spots.forEach(([x, y], n) => this.under(x! * wide - left, y! * high - top, islesHome[n]!));
    }
    const span = (this.width + left + right) / at.scale + 6;
    isles.forEach((isle, n) => {
      const home = islesHome[n]!;
      const x = home.x - this.walked;
      // Those that are left behind come again on the other side.
      isle.position.set(x < -span / 2 ? x + span : x, 0, home.z);
      isle.scale.setScalar(0.8 + (n % 3) * 0.12);
    });
    const drift = calm ? 0 : t * 0.012;
    water.offset.set(drift + this.walked / SEA, (calm ? 0 : Math.sin(t * 0.35)) * 0.012);
    foam.forEach((ring, n) => {
      const breath = calm ? 0 : Math.sin(t * 1.3 + n * 2) * 0.02;
      const { cols, rows } = at.grid;
      ring.scale.set(
        (cols / 2 + RIM + 0.55) * (1 + breath),
        (rows / 2 + RIM + 0.55) * (1 + breath),
        0.2,
      );
      ring.position.y = WATER - (ring.parent?.position.y ?? 0);
    });
  }
  /** The place on the water that shows at this pixel of the box. */
  private under(px: number, py: number, out: Vector3) {
    const { scale, cx, cy } = this.at;
    const q = (py - cy) / scale;
    const z = (q * DISTANCE) / (SIN * DISTANCE + q * COS);
    const near = DISTANCE / (DISTANCE - z * COS);
    return out.set((px - cx) / scale / near, 0, z);
  }

  /** The gull swoops past in front of the shell with a tile in its feet. */
  private fly(t: number) {
    const { gull, at } = this;
    const share = (t - this.gullAt) / GULL;
    const { root, wings } = gull;
    root.visible = share > 0 && share < 1;
    if (!root.visible) return;
    const side = this.width / at.scale / 2 + 2.5;
    const x = (share * 2 - 1) * side;
    const low = Math.cos((share - 0.5) * Math.PI) ** 2;
    root.position.set(x, 4.2 - low * 2.9, at.grid.rows / 2 + 1.1 - (1 - low) * 2.5);
    root.rotation.set(-0.35, 0, (share < 0.5 ? -1 : 1) * Math.sin(share * Math.PI * 2) ** 2 * 0.35);
    const flap = share < 0.5 ? 0.25 : Math.sin(t * 17) * 0.75;
    wings[0].rotation.x = flap;
    wings[1].rotation.x = -flap;
  }

  // ---- Water and light ---------------------------------------------------------------------------------

  private splash() {
    const { fx, at } = this;
    const { cols, rows } = at.grid;
    const group = this.own!.group;
    const spec = fx.spec.reset();
    spec.shape = ParticleShape.Puff;
    spec.life = 0.7;
    spec.size = 0.32;
    spec.grow = 0.8;
    spec.fall = 4;
    spec.alpha = 0.85;
    spec.cover = 0.9;
    spec.color.set('#f2ffff');
    const [w, d] = at.aside ? [cols, rows] : [rows, cols];
    for (const side of [-1, 1])
      for (let n = 0; n < 3; n++)
        fx.emit(
          group.position.x + (Math.random() - 0.4) * w,
          WATER,
          side * (d / 2 + 0.7),
          -0.8 - Math.random(),
          1.4 + Math.random(),
          side * (0.3 + Math.random() * 0.5),
        );
  }
  /** Water sprays where the tile lands, and stars fly up where landscapes have joined. */
  private joined(land: Land, shell: Shell, fresh: readonly number[], away: readonly number[]) {
    const { fx } = this;
    const { x: gx, z: gz } = land.group.position;
    const size = land.group.scale.x;
    const spec = fx.spec.reset();
    spec.shape = ParticleShape.Puff;
    spec.life = 0.5;
    spec.size = 0.26 * size;
    spec.grow = 0.9;
    spec.alpha = 0.7;
    spec.cover = 0.9;
    spec.delay = DROP;
    spec.color.set('#fff6da');
    for (const at of fresh) {
      const { x, z } = spotAt(shell, at);
      for (let n = 0; n < 8; n++) {
        const a = (n / 8) * Math.PI * 2;
        fx.emit(
          gx + (x + Math.cos(a) * 0.45) * size,
          0.1,
          gz + (z + Math.sin(a) * 0.45) * size,
          Math.cos(a) * 0.9,
          0.35,
          Math.sin(a) * 0.9,
        );
      }
    }
    spec.shape = ParticleShape.Sparkle;
    spec.life = 0.7;
    spec.size = 0.34 * size;
    spec.cover = 0.35;
    spec.alpha = 1;
    spec.color.set('#fff0a0');
    away.forEach((steps, at) => {
      if (steps < 1) return;
      const { x, z } = spotAt(shell, at);
      spec.delay = DROP + steps * WAVE;
      for (let n = 0; n < 3; n++)
        fx.emit(
          gx + (x + (n - 1) * 0.28) * size,
          0.35,
          gz + (z + (n % 2 ? 0.2 : -0.15)) * size,
          (n - 1) * 0.3,
          1.1,
          0,
        );
    });
  }

  override dispose() {
    super.dispose();
    this.water.dispose();
    this.kit.dispose();
  }
}

/** Where so many houses stand on a field, one beside the other along its near side. */
const houseAt = (n: number, count: number) => (n - (count - 1) / 2) * (count > 2 ? 0.29 : 0.36);
/** Where so many animals stand: in the middle of the field, behind the houses. */
function animalAt(n: number, count: number, housed: boolean): { x: number; z: number } {
  const z = housed ? -0.02 : 0.12;
  if (count === 1) return { x: 0, z };
  if (count === 2) return { x: n ? 0.19 : -0.19, z: z + (n ? 0.04 : -0.03) };
  if (count === 3) return { x: [-0.25, 0.25, 0][n]!, z: z + [-0.06, -0.04, 0.06][n]! };
  return { x: n % 2 ? 0.2 : -0.2, z: z + (n < 2 ? -0.13 : 0.12) + (n % 2 ? 0.02 : 0) };
}
