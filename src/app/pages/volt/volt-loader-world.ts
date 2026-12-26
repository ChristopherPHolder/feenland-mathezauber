import {
  CatmullRomCurve3,
  Color,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  TubeGeometry,
  Vector3,
} from 'three';
import { box } from '../../shared/bits/bits';
import { made } from '../../shared/bits/bits-solid';
import { clamp01, smooth } from '../../shared/three/motion';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { Kit } from '../../shared/three/toy-kit';

const LIT = new Color('#ffe14d');
const DEG = Math.PI / 180;
/** The loader's "Loading…" pill sits about this many pixels under the centre line. */
const PILL_CLEAR = 52;
/** The spark runs once round the circle in this time. */
export const ROUND_SECONDS = 4.8;
const [WIDE, HIGH] = [5.4, 2.1];
/** Where the three bulbs are on the way round, which begins at the battery. */
export const BULBS = [0.3, 0.5, 0.7] as const;

/** How bright a bulb is at this share of the round: on when the spark comes by, off at the end. */
export function shineAt(bulb: number, share: number): number {
  const on = smooth(clamp01((share - BULBS[bulb]!) / 0.05));
  return on * (1 - smooth(clamp01((share - 0.93) / 0.07)));
}

/**
 * The loading scene of The Dark Doll's House: a battery, a circle of cable and three bulbs. A spark
 * runs round, and the bulbs light up one after the other.
 */
export class VoltLoaderWorld extends Stage implements StateWorld<null> {
  private readonly kit = new Kit();
  private readonly body = new Group();
  private readonly way: CatmullRomCurve3;
  private readonly spark: Mesh;
  private readonly bulbs: readonly { glass: MeshStandardMaterial; rays: Group; at: Group }[]; // prettier-ignore

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { fov: 24, toneMapping: 'neutral' });
    const { scene, sun, fill, body, kit } = this;
    sun.position.set(-5, 9, 12);
    sun.intensity = 1.8;
    fill.intensity = 0.8;
    // From the bottom in the middle to the left, over the top, and back.
    this.way = new CatmullRomCurve3(
      Array.from({ length: 16 }, (_, n) => {
        const a = -Math.PI / 2 - (n / 16) * Math.PI * 2;
        return new Vector3(Math.cos(a) * WIDE, Math.sin(a) * HIGH, 0);
      }),
      true,
    );
    const cable = new Mesh(new TubeGeometry(this.way, 120, 0.13, 10, true), kit.mat('#ff5d5d'));
    const battery = made(kit, 'battery', () => [
      box('#35498f', 0.9, 0, 1.8, 1.7, { r: 0.2, deep: 1.1 }),
      box('#ef5a46', -0.9, 0, 1.8, 1.7, { r: 0.2, deep: 1.1 }),
      box('#ffcf70', -1.95, 0, 0.4, 0.7, { r: 0.1, z: 0.25, deep: 0.6 }),
      box('#ffcf70', 1.95, 0, 0.4, 0.7, { r: 0.1, z: 0.25, deep: 0.6 }),
      box('#ffffff', -0.9, 0, 0.8, 0.2, { r: 0.05, z: 1.1, deep: 0.05 }),
      box('#ffffff', -0.9, 0, 0.2, 0.8, { r: 0.05, z: 1.1, deep: 0.05 }),
      box('#ffffff', 0.9, 0, 0.8, 0.2, { r: 0.05, z: 1.1, deep: 0.05 }),
    ]);
    battery.position.set(0, -HIGH, -0.5);
    this.bulbs = BULBS.map((share) => {
      const at = new Group();
      at.position.copy(this.way.getPointAt(share));
      const glass = new MeshStandardMaterial({ color: '#cfd6ee', roughness: 0.25 });
      const ball = new Mesh(kit.ball, glass);
      ball.scale.setScalar(0.78);
      ball.position.y = 1.15;
      const socket = new Mesh(kit.cylinder, kit.mat('#6d6a92'));
      socket.scale.set(0.42, 0.7, 0.42);
      socket.position.y = 0.28;
      const rays = new Group();
      rays.position.y = 1.15;
      for (let n = 0; n < 7; n++) {
        const turn = (n / 6) * 220 * DEG - 20 * DEG;
        const ray = new Mesh(kit.ball, kit.mat('#ffe27a'));
        ray.scale.set(0.3, 0.09, 0.09);
        ray.position.set(Math.cos(turn) * 1.35, Math.sin(turn) * 1.35, 0);
        ray.rotation.z = turn;
        rays.add(ray);
      }
      at.add(rays, socket, ball);
      return { glass, rays, at };
    });
    this.spark = new Mesh(kit.ball, new MeshBasicMaterial({ color: '#fff6b0' }));
    this.spark.scale.setScalar(0.3);
    body.add(cable, battery, this.spark, ...this.bulbs.map(({ at }) => at));
    scene.add(new HemisphereLight('#ffffff', '#cfcbe8', 2), body);
  }

  setState(_: null) {}

  protected override layout(aspect: number) {
    this.camera.clearViewOffset();
    super.layout(aspect);
    const { width, height, camera } = this;
    const half = Math.tan((camera.fov / 2) * DEG);
    const floor = height / 2 + PILL_CLEAR;
    const room = Math.min((width * 0.86) / (WIDE * 2 + 2), (floor - height * 0.05) / 8);
    const far = height / 2 / (room * half);
    camera.position.set(0, far * 0.06, far);
    camera.lookAt(0, 0, 0);
    camera.setViewOffset(width, height, 0, height / 2 + room * 3.2 - floor, width, height);
  }

  protected update(_: number, t: number) {
    const { calm, spark, bulbs, way } = this;
    const share = calm ? 0.85 : (t / ROUND_SECONDS) % 1;
    way.getPointAt(share, spark.position);
    spark.position.z = 0.16;
    spark.visible = !calm;
    spark.scale.setScalar(0.27 + Math.sin(t * 22) * 0.05);
    bulbs.forEach(({ glass, rays, at }, n) => {
      const shine = shineAt(n, share);
      glass.color.set('#cfd6ee').lerp(LIT, shine);
      glass.emissive.copy(LIT).multiplyScalar(shine * 0.55);
      rays.visible = shine > 0.02;
      rays.scale.setScalar(0.7 + shine * 0.3);
      at.scale.setScalar(1 + (calm ? 0 : shine * 0.12));
    });
  }

  override dispose() {
    super.dispose();
    this.kit.dispose();
  }
}
