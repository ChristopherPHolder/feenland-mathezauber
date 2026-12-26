import {
  Color,
  Group,
  HemisphereLight,
  IcosahedronGeometry,
  InstancedMesh,
  type Mesh,
  Mesh as Solid,
  MeshBasicMaterial,
  Object3D,
} from 'three';
import { aimFarCamera } from '../../shared/three/far-camera';
import { approach, clamp01, easeOutBack, smooth } from '../../shared/three/motion';
import { ParticleShape, ParticleSystem } from '../../shared/three/particles';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { followGone } from '../../shared/three/time-gone';
import { Kit } from '../../shared/three/toy-kit';
import { type Creature, HOP, SNAP, SWIMS, type WildFrame } from './wild-frame';
import { isPlant } from './wild-kinds';
import { DISTANCE, PITCH, wildLayout } from './wild-layout';
import { LAND_LOOKS } from './wild-looks';
import { kindMesh } from './wild-models';
import { WildPool } from './wild-pool';
import { buildFar, buildLand, buildSnow, SNOW_DEEP } from './wild-scenery';

export interface WildState extends WildFrame {
  readonly timed: boolean;
  /** How much of the time is gone, from 0 to 1; null when no time counts. */
  readonly gone: number | null;
}
interface Actor {
  readonly body: Group;
  readonly mesh: Mesh;
  one: Creature;
  /** Its place glides there when the row moves. */
  readonly at: { x: number; y: number; z: number };
  size: number;
  /** How big it is when it is all there: glides too, as the land gets fuller. */
  full: number;
  /** When its movement began, and how many of its snaps were seen. */
  since: number;
  snaps: number;
  readonly phase: number;
  gone: boolean;
}

const DROPS = 90;
const FLAKES = 130;
/** Seconds: whoever flies to the south is out of sight. */
const AWAY = 1.5;
const CONFETTI = ['#ffc21a', '#e7609c', '#8b5cd6', '#5fc6e8', '#8fd05a'];

