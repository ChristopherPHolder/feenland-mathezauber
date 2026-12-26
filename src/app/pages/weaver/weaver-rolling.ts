import {
  Color,
  CylinderGeometry,
  Euler,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  Quaternion,
  TorusGeometry,
  Vector3,
} from 'three';
import type { Kit } from '../../shared/three/toy-kit';
import type { Loom } from './weaver-layout';
import { slack, YARN_TONE, yarnAt } from './weaver-yarn';

/** The thread is drawn in this many pieces; the last ones fly up in the wind when it has run out. */
const PIECES = 72;
const LOOSE = 9;
const DEPTH = 0.85;
/** As thick as the thread lies there, half. */
const THICK = 0.045;

/** A ball of wool as big as one unit, wound round and round. */
export const woolBall = (kit: Kit, key: string, tone: string): Mesh =>
  kit.bake(key, () => {
    const group = new Group();
    const wool = kit.mat(tone, { roughness: 1 });
    const dark = kit.mat(`#${new Color(tone).multiplyScalar(0.72).getHexString()}`);
    group.add(kit.blob(wool, 1, 1, 1));
    for (let turn = 0; turn < 6; turn++) {
      const strand = new Mesh(
        kit.shape('strand', () => new TorusGeometry(0.97, 0.064, 6, 24)),
        turn % 2 ? wool : dark,
      );
      strand.rotation.set(turn * 0.55, turn * 1.1, 0);
      group.add(strand);
    }
    return group;
  });

/** The yarn that tells the time: a ball rolls along under the loom and unwinds as it goes. */
export class RollingBall {
  readonly root = new Group();
  private readonly ball: Mesh;
  private readonly thread: InstancedMesh;
  private readonly matrix = new Matrix4();
  private readonly turn = new Quaternion();
  private readonly euler = new Euler();
  private readonly spot = new Vector3();
  private readonly size = new Vector3();

  constructor(kit: Kit) {
    this.ball = woolBall(kit, 'rolling yarn', YARN_TONE);
    this.ball.castShadow = true;
    this.thread = new InstancedMesh(
      kit.shape('yarn thread', () => new CylinderGeometry(1, 1, 1, 6).rotateZ(Math.PI / 2)),
      kit.mat(YARN_TONE, { roughness: 1 }),
      PIECES,
    );
    this.thread.frustumCulled = false;
    this.root.add(this.ball, this.thread);
    this.root.visible = false;
  }

  /** `there` is how far it has come out, `wind` how hard it blows (0 with calm motion). */
  update(loom: Loom, gone: number, there: number, ground: number, wind: number, t: number) {
    const { root, ball, thread } = this;
    root.visible = there > 0.02;
    if (!root.visible) return;
    const { from, x, radius } = yarnAt(loom, gone);
    const r = radius * there;
    ball.visible = r > 0.01;
    ball.position.set(x, ground + r, DEPTH);
    ball.scale.setScalar(Math.max(0.001, r));
    // It really rolls: once round for every length of its own thread.
    ball.rotation.z = -(x - from) / 0.42;
    const step = (yarnAt(loom, 1).x - from) / PIECES;
    const many = Math.min(PIECES, Math.ceil((x - from) / step));
    thread.count = many;
    // The empty end is no longer held down by the ball.
    const free = gone > 0.995 ? 1 : 0;
    const height = (n: number) => {
      const loose = Math.max(0, n - (PIECES - LOOSE)) / LOOSE;
      const wave = 0.42 + 0.16 * wind * Math.sin(t * 7 - n * 0.7);
      return ground + slack(from + n * step) * there + free * loose * loose * wave;
    };
    for (let n = 0; n < many; n++) {
      const [a, b] = [height(n), height(n + 1)];
      const end = Math.min(x, from + (n + 1) * step);
      const start = from + n * step;
      this.turn.setFromEuler(this.euler.set(0, 0, Math.atan2(b - a, step)));
      this.spot.set((start + end) / 2, (a + b) / 2, DEPTH);
      this.size.set(Math.hypot(end - start, b - a) * 1.12, THICK * there, THICK * there);
      thread.setMatrixAt(n, this.matrix.compose(this.spot, this.turn, this.size));
    }
    thread.instanceMatrix.needsUpdate = true;
  }
}
