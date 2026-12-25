import {
  BoxGeometry,
  CatmullRomCurve3,
  CircleGeometry,
  CylinderGeometry,
  Group,
  InstancedMesh,
  Mesh,
  Object3D,
  Vector3,
} from 'three';
import { clamp01, easeOutBack, smooth } from '../../shared/three/motion';
import { ball, paint } from '../../shared/three/animals/critter';

const ANT_COUNT = 6;
/** The ants are big enough to read on a phone: about a guest's paw long. */
const ANT_SIZE = 2.3;
const ANT_GAP = 0.6;
/** Dirt specks along the trail. */
const SPECKS = 70;
/** Where the biscuit lies: on its napkin at the front of the blanket, clear of food and plates. */
const BISCUIT = { x: -0.7, z: 2.06, radius: 0.36 } as const;
/** The lap of honour in front of the food, once the ants have the biscuit. */
const LAP = { x: 0.1, z: 2.22, across: 1.75, deep: 0.16, speed: 0.72 } as const;
/** Seconds until the ants stand under the biscuit, and until it is up. */
const GATHER = 0.55;
const LIFT = 0.35;
/** Four ants carry (along, across), one marches in front and one behind. */
const PLACES = [
  [0.2, 0.17],
  [0.2, -0.17],
  [-0.2, 0.17],
  [-0.2, -0.17],
  [0.86, 0],
  [-0.86, 0],
] as const;
/** How high the carriers hold it. */
const HELD = 0.34;

/**
 * The ant line: a little trail through the grass from the right, and six ants that march along
 * it, over the edge of the blanket and along its front toward the big biscuit that is the bonus.
 * In the last quarter they scurry. When they arrive they heave it up and parade it round in front
 * of the friends until the share is made; then they bring it back. Shared in time, they turn and
 * run without it.
 */
export class AntLine {
  readonly root = new Group();
  private readonly ants: Group[] = [];
  private readonly biscuit: Group;
  private readonly path: CatmullRomCurve3;
  private readonly length: number;
  private readonly point = new Vector3();
  private readonly tangent = new Vector3();
  private servedAt = -1;

  /** `edge` is the blanket's half width, where the worn trail ends and the cloth begins. */
  constructor(edge: number) {
    this.path = new CatmullRomCurve3([
      new Vector3(4.5, 0, 0.7),
      new Vector3(3.5, 0, 1.55),
      new Vector3(2.3, 0, 1.98),
      new Vector3(1.1, 0, 1.96),
      new Vector3(BISCUIT.x + BISCUIT.radius + 0.34, 0, BISCUIT.z),
    ]);
    this.length = this.path.getLength();

    // The trail: worn earth speckled along the way, two specks wide.
    const specks = new InstancedMesh(
      new CircleGeometry(0.1, 10),
      paint('#b08a52', { roughness: 1, transparent: true, opacity: 0.75 }),
      SPECKS,
    );
    const dummy = new Object3D();
    let laid = 0;
    for (let i = 0; i < SPECKS; i++) {
      const u = (i + 0.5) / SPECKS;
      this.path.getPointAt(u, this.point);
      // The trail is worn into the grass only; on the cloth the ants just walk.
      if (this.point.x < edge + 0.12) continue;
      this.path.getTangentAt(u, this.tangent);
      const side = (i % 2 ? 1 : -1) * (0.08 + ((i * 7) % 5) * 0.025);
      dummy.position.set(
        this.point.x - this.tangent.z * side,
        0.015,
        this.point.z + this.tangent.x * side,
      );
      dummy.rotation.set(-Math.PI / 2, 0, 0);
      dummy.scale.set(1 + ((i * 3) % 4) * 0.25, 0.7 + ((i * 5) % 3) * 0.2, 1);
      dummy.updateMatrix();
      specks.setMatrixAt(laid++, dummy.matrix);
    }
    specks.count = laid;
    specks.receiveShadow = true;
    this.root.add(specks);

    const napkin = new Mesh(new BoxGeometry(0.86, 0.012, 0.86), paint('#7fc4ef'));
    napkin.position.set(BISCUIT.x, 0.02, BISCUIT.z);
    napkin.rotation.y = 0.5;
    napkin.receiveShadow = true;
    this.biscuit = buildBiscuit();
    this.root.add(napkin, this.biscuit);
    this.buildAnts();
    this.root.visible = false;
  }

