import {
  DirectionalLight,
  HemisphereLight,
  type Mesh,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  SRGBColorSpace,
  NeutralToneMapping,
  WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Kit } from './toy-kit';
import { middleOf } from './toy-things';

/**
 * Draws a sheet of pictures from 3D models, one after the other, so the pictures in a page are the
 * very things in its world. Only the scripts in `scripts/` call it, in a dev server's page: a game
 * loads the finished sheet.
 */
export function renderPictureSheet(
  toys: readonly ((kit: Kit) => Mesh)[],
  columns: number,
  cell = 192,
): string {
  const sheet = document.createElement('canvas');
  sheet.width = columns * cell;
  sheet.height = Math.ceil(toys.length / columns) * cell;
  const paper = sheet.getContext('2d')!;
  const canvas = document.createElement('canvas');
  // Drawn at twice the size and scaled down, for smooth edges.
  const renderer = new WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    preserveDrawingBuffer: true,
  });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = NeutralToneMapping;
  renderer.setSize(cell * 2, cell * 2, false);
  const scene = new Scene();
  const studio = new PMREMGenerator(renderer);
  scene.environment = studio.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.6;
  const sun = new DirectionalLight('#fff3e0', 2.3);
  sun.position.set(-2.5, 4, 5);
  scene.add(sun, new HemisphereLight('#ffffff', '#e8d3bd', 0.9));
  const camera = new PerspectiveCamera(20, 1, 0.1, 20);
  camera.position.set(0, 0.6, 3.35);
  camera.lookAt(0, 0, 0);
  const kit = new Kit();
  toys.forEach((toy, index) => {
    const mesh = toy(kit);
    mesh.position.y = -middleOf(mesh);
    scene.add(mesh);
    renderer.render(scene, camera);
    scene.remove(mesh);
    paper.drawImage(
      canvas,
      (index % columns) * cell,
      Math.floor(index / columns) * cell,
      cell,
      cell,
    );
  });
  kit.dispose();
  studio.dispose();
  renderer.dispose();
  renderer.forceContextLoss();
  return sheet.toDataURL('image/webp', 0.86);
}
