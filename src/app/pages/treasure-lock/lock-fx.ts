import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DoubleSide,
  DynamicDrawUsage,
  Euler,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  OctahedronGeometry,
  Points,
  PointsMaterial,
  Quaternion,
  SRGBColorSpace,
  Vector3,
} from 'three';
import { seeded, softGlow } from './lock-cave';
import { Ground, Spill } from './lock-spill';

const GEM_COLORS = ['#ff7ac8', '#6fe0ff', '#8cf08c', '#c792ff', '#ffd23f'];

/**
 * The treasure that bursts from an opened chest: gold coins and bright gems, drawn as two
 * instanced meshes (two draw calls however many fly). Call `spill()` on the event and
 * `update(dt)` every frame; `clear()` when the next lock comes.
 */
export class TreasureSpill extends Group {
  private readonly coins: Spill;
  private readonly gems: Spill;
  private readonly coinMesh: InstancedMesh;
  private readonly gemMesh: InstancedMesh;
  private readonly random = seeded(11);
  private readonly pose = new Matrix4();
  private readonly euler = new Euler();
  private readonly rotation4 = new Quaternion();
  private readonly at = new Vector3();
  private readonly size = new Vector3(1, 1, 1);
  private readonly tint = new Color();
  private dirty = false;

  constructor(ground: Ground) {
    super();
    this.coins = new Spill(44, ground, 0.02);
    this.gems = new Spill(10, ground, 0.1);
    this.coinMesh = new InstancedMesh(
      new CylinderGeometry(0.12, 0.12, 0.04, 16),
      new MeshStandardMaterial({
        color: '#ffcf33',
        metalness: 0.65,
        roughness: 0.28,
        emissive: '#6a4400',
      }),
      this.coins.capacity,
    );
    this.gemMesh = new InstancedMesh(
      new OctahedronGeometry(0.13),
      new MeshStandardMaterial({
        color: '#ffffff',
        roughness: 0.12,
        metalness: 0.2,
        emissive: '#222',
      }),
      this.gems.capacity,
    );
    for (let i = 0; i < this.gems.capacity; i++)
      this.gemMesh.setColorAt(i, this.tint.set(GEM_COLORS[i % GEM_COLORS.length]!));
    for (const mesh of [this.coinMesh, this.gemMesh]) {
      mesh.instanceMatrix.setUsage(DynamicDrawUsage);
      mesh.count = 0;
      mesh.castShadow = true;
      mesh.frustumCulled = false;
    }
    this.add(this.coinMesh, this.gemMesh);
  }

  /** Throws the treasure out of a chest at (x, y, z); a big chest throws more, further. */
  spill(x: number, y: number, z: number, big: boolean, calm: boolean) {
    const reach = big ? 1.2 : 1;
    this.coins.throw(big ? 40 : 26, x, y, z, this.random, calm, reach);
    this.gems.throw(big ? 9 : 5, x, y + 0.1, z, this.random, calm, reach * 0.9);
    this.dirty = true;
  }

  update(dt: number) {
    if (!this.dirty) return;
    const coinsMoving = this.coins.step(dt);
    const gemsMoving = this.gems.step(dt, -10);
    this.draw(this.coins, this.coinMesh);
    this.draw(this.gems, this.gemMesh);
    // Keep drawing a moment after landing, while the pieces roll flat.
    this.dirty = coinsMoving || gemsMoving || this.settling-- > 0;
    if (coinsMoving || gemsMoving) this.settling = 30;
  }
  private settling = 0;

  empty() {
    this.coins.clear();
    this.gems.clear();
    this.coinMesh.count = 0;
    this.gemMesh.count = 0;
    this.dirty = false;
  }

  private draw(spill: Spill, mesh: InstancedMesh) {
    let count = 0;
    for (let i = 0; i < spill.capacity; i++) {
      if (!spill.state[i]) continue;
      const p = i * 3;
      this.at.set(spill.position[p]!, spill.position[p + 1]!, spill.position[p + 2]!);
      this.euler.set(spill.turn[p]!, spill.turn[p + 1]!, spill.turn[p + 2]!);
      this.rotation4.setFromEuler(this.euler);
      this.pose.compose(this.at, this.rotation4, this.size);
      mesh.setMatrixAt(count, this.pose);
      if (mesh === this.gemMesh)
        mesh.setColorAt(count, this.tint.set(GEM_COLORS[i % GEM_COLORS.length]!));
      count++;
    }
    mesh.count = count;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }
}

/**
 * Dust drifting through the torchlight: one `Points` draw call, moved in place each frame.
 * Under calm motion it hangs still.
 */
export class DustMotes extends Points<BufferGeometry, PointsMaterial> {
  private readonly home: Float32Array;
  private readonly phase: Float32Array;
  private readonly positions: Float32Array;

  constructor(count = 70) {
    const random = seeded(23);
    const home = new Float32Array(count * 3);
    const phase = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      home[i * 3] = (random() - 0.5) * 13;
      home[i * 3 + 1] = 0.4 + random() * 4.2;
      home[i * 3 + 2] = -5.5 + random() * 9;
      phase[i] = random() * 100;
    }
    const positions = home.slice();
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(positions, 3).setUsage(DynamicDrawUsage));
    super(
      geometry,
      new PointsMaterial({
        color: '#ffd9a0',
        size: 0.07,
        map: softGlow(),
        transparent: true,
        opacity: 0.7,
        blending: AdditiveBlending,
        depthWrite: false,
      }),
    );
    this.home = home;
    this.phase = phase;
    this.positions = positions;
    this.frustumCulled = false;
  }

  update(t: number, calm: boolean) {
    if (calm) return;
    const { home, phase, positions } = this;
    for (let i = 0; i < phase.length; i++) {
      const s = phase[i]!;
      const p = i * 3;
      positions[p] = home[p]! + Math.sin(t * 0.13 + s) * 0.6;
      // Rise slowly and wrap round, so the dust keeps floating up through the light.
      positions[p + 1] = 0.3 + ((home[p + 1]! + t * 0.08 + Math.sin(t * 0.4 + s) * 0.1) % 4.6);
      positions[p + 2] = home[p + 2]! + Math.cos(t * 0.11 + s * 1.3) * 0.5;
    }
    this.geometry.attributes['position']!.needsUpdate = true;
  }
}

/** A soft shaft of golden light rising from an opened chest. Fade it with `material.opacity`. */
export function lightShaft(): Mesh<CylinderGeometry, MeshBasicMaterial> {
  const canvas = document.createElement('canvas');
  canvas.width = 4;
  canvas.height = 64;
  const c = canvas.getContext('2d');
  if (c) {
    const fade = c.createLinearGradient(0, 0, 0, 64);
    fade.addColorStop(0, 'rgba(255,255,255,0)');
    fade.addColorStop(0.7, 'rgba(255,255,255,0.55)');
    fade.addColorStop(1, 'rgba(255,255,255,1)');
    c.fillStyle = fade;
    c.fillRect(0, 0, 4, 64);
  }
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  const shaft = new Mesh(
    new CylinderGeometry(0.75, 0.48, 3, 24, 1, true).translate(0, 1.5, 0),
    new MeshBasicMaterial({
      color: '#ffd76a',
      map,
      transparent: true,
      opacity: 0,
      blending: AdditiveBlending,
      depthWrite: false,
      side: DoubleSide,
    }),
  );
  shaft.visible = false;
  return shaft;
}
