import { PMREMGenerator } from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { Stage } from '../../shared/three/stage';

/** Light, sky and shadows as every scene on the hill has them. */
export function lightHill(stage: Stage, half: number) {
  const { sun, fill, scene, renderer } = stage;
  sun.position.set(-7, 15, 9);
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.025;
  sun.shadow.mapSize.set(2048, 2048);
  const shade = sun.shadow.camera;
  shade.left = -half;
  shade.right = half;
  shade.top = half;
  shade.bottom = -half;
  shade.near = 1;
  shade.far = 50;
  shade.updateProjectionMatrix();
  fill.color.set('#e6efff');
  const studio = new PMREMGenerator(renderer);
  scene.environment = studio.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.38;
  studio.dispose();
}
