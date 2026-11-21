import {
  BoxGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
  Vector3,
} from 'three';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';

const DEG = Math.PI / 180;
/** The bars grow and the frog hops across in this long, then the scene starts over. */
export const LOOP_SECONDS = 3;
const BARS = [0.9, 1.6, 1.2];
const PITCH = 16;
/** The loader's "Loading…" pill sits about this many pixels under the centre line. */
const PILL_CLEAR = 52;
const FRAME_POINTS: readonly Vector3[] = [
  new Vector3(-2, 0, 1),
  new Vector3(2, 0, 1),
  new Vector3(-1.6, 2.4, -0.6),
  new Vector3(1.6, 2.4, -0.6),
];

/** How tall bar `index` has grown at time `t`, from 0 to 1. Bars grow one after another. */
export function barGrowth(t: number, index: number): number {
  const into = (t % LOOP_SECONDS) / LOOP_SECONDS;
  const start = 0.1 + index * 0.18;
  return Math.max(0, Math.min(1, (into - start) / 0.2));
}

/** Where the frog is on its hop across, from -1 (left) to 1 (right), and how high it is. */
export function frogHop(t: number): { x: number; y: number } {
  const into = (t % LOOP_SECONDS) / LOOP_SECONDS;
  const hops = 4;
  const phase = (into * hops) % 1;
  return { x: -1 + into * 2, y: Math.sin(phase * Math.PI) };
}

/**
 * The meadow's loading scene: a little wooden signboard whose flower-stem bars grow one by one
 * while a frog hops past in front. Under calm motion the bars stand full and the frog sits.
 */
export class MeadowLoaderWorld extends Stage implements StateWorld<null> {
  private readonly stems: { bar: Mesh; flower: Mesh; height: number }[] = [];
  private readonly frog = new Group();
  private readonly probe = new Vector3();

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { fov: 34 });
    this.fill.intensity = 1.7;
    this.sun.position.set(-3, 9, 7);
    const wood = new MeshStandardMaterial({ color: '#a06a38', roughness: 0.9 });
    const paper = new MeshStandardMaterial({ color: '#fffaf0', roughness: 1 });
    const grass = new Mesh(
      new CylinderGeometry(2.6, 2.6, 0.2, 40),
      new MeshStandardMaterial({ color: '#7cc46a', roughness: 1 }),
    );
    grass.position.y = -0.1;
    const board = new Mesh(new BoxGeometry(2.6, 1.9, 0.12), wood);
    board.position.set(0, 1.4, -0.6);
    const sheet = new Mesh(new BoxGeometry(2.3, 1.6, 0.04), paper);
    sheet.position.set(0, 1.4, -0.52);
    for (const x of [-1.1, 1.1]) {
      const post = new Mesh(new BoxGeometry(0.14, 1.4, 0.14), wood);
      post.position.set(x, 0.5, -0.6);
      this.scene.add(post);
    }
    this.scene.add(grass, board, sheet);
    const stemMaterial = new MeshStandardMaterial({ color: '#4f9a3a' });
    const petals = ['#f4a0c0', '#ffd23f', '#b9a3e3'];
    BARS.forEach((height, index) => {
      const geometry = new BoxGeometry(0.22, 1, 0.06);
      geometry.translate(0, 0.5, 0);
      const bar = new Mesh(geometry, stemMaterial);
      const flower = new Mesh(
        new SphereGeometry(0.16, 16, 10),
        new MeshStandardMaterial({ color: petals[index] }),
      );
      flower.scale.set(1, 1, 0.5);
      for (const part of [bar, flower]) part.position.set(-0.7 + index * 0.7, 0.66, -0.48);
      this.stems.push({ bar, flower, height });
      this.scene.add(bar, flower);
    });
    const green = new MeshStandardMaterial({ color: '#5fb34a', roughness: 0.7 });
    const body = new Mesh(new SphereGeometry(0.28, 20, 14), green);
    body.scale.set(1.2, 0.8, 1);
    body.position.y = 0.22;
    const white = new MeshStandardMaterial({ color: '#ffffff' });
    const black = new MeshStandardMaterial({ color: '#1d2a1a' });
    for (const side of [-1, 1]) {
      const eye = new Mesh(new SphereGeometry(0.1, 12, 8), white);
      eye.position.set(0.12, 0.44, side * 0.13);
      const pupil = new Mesh(new SphereGeometry(0.05, 10, 8), black);
      pupil.position.set(0.2, 0.45, side * 0.13);
      this.frog.add(eye, pupil);
    }
    this.frog.add(body);
    this.frog.position.z = 0.7;
    this.scene.add(this.frog);
  }

  setState(_: null) {}

  protected override layout(aspect: number) {
    this.camera.clearViewOffset();
    super.layout(aspect);
    // As big as fits above the loader's "Loading…" pill.
    const { width, height } = this;
    const floor = height / 2 + PILL_CLEAR;
    const room = { x: width * 0.85, y: floor - height * 0.08 };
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
    camera.position.set(0, 1 + Math.sin(PITCH * DEG) * distance, Math.cos(PITCH * DEG) * distance);
    camera.lookAt(0, 1, 0);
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
    this.stems.forEach((stem, index) => {
      const grow = (calm ? 1 : barGrowth(t, index)) * stem.height;
      stem.bar.scale.y = Math.max(0.02, grow);
      stem.flower.position.y = 0.66 + grow;
    });
    const hop = calm ? { x: 0.6, y: 0 } : frogHop(t);
    this.frog.position.x = hop.x * 2;
    this.frog.position.y = hop.y * 0.35;
  }
}
