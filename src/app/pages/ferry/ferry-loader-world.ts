import { CircleGeometry, Group, Mesh, MeshStandardMaterial, Object3D, PMREMGenerator } from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { Kit } from '../../shared/three/toy-kit';
import { DECK, Flock, makeFerry, makeIgloo, seaTexture } from './ferry-models';
import { seatDeep } from './ferry-layout';
import { scarfOf } from './ferry-penguin';

const DEG = Math.PI / 180;
/** Three penguins hop aboard, the ferry goes round once, and they hop off again. */
export const LOOP_SECONDS = 4.2;
const SEATS = 3;
/** The loader's "Loading…" pill sits about this many pixels under the centre line. */
const PILL_CLEAR = 52;
const TILT = 32 * DEG;
/** Half of what has to be in the picture. */
const HALF_WIDTH = 2.9;

/** How far penguin `n` has hopped aboard, 0 on the floe to 1 on its seat, at this share of the loop. */
export function aboardAt(share: number, n: number): number {
  const ease = (x: number) => {
    const t = Math.min(1, Math.max(0, x));
    return t * t * (3 - 2 * t);
  };
  const on = ease((share - 0.06 - n * 0.09) / 0.12);
  const off = ease((share - 0.66 - n * 0.09) / 0.12);
  return on - off;
}

/**
 * The harbour's loading scene: three penguins hop from their floe onto a little ferry and back
 * again. Under calm motion they sit on the ferry.
 */
export class FerryLoaderWorld extends Stage implements StateWorld<null> {
  private readonly kit = new Kit();
  private readonly flock = new Flock(this.kit, SEATS, scarfOf);
  private readonly boat = new Group();
  private readonly water = new MeshStandardMaterial({ map: seaTexture(), roughness: 0.5 });
  private readonly dummy = new Object3D();

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { fov: 28, shadows: true, shadowSoftness: 4, toneMapping: 'neutral' });
    const { kit, scene } = this;
    this.fill.intensity = 0.7;
    this.sun.intensity = 2;
    this.sun.position.set(-3, 8, 5);
    const studio = new PMREMGenerator(this.renderer);
    scene.environment = studio.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.45;
    studio.dispose();

    const sea = new Mesh(new CircleGeometry(1, 64), this.water);
    sea.rotation.x = -Math.PI / 2;
    sea.position.y = -0.12;
    sea.scale.set(2.9, 1.7, 1);
    sea.receiveShadow = true;
    // The floe they wait on, and home behind it.
    const floe = kit.can(kit.mat('#f4faff'), 1, 0.2, 0, -0.04, 0);
    floe.scale.set(1.75, 1, 0.62);
    floe.position.set(0, -0.04, 0.78);
    const igloo = makeIgloo(kit);
    igloo.position.set(1.9, -0.1, -0.75);
    igloo.scale.setScalar(0.72);
    const ferry = makeFerry(kit, SEATS, false);
    this.boat.add(ferry);
    this.boat.position.set(0, 0, -0.45);
    scene.add(sea, floe, igloo, this.boat, this.flock.birds, this.flock.scarves);
    for (const mesh of [floe, igloo, ferry]) mesh.castShadow = mesh.receiveShadow = true;
  }

  setState(_: null) {}

  protected override layout(aspect: number) {
    this.camera.clearViewOffset();
    super.layout(aspect);
    const { width, height, camera } = this;
    // The sea fills most of the width, or what stands over the "Loading…" pill, if that is less.
    const half = Math.tan((camera.fov / 2) * DEG);
    const floor = height / 2 + PILL_CLEAR;
    const room = Math.min((width * 0.8) / (HALF_WIDTH * 2), (floor - height * 0.08) / 3.3);
    const distance = height / 2 / (room * half);
    camera.position.set(0, 0.3 + Math.sin(TILT) * distance, Math.cos(TILT) * distance);
    camera.lookAt(0, 0.3, 0);
    // Its lower edge ends right above the pill.
    camera.setViewOffset(width, height, 0, height / 2 + room * 1.5 - floor, width, height);
  }

  protected update(_dt: number, t: number) {
    const { calm, dummy, boat, flock } = this;
    const share = calm ? 0.5 : (t / LOOP_SECONDS) % 1;
    const swell = calm ? 0 : Math.sin(t * 2) * 0.03;
    // Between the two hops the ferry rocks on a wave.
    const trip = calm ? 0 : Math.sin(Math.min(1, Math.max(0, (share - 0.4) / 0.26)) * Math.PI);
    boat.position.set(trip * 0.35, swell, -0.45);
    boat.rotation.z = calm ? 0 : Math.sin(t * 1.6) * 0.02 - trip * 0.03;
    for (let n = 0; n < SEATS; n++) {
      const seat = seatDeep(SEATS, n);
      const on = aboardAt(share, n);
      const hop = Math.sin(on * Math.PI) * 0.7;
      dummy.position.set(
        (n - 1) * 1.05 * (1 - on) + (boat.position.x + seat.x) * on,
        0.06 * (1 - on) + (DECK + swell) * on + hop,
        0.78 * (1 - on) + (boat.position.z + seat.z) * on,
      );
      dummy.rotation.z = calm || hop > 0.01 ? 0 : Math.sin(t * 5 + n * 2) * 0.06;
      dummy.updateMatrix();
      flock.birds.setMatrixAt(n, dummy.matrix);
      flock.scarves.setMatrixAt(n, dummy.matrix);
    }
    flock.birds.instanceMatrix.needsUpdate = true;
    flock.scarves.instanceMatrix.needsUpdate = true;
  }

  override dispose() {
    this.scene.environment?.dispose();
    this.water.map?.dispose();
    super.dispose();
    this.kit.dispose();
  }
}
