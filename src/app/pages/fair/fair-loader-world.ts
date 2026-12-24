import { CircleGeometry, Mesh, PMREMGenerator, Vector3 } from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { approach, clamp01, easeOutBack, smooth } from '../../shared/three/motion';
import { ParticleShape, ParticleSystem } from '../../shared/three/particles';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { packBalls } from './fair-layout';
import {
  ballGeometry,
  glassMaterial,
  Kit,
  makeBag,
  makeCounter,
  milkMaterial,
  Rosa,
  Skins,
} from './fair-models';
import { LOOKS, type Kind } from './fair-things';

/** What lies in Rosa's bag while the game loads, and what she draws from it, round by round. */
export const IN_BAG: readonly Kind[] = ['red', 'blue', 'red', 'yellow', 'blue', 'red'];
export const ROUNDS: readonly (readonly Kind[])[] = [
  ['red', 'blue', 'red', 'yellow'],
  ['blue', 'red', 'red', 'blue'],
  ['yellow', 'red', 'blue', 'red'],
];
export const PLACES = 4;
export const DRAW = 0.6;
/** The full row cheers for a moment and rolls away. */
export const REST = 1.1;
export const LOOP = PLACES * DRAW + REST;
/** The loader's "Loading…" pill sits about this many pixels under the centre line. */
const PILL_CLEAR = 52;
const TILT = (8 * Math.PI) / 180;
const TOP = 1.1;
const BAG = { x: -1.45, r: 1.05 };
const EDGES: readonly Vector3[] = [
  new Vector3(-2.75, 0, 0.6),
  new Vector3(2.75, 0, 0.6),
  new Vector3(-2.6, 3.75, 0),
  new Vector3(2.6, 3.75, 0),
];

export interface DrawState {
  readonly round: number;
  /** Balls that lie in the row, 0 to `PLACES`. */
  readonly drawn: number;
  /** How far the next ball has flown, 0 to 1; 0 while none flies. */
  readonly flight: number;
  /** How far the full row has rolled away, 0 to 1. */
  readonly away: number;
}

/** What has been drawn at time `t`: ball after ball, a cheer, and the next round. */
export function drawState(t: number): DrawState {
  const loop = Math.floor(t / LOOP);
  const into = t - loop * LOOP;
  const round = ((loop % ROUNDS.length) + ROUNDS.length) % ROUNDS.length;
  if (into >= PLACES * DRAW) {
    const rest = (into - PLACES * DRAW) / REST;
    return { round, drawn: PLACES, flight: 0, away: clamp01((rest - 0.65) / 0.35) };
  }
  const drawn = Math.floor(into / DRAW);
  return { round, drawn, flight: into / DRAW - drawn, away: 0 };
}

/**
 * The Wishing Fair's loading scene: Rosa at a little stall, drawing ball after ball from her glass
 * bag. Under calm motion a full row lies there and nothing moves.
 */
