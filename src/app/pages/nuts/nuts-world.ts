import {
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  type Object3D,
  PlaneGeometry,
} from 'three';
import { aimFarCamera } from '../../shared/three/far-camera';
import { clamp01, easeOutBack, EventCounter, smooth } from '../../shared/three/motion';
import { ParticleShape, ParticleSystem } from '../../shared/three/particles';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { followGone } from '../../shared/three/time-gone';
import { Kit } from '../../shared/three/toy-kit';
import type { NutFrame } from './nuts-frame';
import {
  DROP,
  GAP,
  groundOf,
  landedBy,
  landingOf,
  LEAN,
  nutAt,
  nutLayout,
  type NutLayout,
  partsAt,
  passesAt,
  PERCH,
  rollTime,
  type Spot,
  spotOf,
  waiting,
} from './nuts-layout';
import { LeafFall } from './nuts-leaf-fall';
import { LEAVES, LIGHT, SKY, WOODLAND } from './nuts-looks';
import { leans, type Part } from './nuts-machine';
import {
  makeBasket,
  makeDrawing,
  makeLeaf,
  makeNumber,
  makeNut,
  makeOak,
  makePart,
  makePeg,
  makeRope,
  makeSky,
  makeSlot,
  makeStand,
  SquirrelModel,
} from './nuts-models';
import { branchBits, flapBits, twigBits, WOODS } from './nuts-things';

export interface NutState {
  readonly frame: NutFrame;
  readonly timed: boolean;
}
const DEG = Math.PI / 180;
/** We look at the oak from the front, and a tiny bit from above. */
const PITCH = 0.09;
const DISTANCE = 60;
const NEVER = Number.NEGATIVE_INFINITY;
/** Nuts roll in front of the pegs and over the boards. */
const FRONT = 0.34;
const HOP = 0.55;
const GUST = 1.5;
const FALLING = 16;

interface Placed {
  readonly part: Part | null;
  /** What it looks like: another look is another mesh. */
  readonly look: string;
  readonly mesh: Object3D | null;
  /** When it was put here. */
  readonly since: number;
  lean: number;
}

/** A nut on the branch, and since when it is there. */
interface Waiting {
  readonly look: string;
  readonly mesh: Mesh;
  born: number;
}

/**
 * The Nut Machine: a hollow oak in autumn, cut open. Nuts roll over boards, switches and crossings
 * into baskets, or into the one the squirrel holds.
 */
