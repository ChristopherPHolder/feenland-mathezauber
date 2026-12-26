import {
  Color,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  Vector3,
} from 'three';
import { Critter } from '../../shared/three/animals/critter';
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
import { disposeTree, Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { Kit } from '../../shared/three/toy-kit';
import type { Side } from './lake-board';
import { FLIGHT, type LakeFrame, RISE_STEP, RISE_WAIT } from './lake-frame';
import {
  COS,
  besideThePads,
  DISTANCE,
  type Layout,
  layoutFor,
  padSpot,
  PITCH,
  rivalSize,
  SIN,
} from './lake-layout';
import {
  Candle,
  Firefly,
  LanternShop,
  makeBush,
  makeJetty,
  makePad,
  makeReeds,
  makeRock,
  nightWater,
  Ripples,
  SIDE_COLORS,
} from './lake-models';

/** The most pads a lake has; each has a glow of its own. */
const MOST = 36;
/** Fireflies that belong to nobody, over the reeds. */
const WILD = 14;
/** Banks of mist round the lake; they roll in as the candle burns down. */
const MIST = 22;
/** What the child's candle light still reaches: the rest of the lake lies in the dark. */
const DARK = new Color('#7f7fb4');

interface PadView {
  readonly root: Group;
  readonly leaf: Mesh;
  /** A rock: it lies still, and no lantern ever stands on it. */
  readonly rock: boolean;
  readonly x: number;
  readonly z: number;
  lantern: Mesh | null;
  side: Side;
  /** When the lantern touches down, and when it goes up into the night; Infinity for never. */
  landsAt: number;
  risesAt: number;
  slipAt: number;
}

/**
 * The lake by night. Pads with numbers float on it (the page writes the numbers over them), the
 * rival sits on its jetty on the far shore, and two fireflies carry the lanterns. A lantern lands
 * with ripples; a pad that does not fit dips and shakes it off; the lanterns of a finished row go
 * up into the night one after the other. With calm motion everything keeps still but the lanterns
 * that are set and the row that is won.
 */
export class LakeWorld extends Stage implements StateWorld<LakeFrame> {
  private readonly kit = new Kit();
  private readonly shop = new LanternShop(this.kit);
  private readonly fx = new ParticleSystem({ capacity: 420, pinned: MOST + WILD + 2 + MIST + 1 });
  private readonly ripples = new Ripples();
  private readonly pads: PadView[] = [];
  private readonly lake = new Group();
  private readonly shore = new Group();
  private readonly water: Mesh;
  private readonly flies = [0, 1].map((side) => new Firefly(this.kit, this.shop, side as Side)) as [
    Firefly,
    Firefly,
  ];
  private readonly flyAt = [new Vector3(), new Vector3()] as const;
  private readonly glow = SIDE_COLORS.map(({ glow }) => new Color(glow));
  private readonly wild = new Color('#fff0a0');
  private readonly placed = new EventCounter();
  private readonly slips = new EventCounter();
  private readonly tmp = new Vector3();
  private readonly candle = new Candle(this.kit);
  private readonly fire = new Color('#ffab3d');
  private readonly mist = new Color('#b9c6ee');
  private readonly leaf = new Color('#8fd47a');
  /** How far the candle has burned down: 0 fresh or none, 1 out. */
  private gone = 0;
  private isOut = false;
  private outAt = -100;
  private rival?: Critter;
  private frame?: LakeFrame;
  private at: Layout = layoutFor(0, 0, { cols: 4, rows: 4 });
  /** The open water left and right of the pads. */
  private beside = [-1, 1].map((side) => besideThePads(this.at, side));
  private sized = false;
  private lakeKey = '';
  private bornAt = 0;
  private setAt = -10;
  private happyAt = -10;
  private glumAt = -10;
  private look = 0;

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { background: '#1d2c5e' });
    const { scene, sun, fill } = this;
    // Moonlight from the back right, with enough light on the pads to read them by.
    sun.color.set('#dbe8ff');
    sun.intensity = 1.9;
    sun.position.set(5, 14, 4);
    fill.color.set('#b9c8ff');
    fill.intensity = 0.95;
    scene.add(new HemisphereLight('#cfe0ff', '#4a5f8f', 1.15));
    this.water = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ map: nightWater() }));
    this.water.rotation.x = -Math.PI / 2;
    this.water.position.y = -0.14;
    scene.add(this.water, this.lake, this.shore, this.ripples.root, this.fx);
    for (const { root } of this.flies) scene.add(root);
    this.candle.root.visible = false;
    scene.add(this.candle.root);
  }

  protected override layout() {
    this.sized = true;
    if (this.frame) this.build(this.frame);
  }

  setState(frame: LakeFrame) {
    this.frame = frame;
    if (this.sized) this.sync(frame);
  }

  // ---- Bringing the scene in line with the frame ------------------------------------------------

  private sync(frame: LakeFrame) {
    if (frame.timed !== this.candle.root.visible) {
      this.candle.root.visible = frame.timed;
      this.beside = [-1, 1].map((side) => besideThePads(this.at, side));
      if (this.lakeKey) this.build(frame);
    }
    const out = frame.candle === 0;
    if (out && !this.isOut) {
      this.outAt = this.elapsed;
      if (!this.calm) this.gust();
    }
    this.isOut = out;
    const key = `${frame.lake} ${frame.cols}x${frame.rows} ${frame.rocks.join()} ${frame.guest}`;
    if (key !== this.lakeKey) {
      this.lakeKey = key;
      this.build(frame);
      this.placed.take(frame.placed);
      this.slips.take(frame.slips);
      this.bornAt = this.elapsed;
      this.setAt = -10;
    }
    const now = this.elapsed;
    if (this.placed.take(frame.placed) && frame.last) {
      this.setAt = now;
      const pad = this.pads[frame.last.pad];
      if (pad) {
        this.light(pad, frame.last.side);
        pad.landsAt = now + FLIGHT;
      }
    }
    if (this.slips.take(frame.slips) && frame.slipPad !== null) {
      const pad = this.pads[frame.slipPad];
      if (pad) {
        pad.slipAt = now;
        this.ripples.drop(pad.x, pad.z, now + 0.1);
        this.splash(pad);
      }
    }
    frame.line?.forEach((index, n) => {
      const pad = this.pads[index];
      if (pad && pad.risesAt === Infinity) pad.risesAt = now + FLIGHT + RISE_WAIT + n * RISE_STEP;
    });
    if (frame.mood === 'happy' && this.happyAt < 0) this.happyAt = now + FLIGHT;
    if (frame.mood === 'glum' && this.glumAt < 0) this.glumAt = now + FLIGHT + 0.3;
    if (frame.mood === 'wait' || frame.mood === 'think') this.happyAt = this.glumAt = -10;
  }

  /** New pads, the shore round them and the rival, for a new lake or another size of the box. */
  private build(frame: LakeFrame) {
    const { kit, lake, shore } = this;
    const { cols, rows } = frame;
    this.at = layoutFor(this.width, this.height, { cols, rows }, frame.timed);
    this.candle.root.visible = frame.timed;
    aimFarCamera(this.camera, this.at, { pitch: PITCH, distance: DISTANCE });
    lake.clear();
    this.pads.length = 0;
    frame.owners.forEach((owner, index) => {
      const { x, z } = padSpot(this.at.grid, index);
      const root = new Group();
      root.position.set(x, 0, z);
      const rock = frame.rocks.includes(index);
      const leaf = rock ? makeRock(kit, index) : makePad(kit, index * 7 + rows);
      // The notch looks another way on every pad, always clear of the number.
      leaf.rotation.y = ((index * 5) % 8) * (Math.PI / 4) + 0.4;
      root.add(leaf);
      lake.add(root);
      const pad: PadView = {
        root,
        leaf,
        rock,
        x,
        z,
        lantern: null,
        side: 0,
        landsAt: -10,
        // A box of another size: a finished row has gone up already.
        risesAt: frame.line?.includes(index) ? -10 : Infinity,
        slipAt: -10,
      };
      this.pads.push(pad);
      if (owner !== null) this.light(pad, owner);
    });
    this.fx.hide(0, MOST);
    // The water fills the picture whatever its shape.
    const wide = this.width / this.at.scale + 6;
    const deep = this.height / this.at.scale / 0.84 + 6;
    this.water.scale.set(wide, deep * 1.3, 1);
    if (this.rival?.kind !== frame.guest) {
      if (this.rival) {
        this.scene.remove(this.rival.root);
        disposeTree(this.rival.root);
      }
      this.rival = new Critter(frame.guest, 1);
      this.scene.add(this.rival.root);
    }
    const { rival } = this.at;
    const back = rival.aside ? -rows / 2 - 0.3 : rival.z;
    const size = rivalSize(this.at.grid);
    this.rival.root.position.set(rival.x, 0.1, rival.z);
    this.rival.root.scale.setScalar(size);
    // Leaning back a little, so the child looks into its face and not on its head.
    this.rival.root.rotation.x = -0.42;
    // The candle floats on the free water beside the rival.
    if (rival.aside) this.candle.root.position.set(rival.x, 0, rival.z + 2.15 * size + 0.35);
    else this.candle.root.position.set(-1.42 * size, 0, rival.z + 0.1);
    this.candle.root.scale.setScalar(size);
    shore.clear();
    const jetty = makeJetty(kit);
    jetty.position.set(rival.x, 0, rival.z - 0.05);
    jetty.scale.setScalar(size);
    shore.add(jetty);
    const edge = Math.max(cols / 2 + 0.7, wide / 2 - 3.4);
    for (let n = 0; n < 12; n++) {
      const side = n % 2 ? 1 : -1;
      const x = side * ((rival.aside ? 0.45 : 1.35) + Math.floor(n / 2) * 0.95);
      const bush = makeBush(kit, n);
      bush.position.set(x, -0.1, back - 0.75 - (n % 3) * 0.22);
      bush.scale.setScalar(0.95 + (n % 4) * 0.12);
      shore.add(bush);
    }
    for (let n = 0; n < 10; n++) {
      const side = n % 2 ? 1 : -1;
      const reeds = makeReeds(kit, n);
      const row = Math.floor(n / 2);
      // The jetty stands there.
      if (rival.aside && side < 0 && row < 3) continue;
      reeds.position.set(
        side * (edge + (row % 2) * 0.55 + 0.1),
        -0.1,
        back + 0.35 + row * ((rows + 0.4) / 4),
      );
      reeds.scale.setScalar(0.85 + (n % 3) * 0.12);
      shore.add(reeds);
    }
  }

  private light(pad: PadView, side: Side) {
    if (pad.lantern) pad.root.remove(pad.lantern);
    pad.lantern = this.shop.make(side);
    pad.side = side;
    pad.root.add(pad.lantern);
  }

  private splash({ x, z }: PadView) {
    if (this.calm) return;
    const spec = this.fx.spec.reset();
    spec.shape = ParticleShape.Crumb;
    spec.life = 0.55;
    spec.size = 0.09;
    spec.fall = 6;
    spec.cover = 0.8;
    spec.color.set('#bfe2ff');
    for (let n = 0; n < 12; n++) {
      const angle = (n / 12) * Math.PI * 2;
      this.fx.emit(
        x + Math.cos(angle) * 0.4,
        0,
        z + Math.sin(angle) * 0.4,
        Math.cos(angle) * 0.7,
        1.5,
        Math.sin(angle) * 0.7,
      );
    }
  }
  private sparks(x: number, y: number, z: number, side: Side, count: number, speed: number) {
    const spec = this.fx.spec.reset();
    spec.shape = ParticleShape.Sparkle;
    spec.life = 0.8;
    spec.size = 0.24;
    spec.drag = 2;
    spec.color.copy(this.glow[side]);
    for (let n = 0; n < count; n++) {
      const angle = (n / count) * Math.PI * 2;
      this.fx.emit(x, y, z, Math.cos(angle) * speed, 0.8, Math.sin(angle) * speed);
    }
  }

  // ---- Every frame ----------------------------------------------------------------------------------

  protected update(dt: number, t: number) {
    const { frame, calm } = this;
    if (!frame) return;
    this.burn(frame, dt, t);
    this.pads.forEach((pad, index) => this.float(pad, index, frame, dt, t));
    for (const side of [0, 1] as const) this.fly(frame, side, dt, t);
    this.rival?.update(t, {
      calm,
      munchAt: -10,
      frownAt: this.glumAt > 0 && t > this.glumAt ? this.glumAt : -10,
      dancing:
        (this.happyAt > 0 && t > this.happyAt && (!calm || t < this.happyAt + 0.8)) ||
        (!calm && t > this.outAt + 0.7 && t < this.outAt + 3),
    });
    if (this.rival) {
      // It looks where its turn takes it: over the pads while it thinks.
      const to = frame.mood === 'think' && !calm ? Math.sin(t * 2.1) * 0.35 : 0;
      this.look = approach(this.look, to, 5, dt);
      this.rival.root.rotation.y = this.look + (this.at.rival.aside ? 0.4 : 0);
      // It cannot wait for its turn: it shifts about, then it hops up and down.
      const eager = calm ? 0 : clamp01((this.gone - 0.35) / 0.5);
      const beat = this.isOut ? Math.max(0, Math.sin(t * 2.2)) : eager;
      this.rival.root.position.y =
        0.1 + Math.abs(Math.sin(t * (4 + eager * 5))) * 0.16 * eager * beat;
      this.rival.root.rotation.z = Math.sin(t * (3 + eager * 6)) * 0.13 * eager * beat;
    }
    this.ripples.update(t);
    this.glimmer(t);
    this.fx.update(dt);
  }

  private float(pad: PadView, index: number, frame: LakeFrame, dt: number, t: number) {
    const { calm, fx } = this;
    const { root, lantern, x, z } = pad;
    const born = calm ? 1 : clamp01((t - this.bornAt - index * 0.022) / 0.4);
    root.scale.setScalar(Math.max(0.001, easeOutBack(born)));
    if (pad.rock) {
      fx.pin(index, 0, 0, 0, 0, this.wild, 0);
      return;
    }
    const bob = calm ? 0 : Math.sin(t * 1.3 + index * 1.9) * 0.018;
    const slip = t - pad.slipAt;
    const landed = t - pad.landsAt;
    // The candle is out: a wave runs over the lake, and every pad bobs on it.
    const wave = (t - this.outAt - 0.1 - (x + 3) * 0.09) / 0.8;
    const swell =
      !calm && wave > 0 && wave < 1 ? Math.sin(wave * Math.PI * 2) * 0.11 * (1 - wave) : 0;
    const dip = landed > 0 && landed < 0.5 ? Math.sin((landed / 0.5) * Math.PI) * 0.07 : 0;
    root.position.y = bob + swell - dip - (slip < 0.5 ? Math.sin((slip / 0.5) * Math.PI) * 0.1 : 0);
    root.rotation.z =
      slip < 0.7 && !calm ? Math.sin(slip * 26) * 0.16 * (1 - slip / 0.7) : swell * 1.6;
    if (!lantern) {
      fx.pin(index, 0, 0, 0, 0, this.wild, 0);
      return;
    }
    if (landed >= 0 && landed - dt < 0) {
      this.ripples.drop(x, z, t);
      if (!calm) this.sparks(x, 0.3, z, pad.side, 10, 1.1);
    }
    const falling = landed < 0;
    // On its way it hangs under the firefly, which carries one of its own.
    lantern.visible = !falling;
    const rise = t - pad.risesAt;
    let up = 0;
    let away = 1;
    if (rise > 0) {
      if (calm) up = Math.min(0.35, rise * 0.6);
      else {
        up = rise * rise * 1.3;
        away = 1 - smooth((rise - 1.5) / 0.6);
        if (Math.floor(rise * 14) !== Math.floor((rise - dt) * 14) && away > 0)
          this.sparks(x, up, z, pad.side, 2, 0.3);
      }
      if (rise - dt <= 0 && !calm) this.ripples.drop(x, z, t);
    }
    lantern.position.y = up;
    lantern.position.x = up * 0.05 * Math.sin(t * 2 + index);
    const squash = impactSquash(t, pad.landsAt, 0.24, 0.5);
    lantern.scale.set(away / Math.sqrt(squash), away * squash, away / Math.sqrt(squash));
    lantern.visible &&= away > 0.01;
    const flicker = calm ? 1 : 0.94 + 0.06 * Math.sin(t * 7 + index * 2.3);
    // The lanterns of the other side burn lower once a row is won.
    const dim = frame.line && !frame.line.includes(index) ? 0.45 : 1;
    fx.pin(
      index,
      x,
      0.16 + bob + up,
      z,
      1.5,
      this.glow[pad.side]!,
      lantern.visible ? 0.4 * flicker * dim * away : 0,
    );
  }

  /** Where a firefly waits: over its number, along the near shore or beside the rival. */
  private home(frame: LakeFrame, side: Side, out: Vector3): Vector3 {
    const { cols, rows } = this.at.grid;
    const share = frame.perch[side] ?? 0.5;
    if (side === 0 || frame.guest === 'bunny') {
      const nudge = frame.guest === 'bunny' ? (side ? 0.16 : -0.16) : 0;
      return out.set((share - 0.5) * (cols - 0.6) + nudge, 0.34, rows / 2 + 0.24);
    }
    const { x, z, aside } = this.at.rival;
    // Beside the pads there is room for it in front of the jetty.
    if (aside) return out.set(x - 0.3 + share * 0.6, 0.6, z + 0.95);
    return out.set(0.95 + share * 0.4, 0.75, z + 0.2);
  }

  private fly(frame: LakeFrame, side: Side, dt: number, t: number) {
    const { calm } = this;
    const fly = this.flies[side];
    const at = this.flyAt[side]!;
    const home = this.home(frame, side, this.tmp);
    const since = t - this.setAt;
    const mine = frame.last?.side === side;
    let carrying = frame.turn === side && !frame.line;
    if (mine && since >= 0 && since < FLIGHT + 0.5) {
      // Out to the pad in an arc, and home again.
      const spot = this.pads[frame.last!.pad]!;
      const go = since < FLIGHT ? smooth(since / FLIGHT) : 1 - easeOut((since - FLIGHT) / 0.5);
      home.x += (spot.x - home.x) * go;
      home.z += (spot.z - home.z) * go;
      home.y += (0.52 - home.y) * go + Math.sin(go * Math.PI) * 0.5;
      at.copy(home);
      carrying = since < FLIGHT;
    } else {
      // Once it has its number it dances on the spot, ready to go, and never over a pad.
      if (frame.flying && frame.turn === side && !calm) home.y += Math.abs(Math.sin(t * 5)) * 0.09;
      at.x = approach(at.x, home.x, calm ? 30 : 7, dt);
      at.y = approach(at.y, home.y, calm ? 30 : 7, dt);
      at.z = approach(at.z, home.z, calm ? 30 : 7, dt);
    }
    const lively = calm ? 0 : 1;
    fly.root.position.set(
      at.x + Math.sin(t * 2.3 + side * 2) * 0.05 * lively,
      at.y + Math.sin(t * 3.1 + side) * 0.05 * lively,
      at.z,
    );
    fly.root.visible = frame.perch[side] !== null || frame.turn === side;
    fly.root.rotation.z = clamp01(Math.abs(home.x - at.x)) * Math.sign(at.x - home.x) * 0.4;
    fly.lantern.visible = carrying;
    fly.flap(t, calm);
    this.fx.pin(
      MOST + WILD + side,
      fly.root.position.x,
      fly.root.position.y,
      fly.root.position.z - 0.1,
      0.95,
      this.glow[side]!,
      fly.root.visible ? 0.6 : 0,
    );
  }

  /**
   * The child's time as candlelight: the wax burns down, the lake gets darker and mist rolls in
   * from its edges. When the candle is out, all that stays until the next lantern shines.
   */
  private burn(frame: LakeFrame, dt: number, t: number) {
    const { calm, candle, fx } = this;
    const goal = frame.candle === null ? 0 : 1 - frame.candle;
    this.gone = calm ? goal : approach(this.gone, goal, goal < this.gone ? 5 : 4, dt);
    const { gone } = this;
    const water = this.water.material as MeshBasicMaterial;
    water.color.set('#ffffff').lerp(DARK, gone);
    this.sun.intensity = 1.9 - gone * 0.4;
    this.fill.intensity = 0.95 - gone * 0.25;

    const last = MOST + WILD + 2 + MIST;
    if (!frame.timed) {
      fx.hide(MOST + WILD + 2, last + 1);
      return;
    }
    candle.burn(1 - gone);
    const lit = !this.isOut;
    candle.flame.visible = lit;
    const wild = calm ? 0 : 0.06 + Math.max(0, gone - 0.6) * 0.8;
    const lick = 1 + Math.sin(t * 13) * wild * 0.6 + Math.sin(t * 29) * wild * 0.4;
    candle.flame.scale.set(1.12 - lick * 0.12, lick, 1);
    candle.flame.rotation.z = Math.sin(t * 9) * wild;
    if (!calm) candle.root.rotation.z = Math.sin(t * 1.7) * 0.03;
    const { x, z } = candle.root.position;
    const high = (candle.flame.position.y + 0.15) * candle.root.scale.y;
    // Lights and mist stand a step nearer to the camera, or the water would cut them in two.
    fx.pin(
      last,
      x,
      high + 1.2 * SIN,
      z + 1.2 * COS,
      // A wide pool of light that draws in to the wick.
      5.2 - gone * 3.4,
      this.fire,
      lit ? (0.5 - gone * 0.14) * lick : 0,
    );
    if (!lit && !calm && Math.random() < dt * 14) {
      // The wick smokes on.
      const spec = fx.spec.reset();
      spec.shape = ParticleShape.Smoke;
      spec.life = 1.3;
      spec.size = 0.16;
      spec.grow = 2.4;
      spec.alpha = 0.6;
      spec.cover = 1;
      spec.curl = 0.25;
      spec.curlRate = 4;
      spec.color.copy(this.mist);
      fx.emit(x, high - 0.1, z, 0.08, 0.7, -0.1);
    }

    const { rows } = this.at.grid;
    for (let n = 0; n < MIST; n++) {
      // Along both sides, and along the near shore.
      const side = n % 2 ? 1 : -1;
      const row = Math.floor(n / 2);
      const near = row >= 7;
      const { pads, wide } = this.beside[n % 2]!;
      const out = wide * ((row % 3) / 2);
      const slow = calm ? 0 : Math.sin(t * (0.5 + gone * 0.7) + n * 2.1) * 0.22;
      const far = (1 - gone) * 1.6;
      fx.pin(
        MOST + WILD + 2 + n,
        near ? side * (0.35 + (row - 7) * 0.75) + slow : side * (pads + 0.72 + out + far) + slow,
        1.2 * SIN,
        1.2 * COS +
          (near ? rows / 2 + 0.85 + far : -rows / 2 - 0.3 + (row / 6) * (rows + 0.6) + slow * 0.5),
        2.1 + (n % 3) * 0.35 + wide * 0.3,
        this.mist,
        // Thinner where the rival sits.
        smooth(gone / 0.95) * (side < 0 && this.at.rival.aside ? 0.3 : 0.5),
        ParticleShape.Smoke,
        0.85,
      );
    }
  }

  /** One long breath of wind over the lake, with leaves in it. */
  private gust() {
    const { fx } = this;
    const { cols, rows } = this.at.grid;
    const from = -Math.max(cols / 2 + 1.5, this.width / this.at.scale / 2);
    for (let n = 0; n < 46; n++) {
      const leaf = n % 3 === 0;
      const spec = fx.spec.reset();
      spec.shape = leaf ? ParticleShape.Crumb : ParticleShape.Smoke;
      spec.life = 1 + Math.random() * 0.6;
      spec.size = leaf ? 0.15 : 0.55 + Math.random() * 0.5;
      spec.grow = leaf ? 0 : 1.3;
      spec.alpha = leaf ? 1 : 0.42;
      spec.fadeIn = 0.1;
      spec.cover = leaf ? 1 : 0.8;
      spec.curl = 0.8;
      spec.curlRate = 6;
      spec.delay = Math.random() * 0.55;
      spec.color.copy(leaf ? this.leaf : this.mist);
      fx.emit(
        from - Math.random(),
        0.5 + Math.random() * 0.5,
        (Math.random() - 0.5) * (rows + 1.5),
        8 + Math.random() * 3,
        0,
        (Math.random() - 0.5) * 0.8,
      );
    }
  }

  /** Small lights over the reeds, for company. */
  private glimmer(t: number) {
    const { cols, rows } = this.at.grid;
    const still = this.calm ? 0 : 1;
    for (let n = 0; n < WILD; n++) {
      const side = n % 2 ? 1 : -1;
      const x = side * (cols / 2 + 0.5 + ((n * 0.61) % 1.9)) + Math.sin(t * 0.5 + n) * 0.3 * still;
      const z =
        -rows / 2 - 0.7 + ((n * 0.83) % (rows + 0.9)) + Math.cos(t * 0.4 + n * 2) * 0.2 * still;
      const beat = this.calm ? 0.5 : Math.max(0, Math.sin(t * 1.4 + n * 1.7));
      // The gust blows them away; they come back with the light.
      const blown = this.isOut ? (this.calm ? 9 : Math.max(0, t - this.outAt - 0.15)) : 0;
      const there = Math.max(0, 1 - blown / 1.1) * (1 - this.gone * 0.3);
      this.fx.pin(
        MOST + n,
        x + blown * blown * 5,
        0.7 + blown * 1.2,
        z + Math.sin(n + blown * 9) * blown * 0.5,
        blown > 0 && blown < 1.1 ? 0.34 : 0.22,
        this.wild,
        (blown > 0 ? 1 : beat * 0.85) * there,
      );
    }
  }

  override dispose() {
    super.dispose();
    this.shop.dispose();
    this.kit.dispose();
  }
}
