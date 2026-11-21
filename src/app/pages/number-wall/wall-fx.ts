import { BufferAttribute, BufferGeometry, Color, Points, ShaderMaterial, Vector3 } from 'three';

const CAPACITY = 220;
/** Floats of state per slot: age, life, size, grow, gravity, drag, shape, sway. */
const STRIDE = 8;
const SPARKLE = 1;
const PUFF = 0;

const PALETTES = {
  gold: ['#ffd23f', '#fff1a8', '#ff8fb8', '#ffffff'],
  ice: ['#9fe3ff', '#e6f6ff', '#6fb6ff', '#ffffff'],
  party: ['#ffd23f', '#fff1a8', '#ff8fb8', '#9fe3ff', '#c9a8ff', '#ffffff'],
} as const;
export type Palette = keyof typeof PALETTES;

/**
 * Every sparkle and dust puff of the Magic Wall in one draw call: the fairy's twinkles, the
 * puff under a landing brick, the motes that rise from a finished wall. A fixed ring of slots
 * is reused, so spawning allocates nothing; a full ring overwrites its oldest particle. Puffs
 * are soft discs, sparkles four-pointed stars, both drawn in the shader without a texture.
 */
export class WallFx {
  readonly points: Points;
  private readonly geometry = new BufferGeometry();
  private readonly material: ShaderMaterial;
  private readonly position = new Float32Array(CAPACITY * 3);
  private readonly tint = new Float32Array(CAPACITY * 3);
  private readonly size = new Float32Array(CAPACITY);
  private readonly alpha = new Float32Array(CAPACITY);
  private readonly shape = new Float32Array(CAPACITY);
  private readonly velocity = new Float32Array(CAPACITY * 3);
  private readonly state = new Float32Array(CAPACITY * STRIDE);
  private readonly attributes: BufferAttribute[];
  private readonly color = new Color();
  private readonly palettes = Object.fromEntries(
    Object.entries(PALETTES).map(([name, list]) => [name, list.map((hex) => new Color(hex))]),
  ) as Record<Palette, Color[]>;
  private next = 0;
  private alive = 0;
  private clock = 0;

