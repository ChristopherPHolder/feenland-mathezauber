import {
  BoxGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  SphereGeometry,
  Vector3,
} from 'three';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { GLASS } from './glass-frame';

const DEG = Math.PI / 180;
/** The window lights pane by pane in this long, then dims and starts over. */
export const LIGHT_SECONDS = 3;
const COLS = 3;
const ROWS = 3;
/** The loader's "Loading…" pill sits about this many pixels under the centre line. */
const PILL_CLEAR = 52;
const FRAME_POINTS: readonly Vector3[] = [
  new Vector3(-1.3, 0, 0.6),
  new Vector3(1.3, 0, 0.6),
  new Vector3(-1.1, 2.9, 0),
  new Vector3(1.1, 2.9, 0),
];
/** A made-up little pattern, mirrored left to right. */
const PATTERN = [1, 0, 1, 3, 2, 3, 0, 4, 0];

/**
 * How lit one pane is at time `t`, from 0 (dark) to 1 (glowing): panes light one after another
 * from the top left, the whole window glows a moment, and then it starts over.
 */
export function paneLight(t: number, index: number): number {
  const into = (t % LIGHT_SECONDS) / LIGHT_SECONDS;
  const start = 0.06 + index * 0.07;
  if (into > 0.92) return Math.max(0, 1 - (into - 0.92) / 0.08);
  return Math.max(0, Math.min(1, (into - start) / 0.08));
}

/**
 * The workshop's loading scene: a little arched window on a stand whose stained-glass panes
 * light up one by one, as if the sun were coming round. Under calm motion it holds a lit window.
 */
export class GlassLoaderWorld extends Stage implements StateWorld<null> {
  private readonly panes: MeshStandardMaterial[] = [];
  private readonly probe = new Vector3();

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { fov: 34 });
    this.fill.intensity = 1.6;
    this.sun.position.set(-3, 8, 7);
    const frame = new MeshStandardMaterial({ color: '#4a3a62', roughness: 0.6 });
    const window = new Group();
    const size = 0.62;
    PATTERN.forEach((colour, index) => {
      const material = new MeshStandardMaterial({
        color: GLASS[colour],
        emissive: GLASS[colour === 0 ? 3 : colour],
        emissiveIntensity: 0,
        roughness: 0.25,
        transparent: true,
        opacity: 0.92,
      });
      this.panes.push(material);
      const pane = new Mesh(new PlaneGeometry(size - 0.06, size - 0.06), material);
      pane.position.set(((index % COLS) - 1) * size, 1.95 - Math.floor(index / COLS) * size, 0.01);
      window.add(pane);
    });
    const back = new Mesh(new BoxGeometry(COLS * size + 0.16, ROWS * size + 0.16, 0.08), frame);
    back.position.set(0, 1.95 - size, -0.04);
    const arch = new Mesh(new SphereGeometry(1.05, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2), frame);
    arch.scale.set(1, 0.42, 0.08);
    arch.position.set(0, 2.37, -0.04);
    const stand = new Mesh(
      new BoxGeometry(2.4, 0.14, 1.1),
      new MeshStandardMaterial({ color: '#b98a5b' }),
    );
    stand.position.set(0, 0.07, 0.2);
    const post = new Mesh(new BoxGeometry(0.14, 0.5, 0.14), frame);
    post.position.set(0, 0.35, 0);
    window.add(back, arch);
    this.scene.add(window, stand, post);
  }

  setState(_: null) {}

  protected override layout(aspect: number) {
    this.camera.clearViewOffset();
    super.layout(aspect);
    // As big as fits above the loader's "Loading…" pill.
    const { width, height } = this;
    const floor = height / 2 + PILL_CLEAR;
    const room = { x: width * 0.8, y: floor - height * 0.08 };
    let distance = 6;
    let box = this.aim(distance);
    while ((box.right - box.left > room.x || box.bottom - box.top > room.y) && distance < 80) {
      distance *= 1.04;
      box = this.aim(distance);
    }
    const centre = (box.left + box.right) / 2 - width / 2;
    this.camera.setViewOffset(width, height, centre, box.bottom - floor, width, height);
  }

  private aim(distance: number) {
    const camera = this.camera;
    camera.position.set(0, 1.3 + Math.sin(12 * DEG) * distance, Math.cos(12 * DEG) * distance);
    camera.lookAt(0, 1.3, 0);
    camera.updateMatrixWorld();
    const box = { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity };
    for (const point of FRAME_POINTS) {
      const { x, y } = this.probe.copy(point).project(camera);
      const px = ((x + 1) / 2) * this.width;
      const py = ((1 - y) / 2) * this.height;
      box.left = Math.min(box.left, px);
      box.right = Math.max(box.right, px);
      box.top = Math.min(box.top, py);
      box.bottom = Math.max(box.bottom, py);
    }
    return box;
  }

  protected update(_: number, t: number) {
    const calm = this.calm;
    this.panes.forEach((pane, index) => {
      pane.emissiveIntensity = (calm ? 1 : paneLight(t, index)) * 0.75;
    });
  }
}
