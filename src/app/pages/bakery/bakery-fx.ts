import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  Points,
  ShaderMaterial,
  SRGBColorSpace,
} from 'three';

/** What a particle looks like: a soft puff (flour, steam), a crisp crumb or a twinkling star. */
export const PUFF = 0;
export const CRUMB = 1;
export const STAR = 2;

const STATE = 10;

/**
 * Every flour puff, curl of steam, crumb, sprinkle and sparkle in the bakery in one draw call.
 * A fixed ring of slots is reused, so spawning allocates nothing; when the ring is full the
 * oldest particle makes way. Sizes are in world units and shrink with distance.
 */
export class BakeryFx {
  readonly points: Points;
  private readonly geometry = new BufferGeometry();
  private readonly material: ShaderMaterial;
  private readonly position: Float32Array;
  private readonly tint: Float32Array;
  private readonly size: Float32Array;
  private readonly alpha: Float32Array;
  private readonly shape: Float32Array;
  private readonly velocity: Float32Array;
  /** Per slot: born, life, size, grow, fall, alpha, drag, curl, curl rate, phase. */
  private readonly state: Float32Array;
  private readonly attributes: BufferAttribute[];
  private next = 0;
  private alive = 0;

  constructor(private readonly capacity = 320) {
    this.position = new Float32Array(capacity * 3);
    this.tint = new Float32Array(capacity * 3);
    this.size = new Float32Array(capacity);
    this.alpha = new Float32Array(capacity);
    this.shape = new Float32Array(capacity);
    this.velocity = new Float32Array(capacity * 3);
    this.state = new Float32Array(capacity * STATE);
    for (let slot = 0; slot < capacity; slot++) this.state[slot * STATE + 1] = -1;
    this.attributes = [
      new BufferAttribute(this.position, 3),
      new BufferAttribute(this.tint, 3),
      new BufferAttribute(this.size, 1),
      new BufferAttribute(this.alpha, 1),
      new BufferAttribute(this.shape, 1),
    ];
    ['position', 'tint', 'size', 'alpha', 'shape'].forEach((name, index) =>
      this.geometry.setAttribute(name, this.attributes[index]),
    );
    this.material = new ShaderMaterial({
      uniforms: { scale: { value: 500 } },
      vertexShader: `
        attribute vec3 tint;
        attribute float size;
        attribute float alpha;
        attribute float shape;
        uniform float scale;
        varying vec3 vTint;
        varying float vAlpha;
        varying float vShape;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = alpha > 0.0 ? size * scale / -mv.z : 0.0;
          gl_Position = projectionMatrix * mv;
          vTint = tint;
          vAlpha = alpha;
          vShape = shape;
        }`,
      fragmentShader: `
        varying vec3 vTint;
        varying float vAlpha;
        varying float vShape;
        void main() {
          vec2 p = gl_PointCoord * 2.0 - 1.0;
          float r = length(p);
          float a;
          vec3 colour = vTint;
          if (vShape < 0.5) {
            // A soft puff, denser in the middle.
            a = pow(max(0.0, 1.0 - r), 1.6);
          } else if (vShape < 1.5) {
            // A crisp crumb with a lit top edge.
            a = 1.0 - smoothstep(0.78, 0.95, r);
            colour *= 0.82 + 0.3 * clamp(-p.y, 0.0, 1.0);
          } else {
            // A four-pointed star with a bright heart.
            float arms = max(1.0 - abs(p.x) * 6.0 - abs(p.y) * 0.9, 1.0 - abs(p.y) * 6.0 - abs(p.x) * 0.9);
            float core = 1.0 - smoothstep(0.0, 0.45, r);
            a = clamp(max(arms, core), 0.0, 1.0);
            colour = mix(colour, vec3(1.0), core * 0.7);
          }
          if (a < 0.01) discard;
          gl_FragColor = vec4(colour, a * vAlpha);
          #include <colorspace_fragment>
        }`,
      transparent: true,
      depthWrite: false,
    });
    this.points = new Points(this.geometry, this.material);
    this.points.frustumCulled = false;
    this.points.renderOrder = 20;
  }

  /** Device pixels per world unit at one unit from the camera. */
  setScale(scale: number) {
    this.material.uniforms['scale'].value = scale;
  }

