import {
  AdditiveBlending,
  type BufferGeometry,
  Color,
  Float32BufferAttribute,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  RingGeometry,
  Vector3,
} from 'three';
import { aimFarCamera } from '../../shared/three/far-camera';
import { clamp01, easeOutBack, EventCounter, smooth } from '../../shared/three/motion';
import { ParticleShape, ParticleSystem } from '../../shared/three/particles';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { Kit } from '../../shared/three/toy-kit';
import type { BallFrame } from './ball-frame';
import {
  ballLayout,
  type BallLayout,
  dancing,
  DANCING,
  flight,
  FLY,
  MOON,
  SITTING,
  type Spot,
} from './ball-layout';
import { HEDGE, LAMP, LIGHT, MOONLIGHT, SKY, WING } from './ball-looks';
import { ButterflyModel, made, makeMoon, NoxModel } from './ball-models';
import {
  cloudBits,
  flowerBits,
  hedgeBits,
  lampBits,
  leavesBits,
  spotBits,
  starBits,
} from './ball-things';
import { keyOf, type Wing } from './ball-wings';

export interface BallState {
  readonly frame: BallFrame;
  readonly timed: boolean;
}
const DEG = Math.PI / 180;
const PITCH = 0.08;
const DISTANCE = 60;
const NEVER = Number.NEGATIVE_INFINITY;
/** The flowers, and who sits on them and dances over them. */
const Z = {
  sky: -7,
  stars: -6.5,
  moon: -4,
  cloud: -2.4,
  hedge: -1,
  flower: 0,
  sit: 0.24,
  fly: 1.1,
};
/** A cloud comes over the moon, stays, and goes on. */
const COVERED = 1.6;
const STARS = { wide: 34, high: 12 } as const;

interface Guest {
  readonly wing: Wing;
  readonly model: ButterflyModel;
  /** Which place on the floor it has; -1 is on its flower. */
  k: number;
  from: Spot;
  to: Spot;
  /** When it sets out. */
  at: number;
}
/** Light that is brightest in the middle and softly runs out to nothing. */
function haloOf(kit: Kit): BufferGeometry {
  return kit.shape('halo', () => {
    const disc = new RingGeometry(0.001, 1, 48, 12);
    const at = disc.getAttribute('position');
    const light = Array.from({ length: at.count }, (_, n) => {
      const left = 1 - Math.min(1, Math.hypot(at.getX(n), at.getY(n)));
      // The picture is mixed as we see it, the colours are given as light.
      return left ** 3.3;
    });
    disc.setAttribute(
      'color',
      new Float32BufferAttribute(
        light.flatMap((one) => [one, one, one]),
        3,
      ),
    );
    return disc;
  });
}

/**
 * The Butterfly Ball: a garden of moonflowers at night under a big moon. Three butterflies that go
 * together dance in front of it, and for every dance a lantern lights up.
 */
