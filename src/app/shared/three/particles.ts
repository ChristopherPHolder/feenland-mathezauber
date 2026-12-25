import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Camera,
  CanvasTexture,
  Color,
  ColorRepresentation,
  CustomBlending,
  DataTexture,
  DynamicDrawUsage,
  LinearFilter,
  LinearMipmapLinearFilter,
  NormalBlending,
  OneFactor,
  OneMinusSrcAlphaFactor,
  Points,
  PointsMaterial,
  RGBAFormat,
  ShaderMaterial,
  SRGBColorSpace,
  Texture,
  WebGLRenderer,
} from 'three';
import { BurstOptions, BurstPool } from './motion';

export interface ParticleBurstOptions {
  /** Most particles in flight at once; the oldest are reused beyond it. */
  readonly capacity?: number;
  /** Size of each sparkle in world units. */
  readonly size?: number;
  /** Adds light (sparkles, magic) instead of painting over (crumbs, petals). */
  readonly glow?: boolean;
  /** Pull in units per second squared; negative falls. */
  readonly gravity?: number;
  /** How fast the particles slow down, per second. */
  readonly drag?: number;
}

/**
 * A pooled particle burst for celebrations and impacts: one `Points` draw call however many
 * bursts are playing, with no allocation per burst or per frame. Add it to the scene once,
 * call `burst()` on the event and `update(dt)` every frame; it fades each particle out and
 * hides itself when nothing is flying.
 *
 *     this.sparkles = new ParticleBurst({ glow: true });
 *     this.scene.add(this.sparkles);
 *     // on a right answer
 *     this.sparkles.burst(chest.position, '#ffd166', 24, { speed: 3, spread: 0.5 });
 *
 * All particles share one size, colour per burst and one blend mode. For several shapes, sizes
 * and blend modes in one draw call, use `ParticleSystem`.
 */
export class ParticleBurst extends Points<BufferGeometry, PointsMaterial> {
  readonly pool: BurstPool;
  private readonly colors: Float32Array;
  private readonly tints: Float32Array;
  private readonly gravity: number;
  private readonly drag: number;
  private readonly tint = new Color();

  constructor(options: ParticleBurstOptions = {}) {
    const capacity = options.capacity ?? 96;
    const pool = new BurstPool(capacity);
    const geometry = new BufferGeometry();
    const position = new BufferAttribute(pool.position, 3).setUsage(DynamicDrawUsage);
    const colors = new Float32Array(capacity * 4);
    const color = new BufferAttribute(colors, 4).setUsage(DynamicDrawUsage);
    geometry.setAttribute('position', position);
    geometry.setAttribute('color', color);
    // PointsMaterial multiplies `size` by the renderer's current pixel ratio itself.
    const material = new PointsMaterial({
      size: options.size ?? 0.18,
      map: softDot(),
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: options.glow ? AdditiveBlending : NormalBlending,
    });
    super(geometry, material);
    this.pool = pool;
    this.colors = colors;
    this.tints = new Float32Array(capacity * 3);
    this.gravity = options.gravity ?? -5;
    this.drag = options.drag ?? 1.2;
    // Particles fly anywhere; a bounding sphere would cull them wrongly.
    this.frustumCulled = false;
    this.visible = false;
  }

  /** Throws `count` particles of `color` out from `origin` (in this object's space). */
  burst(
    origin: { x: number; y: number; z: number },
    color: ColorRepresentation,
    count = 20,
    options: BurstOptions = {},
  ) {
    const first = this.pool.emit(count, origin.x, origin.y, origin.z, options);
    this.tint.set(color);
    const n = Math.min(count, this.pool.capacity);
    for (let k = 0; k < n; k++) {
      const i = ((first + k) % this.pool.capacity) * 3;
      this.tints[i] = this.tint.r;
      this.tints[i + 1] = this.tint.g;
      this.tints[i + 2] = this.tint.b;
    }
    this.visible = true;
  }

  /** Moves the particles on by `dt` seconds. */
  update(dt: number) {
    if (!this.visible) return;
    const { pool, colors, tints } = this;
    pool.step(dt, this.gravity, this.drag);
    for (let i = 0; i < pool.capacity; i++) {
      const left = pool.remaining(i);
      colors[i * 4] = tints[i * 3]!;
      colors[i * 4 + 1] = tints[i * 3 + 1]!;
      colors[i * 4 + 2] = tints[i * 3 + 2]!;
      // Full for most of the flight, then fading out.
      colors[i * 4 + 3] = Math.min(1, left * 2.5);
    }
    this.geometry.attributes['position']!.needsUpdate = true;
    this.geometry.attributes['color']!.needsUpdate = true;
    this.visible = pool.live > 0;
  }