export class NutsWorld extends Stage implements StateWorld<NutState> {
  private readonly kit = new Kit();
  /** From the top place of the machine; one unit a cell, and up is up. */
  private readonly tree = new Group();
  private readonly far = new Group();
  private readonly light = new MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  private readonly sky = makeSky(this.kit, this.light);
  private readonly moss: Mesh;
  private readonly edge: Mesh;
  private readonly woods = makeDrawing(this.kit, 'woods', () => WOODS);
  private readonly hills: Mesh[];
  private readonly flap = new Group();
  private readonly squirrel = new SquirrelModel(this.kit);
  private readonly spray = new ParticleSystem({ capacity: 200 });
  private readonly leaves = Array.from({ length: FALLING }, (_, n) =>
    makeLeaf(this.kit, LEAVES[n % LEAVES.length]!),
  );
  /** Everything of this one machine. */
  private readonly machine = new Group();
  private readonly fall = new LeafFall(this.kit);
  private gone = 0;
  private places: Placed[] = [];
  private pegs: Mesh[] = [];
  private glows: Mesh[] = [];
  private numbers = new Map<number, Mesh>();
  private nuts: Waiting[] = [];
  private slots: Mesh[] = [];
  private stands: Mesh[] = [];
  private baskets: (Group | null)[] = [];
  private readonly glowMaterials = {
    help: new MeshBasicMaterial({
      color: LIGHT.help,
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
      toneMapped: false,
    }),
    cursor: new MeshBasicMaterial({
      color: LIGHT.cursor,
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
      toneMapped: false,
    }),
  };
  private state?: NutState;
  private at?: NutLayout;
  private sized = false;
  private game = Number.NaN;
  private run = 0;
  private runAt = NEVER;
  private heard = 0;
  private gladAt = NEVER;
  private readonly gusts = new EventCounter();
  private gustAt = NEVER;
  /** The squirrel hops from one place to the next. */
  private hop = { from: PERCH as Spot, to: PERCH as Spot, at: NEVER };

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { background: SKY.high, toneMapping: 'neutral', shadows: true });
    const { scene, sun, fill, kit, tree, far } = this;
    sun.position.set(-7, 9, 16);
    sun.intensity = 2.3;
    sun.color.set('#fff3dc');
    fill.intensity = 0.55;
    Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 40 });
    sun.shadow.bias = -0.002;
    const sheet = kit.shape('sheet', () => new PlaneGeometry(1, 1));
    this.moss = new Mesh(sheet, kit.mat(WOODLAND.moss));
    this.edge = new Mesh(sheet, kit.mat(WOODLAND.mossLight));
    this.moss.receiveShadow = true;
    this.hills = [
      kit.blob(kit.mat(WOODLAND.far), 9, 2.6, 0.4, -6, 0, -5),
      kit.blob(kit.mat(WOODLAND.near), 10, 2.3, 0.4, 7, 0, -4.4),
    ];
    this.flap.add(makeDrawing(kit, 'flap', () => flapBits));
    this.flap.position.set(-0.2, 0.52, 0);
    far.add(this.sky, ...this.hills, this.woods);
    tree.add(far, this.moss, this.edge, this.machine, this.flap, this.squirrel.root);
    tree.add(...this.leaves, this.fall.root, this.spray);
    scene.add(new HemisphereLight('#fff8e8', '#c9a878', 1.7), tree);
  }

  protected override layout() {
    this.sized = true;
    if (!this.state) return;
    this.frameUp(this.state);
    this.sync(this.state.frame);
  }
  setState(state: NutState) {
    const before = this.state;
    this.state = state;
    if (!this.sized) return;
    if (!before || before.timed !== state.timed || before.frame.rows !== state.frame.rows)
      this.frameUp(state);
    this.sync(state.frame);
  }

  // ---- Building -------------------------------------------------------------------------------------------

  private frameUp({ frame, timed }: NutState) {
    const { width, height } = this;
    const { rows } = frame;
    const at = (this.at = nutLayout(width, height, rows, { timed }));
    aimFarCamera(
      this.camera,
      { width, height, scale: at.cell, cx: at.cx, cy: at.cy },
      { pitch: PITCH, distance: DISTANCE },
    );
    // The wood goes on beyond the scene, behind the header and the desk.
    const { left, right, top, bottom } = this.around;
    const ground = -groundOf(rows);
    const wide = (width + left + right + 200) / at.cell;
    const middle = (width + right - left) / 2 / at.cell - at.cx / at.cell;
    const down = (height + bottom - at.cy) / at.cell + ground + 2;
    const up = (at.cy + top) / at.cell + 1;
    this.moss.position.set(middle, ground + 0.3 - down / 2, -0.7);
    this.moss.scale.set(wide, down, 1);
    this.edge.position.set(middle, ground + 0.3, -0.69);
    this.edge.scale.set(wide, 0.12, 1);
    this.sky.position.set(middle, ground, -7);
    this.sky.scale.set(wide * 1.3, up - ground + 1, 1);
    for (const hill of this.hills) hill.position.y = ground - 0.5;
    this.woods.position.set(0, ground + 0.32, -3.4);
    this.woods.scale.setScalar(1.5);
    // Not wider than the picture: the wood is drawn for a phone and for a table alike.
    this.woods.scale.x = Math.max(1.5, wide / 9);
    this.fall.plant(rows, {
      left: -(at.cx + left) / at.cell - 0.3,
      right: (width + right - at.cx) / at.cell + 0.3,
      deep: Math.min(1.5, Math.max(0.5, (height - at.cy) / at.cell + ground + 0.2)),
    });
  }

  private sync(frame: NutFrame) {
    const now = this.elapsed;
    if (frame.game !== this.game) this.renew(frame);
    frame.parts.forEach((part, place) => this.put(place, part, frame, now));
    this.queue(frame, now);
    if (frame.run && frame.run.id !== this.run) {
      this.run = frame.run.id;
      this.runAt = now;
      this.heard = 0;
    } else if (!frame.run && this.runAt !== NEVER) {
      // The next nuts climb up to the flap.
      this.runAt = NEVER;
      this.nuts.forEach((nut, k) => (nut.born = now + 0.1 + k * 0.06));
    }
    if (this.gusts.take(frame.gusts)) this.gustAt = now;
    if (frame.mood !== 'glad' && frame.mood !== 'party') this.gladAt = NEVER;
    else if (this.gladAt === NEVER) this.gladAt = now;
    const goal = frame.squirrel === null ? PERCH : landingOf(frame.rows, frame.squirrel);
    if (goal.x !== this.hop.to.x || goal.y !== this.hop.to.y)
      this.hop = { from: this.stands0(now), to: goal, at: now };
    this.squirrel.looks(frame.mood === 'sad');
    this.squirrel.basket.visible = frame.squirrel !== null;
    this.shine(frame);
  }
  private renew(frame: NutFrame) {
    const { kit, machine } = this;
    const { rows, slots, baskets, stands, pegs, parts } = frame;
    this.game = frame.game;
    machine.clear();
    this.numbers.clear();
    this.places = parts.map(() => ({
      part: null,
      look: '',
      mesh: null,
      since: NEVER,
      lean: 0,
    }));
    machine.add(makeOak(kit, rows, DROP, groundOf(rows)));
    machine.add(makeDrawing(kit, `twigs ${rows}`, () => twigBits(rows)));
    machine.add(makeDrawing(kit, `branch ${slots}`, () => branchBits(slots)));
    const place = (mesh: Object3D, { x, y }: Spot, z = 0) => {
      mesh.position.set(x, -y, z);
      machine.add(mesh);
    };
    const disc = kit.disc;
    this.glows = parts.map((_, n) => {
      const mesh = new Mesh(disc, this.glowMaterials.help);
      mesh.scale.setScalar(0.47);
      mesh.renderOrder = 3;
      place(mesh, spotOf(n), -0.2);
      return mesh;
    });
    this.pegs = pegs
      ? parts.map((_, n) => {
          const mesh = makePeg(kit);
          place(mesh, spotOf(n), -0.2);
          return mesh;
        })
      : [];
    this.nuts = [];
    this.slots = Array.from({ length: slots }, (_, k) => {
      const mesh = makeSlot(kit);
      place(mesh, waiting(k, slots), 0.05);
      return mesh;
    });
    const [one, other] = parts.flatMap((part, n) => (part?.id === 'twin' ? [spotOf(n)] : []));
    if (one && other) place(makeRope(kit, other.x - one.x, other.y - one.y), one);
    this.stands = stands
      ? Array.from({ length: rows + 1 }, (_, n) => {
          const mesh = makeStand(kit);
          place(mesh, landingOf(rows, n), 0);
          return mesh;
        })
      : [];
    this.baskets = baskets.map((what, n) => {
      if (what === null) return null;
      const root = makeBasket(kit, what);
      place(root, landingOf(rows, n), 0);
      return root;
    });
  }
  /** The nuts on the branch: what is there already stays, and only a new one pops up. */
  private queue({ nuts, gold, run }: NutFrame, now: number) {
    const fresh = !this.nuts.length;
    for (const gone of this.nuts.splice(nuts.length)) gone.mesh.removeFromParent();
    nuts.forEach((kind, k) => {
      const look = k === gold ? 'gold' : kind;
      const there = this.nuts[k];
      if (there?.look === look) return;
      there?.mesh.removeFromParent();
      const mesh = makeNut(this.kit, kind, k === gold);
      this.machine.add(mesh);
      this.nuts[k] = { look, mesh, born: fresh ? now + 0.1 + k * 0.06 : now };
    });
    this.slots.forEach((slot, k) => (slot.visible = !run && k >= nuts.length));
  }
  private put(place: number, part: Part | null, { fixed, awake }: NutFrame, now: number) {
    const there = this.places[place]!;
    const look = part ? `${part.id} ${fixed[place]} ${awake === place}` : '';
    if (look === there.look) {
      // The same thing, perhaps tipped over.
      this.places[place] = { ...there, part };
      return;
    }
    there.mesh?.removeFromParent();
    const mesh = part ? makePart(this.kit, part.id, fixed[place]!, awake === place) : null;
    if (mesh) {
      const { x, y } = spotOf(place);
      mesh.position.set(x, -y, 0);
      this.machine.add(mesh);
    }
    const lean = part && leans(part) ? -part.way * LEAN * DEG : 0;
    this.places[place] = { part, look, mesh, since: now, lean };
  }
  private shine({ help, cursor, run, mood, turned }: NutFrame) {
    const lit = new Set(mood === 'play' && !run ? help?.places : []);
    this.glows.forEach((glow, n) => {
      glow.visible = lit.has(n) || (cursor === n && !run) || turned.includes(n);
      glow.material = lit.has(n) ? this.glowMaterials.help : this.glowMaterials.cursor;
      const number = lit.has(n) ? help?.numbers[n] : undefined;
      const shown = this.numbers.get(n);
      if (shown && shown.userData['n'] !== number) {
        shown.removeFromParent();
        this.numbers.delete(n);
      }
      if (number !== undefined && !this.numbers.has(n)) {
        const mesh = makeNumber(this.kit, number, true);
        mesh.userData['n'] = number;
        const { x, y } = spotOf(n);
        mesh.position.set(x + 0.3, -y + 0.3, 0.7);
        mesh.scale.setScalar(0.44);
        this.machine.add(mesh);
        this.numbers.set(n, mesh);
      }
    });
  }

  // ---- Every frame ----------------------------------------------------------------------------------------

  protected update(dt: number, t: number) {
    const { state, at } = this;
    if (!state || !at) return;
    const { frame } = state;
    this.roll(frame, dt, t);
    this.squirrels(frame, t);
    this.autumn(frame, at, dt, t);
    this.spray.update(dt);
  }

  private roll(frame: NutFrame, dt: number, t: number) {
    const { calm } = this;
    const { rows, run, mood, help, slots } = frame;
    const time = run ? t - this.runAt : -1;
    const gone = run ? run.rolls.slice(0, run.until) : [];
    const near =
      frame.near === null || run || mood !== 'play' ? 0 : smooth((frame.near - 0.6) / 0.4);
    const parts = partsAt(frame.parts, gone, time);
    this.places.forEach((one, place) => {
      const part = parts[place];
      if (!one.mesh || !part) return;
      const goal = leans(part) ? -part.way * LEAN * DEG : 0;
      one.lean += (goal - one.lean) * (calm ? 1 : Math.min(1, dt * 16));
      // Before the wind comes everything begins to rattle.
      const rattle = calm ? 0 : Math.sin(t * 31 + place * 2) * 0.05 * near;
      one.mesh.rotation.z = one.lean + rattle;
      const size = calm ? 1 : easeOutBack(clamp01((t - one.since) / 0.28));
      one.mesh.scale.setScalar(Math.max(0.001, size));
      // A mushroom gives way under a nut, and springs back.
      if (part.id === 'mushroom' && !calm)
        gone.forEach(({ steps }, k) =>
          steps.forEach((step, row) => {
            if (step.place === place)
              one.mesh!.scale.y *= 1 - pop((time - passesAt(k, row) + 0.08) * 1.4) * 0.3;
          }),
        );
    });
    this.nuts.forEach(({ mesh: nut, born: since }, k) => {
      const many = this.nuts.length;
      if (run) {
        const pose = nutAt(
          rows,
          run.rolls,
          k,
          Math.min(time, rollTime(rows, many)),
          run.until,
          slots,
        );
        const glad = this.gladAt === NEVER ? 0 : pop(t - this.gladAt - 0.1 - k * 0.09) * 0.35;
        nut.position.set(pose.x, -pose.y + (calm ? 0 : glad), FRONT);
        nut.rotation.z = -pose.turn * Math.PI * 2;
      } else {
        const { x, y } = waiting(k, slots);
        const born = calm ? 1 : easeOutBack(clamp01((t - since) / 0.3));
        const looked = help?.nut === k && !calm ? Math.abs(Math.sin(t * 5)) * 0.12 : 0;
        nut.position.set(x, -y + (1 - born) * 0.8 + looked, k ? 0.1 : FRONT);
        nut.rotation.z = calm ? 0 : Math.sin(t * 2 + k) * 0.1 * (k ? 0 : 1);
      }
    });
    // The flap opens for every single nut.
    const beat = time < 0 ? 1 : time / GAP - Math.floor(time / GAP);
    const opens = time >= 0 && time < gone.length * GAP && beat < 0.45;
    const goal = opens ? -1.25 : 0;
    this.flap.rotation.z += (goal - this.flap.rotation.z) * (calm ? 1 : Math.min(1, dt * 20));
    if (!run) return;
    const landed = landedBy(rows, gone, time);
    const all = landed.reduce((sum, n) => sum + n, 0);
    if (all > this.heard) {
      landed.forEach((n, place) => {
        const before = landedBy(rows, gone, time - Math.max(dt, 0.001) * 1.5)[place]!;
        if (n > before) this.puff(landingOf(rows, place));
      });
      this.heard = all;
    }
    this.baskets.forEach((basket, n) => {
      if (!basket) return;
      const glad = this.gladAt === NEVER ? 0 : pop(t - this.gladAt - 0.2 - n * 0.1) * 0.18;
      basket.position.y = -groundOf(rows) + (calm ? 0 : glad);
    });
  }
  /** Dry leaves fly up where a nut lands. */
  private puff({ x, y }: Spot) {
    if (this.calm) return;
    const spec = this.spray.spec.reset();
    for (let k = 0; k < 9; k++) {
      spec.shape = ParticleShape.Puff;
      spec.life = 0.6;
      spec.size = 0.12;
      spec.fall = 6;
      spec.cover = 1;
      spec.color.set(LEAVES[k % LEAVES.length]!);
      this.spray.emit(x, -y + 0.36, 0.7, (k / 8 - 0.5) * 2.4, 1.5 + (k % 3) * 0.5, 0.4);
    }
  }

  private stands0(t: number): Spot {
    const { from, to, at } = this.hop;
    const s = clamp01((t - at) / HOP);
    return { x: from.x + (to.x - from.x) * s, y: from.y + (to.y - from.y) * s };
  }
  private squirrels({ mood, squirrel }: NutFrame, t: number) {
    const { calm, hop } = this;
    const { root } = this.squirrel;
    const share = calm ? 1 : clamp01((t - hop.at) / HOP);
    const { x, y } = calm ? hop.to : this.stands0(t);
    const high = Math.abs(hop.from.y - hop.to.y) > 0.5 ? 0.9 : 0.45;
    const glad = mood === 'glad' || mood === 'party';
    const up = share < 1 ? Math.sin(share * Math.PI) * high : 0;
    const jumps = glad && !calm ? Math.abs(Math.sin((t - this.gladAt) * 9)) * 0.22 : 0;
    root.position.set(x, -y + up + jumps, squirrel === null && share === 1 ? 0.1 : 0.12);
    root.scale.setScalar(squirrel === null ? 0.86 : 1);
    const breath = calm ? 0 : Math.sin(t * 3) * 0.012;
    root.scale.y *= 1 + breath + (share < 1 ? up * 0.12 : 0);
    root.rotation.z =
      share < 1
        ? (hop.from.x - hop.to.x) * 0.05
        : mood === 'sad' && !calm
          ? Math.sin(t * 9) * 0.05
          : 0;
    root.rotation.y = calm ? 0 : Math.sin(t * 0.8) * 0.12;
  }

  /** Leaves come down all the time; before the wind lets the nuts go they fly. */
  private autumn({ near, gone, mood, run }: NutFrame, at: NutLayout, dt: number, t: number) {
    const { calm } = this;
    const blows = t - this.gustAt < GUST;
    const close = near === null || run || mood !== 'play' ? 0 : smooth((near - 0.35) / 0.65);
    const [wide, tall] = [this.width / at.cell, this.height / at.cell];
    const top = at.cy / at.cell + 0.4;
    const left = -at.cx / at.cell;
    const speed = blows ? 9 : 0.25 + close * 2.6;
    this.leaves.forEach((leaf, n) => {
      if (calm) {
        leaf.visible = false;
        return;
      }
      if (leaf.userData['x'] === undefined)
        Object.assign(leaf.userData, {
          x: ((n * 7) % FALLING) / FALLING,
          y: ((n * 5) % FALLING) / FALLING,
        });
      const spot = leaf.userData as { x: number; y: number };
      spot.x += (dt * speed * (0.7 + (n % 4) * 0.2)) / wide;
      spot.y += (dt * (0.45 + (n % 3) * 0.16 + close * 0.5)) / tall;
      if (spot.x > 1.08) spot.x -= 1.16;
      if (spot.y > 1.06) spot.y -= 1.12;
      // Not in front of the machine while there is something to look at.
      const x = left + spot.x * wide;
      const y = top - spot.y * tall;
      const inside = !blows && close < 0.5;
      leaf.position.set(x + Math.sin(t * 1.4 + n) * 0.25, y, inside ? -1 : 1.4);
      leaf.rotation.set(t * 1.7 + n, t * 1.1 + n * 2, Math.sin(t + n));
      leaf.scale.setScalar(0.8 + (n % 3) * 0.25);
    });
    const sway = calm
      ? 0
      : Math.sin(t * (blows ? 14 : 1.1 + close * 3)) * (blows ? 0.12 : 0.02 + close * 0.05);
    this.gone = followGone(this.gone, gone, dt, calm);
    this.fall.update(this.gone, dt, t, sway, calm);
    this.glowMaterials.help.opacity = calm ? 0.7 : 0.62 + Math.sin(t * 5) * 0.2;
  }

  override dispose() {
    super.dispose();
    this.spray.dispose();
    this.light.dispose();
    this.fall.dispose();
    this.glowMaterials.help.dispose();
    this.glowMaterials.cursor.dispose();
    this.kit.dispose();
  }
}
/** Up and down again, once. */
const pop = (since: number) => (since > 0 && since < 0.5 ? Math.sin((since / 0.5) * Math.PI) : 0);
