import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  ColorRepresentation,
  DynamicDrawUsage,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  RingGeometry,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
} from 'three';
import { easeOut } from '../../shared/three/motion';
import { ParticleBurst } from '../../shared/three/particles';
import { Slosh } from './potion-slosh';

const RINGS = 12;
const SEGMENTS = 40;
const BUBBLES = 16;
const POPS = 10;
const WHITE = new Color('#ffffff');

export interface LiquidMotion {
  readonly calm: boolean;
  /** New bubbles per second. */
  readonly bubbles: number;
  /** How fast the swirl on the surface turns, in radians per second. */
  readonly swirl: number;
}

/**
 * The potion inside the cauldron: a surface that sloshes and ripples (see `Slosh`), rising at
 * the pot wall into a meniscus with a bright rim, a slow swirl painted into its glow, and
 * bubbles that swell on the surface and pop with a ring and a few droplets. Its colour is set
 * from outside so the world can blend what is poured in.
 */
export class PotionLiquid {
  readonly group = new Group();
  readonly slosh = new Slosh();
  readonly material: MeshStandardMaterial;
  private readonly surface: Mesh<BufferGeometry, MeshStandardMaterial>;
  private readonly positions: Float32Array;
  private readonly rim: Mesh<TorusGeometry, MeshBasicMaterial>;
  private readonly rimPivot = new Group();
  private readonly swirlMap: CanvasTexture;
  private readonly bubbles: InstancedMesh<SphereGeometry, MeshStandardMaterial>;
  private readonly pops: InstancedMesh<RingGeometry, MeshBasicMaterial>;
  readonly droplets = new ParticleBurst({ capacity: 72, size: 0.09, gravity: -7, drag: 0.6 });
  private readonly bubbleX = new Float32Array(BUBBLES);
  private readonly bubbleZ = new Float32Array(BUBBLES);
  private readonly bubbleBorn = new Float32Array(BUBBLES).fill(-10);
  private readonly bubbleLife = new Float32Array(BUBBLES);
  private readonly bubbleSize = new Float32Array(BUBBLES);
  private readonly popX = new Float32Array(POPS);
  private readonly popY = new Float32Array(POPS);
  private readonly popZ = new Float32Array(POPS);
  private readonly popBorn = new Float32Array(POPS).fill(-10);
  private readonly popScale = new Float32Array(POPS);
  private nextBubble = 0;
  private nextPop = 0;
  private due = 0;
  private wasCalm: boolean | undefined;
  private readonly matrix = new Matrix4();
  private readonly flat = new Matrix4().makeRotationX(-Math.PI / 2);
  private readonly shade = new Color();
  private readonly color = new Color();
  private readonly glint = new Color();

  constructor(
    readonly radius: number,
    readonly level: number,
  ) {
    this.swirlMap = swirlTexture();
    this.swirlMap.center.set(0.5, 0.5);
    this.material = new MeshStandardMaterial({
      color: '#8a5cc7',
      emissive: '#8a5cc7',
      emissiveMap: this.swirlMap,
      emissiveIntensity: 0.75,
      roughness: 0.22,
      metalness: 0.05,
    });
    const geometry = polarDisc(radius);
    this.positions = geometry.attributes['position']!.array as Float32Array;
    this.surface = new Mesh(geometry, this.material);
    this.surface.position.y = level;
    this.surface.frustumCulled = false;

    this.rim = new Mesh(
      new TorusGeometry(radius - 0.025, 0.024, 6, 64),
      new MeshBasicMaterial({
        color: '#ffffff',
        transparent: true,
        opacity: 0.6,
        blending: AdditiveBlending,
        depthWrite: false,
      }),
    );
    this.rim.rotation.x = Math.PI / 2;
    this.rimPivot.position.y = level + 0.045;
    this.rimPivot.add(this.rim);

    this.bubbles = new InstancedMesh(
      new SphereGeometry(1, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2),
      new MeshStandardMaterial({
        color: '#d9c6ff',
        emissive: '#7a52c7',
        emissiveIntensity: 0.45,
        roughness: 0.08,
        transparent: true,
        opacity: 0.85,
      }),
      BUBBLES,
    );
    this.bubbles.frustumCulled = false;
    this.pops = new InstancedMesh(
      new RingGeometry(0.75, 1, 24),
      new MeshBasicMaterial({ transparent: true, blending: AdditiveBlending, depthWrite: false }),
      POPS,
    );
    this.pops.frustumCulled = false;
    this.matrix.makeScale(0, 0, 0);
    for (let i = 0; i < BUBBLES; i++) this.bubbles.setMatrixAt(i, this.matrix);
    for (let i = 0; i < POPS; i++) {
      this.pops.setMatrixAt(i, this.matrix);
      this.pops.setColorAt(i, this.shade.setRGB(0, 0, 0));
    }
    this.group.add(this.surface, this.rimPivot, this.bubbles, this.pops, this.droplets);
  }

