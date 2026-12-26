import {
  type CanvasTexture,
  Color,
  CylinderGeometry,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  type MeshStandardMaterial,
  PlaneGeometry,
  Vector3,
} from 'three';
import { seeded } from '../../core/random';
import { made } from '../../shared/bits/bits-solid';
import { aimFarCamera } from '../../shared/three/far-camera';
import { approach, clamp01, easeOutBack, EventCounter, smooth } from '../../shared/three/motion';
import { ParticleShape, ParticleSystem } from '../../shared/three/particles';
import type { Spread } from '../../shared/three/spread';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { Kit } from '../../shared/three/toy-kit';
import { followGone, goneOf } from '../../shared/three/time-gone';
import { cutout, loadSheet } from '../../shared/toys/toy-cutout';
import type { ToyId } from '../../shared/toys/toy-list';
import { type AgentFrame, COLOUR, HATCH, TONGUE } from './agent-frame';
import { DISTANCE, type Layout, layoutFor, type Shape, STEP } from './agent-layout';
import { COLOURS, GREEN, LOOK } from './agent-look';
import {
  darker,
  dressBits,
  eyeBits,
  gearBits,
  machineBits,
  MOUTH,
  skinBits,
} from './agent-pictures';
import { buildClutter, buildRoof, buildTable, buildWall, buildWindow, CLUTTER } from './agent-props'; // prettier-ignore
import { Torch } from './agent-torch';

export interface AgentState {
  readonly frame: AgentFrame;
  readonly shape: Shape;
  readonly timed: boolean;
}
const NEVER = -100;
/** How far the wall is behind the machine. */
const WALL = -3.2;
/** Its real colour is a tint: it is built in white and grey. */
const PALE = darker('#ffffff', 0.72);

