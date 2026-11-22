import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Points,
  ShaderMaterial,
  SRGBColorSpace,
} from 'three';
import { pixelsPerUnit } from '../../shared/three/particles';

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
    // Sized against the drawing buffer as it is at each frame, as the stage changes its pixel ratio.
    this.points.onBeforeRender = (renderer, _scene, camera) => {
      this.material.uniforms['scale'].value = pixelsPerUnit(renderer, camera);
    };
  }

  /** How big a mote is, in world units. */
  setSize(size: number) {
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
