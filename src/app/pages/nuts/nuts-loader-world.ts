import { Group, HemisphereLight, type Mesh } from 'three';
import { smooth } from '../../shared/three/motion';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { Kit } from '../../shared/three/toy-kit';
import { LEAN } from './nuts-layout';
import { NUT, WOODLAND } from './nuts-looks';
import type { Way } from './nuts-machine';
import { makeLeaf, makeNut, makePart, SquirrelModel } from './nuts-models';

const DEG = Math.PI / 180;
/** The loader's "Loading…" pill sits about this many pixels under the centre line. */
const PILL_CLEAR = 52;
/** One nut: it drops onto the switch, rolls off it, and the switch tips over. */
export const TURN_SECONDS = 1.7;
const DROPS = 0.26;
const ROLLS = 0.5;
const TOP = 1.5;
const FLOOR = -0.95;

export interface SwitchMoment {
  readonly x: number;
  readonly y: number;
  /** In turns, to the right. */
  readonly turn: number;
  /** Where the switch leans to. */
  readonly way: Way;
}
export function switchAt(t: number): SwitchMoment {
  const turn = Math.floor(t / TURN_SECONDS);
  const share = t / TURN_SECONDS - turn;
  const way: Way = turn % 2 ? 1 : -1;
  const on = 0.26;
  if (share < DROPS) {
    const s = share / DROPS;
    return { x: 0, y: TOP + (on - TOP) * s * s, turn: 0, way };
  }
  if (share < ROLLS) {
    const s = (share - DROPS) / (ROLLS - DROPS);
    return { x: way * 0.45 * s, y: on - 0.12 * s * s, turn: way * s * 0.5, way };
  }
  // In the air: the switch has tipped, and is ready for the next one.
  const s = (share - ROLLS) / (1 - ROLLS);
  return {
    x: way * (0.45 + 0.75 * s),
    y: on - 0.12 + (FLOOR - on + 0.12) * s * s,
    turn: way * (0.5 + s * 0.5),
    way: -way as Way,
  };
}

/**
 * The loading scene of The Nut Machine: nut after nut drops onto one big switch, to the left, to the
 * right, to the left. Under calm motion a nut lies on it, and the squirrel looks at us.
 */
export class NutsLoaderWorld extends Stage implements StateWorld<null> {
  private readonly kit = new Kit();
  private readonly body = new Group();
  private readonly tips: Mesh;
  private readonly nut: Mesh;
  private readonly squirrel = new SquirrelModel(this.kit);
  private readonly leaves: readonly Mesh[];
  private lean = 0;

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { fov: 24, toneMapping: 'neutral' });
    const { scene, sun, fill, body, kit, squirrel } = this;
    sun.position.set(-5, 9, 8);
    sun.intensity = 2.1;
    fill.intensity = 0.7;
    this.tips = makePart(kit, 'switch', false);
    this.tips.scale.setScalar(1.5);
    this.nut = makeNut(kit, 'hazel', true);
    this.nut.scale.setScalar(1.25);
    this.nut.position.z = 0.35;
    this.leaves = [NUT.gold, '#e2822f', '#cf5a2c', '#f0a63a'].map((color) => makeLeaf(kit, color));
    const ground = kit.bake('loader ground', () => {
      const into = new Group();
      into.add(
        kit.blob(kit.mat(WOODLAND.moss), 2.7, 0.34, 1.1, 0, -1.28, 0),
        kit.blob(kit.mat(WOODLAND.mossLight), 0.7, 0.16, 0.5, -1.5, -1.02, 0.3),
        kit.blob(kit.mat(WOODLAND.mossLight), 0.5, 0.12, 0.4, 1.3, -1.02, 0.4),
      );
      return into;
    });
    const post = kit.bake('loader post', () => {
      const into = new Group();
      into.add(kit.blob(kit.mat('#7a4d2e'), 0.13, 0.62, 0.13, 0, -0.55, -0.1));
      return into;
    });
    squirrel.root.position.set(-1.75, -1, 0.1);
    squirrel.basket.visible = false;
    body.add(ground, post, this.tips, this.nut, squirrel.root, ...this.leaves);
    scene.add(new HemisphereLight('#fff8e8', '#c9a878', 1.7), body);
  }

  setState(_: null) {}

  protected override layout(aspect: number) {
    this.camera.clearViewOffset();
    super.layout(aspect);
    const { width, height, camera } = this;
    const half = Math.tan((camera.fov / 2) * DEG);
    const floor = height / 2 + PILL_CLEAR;
    const room = Math.min((width * 0.82) / 5, (floor - height * 0.06) / 3.2);
    const far = height / 2 / (room * half);
    camera.position.set(0, far * 0.1, far);
    camera.lookAt(0, 0, 0);
    camera.setViewOffset(width, height, 0, height / 2 + room * 1.4 - floor, width, height);
  }

  protected update(dt: number, t: number) {
    const { calm, nut, tips, squirrel, leaves } = this;
    const { x, y, turn, way } = calm ? { x: 0, y: 0.26, turn: 0, way: 1 } : switchAt(t);
    nut.position.x = x * 1.15;
    nut.position.y = y + 0.06;
    nut.rotation.z = -turn * Math.PI * 2;
    const goal = -way * LEAN * DEG;
    this.lean += (goal - this.lean) * (calm ? 1 : Math.min(1, dt * 14));
    tips.rotation.z = this.lean;
    squirrel.root.rotation.y = calm ? 0.3 : 0.3 + Math.sin(t * 2) * 0.12;
    squirrel.root.position.y =
      -1 + (calm ? 0 : Math.abs(Math.sin((t * Math.PI) / TURN_SECONDS)) * 0.1);
    leaves.forEach((leaf, n) => {
      leaf.visible = !calm;
      const share = (((t * 0.22 + n / leaves.length) % 1) + 1) % 1;
      leaf.position.set(
        1.1 + (n % 2) * 0.9 - n * 0.7 + Math.sin(t * 1.5 + n) * 0.25,
        1.8 - share * 2.7,
        -0.4,
      );
      leaf.scale.setScalar(Math.max(0.001, smooth(Math.min(share, 1 - share) * 8)));
      leaf.rotation.set(t * 1.7 + n, t * 1.2 + n * 2, Math.sin(t + n));
    });
  }

  override dispose() {
    super.dispose();
    this.kit.dispose();
  }
}
