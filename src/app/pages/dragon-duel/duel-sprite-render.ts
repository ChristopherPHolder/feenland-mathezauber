import { DirectionalLight, HemisphereLight, PerspectiveCamera, Scene, WebGLRenderer } from 'three';
import { disposeTree } from '../../shared/three/stage';
import type { SpriteId } from './duel';
import { pictureScale, SpriteModel } from '../../shared/three/sprites/sprite-model';

/**
 * Renders each sprite once into a small picture for the sprite book, then drops the GL context
 * again. Pictures are square, the sprite facing the child with a slight turn.
 */
export function renderSpritePictures(ids: readonly SpriteId[], size = 160): Record<string, string> {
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
  const camera = new PerspectiveCamera(30, 1, 0.1, 20);
  camera.position.set(0, 0.75, 3.3);
  camera.lookAt(0, 0.62, 0);
  const pictures: Record<string, string> = {};
  for (const id of ids) {
    const model = new SpriteModel(id);
    model.root.rotation.y = -0.25;
    // Floating sprites sit lower in the frame, the bigger boss further out.
    model.root.position.y = model.floats ? -0.12 : 0;
    model.root.scale.setScalar(pictureScale(id));
    model.update(0.4, true);
    scene.add(model.root);
    renderer.render(scene, camera);
    pictures[id] = canvas.toDataURL('image/png');
    scene.remove(model.root);
    disposeTree(model.root);
  }
  renderer.dispose();
  renderer.forceContextLoss();
  return pictures;
}
