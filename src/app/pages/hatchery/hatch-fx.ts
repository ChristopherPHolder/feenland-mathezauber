import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  ColorRepresentation,
  DoubleSide,
  DynamicDrawUsage,
  InstancedMesh,
  MeshStandardMaterial,
  Object3D,
  Points,
  PointsMaterial,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
} from 'three';

/** A soft round glow, white in the middle. */
export function glowTexture(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const context = canvas.getContext('2d');
  if (context) {
    const glow = context.createRadialGradient(32, 32, 0, 32, 32, 32);
    glow.addColorStop(0, 'rgba(255,255,255,1)');
    glow.addColorStop(0.3, 'rgba(255,255,255,0.55)');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    context.fillStyle = glow;
    context.fillRect(0, 0, 64, 64);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

const pose = new Object3D();
const tint = new Color();

/**
 * Pieces of eggshell thrown out by a hatch: curved bits of the shell that tumble, bounce once
 * on the meadow and shrink away. One instanced mesh, so a hatch costs a single draw call, and
 * a fixed pool, so a hatch allocates nothing.
 */
export class ShellShards extends InstancedMesh<SphereGeometry, MeshStandardMaterial> {
  private readonly state: Float32Array;
  private live = 0;
  private static readonly STRIDE = 13;

  constructor(readonly capacity = 26) {
    // A curved patch of the egg's surface, centred so it spins round its middle.
    const geometry = new SphereGeometry(0.42, 3, 2, 0, 0.55, 1.1, 0.5);
    geometry.center();
    super(
      geometry,
      new MeshStandardMaterial({ roughness: 0.5, side: DoubleSide, color: '#ffffff' }),
      capacity,
    );
    this.state = new Float32Array(capacity * ShellShards.STRIDE);
    this.castShadow = true;
    this.frustumCulled = false;
    this.count = 0;
    for (let i = 0; i < capacity; i++) this.setColorAt(i, tint.set('#ffffff'));
  }

  /**
   * Throws `count` shards out of an egg whose break line is at height `y`, painted in the
   * shell's two colours. `power` scales how far they fly.
   */
  burst(
    y: number,
    shell: ColorRepresentation,
    spots: ColorRepresentation,
    count = 18,
    power = 1,
    random = Math.random,
  ) {
    const n = Math.min(count, this.capacity);
    for (let i = 0; i < n; i++) {
      const s = this.state.subarray(i * ShellShards.STRIDE, (i + 1) * ShellShards.STRIDE);
      const angle = (i / n) * Math.PI * 2 + random() * 0.5;
      const out = (1.1 + random() * 1.3) * power;
      s[0] = Math.cos(angle) * 0.3;
      s[1] = y + (random() - 0.3) * 0.18;
      s[2] = Math.sin(angle) * 0.3;
      s[3] = Math.cos(angle) * out;
      s[4] = (2.2 + random() * 1.8) * power;
      // Thrown a little towards the child, so the burst reads from the front.
      s[5] = Math.sin(angle) * out + 0.5 * power;
      s[6] = random() * 6;
      s[7] = random() * 6;
      s[8] = (random() - 0.5) * 18;
      s[9] = (random() - 0.5) * 18;
      s[10] = 0;
      s[11] = 1.2 + random() * 0.6;
      s[12] = 0.55 + random() * 0.6;
      this.setColorAt(i, tint.set(i % 3 === 0 ? spots : shell));
    }
    if (this.instanceColor) this.instanceColor.needsUpdate = true;
    this.live = n;
    this.count = n;
    this.visible = true;
  }

  update(dt: number) {
    if (!this.live) return;
    let alive = 0;
    for (let i = 0; i < this.live; i++) {
      const s = this.state.subarray(i * ShellShards.STRIDE, (i + 1) * ShellShards.STRIDE);
      s[10]! += dt;
      const age = s[10]!;
      const life = s[11]!;
      if (age < life) alive++;
      s[4]! -= 9 * dt;
      s[0]! += s[3]! * dt;
      s[1]! += s[4]! * dt;
      s[2]! += s[5]! * dt;
      // Bounce once on the meadow, then slide to a stop.
      if (s[1]! < 0.03 && s[4]! < 0) {
        s[1] = 0.03;
        s[4] = -s[4]! * 0.35;
        s[3]! *= 0.5;
        s[5]! *= 0.5;
        s[8]! *= 0.4;
        s[9]! *= 0.4;
      }
      s[6]! += s[8]! * dt;
      s[7]! += s[9]! * dt;
      const fade = age < life - 0.35 ? 1 : Math.max(0, (life - age) / 0.35);
      pose.position.set(s[0]!, s[1]!, s[2]!);
      pose.rotation.set(s[6]!, s[7]!, 0);
      // Each piece its own shape: some long splinters, some broad chips.
      pose.scale.set(
        s[12]! * fade * (0.6 + (i % 4) * 0.25),
        s[12]! * fade * (1.3 - (i % 3) * 0.3),
        s[12]! * fade,
      );
      pose.updateMatrix();
      this.setMatrixAt(i, pose.matrix);
    }
    this.instanceMatrix.needsUpdate = true;
    if (!alive) {
      this.live = 0;
      this.visible = false;
    }
  }

  override dispose() {
    this.geometry.dispose();
    this.material.dispose();
    return super.dispose();
  }
}

/**
 * Warm embers drifting up round the nest, like sparks from a hearth: a single `Points` with its
 * own fixed buffers, moved in place every frame. Calm motion holds them where they are.
 */
export class Motes extends Points<BufferGeometry, PointsMaterial> {
  private readonly seeds: Float32Array;
  private readonly colors: Float32Array;

  constructor(
    readonly total = 36,
    private readonly radius = 1.9,
    private readonly height = 2.2,
  ) {
    const positions = new Float32Array(total * 3);
    const colors = new Float32Array(total * 4);
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(positions, 3).setUsage(DynamicDrawUsage));
    geometry.setAttribute('color', new BufferAttribute(colors, 4).setUsage(DynamicDrawUsage));
    super(
      geometry,
      new PointsMaterial({
        // Painted rather than added: added light vanishes against the pale sky.
        size: 0.075,
        map: glowTexture(),
        vertexColors: true,
        transparent: true,
        depthWrite: false,
      }),
    );
    this.colors = colors;
    this.seeds = new Float32Array(total * 4);
    const palette = ['#ffb347', '#ff9a5c', '#ffd166', '#ff8cbf'].map((c) => new Color(c));
    for (let i = 0; i < total; i++) {
      // A golden-angle spiral spreads them evenly without clumps.
      const angle = i * 2.39996;
      const r = 0.35 + Math.sqrt((i + 0.5) / total) * (this.radius - 0.35);
      this.seeds[i * 4] = angle;
      this.seeds[i * 4 + 1] = r;
      this.seeds[i * 4 + 2] = (i * 0.618) % 1;
      this.seeds[i * 4 + 3] = 0.08 + ((i * 0.37) % 1) * 0.1;
      const color = palette[i % palette.length]!;
      colors[i * 4] = color.r;
      colors[i * 4 + 1] = color.g;
      colors[i * 4 + 2] = color.b;
    }
    this.frustumCulled = false;
    this.place(0, 0, true);
  }

  /** `warmth` (0..1) makes them brighter and rise faster; `calm` freezes them. */
  update(t: number, warmth: number, calm: boolean) {
    this.place(calm ? 0 : t, warmth, calm);
  }

  private place(t: number, warmth: number, calm: boolean) {
    const positions = this.geometry.attributes['position']!.array as Float32Array;
    const { seeds, colors, height } = this;
    for (let i = 0; i < this.total; i++) {
      const angle = seeds[i * 4]!;
      const r = seeds[i * 4 + 1]!;
      const offset = seeds[i * 4 + 2]!;
      const speed = seeds[i * 4 + 3]! * (1 + warmth * 0.8);
      // Each mote rises, sways and fades at the top, then starts again at the bottom.
      const u = (offset + t * speed) % 1;
      const sway = calm ? 0 : Math.sin(t * 0.9 + angle * 3) * 0.12;
      positions[i * 3] = Math.cos(angle + sway) * r;
      positions[i * 3 + 1] = 0.1 + u * height;
      positions[i * 3 + 2] = Math.sin(angle + sway) * r * 0.8;
      const twinkle = calm ? 0.8 : 0.65 + Math.sin(t * 3 + angle * 5) * 0.35;
      colors[i * 4 + 3] = Math.sin(u * Math.PI) * twinkle * (0.45 + warmth * 0.55);
    }
    this.geometry.attributes['position']!.needsUpdate = true;
    this.geometry.attributes['color']!.needsUpdate = true;
  }

  override dispose() {
    this.geometry.dispose();
    this.material.map?.dispose();
    this.material.dispose();
    super.dispose();
  }
}

/** A burst of light: a big soft glow that flares and fades, drawn over everything else. */
export class Flare extends Sprite {
  constructor(color: ColorRepresentation = '#fff4d6') {
    super(
      new SpriteMaterial({
        map: glowTexture(),
        color,
        blending: AdditiveBlending,
        depthWrite: false,
        depthTest: false,
        transparent: true,
        opacity: 0,
      }),
    );
    this.renderOrder = 10;
    this.visible = false;
  }

  /** `amount` from 0 (gone) to 1 (full); `size` in world units. */
  set(amount: number, size: number) {
    this.visible = amount > 0.005;
    this.material.opacity = Math.min(1, amount);
    this.scale.setScalar(size);
  }

  override dispose() {
    this.material.map?.dispose();
    this.material.dispose();
    super.dispose();
  }
}
