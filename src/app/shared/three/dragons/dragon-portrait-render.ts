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
import type { Dragon } from '../../../core/dragons/dragons';
import { Outfit, Treasure } from '../../../core/dragons/treasures';
import { disposeTree } from '../stage';
import { DragonModel } from './dragon-model';
import { buildTreasure } from './dragon-treasures';

/** A small transparent studio: one picture per model, then the GL context is dropped again. */
class PortraitStudio {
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

/** A picture of each dragon in its form and outfit, for the dragon book and the home screen. */
export function renderPortraits(
  dragons: readonly Dragon[],
  stageOf: (dragon: Dragon) => number = () => 0,
  outfitOf: (dragon: Dragon) => Outfit = () => ({}),
  size = 256,
): Record<string, string> {
  const studio = new PortraitStudio(size);
  studio.camera.position.set(0.9, 1.35, 4);
  studio.camera.lookAt(0, 0.85, 0);
  const pictures: Record<string, string> = {};
  for (const dragon of dragons) {
    const stage = stageOf(dragon);
    const outfit = outfitOf(dragon);
    const model = new DragonModel(dragon, stage, outfit);
    model.root.rotation.y = -0.35;
    // Taller forms are framed further out, so their heads and wings stay in the picture, and so
    // does a dragon with a hat on.
    model.root.scale.setScalar(([1, 0.88, 0.74][stage] ?? 1) * (outfit.head ? 0.88 : 1));
    model.root.position.y = [0, 0.04, 0.12][stage] ?? 0;
    model.update(0.2, false, true);
    pictures[dragon.id] = studio.shoot(model.root);
  }
  studio.close();
  return pictures;
}

/** A picture of each treasure on its own, filling its frame. */
export function renderTreasures(
  treasures: readonly Treasure[],
  size = 160,
): Record<string, string> {
  const studio = new PortraitStudio(size);
  studio.camera.position.set(0, 1.1, 4);
  studio.camera.lookAt(0, 0, 0);
  const pictures: Record<string, string> = {};
  for (const { id } of treasures) {
    const model = buildTreasure(id);
    model.rotation.y = -0.3;
    const box = new Box3().setFromObject(model);
    const tall = box.getSize(new Vector3());
    const holder = new Object3D();
    model.position.sub(box.getCenter(new Vector3()));
    holder.scale.setScalar(1.75 / Math.max(tall.x, tall.y, tall.z * 0.8));
    holder.add(model);
    pictures[id] = studio.shoot(holder);
  }
  studio.close();
  return pictures;
}
