import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  ColorRepresentation,
  DynamicDrawUsage,
  PerspectiveCamera,
  Points,
  ShaderMaterial,
  SRGBColorSpace,
  Vector2,
  WebGLRenderer,
} from 'three';
import { BurstOptions, BurstPool } from '../../shared/three/motion';

const VERTEX = /* glsl */ `
  attribute float size;
  attribute vec4 tint;
  uniform float scale;
  varying vec4 vTint;
  void main() {
    vTint = tint;
    vec4 view = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = size * scale / max(0.1, -view.z);
    gl_Position = projectionMatrix * view;
  }
`;

const FRAGMENT = /* glsl */ `
  uniform sampler2D map;
  varying vec4 vTint;
  void main() {
    vec4 dot = texture2D(map, gl_PointCoord);
    if (vTint.a * dot.a < 0.01) discard;
    gl_FragColor = vec4(vTint.rgb * dot.rgb, vTint.a * dot.a);
    #include <colorspace_fragment>
  }
`;

/**
 * Soft puffs of steam and smoke that swell as they rise and fade: the sparkly steam of a right
 * brew and the kind grey puff of a fizzle. One `Points` draw call for every puff, sized in
 * world units, reusing a fixed pool so nothing is allocated per puff or per frame.
 */
export class PuffCloud extends Points<BufferGeometry, ShaderMaterial> {
  readonly pool: BurstPool;
  private readonly tints: Float32Array;
  private readonly colors: Float32Array;
  private readonly sizes: Float32Array;
  private readonly base: Float32Array;
  private readonly tint = new Color();
  private readonly buffer = new Vector2();

  constructor(
    capacity = 48,
    private readonly rise = 0.9,
  ) {
    const pool = new BurstPool(capacity);
    const geometry = new BufferGeometry();
    const colors = new Float32Array(capacity * 4);
    const sizes = new Float32Array(capacity);
    geometry.setAttribute(
      'position',
      new BufferAttribute(pool.position, 3).setUsage(DynamicDrawUsage),
    );
    geometry.setAttribute('tint', new BufferAttribute(colors, 4).setUsage(DynamicDrawUsage));
    geometry.setAttribute('size', new BufferAttribute(sizes, 1).setUsage(DynamicDrawUsage));
    const material = new ShaderMaterial({
      uniforms: { map: { value: puffTexture() }, scale: { value: 400 } },
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      transparent: true,
      depthWrite: false,
    });
    super(geometry, material);
    this.pool = pool;
    this.colors = colors;
    this.sizes = sizes;
    this.tints = new Float32Array(capacity * 4);
    this.base = new Float32Array(capacity);
    this.frustumCulled = false;
    this.visible = false;
  }

  /** Lets `count` puffs of `color` rise from (x, y, z), each `size` units across at first. */
  puff(
    x: number,
    y: number,
    z: number,
    color: ColorRepresentation,
    count: number,
    size = 0.5,
    opacity = 0.7,
    options: BurstOptions = {},
  ) {
    const first = this.pool.emit(count, x, y, z, {
      speed: 0.6,
      life: 1.4,
      spread: 0.45,
      ...options,
    });
    this.tint.set(color);
    const n = Math.min(count, this.pool.capacity);
    for (let k = 0; k < n; k++) {
      const i = (first + k) % this.pool.capacity;
      this.tints[i * 4] = this.tint.r;
      this.tints[i * 4 + 1] = this.tint.g;
      this.tints[i * 4 + 2] = this.tint.b;
      this.tints[i * 4 + 3] = opacity;
      this.base[i] = size * (0.75 + ((i * 37) % 10) / 20);
    }
    this.visible = true;
  }

  /** Moves the puffs on; the pixel scale follows the renderer, whose pixel ratio may change. */
  update(dt: number, renderer: WebGLRenderer, camera: PerspectiveCamera) {
    if (!this.visible) return;
    renderer.getDrawingBufferSize(this.buffer);
    this.material.uniforms['scale']!.value =
      this.buffer.y / (2 * Math.tan((camera.fov * Math.PI) / 360));
    const { pool, colors, tints, sizes } = this;
    pool.step(dt, this.rise, 1.6);
    for (let i = 0; i < pool.capacity; i++) {
      const left = pool.remaining(i);
      const grown = 1 - left;
      colors[i * 4] = tints[i * 4]!;
      colors[i * 4 + 1] = tints[i * 4 + 1]!;
      colors[i * 4 + 2] = tints[i * 4 + 2]!;
      // Fades in quickly, then thins out as it swells.
      colors[i * 4 + 3] = left > 0 ? tints[i * 4 + 3]! * Math.min(1, grown * 6) * left : 0;
      sizes[i] = this.base[i]! * (0.6 + 1.5 * Math.sqrt(grown));
    }
    this.geometry.attributes['position']!.needsUpdate = true;
    this.geometry.attributes['tint']!.needsUpdate = true;
    this.geometry.attributes['size']!.needsUpdate = true;
    this.visible = pool.live > 0;
  }

  override dispose() {
    this.geometry.dispose();
    (this.material.uniforms['map']!.value as CanvasTexture).dispose();
    this.material.dispose();
    super.dispose();
  }
}

/** A cloudy blob: a soft disc with a few lumps, so a puff reads as smoke rather than a dot. */
function puffTexture(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const c = canvas.getContext('2d');
  if (c) {
    const lumps: [number, number, number][] = [
      [32, 34, 24],
      [22, 28, 14],
      [42, 26, 15],
      [30, 22, 13],
    ];
    for (const [x, y, r] of lumps) {
      const glow = c.createRadialGradient(x, y, 0, x, y, r);
      glow.addColorStop(0, 'rgba(255,255,255,0.75)');
      glow.addColorStop(0.6, 'rgba(255,255,255,0.4)');
      glow.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = glow;
      c.fillRect(0, 0, 64, 64);
    }
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}