  /**
   * Starts a particle at (x, y, z) moving at (vx, vy, vz) for `life` seconds. It grows by
   * `grow` times its size over its life, falls with `fall`, slows with `drag`, and sways
   * sideways by `curl` (world units per second) `rate` times a second, as steam curls.
   */
  spawn(
    t: number,
    shape: number,
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    life: number,
    size: number,
    color: Color,
    alpha = 1,
    grow = 0,
    fall = 0,
    drag = 0,
    curl = 0,
    rate = 0,
  ) {
    const slot = this.next;
    this.next = (this.next + 1) % this.capacity;
    const i3 = slot * 3;
    this.position[i3] = x;
    this.position[i3 + 1] = y;
    this.position[i3 + 2] = z;
    this.velocity[i3] = vx;
    this.velocity[i3 + 1] = vy;
    this.velocity[i3 + 2] = vz;
    this.tint[i3] = color.r;
    this.tint[i3 + 1] = color.g;
    this.tint[i3 + 2] = color.b;
    const s = slot * STATE;
    if (this.state[s + 1] < 0) this.alive++;
    this.state[s] = t;
    this.state[s + 1] = life;
    this.state[s + 2] = size;
    this.state[s + 3] = grow;
    this.state[s + 4] = fall;
    this.state[s + 5] = alpha;
    this.state[s + 6] = drag;
    this.state[s + 7] = curl;
    this.state[s + 8] = rate;
    this.state[s + 9] = (slot * 2.399) % (Math.PI * 2);
    this.shape[slot] = shape;
    this.size[slot] = shape === PUFF ? size * 0.4 : size;
    this.alpha[slot] = shape === PUFF ? 0 : alpha;
  }

  update(t: number, dt: number) {
    if (!this.alive) return;
    const { position, velocity, state, size, alpha, shape } = this;
    for (let slot = 0; slot < this.capacity; slot++) {
      const s = slot * STATE;
      const life = state[s + 1];
      if (life < 0) continue;
      const age = t - state[s];
      const p = age / life;
      if (p >= 1) {
        state[s + 1] = -1;
        alpha[slot] = 0;
        this.alive--;
        continue;
      }
      const i3 = slot * 3;
      const slow = state[s + 6] ? Math.exp(-state[s + 6] * dt) : 1;
      velocity[i3] *= slow;
      velocity[i3 + 1] = velocity[i3 + 1] * slow - state[s + 4] * dt;
      velocity[i3 + 2] *= slow;
      const sway = state[s + 7] ? Math.cos(age * state[s + 8] + state[s + 9]) * state[s + 7] : 0;
      position[i3] += (velocity[i3] + sway) * dt;
      position[i3 + 1] += velocity[i3 + 1] * dt;
      position[i3 + 2] += velocity[i3 + 2] * dt;
      const puff = shape[slot] === PUFF;
      // Puffs swell in from small; crumbs and stars keep their size, shrinking by `grow`.
      const swell = puff ? 0.4 + 0.6 * Math.min(1, p * 4) : 1;
      size[slot] = state[s + 2] * swell * Math.max(0.05, 1 + state[s + 3] * p);
      // Puffs fade in and out; the rest are bright at once and fade over their last half.
      const fade = puff ? Math.min(1, p * 6) * (1 - p) ** 1.4 : p < 0.5 ? 1 : 1 - (p - 0.5) / 0.5;
      alpha[slot] = state[s + 5] * fade;
    }
    for (const attribute of this.attributes) attribute.needsUpdate = true;
  }

  /** Clears every particle at once, for a world that starts over. */
  clear() {
    for (let slot = 0; slot < this.capacity; slot++) {
      this.state[slot * STATE + 1] = -1;
      this.alpha[slot] = 0;
    }
    this.alive = 0;
    this.attributes[3].needsUpdate = true;
  }

  dispose() {
    this.points.removeFromParent();
    this.geometry.dispose();
    this.material.dispose();
  }
}

/**
 * Flour dust hanging in the sunlight from the shop window: a fixed cloud of motes that drift
 * on the GPU, so they cost no work per frame beyond one uniform. Under calm motion they hold.
 */
export class DustMotes {
  readonly points: Points;
  private readonly geometry = new BufferGeometry();
  private readonly material: ShaderMaterial;

