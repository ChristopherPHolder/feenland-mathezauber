import {
  AdditiveBlending,
  BufferAttribute,
  CanvasTexture,
  Color,
  CustomBlending,
  DstColorFactor,
  OneFactor,
  ZeroFactor,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Shape,
  ShapeGeometry,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  type AmbientLight,
  type DirectionalLight,
  ShaderMaterial,
  type PerspectiveCamera,
} from 'three';
import { clamp01, smooth } from '../../shared/three/motion';
import { NO_SPREAD, type Spread } from '../../shared/three/spread';
import { DISTANCE, unproject, type Layout, type Rect } from './pasture-layout';
import { CLUMP_LOOKS, Kit, LAND, makeBush, makeClump, makeTree, noise } from './pasture-models';

/**
 * The sky by the height of the sun: day, afternoon, gold, sunset, dusk, night. Every step looks
 * different, so a glance at the hill tells how much of the time has gone.
 */
const SKIES = [
  { at: 1, top: '#79c7f2', low: '#e4f6ff', far: '#9fc9c6', near: '#a9cf93', light: '#fff3d8' },
  { at: 0.75, top: '#86c0ee', low: '#fff0c4', far: '#aec3c0', near: '#b2cc86', light: '#ffebbb' },
  { at: 0.5, top: '#8fb0e6', low: '#ffd48a', far: '#bdb0b6', near: '#bdbf74', light: '#ffd58c' },
  { at: 0.25, top: '#8a86cf', low: '#ffa869', far: '#a883a0', near: '#b09a63', light: '#ffb172' },
  { at: 0.09, top: '#5f559f', low: '#f0827c', far: '#7b6493', near: '#83846c', light: '#f0a08c' },
  { at: 0, top: '#2c2f68', low: '#7d6fb0', far: '#565590', near: '#5f7a78', light: '#b9c0f2' },
] as const;
type Tint = Omit<(typeof SKIES)[number], 'at'>;