  /** Where the biscuit is, for the friends who look after it. */
  get prize(): Vector3 {
    return this.biscuit.position;
  }

  private buildAnts() {
    const body = paint('#4a2718', { roughness: 0.4 });
    const white = paint('#ffffff', { roughness: 0.3 });
    const pupil = paint('#1c120c', { roughness: 0.3 });
    const leg = new BoxGeometry(0.014, 0.014, 0.15);
    const feeler = new CylinderGeometry(0.007, 0.007, 0.12, 4);
    for (let i = 0; i < ANT_COUNT; i++) {
      const ant = new Group();
      // Abdomen, waist and head, facing +x, with a shiny back so the shape reads on grass.
      ant.add(ball(body, 0.068, -0.1, 0.07, 0, [1.3, 1, 1], 10));
      ant.add(ball(body, 0.042, 0, 0.065, 0, [1.1, 1, 1], 8));
      ant.add(ball(body, 0.06, 0.085, 0.085, 0, [1, 1, 1], 10));
      for (const side of [-1, 1]) {
        ant.add(ball(white, 0.024, 0.122, 0.112, side * 0.032, [1, 1, 1], 8));
        ant.add(ball(pupil, 0.012, 0.141, 0.116, side * 0.034, [1, 1, 1], 6));
        for (const at of [-0.035, 0, 0.035]) {
          const mesh = new Mesh(leg, body);
          mesh.position.set(at, 0.04, side * 0.06);
          mesh.rotation.y = at * 6 * side;
          ant.add(mesh);
        }
        const antenna = new Mesh(feeler, body);
        antenna.position.set(0.12, 0.16, side * 0.03);
        antenna.rotation.set(side * 0.5, 0, -0.5);
        ant.add(antenna);
      }
      ant.scale.setScalar(ANT_SIZE);
      ant.visible = false;
      this.ants.push(ant);
      this.root.add(ant);
    }
  }

  /**
   * `walk` is how far the line has come, 0 to 1, or null without ants; `gone` is how long ago
   * they arrived and took the biscuit (below 0 while they are still coming).
   */
  update(t: number, walk: number | null, gone: number, served: boolean, calm: boolean) {
    this.root.visible = walk !== null;
    if (walk === null) return;
    if (!served) this.servedAt = -1;
    else if (this.servedAt < 0) this.servedAt = t;
    const done = this.servedAt < 0 ? 0 : t - this.servedAt;
    if (gone >= 0) this.parade(t, gone, done, calm);
    else this.march(t, walk, done, calm);
  }

  private march(t: number, walk: number, done: number, calm: boolean) {
    this.biscuit.position.set(BISCUIT.x, 0.03, BISCUIT.z);
    this.biscuit.rotation.set(0, 0, 0);
    const hurry = clamp01((walk - 0.75) * 8);
    // Shared in time: they turn on their heels and run off without it.
    const flee = calm ? (done > 0 ? this.length + 1 : 0) : smooth(done / 1.6) * (this.length + 3);
    this.ants.forEach((ant, index) => {
      const along = clamp01(walk) * this.length - index * ANT_GAP - flee;
      // Ants still in the grass at the top of the trail are not out yet.
      ant.visible = along > 0;
      if (!ant.visible) return;
      const u = Math.min(1, along / this.length);
      this.path.getPointAt(u, this.point);
      this.path.getTangentAt(u, this.tangent);
      const step = calm ? 0 : Math.sin(t * (16 + 12 * hurry) + index * 1.3);
      const jump = calm ? 0 : Math.abs(step) * (0.02 + 0.09 * hurry);
      const wobble = hurry * step * 0.05;
      ant.position.set(
        this.point.x - this.tangent.z * wobble,
        0.01 + jump,
        this.point.z + this.tangent.x * wobble,
      );
      ant.rotation.set(0, Math.atan2(-this.tangent.z, this.tangent.x), step * 0.05);
      if (done > 0) ant.rotation.y += Math.PI;
    });
  }

