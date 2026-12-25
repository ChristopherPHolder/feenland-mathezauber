import {
  Color,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
  PCFSoftShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  WebGLRenderer,
} from 'three';
import { seeded } from '../../core/random';
import { type Climate, climateOf } from '../../shared/archipelago/climates';
import { TOP } from '../../shared/archipelago/heights';
import { hashOf, type Island } from '../../shared/archipelago/island';
import { islandGeometry } from '../../shared/archipelago/island-mesh';
import { buildLandmark } from '../../shared/archipelago/landmarks';
import { addPlant } from '../../shared/archipelago/plants';
import { SoftParts } from '../../shared/archipelago/soft-parts';
import { DragonModel } from '../../shared/three/dragons/dragon-model';
import { disposeTree } from '../../shared/three/stage';
import { Kit } from '../../shared/three/toy-kit';
import type { ValleyDragon } from './valley-frame';
import { gradientTexture } from './valley-scenery';

/** What a postcard shows: an island of the games map, and who was there. */
export interface PostcardScene {
  readonly key: string;
  readonly place: string;
  readonly visitor: ValleyDragon | null;
}

const WIDTH = 480;
const HEIGHT = 360;
const DRAGON = [1.5, 1.24, 1.02];

/** Islands with dark ground lie under the night sky. */
function skyOf({ grass }: Climate): readonly [string, string] {
  const { l } = new Color(grass).getHSL({ h: 0, s: 0, l: 0 });
  return l < 0.3 ? ['#1b2358', '#7f6fc4'] : ['#7fcdf5', '#fdf3dc'];
}

function island(kit: Kit, id: string, climate: Climate): Group {
  const root = new Group();
  const shape: Island = { x: 0, z: 0, rx: 5.4, rz: 4.1, seed: hashOf(id) };
  const ground = new Mesh(
    islandGeometry(shape, climate),
    new MeshStandardMaterial({ vertexColors: true, roughness: 1 }),
  );
  ground.receiveShadow = true;
  const sea = new Mesh(
    new PlaneGeometry(120, 90).rotateX(-Math.PI / 2),
    new MeshStandardMaterial({ color: climate.deep, roughness: 0.35 }),
  );
  const shallow = new Mesh(
    islandGeometry({ ...shape, rx: 6.6, rz: 5.3 }, { ...climate }).scale(1, 0.001, 1),
    new MeshStandardMaterial({ color: climate.shallow, roughness: 0.4 }),
  );
  shallow.position.y = 0.02;
  const landmark = buildLandmark(kit, id);
  landmark.root.position.set(0.55, TOP, -0.5);
  const plants = kit.bake(`postcard:${id}`, () => {
    const p = new SoftParts(kit);
    const random = seeded(hashOf(id));
    climate.plants.slice(0, 6).forEach((plant, index) => {
      const [x, z] = [
        [-4.2, -1.3],
        [4.3, -0.9],
        [-3.1, -2.6],
        [3.4, -2.4],
        [4, 1.2],
        [-4.4, 0.6],
      ][index]!;
      addPlant(p, plant, x!, TOP, z!, 0.85, random);
    });
    return p.group;
  });
  plants.castShadow = true;
  root.add(sea, shallow, ground, landmark.root, plants);
  return root;
}

/** Draws postcards one after another in one GL context; call `close` when they are done. */
export class PostcardPress {
  private readonly canvas = document.createElement('canvas');
  private readonly renderer: WebGLRenderer;
  private readonly camera = new PerspectiveCamera(30, WIDTH / HEIGHT, 0.1, 120);
  private readonly scene = new Scene();
  private readonly kit = new Kit();

  constructor() {
    this.renderer = new WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      preserveDrawingBuffer: true,
    });
    this.renderer.setSize(WIDTH, HEIGHT, false);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFSoftShadowMap;
    this.camera.position.set(0, 4, 13.6);
    this.camera.lookAt(0, 1.75, 0);
    const sun = new DirectionalLight('#fff0d6', 2.3);
    sun.position.set(-5, 9, 7);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, far: 30 });
    this.scene.add(sun, new HemisphereLight('#fffaf0', '#a9c8b8', 1.5));
  }

  print({ place, visitor }: PostcardScene): string {
    const climate = climateOf(place);
    const sky = gradientTexture(skyOf(climate));
    this.scene.background = sky;
    const view = island(this.kit, place, climate);
    if (visitor) {
      const { dragon, stage, outfit } = visitor;
      const model = new DragonModel(dragon, stage, outfit);
      model.root.scale.setScalar(DRAGON[stage] ?? 1.2);
      model.root.position.set(-2.25, TOP, 2.05);
      model.root.rotation.y = 0.35;
      model.root.traverse((part) => (part.castShadow = true));
      model.update(0.2, false, true);
      view.add(model.root);
    }
    this.scene.add(view);
    this.renderer.render(this.scene, this.camera);
    const picture = this.canvas.toDataURL('image/jpeg', 0.9);
    this.scene.remove(view);
    disposeTree(view);
    sky.dispose();
    return picture;
  }

  close() {
    this.kit.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}