  /** Paints the potion; `glow` is how brightly it shines from within. */
  paint(color: Color, glow: number) {
    this.color.copy(color);
    this.material.color.copy(color);
    this.material.emissive.copy(color);
    this.material.emissiveIntensity = glow;
    this.bubbles.material.color.copy(color).lerp(WHITE, 0.55);
    this.bubbles.material.emissive.copy(color);
    this.rim.material.color.copy(color).lerp(WHITE, 0.65);
  }

  /** Height of the surface at (x, z) in the cauldron's space. */
  heightAt(x: number, z: number, t: number): number {
    return this.level + this.slosh.height(x, z, t, this.radius);
  }

  /** Something pours in at (x, z): rings spread, the potion sloshes and droplets fly up. */
  splash(x: number, z: number, t: number, color: ColorRepresentation, strength = 1) {
    this.slosh.drop(x, z, t, 0.07 * strength);
    this.slosh.kick(-x * 0.12 * strength, -z * 0.12 * strength);
    this.droplets.burst(
      { x, y: this.heightAt(x, z, t) + 0.05, z },
      color,
      Math.round(14 * strength),
      { speed: 2.4, spread: 0.3, life: 0.6 },
    );
    this.ring(x, this.heightAt(x, z, t) + 0.02, z, t, 0.55 * strength);
  }

  update(dt: number, t: number, motion: LiquidMotion) {
    const { calm } = motion;
    this.slosh.simmer = calm ? 0 : 1;
    this.slosh.step(dt);
    if (this.slosh.moving(t) || this.wasCalm !== calm) this.shape(t);
    this.rimPivot.rotation.z = Math.atan(this.slosh.tiltX.value);
    this.rimPivot.rotation.x = -Math.atan(this.slosh.tiltZ.value);
    this.swirlMap.rotation -= dt * motion.swirl;
    this.updateBubbles(dt, t, motion);
    this.updatePops(t);
    this.droplets.update(dt);
    this.wasCalm = calm;
  }

  /** Moves the surface's vertices to the slosh. */
  private shape(t: number) {
    const p = this.positions;
    for (let i = 0; i < p.length; i += 3) {
      p[i + 1] = this.slosh.height(p[i]!, p[i + 2]!, t, this.radius);
    }
    const geometry = this.surface.geometry;
    geometry.attributes['position']!.needsUpdate = true;
    geometry.computeVertexNormals();
  }

  private updateBubbles(dt: number, t: number, motion: LiquidMotion) {
    if (motion.calm) {
      // A few bubbles rest on a still potion.
      for (let i = 0; i < BUBBLES; i++) {
        const resting = i < 3;
        const x = resting ? [-0.45, 0.35, 0.05][i]! : 0;
        const z = resting ? [0.2, -0.3, 0.5][i]! : 0;
        const s = resting ? 0.09 : 0;
        this.matrix.makeScale(s, s * 0.85, s).setPosition(x, this.heightAt(x, z, t), z);
        this.bubbles.setMatrixAt(i, this.matrix);
        this.bubbleBorn[i] = -10;
      }
      this.bubbles.instanceMatrix.needsUpdate = true;
      return;
    }
    this.due += dt * motion.bubbles;
    while (this.due >= 1) {
      this.due -= 1;
      const i = this.nextBubble;
      this.nextBubble = (i + 1) % BUBBLES;
      const angle = Math.random() * Math.PI * 2;
      const r = Math.sqrt(Math.random()) * this.radius * 0.8;
      this.bubbleX[i] = Math.cos(angle) * r;
      this.bubbleZ[i] = Math.sin(angle) * r;
      this.bubbleBorn[i] = t;
      this.bubbleLife[i] = 0.6 + Math.random() * 0.7;
      this.bubbleSize[i] = 0.06 + Math.random() * 0.08;
    }
    for (let i = 0; i < BUBBLES; i++) {
      const age = t - this.bubbleBorn[i]!;
      const life = this.bubbleLife[i]!;
      const x = this.bubbleX[i]!;
      const z = this.bubbleZ[i]!;
      let s = 0;
      if (age >= 0 && age < life) {
        // Swells, stretches up a little just before it bursts.
        const grow = easeOut(age / life);
        s = this.bubbleSize[i]! * (0.3 + 0.7 * grow);
        const stretch = 0.8 + 0.35 * grow * grow;
        this.matrix.makeScale(s, s * stretch, s).setPosition(x, this.heightAt(x, z, t) - 0.01, z);
      } else if (age >= life && age < life + 0.5 && this.bubbleBorn[i]! > -10) {
        this.bubbleBorn[i] = -10;
        const y = this.heightAt(x, z, t);
        this.ring(x, y + 0.015, z, t, this.bubbleSize[i]! * 2.2);
        this.droplets.burst({ x, y: y + 0.05, z }, this.bubbles.material.color, 3, {
          speed: 1.1,
          spread: 0.25,
          life: 0.35,
        });
        this.slosh.drop(x, z, t, 0.012);
      }
      if (s === 0) this.matrix.makeScale(0, 0, 0);
      this.bubbles.setMatrixAt(i, this.matrix);
    }
    this.bubbles.instanceMatrix.needsUpdate = true;
  }

