import { HemisphereLight, Mesh } from 'three';
import { made } from '../../shared/bits/bits-solid';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { Kit } from '../../shared/three/toy-kit';
import { duckBits } from './tub-animals';
import { BACK, buildBath, buildMat, FEET, FRONT } from './tub-props';
import { Water } from './tub-sheets';
import { stuffBits } from './tub-pictures';
import { STUFF, type StuffId } from './tub-stuff';

const DEG = Math.PI / 180;
/** The loader's "Loading…" pill sits about this many pixels under the centre line. */
const PILL_CLEAR = 52;
const HALF = 2.9;
const FLOOR = -1.7;
/** A wave runs from one side of the bath to the other and back in so many seconds. */
export const WAVE_SECONDS = 2.8;
const swell = (x: number, t: number) => Math.sin((t / WAVE_SECONDS) * Math.PI * 2 - x * 1.15) * 0.2;
/** How high something swims here at this moment, and how it leans (in radians, to the left). */
export const swims = (x: number, t: number): { readonly y: number; readonly turn: number } => ({
  y: swell(x, t),
  turn: Math.atan((swell(x + 0.3, t) - swell(x - 0.3, t)) / 0.6) * 0.8,
});

/** The loading scene of The Bathtub Harbour: a duckling and an apple ride on the waves of a bath. */
export class TubLoaderWorld extends Stage implements StateWorld<null> {
  private readonly kit = new Kit();
  private readonly water = new Water({ from: -HALF, to: HALF, floor: FLOOR, back: BACK, front: FRONT }); // prettier-ignore
  private readonly rides: { readonly mesh: Mesh; readonly x: number; readonly draft: number }[] =
    [];

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { fov: 24, toneMapping: 'neutral' });
    const { scene, sun, fill, kit, water } = this;
    sun.position.set(-4, 9, 8);
    sun.intensity = 1.8;
    fill.intensity = 0.7;
    const mat = kit.bake('mat', () => buildMat(kit, HALF * 1.15));
    mat.position.y = FLOOR - FEET - 0.07;
    scene.add(
      kit.bake('bath', () => buildBath(kit, HALF, FLOOR)),
      mat,
      ...water.sheets,
    );
    const ride = (mesh: Mesh, x: number, draft: number, size = 1) => {
      mesh.scale.setScalar(size);
      this.rides.push({ mesh, x, draft });
      scene.add(mesh);
    };
    const thing = (id: StuffId, x: number) => ride(made(kit, id, () => stuffBits(id)), x, STUFF[id].draft); // prettier-ignore
    ride(
      made(kit, 'duckling', () => duckBits('glad')),
      -0.2,
      0.22,
      1.5,
    );
    thing('apple', 1.75);
    thing('cork', -1.95);
    const stone = made(kit, 'pebble', () => stuffBits('pebble'));
    stone.position.set(0.9, FLOOR, 0);
    scene.add(stone, new HemisphereLight('#ffffff', '#d9a28c', 1.6));
  }

  setState(_: null) {}

  protected override layout(aspect: number) {
    this.camera.clearViewOffset();
    super.layout(aspect);
    const { width, height, camera } = this;
    const half = Math.tan((camera.fov / 2) * DEG);
    const floor = height / 2 + PILL_CLEAR;
    const room = Math.min((width * 0.86) / 7, (floor - height * 0.05) / 4.3);
    const far = height / 2 / (room * half);
    camera.position.set(0, far * 0.2, far * 0.98);
    camera.lookAt(0, 0, 0);
    camera.setViewOffset(width, height, 0, height / 2 + room * 2.5 - floor, width, height);
  }

  protected update(_: number, t: number) {
    const now = this.calm ? 0 : t;
    this.water.follow({ at: (x) => swell(x, now) }, 0, false, now, 0);
    for (const { mesh, x, draft } of this.rides) {
      const { y, turn } = swims(x, now);
      mesh.position.set(x, y - draft, 0);
      mesh.rotation.z = turn;
    }
  }

  override dispose() {
    super.dispose();
    this.water.dispose();
    this.kit.dispose();
  }
}
