import { Group, HemisphereLight } from 'three';
import { clamp01, easeOutBack, smooth } from '../../shared/three/motion';
import { ParticleShape, ParticleSystem } from '../../shared/three/particles';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { Kit } from '../../shared/three/toy-kit';
import { BREEDS } from './snow-breeds';
import { SNOW, TEAM } from './snow-looks';
import { DogModel, makePine, makeThing } from './snow-models';

const DEG = Math.PI / 180;
/** The loader's "Loading…" pill sits about this many pixels under the centre line. */
const PILL_CLEAR = 52;
/** The dog digs, a mitten jumps out of the snow, and after a while it is snowed in again. */
export const DIG_SECONDS = 4.2;
const DUG = 0.38;
const COVERS = 0.88;

export interface DigMoment {
  readonly digs: boolean;
  /** How far the mitten is out, from 0 to a bit over 1 and back to 0. */
  readonly out: number;
}
export function digAt(t: number): DigMoment {
  const share = (((t / DIG_SECONDS) % 1) + 1) % 1;
  if (share < DUG) return { digs: true, out: 0 };
  if (share > COVERS) return { digs: false, out: 1 - smooth((share - COVERS) / (1 - COVERS)) };
  return { digs: false, out: easeOutBack(clamp01((share - DUG) / 0.12)) };
}

/**
 * The loading scene of Snow Dogs: a husky digs until snow flies, and a mitten jumps out. Under calm
 * motion the mitten is out already, and the dog looks at us.
 */
export class SnowLoaderWorld extends Stage implements StateWorld<null> {
  private readonly kit = new Kit();
  private readonly dog = new DogModel(this.kit, 'husky', BREEDS.husky, TEAM.me);
  private readonly body = new Group();
  private readonly mitten = new Group();
  private readonly spray = new ParticleSystem({ capacity: 90 });
  private lastPuff = -1;

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { fov: 24, toneMapping: 'neutral' });
    const { scene, sun, fill, body, dog, kit, mitten, spray } = this;
    sun.position.set(-5, 9, 8);
    sun.intensity = 2;
    fill.intensity = 0.8;
    const hill = kit.bake('loader hill', () => {
      const into = new Group();
      into.add(
        kit.blob(kit.mat(SNOW.crust), 2.5, 0.5, 1.5, 0, -0.42, 0),
        kit.blob(kit.mat(SNOW.crust), 0.34, 0.2, 0.26, 0.42, 0, 0.62),
        kit.blob(kit.mat(SNOW.crust), 0.3, 0.18, 0.24, 1.14, 0, 0.6),
        kit.blob(kit.mat(SNOW.crust), 0.5, 0.24, 0.3, 0.78, 0, 0.32),
        kit.blob(kit.mat(SNOW.deep), 0.4, 0.1, 0.28, 0.78, 0.06, 0.66),
      );
      return into;
    });
    const pines = [
      [-1.7, -0.5, 1.15],
      [1.8, -0.6, 0.95],
    ] as const;
    for (const [x, z, size] of pines) {
      const pine = makePine(kit);
      pine.position.set(x, -0.12, z);
      pine.scale.setScalar(size);
      body.add(pine);
    }
    dog.root.position.set(-0.32, 0.04, 0.15);
    dog.root.scale.setScalar(1.5);
    // The thing lies on its square: from its middle, and upright for us.
    const thing = makeThing(kit, 'mitten');
    thing.position.set(-0.5, 0, 0.5);
    const upright = new Group();
    upright.rotation.x = 62 * DEG;
    upright.add(thing);
    mitten.position.set(0.78, 0.1, 0.72);
    mitten.add(upright);
    body.add(hill, dog.root, mitten, spray);
    scene.add(new HemisphereLight('#ffffff', '#a9c4ea', 1.6), body);
  }

  setState(_: null) {}

  protected override layout(aspect: number) {
    this.camera.clearViewOffset();
    super.layout(aspect);
    const { width, height, camera } = this;
    const half = Math.tan((camera.fov / 2) * DEG);
    const floor = height / 2 + PILL_CLEAR;
    const room = Math.min((width * 0.82) / 5, (floor - height * 0.06) / 3);
    const far = height / 2 / (room * half);
    camera.position.set(0, far * 0.24, far);
    camera.lookAt(0, 0, 0);
    camera.setViewOffset(width, height, 0, height / 2 + room * 0.75 - floor, width, height);
  }

  protected update(dt: number, t: number) {
    const { calm, dog, mitten, spray, body } = this;
    const { digs, out } = calm ? { digs: false, out: 1 } : digAt(t);
    mitten.scale.setScalar(Math.max(0.001, out));
    mitten.position.y = 0.1 + out * 0.5;
    mitten.rotation.y = calm ? 0 : Math.sin(t * 2.4) * 0.3;
    dog.root.rotation.y = digs ? 1 : 0.35;
    dog.head.rotation.x = digs ? 0.75 + Math.sin(t * 22) * 0.18 : calm ? 0 : Math.sin(t * 9) * 0.07;
    dog.tail.rotation.z = calm ? 0 : Math.sin(t * (digs ? 12 : 20)) * 0.5;
    dog.legs.forEach((leg, n) => {
      leg.rotation.x = digs && n < 2 ? Math.sin(t * 24 + n * Math.PI) * 0.9 : 0;
    });
    if (digs && t - this.lastPuff > 0.07) {
      this.lastPuff = t;
      const spec = spray.spec.reset();
      spec.shape = ParticleShape.Puff;
      spec.life = 0.7;
      spec.size = 0.17;
      spec.fall = 7;
      spec.cover = 1;
      spec.color.set('#ffffff');
      for (const side of [-1, 1]) {
        const wild = Math.random();
        spray.emit(0.78 + side * 0.15, 0.2, 0.7, side * (0.3 + wild), 2 + wild * 1.4, 0.4);
      }
    }
    spray.update(dt);
    body.rotation.y = calm ? 0 : Math.sin(t * 0.6) * 0.1;
  }

  override dispose() {
    super.dispose();
    this.spray.dispose();
    this.kit.dispose();
  }
}
