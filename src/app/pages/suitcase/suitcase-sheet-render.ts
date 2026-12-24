import {
  DirectionalLight,
  HemisphereLight,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  SRGBColorSpace,
  NeutralToneMapping,
  WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Kit, middleOf, thingMesh } from './suitcase-models';
import { SHEET, SHEET_COLUMNS, SHEET_ROWS } from './suitcase-things';

/**
 * Draws the picture sheet from the 3D models, so the pictures in the page are the very things on
 * the shelf. Only `scripts/suitcase-things.cjs` calls it, in a dev server's page: the game loads
 * the finished sheet.
 */
export function renderThingSheet(cell = 192): string {
  const sheet = document.createElement('canvas');
  sheet.width = SHEET_COLUMNS * cell;
  sheet.height = SHEET_ROWS * cell;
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
  SHEET.forEach((one, index) => {
    const mesh = thingMesh(kit, one);
    mesh.position.y = -middleOf(mesh);
    scene.add(mesh);
    renderer.render(scene, camera);
    scene.remove(mesh);
    paper.drawImage(
      canvas,
      (index % SHEET_COLUMNS) * cell,
      Math.floor(index / SHEET_COLUMNS) * cell,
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
