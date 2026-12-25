import { Matrix4, type Mesh } from 'three';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { Kit } from '../../shared/three/toy-kit';
import { type Hue } from './wash-lines';
import { makePost, makeSpider, WashStamps } from './wash-models';

const DEG = Math.PI / 180;
/** The loader's "Loading…" pill sits about this many pixels under the centre line. */
const PILL_CLEAR = 52;
/** Half of what has to be in the picture. */
const HALF_WIDTH = 2.7;
const SOCKS: readonly Hue[] = [0, 1, 2, 3, 0];
/** Wilma runs from one post to the other in this time. */
export const RUN_SECONDS = 2.4;

/** Where she is on the line, from -1 to 1, and which way she runs. */
export function runAt(t: number): { at: number; way: 1 | -1 } {
  const phase = (t / RUN_SECONDS) % 2;
  return phase < 1 ? { at: phase * 2 - 1, way: 1 } : { at: 3 - phase * 2, way: -1 };
}

/**
 * The loading scene of Washing Day: Wilma runs to and fro on her line, and the socks under her
 * swing. Under calm motion she sits still.
 */
export class WashLoaderWorld extends Stage implements StateWorld<null> {
  private readonly kit = new Kit();
  private readonly stamps = new WashStamps(this.kit);
  private readonly wilma = makeSpider(this.kit);
  private readonly posts: Mesh[] = [];
  private readonly m = new Matrix4();
  private readonly none = new Matrix4();

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { fov: 24, toneMapping: 'neutral' });
    const { kit, scene, sun, fill } = this;
    sun.position.set(-3, 6, 9);
    sun.color.set('#fff6dc');
    sun.intensity = 1.8;
    fill.intensity = 1.7;
    for (const x of [-2.6, 2.6]) {
      const post = makePost(kit, 1.9);
      post.position.set(x, -1.7, 0);
      this.posts.push(post);
      scene.add(post);
    }
    this.wilma.root.scale.setScalar(0.62);
    scene.add(this.wilma.root, this.stamps.root);
  }

  setState(_: null) {}

  protected override layout(aspect: number) {
    this.camera.clearViewOffset();
    super.layout(aspect);
    const { width, height, camera } = this;
    const half = Math.tan((camera.fov / 2) * DEG);
    const floor = height / 2 + PILL_CLEAR;
    const room = Math.min((width * 0.8) / (HALF_WIDTH * 2), (floor - height * 0.06) / 2.9);
    camera.position.set(0, 0, height / 2 / (room * half));
    camera.lookAt(0, 0, 0);
    // Its lower edge ends right above the pill.
    camera.setViewOffset(width, height, 0, height / 2 + room * 1.75 - floor, width, height);
  }

  protected update(_: number, t: number) {
    const { calm, stamps, m, none, wilma } = this;
    const { at, way } = calm ? { at: 0.2, way: 1 as const } : runAt(t);
    const x = at * 2.1;
    const sagging = (place: number) => 0.14 * (1 - (place / 2.6) ** 2);
    // The line gives where she is.
    const dip = (place: number) =>
      sagging(place) + 0.1 * Math.max(0, 1 - Math.abs(place - x) / 1.2);
    stamps.begin();
    for (let n = 0; n < 16; n++) {
      const [from, to] = [-2.6 + n * 0.325, -2.6 + (n + 1) * 0.325];
      const [a, b] = [-dip(from), -dip(to)];
      m.makeRotationZ(Math.atan2(b - a, to - from));
      m.scale(wilma.root.scale.clone().set(0.34, 0.03, 0.03));
      m.setPosition((from + to) / 2, (a + b) / 2, 0);
      stamps.ropes.put(none, m);
    }
    SOCKS.forEach((hue, n) => {
      const place = (n - 2) * 0.98;
      m.makeRotationZ(calm ? 0 : Math.sin(t * 2.2 + n) * 0.1);
      m.setPosition(place, -dip(place), 0);
      stamps.socks[hue]!.put(none, m);
      m.setPosition(place - 0.03, -dip(place) + 0.01, 0);
      stamps.pegs.put(none, m);
    });
    stamps.end();
    const { root, legs } = wilma;
    root.position.set(x, -dip(x) + 0.42 + (calm ? 0 : Math.abs(Math.sin(t * 9)) * 0.04), 0.2);
    root.rotation.set(0, calm ? 0 : way * 0.5, 0);
    legs.forEach(({ pivot }, n) => {
      pivot.rotation.z = calm ? 0 : Math.sin(t * 16 + n * 1.7) * 0.2;
    });
  }

  override dispose() {
    super.dispose();
    this.stamps.dispose();
    this.kit.dispose();
  }
}