  /** A bright ring that spreads and fades where a bubble burst or a drop landed. */
  private ring(x: number, y: number, z: number, t: number, scale: number) {
    const i = this.nextPop;
    this.nextPop = (i + 1) % POPS;
    this.popX[i] = x;
    this.popY[i] = y;
    this.popZ[i] = z;
    this.popBorn[i] = t;
    this.popScale[i] = scale;
  }

  private updatePops(t: number) {
    for (let i = 0; i < POPS; i++) {
      const age = (t - this.popBorn[i]!) / 0.45;
      if (age < 0 || age >= 1) {
        this.matrix.makeScale(0, 0, 0);
        this.pops.setMatrixAt(i, this.matrix);
        continue;
      }
      const s = this.popScale[i]! * (0.3 + easeOut(age));
      this.matrix.makeScale(s, s, s).premultiply(this.flat);
      this.matrix.setPosition(this.popX[i]!, this.popY[i]!, this.popZ[i]!);
      this.pops.setMatrixAt(i, this.matrix);
      const fade = (1 - age) * 0.8;
      this.glint.copy(this.color).lerp(WHITE, 0.7).multiplyScalar(fade);
      this.pops.setColorAt(i, this.glint);
    }
    this.pops.instanceMatrix.needsUpdate = true;
    if (this.pops.instanceColor) this.pops.instanceColor.needsUpdate = true;
  }

  dispose() {
    this.surface.geometry.dispose();
    this.material.dispose();
    this.swirlMap.dispose();
    this.rim.geometry.dispose();
    this.rim.material.dispose();
    this.bubbles.geometry.dispose();
    this.bubbles.material.dispose();
    this.bubbles.dispose();
    this.pops.geometry.dispose();
    this.pops.material.dispose();
    this.pops.dispose();
    this.droplets.dispose();
  }
}

/** A flat disc made of rings of vertices, so the surface can bend anywhere. */
function polarDisc(radius: number): BufferGeometry {
  const count = 1 + RINGS * SEGMENTS;
  const positions = new Float32Array(count * 3);
  const uvs = new Float32Array(count * 2);
  uvs[0] = uvs[1] = 0.5;
  for (let ring = 1; ring <= RINGS; ring++) {
    const r = (ring / RINGS) * radius;
    for (let k = 0; k < SEGMENTS; k++) {
      const angle = (k / SEGMENTS) * Math.PI * 2;
      const i = 1 + (ring - 1) * SEGMENTS + k;
      positions[i * 3] = Math.cos(angle) * r;
      positions[i * 3 + 2] = Math.sin(angle) * r;
      uvs[i * 2] = 0.5 + (0.5 * Math.cos(angle) * r) / radius;
      uvs[i * 2 + 1] = 0.5 - (0.5 * Math.sin(angle) * r) / radius;
    }
  }
  const index: number[] = [];
  for (let k = 0; k < SEGMENTS; k++) index.push(0, 1 + ((k + 1) % SEGMENTS), 1 + k);
  for (let ring = 1; ring < RINGS; ring++) {
    for (let k = 0; k < SEGMENTS; k++) {
      const a = 1 + (ring - 1) * SEGMENTS + k;
      const b = 1 + (ring - 1) * SEGMENTS + ((k + 1) % SEGMENTS);
      const c = a + SEGMENTS;
      const d = b + SEGMENTS;
      index.push(a, b, c, b, d, c);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(positions, 3).setUsage(DynamicDrawUsage));
  geometry.setAttribute('uv', new BufferAttribute(uvs, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/** The glow of the potion: a soft spiral of brighter arms, which turns to make the potion swirl. */
function swirlTexture(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const c = canvas.getContext('2d');
  if (c) {
    c.fillStyle = 'rgb(165,165,165)';
    c.fillRect(0, 0, 128, 128);
    c.lineCap = 'round';
    for (let arm = 0; arm < 5; arm++) {
      c.beginPath();
      for (let step = 0; step <= 40; step++) {
        const k = step / 40;
        const angle = arm * ((Math.PI * 2) / 5) + k * Math.PI * 1.2;
        const r = 6 + k * 58;
        const x = 64 + Math.cos(angle) * r;
        const y = 64 + Math.sin(angle) * r;
        if (step === 0) c.moveTo(x, y);
        else c.lineTo(x, y);
      }
      c.strokeStyle = 'rgba(255,255,255,0.3)';
      c.lineWidth = 12;
      c.filter = 'blur(5px)';
      c.stroke();
    }
    c.filter = 'none';
    const core = c.createRadialGradient(64, 64, 0, 64, 64, 30);
    core.addColorStop(0, 'rgba(255,255,255,0.7)');
    core.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = core;
    c.fillRect(0, 0, 128, 128);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}