  constructor(count = 48) {
    const position = new Float32Array(count * 3);
    const seed = new Float32Array(count);
    // A deterministic scatter in a unit box, so the motes sit the same on every visit.
    for (let index = 0; index < count; index++) {
      const a = (index * 0.618034) % 1;
      const b = (index * 0.754877) % 1;
      const c = (index * 0.56984) % 1;
      position.set([a - 0.5, b - 0.5, (c - 0.5) * 0.4], index * 3);
      seed[index] = (index * 2.399) % (Math.PI * 2);
    }
    this.geometry.setAttribute('position', new BufferAttribute(position, 3));
    this.geometry.setAttribute('seed', new BufferAttribute(seed, 1));
    this.material = new ShaderMaterial({
      uniforms: { time: { value: 0 }, scale: { value: 500 }, size: { value: 0.05 } },
      vertexShader: `
        attribute float seed;
        uniform float time;
        uniform float scale;
        uniform float size;
        varying float vTwinkle;
        void main() {
          vec3 p = position;
          // A slow, lazy float: up a little, side to side, wrapping round the box.
          p.y = fract(p.y + 0.5 + time * 0.018 * (0.6 + 0.4 * sin(seed))) - 0.5;
          p.x += sin(time * 0.35 + seed * 3.0) * 0.04;
          vec4 world = modelMatrix * vec4(p, 1.0);
          vec4 mv = viewMatrix * world;
          gl_PointSize = size * (0.6 + 0.4 * sin(seed * 5.0)) * scale / -mv.z;
          gl_Position = projectionMatrix * mv;
          // Brighter near the middle of the shaft, twinkling softly as they turn.
          float edge = 1.0 - smoothstep(0.25, 0.5, abs(p.x));
          vTwinkle = edge * (0.55 + 0.45 * sin(time * 1.7 + seed * 4.0));
        }`,
      fragmentShader: `
        varying float vTwinkle;
        void main() {
          float r = length(gl_PointCoord * 2.0 - 1.0);
          float a = pow(max(0.0, 1.0 - r), 2.0) * vTwinkle;
          if (a < 0.01) discard;
          gl_FragColor = vec4(vec3(1.0, 0.95, 0.82), a * 0.9);
          #include <colorspace_fragment>
        }`,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    });
    this.points = new Points(this.geometry, this.material);
    this.points.frustumCulled = false;
    this.points.renderOrder = 6;
  }

  setScale(scale: number, size: number) {
    this.material.uniforms['scale'].value = scale;
    this.material.uniforms['size'].value = size;
  }

  update(t: number) {
    this.material.uniforms['time'].value = t;
  }

  dispose() {
    this.points.removeFromParent();
    this.geometry.dispose();
    this.material.dispose();
  }
}

/**
 * Soft textures painted once on a canvas: a round glow (warm light pools, blob shadows) and a
 * soft-edged rounded rectangle (the shadow a tray casts on the counter).
 */
export function softTextures() {
  const paint = (draw: (c: CanvasRenderingContext2D) => void) => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 128;
    const c = canvas.getContext('2d');
    if (c) draw(c);
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    return texture;
  };
  const glow = paint((c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.55)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
  const slab = paint((c) => {
    // Drawn off the canvas so only its blurred shadow lands on it: shadowBlur works on older
    // iPads, where the canvas `filter` does not.
    const away = 400;
    c.shadowColor = '#ffffff';
    c.shadowBlur = 16;
    c.shadowOffsetX = away;
    c.fillStyle = '#ffffff';
    c.beginPath();
    const [x, y, size, r] = [24 - away, 24, 80, 14];
    c.moveTo(x + r, y);
    c.arcTo(x + size, y, x + size, y + size, r);
    c.arcTo(x + size, y + size, x, y + size, r);
    c.arcTo(x, y + size, x, y, r);
    c.arcTo(x, y, x + size, y, r);
    c.fill();
  });
  // A shaft of light: bright along its middle and its top, fading out down its length.
  const shaft = paint((c) => {
    const across = c.createLinearGradient(0, 0, 128, 0);
    across.addColorStop(0, 'rgba(255,255,255,0)');
    across.addColorStop(0.5, 'rgba(255,255,255,1)');
    across.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = across;
    c.fillRect(0, 0, 128, 128);
    c.globalCompositeOperation = 'destination-in';
    const down = c.createLinearGradient(0, 0, 0, 128);
    down.addColorStop(0, 'rgba(255,255,255,0.9)');
    down.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = down;
    c.fillRect(0, 0, 128, 128);
  });
  return { glow, slab, shaft };
}
