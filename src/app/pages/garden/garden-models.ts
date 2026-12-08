import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  ConeGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  IcosahedronGeometry,
  Material,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  MeshStandardMaterialParameters,
  PlaneGeometry,
  RepeatWrapping,
  Shape,
  SphereGeometry,
  SRGBColorSpace,
  Vector3,
} from 'three';
import { clamp01, impactSquash, smooth, Spring, squashStretch } from '../../shared/three/motion';
import { STONE_HALF } from './garden-layout';

/** The garden's colours: a twilight lawn, pale moonstones, warm lantern light. */
export const TINT = {
  /** Behind everything, where the lawn ends. */
  night: '#16383f',
  grass: '#2f7d62',
  bed: '#215a4c',
  /** A stepping stone nobody has written on: mossy and quiet. */
  blank: '#7fa79a',
  /** A stone of the cut-out: pale moonstone, so dark ink reads on it. */
  cell: '#fbf5e3',
  /** A stone finished earlier in the round: it keeps a soft glow. */
  lit: '#ffeeb0',
  gold: '#ffd257',
  ink: '#16264f',
  typed: '#4a2fa8',
  ring: '#ff5fa2',
  slip: '#ff5a4a',
  firefly: '#f4ff8a',
  lantern: '#ffc76b',
  moon: '#fff6cf',
  fur: '#fff3df',
  furShade: '#f3dfc6',
  pink: '#ff9fb8',
} as const;

/** How thick a stepping stone is, top to underside. */
export const STONE_THICK = 0.22;