/** The agent's hide-out under the roof, at night. */
export class AgentWorld extends Stage implements StateWorld<AgentState> {
  private readonly kit = new Kit();
  private readonly room = new Group();
  private readonly air = new HemisphereLight('#c9d2ff', '#8a6a5a', 1.5);
  private readonly fx = new ParticleSystem({ capacity: 240 });
  private readonly skin: MeshStandardMaterial;
  private readonly dress: MeshStandardMaterial;
  private readonly eye = new MeshBasicMaterial({ vertexColors: true, transparent: true });
  private readonly torch = new Torch();
  private gone = 0;
  private readonly agent = new Group();
  private readonly lid = new Group();
  private readonly gears: Mesh[] = [];
  private readonly lamps: Mesh[] = [];
  private readonly on: MeshBasicMaterial;
  private readonly off: MeshBasicMaterial;
  private readonly tongue: Mesh;
  private readonly tip: Mesh;
  private readonly thing: Mesh;
  private readonly picture = new MeshBasicMaterial({ transparent: true });
  private readonly textures = new Map<ToyId, CanvasTexture>();
  private at!: Layout;
  private state?: AgentState;
  private sized = false;
  private shape = '';
  private number = -1;
  private mood = '';
  private openAt = NEVER;
  private readonly noes = new EventCounter();
  private noAt = NEVER;
  private readonly turns = new EventCounter();
  private turnAt = NEVER;
  private gear = 0;
  private dark = 0;
  private nextBits = 0;
  private burst = false;
  private readonly from = new Color(GREEN);
  private readonly to = new Color(GREEN);
  private readonly pale = new Color('#dfe6ea');

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { background: LOOK.wall, toneMapping: 'neutral', shadows: true, shadowSoftness: 4 }); // prettier-ignore
    const { scene, sun, fill, kit, agent } = this;
    sun.position.set(-7, 13, 16);
    sun.color.set('#ffe3b8');
    Object.assign(sun.shadow.camera, { near: 1, far: 60 });
    sun.shadow.bias = -0.0015;
    sun.shadow.mapSize.set(2048, 2048);
    fill.intensity = 0.4;
    this.on = new MeshBasicMaterial({ color: '#ffe9a0' });
    this.off = new MeshBasicMaterial({ color: LOOK.bulb });
    this.skin = kit.painted.clone();
    const body = made(kit, 'skin', () => skinBits('#ffffff', PALE), true);
    body.material = this.skin;
    this.dress = kit.painted.clone();
    const dress = made(kit, 'dress', () => dressBits(), true);
    dress.material = this.dress;
    for (const one of [this.skin, this.dress]) this.torch.camouflage(one);
    const eye = made(kit, 'eye', () => eyeBits());
    eye.material = this.eye;
    // In the dark its eye is still there.
    eye.renderOrder = this.torch.pool.renderOrder + 1;
    agent.add(body, dress, eye);
    const pink = kit.mat('#ff7f9f', { roughness: 0.5 });
    this.tongue = new Mesh(kit.shape('tongue', () => new CylinderGeometry(1, 1, 1, 10).translate(0, 0.5, 0)), pink); // prettier-ignore
    this.tip = new Mesh(kit.ball, pink);
    this.thing = new Mesh(
      kit.shape('thing', () => new PlaneGeometry(1, 1)),
      this.picture,
    );
    for (const one of [this.tongue, this.tip, this.thing]) one.visible = false;
    scene.add(
      this.air,
      this.room,
      agent,
      this.lid,
      this.tongue,
      this.tip,
      this.thing,
      this.fx,
      this.torch.pool,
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
  setState(state: AgentState) {
    this.state = state;
    if (!this.sized) return;
    const { frame, timed } = state;
    const shape = [this.width, this.height, timed, ...Object.values(state.shape), ...Object.values(this.around)].join(' '); // prettier-ignore
    if (shape !== this.shape) {
      this.shape = shape;
      this.furnish(state);
    }
    if (this.noes.take(frame.noes)) this.noAt = this.elapsed;
    if (this.turns.take(frame.turns)) this.turnAt = this.elapsed;
    const last = frame.caught.at(-1);
    const own = last ? COLOURS[last] : GREEN;
    if (frame.number !== this.number || (frame.mood !== 'open' && this.mood === 'open')) {
      this.number = frame.number;
      this.openAt = NEVER;
      this.from.set(own);
      this.to.set(own);
      void this.picturesOf(frame.toy);
    }
    if (frame.mood === 'open' && this.mood !== 'open') {
      this.openAt = this.elapsed;
      this.burst = false;
      this.from.set(own);
      this.to.set(COLOURS[frame.toy]);
    }
    this.mood = frame.mood;
    this.lamps.forEach((lamp, n) => (lamp.material = frame.full[n] ? this.on : this.off));
  }

  private async picturesOf(toy: ToyId) {
    try {
      const image = await loadSheet();
      let texture = this.textures.get(toy);
      if (!texture) this.textures.set(toy, (texture = cutout(image, toy, false)));
      if (this.state?.frame.toy !== toy) return;
      this.picture.map = texture;
      this.picture.needsUpdate = true;
    } catch {
      // Without its picture the thing stays a secret; the word is there all the same.
    }
  }

  // ---- The room -------------------------------------------------------------------------------------------

  private furnish({ shape, timed }: AgentState) {
    const { kit, room, width, height } = this;
    this.at = layoutFor(width, height, shape, { timed });
    const { scale, cx, cy, machine, perch, pop } = this.at;
    aimFarCamera(this.camera, this.at, { pitch: 0, distance: DISTANCE });
    const { top, right, bottom, left } = this.around;
    const side = (Math.max(cx + left, width - cx + right) / scale) * 1.12 + 1;
    const high = ((cy + top) / scale) * 1.12 + 1;
    const deep = ((height - cy + bottom) / scale) * 1.05 + 1;
    const far = Math.max(side, high, deep) + 2;
    Object.assign(this.sun.shadow.camera, { left: -far, right: far, top: far, bottom: -far });
    this.sun.shadow.camera.updateProjectionMatrix();
    room.clear();
    const put = (mesh: Mesh, x: number, y: number, z: number, size = 1) => {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.position.set(x, y, z);
      mesh.scale.setScalar(size);
      room.add(mesh);
      return mesh;
    };
    const at = (px: number, py: number) => ({ x: (px - cx) / scale, y: (cy - py) / scale });
    const wide = Math.ceil(side * 2);
    const board = Math.max(0.8, Math.min(width, 900) / 11 / scale);
    this.torch.place(this.at, this.around, board);
    const key = `${wide} ${Math.ceil(high)} ${Math.ceil(deep)} ${board.toFixed(1)}`;
    put(kit.bake(`wall ${key}`, () => buildWall(kit, wide, Math.ceil(high), board)), 0, 0, WALL).castShadow = false; // prettier-ignore
    put(
      kit.bake(`table ${key}`, () => buildTable(kit, wide, Math.ceil(deep))),
      0,
      0,
      0,
    );
    const beam = Math.max(0.3, (Math.min(width, height) * 0.05) / scale);
    put(kit.bake(`roof ${key} ${beam.toFixed(1)}`, () => buildRoof(kit, wide, Math.ceil(high), beam)), 0, 0, WALL + 0.6); // prettier-ignore

    // The window, and in front of it the thing will hang in the air.
    const sky = at(pop.x, pop.y);
    const size = (pop.size * 0.62) / scale;
    put(
      kit.bake('window', () => buildWindow(kit)),
      sky.x * 1.05,
      sky.y * 1.05,
      WALL + 0.12,
      size,
    );
    const moon = put(kit.blob(this.on, 1, 1, 0.1), sky.x * 1.05 + size * 0.34, sky.y * 1.05 + size * 0.3, WALL + 0.2); // prettier-ignore
    moon.scale.set(size * 0.3, size * 0.3, 0.05);
    moon.castShadow = false;
    const random = seeded(5);
    for (let n = 0; n < 9; n++) {
      const [turn, away] = [random() * Math.PI * 2, 0.25 + random() * 0.55];
      if (Math.hypot(Math.cos(turn) * away - 0.34, Math.sin(turn) * away - 0.3) < 0.36) continue;
      const star = put(new Mesh(kit.smallBall, this.on), sky.x * 1.05 + Math.cos(turn) * away * size, sky.y * 1.05 + Math.sin(turn) * away * size, WALL + 0.2, size * 0.035); // prettier-ignore
      star.castShadow = false;
    }

    const box = { w: machine.w / scale, h: machine.h / scale };
    put(
      made(kit, `machine ${box.w.toFixed(2)}`, () => machineBits(box), true),
      0,
      0,
      0,
    );
    this.gears.length = 0;
    for (const x of [0.8 - box.w / 2, box.w / 2 - 0.62])
      this.gears.push(put(made(kit, 'gear', () => gearBits(LOOK.brass, LOOK.brass2, 0.5), true), x, box.h - 0.06, -0.8)); // prettier-ignore
    this.lamps.length = 0;
    for (let n = 0; n < shape.places; n++) {
      const lamp = put(new Mesh(kit.smallBall, this.off), (n - (shape.places - 1) / 2) * STEP, box.h - 0.15, 0.12, 0.1); // prettier-ignore
      lamp.castShadow = false;
      this.lamps.push(lamp);
    }

    // The hatch, right under the window.
    this.lid.clear();
    const lid = kit.bake('lid', () => {
      const all = new Group();
      const flap = new Mesh(kit.cylinder, kit.mat(LOOK.brass2));
      flap.scale.set(0.62, 0.12, 0.42);
      const knob = kit.blob(kit.mat(LOOK.brass), 0.12, 0.12, 0.12, 0, 0.12, 0);
      all.add(flap, knob);
      return all;
    });
    lid.castShadow = true;
    lid.position.set(0.62, 0, 0);
    this.lid.position.set(sky.x - 0.62, box.h + 0.04, -0.6);
    this.lid.add(lid);

    // Something stands beside the machine where there is room for it.
    const room2 = (width - machine.w) / 2 / scale;
    if (!this.at.beside)
      for (const where of [-1, 1])
        for (let n = 0; n * 1.9 + 1.6 < room2 + 0.4 && n < 2; n++)
          put(
            kit.bake(`clutter ${(n * 2 + (where > 0 ? 1 : 0)) % CLUTTER}`, () => buildClutter(kit, (n * 2 + (where > 0 ? 1 : 0)) % CLUTTER)), // prettier-ignore
            where * (box.w / 2 + 1.15 + n * 1.9),
            0,
            0,
          );
    const spot = at(perch.x, perch.y);
    this.agent.position.set(spot.x, spot.y, -0.35);
    this.agent.scale.setScalar(perch.size / 4.2 / scale);
  }

  // ---- Every frame ---------------------------------------------------------------------------------------

  protected update(dt: number, t: number) {
    const { state, calm, fx } = this;
    if (!state) return;
    const { frame } = state;
    this.dark = calm ? (frame.late ? 1 : 0) : approach(this.dark, frame.late ? 1 : 0, 2.5, dt);
    this.air.intensity = 1.5 - this.dark * 0.95;
    this.sun.intensity = 2.1 - this.dark * 1.7;
    this.gone = followGone(this.gone, goneOf(frame.light), dt, calm);
    this.torch.update(frame.late && this.gone > 0.97 ? 1 : this.gone, t, calm);
    this.gear = approach(this.gear, frame.turns * 0.7, 7, dt);
    this.gears.forEach((one, n) => (one.rotation.z = (n ? 1 : -1) * this.gear + n * 0.2));
    const open = t - this.openAt;
    this.jump(frame, open);
    this.move(frame, open, t);
    if (!calm && t > this.nextBits) this.bits(frame, t);
    fx.update(dt);
  }

  /** The thing jumps out of the machine, hangs in the air, and then the tongue comes. */
  private jump({ mood }: AgentFrame, open: number) {
    const { at, thing, tongue, tip, agent, calm, lid } = this;
    const { scale, cx, cy, pop, machine } = at;
    const shown = mood === 'open';
    const lift = shown ? (calm ? 1 : easeOutBack(clamp01(open / HATCH))) : 0;
    lid.rotation.z = lift * 1.9;
    thing.visible = shown && !!this.picture.map && (calm || open > HATCH * 0.6);
    tongue.visible = tip.visible = false;
    if (!thing.visible) return;
    const [x, y] = [(pop.x - cx) / scale, (cy - pop.y) / scale];
    const rise = calm ? 1 : easeOutBack(clamp01((open - HATCH * 0.6) / 0.55));
    const size = pop.size / scale;
    const start = machine.h / scale;
    thing.position.set(x, start + (y - start) * rise, 0.5);
    thing.scale.setScalar(size * (0.25 + 0.75 * Math.min(1, rise)));
    thing.rotation.z = calm ? 0 : Math.sin(open * 5) * 0.09;
    if (calm) return;
    const s = (open - TONGUE) / 0.4;
    if (s < 0) return;
    const k = agent.scale.x;
    mouth.set(agent.position.x + MOUTH[0] * k, agent.position.y - MOUTH[1] * k, 0.3);
    // Out in a flash, and back with the thing.
    const out = s < 0.35 ? s / 0.35 : Math.max(0, 1 - (s - 0.35) / 0.65);
    if (s >= 1) {
      thing.visible = false;
      return;
    }
    end.set(x, y, 0.4).lerp(mouth, 1 - smooth(out));
    way.copy(end).sub(mouth);
    const long = way.length();
    tongue.visible = tip.visible = true;
    tongue.position.copy(mouth);
    tongue.scale.set(0.16 * k, Math.max(0.001, long), 0.16 * k);
    if (long > 0.001) tongue.quaternion.setFromUnitVectors(UP, way.normalize());
    tip.position.copy(end);
    tip.scale.setScalar(0.3 * k);
    if (s > 0.35) {
      thing.position.copy(end);
      thing.scale.setScalar(size * (0.15 + 0.85 * out));
    }
  }

  private move(frame: AgentFrame, open: number, t: number) {
    const { calm, agent, skin, at } = this;
    const { perch, scale, cx, cy } = at;
    const [x, y] = [(perch.x - cx) / scale, (cy - perch.y) / scale];
    const k = perch.size / 4.2 / scale;
    const change = calm ? 1 : clamp01((open - COLOUR) / 0.5);
    const opened = frame.mood === 'open';
    skin.color.copy(this.from).lerp(this.to, opened ? smooth(change) : 0);
    // It turns pale for a moment when something is wrong.
    const no = t - this.noAt;
    if (no < 0.8 && !opened) skin.color.lerp(this.pale, Math.sin((no / 0.8) * Math.PI) * 0.8);
    if (calm) {
      agent.position.set(x, y, -0.35);
      agent.rotation.set(0, 0, 0);
      return;
    }
    const party = frame.mood === 'party';
    const gulp = opened && open > TONGUE + 0.38 && open < TONGUE + 0.9 ? Math.sin(((open - TONGUE - 0.38) / 0.52) * Math.PI) : 0; // prettier-ignore
    const click = t - this.turnAt < 0.3 ? Math.sin(((t - this.turnAt) / 0.3) * Math.PI) : 0;
    const glad = party || (opened && change > 0.4);
    const hop = glad ? Math.abs(Math.sin(t * 6)) * 0.5 : click * 0.16;
    const breathe = Math.sin(t * 2.1) * 0.012;
    agent.position.set(x + (no < 0.5 ? Math.sin(no * 28) * 0.09 : 0), y + hop * k, -0.35);
    agent.scale.set(k * (1 + gulp * 0.14 - breathe), k * (1 - gulp * 0.1 + breathe), k * (1 + gulp * 0.3)); // prettier-ignore
    agent.rotation.set(0, Math.sin(t * 0.6) * 0.16, glad ? Math.sin(t * 6) * 0.06 : 0);
    if (party) skin.color.setHSL((t * 0.22) % 1, 0.75, 0.62);
  }

  /** Dust in the lamplight, a puff out of the hatch, and stars when a message has been read. */
  private bits({ mood }: AgentFrame, t: number) {
    const { fx, at } = this;
    const { scale, cx, cy, pop, machine, width } = at;
    const spec = fx.spec.reset();
    const x = (pop.x - cx) / scale;
    if (mood === 'open' && !this.burst && t - this.openAt > HATCH * 0.5) {
      this.burst = true;
      spec.life = 0.9;
      spec.size = 0.34;
      spec.color.set('#fff3cf');
      for (let n = 0; n < 14; n++) {
        const turn = (n / 14) * Math.PI;
        fx.emit(x, machine.h / scale + 0.1, 0.1, Math.cos(turn) * 1.6, 0.6 + Math.sin(turn) * 1.8, 0.2); // prettier-ignore
      }
      return;
    }
    const glad = mood === 'party' || (mood === 'open' && t - this.openAt > COLOUR);
    this.nextBits = t + (glad ? 0.05 : 0.5);
    if (glad) {
      const { x: ax, y: ay } = this.agent.position;
      const wide = 2.6 * this.agent.scale.x;
      spec.shape = ParticleShape.Sparkle;
      spec.life = 1;
      spec.size = 0.26;
      spec.grow = -0.5;
      spec.color.set(['#ffd23e', '#ff9db0', '#6fd0ff', '#ffffff'][Math.floor(Math.random() * 4)]!);
      fx.emit(ax + (Math.random() - 0.5) * 2 * wide, ay + Math.random() * wide * 1.4, 0.9, (Math.random() - 0.5) * 0.8, 1.1, 0); // prettier-ignore
      return;
    }
    spec.life = 6;
    spec.size = 0.06;
    spec.fadeIn = 1.5;
    spec.color.set('#ffe9b8');
    fx.emit(((Math.random() - 0.5) * width) / scale, (Math.random() * cy) / scale, -1.6, 0.06, 0.05, 0); // prettier-ignore
  }

  override dispose() {
    super.dispose();
    this.fx.dispose();
    for (const texture of this.textures.values()) texture.dispose();
    for (const one of [this.picture, this.skin, this.dress, this.eye, this.on, this.off])
      one.dispose();
    this.torch.dispose();
    this.kit.dispose();
  }
}
const UP = new Vector3(0, 1, 0);
const mouth = new Vector3();
const end = new Vector3();
const way = new Vector3();
