import { Group, Mesh, MeshStandardMaterial, DoubleSide } from 'three';
import { ParticleShape, ParticleSystem } from '../../shared/three/particles';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { Kit } from '../../shared/three/toy-kit';
import { carpetTexture, clothGeometry, makeLantern, makeMoth, wave } from './carpet-models';

const DEG = Math.PI / 180;
/** Once round the clouds. */
export const LOOP_SECONDS = 5;
/** The loader's "Loading…" pill sits about this many pixels under the centre line. */
const PILL_CLEAR = 52;
const TILT = 24 * DEG;
/** Half of what has to be in the picture. */
const HALF_WIDTH = 2.7;
const CLOTH = { width: 2.1, height: 1.25 };

/** Where the carpet is at this share of its round: a flat eight, always the same way through. */
export function flightAt(share: number): { x: number; y: number; z: number; bank: number } {
  const a = share * Math.PI * 2;
  return {
    x: Math.sin(a) * 1.25,
    y: 0.95 + Math.sin(a * 2 + 0.6) * 0.16,
    z: Math.sin(a * 2) * 0.55,
    bank: -Math.cos(a) * 0.22,
  };
}

/**
 * The loading scene of the carpets: Nella flies her lantern round over two clouds. Under calm
 * motion the carpet stays where it is.
 */
export class CarpetLoaderWorld extends Stage implements StateWorld<null> {
  private readonly kit = new Kit();
  private readonly fx = new ParticleSystem({ capacity: 90, pinned: 1 });
  private readonly ride = new Group();
  private readonly cloth = new Mesh(
    clothGeometry({ c: 0, r: 0, strips: 12, knots: 7 }, { strips: 12, knots: 7 }, CLOTH),
    new MeshStandardMaterial({
      map: carpetTexture('sunrise', { strips: 12, knots: 7 }),
      roughness: 0.95,
      alphaTest: 0.5,
      side: DoubleSide,
    }),
  );
  private readonly moth = makeMoth(this.kit);
  private readonly lantern = makeLantern(this.kit);
  private readonly clouds = [new Group(), new Group()];
  private readonly glow = this.kit.mat('#ffd76a').color;

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { fov: 28, toneMapping: 'neutral' });
    const { kit, scene, sun, fill, cloth, ride, moth, lantern } = this;
    sun.position.set(-4, 7, 6);
    sun.color.set('#fff0dc');
    fill.color.set('#f1e4ff');
    fill.intensity = 1.5;
    const white = kit.mat('#ffffff', { roughness: 1 });
    this.clouds.forEach((cloud, n) => {
      for (const [x, y, z, r] of [
        [0, 0, 0, 0.62],
        [-0.72, -0.1, 0.1, 0.44],
        [0.74, -0.12, 0.05, 0.48],
        [0.3, -0.16, 0.42, 0.4],
        [-0.34, -0.18, 0.4, 0.36],
      ] as const)
        cloud.add(kit.blob(white, r * 1.2, r * 0.74, r, x, y, z));
      cloud.position.set(n ? 1.2 : -1.15, n ? -0.3 : -0.12, n ? 0.35 : -0.45);
      scene.add(cloud);
    });
    // Flat in the air, its middle at the middle of the ride.
    cloth.rotation.x = -Math.PI / 2;
    cloth.position.set(-CLOTH.width / 2, 0, -CLOTH.height / 2);
    moth.root.position.set(-0.42, 0.02, 0);
    lantern.root.position.set(0.48, 0.02, 0);
    lantern.root.scale.setScalar(0.72);
    ride.add(cloth, moth.root, lantern.root);
    scene.add(ride, this.fx);
  }

  setState(_: null) {}

  protected override layout(aspect: number) {
    this.camera.clearViewOffset();
    super.layout(aspect);
    const { width, height, camera } = this;
    const half = Math.tan((camera.fov / 2) * DEG);
    const floor = height / 2 + PILL_CLEAR;
    const room = Math.min((width * 0.8) / (HALF_WIDTH * 2), (floor - height * 0.08) / 3.2);
    const distance = height / 2 / (room * half);
    camera.position.set(0, 0.7 + Math.sin(TILT) * distance, Math.cos(TILT) * distance);
    camera.lookAt(0, 0.7, 0);
    // Its lower edge ends right above the pill.
    camera.setViewOffset(width, height, 0, height / 2 + room * 1.6 - floor, width, height);
  }

  protected update(dt: number, t: number) {
    const { calm, ride, moth, lantern, cloth, clouds, fx } = this;
    const { x, y, z, bank } = flightAt(calm ? 0 : (t / LOOP_SECONDS) % 1);
    ride.position.set(x, y, z);
    ride.rotation.z = calm ? 0 : bank;
    wave(cloth.geometry, { x: 0, y: 0 }, CLOTH, { wind: 1, t: calm ? 0 : t, droop: 0, free: 1 });
    const beat = calm ? 0 : Math.sin(t * 22) * 0.5;
    moth.wings[0].rotation.y = 0.3 + beat;
    moth.wings[1].rotation.y = -0.3 - beat;
    moth.head.rotation.y = calm ? 0.2 : bank * 2;
    lantern.candle.scale.y = 0.34;
    lantern.candle.position.y = 0.31;
    lantern.flame.position.y = 0.56;
    if (!calm) {
      clouds.forEach((cloud, n) => (cloud.position.x += Math.cos(t * 0.8 + n * 2) * 0.0012));
      if (Math.random() < 0.25) {
        const spec = fx.spec.reset();
        spec.shape = ParticleShape.Sparkle;
        spec.life = 0.9;
        spec.size = 0.26;
        spec.color.copy(this.glow);
        spec.cover = 0.6;
        fx.emit(x + (Math.random() - 0.5) * 1.8, y - 0.1, z, 0, -0.5, 0);
      }
    }
    fx.pin(0, x + 0.48, y + 0.45, z + 0.3, 1.1, this.glow, 0.5);
    fx.update(dt);
  }

  override dispose() {
    this.cloth.material.map?.dispose();
    this.cloth.material.dispose();
    this.cloth.geometry.dispose();
    super.dispose();
    this.kit.dispose();
  }
}
