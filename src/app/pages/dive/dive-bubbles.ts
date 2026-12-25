import {
  type BufferGeometry,
  Color,
  InstancedMesh,
  MeshStandardMaterial,
  Object3D,
  type ColorRepresentation,
} from 'three';

interface Bubble {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  size: number;
  age: number;
  life: number;
}

/** Air in the water: round, see-through, always on the way up. One draw for all of them. */
export class Bubbles extends InstancedMesh<BufferGeometry, MeshStandardMaterial> {
  private readonly pool: Bubble[];
  private next = 0;
  private readonly dummy = new Object3D();

  constructor(ball: BufferGeometry, count: number, color: ColorRepresentation) {
    super(
      ball,
      new MeshStandardMaterial({
        color,
        emissive: new Color(color).multiplyScalar(0.25),
        roughness: 0.05,
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
      }),
      count,
    );
    this.pool = Array.from({ length: count }, () => ({
      x: 0,
      y: 0,
      z: 0,
      vx: 0,
      vy: 0,
      size: 0,
      age: 1,
      life: 0,
    }));
    this.frustumCulled = false;
    this.step(0);
  }

  /** `size` is the radius; the speed wears off, and then it just rises. */
  blow(x: number, y: number, z: number, size: number, vx = 0, vy = 0) {
    const life = 1.8 + Math.random();
    const radius = size * (0.7 + Math.random() * 0.6);
    this.pool[this.next] = { x, y, z, vx, vy, size: radius, age: 0, life };
    this.next = (this.next + 1) % this.pool.length;
  }

  step(dt: number) {
    const { dummy } = this;
    this.pool.forEach((one, n) => {
      one.age += dt;
      const slow = Math.exp(-2 * dt);
      one.vx *= slow;
      one.vy = 1.3 + (one.vy - 1.3) * slow;
      one.x += (one.vx + Math.sin(one.age * 5 + n) * 0.22) * dt;
      one.y += one.vy * dt;
      const left = one.life - one.age;
      const size = left <= 0 ? 0 : one.size * Math.min(1, one.age * 6, left * 6);
      const wobble = 1 + Math.sin(one.age * 9 + n) * 0.07;
      dummy.position.set(one.x, one.y, one.z);
      dummy.scale.set(size * wobble, size / wobble, size);
      dummy.updateMatrix();
      this.setMatrixAt(n, dummy.matrix);
    });
    this.instanceMatrix.needsUpdate = true;
  }

  override dispose(): this {
    this.material.dispose();
    return super.dispose() as unknown as this;
  }
}