export class FairLoaderWorld extends Stage implements StateWorld<null> {
  private readonly kit = new Kit();
  private readonly skins = new Skins();
  private readonly glass = glassMaterial('#cfe2ff');
  private readonly milk = milkMaterial();
  private readonly rosa = new Rosa(this.kit);
  private readonly bag = makeBag(this.kit, this.glass, this.milk);
  private readonly row: Mesh[] = [];
  private readonly fx = new ParticleSystem({ capacity: 80 });
  private readonly probe = new Vector3();
  private seen = 0;
  private arms = 0;

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { fov: 28, shadows: true, shadowSoftness: 3, toneMapping: 'neutral' });
    const { kit, scene } = this;
    this.fill.intensity = 0.8;
    this.sun.color.set('#ffedcb');
    this.sun.intensity = 2.4;
    this.sun.position.set(-4, 9, 8);
    this.sun.shadow.normalBias = 0.03;
    const shade = this.sun.shadow.camera;
    shade.left = shade.bottom = -5;
    shade.right = shade.top = 5;
    const studio = new PMREMGenerator(this.renderer);
    scene.environment = studio.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.5;
    studio.dispose();

    const ground = new Mesh(new CircleGeometry(3.1, 48), kit.mat('#8f7fc9'));
    ground.rotation.x = -Math.PI / 2;
    ground.scale.y = 0.45;
    ground.receiveShadow = true;
    const counter = makeCounter(kit);
    counter.scale.set(5, TOP - 0.06, 0.9);
    const plank = kit.rod(
      kit.mat('#e0a963'),
      new Vector3(-2.65, TOP - 0.07, 0),
      new Vector3(2.65, TOP - 0.07, 0),
      0.07,
    );
    // Flat and deep, like a board.
    plank.scale.z *= 9;
    plank.castShadow = plank.receiveShadow = true;
    this.bag.position.set(BAG.x, TOP + BAG.r * 0.97, 0);
    this.bag.scale.setScalar(BAG.r);
    const { r, spots } = packBalls(IN_BAG.length);
    spots.forEach(({ x, y }, n) => {
      const ball = new Mesh(ballGeometry(kit), this.skins.balls[IN_BAG[n]]);
      ball.scale.setScalar(r);
      ball.position.set(x, y, 0.05);
      ball.rotation.z = (n % 3) * 0.16 - 0.16;
      ball.castShadow = true;
      this.bag.add(ball);
    });
    for (let n = 0; n < PLACES; n++) {
      const ball = new Mesh(ballGeometry(kit), this.skins.balls.red);
      ball.castShadow = true;
      ball.visible = false;
      this.row.push(ball);
    }
    this.rosa.root.scale.setScalar(2.35);
    scene.add(ground, counter, plank, this.bag, this.rosa.root, ...this.row, this.fx);
  }

  setState(_: null) {}

  protected override layout(aspect: number) {
    this.camera.clearViewOffset();
    super.layout(aspect);
    // As big as fits above the loader's "Loading…" pill.
    const { width, height } = this;
    const floor = height / 2 + PILL_CLEAR;
    const room = { x: width * 0.88, y: floor - height * 0.08 };
    let distance = 7;
    let box = this.aim(distance);
    while ((box.right - box.left > room.x || box.bottom - box.top > room.y) && distance < 90) {
      distance *= 1.04;
      box = this.aim(distance);
    }
    const centre = (box.left + box.right) / 2 - width / 2;
    this.camera.setViewOffset(width, height, centre, box.bottom - floor, width, height);
  }

  private aim(distance: number) {
    const camera = this.camera;
    camera.position.set(0, 1.6 + Math.sin(TILT) * distance, Math.cos(TILT) * distance);
    camera.lookAt(0, 1.6, 0);
    camera.updateMatrixWorld();
    const box = { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity };
    for (const point of EDGES) {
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

  protected update(dt: number, t: number) {
    const calm = this.calm;
    const state: DrawState = calm ? { round: 0, drawn: PLACES, flight: 0, away: 0 } : drawState(t);
    const kinds = ROUNDS[state.round];
    this.row.forEach((ball, n) => {
      const flying = n === state.drawn && state.flight > 0.2;
      ball.visible = (n < state.drawn || flying) && state.away < 1;
      ball.material = this.skins.balls[kinds[n]];
      const k = flying ? clamp01((state.flight - 0.2) / 0.8) : 1;
      const goal = { x: 0.15 + n * 0.62, y: TOP + 0.27 };
      const from = { x: BAG.x, y: TOP + BAG.r * 2.35 };
      const roll = smooth(state.away) * 2.6;
      ball.position.set(
        from.x + (goal.x - from.x) * k + roll,
        from.y + (goal.y - from.y) * k * k + Math.sin(k * Math.PI) * 0.45,
        0.5,
      );
      ball.rotation.z = (1 - k) * 2.6 - roll * 3.7;
      ball.scale.setScalar(
        0.27 * (flying ? easeOutBack(Math.min(1, k * 3)) : 1 - 0.9 * state.away),
      );
    });
    if (state.drawn !== this.seen) {
      this.seen = state.drawn;
      if (state.drawn && !calm) this.sparkle(state.drawn - 1, kinds[state.drawn - 1]);
    }
    const tug =
      calm || state.drawn === PLACES ? 0 : Math.sin(clamp01(state.flight / 0.4) * Math.PI);
    this.bag.scale.set(BAG.r * (1 - tug * 0.02), BAG.r * (1 + tug * 0.05), BAG.r);

    const cheer = state.drawn === PLACES && !calm;
    const { rosa } = this;
    this.arms = approach(this.arms, cheer && state.away < 0.5 ? 1 : 0, 10, dt);
    rosa.pose(this.arms, calm ? 0 : Math.sin(t * 9) * this.arms, !calm && t % 3.3 > 3.18);
    rosa.root.position.set(
      1.05,
      TOP + 1.15 + (calm ? 0 : Math.abs(Math.sin(t * 7)) * 0.12 * this.arms),
      -0.8,
    );
    rosa.head.rotation.set(0.05, calm ? -0.15 : -0.3 + Math.sin(t * 0.9) * 0.18, 0);
    this.fx.update(dt);
  }

  private sparkle(place: number, kind: Kind) {
    const spec = this.fx.spec.reset();
    spec.shape = ParticleShape.Sparkle;
    spec.life = 0.5;
    spec.size = 0.22;
    spec.drag = 3;
    spec.color.set(LOOKS[kind].color);
    for (let n = 0; n < 9; n++) {
      const turn = (n / 9) * Math.PI * 2;
      this.fx.emit(
        0.15 + place * 0.62,
        TOP + 0.3,
        0.8,
        Math.cos(turn) * 1.7,
        Math.sin(turn) * 1.7,
        0.2,
      );
    }
  }

  override dispose() {
    this.scene.environment?.dispose();
    super.dispose();
    this.glass.dispose();
    this.milk.dispose();
    this.skins.dispose();
    this.kit.dispose();
  }
}
