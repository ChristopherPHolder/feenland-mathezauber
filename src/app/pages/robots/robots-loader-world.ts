import { Group, HemisphereLight, type Mesh } from 'three';
import { easeOut, smooth } from '../../shared/three/motion';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { Kit } from '../../shared/three/toy-kit';
import { makeHole, makePart, RobotModel } from './robots-models';
import { cellsOf } from './robots-parts';
import { bellyOf } from './robots-solver';

const DEG = Math.PI / 180;
/** The loader's "Loading…" pill sits about this many pixels under the centre line. */
const PILL_CLEAR = 52;
/** The part flies in, the robot is awake for a moment, and dozes off again. */
export const NAP_SECONDS = 4.4;
const LANDS = 0.24;
const LEAVES = 0.82;

/** Where the part is: `way` from far away (0) to its place (1), and how far it still has to turn. */
export function napAt(t: number): { way: number; turn: number; awake: boolean } {
  const share = (((t / NAP_SECONDS) % 1) + 1) % 1;
  if (share < LANDS) {
    const way = easeOut(share / LANDS);
    return { way, turn: (1 - way) * Math.PI, awake: false };
  }
  const gone = smooth((share - LEAVES) / (1 - LEAVES));
  return { way: 1 - gone, turn: -gone * Math.PI * 0.5, awake: share < LEAVES - 0.04 };
}

/**
 * The loading scene of The Sleepy Robots: a part turns its way into the belly, the robot wakes up,
 * waves, and nods off again. Under calm motion it is simply awake.
 */
export class RobotsLoaderWorld extends Stage implements StateWorld<null> {
  private readonly kit = new Kit();
  private readonly robot = new RobotModel(this.kit, 1, 2, 2);
  private readonly part: Mesh = makePart(this.kit, 'battery');
  private readonly body = new Group();

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { fov: 24, toneMapping: 'neutral' });
    const { scene, sun, fill, body, robot, part } = this;
    sun.position.set(-4, 8, 9);
    sun.intensity = 2;
    fill.intensity = 0.9;
    const hole = makeHole(this.kit, bellyOf(cellsOf('##/##')));
    hole.position.set(-1, 1, 0);
    body.add(robot.root, hole, part);
    scene.add(new HemisphereLight('#fff6e4', '#5a4a80', 1.5), body);
  }

  setState(_: null) {}

  protected override layout(aspect: number) {
    this.camera.clearViewOffset();
    super.layout(aspect);
    const { width, height, camera } = this;
    const half = Math.tan((camera.fov / 2) * DEG);
    const floor = height / 2 + PILL_CLEAR;
    const room = Math.min((width * 0.8) / 6.4, (floor - height * 0.06) / 5.9);
    camera.position.set(0, 0, height / 2 / (room * half));
    camera.lookAt(0, 0, 0);
    // Its feet stand right above the pill.
    camera.setViewOffset(width, height, 0, height / 2 + room * 2.2 - floor, width, height);
  }

  protected update(_: number, t: number) {
    const { calm, robot, part, body } = this;
    const { way, turn, awake } = calm ? { way: 1, turn: 0, awake: true } : napAt(t);
    robot.wake(awake);
    part.position.set((1 - way) * 3.4, (1 - way) * 1.6, (1 - way) * 1.4);
    part.rotation.z = turn;
    part.scale.setScalar(0.4 + way * 0.6);
    const [left, right] = robot.arms;
    const wave = awake && !calm ? Math.sin(t * 10) * 0.25 : 0;
    left.rotation.z = awake ? -2.05 + wave : 0;
    right.rotation.z = awake ? 2.05 + wave : 0;
    robot.head.rotation.z = awake ? wave * 0.3 : -0.07;
    body.rotation.y = calm ? -0.2 : Math.sin(t * 0.8) * 0.25 - 0.1;
  }

  override dispose() {
    super.dispose();
    this.kit.dispose();
  }
}
