import { Group, LatheGeometry, Mesh, Vector2, Vector3 } from 'three';
import { clamp01, easeOut, easeOutBack, smooth } from '../../shared/three/motion';
import { ParticleShape, ParticleSystem } from '../../shared/three/particles';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { WILD } from './pasture-dragons';
import { Dweller } from './pasture-dweller';
import { cellMiddle, worldX, worldZ } from './pasture-layout';
import {
  growPanel,
  Kit,
  makeBush,
  makeClump,
  makePanel,
  makeSod,
  makeSoil,
  makeTree,
  placePanel,
  SOD_TOP,
} from './pasture-models';
import { fenceOf, placeOfEdge, walkOrder, type Grid } from './pasture-shapes';
import { lightHill } from './pasture-light';

const GRID: Grid = { cols: 3, rows: 3 };
/** The meadow of the loading scene, in the order its tiles come down. */
export const TILES = [6, 7, 8, 3, 4, 5, 1] as const;
const FENCE = walkOrder(GRID, fenceOf(GRID, TILES));
export const PIECES = FENCE.length;
export const LAY = 0.28;
export const KNOCK = 0.075;
export const HOP = 0.8;
/** The dragon looks round in its new home, then the ground is cleared for the next one. */
export const REST = 1.8;
export const AWAY = 0.5;
const LAID = TILES.length * LAY;
const BUILT = LAID + PIECES * KNOCK;
export const LOOP = BUILT + HOP + REST + AWAY;
/** The loader's "Loading…" pill sits about this many pixels under the centre line. */
const PILL_CLEAR = 52;
const PITCH = (40 * Math.PI) / 180;
/** The hill's outline from the rim inwards, and how much less deep than wide it is. */
const HILL = [
  [3.34, -0.26],
  [3.42, -0.16],
  [3.4, -0.07],
  [3.28, -0.02],
  [3, 0],
  [0, 0],
].map(([x, y]) => new Vector2(x, y));
const DEEP = 0.76;
const EDGES: readonly Vector3[] = [
  new Vector3(-3.42, 0, 0),
  new Vector3(3.42, 0, 0),
  new Vector3(0, -0.3, 3.4 * DEEP),
  new Vector3(1.9, -0.6, 2.9 * DEEP),
  new Vector3(2.45, 1.9, -0.9),
  new Vector3(-2.3, 1.6, 0.9),
];

export interface LayState {
  readonly round: number;
  /** Tiles that lie there, and how far the next one has fallen, 0 to 1. */
  readonly laid: number;
  readonly fall: number;
  /** Pieces of fence that stand, with the share of the one going up. */
  readonly fence: number;
  /** The dragon's way in, 0 to 1. */
  readonly hop: number;
  /** How far everything has gone again, 0 to 1. */
  readonly away: number;
}
/** What stands at time `t`: tile after tile, the fence, the dragon, and the next round. */
export function layState(t: number): LayState {
  const round = Math.floor(t / LOOP);
  const into = t - round * LOOP;
  const laid = Math.min(TILES.length, Math.floor(into / LAY + 1e-9));
  return {
    round,
    laid,
    fall: laid < TILES.length ? into / LAY - laid : 0,
    fence: Math.min(PIECES, Math.max(0, (into - LAID) / KNOCK)),
    hop: clamp01((into - BUILT) / HOP),
    away: clamp01((into - BUILT - HOP - REST) / AWAY),
  };
}
const DONE: LayState = {
  round: 0,
  laid: TILES.length,
  fall: 0,
  fence: PIECES,
  hop: 1,
  away: 0,
};

/**
 * The loading scene: on a small green hill a meadow is laid tile by tile, the fence goes up round
 * it, and a little dragon hops in. Under calm motion it is all done and nothing moves.
 */