  constructor() {
    for (let slot = 0; slot < CAPACITY; slot++) this.state[slot * STRIDE + 1] = -1;
    this.attributes = [
      new BufferAttribute(this.position, 3),
      new BufferAttribute(this.tint, 3),
      new BufferAttribute(this.size, 1),
      new BufferAttribute(this.alpha, 1),
      new BufferAttribute(this.shape, 1),
    ];
    ['position', 'tint', 'size', 'alpha', 'shape'].forEach((name, index) =>
      this.geometry.setAttribute(name, this.attributes[index]!),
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
          float a;
          vec3 color = vTint;
          if (vShape > 0.5) {
            // A four-pointed twinkle with a bright core.
            vec2 q = abs(p);
            float star = 1.0 - smoothstep(0.0, 0.16, q.x * q.y * 6.0 + max(q.x, q.y) * 0.18);
            float core = 1.0 - smoothstep(0.0, 0.38, length(p));
            a = clamp(star + core, 0.0, 1.0);
            color = mix(vTint, vec3(1.0), core * 0.6);
          } else {
            // A soft round puff, a little lighter on top.
            float d = length(p);
            a = (1.0 - smoothstep(0.55, 1.0, d)) * 0.85;
            color = vTint * (0.92 + 0.12 * (-p.y));
          }
          if (a * vAlpha < 0.01) discard;
          gl_FragColor = vec4(color, a * vAlpha);
          #include <colorspace_fragment>
        }`,
      transparent: true,
      depthWrite: false,
    });
    this.points = new Points(this.geometry, this.material);
    this.points.frustumCulled = false;
    this.points.renderOrder = 7;
  }

  /** Device pixels per world unit at one unit from the camera. */
  setScale(scale: number) {
    this.material.uniforms['scale']!.value = scale;
  }

  /** Twinkles that drift down from a wand. */
  sprinkle(at: Vector3, palette: Palette, count: number) {
    for (let i = 0; i < count; i++) {
      this.spawn(
        at.x,
        at.y,
        at.z,
        (Math.random() - 0.5) * 1.2,
        Math.random() * 0.6 - 0.2,
        (Math.random() - 0.5) * 0.6,
        0.8 + Math.random() * 0.5,
        0.16 + Math.random() * 0.14,
        this.pick(palette),
        -0.5,
        1.6,
        1.5,
        SPARKLE,
        0,
      );
    }
  }

  /** A puff of dust rolling out along the ground from under a brick that lands. */
  dust(at: Vector3, count: number, color = '#efe3cc', width = 1.3, scale = 1) {
    this.color.set(color);
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      const side = Math.cos(angle);
      this.spawn(
        at.x + side * width * 0.4,
        at.y,
        at.z + 0.1,
        side * (1.1 + Math.random() * 0.6),
        (0.25 + Math.random() * 0.45) * scale,
        (Math.abs(Math.sin(angle)) * 0.7 + 0.25) * scale,
        (0.6 + Math.random() * 0.3) * (0.5 + 0.5 * scale),
        (0.34 + Math.random() * 0.18) * scale,
        this.color,
        1.4,
        0.5,
        3.2,
        PUFF,
        0,
      );
    }
  }

  /** Motes that float up from a finished wall, swaying as they go. */
  rise(x: number, y: number, z: number, width: number, count: number) {
    for (let i = 0; i < count; i++) {
      this.spawn(
        x + (Math.random() - 0.5) * width,
        y + Math.random() * 0.4,
        z + Math.random() * 0.5,
        (Math.random() - 0.5) * 0.3,
        0.9 + Math.random() * 0.9,
        (Math.random() - 0.5) * 0.2,
        1.4 + Math.random() * 0.9,
        0.3 + Math.random() * 0.22,
        this.pick('party'),
        -0.3,
        -0.15,
        0.4,
        SPARKLE,
        1.5 + Math.random() * 2,
      );
    }
  }

  update(dt: number) {
    this.clock += dt;
    if (!this.alive) return;
    const { position, velocity, state, size, alpha } = this;
    for (let slot = 0; slot < CAPACITY; slot++) {
      const s = slot * STRIDE;
      const life = state[s + 1]!;
      if (life < 0) continue;
      const age = (state[s] = state[s]! + dt);
      const k = age / life;
      if (k >= 1) {
        state[s + 1] = -1;
        alpha[slot] = 0;
        this.alive--;
        continue;
      }
      const i3 = slot * 3;
      const drag = Math.max(0, 1 - state[s + 5]! * dt);
      velocity[i3 + 1] = velocity[i3 + 1]! - state[s + 4]! * dt;
      velocity[i3] = velocity[i3]! * drag;
      velocity[i3 + 1] = velocity[i3 + 1]! * drag;
      velocity[i3 + 2] = velocity[i3 + 2]! * drag;
      const sway = state[s + 7]!;
      position[i3] = position[i3]! + (velocity[i3]! + sway * 0.25 * Math.sin(age * sway)) * dt;
      position[i3 + 1] = position[i3 + 1]! + velocity[i3 + 1]! * dt;
      position[i3 + 2] = position[i3 + 2]! + velocity[i3 + 2]! * dt;
      size[slot] = state[s + 2]! * Math.max(0.05, 1 + state[s + 3]! * k);
      const twinkle = state[s + 6]! > 0.5 ? 0.75 + 0.25 * Math.sin(age * 22 + slot) : 1;
      alpha[slot] = (1 - k * k) * twinkle * Math.min(1, age * 20);
    }
    for (const attribute of this.attributes) {
      if (attribute.array !== this.tint && attribute.array !== this.shape)
        attribute.needsUpdate = true;
    }
  }

  dispose() {
    this.geometry.dispose();
    this.material.dispose();
  }

  private pick(palette: Palette): Color {
    const list = this.palettes[palette];
    return list[Math.floor(Math.random() * list.length)]!;
  }

  private spawn(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    life: number,
    size: number,
    color: Color,
    grow: number,
    gravity: number,
    drag: number,
    shape: number,
    sway: number,
  ) {
    const slot = this.next;
    this.next = (this.next + 1) % CAPACITY;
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
    this.shape[slot] = shape;
    const s = slot * STRIDE;
    if (this.state[s + 1]! < 0) this.alive++;
    this.state[s] = 0;
    this.state[s + 1] = life;
    this.state[s + 2] = size;
    this.state[s + 3] = grow;
    this.state[s + 4] = gravity;
    this.state[s + 5] = drag;
    this.state[s + 6] = shape;
    this.state[s + 7] = sway;
    this.size[slot] = size;
    this.alpha[slot] = 0;
    this.attributes[1]!.needsUpdate = true;
    this.attributes[4]!.needsUpdate = true;
  }
}
