import {
  Box3,
  DirectionalLight,
  HemisphereLight,
  Object3D,
  PerspectiveCamera,
  Scene,
  Vector3,
  WebGLRenderer,
} from 'three';
import { disposeTree } from './stage';

/** A small transparent studio: one picture per model, then the GL context is dropped again. */
export class PortraitStudio {
  readonly camera = new PerspectiveCamera(30, 1, 0.1, 20);
  private readonly canvas = document.createElement('canvas');
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();

  constructor(size: number) {
    this.canvas.width = size;
    this.canvas.height = size;
    this.renderer = new WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
    });
    this.renderer.setSize(size, size, false);
    this.renderer.setClearColor(0x000000, 0);
    this.scene.add(new HemisphereLight('#fff6fb', '#9fbf9a', 1.7));
    const sun = new DirectionalLight('#fff3e0', 2.2);
    sun.position.set(2, 4, 4);
    const rim = new DirectionalLight('#c9b8ff', 1);
    rim.position.set(-3, 2, -2);
    this.scene.add(sun, rim);
  }

  shoot(model: Object3D): string {
    this.scene.add(model);
    this.renderer.render(this.scene, this.camera);
    const picture = this.canvas.toDataURL('image/png');
    this.scene.remove(model);
    disposeTree(model);
    return picture;
  }

  close() {
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}

/** A model scaled and moved so it fills the studio's frame, whatever its size. */
export function framed(model: Object3D, fill = 1.75): Object3D {
  const box = new Box3().setFromObject(model);
  const tall = box.getSize(new Vector3());
  const holder = new Object3D();
  model.position.sub(box.getCenter(new Vector3()));
  holder.scale.setScalar(fill / Math.max(tall.x, tall.y, tall.z * 0.8));
  holder.add(model);
  return holder;
}
