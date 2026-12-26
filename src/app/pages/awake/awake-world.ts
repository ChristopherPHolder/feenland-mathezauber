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
  Vector3,
} from 'three';
import { aimFarCamera } from '../../shared/three/far-camera';
import { approach, clamp01, easeOutBack, EventCounter, smooth } from '../../shared/three/motion';
import { ParticleShape, ParticleSystem } from '../../shared/three/particles';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { Kit } from '../../shared/three/toy-kit';
import { type AwakeFrame, READS, WAVE } from './awake-frame';
import {
  chimneyAt,
  DISTANCE,
  faceSize,
  floraAt,
  FOUND_SIZE,
  type Layout,
  layoutFor,
  openingOf,
  PITCH,
  readsAt,
  skyAt,
  windowAt,
} from './awake-layout';
import { DARK, INK, LIGHT, LOWER, UPPER, wallOf } from './awake-looks';
import {
  AwakeStamps,
  dawnSky,
  makeBook,
  makeBush,
  makeFaceMoon,
  makeFlora,
  makeHouse,
  makeLand,
  makeMagpie,
  makeMoon,
  makeSun,
  nightSky,
  Z_GLYPH,
} from './awake-models';

export interface AwakeState {
  readonly frame: AwakeFrame;
  readonly timed: boolean;
}

const NEVER = -100;
/** A curtain is drawn in this time. */
const DRAWN = 0.38;
/** The next house comes up out of the hill. */
const RISE = 0.7;
const SWOOP = 1.1;

/**
 * Who Is Still Awake?: a crooked house at night, with somebody at every lit window. A light that is
 * put out draws its curtains; many at once go out like a wave. Flora the bat swoops past the
 * windows with every question, and reads to the one who could not sleep. With the time the sky
 * gets lighter. With calm motion everything keeps still but what the child does.
 */