  /** Stops every particle at once. */
  stop() {
    this.pool.clear();
    this.visible = false;
  }

  /** Frees the buffers, material and dot texture; `disposeTree` does the same. */
  override dispose() {
    this.geometry.dispose();
    this.material.map?.dispose();
    this.material.dispose();
    super.dispose();
  }
}

/** A round dot with a soft rim, so points read as sparkles rather than squares. */
function softDot(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const c = canvas.getContext('2d');
  if (c) {
    const glow = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    glow.addColorStop(0, 'rgba(255,255,255,1)');
    glow.addColorStop(0.45, 'rgba(255,255,255,0.85)');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = glow;
    c.fillRect(0, 0, 64, 64);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

// ---------------------------------------------------------------------------------------------
// One particle system for every world

/** The sprite shapes in the built-in atlas; every particle picks its own. */
export const ParticleShape = {
  /** A soft round glow: sparks, trails, flashes. */
  Glow: 0,
  /** A four-pointed twinkle with a white-hot heart. */
  Sparkle: 1,
  /** A soft dot with a narrow bright heart: flour, steam, snow dust, crisp little sparks. */
  Puff: 2,
  /** A crisp crumb or sprinkle, lit along its top edge. */
  Crumb: 3,
  /** A music note. */
  Note: 4,
  /** A glowing five-pointed star. */
  Star: 5,
  /** A lumpy cloud of smoke. */
  Smoke: 6,
  /** A glow squashed flat: reflections on water, light streaks. */
  Streak: 7,
  /** A soft-edged disc of dust, a little lighter on top. */
  Disc: 8,
} as const;
export type ParticleShape = (typeof ParticleShape)[keyof typeof ParticleShape];

/**
 * How particles meet what is behind them. `premultiplied` (the default) lets each particle
 * choose with its `cover`: 0 adds light like a glow, 1 paints over like dust, so sparks and
 * smoke share one draw call. `additive` makes every particle a glow, `normal` paints them all.
 */
export type ParticleBlending = 'premultiplied' | 'additive' | 'normal';

export interface ParticleSystemOptions {
  /** Most particles at once; a full system reuses its oldest free particle. Default 256. */
  readonly capacity?: number;
  /**
   * The first `pinned` slots are not simulated: the world places them with `pin()` each frame
   * (a fixed pattern of stars, a shape). Free particles use the slots after them.
   */
  readonly pinned?: number;
  readonly blending?: ParticleBlending;
  /**
   * A texture to draw instead of the built-in atlas, white so the particle colour tints it.
   * With `grid` it is an atlas whose cells are picked by each particle's `shape`, numbered
   * left to right from the top row.
   */
  readonly map?: Texture;
  /** Columns and rows of the custom `map`; default one picture. */
  readonly grid?: readonly [columns: number, rows: number];
  /** Draw order among transparent objects; default 10. */
  readonly renderOrder?: number;
}

/**
 * What the next `emit` starts. Set the fields a particle needs and emit; `reset()` puts every
 * field back to a plain glowing dot, so spawning allocates nothing.
 */
export class ParticleSpec {
  /** Seconds it lives. */
  life = 1;
  /** World units across; points shrink with distance like any other object. */
  size = 0.2;
  /** How much the size changes over the life: -0.5 ends at half size, 1 ends at double. */
  grow = 0;
  /** Starts this share of its size and swells to full over the first quarter of its life. */
  swell = 1;
  /** Downward pull in units per second squared (negative rises). */
  fall = 0;
  /** How quickly it slows, per second. */
  drag = 0;
  /** Peak opacity. */
  alpha = 1;
  /** Seconds to fade in. */
  fadeIn = 0;
  /** Share of the life it stays at full brightness before fading out. */
  hold = 0.5;
  /** 0 burns steadily; 1 flickers fully on and off, each particle on its own beat. */
  twinkle = 0;
  /** Sideways sway in units per second, as steam curls or motes drift. */
  curl = 0;
  /** Sways per second times 2π. */
  curlRate = 0;
  shape: number = ParticleShape.Glow;
  /** With premultiplied blending: 0 adds light, 1 covers what is behind. */
  cover = 0;
  /** Seconds before it appears; it waits where it was emitted. */
  delay = 0;
  readonly color = new Color(1, 1, 1);

  reset(): this {
    this.life = 1;
    this.size = 0.2;
    this.grow = 0;
    this.swell = 1;
    this.fall = 0;
    this.drag = 0;
    this.alpha = 1;
    this.fadeIn = 0;
    this.hold = 0.5;
    this.twinkle = 0;
    this.curl = 0;
    this.curlRate = 0;
    this.shape = ParticleShape.Glow;
    this.cover = 0;
    this.delay = 0;
    this.color.setRGB(1, 1, 1);
    return this;
  }
}

/** Per-slot state: age, life, size, grow, swell, fall, drag, alpha, fade-in, hold, twinkle, curl, curl rate, phase. */
const STRIDE = 14;

/**
 * Brightness at `age` through a `life`: up over `fadeIn` seconds, full until `hold` of the life,
 * then easing out to nothing.
 */
export function particleFade(age: number, life: number, fadeIn: number, hold: number): number {
  if (age < 0 || age >= life) return 0;
  const k = age / life;
  const up = fadeIn > 0 ? Math.min(1, age / fadeIn) : 1;
  if (k < hold) return up;
  const x = (k - hold) / (1 - hold);
  return up * (1 - x * x * (3 - 2 * x));
}

/**
 * Device pixels one world unit covers at one unit from `camera`, read from the renderer's
 * drawing buffer, so it follows the pixel ratio the Stage lowers and raises between frames.
 * Shaders that size points in world units divide it by the depth. Where the canvas reaches past
 * the box the camera frames (`Stage.spread`), only the box's share of the buffer counts.
 */
export function pixelsPerUnit(renderer: WebGLRenderer, camera: Camera): number {
  const framed = (camera.userData['framed'] as number | undefined) ?? 1;
  return (camera.projectionMatrix.elements[5]! * renderer.domElement.height * framed) / 2;
}

/**
 * Every particle of a world in one `Points` draw call: sparks, glitter, puffs, crumbs, smoke,
 * notes, each with its own shape, size, colour, motion and blend, without allocating per
 * particle or per frame. A fixed ring of slots is reused; a full ring overwrites its oldest
 * particle. Point sizes are in world units and follow the renderer's pixel ratio every frame
 * by themselves.
 *
 *     this.fx = new ParticleSystem({ capacity: 320 });
 *     this.scene.add(this.fx);
 *     // on a right answer
 *     const spec = this.fx.spec.reset();
 *     spec.shape = ParticleShape.Sparkle;
 *     spec.life = 0.8;
 *     spec.color.set('#ffd166');
 *     for (let i = 0; i < 20; i++) this.fx.emit(x, y, z, Math.cos(i) * 2, Math.sin(i) * 2);
 *     // every frame
 *     this.fx.update(dt);
 */
export class ParticleSystem extends Points<BufferGeometry, ShaderMaterial> {
  readonly spec = new ParticleSpec();
  readonly capacity: number;
  readonly pinned: number;
  private readonly positions: Float32Array;
  private readonly tint: Float32Array;
  /** Per slot: size, alpha, shape, cover. */
  private readonly look: Float32Array;
  private readonly velocity: Float32Array;
  private readonly state: Float32Array;
  private next: number;
  private alive = 0;
  private tintChanged = false;

  constructor(options: ParticleSystemOptions = {}) {
    const capacity = Math.max(1, options.capacity ?? 256);
    const pinned = Math.min(capacity - 1, Math.max(0, options.pinned ?? 0));
    const blending = options.blending ?? 'premultiplied';
    const position = new Float32Array(capacity * 3);
    const tint = new Float32Array(capacity * 3);
    const look = new Float32Array(capacity * 4);
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(position, 3).setUsage(DynamicDrawUsage));
    geometry.setAttribute('tint', new BufferAttribute(tint, 3).setUsage(DynamicDrawUsage));
    geometry.setAttribute('look', new BufferAttribute(look, 4).setUsage(DynamicDrawUsage));
    const ownMap = options.map ? null : atlasTexture();
    const [columns, rows] = options.map ? (options.grid ?? [1, 1]) : [ATLAS_COLUMNS, ATLAS_ROWS];
    const material = new ShaderMaterial({
      uniforms: {
        map: { value: options.map ?? ownMap },
        scale: { value: 500 },
        grid: { value: [columns, rows] },
      },
      defines: {
        ...(ownMap ? { ATLAS: '' } : {}),
        ...(blending === 'premultiplied' ? { PREMULTIPLIED: '' } : {}),
      },
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      transparent: true,
      depthWrite: false,
      ...(blending === 'premultiplied'
        ? { blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor }
        : { blending: blending === 'additive' ? AdditiveBlending : NormalBlending }),
    });
    super(geometry, material);
    this.capacity = capacity;
    this.pinned = pinned;
    this.positions = position;
    this.tint = tint;
    this.look = look;
    this.velocity = new Float32Array(capacity * 3);
    this.state = new Float32Array(capacity * STRIDE);
    for (let slot = 0; slot < capacity; slot++) this.state[slot * STRIDE + 1] = -1;
    // `disposeTree` frees the material but cannot see a texture inside its uniforms.
    material.addEventListener('dispose', () => ownMap?.dispose());
    this.next = pinned;
    // Particles fly anywhere; a bounding sphere would cull them wrongly.
    this.frustumCulled = false;
    this.renderOrder = options.renderOrder ?? 10;
    this.visible = pinned > 0;
    // Sized against the drawing buffer as it is right now, so a pixel-ratio drop between
    // frames never leaves the sparks drawn too large.
    this.onBeforeRender = (renderer, _scene, camera) => {
      this.material.uniforms['scale']!.value = pixelsPerUnit(renderer, camera);
    };
  }

  /** How many free particles are alive (waiting out a delay counts). */
  get live(): number {
    return this.alive;
  }

  /**
   * Starts a particle at (x, y, z), in this object's space, flying at (vx, vy, vz) with the
   * current `spec`. Returns its slot.
   */
  emit(x: number, y: number, z: number, vx = 0, vy = 0, vz = 0): number {
    const spec = this.spec;
    const slot = this.next;
    this.next = slot + 1 >= this.capacity ? this.pinned : slot + 1;
    const i3 = slot * 3;
    this.positions[i3] = x;
    this.positions[i3 + 1] = y;
    this.positions[i3 + 2] = z;
    this.velocity[i3] = vx;
    this.velocity[i3 + 1] = vy;
    this.velocity[i3 + 2] = vz;
    this.tint[i3] = spec.color.r;
    this.tint[i3 + 1] = spec.color.g;
    this.tint[i3 + 2] = spec.color.b;
    this.tintChanged = true;
    const i4 = slot * 4;
    this.look[i4] = 0;
    this.look[i4 + 1] = 0;
    this.look[i4 + 2] = spec.shape;
    this.look[i4 + 3] = spec.cover;
    const s = slot * STRIDE;
    const state = this.state;
    if (state[s + 1]! < 0) this.alive++;
    state[s] = -Math.max(0, spec.delay);
    state[s + 1] = Math.max(1e-3, spec.life);
    state[s + 2] = spec.size;
    state[s + 3] = spec.grow;
    state[s + 4] = spec.swell;
    state[s + 5] = spec.fall;
    state[s + 6] = spec.drag;
    state[s + 7] = spec.alpha;
    state[s + 8] = spec.fadeIn;
    state[s + 9] = Math.min(0.99, Math.max(0, spec.hold));
    state[s + 10] = spec.twinkle;
    state[s + 11] = spec.curl;
    state[s + 12] = spec.curlRate;
    state[s + 13] = ((slot * 0.618034) % 1) * Math.PI * 2;
    this.visible = true;
    return slot;
  }

  /** Places pinned slot `slot` for this frame; an alpha of 0 hides it. */
  pin(
    slot: number,
    x: number,
    y: number,
    z: number,
    size: number,
    color: Color,
    alpha = 1,
    shape: number = ParticleShape.Glow,
    cover = 0,
  ) {
    const i3 = slot * 3;
    this.positions[i3] = x;
    this.positions[i3 + 1] = y;
    this.positions[i3 + 2] = z;
    this.tint[i3] = color.r;
    this.tint[i3 + 1] = color.g;
    this.tint[i3 + 2] = color.b;
    this.tintChanged = true;
    const i4 = slot * 4;
    this.look[i4] = size;
    this.look[i4 + 1] = alpha;
    this.look[i4 + 2] = shape;
    this.look[i4 + 3] = cover;
  }

  /** Hides pinned slots `from` to `to` (not included). */
  hide(from = 0, to = this.pinned) {
    for (let slot = from; slot < to; slot++) this.look[slot * 4 + 1] = 0;
  }

  /** Moves the free particles on by `dt` seconds and uploads what changed. */
  update(dt: number) {
    if (this.alive === 0 && this.pinned === 0) {
      this.visible = false;
      return;
    }
    const { positions: position, velocity, state, look } = this;
    if (this.alive > 0) {
      for (let slot = this.pinned; slot < this.capacity; slot++) {
        const s = slot * STRIDE;
        const life = state[s + 1]!;
        if (life < 0) continue;
        const age = (state[s] = state[s]! + dt);
        const i4 = slot * 4;
        if (age >= life) {
          state[s + 1] = -1;
          look[i4 + 1] = 0;
          this.alive--;
          continue;
        }
        if (age < 0) continue;
        // A particle whose delay ran out during this frame moves only for the part after it.
        const step = Math.min(dt, age);
        const i3 = slot * 3;
        const drag = state[s + 6]!;
        const slow = drag ? Math.exp(-drag * step) : 1;
        velocity[i3] = velocity[i3]! * slow;
        velocity[i3 + 1] = velocity[i3 + 1]! * slow - state[s + 5]! * step;
        velocity[i3 + 2] = velocity[i3 + 2]! * slow;
        const curl = state[s + 11]!;
        const sway = curl ? Math.cos(age * state[s + 12]! + state[s + 13]!) * curl : 0;
        position[i3] = position[i3]! + (velocity[i3]! + sway) * step;
        position[i3 + 1] = position[i3 + 1]! + velocity[i3 + 1]! * step;
        position[i3 + 2] = position[i3 + 2]! + velocity[i3 + 2]! * step;
        const k = age / life;
        const swell = state[s + 4]!;
        const grown = swell < 1 ? swell + (1 - swell) * Math.min(1, k * 4) : 1;
        look[i4] = state[s + 2]! * grown * Math.max(0.05, 1 + state[s + 3]! * k);
        let alpha = state[s + 7]! * particleFade(age, life, state[s + 8]!, state[s + 9]!);
        const twinkle = state[s + 10]!;
        if (twinkle) {
          const beat = 0.5 + 0.5 * Math.sin(age * 31 + state[s + 13]! * 6.4);
          alpha *= 1 - twinkle * beat * beat;
        }
        look[i4 + 1] = alpha;
      }
    }
    const attributes = this.geometry.attributes;
    attributes['position']!.needsUpdate = true;
    attributes['look']!.needsUpdate = true;
    if (this.tintChanged) {
      attributes['tint']!.needsUpdate = true;
      this.tintChanged = false;
    }
  }

  /** Ends every free particle at once, for a world that starts over. */
  stop() {
    for (let slot = this.pinned; slot < this.capacity; slot++) {
      this.state[slot * STRIDE + 1] = -1;
      this.look[slot * 4 + 1] = 0;
    }
    this.alive = 0;
    this.geometry.attributes['look']!.needsUpdate = true;
    this.visible = this.pinned > 0;
  }

  /** Frees the buffers, the material and the atlas; `disposeTree` does the same. */
  override dispose() {
    this.removeFromParent();
    this.geometry.dispose();
    this.material.dispose();
    super.dispose();
  }
}

const VERTEX = /* glsl */ `
  attribute vec3 tint;
  attribute vec4 look;
  uniform float scale;
  varying vec3 vTint;
  varying vec3 vLook;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = look.y > 0.002 ? look.x * scale / -mv.z : 0.0;
    gl_Position = projectionMatrix * mv;
    vTint = tint;
    vLook = look.yzw;
  }`;

const FRAGMENT = /* glsl */ `
  uniform sampler2D map;
  uniform vec2 grid;
  varying vec3 vTint;
  varying vec3 vLook;
  void main() {
    float cell = floor(vLook.y + 0.5);
    float column = mod(cell, grid.x);
    float row = floor(cell / grid.x);
    vec2 uv = vec2((gl_PointCoord.x + column) / grid.x, (grid.y - row - gl_PointCoord.y) / grid.y);
    vec4 texel = texture2D(map, uv);
    #ifdef ATLAS
      // Red shades the colour (0.5 keeps it), green whitens a hot heart.
      vec3 colour = mix(vTint * texel.r * 2.0, vec3(1.0), texel.g);
    #else
      vec3 colour = vTint * texel.rgb;
    #endif
    float a = texel.a * vLook.x;
    if (a < 0.004) discard;
    gl_FragColor = vec4(colour, 1.0);
    #include <colorspace_fragment>
    #ifdef PREMULTIPLIED
      gl_FragColor = vec4(gl_FragColor.rgb * a, a * vLook.z);
    #else
      gl_FragColor.a = a;
    #endif
  }`;

// ---------------------------------------------------------------------------------------------
// The atlas, painted once in code so it needs no canvas and looks the same everywhere

export const ATLAS_COLUMNS = 3;
export const ATLAS_ROWS = 3;
const CELL = 96;

let atlasPixels: Uint8Array | undefined;

function atlasTexture(): DataTexture {
  atlasPixels ??= paintAtlas(CELL);
  const texture = new DataTexture(atlasPixels, ATLAS_COLUMNS * CELL, ATLAS_ROWS * CELL, RGBAFormat);
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

/** One texel of a shape: shade (0.5 keeps the colour), white heart and coverage, each 0–1. */
interface Texel {
  shade: number;
  white: number;
  alpha: number;
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smoothstep = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
/** Coverage of a shape from its signed distance, anti-aliased over about a texel. */
const fill = (d: number, aa: number) => clamp01(0.5 - d / aa);

/** Signed distance to a five-pointed star of outer radius `r`, pointing up (y up). */
function starDistance(px: number, py: number, r: number, inner: number): number {
  const k1x = 0.809016994375;
  const k1y = -0.587785252292;
  let x = Math.abs(px);
  let y = py;
  let d = Math.max(k1x * x + k1y * y, 0) * 2;
  x -= d * k1x;
  y -= d * k1y;
  d = Math.max(-k1x * x + k1y * y, 0) * 2;
  x -= d * -k1x;
  y -= d * k1y;
  x = Math.abs(x);
  y -= r;
  const bax = inner * -k1y;
  const bay = inner * k1x - 1;
  const h = Math.min(r, Math.max(0, (x * bax + y * bay) / (bax * bax + bay * bay)));
  const dx = x - bax * h;
  const dy = y - bay * h;
  return Math.hypot(dx, dy) * Math.sign(y * bax - x * bay);
}

/** Distance to the edge of an ellipse (approximate, exact on the axes). */
function ellipseDistance(x: number, y: number, rx: number, ry: number): number {
  return (Math.hypot(x / rx, y / ry) - 1) * Math.min(rx, ry);
}

/** Distance to an axis-aligned box centred on (cx, cy). */
function boxDistance(x: number, y: number, cx: number, cy: number, hx: number, hy: number) {
  const qx = Math.abs(x - cx) - hx;
  const qy = Math.abs(y - cy) - hy;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0);
}

/** The glow every round light uses: a hot middle and a long soft halo. */
function glow(r: number): number {
  return (1 - 0.4 * smoothstep(0.1, 0.45, r)) * (1 - smoothstep(0.35, 1, r));
}

/**
 * The shape of each atlas cell at a point: x and y run from -1 to 1 across the cell, y down
 * as on screen, `aa` is the width of one texel.
 */
export function shapeTexel(shape: number, x: number, y: number, aa: number, out: Texel): Texel {
  const r = Math.hypot(x, y);
  out.shade = 0.5;
  out.white = 0;
  out.alpha = 0;
  switch (shape) {
    case ParticleShape.Glow:
      out.alpha = glow(r);
      break;
    case ParticleShape.Sparkle: {
      const ax = Math.abs(x);
      const ay = Math.abs(y);
      const arms = Math.max(1 - ax * 6 - ay * 0.9, 1 - ay * 6 - ax * 0.9);
      const core = 1 - smoothstep(0, 0.45, r);
      out.alpha = clamp01(Math.max(arms, core));
      out.white = core * 0.7;
      break;
    }
    case ParticleShape.Puff:
      out.alpha = Math.max(0, 1 - r) ** 1.6;
      break;
    case ParticleShape.Crumb:
      out.alpha = 1 - smoothstep(0.78, 0.95, r);
      out.shade = (0.82 + 0.3 * clamp01(-y)) / 2;
      break;
    case ParticleShape.Note: {
      // An eighth note: a tilted head, a stem and a curling flag.
      const c = Math.cos(0.42);
      const s = Math.sin(0.42);
      const hx = x + 0.2;
      const hy = y - 0.5;
      const head = ellipseDistance(hx * c + hy * s, -hx * s + hy * c, 0.3, 0.21);
      const stem = boxDistance(x, y, 0.045, -0.12, 0.055, 0.62);
      // The flag: a band between two circles, kept to the right of the stem and near its top.
      const outer = Math.hypot(x + 0.02, y + 0.3) - 0.5;
      const inner = Math.hypot(x + 0.14, y + 0.12) - 0.5;
      const flag = Math.max(outer, -inner, 0.02 - x, y + 0.08, -0.74 - y);
      const d = Math.min(head, stem, flag);
      out.alpha = Math.max(fill(d, aa), 0.35 * (1 - smoothstep(0, 0.22, d)));
      out.white = 0.15 * fill(d + 0.06, aa);
      break;
    }
    case ParticleShape.Star: {
      // Rounded points, and a halo like a blurred shadow of the star: bright at its edge, soon gone.
      const d = starDistance(x, 0.05 - y, 0.77, 0.43) - 0.07;
      const halo = 0.9 / (1 + Math.exp((1.702 * d) / 0.125));
      out.alpha = Math.max(fill(d, aa), 1 - (1 - halo) * (1 - halo));
      break;
    }
    case ParticleShape.Smoke: {
      // Overlapping soft blobs make a lumpy cloud rather than a perfect disc.
      let a = 0;
      for (const [bx, by, br] of SMOKE_BLOBS) {
        const k = Math.hypot(x - bx, y - by) / br;
        if (k >= 1) continue;
        const b = k < 0.6 ? 0.42 - 0.4 * k : 0.18 * (1 - (k - 0.6) / 0.4);
        a = a + b * (1 - a);
      }
      out.alpha = a;
      break;
    }
    case ParticleShape.Streak:
      out.alpha = glow(Math.hypot(x, y / 0.3));
      break;
    case ParticleShape.Disc:
      out.alpha = (1 - smoothstep(0.55, 1, r)) * 0.85;
      out.shade = (0.92 + 0.12 * -y) / 2;
      break;
  }
  return out;
}

/** Smoke blobs: centre x, centre y and radius, in cell coordinates (-1 to 1, y down). */
const SMOKE_BLOBS: readonly (readonly [number, number, number])[] = [
  [0, 0.04, 0.72],
  [-0.28, -0.12, 0.48],
  [0.28, -0.16, 0.52],
  [-0.08, 0.28, 0.48],
  [0.24, 0.24, 0.44],
];

/** Paints every cell into one RGBA buffer, laid out for a texture's bottom-up rows. */
export function paintAtlas(cell: number): Uint8Array {
  const width = ATLAS_COLUMNS * cell;
  const height = ATLAS_ROWS * cell;
  const pixels = new Uint8Array(width * height * 4);
  const texel: Texel = { shade: 0.5, white: 0, alpha: 0 };
  const aa = 2 / cell;
  for (let shape = 0; shape < ATLAS_COLUMNS * ATLAS_ROWS; shape++) {
    const column = shape % ATLAS_COLUMNS;
    // Texture rows run bottom-up; the first shapes sit in the top row.
    const row = ATLAS_ROWS - 1 - Math.floor(shape / ATLAS_COLUMNS);
    for (let j = 0; j < cell; j++) {
      // Screen y runs down while texture rows run up.
      const y = 1 - ((j + 0.5) / cell) * 2;
      for (let i = 0; i < cell; i++) {
        const x = ((i + 0.5) / cell) * 2 - 1;
        shapeTexel(shape, x, y, aa, texel);
        const p = ((row * cell + j) * width + column * cell + i) * 4;
        pixels[p] = Math.round(clamp01(texel.shade) * 255);
        pixels[p + 1] = Math.round(clamp01(texel.white) * 255);
        pixels[p + 2] = 0;
        pixels[p + 3] = Math.round(clamp01(texel.alpha) * 255);
      }
    }
  }
  return pixels;
}