/** A whole number hashed to 0 … 1, so each stone and flower is the same on every visit. */
export function hash(n: number, salt = 0): number {
  const x = Math.sin(n * 127.1 + salt * 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/** A stepping stone: a rounded square with a soft rim, its flat top at y = 0. */
function stoneGeometry(): BufferGeometry {
  const bevel = 0.05;
  const half = STONE_HALF - bevel;
  const r = 0.16;
  const shape = new Shape();
  shape.moveTo(-half + r, -half);
  shape.lineTo(half - r, -half);
  shape.quadraticCurveTo(half, -half, half, -half + r);
  shape.lineTo(half, half - r);
  shape.quadraticCurveTo(half, half, half - r, half);
  shape.lineTo(-half + r, half);
  shape.quadraticCurveTo(-half, half, -half, half - r);
  shape.lineTo(-half, -half + r);
  shape.quadraticCurveTo(-half, -half, -half + r, -half);
  const geometry = new ExtrudeGeometry(shape, {
    depth: STONE_THICK - 2 * bevel,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
    curveSegments: 5,
  });
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, -(STONE_THICK - bevel), 0);
  // The speckle texture is laid over the top, seen from above.
  const position = geometry.attributes['position']!;
  const uv = new Float32Array(position.count * 2);
  for (let i = 0; i < position.count; i++) {
    uv[i * 2] = position.getX(i) / (2 * STONE_HALF) + 0.5;
    uv[i * 2 + 1] = position.getZ(i) / (2 * STONE_HALF) + 0.5;
  }
  geometry.setAttribute('uv', new BufferAttribute(uv, 2));
  return geometry;
}

function canvasTexture(size: number, paint: (c: CanvasRenderingContext2D, size: number) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const c = canvas.getContext('2d');
  if (c) paint(c, size);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** Speckles and a slightly darker rim: multiplied with each stone's own colour. */
function stoneTexture() {
  return canvasTexture(128, (c, size) => {
    c.fillStyle = '#ffffff';
    c.fillRect(0, 0, size, size);
    const rim = c.createRadialGradient(
      size / 2,
      size / 2,
      size * 0.3,
      size / 2,
      size / 2,
      size * 0.72,
    );
    rim.addColorStop(0, 'rgba(255,255,255,0)');
    rim.addColorStop(1, 'rgba(120,140,150,0.5)');
    c.fillStyle = rim;
    c.fillRect(0, 0, size, size);
    for (let i = 0; i < 70; i++) {
      const x = hash(i, 1) * size;
      const y = hash(i, 2) * size;
      // Speckles keep to the rim, so a number in the middle stays clean.
      const out = Math.hypot(x - size / 2, y - size / 2) / (size / 2);
      if (out < 0.62) continue;
      c.fillStyle = hash(i, 3) < 0.5 ? 'rgba(90,120,110,0.28)' : 'rgba(255,255,255,0.5)';
      c.beginPath();
      c.arc(x, y, 1 + hash(i, 4) * 2.4, 0, Math.PI * 2);
      c.fill();
    }
  });
}

/** The lawn: soft patches of lighter and darker grass with little blades, tiled. */
function grassTexture() {
  const texture = canvasTexture(256, (c, size) => {
    // A mid grey base, so patches can be lighter as well as darker than the lawn's colour.
    c.fillStyle = '#cdd6cd';
    c.fillRect(0, 0, size, size);
    for (let i = 0; i < 46; i++) {
      const x = hash(i, 5) * size;
      const y = hash(i, 6) * size;
      const r = 14 + hash(i, 7) * 30;
      const tone = hash(i, 8) < 0.5 ? '240,255,215' : '20,70,80';
      // Painted across the edges too, so the tile repeats without a seam.
      for (const dx of [-size, 0, size])
        for (const dy of [-size, 0, size]) {
          const blot = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
          blot.addColorStop(0, `rgba(${tone},0.3)`);
          blot.addColorStop(1, `rgba(${tone},0)`);
          c.fillStyle = blot;
          c.fillRect(x + dx - r, y + dy - r, r * 2, r * 2);
        }
    }
    c.lineCap = 'round';
    for (let i = 0; i < 240; i++) {
      const x = hash(i, 9) * size;
      const y = hash(i, 10) * size;
      c.strokeStyle = hash(i, 11) < 0.5 ? 'rgba(15,70,60,0.3)' : 'rgba(225,255,190,0.34)';
      c.lineWidth = 1.4;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + (hash(i, 12) - 0.5) * 5, y - 4 - hash(i, 13) * 5);
      c.stroke();
    }
  });
  texture.wrapS = texture.wrapT = RepeatWrapping;
  return texture;
}

/** A soft round glow, white so a colour can tint it. */
function glowTexture() {
  return canvasTexture(128, (c, size) => {
    const glow = c.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    glow.addColorStop(0, 'rgba(255,255,255,1)');
    glow.addColorStop(0.35, 'rgba(255,255,255,0.55)');
    glow.addColorStop(0.7, 'rgba(255,255,255,0.14)');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = glow;
    c.fillRect(0, 0, size, size);
  });
}

/** A rounded square frame of light: the ring around the stone being written. */
function ringTexture() {
  return canvasTexture(256, (c, size) => {
    c.clearRect(0, 0, size, size);
    const inset = size * 0.13;
    c.lineJoin = 'round';
    for (const [width, alpha] of [
      [30, 0.12],
      [20, 0.25],
      [11, 1],
    ] as const) {
      c.strokeStyle = `rgba(255,255,255,${alpha})`;
      c.lineWidth = width;
      c.beginPath();
      c.roundRect(inset, inset, size - 2 * inset, size - 2 * inset, size * 0.2);
      c.stroke();
    }
  });
}

/** The dark soft spot under Momo that shrinks as she leaves the ground. */
function shadowTexture() {
  return canvasTexture(64, (c, size) => {
    const shade = c.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    shade.addColorStop(0, 'rgba(8,24,40,0.5)');
    shade.addColorStop(0.6, 'rgba(8,24,40,0.28)');
    shade.addColorStop(1, 'rgba(8,24,40,0)');
    c.fillStyle = shade;
    c.fillRect(0, 0, size, size);
  });
}

/**
 * Shared geometries, textures and materials for the garden, so a hundred stones and all the
 * flowers cost a handful of GPU objects. Everything here is disposed once with the world.
 */
export class GardenKit {
  readonly ball = new SphereGeometry(1, 20, 14);
  readonly lowBall = new SphereGeometry(1, 10, 8);
  readonly leaf = new IcosahedronGeometry(1, 1);
  readonly cylinder = new CylinderGeometry(1, 1, 1, 12);
  readonly cone = new ConeGeometry(1, 1, 12);
  readonly disc = new CircleGeometry(1, 40).rotateX(-Math.PI / 2);
  /** A unit square lying on the ground, facing up, its top edge to the back. */
  readonly flat = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  readonly stone = stoneGeometry();
  readonly stoneMap = stoneTexture();
  readonly grassMap = grassTexture();
  readonly glowMap = glowTexture();
  readonly ringMap = ringTexture();
  readonly shadowMap = shadowTexture();
  private readonly materials = new Map<string, MeshStandardMaterial>();

  mat(color: string, extra: MeshStandardMaterialParameters = {}): MeshStandardMaterial {
    const key = `${color}|${JSON.stringify(extra)}`;
    let material = this.materials.get(key);
    if (!material) {
      material = new MeshStandardMaterial({ color, roughness: 0.85, ...extra });
      this.materials.set(key, material);
    }
    return material;
  }

  blob(material: Material, rx: number, ry: number, rz: number, x = 0, y = 0, z = 0) {
    const mesh = new Mesh(this.ball, material);
    mesh.scale.set(rx, ry, rz);
    mesh.position.set(x, y, z);
    return mesh;
  }

  dispose() {
    for (const geometry of [
      this.ball,
      this.lowBall,
      this.leaf,
      this.cylinder,
      this.cone,
      this.disc,
      this.flat,
      this.stone,
    ])
      geometry.dispose();
    for (const texture of [
      this.stoneMap,
      this.grassMap,
      this.glowMap,
      this.ringMap,
      this.shadowMap,
    ])
      texture.dispose();
    for (const material of this.materials.values()) material.dispose();
  }
}

const HOP_SECONDS = 0.42;
const FLIP_SECONDS = 0.7;
const SHAKE_SECONDS = 0.7;
/** How far the ears lean back at rest: Momo looks up at the camera, so they point up-screen. */
const EAR_REST = -0.38;

/** Turns `from` towards `to` the short way round by a frame-rate independent share. */
function turnTowards(from: number, to: number, rate: number, dt: number) {
  const tau = Math.PI * 2;
  const delta = ((((to - from) % tau) + tau + Math.PI) % tau) - Math.PI;
  return from + delta * (1 - Math.exp(-rate * dt));
}

/**
 * Momo the moon rabbit: a soft cream rabbit with long ears, pink inside, a puff of a tail and
 * big dark eyes. She looks up, since the garden is seen from above. Her feet are at the root's
 * origin and she faces +z.
 *
 * She moves by hops: `hopTo` an arc to a point, `flip` a happy backflip on the spot, `shake`
 * her head at a wrong number. `update` plays them; the world decides where she goes.
 */
export class MomoModel {
  readonly root = new Group();
  /** The soft spot on the ground under her; the world adds it to the scene. */
  readonly shadow: Mesh;
  private readonly body = new Group();
  private readonly head = new Group();
  private readonly ears: readonly [Group, Group];
  private readonly eyes: Mesh[] = [];
  private readonly tail: Mesh;
  private readonly from = new Vector3();
  private readonly to = new Vector3();
  private readonly earLag = new Spring(0, { frequency: 2.6, damping: 0.35 });
  private hop = 1;
  private hopSeconds = HOP_SECONDS;
  private hopHeight = 0.5;
  private landedAt = -10;
  private flipAt = -10;
  private shakeAt = -10;
  private clock = 0;
  private lastY = 0;
  private onLand?: () => void;
  /** Where she turns to when she is not hopping, as a turn around y (0 faces the camera). */
  facing = 0;

  constructor(kit: GardenKit) {
    const fur = kit.mat(TINT.fur, {
      roughness: 0.95,
      emissive: '#8a6238',
      emissiveIntensity: 0.6,
    });
    const shade = kit.mat(TINT.furShade, {
      roughness: 0.95,
      emissive: '#7a5a3c',
      emissiveIntensity: 0.35,
    });
    const white = kit.mat('#ffffff', {
      roughness: 0.9,
      emissive: '#6b5a50',
      emissiveIntensity: 0.4,
    });
    const pink = kit.mat(TINT.pink, { roughness: 0.8 });
    const dark = kit.mat('#2a1c3d', { roughness: 0.3 });
    const glint = new MeshBasicMaterial({ color: '#ffffff' });

    const body = this.body;
    body.add(kit.blob(fur, 0.25, 0.23, 0.29, 0, 0.24, -0.04));
    body.add(kit.blob(white, 0.17, 0.15, 0.12, 0, 0.21, 0.17));
    this.tail = kit.blob(white, 0.1, 0.1, 0.1, 0, 0.24, -0.33);
    body.add(this.tail);
    for (const side of [-1, 1]) {
      body.add(kit.blob(shade, 0.095, 0.065, 0.17, side * 0.18, 0.065, 0.08));
      body.add(kit.blob(fur, 0.065, 0.07, 0.08, side * 0.1, 0.12, 0.25));
    }

    const head = this.head;
    head.position.set(0, 0.54, 0.08);
    head.add(kit.blob(fur, 0.25, 0.225, 0.23));
    for (const side of [-1, 1]) {
      head.add(kit.blob(pink, 0.06, 0.04, 0.03, side * 0.165, -0.05, 0.155));
      const eye = kit.blob(dark, 0.046, 0.06, 0.03, side * 0.1, 0.035, 0.2);
      eye.rotation.y = side * 0.35;
      const shine = new Mesh(kit.lowBall, glint);
      shine.scale.setScalar(0.32);
      shine.position.set(side * 0.2, 0.3, 0.7);
      eye.add(shine);
      head.add(eye);
      this.eyes.push(eye);
      head.add(kit.blob(white, 0.062, 0.05, 0.05, side * 0.04, -0.07, 0.19));
    }
    head.add(kit.blob(pink, 0.032, 0.024, 0.022, 0, -0.035, 0.232));
    const ear = (side: number) => {
      const pivot = new Group();
      pivot.position.set(side * 0.105, 0.17, -0.03);
      pivot.add(kit.blob(fur, 0.07, 0.25, 0.048, 0, 0.23, 0));
      pivot.add(kit.blob(pink, 0.04, 0.19, 0.022, 0, 0.23, 0.034));
      head.add(pivot);
      return pivot;
    };
    this.ears = [ear(-1), ear(1)];
    body.add(head);
    this.root.add(body);

    this.shadow = new Mesh(
      kit.flat,
      new MeshBasicMaterial({ map: kit.shadowMap, transparent: true, depthWrite: false }),
    );
    this.shadow.renderOrder = 2;
  }

  /** True while a hop or a flip is still playing. */
  get busy(): boolean {
    return this.hop < 1 || this.clock - this.flipAt < FLIP_SECONDS;
  }

  /** Puts her down at a point at once. */
  place(x: number, y: number, z: number) {
    this.root.position.set(x, y, z);
    this.from.set(x, y, z);
    this.to.set(x, y, z);
    this.hop = 1;
    this.lastY = y;
    this.onLand = undefined;
  }

  /**
   * Starts a hop from where she is to a point; `onLand` runs once when she touches down. A hop
   * takes as long and goes as high as its length asks for, unless `pace` says otherwise: a run
   * along a way keeps a beat, a leap across the garden is a big one.
   */
  hopTo(
    x: number,
    y: number,
    z: number,
    onLand?: () => void,
    pace: { readonly seconds?: number; readonly height?: number } = {},
  ) {
    this.from.copy(this.root.position);
    this.to.set(x, y, z);
    const far = Math.hypot(x - this.from.x, z - this.from.z);
    // A leap across the garden takes a little longer and goes higher than a step.
    this.hopSeconds = Math.max(0.08, pace.seconds ?? HOP_SECONDS + Math.min(0.38, far * 0.06));
    this.hopHeight = pace.height ?? 0.42 + Math.min(0.9, far * 0.14);
    this.hop = 0;
    this.onLand = onLand;
    if (far > 0.05) this.facing = Math.atan2(x - this.from.x, z - this.from.z);
  }

  /** A happy backflip on the spot. */
  flip() {
    this.flipAt = this.clock;
  }

  /** Shakes her head: not that number. */
  shake() {
    this.shakeAt = this.clock;
  }

  update(dt: number, calm: boolean) {
    this.clock += dt;
    const t = this.clock;
    const root = this.root;
    let stretch = 1;
    if (this.hop < 1) {
      this.hop = calm ? 1 : Math.min(1, this.hop + dt / this.hopSeconds);
      const s = this.hop;
      // A short crouch, then the arc.
      const air = clamp01((s - 0.14) / 0.86);
      const along = smooth(air);
      root.position.lerpVectors(this.from, this.to, along);
      root.position.y += 4 * this.hopHeight * air * (1 - air);
      stretch =
        s < 0.14 ? 1 - 0.22 * Math.sin((s / 0.14) * Math.PI) : 1 + 0.2 * Math.sin(air * Math.PI);
      if (this.hop >= 1) {
        root.position.copy(this.to);
        this.landedAt = t;
        const landed = this.onLand;
        this.onLand = undefined;
        landed?.();
      }
    }
    const flip = (t - this.flipAt) / FLIP_SECONDS;
    const flipping = flip >= 0 && flip < 1 && !calm;
    if (flipping) {
      root.position.y = this.to.y + Math.sin(flip * Math.PI) * 0.85;
      this.body.rotation.x = -smooth(flip) * Math.PI * 2;
      this.body.position.y = Math.sin(flip * Math.PI) * 0.3;
    } else {
      this.body.rotation.x = 0;
      this.body.position.y = 0;
      if (flip >= 1 && flip < 1 + dt / FLIP_SECONDS) this.landedAt = t;
    }
    stretch *= impactSquash(t, this.landedAt, 0.24, 0.45);
    const breath = calm ? 0 : Math.sin(t * 2.4) * 0.018;
    squashStretch(stretch + breath, this.body.scale);

    root.rotation.y = calm ? this.facing : turnTowards(root.rotation.y, this.facing, 12, dt);

    // Ears trail behind every rise and fall, and flop about when she shakes her head.
    const speed = dt > 0 ? (root.position.y - this.lastY) / dt : 0;
    this.lastY = root.position.y;
    const lag = calm ? 0 : this.earLag.step(dt, Math.max(-0.7, Math.min(0.7, -speed * 0.16)));
    const shake = t - this.shakeAt;
    const shaking = shake >= 0 && shake < SHAKE_SECONDS;
    const fade = shaking ? (1 - shake / SHAKE_SECONDS) ** 1.5 : 0;
    const swing = shaking ? Math.sin(shake * 21) * fade : 0;
    const twitch = !calm && t % 4.7 > 4.45 ? Math.sin((t % 4.7) * 50) * 0.12 : 0;
    this.head.rotation.set(
      -0.42 + (calm ? 0 : Math.sin(t * 1.3) * 0.03) - lag * 0.25,
      swing * 0.55,
      calm ? 0 : Math.sin(t * 0.9) * 0.04,
    );
    this.ears[0].rotation.set(EAR_REST + lag, 0, 0.2 + swing * 0.5 + twitch);
    this.ears[1].rotation.set(EAR_REST + lag, 0, -0.2 + swing * 0.5);
    this.tail.scale.setScalar(0.1 * (1 + (calm ? 0 : Math.sin(t * 9) * 0.04)));
    const blink = !calm && t % 3.7 > 3.56;
    for (const eye of this.eyes) eye.scale.y = blink ? 0.008 : 0.06;

    // The soft spot stays on the ground and shrinks as she rises.
    const ground = this.hop < 1 ? this.from.y + (this.to.y - this.from.y) * this.hop : this.to.y;
    const height = Math.max(0, root.position.y - ground);
    const size = 0.62 * root.scale.x * (1 - Math.min(0.55, height * 0.35));
    this.shadow.position.set(root.position.x, ground + 0.012, root.position.z + 0.02);
    this.shadow.scale.set(size, 1, size);
  }
}
