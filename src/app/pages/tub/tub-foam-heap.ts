import {
  Color,
  DynamicDrawUsage,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  type Object3D,
  SphereGeometry,
} from 'three';
import { approach } from '../../shared/three/motion';
import { type ParticleSystem, ParticleShape } from '../../shared/three/particles';
import type { Board } from './tub-boards';
import { FOAM, foamAt, type FoamBall, foamHeap } from './tub-foam';
import type { TubLayout } from './tub-layout';
import { BACK } from './tub-props';

/** The foam in the 3D bath: one draw for the whole heap. */
export class FoamHeap {
  private readonly shape = new SphereGeometry(1, 14, 10);
  private readonly paint = new MeshStandardMaterial({ roughness: 0.55, emissive: '#8fa9c8', emissiveIntensity: 0.16 }); // prettier-ignore
  private readonly mesh = new InstancedMesh(this.shape, this.paint, 170);
  private readonly matrix = new Matrix4();
  private readonly tint = new Color();
  private balls: readonly FoamBall[] = [];
  private level = 0;
  private due = 0;

  constructor(private readonly fx: ParticleSystem) {
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.receiveShadow = true;
    this.mesh.count = 0;
  }
  /** The bath has another size or another board. */
  settle(into: Object3D, at: TubLayout, board: Board) {
    this.balls = foamHeap(at, board);
    this.balls.forEach(({ tone }, n) => this.mesh.setColorAt(n, this.tint.set(FOAM[tone])));
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    into.add(this.mesh);
  }
  update(gone: number, dt: number, t: number, calm: boolean) {
    const { mesh, balls, matrix } = this;
    const sinks = gone < this.level - 0.02;
    this.level = calm ? gone : approach(this.level, gone, sinks ? 3.2 : 4, dt);
    if (this.level < 0.004) this.level = gone;
    mesh.count = this.level > 0.004 ? balls.length : 0;
    mesh.visible = mesh.count > 0;
    if (!mesh.visible) return;
    balls.forEach((ball, n) => {
      const { y, size } = foamAt(ball, this.level);
      const swell = calm ? 1 : 1 + Math.sin(t * 1.4 + n * 1.7) * 0.035;
      const r = Math.max(0.001, size * swell);
      matrix.makeScale(r, r, r * 0.7).setPosition(ball.x, y, BACK - 0.02 - ball.back * 0.4);
      mesh.setMatrixAt(n, matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (calm) return;
    // Little bubbles come loose, many of them when the foam goes.
    this.due += dt * (sinks ? 40 : 1.6 * this.level);
    while (this.due > 1) {
      this.due -= 1;
      const ball = balls[Math.floor(Math.random() * balls.length)]!;
      const { y, size } = foamAt(ball, this.level);
      const spec = this.fx.spec.reset();
      spec.shape = ParticleShape.Glow;
      spec.cover = 0.35;
      spec.color.set('#f4fbff');
      spec.size = 0.14 + Math.random() * 0.16;
      spec.life = 1.2 + Math.random();
      spec.curl = 0.3;
      spec.curlRate = 1.5;
      this.fx.emit(ball.x, y + size, BACK, 0, 0.35 + Math.random() * 0.4, 0);
    }
  }
  dispose() {
    this.mesh.dispose();
    this.shape.dispose();
    this.paint.dispose();
  }
}