export class PastureLoaderWorld extends Stage implements StateWorld<null> {
  private readonly kit = new Kit();
  private readonly fx = new ParticleSystem({ capacity: 80 });
  private readonly tiles: Mesh[] = [];
  private readonly panels: { mesh: Mesh; at: Mesh['matrix'] }[] = [];
  private readonly dwellers = [WILD[1], WILD[3], WILD[4]].map((dragon) => new Dweller(dragon, 0));
  private readonly hill: Mesh;
  private readonly probe = new Vector3();
  private landed = -1;

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { fov: 24, shadows: true, shadowSoftness: 3, toneMapping: 'neutral' });
    const { kit, scene } = this;
    lightHill(this, 5);
    // A round piece of the hillside, soft at the rim.
    this.hill = new Mesh(new LatheGeometry(HILL, 56), kit.mat('#a9cf70'));
    this.hill.scale.z = DEEP;
    this.hill.receiveShadow = true;
    scene.add(this.hill, this.fx);
    for (const cell of TILES) {
      const { x, z } = cellMiddle(GRID, cell);
      const soil = makeSoil(kit, cell);
      soil.position.set(x, 0, z);
      soil.receiveShadow = true;
      const sod = makeSod(kit, (cell % 2) as 0 | 1, cell % 5);
      sod.position.set(x, 0, z);
      sod.castShadow = sod.receiveShadow = true;
      this.tiles.push(sod);
      scene.add(soil, sod);
    }
    for (const edge of FENCE) {
      const { x, z, across } = placeOfEdge(GRID, edge);
      const mesh = makePanel(kit);
      placePanel(mesh, worldX(GRID, x), 0.05, worldZ(GRID, z), across);
      mesh.castShadow = true;
      this.panels.push({ mesh, at: mesh.matrix.clone() });
      scene.add(mesh);
    }
    const decor = new Group();
    const put = (mesh: Mesh, x: number, z: number, size: number) => {
      mesh.position.set(x, 0, z);
      mesh.scale.setScalar(size);
      mesh.castShadow = true;
      decor.add(mesh);
    };
    put(makeTree(kit, 0), 2.45, -0.9, 1.25);
    put(makeBush(kit, 1), -2, -1.35, 1);
    put(makeBush(kit, 0), 2.5, 0.7, 0.8);
    for (const [n, [x, z]] of [
      [-0.6, 2],
      [1.4, 1.95],
      [-1.9, 0.1],
      [2.1, 1.4],
    ].entries())
      put(makeClump(kit, n), x, z, 1);
    scene.add(decor);
    for (const { root } of this.dwellers) {
      root.traverse((part) => {
        if (part instanceof Mesh) part.castShadow = true;
      });
      root.visible = false;
      scene.add(root);
    }
  }

  setState(_: null) {}

  protected override layout(aspect: number) {
    this.camera.clearViewOffset();
    super.layout(aspect);
    // As big as fits above the loader's "Loading…" pill.
    const { width, height } = this;
    const floor = height / 2 + PILL_CLEAR;
    const room = { x: width * 0.9, y: floor - height * 0.1 };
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
    const { camera } = this;
    camera.position.set(0, Math.sin(PITCH) * distance, Math.cos(PITCH) * distance);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    const box = { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity };
    for (const point of EDGES) {
      const { x, y } = this.probe.copy(point).project(camera);
      box.left = Math.min(box.left, ((x + 1) / 2) * this.width);
      box.right = Math.max(box.right, ((x + 1) / 2) * this.width);
      box.top = Math.min(box.top, ((1 - y) / 2) * this.height);
      box.bottom = Math.max(box.bottom, ((1 - y) / 2) * this.height);
    }
    return box;
  }

  protected update(dt: number, t: number) {
    const { calm } = this;
    const state = calm ? DONE : layState(t);
    const gone = easeOut(state.away);
    this.tiles.forEach((tile, n) => {
      const falling = n === state.laid && state.fall > 0;
      tile.visible = n < state.laid || falling;
      tile.position.y = falling ? (1 - easeOut(state.fall)) * 1.3 : gone * 0.9;
      tile.scale.setScalar(Math.max(0.01, 1 - gone));
    });
    this.panels.forEach(({ mesh, at }, n) => {
      const up = clamp01((state.fence - n) / 2.2);
      mesh.visible = up > 0 && gone < 1;
      if (mesh.visible) growPanel(mesh, at, Math.max(0.02, easeOutBack(up) * (1 - gone)));
    });
    this.dwellers.forEach((dweller, n) => {
      const here = n === ((state.round % 3) + 3) % 3;
      dweller.root.visible = here && gone < 1;
      if (!here) return;
      const k = smooth(state.hop);
      const from = { x: -2.25, z: 0.9 };
      const home = { x: 0.1, z: 0.75 };
      dweller.ground = k > 0.6 ? SOD_TOP : 0;
      dweller.place(
        { x: from.x + (home.x - from.x) * k, z: from.z + (home.z - from.z) * k },
        1.35 * (1 - gone * 0.99),
        0.7 * (1 - k),
      );
      dweller.update(t, dt, calm);
      dweller.root.position.y += Math.sin(state.hop * Math.PI) * 1.1;
      if (state.hop === 1 && this.landed !== state.round) {
        this.landed = state.round;
        if (!calm) this.petals(home);
      }
    });
    this.fx.update(dt);
  }

  private petals({ x, z }: { x: number; z: number }) {
    const spec = this.fx.spec.reset();
    spec.life = 1.2;
    spec.fall = 2.4;
    spec.drag = 1.2;
    spec.cover = 1;
    for (let n = 0; n < 16; n++) {
      spec.shape = n % 3 ? ParticleShape.Disc : ParticleShape.Star;
      spec.size = 0.13;
      spec.color.set(['#ff9cc0', '#ffe066', '#ffffff'][n % 3]);
      const a = (n / 16) * Math.PI * 2;
      this.fx.emit(x, 0.3, z, Math.cos(a) * 1.5, 2.3, Math.sin(a) * 1.1);
    }
  }

  override dispose() {
    this.scene.environment?.dispose();
    this.hill.geometry.dispose();
    super.dispose();
    this.kit.dispose();
  }
}