function softDisc(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const context = canvas.getContext('2d')!;
  const glow = context.createRadialGradient(32, 32, 0, 32, 32, 32);
  glow.addColorStop(0, '#ffffffff');
  glow.addColorStop(0.4, '#ffffff88');
  glow.addColorStop(1, '#ffffff00');
  context.fillStyle = glow;
  context.fillRect(0, 0, 64, 64);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** How dark the shade of the far hills is on the meadow. */
const SHADE = 0.66;

/**
 * The shade of the hills the sun goes down behind. It starts at the far corner under the sun and
 * its edge, with the tops of trees along it, wanders over the whole hillside with the time that is
 * gone. Drawn over the finished picture, so the plot, the dragon and the sheep all get into it.
 */
function buildShade(): Mesh<PlaneGeometry, ShaderMaterial> {
  const material = new ShaderMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    // Multiplied with what is there, so the grass stays green in the shade.
    blending: CustomBlending,
    blendSrc: DstColorFactor,
    blendDst: ZeroFactor,
    blendSrcAlpha: ZeroFactor,
    blendDstAlpha: OneFactor,
    uniforms: { gone: { value: 0 }, dark: { value: 0 }, wide: { value: 1 } },
    vertexShader: `varying vec2 at;
      void main() { at = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `varying vec2 at;
      uniform float gone; uniform float dark; uniform float wide;
      void main() {
        float down = 1.0 - at.y;
        float way = (1.0 - at.x) * 0.72 + down * 0.28;
        float along = at.y + at.x * 0.3;
        float tops = 0.02 * sin(along * 7.0 + 1.0)
          + 0.034 * (0.5 - abs(fract(along * 9.0) - 0.5)) * (1.0 + sin(along * 23.0));
        float edge = gone * 1.14 - 0.1 + tops * wide;
        float shade = 1.0 - smoothstep(edge - 0.008, edge + 0.008, way);
        gl_FragColor = vec4(mix(vec3(1.0), vec3(0.5, 0.56, 0.78), shade * dark * smoothstep(0.0, 0.12, down)), 1.0);
      }`,
  });
  const mesh = new Mesh(new PlaneGeometry(1, 1), material);
  mesh.renderOrder = 60;
  mesh.frustumCulled = false;
  return mesh;
}

/** A line of far hills, drawn in pixels: a shape from `x` = 0 to `width`, its foot at 0. */
function ridge(width: number, high: number, seed: number, waves: number): ShapeGeometry {
  const shape = new Shape();
  function height(x: number): number {
    const t = (x / width) * Math.PI * waves + seed;
    return high * (0.55 + 0.3 * Math.sin(t) + 0.15 * Math.sin(t * 2.3 + seed));
  }
  shape.moveTo(-20, -60);
  for (let n = 0; n <= 40; n++) {
    const x = -20 + ((width + 40) * n) / 40;
    shape.lineTo(x, height(x));
  }
  shape.lineTo(width + 20, -60);
  return new ShapeGeometry(shape, 1);
}

/**
 * The hillside itself: the slope with its bushes, the ridge, and behind it far hills, clouds and
 * a sun that goes down with the time that is left. Shared by the game, the visit to the finished
 * meadows and the loading scene.
 */
export class Land {
  readonly root = new Group();
  private readonly sky: Mesh<PlaneGeometry, MeshBasicMaterial>;
  private readonly backdrop = new Group();
  private readonly hill = new Group();
  private readonly far = new MeshBasicMaterial({ toneMapped: false });
  private readonly near = new MeshBasicMaterial({ toneMapped: false });
  private readonly disc: Sprite;
  private readonly halo: Sprite;
  private readonly moon: Sprite;
  private readonly stars = new Group();
  private readonly shade = buildShade();
  private readonly drift: Mesh[] = [];
  private readonly ground = new MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
  private readonly texture = softDisc();
  private readonly round: CanvasTexture;
  private readonly mixed: Record<keyof Tint, Color> = {
    top: new Color(),
    low: new Color(),
    far: new Color(),
    near: new Color(),
    light: new Color(),
  };
  /** How dark it is, 0 to 1. */
  night = 0;
  private high = 1;
  private crest = 100;
  private width = 366;
  /** How far the picture goes on beside the box, in pixels. */
  private around = NO_SPREAD;

  constructor(
    private readonly kit: Kit,
    private readonly sun: DirectionalLight,
    private readonly fill: AmbientLight,
  ) {
    this.sky = new Mesh(
      new PlaneGeometry(1, 1, 1, 8),
      new MeshBasicMaterial({ vertexColors: true, toneMapped: false, depthWrite: false }),
    );
    this.sky.geometry.setAttribute(
      'color',
      new BufferAttribute(new Float32Array(this.sky.geometry.attributes['position'].count * 3), 3),
    );
    this.round = discTexture();
    const sprite = (map: CanvasTexture, color: string, glow = false) =>
      new Sprite(
        new SpriteMaterial({
          map,
          color,
          toneMapped: false,
          depthWrite: false,
          ...(glow ? { blending: AdditiveBlending } : {}),
        }),
      );
    this.disc = sprite(this.round, '#ffdf6b');
    this.halo = sprite(this.texture, '#ffcf6b', true);
    this.halo.material.opacity = 0.75;
    this.moon = sprite(this.round, '#fff6d6');
    for (let n = 0; n < 34; n++) {
      const star = sprite(this.texture, '#fff8dc');
      star.position.set(noise(n), noise(n + 50), 0);
      star.scale.setScalar(2.5 + noise(n + 9) * 4);
      this.stars.add(star);
    }
    this.root.add(this.hill, this.backdrop);
    this.tint(1);
  }

  /** Builds the slope for this screen, and as far `around` it as the page shows of it. */
  layout(
    at: Layout,
    camera: PerspectiveCamera,
    keep: readonly Rect[] = [],
    around: Spread = NO_SPREAD,
  ) {
    const { kit, backdrop, hill } = this;
    this.crest = at.crest;
    this.width = at.width;
    this.around = around;
    this.clear(hill);
    this.clear(backdrop, [this.sky, this.disc, this.halo, this.moon, this.stars, this.shade]);

    // The backdrop hangs far behind the hill, measured in pixels from the top left corner.
    const depth = DISTANCE + 90;
    const unit = depth / (at.scale * DISTANCE);
    backdrop.quaternion.copy(camera.quaternion);
    backdrop.scale.setScalar(unit);
    backdrop.position
      .set(-at.cx * unit, at.cy * unit, -depth)
      .applyQuaternion(camera.quaternion)
      .add(camera.position);
    const { crest, width } = this;
    const from = -around.left;
    const full = width + around.left + around.right;
    const below = 70;
    const above = around.top + 10;
    this.sky.scale.set(full + 40, crest + below + above, 1);
    this.sky.position.set(from + full / 2, (above - crest - below) / 2, -8);
    this.sky.renderOrder = -10;
    const big = Math.max(0.6, Math.min(1.5, crest / 90));
    const farHills = new Mesh(ridge(full, 34 * big, 1.3, (2.2 * full) / width), this.far);
    farHills.position.set(from, -crest + 6 * big, -5);
    const nearHills = new Mesh(ridge(full, 22 * big, 4.1, (3.1 * full) / width), this.near);
    nearHills.position.set(from, -crest - 2, -3);
    backdrop.add(this.sky, this.stars, this.halo, this.disc, this.moon, farHills, nearHills);
    const ground = at.height + around.bottom - crest;
    this.shade.scale.set(full, ground, 1);
    this.shade.position.set(from + full / 2, -crest - ground / 2, 0);
    this.shade.material.uniforms['wide']!.value = Math.min(1.6, 700 / full);
    backdrop.add(this.shade);
    this.stars.scale.set(width, -crest, 1);
    this.stars.children.forEach((star, n) => {
      const size = 2.5 + noise(n + 9) * 4;
      star.scale.set(size / width, size / crest, 1);
    });
    this.drift.length = 0;
    const clouds = Math.max(2, Math.round(full / 260));
    for (let n = 0; n < clouds; n++) {
      const cloud = this.cloud(n);
      const size = (13 + noise(n + 4) * 9) * big;
      cloud.scale.setScalar(size);
      cloud.position.set(
        from + full * ((n + 0.25 + noise(n) * 0.5) / clouds),
        -crest * (0.16 + noise(n + 7) * 0.3),
        // Behind the sun, so it stays round.
        -7.6,
      );
      backdrop.add(cloud);
      this.drift.push(cloud);
    }

    // The slope reaches from below the screen up to the ridge and falls away behind it.
    const foot = at.height + around.bottom;
    const left = unproject(at, from, at.height * 0.5).x;
    const right = unproject(at, from + full, at.height * 0.5).x;
    const front = unproject(at, 0, foot).z + 2;
    const back = unproject(at, 0, crest).z;
    const wide = right - left + 6;
    const middle = (left + right) / 2;
    const geometry = new PlaneGeometry(wide, front - back + 8, 72, 60).rotateX(-Math.PI / 2);
    geometry.translate(middle, 0, (front + back - 8) / 2);
    const place = geometry.attributes['position'];
    const colors: number[] = [];
    const [light, dark, base] = [LAND.hillLight, LAND.hillDark, LAND.hill].map((c) => new Color(c));
    const color = new Color();
    const roomX = at.grid.cols / 2 + 0.55;
    const roomZ = at.grid.rows / 2 + 0.5;
    for (let n = 0; n < place.count; n++) {
      const x = place.getX(n);
      const z = place.getZ(n);
      // Flat where the plot lies, rolling round it.
      const away = Math.max(Math.abs(x) - roomX, Math.abs(z) - roomZ, 0);
      const roll =
        smooth(away / 1.6) *
        (0.13 * Math.sin(x * 0.9 + z * 0.35) + 0.1 * Math.sin(z * 1.1 - x * 0.4 + 2) - 0.05);
      const over = back + 0.35 * Math.sin(x * 0.55 + 1) + 0.18 * Math.sin(x * 1.4) - z;
      place.setY(n, roll - (over > 0 ? over * over * 0.55 + over * 0.9 : 0));
      const spot = 0.5 + 0.5 * Math.sin(x * 1.7 + Math.sin(z * 1.3) * 1.4) * Math.sin(z * 1.9 + 1);
      color.copy(base).lerp(spot > 0.5 ? light : dark, Math.abs(spot - 0.5) * 0.9);
      color.lerp(light, clamp01(1 - away / 0.5) * 0.35);
      colors.push(color.r, color.g, color.b);
    }
    geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
    geometry.computeVertexNormals();
    const slope = new Mesh(geometry, this.ground);
    slope.receiveShadow = true;
    slope.position.y = -0.02;
    hill.add(slope);

    // Bushes, trees and flowers wherever nothing else needs the room.
    const free = (px: number, py: number, margin: number) => {
      const { x, z } = unproject(at, px, py);
      if (Math.abs(x) < roomX + margin && Math.abs(z) < roomZ + margin) return null;
      const { dragon, bubble } = at;
      if (
        Math.abs(px - dragon.x) < dragon.size * 0.72 &&
        py > dragon.y - dragon.size * 0.8 &&
        py < dragon.y + dragon.size * 0.5
      )
        return null;
      if (at.wide && px < bubble.x + bubble.width && py < bubble.y + bubble.height * 0.8)
        return null;
      for (const box of keep)
        if (
          px > box.x - margin * at.scale &&
          px < box.x + box.width + margin * at.scale &&
          py > box.y &&
          py < box.y + box.height + margin * at.scale * 1.5
        )
          return null;
      return { x, z };
    };
    const put = (mesh: Mesh, spot: { x: number; z: number }, size: number) => {
      mesh.position.set(spot.x, 0, spot.z);
      mesh.scale.setScalar(size);
      mesh.castShadow = true;
      hill.add(mesh);
    };
    const step = Math.max(34, at.scale * 0.62);
    // The clumps are many: one draw for all that look alike.
    const clumps: Matrix4[][] = Array.from({ length: CLUMP_LOOKS }, () => []);
    let n = 0;
    for (let py = crest + 4; py < foot + step * 0.6; py += step * 0.8)
      for (let px = from - step * 0.4; px < from + full + step; px += step) {
        n++;
        const spot = free(
          px + (noise(n) - 0.5) * step * 0.8,
          py + (noise(n + 31) - 0.5) * step * 0.5,
          0.35,
        );
        if (!spot || noise(n + 77) < 0.42) continue;
        const size = 0.7 + noise(n + 5) * 0.5;
        clumps[n % CLUMP_LOOKS].push(
          new Matrix4().makeScale(size, size, size).setPosition(spot.x, 0, spot.z),
        );
      }
    for (const [look, places] of clumps.entries()) {
      if (!places.length) continue;
      const { geometry, material } = makeClump(kit, look);
      const mesh = new InstancedMesh(geometry, material, places.length);
      places.forEach((place, index) => mesh.setMatrixAt(index, place));
      mesh.castShadow = true;
      mesh.frustumCulled = false;
      hill.add(mesh);
    }
    const trees = Math.max(3, Math.round(full / 150));
    for (let k = 0; k < trees; k++) {
      const px = from + full * ((k + 0.5 + (noise(k + 60) - 0.5) * 0.7) / trees);
      const spot = free(px, crest + 7 + noise(k + 3) * 6, 0.2);
      if (!spot) continue;
      const height = (46 + noise(k + 12) * 20) * big;
      if (k % 3 === 1) put(makeBush(kit, k), spot, (height / at.scale) * 1.1);
      else put(makeTree(kit, k), spot, (height / at.scale) * 1.05);
    }
    for (const [k, [sx, sy]] of [
      [0.03, 0.55],
      [0.97, 0.4],
      [0.96, 0.97],
      [0.04, 0.98],
    ].entries()) {
      const spot = free(width * sx, at.height * sy, 0.4);
      if (spot) put(makeBush(kit, k + 1), spot, 0.95);
    }
  }

  private cloud(look: number): Mesh {
    const shape = this.kit.shape(`sky-cloud-${look % 2}`, () => {
      const parts = [
        [-1.1, 0.25, 0.42],
        [-0.45, 0.45, 0.62],
        [0.35, 0.38 + (look % 2) * 0.12, 0.7],
        [1.05, 0.2, 0.42],
      ];
      return new ShapeGeometry(
        parts.map(([x, y, r]) => {
          const puff = new Shape();
          puff.absarc(x, y, r, 0, Math.PI * 2);
          return puff;
        }),
        14,
      );
    });
    return new Mesh(shape, this.white);
  }
  private readonly white = new MeshBasicMaterial({ color: '#ffffff', toneMapped: false });

  /** Paints sky, hills and light for this much sun: 1 is day, 0 is night. */
  tint(share: number) {
    this.high = clamp01(share);
    const after = Math.max(
      1,
      SKIES.findIndex(({ at }) => at <= this.high),
    );
    const [a, b] = [SKIES[after - 1], SKIES[after]];
    const mix = clamp01((a.at - this.high) / (a.at - b.at));
    const other = new Color();
    for (const key of ['top', 'low', 'far', 'near', 'light'] as const)
      this.mixed[key].set(a[key]).lerp(other.set(b[key]), mix);
    const { top, low, far, near, light } = this.mixed;
    const paint = this.sky.geometry.attributes['color'] as BufferAttribute;
    const place = this.sky.geometry.attributes['position'];
    for (let n = 0; n < paint.count; n++) {
      other.copy(low).lerp(top, clamp01((place.getY(n) + 0.18) / 0.6));
      paint.setXYZ(n, other.r, other.g, other.b);
    }
    paint.needsUpdate = true;
    this.far.color.copy(far);
    this.near.color.copy(near);
    this.white.color.set('#ffffff').lerp(low, 0.25 + 0.5 * (1 - this.high));
    this.sun.color.copy(light);
    this.sun.intensity = 0.95 + 1.65 * smooth(this.high * 1.35);
    this.fill.intensity = 0.5 + 0.6 * smooth(this.high * 1.6);
    this.fill.color.set('#e6efff').lerp(other.set('#8f9cff'), 1 - smooth(this.high * 1.9));
    const night = 1 - smooth(this.high / 0.1);
    this.night = night;
    // By day there is none, and by night all of it is dark anyway.
    this.shade.visible = this.high < 1 && night < 1;
    const { gone, dark } = this.shade.material.uniforms;
    gone!.value = 1 - this.high;
    dark!.value = SHADE * (1 - night);
    this.stars.visible = this.moon.visible = night > 0.02;
    this.stars.children.forEach((star) => ((star as Sprite).material.opacity = night));
    this.moon.material.opacity = night;
  }

  /** The clouds drift, unless everything is to keep still; the sun follows the tint. */
  update(dt: number, calm: boolean) {
    const { crest, width, high } = this;
    const size = Math.max(26, Math.min(64, crest * 0.42));
    // From high in the sky down behind the far hills.
    const y = -crest * (0.28 + 0.97 * (1 - high));
    this.disc.position.set(width * 0.84, y, -6);
    this.disc.scale.setScalar(size * (1 + 0.6 * (1 - high)));
    this.disc.material.color.set('#ffe07a').lerp(new Color('#ff8f4d'), 1 - high);
    this.halo.position.set(width * 0.84, y, -7);
    this.halo.scale.setScalar(size * (3.4 + 2.6 * (1 - high)));
    this.moon.position.set(width * 0.72, -crest * 0.36, -6);
    this.moon.scale.setScalar(size * 0.8);
    if (!calm)
      for (const [n, cloud] of this.drift.entries()) {
        cloud.position.x += (n % 2 ? 2 : 3) * dt * (width / 800);
        if (cloud.position.x > width + this.around.right + 60)
          cloud.position.x = -this.around.left - 60;
      }
  }

  private clear(group: Group, keep: readonly object[] = []) {
    for (const child of [...group.children]) {
      child.removeFromParent();
      if (keep.includes(child) || !(child instanceof Mesh)) continue;
      // Baked and shared shapes belong to the kit; ridges and the slope were made here.
      if (child.geometry instanceof ShapeGeometry && !this.drift.includes(child))
        child.geometry.dispose();
      if (child.geometry instanceof PlaneGeometry) child.geometry.dispose();
      if (child instanceof InstancedMesh) child.dispose();
    }
  }
  dispose() {
    this.clear(this.hill);
    this.clear(this.backdrop, []);
    this.texture.dispose();
    this.round.dispose();
    for (const material of [this.far, this.near, this.ground, this.white, this.shade.material])
      material.dispose();
  }
}

function discTexture(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const context = canvas.getContext('2d')!;
  context.fillStyle = '#fff';
  context.beginPath();
  context.arc(64, 64, 60, 0, Math.PI * 2);
  context.fill();
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}
