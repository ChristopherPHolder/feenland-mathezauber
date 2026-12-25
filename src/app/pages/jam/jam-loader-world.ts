import { Color, Group, Matrix4, Mesh } from 'three';
import { Heap } from '../../shared/three/heap';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { Kit } from '../../shared/three/toy-kit';
import { BRANCH_WOOD, PINK } from './jam-looks';
import { BODY, LeafStamps, makeHat } from './jam-models';

const DEG = Math.PI / 180;
const PITCH = 16 * DEG;
/** The loader's "Loading…" pill sits about this many pixels under the centre line. */
const PILL_CLEAR = 52;
/** Half of what has to be in the picture. */
const HALF_WIDTH = 2.6;
const BALLS = 7;
/** One hump runs from the tail to the head in this time. */
export const HUMP_SECONDS = 1.1;

/** How high a part of the body is lifted at this moment: a hump that runs from tail to head. */
export function humpAt(part: number, t: number): number {
  const phase = (t / HUMP_SECONDS) * 2 - part / (BALLS - 1);
  const near = (((phase % 2) + 2) % 2) - 0.5;
  return Math.max(0, Math.cos(near * Math.PI)) * 0.34;
}

/**
 * The loading scene of Caterpillar Jam: Rosa humps along a twig, and its little leaves pass by.
 * Under calm motion she sits still.
 */
export class JamLoaderWorld extends Stage implements StateWorld<null> {
  private readonly kit = new Kit();
  private readonly stamps = new LeafStamps(this.kit);
  private readonly hat = makeHat(this.kit, 'A');
  private readonly twigs: Mesh[] = [];
  private readonly rosa = new Group();
  private readonly face = new Group();
  private readonly m = new Matrix4();
  private readonly pink = new Color(PINK);
  private readonly light = new Color(PINK).lerp(new Color('#ffffff'), 0.28);
  private readonly dark = new Color(PINK).multiplyScalar(0.62);

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { fov: 24, toneMapping: 'neutral' });
    const { kit, scene, sun, fill } = this;
    sun.position.set(-4, 9, 6);
    sun.color.set('#fff6dc');
    sun.intensity = 2.4;
    fill.color.set('#f0ffe6');
    fill.intensity = 1.6;
    for (let n = 0; n < 2; n++) {
      const twig = kit.bake('twig', () => {
        const h = new Heap(kit);
        h.rod(BRANCH_WOOD, [-3, -0.16, 0], [3, -0.16, 0], 0.16);
        for (const [x, side] of [
          [-2.3, 1],
          [-0.4, -1],
          [1.5, 1],
        ] as const) {
          h.rod('#5fae40', [x, -0.1, side * 0.1], [x + 0.3, 0.02, side * 0.5], 0.03);
          h.round(
            '#7cc552',
            [x + 0.5, 0.05, side * 0.75],
            [0.42, 0.04, 0.24],
            [side * 0.3, side * -0.7, 0],
          );
        }
        return h.root;
      });
      this.twigs.push(twig);
      scene.add(twig);
    }
    this.face.add(this.hat);
    this.rosa.add(this.face);
    scene.add(this.rosa, this.stamps.root);
  }

  setState(_: null) {}

  protected override layout(aspect: number) {
    this.camera.clearViewOffset();
    super.layout(aspect);
    const { width, height, camera } = this;
    const half = Math.tan((camera.fov / 2) * DEG);
    const floor = height / 2 + PILL_CLEAR;
    const room = Math.min((width * 0.8) / (HALF_WIDTH * 2), (floor - height * 0.08) / 2.2);
    const distance = height / 2 / (room * half);
    camera.position.set(0, Math.sin(PITCH) * distance, Math.cos(PITCH) * distance);
    camera.lookAt(0, 0, 0);
    // Its lower edge ends right above the pill.
    camera.setViewOffset(width, height, 0, height / 2 + room * 0.7 - floor, width, height);
  }

  protected update(_: number, t: number) {
    const { calm, stamps, m, rosa, twigs } = this;
    const walked = calm ? 0 : (t * 0.75) % 6;
    twigs.forEach((twig, n) => (twig.position.x = n * 6 - walked));
    rosa.updateMatrixWorld(true);
    const to = rosa.matrixWorld;
    stamps.begin();
    for (let n = 0; n < BALLS; n++) {
      const lift = calm ? 0 : humpAt(n, t);
      const x = (n - (BALLS - 1) / 2) * 0.42;
      const head = n === BALLS - 1;
      const r = head ? 0.36 : BODY;
      m.makeScale(r, r, r).setPosition(x, r + lift, 0);
      stamps.balls.put(to, m, n % 2 ? this.light : this.pink);
      if (head) {
        this.face.position.set(x, r + lift, 0);
        this.face.rotation.set(-0.1, 0.75, calm ? 0 : Math.sin(t * 2) * 0.06);
        this.face.updateMatrixWorld(true);
        stamps.faces.put(this.face.matrixWorld, m.identity());
        continue;
      }
      for (const side of [-1, 1]) {
        m.makeScale(0.085, 0.08, 0.085).setPosition(x, 0.07 + lift, side * 0.2);
        stamps.feet.put(to, m, this.dark);
      }
    }
    stamps.end();
  }

  override dispose() {
    super.dispose();
    this.stamps.dispose();
    this.kit.dispose();
  }
}