export class BallWorld extends Stage implements StateWorld<BallState> {
  private readonly kit = new Kit();
  /** From the middle of the dance floor; one unit a cell, and up is up. */
  private readonly night = new Group();
  private readonly light = new MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  private readonly sky: Mesh;
  private readonly stars: Mesh;
  private readonly halo: Mesh;
  private readonly moon: Mesh;
  private readonly cloud: Mesh;
  private readonly hedge = new Group();
  /** Flowers, lanterns and rings of this layout. */
  private readonly garden = new Group();
  private readonly guests = new Map<string, Guest>();
  private readonly nox: NoxModel;
  private readonly noxHalo: Mesh;
  private readonly spray = new ParticleSystem({ capacity: 260 });
  private flowers: Mesh[] = [];
  private glows: Mesh[] = [];
  private rings: Mesh[] = [];
  private lamps: { off: Mesh; me: Mesh; nox: Mesh; halo: Mesh; lit: number }[] = [];
  private readonly materials: Readonly<
    Record<'help' | 'cursor' | 'moon' | 'me' | 'nox', MeshBasicMaterial>
  >;
  private state?: BallState;
  private at?: BallLayout;
  private needs = '';
  private sized = false;
  private game = Number.NaN;
  private dance: number | null = null;
  private danceAt = NEVER;
  private readonly clouds = new EventCounter();
  private cloudAt = NEVER;
  private partyAt = NEVER;
  private nextFly = 0;

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { background: SKY.high, toneMapping: 'neutral', shadows: true });
    const { scene, sun, fill, kit, night } = this;
    sun.position.set(-5, 10, 15);
    sun.intensity = 2;
    sun.color.set('#fdf6ff');
    fill.intensity = 0.7;
    Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 40 });
    sun.shadow.bias = -0.002;
    const shine = (color: string, opacity: number) =>
      new MeshBasicMaterial({
        color,
        vertexColors: true,
        transparent: true,
        opacity,
        blending: AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      });
    const flat = (color: string, opacity: number) =>
      new MeshBasicMaterial({
        color,
        transparent: true,
        opacity,
        depthWrite: false,
        toneMapped: false,
      });
    this.materials = {
      help: flat(LIGHT.help, 0.9),
      cursor: flat(LIGHT.cursor, 0.5),
      moon: shine(MOONLIGHT.glow, 0.75),
      me: shine(LAMP.me, 0.8),
      nox: shine(LAMP.nox, 0.8),
    };
    const own = (key: string, bits: Parameters<typeof made>[2]) => {
      const mesh = made(kit, key, bits);
      mesh.material = this.light;
      return mesh;
    };
    this.sky = new Mesh(
      kit.shape('sky', () => {
        const sheet = new PlaneGeometry(1, 1);
        const [low, high] = [new Color(SKY.low), new Color(SKY.high)];
        sheet.setAttribute(
          'color',
          // The upper two corners come first.
          new Float32BufferAttribute(
            [high, high, low, low].flatMap(({ r, g, b }) => [r, g, b]),
            3,
          ),
        );
        return sheet;
      }),
      this.light,
    );
    this.stars = own('stars', () => starBits(STARS.wide, STARS.high));
    this.halo = new Mesh(haloOf(kit), this.materials.moon);
    this.halo.scale.setScalar(MOON * 2.6);
    this.moon = makeMoon(kit);
    this.moon.material = this.light;
    this.moon.scale.set(MOON, MOON, 1);
    this.cloud = made(kit, 'cloud', () => cloudBits);
    this.halo.position.z = Z.moon - 0.3;
    this.moon.position.z = Z.moon;
    this.nox = new NoxModel(kit);
    this.noxHalo = new Mesh(haloOf(kit), this.materials.nox);
    night.add(this.sky, this.stars, this.halo, this.moon, this.cloud, this.hedge, this.garden);
    night.add(this.nox.root, this.noxHalo, this.spray);
    scene.add(new HemisphereLight('#e9e6ff', '#8b86c9', 1.9), night);
  }

  protected override layout() {
    this.sized = true;
    if (!this.state) return;
    this.frameUp(this.state);
    this.sync(this.state.frame);
  }
  setState(state: BallState) {
    const before = this.state;
    this.state = state;
    if (!this.sized) return;
    const { frame, timed } = state;
    if (!before || this.needs !== needsOf(state)) this.frameUp({ frame, timed });
    this.sync(frame);
  }

  // ---- Building -------------------------------------------------------------------------------------------

  private frameUp(state: BallState) {
    const { width, height, kit, garden, hedge } = this;
    const { frame, timed } = state;
    this.needs = needsOf(state);
    const at = (this.at = ballLayout(width, height, {
      places: frame.field.length,
      want: frame.want,
      rival: frame.nox !== null,
      timed,
    }));
    aimFarCamera(
      this.camera,
      { width, height, scale: at.cell, cx: at.cx, cy: at.cy },
      { pitch: PITCH, distance: DISTANCE },
    );
    // The night goes on beyond the scene, behind the header and the desk.
    const { left, right, top, bottom } = this.around;
    const wide = (width + left + right + 240) / at.cell;
    const middle = (width + right - left) / 2 / at.cell - at.cx / at.cell;
    const up = (at.cy + top) / at.cell + 2;
    const down = (height + bottom - at.cy) / at.cell + 2;
    this.sky.position.set(middle, (up - at.hedge) / 2, Z.sky);
    this.sky.scale.set(wide * 1.3, up + at.hedge + 1.5, 1);
    this.stars.position.set(middle, -at.hedge, Z.stars);
    this.stars.scale.setScalar(Math.max(1, wide / STARS.wide));
    hedge.clear();
    const wall = new Mesh(
      kit.shape('sheet', () => new PlaneGeometry(1, 1)),
      kit.mat(HEDGE.back),
    );
    wall.receiveShadow = true;
    wall.position.set(middle, -at.hedge - 0.1 - down / 2, Z.hedge + 0.12);
    wall.scale.set(wide, down, 1);
    hedge.add(wall);
    const from = Math.floor((middle - wide / 2) / 4);
    for (let n = 0; n <= Math.ceil(wide / 4) + 1; n++) {
      const x = (from + n) * 4;
      const top = made(kit, 'hedge', () => hedgeBits);
      top.position.set(x, -at.hedge, Z.hedge);
      hedge.add(top);
      for (let row = 0; row * 3.6 < down; row++) {
        const leaves = made(kit, 'leaves', () => leavesBits);
        leaves.receiveShadow = true;
        leaves.position.set(x + (row % 2) * 1.3, -at.hedge - row * 3.6, Z.hedge + 0.13);
        hedge.add(leaves);
      }
    }

    garden.clear();
    const { help } = this.materials;
    this.flowers = at.places.map(({ x, y }, n) => {
      const flower = made(kit, 'flower', () => flowerBits, true);
      flower.position.set(x, -y, Z.flower);
      flower.rotation.z = n * 0.7;
      garden.add(flower);
      return flower;
    });
    this.glows = at.places.map(({ x, y }) => {
      const glow = new Mesh(kit.disc, help);
      glow.position.set(x, -y, Z.flower - 0.1);
      garden.add(glow);
      return glow;
    });
    this.rings = at.floor.map(({ x, y }) => {
      const ring = made(kit, 'spot', () => spotBits);
      ring.position.set(x, -y, Z.moon + 0.4);
      // Seen from far away it still has to be round the place on the floor.
      garden.add(ring);
      return ring;
    });
    this.lamps = at.lamps.map(({ x, y }) => {
      const [off, me, nox] = (['off', 'me', 'nox'] as const).map((who) => {
        const lamp = made(kit, `lamp ${who}`, () => lampBits(LAMP[who]));
        if (who !== 'off') lamp.material = this.light;
        lamp.position.set(x, -y, Z.moon + 1.4);
        garden.add(lamp);
        return lamp;
      }) as [Mesh, Mesh, Mesh];
      const halo = new Mesh(haloOf(kit), this.materials.me);
      halo.position.set(x, -y, Z.moon + 1.3);
      garden.add(halo);
      return { off, me, nox, halo, lit: NEVER };
    });
    if (at.lamps.length) {
      const [first, last] = [at.lamps[0]!, at.lamps.at(-1)!];
      const points = [
        { x: first.x - 0.6, y: first.y - 0.12 },
        ...at.lamps,
        { x: last.x + 0.6, y: last.y - 0.12 },
      ].map(({ x, y }) => new Vector3(x, -y + 0.2, Z.moon + 1.38));
      points.slice(1).forEach((point, n) => {
        garden.add(kit.rod(kit.mat(LAMP.string), points[n]!, point, 0.012));
      });
    }
    // Whoever is here already is at once where it belongs now.
    for (const guest of this.guests.values()) guest.at = NEVER;
    this.nox.root.visible = this.noxHalo.visible = frame.nox !== null;
    this.nox.root.position.set(at.nox.x, -at.nox.y, 0.3);
    this.noxHalo.position.set(at.nox.x, -at.nox.y, -0.4);
  }

  private sync(frame: BallFrame) {
    const { at, guests } = this;
    if (!at) return;
    const now = this.elapsed;
    const fresh = frame.game !== this.game;
    if (fresh) {
      this.game = frame.game;
      for (const guest of guests.values()) guest.model.root.removeFromParent();
      guests.clear();
    }
    if (frame.dance !== this.dance) {
      this.dance = frame.dance;
      if (frame.dance !== null) this.danceAt = now;
    }
    if (this.clouds.take(frame.clouds)) this.cloudAt = now;
    if (frame.mood !== 'party') this.partyAt = NEVER;
    else if (this.partyAt === NEVER) this.partyAt = now;

    const here = new Set<string>();
    const place = (key: string, wing: Wing, to: Spot, k: number, late: number) => {
      here.add(key);
      const there = guests.get(key);
      if (there) {
        if (there.to.x !== to.x || there.to.y !== to.y) {
          // From wherever it is now.
          const { x, y } = there.model.root.position;
          there.from = there.at === NEVER ? there.to : { x, y: -y };
          there.to = to;
          there.at = there.at === NEVER && fresh ? NEVER : now;
        }
        there.k = k;
        return;
      }
      const model = new ButterflyModel(this.kit, wing);
      const side = to.x < 0 ? -1 : 1;
      const from = { x: to.x + side * 4.5, y: to.y - 3.5 };
      guests.set(key, { wing, model, k, from, to, at: now + late });
      model.root.position.set(from.x, -from.y, Z.fly);
      this.night.add(model.root);
    };
    frame.pair.forEach((wing, n) => place(`pair ${n}`, wing, at.floor[n]!, n, n * 0.12));
    frame.field.forEach((wing, n) => {
      if (!wing) return;
      const k = frame.picked.indexOf(n);
      const floor = frame.pair.length + k;
      place(
        keyOf(wing),
        wing,
        k < 0 ? at.places[n]! : at.floor[floor]!,
        k < 0 ? -1 : floor,
        n * 0.05,
      );
    });
    for (const [key, { model }] of guests)
      if (!here.has(key)) {
        model.root.removeFromParent();
        guests.delete(key);
      }

    this.lamps.forEach((lamp, n) => {
      const who = frame.found[n];
      lamp.off.visible = !who;
      lamp.me.visible = who === 'me';
      lamp.nox.visible = who === 'nox';
      lamp.halo.visible = !!who;
      lamp.halo.material = this.materials[who ?? 'me'];
      if (who && lamp.lit === NEVER) {
        lamp.lit = now;
        if (!fresh) this.sparkle(at.lamps[n]!, LAMP[who], 8);
      } else if (!who) lamp.lit = NEVER;
    });
    const taken = frame.pair.length + frame.picked.length;
    this.rings.forEach((ring, n) => (ring.visible = n >= taken));
    const lit = new Set(frame.mood === 'play' && frame.dance === null ? frame.help?.places : []);
    this.glows.forEach((glow, n) => {
      glow.visible = lit.has(n) || frame.cursor === n;
      glow.material = lit.has(n) ? this.materials.help : this.materials.cursor;
    });
    this.nox.dozes(frame.nox === 'dozes');
  }

  // ---- Every frame ----------------------------------------------------------------------------------------

  protected update(dt: number, t: number) {
    const { state, at } = this;
    if (!state || !at) return;
    const { frame } = state;
    for (const [key, guest] of this.guests) this.flutter(key, guest, frame, dt, t);
    this.flowerbed(frame, t);
    this.weather(frame, at, t);
    this.owl(frame, at, t);
    this.lights(at, t);
    this.spray.update(dt);
  }

  private flutter(key: string, guest: Guest, frame: BallFrame, dt: number, t: number) {
    const { calm } = this;
    const { model, k } = guest;
    const { root } = model;
    const seed = key.charCodeAt(0) * 1.7 + key.charCodeAt(key.length - 1) * 2.3 + key.charCodeAt(1);
    const share = calm ? 1 : clamp01((t - guest.at) / FLY);
    const onFloor = k >= 0;
    if (frame.dance !== null && onFloor && !calm) {
      const time = t - this.danceAt;
      if (time > 0) {
        const { x, y, lean } = dancing(k, time);
        root.position.set(x, -y, Z.fly + 0.2);
        root.rotation.z = -lean * DEG;
        root.scale.setScalar(DANCING);
        model.flap(0.3 + Math.sin(t * 17 + k) * 0.55);
        if (Math.random() < dt * 14) this.dust(x, y, WING[guest.wing[0]].main);
        return;
      }
    }
    const { x, y } = flight(guest.from, guest.to, share);
    const flies = share < 1;
    const goal = onFloor ? DANCING : SITTING;
    const size = root.scale.x + (goal - root.scale.x) * (calm ? 1 : Math.min(1, dt * 9));
    root.scale.setScalar(size);
    const party = frame.mood === 'party' && !calm;
    const bob = calm ? 0 : Math.sin(t * (onFloor ? 3 : 1.3) + seed) * (onFloor ? 0.035 : 0.01);
    const hop = party ? Math.abs(Math.sin((t - this.partyAt) * 5 + seed)) * 0.25 : 0;
    root.position.set(x, -y + bob + hop, onFloor || flies ? Z.fly : Z.sit);
    root.rotation.z = flies
      ? (guest.from.x - guest.to.x) * 0.12 * Math.sin(share * Math.PI)
      : calm
        ? 0
        : Math.sin(t * 0.9 + seed) * (frame.mood === 'sad' && onFloor ? 0.14 : 0.03);
    // On a flower the wings stay open, so that what is on them can be seen.
    if (calm) model.flap(0.12);
    else if (flies || party) model.flap(0.35 + Math.sin(t * 24 + seed) * 0.6);
    else if (onFloor) model.flap(0.2 + Math.sin(t * 7 + seed) * 0.22);
    else {
      const beat = (t * 0.32 + seed) % 1;
      model.flap(0.1 + (beat < 0.12 ? Math.sin((beat / 0.12) * Math.PI) * 0.55 : 0));
    }
  }
  private flowerbed(frame: BallFrame, t: number) {
    const { calm } = this;
    this.flowers.forEach((flower, n) => {
      flower.rotation.z = n * 0.7 + (calm ? 0 : Math.sin(t * 0.8 + n) * 0.05);
      // An empty flower closes a little.
      flower.scale.setScalar(frame.field[n] && !frame.picked.includes(n) ? 1 : 0.82);
    });
    this.glows.forEach((glow) =>
      glow.scale.setScalar(calm ? 0.54 : 0.54 + Math.sin(t * 5) * 0.025),
    );
    this.rings.forEach((ring) => {
      ring.rotation.z = calm ? 0 : t * 0.35;
    });
    this.materials.help.opacity = calm ? 0.9 : 0.78 + Math.sin(t * 5) * 0.2;
  }

  /** The cloud comes nearer while the clock runs. When it is there it covers the moon. */
  private weather({ near, mood }: BallFrame, at: BallLayout, t: number) {
    const { calm, cloud, sun } = this;
    const since = t - this.cloudAt;
    const left = -at.cx / at.cell - 2.6;
    const start = Math.max(-6.5, left);
    let covered = 0;
    if (since < COVERED && !calm) {
      const s = since / COVERED;
      covered = Math.sin(s * Math.PI);
      cloud.position.x = -1.1 + smooth(s) * 1.1 + Math.max(0, s - 0.6) * 14;
      cloud.visible = true;
    } else {
      const share = near === null || mood === 'party' ? 0 : near;
      cloud.visible = near !== null && mood !== 'party';
      cloud.position.x = start + (-1.9 - start) * share;
      covered = smooth((share - 0.7) / 0.3) * 0.3;
    }
    cloud.position.y = 0.15 + (calm ? 0 : Math.sin(t * 0.7) * 0.06);
    cloud.position.z = Z.cloud;
    cloud.scale.setScalar(since < COVERED ? 1.5 : 1.05);
    sun.intensity = 2 - covered * 1.5;
    this.fill.intensity = 0.7 - covered * 0.4;
    this.materials.moon.opacity =
      (0.75 + (calm ? 0 : Math.sin(t * 0.9) * 0.06)) * (1 - covered * 0.7);
    this.moon.position.y = 0;
    this.stars.position.x += calm ? 0 : Math.sin(t * 0.05) * 0.0002;
  }

  private owl({ nox: mood }: BallFrame, at: BallLayout, t: number) {
    if (!mood) return;
    const { calm, nox } = this;
    const busy = mood === 'looks' || mood === 'calls';
    const { root } = nox;
    const y = calm ? 0 : Math.sin(t * (busy ? 6 : 1.8)) * (busy ? 0.07 : 0.03);
    root.position.set(at.nox.x, -at.nox.y + y, 0.3);
    // While it looks around it turns from side to side.
    root.rotation.y = mood === 'looks' && !calm ? Math.sin(t * 3.2) * 0.5 : 0;
    root.rotation.z = mood === 'dozes' && !calm ? Math.sin(t * 1.2) * 0.12 : 0;
    root.scale.setScalar(0.82 * (mood === 'calls' ? 1.12 : 1));
    nox.flap(calm ? 0.1 : busy ? 0.25 + Math.sin(t * 15) * 0.4 : 0.12 + Math.sin(t * 1.8) * 0.1);
    this.noxHalo.scale.setScalar(busy ? 1.05 : 0.6);
    this.noxHalo.position.y = -at.nox.y;
  }

  private lights(at: BallLayout, t: number) {
    const { calm } = this;
    this.lamps.forEach(({ off, me, nox, halo, lit }, n) => {
      const swing = calm ? 0 : Math.sin(t * 1.3 + n * 0.8) * 0.07;
      const size = lit === NEVER || calm ? 1 : easeOutBack(clamp01((t - lit) / 0.45));
      for (const one of [off, me, nox]) {
        one.rotation.z = swing;
        one.scale.setScalar(1.15);
      }
      halo.scale.setScalar(
        Math.max(0.001, size * (calm ? 0.42 : 0.42 + Math.sin(t * 3 + n) * 0.03)),
      );
    });
    if (calm || t < this.nextFly) return;
    // Fireflies over the hedge.
    this.nextFly = t + 0.42;
    const wide = this.width / at.cell;
    const spec = this.spray.spec.reset();
    spec.life = 4.5;
    spec.size = 0.13;
    spec.fadeIn = 1;
    spec.hold = 0.5;
    spec.twinkle = 0.4;
    spec.curl = 0.35;
    spec.curlRate = 0.4;
    spec.color.set('#ffe9a0');
    const x = -at.cx / at.cell + Math.random() * wide;
    this.spray.emit(
      x,
      -at.hedge - Math.random() * 2.6 + 0.5,
      0.1,
      (Math.random() - 0.5) * 0.3,
      0.12,
      0,
    );
    if (this.partyAt === NEVER) return;
    this.sparkle({ x: (Math.random() - 0.5) * 3, y: -0.6 + Math.random() * 0.8 }, LAMP.me, 12);
  }
  private sparkle({ x, y }: Spot, color: string, count: number) {
    if (this.calm) return;
    const spec = this.spray.spec.reset();
    spec.shape = ParticleShape.Sparkle;
    spec.life = 0.9;
    spec.size = 0.2;
    spec.drag = 1.6;
    spec.color.set(color);
    for (let n = 0; n < count; n++) {
      const a = (n / count) * Math.PI * 2;
      this.spray.emit(x, -y, Z.fly, Math.cos(a) * 1.7, Math.sin(a) * 1.7, 0);
    }
  }
  /** What falls off their wings while they dance. */
  private dust(x: number, y: number, color: string) {
    const spec = this.spray.spec.reset();
    spec.shape = ParticleShape.Sparkle;
    spec.life = 0.8;
    spec.size = 0.16;
    spec.fall = 1.2;
    spec.color.set(color);
    this.spray.emit(x, -y, Z.fly - 0.1, (Math.random() - 0.5) * 0.8, 0.2, 0);
  }

  override dispose() {
    super.dispose();
    this.spray.dispose();
    this.light.dispose();
    for (const material of Object.values(this.materials)) material.dispose();
    this.kit.dispose();
  }
}
const needsOf = ({ frame, timed }: BallState) =>
  [frame.field.length, frame.want, frame.nox !== null, timed].join();