/** The land in steps, with everybody who lives there. */
export class WildWorld extends Stage implements StateWorld<WildState> {
  private readonly kit = new Kit();
  private readonly land = new Group();
  private readonly herd = new Group();
  private readonly actors = new Map<string, Actor>();
  private readonly spray = new ParticleSystem({ capacity: 260 });
  private readonly sky = new HemisphereLight('#ffffff', '#dfe6cc', 2);
  private readonly shade = new MeshBasicMaterial({ color: '#1d3a2a', transparent: true, opacity: 0.16, depthWrite: false, toneMapped: false }); // prettier-ignore
  private readonly drop = new MeshBasicMaterial({ color: '#8fc4ee', transparent: true, opacity: 0.75, toneMapped: false }); // prettier-ignore
  private readonly rain: InstancedMesh;
  private readonly flakes: InstancedMesh;
  private readonly flake = new MeshBasicMaterial({ color: '#ffffff', toneMapped: false });
  private readonly crumb = new IcosahedronGeometry(1, 0);
  /** The snow on the ground, and how much of it there is. */
  private snow?: Mesh;
  private white = 0;
  private readonly put = new Object3D();
  private readonly back = new Color('#cfeefb');
  private readonly backGoal = new Color('#cfeefb');
  private readonly grey = new Color('#a9b8c8');
  private readonly pool = new WildPool(this.kit);
  private readonly hot = new Color('#ffeab8');
  private readonly noon = new Color('#fff3dc');
  private readonly heat = new Color('#ffd28e');
  private readonly parched = new Color('#ffcf78');
  /** The material of the dry land. */
  private readonly straw = this.kit.painted.clone();
  private gone = 0;
  private nextDrop = 0;
  private state?: WildState;
  private sized = false;
  private built = '';
  private step = -1;
  private bright = 1;
  private half = 6;
  private high = 8;
  private nextBits = 0;

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { background: '#cfeefb', toneMapping: 'neutral', shadows: true });
    const { scene, sun, fill, kit } = this;
    sun.position.set(-7, 15, 11);
    sun.intensity = 2;
    sun.color.set('#fff3dc');
    fill.intensity = 0.5;
    Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 12, bottom: -10, near: 1, far: 50 }); // prettier-ignore
    sun.shadow.bias = -0.0012;
    sun.shadow.normalBias = 0.03;
    this.rain = new InstancedMesh(kit.cylinder, this.drop, DROPS);
    this.rain.frustumCulled = false;
    this.rain.visible = false;
    this.flakes = new InstancedMesh(this.crumb, this.flake, FLAKES);
    this.flakes.frustumCulled = false;
    this.flakes.visible = false;
    scene.add(this.sky, this.land, this.pool, this.herd, this.rain, this.flakes, this.spray);
  }

  protected override layout() {
    this.sized = true;
    if (this.state) this.build(this.state);
  }
  setState(state: WildState) {
    const fresh = state.number !== this.state?.number;
    this.state = state;
    if (this.sized && this.built !== keyOf(state, this.width, this.height)) this.build(state);
    if (fresh) {
      for (const [key, actor] of this.actors) this.drops(key, actor);
      this.step = -1;
    }
    this.cast(state);
  }

  private build(state: WildState) {
    const { width, height, kit, land, around } = this;
    this.built = keyOf(state, width, height);
    const at = wildLayout(width, height, state);
    aimFarCamera(this.camera, at, { pitch: PITCH, distance: DISTANCE });
    this.half = width / 2 / at.scale;
    this.high = at.cy / at.scale;
    // The land goes on beyond the scene, behind the header and the controls.
    const wide = Math.max(around.left, around.right) + width / 2;
    const half = Math.ceil((wide / at.scale) * 1.12 + 1);
    const autumn = state.season !== 'summer';
    const key = `${state.land} ${state.water.join()} ${half} ${autumn}`;
    const ground = kit.bake(`land ${key}`, () => buildLand(kit, { land: state.land, water: state.water, half, autumn })); // prettier-ignore
    ground.receiveShadow = true;
    // Dry land gets the colour of straw in the heat; water keeps its own.
    if (!state.water[0]) ground.material = this.straw;
    const far = kit.bake(`far ${key}`, () => buildFar(kit, { land: state.land, tiers: state.tiers, half, autumn })); // prettier-ignore
    land.clear();
    land.add(far, ground);
    this.snow = undefined;
    if (autumn) {
      this.snow = kit.bake(`snow ${key}`, () => buildSnow(kit, { tiers: state.tiers, half }));
      this.snow.receiveShadow = true;
      land.add(this.snow);
    }
    this.pool.place({ key: `${key} ${at.scale} ${height}`, land: state.land, water: state.water, at, half }); // prettier-ignore
    const { sky } = LAND_LOOKS[state.land];
    this.backGoal.set(sky);
    this.back.copy(this.backGoal);
  }

  /** Everybody in the state gets a body; whoever is not in it any more shrinks away. */
  private cast(state: WildState) {
    const { actors, elapsed } = this;
    const moved = state.step !== this.step;
    this.step = state.step;
    const seen = new Set<string>();
    for (const one of state.creatures) {
      seen.add(one.key);
      const old = actors.get(one.key);
      if (old && !old.gone) {
        // Whoever sleeps already is not woken up by the snow.
        if ((moved && one.does !== 'sleeps') || old.one.does !== one.does) {
          old.since = elapsed;
          old.snaps = 0;
        }
        old.one = one;
        continue;
      }
      if (old) this.drops(one.key, old);
      const body = new Group();
      const mesh = kindMesh(this.kit, one.kind);
      const shadow = new Solid(this.kit.disc, this.shade);
      shadow.rotation.x = -Math.PI / 2;
      shadow.scale.set(0.42, 0.24, 1);
      shadow.position.y = 0.012;
      body.add(mesh, shadow);
      this.herd.add(body);
      const [x, y, z] = one.at;
      actors.set(one.key, {
        body,
        mesh,
        one,
        at: { x, y, z },
        size: 0,
        full: one.size,
        since: elapsed,
        snaps: 0,
        phase: (x * 3.7 + z * 1.9 + 20) % 6.28,
        gone: false,
      });
    }
    for (const [key, actor] of actors)
      if (!seen.has(key)) {
        if (actor.one.does === 'eaten' || actor.size < 0.02) this.drops(key, actor);
        else actor.gone = true;
      }
  }
  private drops(key: string, { body }: Actor) {
    this.herd.remove(body);
    this.actors.delete(key);
  }

  protected update(dt: number, t: number) {
    const { state, calm, spray } = this;
    if (!state) return;
    this.weather(state, dt, t);
    for (const [key, actor] of this.actors) this.move(key, actor, dt, t);
    if (state.mood === 'party' && !calm && t > this.nextBits) {
      this.nextBits = t + 0.06;
      const spec = spray.spec.reset();
      spec.shape = ParticleShape.Crumb;
      spec.cover = 1;
      spec.life = 3.2;
      spec.size = 0.2;
      spec.fall = 0.9;
      spec.drag = 0.6;
      spec.curl = 0.7;
      spec.curlRate = 1.3;
      spec.color.set(CONFETTI[Math.floor(Math.random() * CONFETTI.length)]!);
      const x = (Math.random() - 0.5) * this.half * 2;
      spray.emit(x, this.high + 0.8, 0.5, (Math.random() - 0.5) * 0.5, -1.4, 0.2);
    }
    spray.update(dt);
  }

  private move(key: string, actor: Actor, dt: number, t: number) {
    const { one, body, mesh, at, phase } = actor;
    const { calm } = this;
    const age = t - actor.since;
    const [gx, gy, gz] = one.at;
    if (calm) Object.assign(at, { x: gx, y: gy, z: gz });
    else {
      at.x = approach(at.x, gx, 9, dt);
      at.y = approach(at.y, gy, 9, dt);
      at.z = approach(at.z, gz, 9, dt);
    }
    actor.full = calm ? one.size : approach(actor.full, one.size, 9, dt);
    let [x, y, z] = [at.x, at.y, at.z];
    let [tall, lean, turn] = [1, 0, 0];
    // It comes with a pop and goes with a puff.
    const late = one.does === 'glad' ? one.when : 0;
    if (actor.gone) actor.size = calm ? 0 : Math.max(0, actor.size - dt * 5);
    else if (one.does === 'eaten' && age > one.when) {
      if (actor.size > 0.9) this.puff(one, x, y, z);
      actor.size = calm ? 0 : Math.max(0, actor.size - dt * 9);
    } else if (actor.size < 1 && age >= late) {
      if (!actor.size && late) this.hearts(x, y + one.size * 0.6, z);
      actor.size = calm ? 1 : Math.min(1, actor.size + dt * 3.2);
    }
    const plant = isPlant(one.kind);
    const swims = SWIMS.has(one.kind);
    if (!calm) {
      const beat = t * (swims ? 1.7 : 2.3) + phase;
      if (swims) y += 0.05 + Math.sin(beat) * 0.045;
      if (plant) lean = Math.sin(t * 1.2 + phase) * 0.05;
      else tall = 1 + Math.sin(beat) * 0.018;
      if (one.does === 'glad') {
        const hop = Math.abs(Math.sin((t - late) * 5 + phase));
        if (!plant) y += hop * 0.16;
      }
      // A bee has been here.
      if (one.does === 'visited' && age > one.when) {
        const shake = Math.max(0, 1 - (age - one.when) / 0.7);
        lean += Math.sin((age - one.when) * 22) * 0.16 * shake;
        tall = 1 + 0.12 * shake;
      }
      if (one.kind === 'bee') y += 0.18 + Math.sin(t * 6 + phase) * 0.05;
      if (one.does === 'hungry') {
        lean = Math.sin(t * 9) * 0.07;
        tall = 0.94 + Math.sin(t * 5) * 0.03;
      }
    }
    if (one.does === 'visited' && age > one.when && !actor.snaps) {
      actor.snaps = 1;
      this.pollen(x, y + one.size * 0.8, z);
    }
    if (one.does === 'leaves') {
      const share = calm ? 1 : clamp01(age / AWAY);
      const up = share * share;
      x += up * (this.half + 3);
      y += up * (this.high * 0.8) + Math.sin(age * 16) * 0.12 * (1 - up);
      lean = 0.35 * Math.min(1, share * 3);
      if (share === 1) actor.size = 0;
    }
    if (one.does === 'sleeps') {
      // Curled up and low; it breathes slowly.
      const down = calm ? 1 : smooth(clamp01(age / 0.7));
      tall = 1 - 0.26 * down + (calm ? 0 : Math.sin(t * 1.6 + phase) * 0.025 * down);
      lean = 0.1 * down;
    }
    if (one.does === 'eats') {
      const nth = Math.floor((age - one.when) / HOP);
      const goal = one.to[nth];
      if (age >= one.when && goal) {
        const share = ((age - one.when) % HOP) / HOP;
        const way = share < SNAP / HOP ? smooth(share / (SNAP / HOP)) : 1 - smooth((share - SNAP / HOP) / (1 - SNAP / HOP)); // prettier-ignore
        const [fx, fy, fz] = goal;
        if (calm) lean = 0.12 * way;
        else {
          // It stops a little before its food, on its own side.
          x += (fx + one.size * 0.3 - x) * way;
          z += (fz - 0.12 - z) * way;
          y += (fy - y) * way + Math.sin(share * Math.PI * 2 - (share > 0.5 ? Math.PI : 0)) * 0.55;
          lean = way > 0.93 ? 0.28 : 0;
        }
        turn = 0;
        if (share > SNAP / HOP && actor.snaps <= nth) actor.snaps = nth + 1;
      } else if (nth >= one.to.length && actor.snaps === one.to.length) {
        // Full up: a heart.
        actor.snaps++;
        this.hearts(at.x, at.y + one.size, at.z);
      }
    }
    const grown = actor.full * (calm ? clamp01(actor.size) : actor.gone || one.does === 'eaten' ? actor.size : easeOutBack(actor.size)); // prettier-ignore
    body.visible = grown > 0.01;
    body.position.set(x, y, z);
    body.scale.set(grown, grown * tall, grown);
    mesh.rotation.set(0, turn, lean);
    if (actor.gone && !actor.size) this.drops(key, actor);
  }

  private puff({ kind, size }: Creature, x: number, y: number, z: number) {
    const { spray } = this;
    if (this.calm) return;
    for (let n = 0; n < 9; n++) {
      const a = (n / 9) * Math.PI * 2;
      const spec = spray.spec.reset();
      spec.shape = n % 3 ? ParticleShape.Sparkle : ParticleShape.Puff;
      spec.cover = n % 3 ? 0.35 : 0.9;
      spec.life = 0.65;
      spec.size = n % 3 ? 0.3 : 0.42;
      spec.drag = 3;
      spec.color.set(isPlant(kind) ? '#c8f08a' : '#fff0b8');
      spray.emit(x, y + size * 0.45, z + 0.3, Math.cos(a) * 1.7, Math.sin(a) * 1.7, 0.4);
    }
  }
  /** Golden dust from flower to flower. */
  private pollen(x: number, y: number, z: number) {
    const { spray } = this;
    if (this.calm) return;
    for (let n = 0; n < 6; n++) {
      const a = (n / 6) * Math.PI * 2;
      const spec = spray.spec.reset();
      spec.shape = ParticleShape.Puff;
      spec.life = 0.8;
      spec.size = 0.16;
      spec.cover = 0.9;
      spec.fall = 0.8;
      spec.drag = 2;
      spec.color.set(n % 2 ? '#ffd23f' : '#ffb52e');
      spray.emit(x, y, z + 0.35, Math.cos(a) * 0.9, 0.5 + Math.sin(a) * 0.6, 0.2);
    }
  }
  /** Small and pink: somebody is full, or young ones have come. */
  private hearts(x: number, y: number, z: number) {
    const { spray } = this;
    if (this.calm) return;
    for (let n = 0; n < 5; n++) {
      const spec = spray.spec.reset();
      spec.shape = ParticleShape.Star;
      spec.life = 0.95;
      spec.size = 0.24;
      spec.cover = 0.8;
      spec.fall = -0.4;
      spec.drag = 1.2;
      spec.delay = n * 0.05;
      spec.color.set(n % 2 ? '#ff7fae' : '#ffd23f');
      spray.emit(x + (n - 2) * 0.12, y, z + 0.4, (n - 2) * 0.35, 0.9, 0.2);
    }
  }

  private weather({ rain, gone, season }: WildState, dt: number, t: number) {
    const { calm } = this;
    this.snows(season === 'winter', dt, t);
    this.bright = calm ? (rain ? 0.7 : 1) : approach(this.bright, rain ? 0.7 : 1, 2.5, dt);
    this.sun.intensity = 2 * this.bright * this.bright;
    this.sky.intensity = 2 * this.bright;
    // The hotter it gets, the less water there is; the rain fills it up again.
    this.gone = followGone(this.gone, gone, dt, calm, rain ? 1.1 : 4);
    this.pool.show(this.gone);
    this.straw.color.set('#ffffff').lerp(this.parched, this.gone * 0.8);
    this.sun.color.copy(this.noon).lerp(this.heat, this.gone);
    if (this.scene.background instanceof Color)
      this.scene.background
        .copy(this.back)
        .lerp(this.hot, this.gone * 0.75)
        .lerp(this.grey, (1 - this.bright) * 2.4);
    this.rain.visible = rain;
    if (!rain) return;
    if (!calm && t > this.nextDrop) this.splash(t);
    const { put, half, high } = this;
    const fall = high + 5;
    for (let n = 0; n < DROPS; n++) {
      const share = calm ? (n * 0.618) % 1 : (t * 0.95 + n * 0.618) % 1;
      const x = (((n * 7.13) % 1) * 2 - 1) * (half + 3);
      const z = 1.5 - ((n * 3.77) % 1) * 5;
      put.position.set(x - share * 0.6, high + 2 - share * fall, z);
      put.rotation.set(0, 0, -0.08);
      put.scale.set(0.014, 0.42, 0.014);
      put.updateMatrix();
      this.rain.setMatrixAt(n, put.matrix);
    }
    this.rain.instanceMatrix.needsUpdate = true;
  }

  /** Snow falls, and more and more of it lies on the ground. */
  private snows(on: boolean, dt: number, t: number) {
    const { calm, put, half, high, flakes, snow } = this;
    this.white = calm ? +on : approach(this.white, +on, on ? 1.6 : 3, dt);
    if (snow) {
      snow.visible = this.white > 0.02;
      snow.position.y = -SNOW_DEEP * (1 - this.white);
    }
    // The pool freezes over.
    this.pool.freeze(this.white);
    flakes.visible = on;
    if (!on) return;
    const fall = high + 4;
    for (let n = 0; n < FLAKES; n++) {
      const share = calm ? (n * 0.618) % 1 : (t * (0.16 + (n % 5) * 0.02) + n * 0.618) % 1;
      const sway = calm ? 0 : Math.sin(t * 1.3 + n) * 0.25;
      const x = (((n * 7.13) % 1) * 2 - 1) * (half + 2) + sway;
      put.position.set(x, high + 1.5 - share * fall, 1.8 - ((n * 3.77) % 1) * 6);
      put.rotation.set(0, 0, 0);
      put.scale.setScalar(0.045 + (n % 4) * 0.012);
      put.updateMatrix();
      flakes.setMatrixAt(n, put.matrix);
    }
    flakes.instanceMatrix.needsUpdate = true;
  }

  /** Where a drop falls into the pool, a little water jumps up. */
  private splash(t: number) {
    const { spray } = this;
    const { pool } = this.pool;
    this.nextDrop = t + 0.09;
    if (!pool) return;
    const [a, far] = [Math.random() * Math.PI * 2, Math.sqrt(Math.random()) * 0.85];
    const [x, z] = [Math.cos(a) * far * pool.rx, pool.z + Math.sin(a) * far * pool.rz];
    for (const side of [-1, 1]) {
      const spec = spray.spec.reset();
      spec.shape = ParticleShape.Puff;
      spec.cover = 0.9;
      spec.life = 0.35;
      spec.size = 0.09;
      spec.fall = 6;
      spec.color.set('#dff3ff');
      spray.emit(x, 0.06, z, side * 0.45, 1.1, 0);
    }
  }

  override dispose() {
    super.dispose();
    this.spray.dispose();
    this.shade.dispose();
    this.straw.dispose();
    this.drop.dispose();
    this.rain.dispose();
    this.flakes.dispose();
    this.flake.dispose();
    this.crumb.dispose();
    this.kit.dispose();
  }
}
const keyOf = ({ land, water, timed, season }: WildState, width: number, height: number) =>
  `${land} ${season !== 'summer'} ${water.join()} ${timed} ${width} ${height}`;
