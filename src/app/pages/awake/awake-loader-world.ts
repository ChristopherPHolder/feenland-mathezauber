import { Matrix4 } from 'three';
import { smooth } from '../../shared/three/motion';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { Kit } from '../../shared/three/toy-kit';
import { faceSize, type Layout, layoutFor, openingOf, windowAt } from './awake-layout';
import type { Resident } from './awake-house';
import { LIGHT, DARK, wallOf } from './awake-looks';
import { AwakeStamps, makeFlora, makeHouse } from './awake-models';
import { Color } from 'three';

const DEG = Math.PI / 180;
/** The loader's "Loading…" pill sits about this many pixels under the centre line. */
const PILL_CLEAR = 52;
/** The lights of the four windows go out and on again in this time. */
export const NIGHT_SECONDS = 6;

const HOUSE = { floors: 2, cols: 2, fixed: true, plates: false } as const;
const somebody = (id: number, look: Partial<Resident>): Resident => ({
  id,
  animal: 'bear',
  hat: 'none',
  glasses: false,
  pyjamas: 'stripes',
  thing: 'teddy',
  n: id + 1,
  ...look,
});
const HOME: readonly Resident[] = [
  somebody(0, { animal: 'fox', hat: 'crown', thing: 'book' }),
  somebody(1, { hat: 'cap' }),
  somebody(2, { animal: 'bunny', glasses: true, pyjamas: 'dots' }),
  somebody(3, { animal: 'frog', pyjamas: 'stars', thing: 'mug' }),
];

/** How far the curtains of a window are drawn, from 0 to 1: one after the other, then all open. */
export function drawnAt(t: number, id: number): number {
  const phase = (t % NIGHT_SECONDS) - 0.6 - id * 0.8;
  return smooth(phase / 0.4) - smooth(((t % NIGHT_SECONDS) - (NIGHT_SECONDS - 0.6)) / 0.4);
}

/**
 * The loading scene of Who Is Still Awake?: a tiny house whose lights go out one by one while Flora
 * flies past. Under calm motion everybody looks out and she keeps still.
 */
export class AwakeLoaderWorld extends Stage implements StateWorld<null> {
  private readonly kit = new Kit();
  private readonly stamps = new AwakeStamps(this.kit);
  private readonly flora = makeFlora(this.kit);
  private readonly at: Layout = layoutFor(400, 460, HOUSE);
  private readonly m = new Matrix4();
  private readonly none = new Matrix4();
  private readonly tint = new Color();
  private readonly dark = new Color(DARK);

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { fov: 24, toneMapping: 'neutral' });
    const { kit, scene, sun, fill } = this;
    sun.position.set(4, 6, 9);
    sun.intensity = 1.8;
    fill.intensity = 1.6;
    this.flora.book.visible = false;
    scene.add(makeHouse(kit, this.at, wallOf(0)), this.flora.root, this.stamps.root);
  }

  setState(_: null) {}

  protected override layout(aspect: number) {
    this.camera.clearViewOffset();
    super.layout(aspect);
    const { width, height, camera, at } = this;
    const half = Math.tan((camera.fov / 2) * DEG);
    const floor = height / 2 + PILL_CLEAR;
    const tall = at.ridge + 0.6 - at.ground;
    const room = Math.min((width * 0.8) / 4.2, (floor - height * 0.05) / tall);
    camera.position.set(0, 0, height / 2 / (room * half));
    camera.lookAt(0, 0, 0);
    // The foot of the house stands right above the pill.
    camera.setViewOffset(width, height, 0, height / 2 - room * at.ground - floor, width, height);
  }

  protected update(_: number, t: number) {
    const { calm, stamps, m, none, tint, at, flora } = this;
    const { wide, high } = openingOf(at, false);
    const size = faceSize({ wide, high });
    stamps.begin();
    for (const who of HOME) {
      const { x, y } = windowAt(at, who.id);
      const drawn = calm ? 0 : drawnAt(t, who.id);
      tint.set(LIGHT).lerp(this.dark, drawn);
      stamps.panes.put(none, m.makeScale(wide, high, 1).setPosition(x, y, 0.012), tint);
      stamps.frames(wide, high, 0).put(none, m.makeTranslation(x, y, 0));
      if (drawn > 0.02)
        for (const side of [-1, 1]) {
          m.makeScale(-side * (wide / 2) * drawn, high * 0.8, 1);
          stamps.curtains.put(none, m.setPosition(x + (side * wide) / 2, y, 0.05));
        }
      if (drawn > 0.95) continue;
      const sway = calm ? 0 : Math.sin(t * 1.6 + who.id * 2) * 0.012;
      const tall = size * (1 - drawn * 0.45 + sway);
      m.makeScale(size, tall, size * 0.55);
      stamps.face(who).put(none, m.setPosition(x, y - high / 2 + 0.5 * tall, 0.09));
    }
    stamps.end();
    const way = calm ? 0.2 : Math.sin(t * 0.9);
    flora.root.position.set(way * 1.5, at.ridge + 0.1 + (calm ? 0 : Math.sin(t * 2.6) * 0.08), 0.9);
    flora.root.rotation.z = calm ? 0 : -Math.cos(t * 0.9) * 0.2;
    flora.wings.forEach((wing, n) => {
      const beat = calm ? 0.2 : Math.sin(t * 9) * 0.55;
      wing.rotation.set(0, (n ? 1 : -1) * (0.15 + beat * 0.6), (n ? 1 : -1) * beat * 0.5);
    });
  }

  override dispose() {
    super.dispose();
    this.stamps.dispose();
    this.kit.dispose();
  }
}
