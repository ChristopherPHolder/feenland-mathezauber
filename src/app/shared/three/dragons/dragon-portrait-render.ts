import { DirectionalLight, HemisphereLight, PerspectiveCamera, Scene, WebGLRenderer } from 'three';
import type { Dragon } from '../../../core/dragons/dragons';
import { disposeTree } from '../stage';
import { DragonModel } from './dragon-model';

/**
 * Renders each dragon once into a small picture for the dragon book and the home screen,
 * then drops the GL context again.
 */
export function renderPortraits(
  dragons: readonly Dragon[],
  stageOf: (dragon: Dragon) => number = () => 0,
  size = 256,
): Record<string, string> {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const renderer = new WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    preserveDrawingBuffer: true,
  });
  renderer.setSize(size, size, false);
  renderer.setClearColor(0x000000, 0);
  const scene = new Scene();
  scene.add(new HemisphereLight('#fff6fb', '#9fbf9a', 1.7));
  const sun = new DirectionalLight('#fff3e0', 2.2);
  sun.position.set(2, 4, 4);
  scene.add(sun);
  const rim = new DirectionalLight('#c9b8ff', 1);
  rim.position.set(-3, 2, -2);
  scene.add(rim);
  const camera = new PerspectiveCamera(30, 1, 0.1, 20);
  camera.position.set(0.9, 1.35, 4);
  camera.lookAt(0, 0.85, 0);
  const pictures: Record<string, string> = {};
  for (const dragon of dragons) {
    const stage = stageOf(dragon);
    const model = new DragonModel(dragon, stage);
    model.root.rotation.y = -0.35;
    // Taller forms are framed further out, so their heads and wings stay in the picture.
    model.root.scale.setScalar([1, 0.88, 0.74][stage] ?? 1);
    model.root.position.y = [0, 0.04, 0.12][stage] ?? 0;
    model.update(0.2, false, true);
    scene.add(model.root);
    renderer.render(scene, camera);
    pictures[dragon.id] = canvas.toDataURL('image/png');
    scene.remove(model.root);
    disposeTree(model.root);
  }
  renderer.dispose();
  renderer.forceContextLoss();
  return pictures;
}
