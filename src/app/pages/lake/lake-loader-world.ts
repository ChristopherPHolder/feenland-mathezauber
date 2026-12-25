import { CircleGeometry, Mesh, MeshStandardMaterial, PMREMGenerator } from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { Kit } from '../../shared/three/toy-kit';
import type { Side } from './lake-board';
import { Firefly, LanternShop, makePad, makeReeds, nightWater } from './lake-models';

const DEG = Math.PI / 180;
/** The firefly's round over the three pads and back. */
export const LOOP_SECONDS = 3.6;
const PAD_X = [-1.05, 0, 1.05] as const;
/** The loader's "Loading…" pill sits about this many pixels under the centre line. */
const PILL_CLEAR = 52;
const TILT = 34 * DEG;
/** Half of what has to be in the picture. */
const HALF_WIDTH = 2.05;

/** Where the firefly is, `share` of the way through its round: over the pads and back again. */
export function flightAt(share: number): { x: number; y: number; z: number } {
  const angle = share * Math.PI * 2;
  return {
    x: -Math.cos(angle) * 1.35,
    y: 1 + Math.sin(angle * 3) * 0.13,
    z: Math.sin(angle) * 0.42,
  };
}

/**
 * The lake's loading scene: three lanterns bob on their pads in the dark water, and a firefly
 * flies round above them. Under calm motion it hovers over the first one.
 */
export class LakeLoaderWorld extends Stage implements StateWorld<null> {
  private readonly kit = new Kit();
  private readonly shop = new LanternShop(this.kit);
  private readonly floats: { pad: Mesh; lantern: Mesh }[];
  private readonly fly: Firefly;
  private readonly water = new MeshStandardMaterial({ map: nightWater(), roughness: 0.35 });

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { fov: 28, shadows: true, shadowSoftness: 4, toneMapping: 'neutral' });
    const { kit, scene } = this;
    this.fill.intensity = 0.8;
    this.sun.color.set('#dfe8ff');
    this.sun.intensity = 2;
    this.sun.position.set(-3, 8, 5);
    const studio = new PMREMGenerator(this.renderer);
    scene.environment = studio.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.45;
    studio.dispose();

    const pond = new Mesh(new CircleGeometry(1, 64), this.water);
    pond.rotation.x = -Math.PI / 2;
    pond.position.y = -0.1;
    pond.scale.set(2.05, 1.05, 1);
    pond.receiveShadow = true;
    scene.add(pond);
    this.floats = PAD_X.map((x, n) => {
      const pad = makePad(kit, n);
      const lantern = this.shop.make((n % 2) as Side);
      for (const mesh of [pad, lantern]) {
        mesh.position.set(x, 0, 0);
        mesh.castShadow = mesh.receiveShadow = true;
        scene.add(mesh);
      }
      return { pad, lantern };
    });
    this.fly = new Firefly(kit, this.shop, 0);
    this.fly.lantern.visible = false;
    this.fly.root.scale.setScalar(1.35);
    scene.add(this.fly.root);
    for (const [x, z, look] of [
      [-1.62, -0.55, 0],
      [1.6, -0.6, 1],
    ] as const) {
      const reeds = makeReeds(kit, look);
      reeds.position.set(x, -0.05, z);
      reeds.castShadow = true;
      scene.add(reeds);
    }
  }

  setState(_: null) {}

  protected override layout(aspect: number) {
    this.camera.clearViewOffset();
    super.layout(aspect);
    const { width, height, camera } = this;
    // The pond fills most of the width, or what stands over the "Loading…" pill, if that is less.
    const half = Math.tan((camera.fov / 2) * DEG);
    const floor = height / 2 + PILL_CLEAR;
    const room = Math.min((width * 0.8) / (HALF_WIDTH * 2), (floor - height * 0.08) / 2.9);
    const distance = height / 2 / (room * half);
    camera.position.set(0, 0.45 + Math.sin(TILT) * distance, Math.cos(TILT) * distance);
    camera.lookAt(0, 0.45, 0);
    // Its lower edge ends right above the pill.
    camera.setViewOffset(width, height, 0, height / 2 + room * 1.15 - floor, width, height);
  }

  protected update(_dt: number, t: number) {
    const { calm } = this;
    const at = flightAt(calm ? 0.02 : t / LOOP_SECONDS);
    this.fly.root.position.set(at.x, at.y, at.z);
    const next = flightAt((calm ? 0.02 : t / LOOP_SECONDS) + 0.01);
    this.fly.root.rotation.y = calm ? 0.4 : Math.atan2(next.x - at.x, next.z - at.z) * 0.6;
    this.fly.flap(t, calm);
    this.floats.forEach(({ pad, lantern }, n) => {
      const swell = calm ? 0 : Math.sin(t * 2.1 - n * 0.9) * 0.035;
      pad.position.y = swell;
      lantern.position.y = swell;
      lantern.rotation.z = calm ? 0 : Math.sin(t * 1.7 - n) * 0.05;
    });
  }

  override dispose() {
    this.scene.environment?.dispose();
    this.water.map?.dispose();
    this.shop.dispose();
    super.dispose();
    this.kit.dispose();
  }
}
