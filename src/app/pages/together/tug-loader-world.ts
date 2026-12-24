import { CircleGeometry, HemisphereLight, Mesh, Vector3 } from 'three';
import { dragonById } from '../../core/dragons/dragons';
import { DragonModel } from '../../shared/three/dragons/dragon-model';
import { paint } from '../../shared/three/sprites/sprite-model';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { TugRope } from './tug-rope';

/** One tug to the left and one to the right. */
export const TUG_SECONDS = 1.8;
/** Where the rope stands at time `t`, from −1 to 1: it holds, then gives with a jerk. */
export function tugPhase(t: number): number {
  const wave = Math.sin((t / TUG_SECONDS) * Math.PI * 2);
  return Math.sign(wave) * Math.abs(wave) ** 0.6;
}

/** The loading scene: two hatchlings tug a rope to and fro. With calm motion they hold it still. */
export class TugLoaderWorld extends Stage implements StateWorld<null> {
  private readonly pair = [
    new DragonModel(dragonById('ember')!, 0),
    new DragonModel(dragonById('splash')!, 0),
  ];
  private readonly rope = new TugRope(0.05, '#e8385f');
  private readonly ends = [new Vector3(), new Vector3()];

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { fov: 32 });
    this.fill.intensity = 0.6;
    this.scene.add(new HemisphereLight('#f4fbff', '#7fb07a', 1.4));
    this.sun.position.set(2, 6, 5);
    const ground = new Mesh(new CircleGeometry(2.5, 40), paint('#93d487', { roughness: 0.95 }));
    ground.rotation.x = -Math.PI / 2;
    ground.scale.set(1.15, 0.5, 1);
    this.scene.add(ground, this.rope.root);
    this.pair.forEach(({ root }, seat) => {
      root.rotation.order = 'YXZ';
      root.rotation.y = seat === 0 ? 1.02 : -1.02;
      this.scene.add(root);
    });
  }

  setState() {
    // Nothing to follow: the loop runs by itself.
  }

  protected override layout(aspect: number) {
    this.camera.aspect = aspect;
    const tan = Math.tan((this.camera.fov * Math.PI) / 360);
    const distance = Math.max(5.2 / (2 * tan * aspect), 4.4 / (2 * tan));
    this.camera.position.set(0, 0.2 + distance * 0.2, distance);
    // The loader's words stand under the middle, so the pair stands a little above it.
    this.camera.lookAt(0, -0.15, 0);
    this.camera.updateProjectionMatrix();
  }

  protected override update(_dt: number, t: number) {
    const pull = this.calm ? 0 : tugPhase(t);
    this.pair.forEach((model, seat) => {
      const side = seat === 0 ? -1 : 1;
      model.update(t, true, this.calm);
      model.root.position.set(side * 1.55 + pull * 0.22, 0, 0);
      model.root.rotation.x = -0.14 - Math.max(0, pull * side) * 0.22;
      this.ends[seat].set(model.root.position.x - side * 0.5, 0.62, 0.22);
    });
    this.rope.span(this.ends[0], this.ends[1], 0.04, 0, t);
    this.rope.point(0.5, 0.04, 0, t, this.rope.flag.position);
  }
}
