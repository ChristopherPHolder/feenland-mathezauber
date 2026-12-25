import { Group, Matrix4, Mesh, type MeshStandardMaterial, TorusGeometry } from 'three';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { Kit } from '../../shared/three/toy-kit';
import type { Field } from './turtle-land';
import { spotAt } from './turtle-layout';
import { FIELD_TOP, LandStamps, MATILDA, Turtle, WATER } from './turtle-models';

const DEG = Math.PI / 180;
const PITCH = 42 * DEG;
/** The loader's "Loading…" pill sits about this many pixels under the centre line. */
const PILL_CLEAR = 52;
/** Half of what has to be in the picture. */
const HALF_WIDTH = 3.1;
/** One ring on the water lives this long. */
export const RING_SECONDS = 3;
const RINGS = 3;

const GRID = { cols: 3, rows: 2 };
const LAND: readonly Field[] = [
  { land: 'forest', houses: 0 },
  { land: 'forest', houses: 1 },
  { land: 'meadow', houses: 0 },
  { land: 'lake', houses: 0 },
  { land: 'meadow', houses: 1 },
  { land: 'meadow', houses: 0 },
];

/** How wide a ring on the water is at this share of its life, and how much of it still shows. */
export function ringAt(share: number): { size: number; shows: number } {
  return { size: 1 + share * 0.36, shows: Math.sin(share * Math.PI) * 0.5 };
}

/**
 * The loading scene of Turtle Land: Matilda paddles along with a little land on her shell, and
 * rings run out over the water. Under calm motion she lies still.
 */
export class TurtleLoaderWorld extends Stage implements StateWorld<null> {
  private readonly kit = new Kit();
  private readonly stamps = new LandStamps(this.kit, LAND.length);
  private readonly turtle = new Turtle(this.kit, GRID, MATILDA, true);
  private readonly body = new Group();
  private readonly rings: Mesh[] = [];
  private readonly m = new Matrix4();

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { fov: 24, toneMapping: 'neutral' });
    const { kit, scene, sun, fill, turtle, body } = this;
    sun.position.set(-4, 9, 6);
    sun.color.set('#fff6dc');
    sun.intensity = 2.4;
    fill.color.set('#e6f6ff');
    fill.intensity = 1.6;
    body.add(turtle.root);
    scene.add(body, this.stamps.root);
    const hoop = kit.shape('ring on the water', () => new TorusGeometry(1, 0.02, 4, 48));
    for (let n = 0; n < RINGS; n++) {
      const ring = new Mesh(
        hoop,
        kit.mat(['#ffffff', '#fefefe', '#fdfdfd'][n]!, { transparent: true, opacity: 0 }),
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = WATER;
      this.rings.push(ring);
      scene.add(ring);
    }
  }

  setState(_: null) {}

  protected override layout(aspect: number) {
    this.camera.clearViewOffset();
    super.layout(aspect);
    const { width, height, camera } = this;
    const half = Math.tan((camera.fov / 2) * DEG);
    const floor = height / 2 + PILL_CLEAR;
    const room = Math.min((width * 0.8) / (HALF_WIDTH * 2), (floor - height * 0.08) / 3.4);
    const distance = height / 2 / (room * half);
    camera.position.set(0.25, Math.sin(PITCH) * distance, Math.cos(PITCH) * distance);
    camera.lookAt(0.25, 0, 0);
    // Its lower edge ends right above the pill.
    camera.setViewOffset(width, height, 0, height / 2 + room * 1.75 - floor, width, height);
  }

  protected update(_: number, t: number) {
    const { calm, turtle, body, stamps, rings, m } = this;
    body.position.y = calm ? 0 : Math.sin(t * 1.6) * 0.05;
    body.rotation.set(calm ? 0 : Math.sin(t * 1.3) * 0.03, 0, calm ? 0 : Math.sin(t * 1.6) * 0.025);
    turtle.move(t, calm ? 0 : 1.6, !calm && t % 3.4 < 0.13, 1.5);
    turtle.head.rotation.set(-0.35, -0.8 + (calm ? 0 : Math.sin(t * 0.9) * 0.18), 0, 'YXZ');
    body.updateMatrixWorld(true);
    const to = body.matrixWorld;
    stamps.begin();
    LAND.forEach((field, at) => {
      const { x, z } = spotAt(GRID, at);
      stamps.fields[field.land].put(to, m.makeTranslation(x, 0, z));
      if (field.houses) stamps.houses.put(to, m.makeTranslation(x, FIELD_TOP, z + 0.28));
      else if (field.land !== 'forest') {
        const hop = calm ? 0 : Math.max(0, Math.sin(t * 5 + at * 2)) * 0.14;
        stamps.animals[field.land].put(to, m.makeTranslation(x, FIELD_TOP + hop, z + 0.1));
      }
    });
    stamps.end();
    rings.forEach((ring, n) => {
      const { size, shows } = ringAt(calm ? 0.4 : (t / RING_SECONDS + n / RINGS) % 1);
      ring.scale.set(2.4 * size, 1.9 * size, 1);
      ring.visible = !calm || n === 0;
      (ring.material as MeshStandardMaterial).opacity = shows;
    });
  }

  override dispose() {
    super.dispose();
    this.kit.dispose();
  }
}