  private parade(t: number, gone: number, done: number, calm: boolean) {
    // The biscuit goes up, round and round in front of the friends, and home once they shared.
    const gathered = calm ? 1 : smooth(gone / GATHER);
    const back = calm ? (done > 0 ? 1 : 0) : smooth(done / 0.8);
    const lift = (calm ? 1 : easeOutBack(clamp01((gone - GATHER) / LIFT))) * (1 - back);
    const start = -Math.acos((BISCUIT.x - LAP.x) / LAP.across);
    const going = calm ? 0 : Math.max(0, gone - GATHER - LIFT);
    const angle = start - going * LAP.speed;
    const lap = (turn: number, out: Vector3) =>
      out.set(LAP.x + Math.cos(turn) * LAP.across, 0, LAP.z + Math.sin(turn) * LAP.deep);
    const here = lap(angle, this.point);
    const [x, z] = [here.x + (BISCUIT.x - here.x) * back, here.z + (BISCUIT.z - here.z) * back];
    const next = lap(angle - 0.05, this.tangent);
    const heading = Math.atan2(-(next.z - here.z), next.x - here.x);
    const marching = !calm && going > 0 && back < 1;
    const beat = calm ? 0 : Math.sin(t * 13);
    this.biscuit.position.set(x, 0.03 + lift * (HELD + Math.abs(beat) * 0.04), z);
    this.biscuit.rotation.set(beat * 0.05 * lift, 0, Math.sin(t * 6.5) * (calm ? 0 : 0.07) * lift);
    this.ants.forEach((ant, index) => {
      ant.visible = true;
      const [along, across] = PLACES[index]!;
      const [cos, sin] = [Math.cos(heading), Math.sin(heading)];
      const toX = x + cos * along + sin * across;
      const toZ = z - sin * along + cos * across;
      // From their place in the line to their place under the biscuit.
      const u = Math.max(0, 1 - (index * ANT_GAP) / this.length);
      this.path.getPointAt(u, this.tangent);
      const step = calm ? 0 : Math.sin(t * 20 + index * 1.7);
      const hop = back >= 1 && !calm ? Math.abs(Math.sin(t * 7 + index)) * 0.16 : 0;
      ant.position.set(
        this.tangent.x + (toX - this.tangent.x) * gathered,
        0.01 + (marching ? Math.abs(step) * 0.03 : 0) + hop,
        this.tangent.z + (toZ - this.tangent.z) * gathered,
      );
      ant.rotation.set(0, heading, step * 0.05);
    });
  }
}

/** A big golden biscuit with chocolate drops and a sugar rim, a little domed. */
function buildBiscuit(): Group {
  const group = new Group();
  const dough = paint('#e3a653', { roughness: 0.8 });
  const base = new Mesh(
    new CylinderGeometry(BISCUIT.radius, BISCUIT.radius * 0.95, 0.09, 26),
    dough,
  );
  base.position.y = 0.045;
  group.add(
    base,
    ball(paint('#f0bd6d', { roughness: 0.8 }), BISCUIT.radius * 0.92, 0, 0.07, 0, [1, 0.2, 1], 20),
  );
  const drop = paint('#5a2d16', { roughness: 0.35 });
  for (let k = 0; k < 7; k++) {
    const turn = k * 2.4;
    const out = k === 0 ? 0 : 0.13 + (k % 3) * 0.055;
    group.add(
      ball(
        drop,
        0.045,
        Math.cos(turn) * out,
        0.135 - out * 0.1,
        Math.sin(turn) * out,
        [1, 0.7, 1],
        8,
      ),
    );
  }
  group.traverse((part) => (part.castShadow = true));
  return group;
}
