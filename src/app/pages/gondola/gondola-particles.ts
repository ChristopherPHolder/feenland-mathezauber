import {
  Color,
  DoubleSide,
  DynamicDrawUsage,
  InstancedMesh,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
} from 'three';

/**
 * Paper confetti that tumbles as it falls, all pieces in one instanced draw call with their own
 * colours. Slots are reused like the spark pool's.
 */
export class ConfettiPool {
  readonly mesh: InstancedMesh;
  private readonly geometry = new PlaneGeometry(0.24, 0.16);
  private readonly material = new MeshStandardMaterial({
    side: DoubleSide,
    roughness: 0.6,
    emissive: '#ffffff',
    emissiveIntensity: 0.15,
  });
  /** Per slot: x, y, z, vx, vy, vz, born, life, spin, phase. */
  private readonly state: Float32Array;
  private readonly dummy = new Object3D();
  private next = 0;
  private alive = 0;

  constructor(private readonly capacity = 160) {
    this.state = new Float32Array(capacity * 10);
    this.mesh = new InstancedMesh(this.geometry, this.material, capacity);
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.dummy.scale.setScalar(0);
    this.dummy.updateMatrix();
    const white = new Color('#ffffff');
    for (let slot = 0; slot < capacity; slot++) {
      this.state[slot * 10 + 7] = -1;
      this.mesh.setMatrixAt(slot, this.dummy.matrix);
      this.mesh.setColorAt(slot, white);
    }
  }

  spawn(
    t: number,
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    color: Color,
    life = 2.2,
  ) {
    const slot = this.next;
    this.next = (this.next + 1) % this.capacity;
    const s = slot * 10;
    if (this.state[s + 7] < 0) this.alive++;
    const state = this.state;
    state[s] = x;
    state[s + 1] = y;
    state[s + 2] = z;
    state[s + 3] = vx;
    state[s + 4] = vy;
    state[s + 5] = vz;
    state[s + 6] = t;
    state[s + 7] = life;
    state[s + 8] = 6 + (slot % 7);
    state[s + 9] = slot * 1.7;
    this.mesh.setColorAt(slot, color);
    this.mesh.instanceColor!.needsUpdate = true;
  }

  update(t: number, dt: number) {
    if (!this.alive) return;
    const { state, dummy } = this;
    for (let slot = 0; slot < this.capacity; slot++) {
      const s = slot * 10;
      if (state[s + 7] < 0) continue;
      const age = t - state[s + 6];
      if (age > state[s + 7] || age < 0) {
        state[s + 7] = -1;
        this.alive--;
        dummy.scale.setScalar(0);
      } else {
        // Paper falls fast at first, then flutters down slowly with air drag.
        const drag = Math.exp(-2.2 * dt);
        state[s + 3] *= drag;
        state[s + 5] *= drag;
        state[s + 4] = state[s + 4] * drag - 7 * dt;
        state[s] += state[s + 3] * dt + Math.sin(age * 5 + state[s + 9]) * 0.6 * dt;
        state[s + 1] += state[s + 4] * dt;
        state[s + 2] += state[s + 5] * dt;
        const spin = state[s + 8] * age + state[s + 9];
        dummy.position.set(state[s], state[s + 1], state[s + 2]);
        dummy.rotation.set(spin, spin * 0.7, spin * 0.3);
        const fade = Math.min(1, (state[s + 7] - age) * 3);
        dummy.scale.setScalar(fade);
      }
      dummy.updateMatrix();
      this.mesh.setMatrixAt(slot, dummy.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  clear() {
    this.dummy.scale.setScalar(0);
    this.dummy.updateMatrix();
    for (let slot = 0; slot < this.capacity; slot++) {
      this.state[slot * 10 + 7] = -1;
      this.mesh.setMatrixAt(slot, this.dummy.matrix);
    }
    this.alive = 0;
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  dispose() {
    this.mesh.removeFromParent();
    this.mesh.dispose();
    this.geometry.dispose();
    this.material.dispose();
  }
}