export class AwakeWorld extends Stage implements StateWorld<AwakeState> {
  private readonly kit = new Kit();
  private readonly stamps = new AwakeStamps(this.kit);
  private readonly fx = new ParticleSystem({ capacity: 240 });
  private readonly night = nightSky();
  private readonly dawnMap = dawnSky();
  private readonly dawnPlane = new Mesh(
    new PlaneGeometry(1, 1),
    new MeshBasicMaterial({
      map: this.dawnMap,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  private readonly hemisphere = new HemisphereLight('#dfe4ff', '#6f7db0', 1.6);
  private readonly land = new Group();
  private readonly home = new Group();
  private readonly bushes: Mesh[] = [];
  private readonly moon = makeMoon(this.kit);
  /** Upright and upside down: yes means yes, or no. */
  private readonly faceMoons = [false, true].map((odd) => makeFaceMoon(this.kit, odd));
  private flip = 0;
  private readonly sun3d = makeSun(this.kit);
  private readonly flora = makeFlora(this.kit);
  private readonly magpie = makeMagpie(this.kit);
  private state?: AwakeState;
  private at: Layout = layoutFor(0, 0, { floors: 3, cols: 4, fixed: false, plates: false });
  private sized = false;
  private shape = '';
  private around0 = '';
  private game = Number.NaN;
  private bornAt = NEVER;
  /** When the curtains of each window are drawn. */
  private outAt: number[] = [];
  private readonly asks = new EventCounter();
  private askAt = NEVER;
  private readonly slips = new EventCounter();
  private slipAt = NEVER;
  private foundAt = NEVER;
  private partyAt = NEVER;
  private magpieLeft: number | null = null;
  private magpieAt = NEVER;
  private dawn = 0;
  private story = 0;
  private readonly fly = new Vector3(0, 0, NEVER);
  private readonly m = new Matrix4();
  private readonly parent = new Matrix4();
  private readonly q = new Quaternion();
  private readonly e = new Euler();
  private readonly v = new Vector3();
  private readonly s = new Vector3();
  private readonly tint = new Color();
  private readonly tone = new Color();

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { background: '#1a1f4d', toneMapping: 'neutral' });
    const { scene, sun, fill, kit, land } = this;
    scene.background = this.night;
    sun.position.set(6, 9, 14);
    fill.intensity = 0.9;
    land.add(makeLand(kit));
    const grass = new Mesh(new PlaneGeometry(170, 64), kit.mat('#3b8062'));
    grass.rotation.x = -Math.PI / 2;
    grass.position.z = 12;
    land.add(grass);
    for (let n = 0; n < 6; n++) {
      const bush = makeBush(kit, n);
      this.bushes.push(bush);
      land.add(bush);
    }
    this.dawnPlane.renderOrder = -2;
    this.dawnPlane.position.z = -34;
    scene.add(this.hemisphere, this.dawnPlane, this.moon, this.sun3d, land, this.home);
    scene.add(...this.faceMoons);
    scene.add(this.flora.root, this.magpie, this.stamps.root, this.fx);
  }

  protected override layout() {
    this.sized = true;
    if (!this.state) return;
    this.shape = '';
    this.sync(this.state);
  }
  setState(state: AwakeState) {
    this.state = state;
    if (this.sized) this.sync(state);
  }

  // ---- Bringing the scene in line with the frame ------------------------------------------------

  private sync(state: AwakeState) {
    const { frame } = state;
    const now = this.elapsed;
    if (frame.game !== this.game) {
      this.game = frame.game;
      this.shape = '';
      this.bornAt = now;
      this.outAt = frame.residents.map(({ id }) => (frame.lit.includes(id) ? Infinity : NEVER));
      this.foundAt = this.partyAt = NEVER;
      this.stamps.clear();
    }
    const shape = `${frame.game} ${state.timed}`;
    if (shape !== this.shape) {
      this.shape = shape;
      this.build(frame, state.timed);
    }
    frame.residents.forEach(({ id }) => {
      if (frame.lit.includes(id) || this.outAt[id] !== Infinity) return;
      const from = frame.origin === null ? null : windowAt(this.at, frame.origin);
      const { x, y } = windowAt(this.at, id);
      const far = from ? Math.hypot(x - from.x, y - from.y) : id * 0.6;
      this.outAt[id] = this.calm ? NEVER : now + far * WAVE * (this.at.tiny ? 1.6 : 2.2);
    });
    if (this.asks.take(frame.asks)) this.askAt = now;
    if (this.slips.take(frame.slips)) this.slipAt = now;
    if (frame.magpie !== this.magpieLeft) {
      this.magpieLeft = frame.magpie;
      this.magpieAt = now;
    }
    if (frame.found !== null && this.foundAt === NEVER) {
      this.foundAt = now;
      if (!this.calm) this.cheer(frame.found);
    }
    if (frame.mood === 'party' && this.partyAt === NEVER) this.partyAt = now;
    if (frame.story !== this.story) {
      this.story = frame.story;
      this.flora.book.clear();
      this.flora.book.add(makeBook(this.kit, frame.story));
    }
  }

  private build(frame: AwakeFrame, timed: boolean) {
    const at = (this.at = layoutFor(this.width, this.height, frame, { timed }));
    aimFarCamera(this.camera, at, { pitch: PITCH, distance: DISTANCE });
    this.around0 = '';
    this.home.clear();
    this.home.add(makeHouse(this.kit, at, wallOf(frame.game)));
    this.land.position.y = at.ground;
    this.stamps.clear();
  }

  // ---- Every frame ----------------------------------------------------------------------------------

  protected update(dt: number, t: number) {
    const { state, stamps, calm } = this;
    if (!state) return;
    const { frame } = state;
    this.edges();
    this.light(frame, dt, t);
    // A new house comes up out of the hill.
    const born = calm ? 1 : easeOutBack(clamp01((t - this.bornAt) / RISE));
    const down = (1 - born) * -(this.at.ridge - this.at.ground + 1);
    this.home.position.y = down;
    this.parent.makeTranslation(0, down, 0);
    stamps.begin();
    this.sky(t);
    for (const resident of frame.residents) this.window(frame, resident.id, t);
    this.bat(frame, dt, t);
    this.bird(frame, down, t);
    this.oddMoon(frame, down, dt, t);
    stamps.end();
    this.fx.update(dt);
  }

  private place(x: number, y: number, z: number, sx: number, sy = sx, sz = sx, turn = 0) {
    this.q.setFromEuler(this.e.set(0, 0, turn));
    return this.m.compose(this.v.set(x, y, z), this.q, this.s.set(sx, sy, sz));
  }

  private window(frame: AwakeFrame, id: number, t: number) {
    const { at, stamps, parent, calm, tint } = this;
    const { plates, cut, slip, found, mood } = frame;
    const who = frame.residents[id]!;
    const opening = openingOf(at, plates);
    const { x: middle, y: floor } = windowAt(at, id);
    const refuses = slip === id && !calm && t - this.slipAt < 0.5;
    const x = middle + (refuses ? Math.sin((t - this.slipAt) * 42) * 0.035 : 0);
    const y = floor + opening.y;
    const shut = calm
      ? this.outAt[id] === Infinity
        ? 0
        : 1
      : clamp01((t - this.outAt[id]!) / DRAWN);
    const { wide, high } = opening;

    // The light, and the darkness that takes its place.
    tint.set(cut === null ? LIGHT : who.n > cut ? UPPER : LOWER);
    if (!calm && shut === 0) tint.multiplyScalar(0.97 + 0.03 * Math.sin(t * 2.2 + id * 1.9));
    tint.lerp(this.tone.set(DARK), smooth(shut));
    stamps.panes.put(parent, this.place(x, y, 0.012, wide, high, 1), tint);
    stamps.frames(wide, high, opening.plate).put(parent, this.place(x, y, 0, 1));
    if (found === id) {
      const pulse = calm ? 0.1 : 0.1 + Math.sin(t * 5) * 0.03;
      stamps.glows.put(
        parent,
        this.place(x, y, 0.006, wide + pulse + 0.14, high + pulse + 0.14, 1),
      );
    }
    if (shut > 0 && !at.tiny) {
      const drawn = smooth(shut);
      const half = (wide / 2) * (0.12 + 0.88 * drawn);
      stamps.curtains.put(parent, this.place(x - wide / 2, y, 0.05, half, high * 0.8, 1));
      stamps.curtains.put(parent, this.place(x + wide / 2, y, 0.05, -half, high * 0.8, 1));
    }

    const size = faceSize(opening);
    if (!at.tiny && shut < 1) {
      // They sway a little, each in its own time; whoever is wanted hops.
      const phase = id * 1.7;
      const hop = found === id && !calm && mood === 'found' ? Math.abs(Math.sin(t * 5)) * 0.05 : 0;
      const yawn = calm ? 0 : Math.sin(t * 1.3 + phase) * 0.012;
      const sink = smooth(shut) * 0.45;
      const turn = refuses
        ? Math.sin((t - this.slipAt) * 30) * 0.13
        : calm
          ? 0
          : Math.sin(t * 0.8 + phase) * 0.035;
      // They duck behind the sill.
      const tall = size * (1 - sink);
      this.place(
        x,
        y - high / 2 + 0.5 * tall + (hop + yawn) * size,
        0.09,
        size,
        tall,
        size * 0.55,
        turn,
      );
      stamps.face(who).put(parent, this.m);
    } else if (at.tiny && found === id) {
      const came = calm ? 1 : easeOutBack(clamp01((t - this.foundAt) / 0.5));
      const big = FOUND_SIZE * Math.max(0.01, came);
      stamps.face(who).put(parent, this.place(x, y + big * 0.1, 1.2, big, big, big * 0.55));
    }

    if (at.tiny || plates) {
      const low = -high / 2 - 0.05 - opening.plate / 2;
      const digits = [...String(who.n)].map(Number);
      const tall = at.tiny
        ? Math.min(high * 0.86, 0.92 / (digits.length > 2 ? 1.62 : 1.2))
        : opening.plate * 1.06 * Math.min(1, 2.35 / digits.length);
      if (at.tiny) tint.set(shut < 0.5 ? INK : '#aab0e0');
      else tint.set(shut < 0.5 ? INK : '#6a6f9a');
      const apart = tall * 0.53;
      digits.forEach((digit, n) => {
        const dx = (n - (digits.length - 1) / 2) * apart;
        stamps.glyphs[digit]!.put(
          parent,
          this.place(x + dx, at.tiny ? y : y + low, 0.06, tall, tall, 1),
          tint,
        );
      });
    }

    // Whoever sleeps breathes a z now and then.
    if (calm || shut < 1 || id % (at.tiny ? 9 : 2)) return;
    const since = (t * 0.42 + id * 0.37) % 1;
    if (mood === 'play' && t - this.outAt[id]! > 5) return;
    const small = 0.16 + since * 0.2;
    this.tint.set('#e3e6ff').multiplyScalar(1);
    stamps.glyphs[Z_GLYPH]!.put(
      parent,
      this.place(
        x + wide * 0.3 + Math.sin(since * 6) * 0.05,
        y + high * 0.35 + since * 0.5,
        0.4,
        small * Math.sin(Math.PI * since) * 1.6,
      ),
      this.tint,
    );
  }

  /** The night gets lighter with the time; when the sun is up, it stays a little. */
  private light({ dawn, mood }: AwakeFrame, dt: number, t: number) {
    const target = mood === 'party' ? 0 : (dawn ?? 0);
    this.dawn = this.calm ? target : approach(this.dawn, target, 2, dt);
    const now = this.dawn;
    const glow = now * now;
    (this.dawnPlane.material as MeshBasicMaterial).opacity = Math.min(1, glow * 1.05);
    this.dawnPlane.visible = glow > 0.01;
    this.hemisphere.intensity = 1.6 + glow * 0.5;
    this.sun.color.set('#dfe4ff').lerp(this.tone.set('#ffe2b0'), glow);
    this.sun.intensity = 1.6 + glow * 0.4;
    const { moon, sun } = skyAt(this.at, now);
    const far = (DISTANCE + 24) / DISTANCE;
    const size = Math.min(1, 1 / Math.max(0.6, this.at.scale / 90));
    this.moon.position.set(moon.x * far, moon.y * far, -24);
    this.moon.scale.setScalar(1.15 * size);
    this.sun3d.position.set(sun.x * far, sun.y * far, -24);
    this.sun3d.scale.setScalar(1.05 * size);
    this.sun3d.rotation.z = this.calm ? 0 : t * 0.05;
    this.sun3d.visible = dawn !== null;
  }
  private sky(t: number) {
    const { at, calm, stamps } = this;
    const fade = 1 - this.dawn;
    if (fade < 0.1) return;
    const wide = (this.width / at.scale) * 1.9;
    const high = (at.cy / at.scale) * 1.9;
    this.parent.identity();
    for (let n = 0; n < 70; n++) {
      const twinkle = calm ? 1 : 0.75 + 0.25 * Math.sin(t * (1 + (n % 4) * 0.4) + n);
      const size = (0.035 + (n % 5 === 0 ? 0.035 : 0)) * twinkle * fade;
      const x = (((n * 0.618) % 1) - 0.5) * wide;
      stamps.stars.put(this.parent, this.place(x, ((n * 0.377 + 0.1) % 1) * high, -30, size));
    }
    this.parent.makeTranslation(0, this.home.position.y, 0);
  }

  /** Flora waits by the roof, swoops past the windows with a question, and reads at the end. */
  private bat({ found, mood }: AwakeFrame, dt: number, t: number) {
    const { flora, at, calm, fly } = this;
    const home = floraAt(at);
    const big = at.tiny ? 2 : 1.12;
    let [x, y, z, size] = [home.x, home.y, 0.7, big];
    let flap = 5;
    const asked = t - this.askAt;
    if (mood === 'found' && found !== null) {
      const reads = readsAt(at, found);
      x = reads.x + (at.tiny ? reads.side * 0.9 : 0);
      [y, z] = [reads.y + (at.tiny ? 0.2 : 0), 1.3];
      flap = 3;
    } else if (mood === 'party') {
      [x, y, z, size] = [0, at.top * 0.35, 2, Math.min(at.cols * 0.75, big * 2)];
      flap = 2.5;
    } else if (asked < SWOOP && !calm) {
      // Past the front of the house and back.
      const way = asked / SWOOP;
      x = home.x + Math.sin(way * Math.PI) * at.cols * 0.8;
      y = home.y - Math.sin(way * Math.PI) * (at.ridge - at.ground) * 0.45;
      z = 1.4;
      flap = 13;
    }
    if (!calm) y += Math.sin(t * 2.1) * 0.05;
    if (fly.z === NEVER || calm) fly.set(x, y, z);
    const before = fly.x;
    const rate = asked < SWOOP ? 9 : 3.5;
    fly.set(
      approach(fly.x, x, rate, dt),
      approach(fly.y, y, rate, dt),
      approach(fly.z, z, rate, dt),
    );
    const speed = (fly.x - before) / Math.max(dt, 1e-3);
    flora.root.position.copy(fly);
    const now = flora.root.scale.x;
    flora.root.scale.setScalar(calm ? size : approach(now, size, 4, dt));
    flora.root.rotation.z = calm ? 0 : Math.max(-0.4, Math.min(0.4, -speed * 0.06));
    flora.wings.forEach((wing, n) => {
      const beat = calm ? 0.2 : Math.sin(t * flap) * 0.55;
      wing.rotation.set(0, (n ? 1 : -1) * (0.15 + beat * 0.6), (n ? 1 : -1) * beat * 0.5);
    });
    const reads = mood !== 'play';
    flora.book.visible = reads;
    const opened = calm ? 1 : easeOutBack(clamp01((t - this.foundAt - 0.4) / 0.4));
    flora.book.scale.setScalar(Math.max(0.01, opened) * 1.25);
    // Stars rise from the story.
    if (!reads || calm || mood !== 'found') return;
    const story = t - this.foundAt;
    if (story < 0.9 || story > READS || Math.floor(t * 9) === Math.floor((t - dt) * 9)) return;
    this.sparkle(fly.x, fly.y - 0.1, '#ffe680', 1);
  }

  /** Before the chimney hangs a moon that stands on its head whenever yes means no. */
  private oddMoon({ upsideDown }: AwakeFrame, down: number, dt: number, t: number) {
    const odd = upsideDown !== null;
    this.moon.visible = !odd;
    const target = upsideDown ? 1 : 0;
    this.flip = this.calm ? target : approach(this.flip, target, 7, dt);
    const { x, y } = chimneyAt(this.at);
    this.faceMoons.forEach((moon, n) => {
      moon.visible = odd && this.flip > 0.5 === !!n;
      moon.position.set(x, y + 0.04 + down, 0.55);
      moon.rotation.z = this.flip * Math.PI + (this.calm ? 0 : Math.sin(t * 1.3) * 0.06);
      moon.scale.setScalar(0.36);
    });
    this.hemisphere.color.set('#dfe4ff').lerp(this.tone.set('#ff9fd8'), odd ? this.flip : 0);
  }

  private bird({ magpie }: AwakeFrame, down: number, t: number) {
    const bird = this.magpie;
    bird.visible = magpie !== null;
    if (!bird.visible) return;
    const { x, y } = chimneyAt(this.at);
    const since = t - this.magpieAt;
    const hop = !this.calm && since < 0.7 ? Math.abs(Math.sin(since * 9)) * 0.14 : 0;
    const nod = this.calm ? 0 : Math.sin(t * 1.4) * 0.05;
    bird.position.set(x + 0.02, y + 0.38 + hop + down, -0.5);
    bird.rotation.z = nod;
    bird.scale.setScalar(this.at.tiny ? 1.4 : 0.92);
  }

  /** What stands at the edges of the picture follows its size. */
  private edges() {
    const { at, dawnPlane, bushes } = this;
    const { left, right, top, bottom } = this.around;
    const key = `${top} ${right} ${bottom} ${left} ${this.width} ${this.height} ${at.count}`;
    if (key === this.around0) return;
    this.around0 = key;
    const near = 1 / at.scale;
    const far = (DISTANCE + 34) / DISTANCE;
    const wide = (this.width + left + right) * near * far;
    const high = (at.cy + top) * near * far;
    // From behind the hills to the upper edge of the picture.
    const low = at.ground * far - 1;
    dawnPlane.scale.set(wide * 1.1, high - low + 6, 1);
    dawnPlane.position.y = (high + low) / 2 + 2;
    const half = at.cols / 2 + 0.6;
    const edge = (this.width / 2) * near;
    bushes.forEach((bush, n) => {
      const side = n % 2 ? 1 : -1;
      const step = Math.floor(n / 2);
      const size = (at.tiny ? 1.7 : 1) * (1 - step * 0.12);
      const x = half + 0.1 + (step * Math.max(1.1, edge - half + left * near)) / 2.4;
      bush.position.set(side * x, 0, 0.35 - step * 0.9);
      bush.scale.setScalar(size);
    });
  }

  // ---- Sparkles --------------------------------------------------------------------------------------------

  private cheer(id: number) {
    const { x, y } = windowAt(this.at, id);
    this.sparkle(x, y, '#ffe680', 14, this.at.tiny ? 2 : 1.3);
  }
  private sparkle(x: number, y: number, color: string, count: number, speed = 0.7) {
    const spec = this.fx.spec.reset();
    spec.shape = ParticleShape.Sparkle;
    spec.life = 1;
    spec.size = this.at.tiny ? 0.5 : 0.26;
    spec.alpha = 1;
    spec.cover = 0.3;
    for (let n = 0; n < count; n++) {
      const a = count === 1 ? Math.PI / 2 + Math.sin(this.elapsed * 7) : (n / count) * Math.PI * 2;
      spec.color.set(n % 2 ? '#fff6c8' : color);
      this.fx.emit(x, y, 1.9, Math.cos(a) * speed, Math.sin(a) * speed + 0.3, 0.2);
    }
  }

  override dispose() {
    super.dispose();
    this.stamps.dispose();
    this.dawnPlane.geometry.dispose();
    (this.dawnPlane.material as MeshBasicMaterial).dispose();
    this.dawnMap.dispose();
    this.night.dispose();
    this.kit.dispose();
  }
}
