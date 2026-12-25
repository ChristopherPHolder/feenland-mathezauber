import {
  type CanvasTexture,
  Group,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
  Vector3,
} from 'three';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { Kit } from '../../shared/three/toy-kit';
import { makeBalloon } from './globe-models';
import { paintEarth, WORLD } from './globe-paint';

const DEG = Math.PI / 180;
/** The loader's "Loading…" pill sits about this many pixels under the centre line. */
const PILL_CLEAR = 52;
/** The balloon is once round the globe in this time. */
export const ROUND_SECONDS = 7;
const AWAY = 2.05;

/** Where the balloon is on its way round: in front from left to right, behind the globe back. */
export function balloonRound(t: number, into = new Vector3()): Vector3 {
  const a = (t / ROUND_SECONDS) * Math.PI * 2;
  return into.set(-Math.cos(a) * AWAY, 0.25 + Math.sin(a * 2) * 0.1, Math.sin(a) * AWAY);
}

/**
 * The loading scene of Around the World: the globe turns, and Ria's balloon goes round it. Under
 * calm motion both wait in a good place.
 */
export class GlobeLoaderWorld extends Stage implements StateWorld<null> {
  private readonly kit = new Kit();
  private readonly skin: CanvasTexture = paintEarth(1024, WORLD, 'none');
  private readonly ball = new Mesh(
    new SphereGeometry(1.45, 48, 32),
    new MeshStandardMaterial({ map: this.skin, roughness: 0.82 }),
  );
  private readonly balloon = makeBalloon(this.kit).root;

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { fov: 24, toneMapping: 'neutral' });
    const { scene, sun, fill } = this;
    sun.position.set(-4, 5, 9);
    sun.intensity = 2;
    fill.intensity = 0.9;
    const lean = new Group();
    lean.rotation.x = 0.3;
    lean.add(this.ball);
    this.balloon.scale.setScalar(0.27);
    scene.add(new HemisphereLight('#ffffff', '#bfe6ff', 1.3), lean, this.balloon);
  }

  setState(_: null) {}

  protected override layout(aspect: number) {
    this.camera.clearViewOffset();
    super.layout(aspect);
    const { width, height, camera } = this;
    const half = Math.tan((camera.fov / 2) * DEG);
    const floor = height / 2 + PILL_CLEAR;
    const room = Math.min((width * 0.86) / 5.6, (floor - height * 0.04) / 3.5);
    camera.position.set(0, 0, height / 2 / (room * half));
    camera.lookAt(0, 0, 0);
    // The globe rests right above the pill.
    camera.setViewOffset(width, height, 0, height / 2 + room * 1.62 - floor, width, height);
  }

  protected update(_: number, t: number) {
    const now = this.calm ? 1.2 : t + 1.2;
    this.ball.rotation.y = -Math.PI / 2 - 0.3 + (this.calm ? 0 : t * 0.25);
    balloonRound(now, this.balloon.position);
    this.balloon.rotation.z = this.calm ? 0 : Math.sin(t * 1.4) * 0.05;
  }

  override dispose() {
    super.dispose();
    this.skin.dispose();
    this.kit.dispose();
  }
}
