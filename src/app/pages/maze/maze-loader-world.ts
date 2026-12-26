import { Group, HemisphereLight, Mesh } from 'three';
import { made } from '../../shared/bits/bits-solid';
import { smooth } from '../../shared/three/motion';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { Kit } from '../../shared/three/toy-kit';
import { DOWN, LEFT, RIGHT, UP } from './maze-board';
import { LOOK } from './maze-look';
import { bookBits, moleBits } from './maze-pictures';
import { buildPiece, buildWays } from './maze-props';

const DEG = Math.PI / 180;
/** The loader's "Loading…" pill sits about this many pixels under the centre line. */
const PILL_CLEAR = 52;
const ALONG = LEFT | RIGHT;
/** The pieces of the row; after the last the first comes again. */
const ROW = [ALONG, ALONG | DOWN, ALONG, ALONG | UP, 15] as const;
/** Every so many seconds the row slides one piece on, for so long. */
export const EVERY = 1.5;
const SLIDES = 0.8;
/** How far the row has slid at this moment, in pieces. */
export const slidAt = (t: number): number => {
  const n = Math.floor(t / EVERY);
  return n + smooth(Math.min(1, (t - n * EVERY) / SLIDES));
};
/** Where a piece of the row is then; at both ends it is out of sight. */
export const placeAt = (n: number, t: number): { readonly x: number; readonly size: number } => {
  const count = ROW.length;
  const at = (((n - slidAt(t)) % count) + count) % count;
  const x = at - count / 2;
  // It shrinks away at the left while it comes back at the right.
  const end = Math.min(1, at + 0.0001, count - at);
  return { x, size: Math.max(0.001, Math.min(1, end * 1.6)) };
};

/** The loading scene of The Wandering Library: the floor slides, and the mole keeps walking on it. */
export class MazeLoaderWorld extends Stage implements StateWorld<null> {
  private readonly kit = new Kit();
  private readonly pieces: Group[] = [];
  private readonly mole: Mesh;
  private readonly book: Mesh;

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { fov: 24, toneMapping: 'neutral' });
    const { scene, sun, fill, kit } = this;
    sun.position.set(-4, 9, 6);
    sun.intensity = 1.9;
    fill.intensity = 0.5;
    ROW.forEach((open, n) => {
      const group = new Group();
      const walls = kit.bake(`piece ${n}`, () => buildPiece(kit, open, n % 4));
      const ways = kit.bake(`ways ${n}`, () => buildWays(kit, open));
      ways.position.y = 0.008;
      group.add(walls, ways);
      group.position.z = 0.4;
      this.pieces.push(group);
      scene.add(group);
    });
    this.mole = made(kit, 'mole', moleBits);
    this.mole.scale.setScalar(0.34);
    this.mole.rotation.x = -0.35;
    this.book = made(kit, 'book', () => bookBits(1));
    this.book.scale.setScalar(0.17);
    this.book.rotation.x = -0.35;
    scene.add(this.mole, this.book, new HemisphereLight('#fff1da', LOOK.wood, 1.6));
  }

  setState(_: null) {}

  protected override layout(aspect: number) {
    this.camera.clearViewOffset();
    super.layout(aspect);
    const { width, height, camera } = this;
    const half = Math.tan((camera.fov / 2) * DEG);
    const floor = height / 2 + PILL_CLEAR;
    const room = Math.min((width * 0.9) / 5, (floor - height * 0.05) / 2.6);
    const far = height / 2 / (room * half);
    camera.position.set(0, far * 0.64, far * 0.77);
    camera.lookAt(0, 0, 0);
    camera.setViewOffset(width, height, 0, height / 2 + room * 1.15 - floor, width, height);
  }

  protected update(_: number, t: number) {
    const now = this.calm ? 0 : t;
    this.pieces.forEach((piece, n) => {
      const { x, size } = placeAt(n, now);
      piece.position.x = x;
      piece.scale.setScalar(size);
    });
    const steps = slidAt(now);
    const hop = Math.abs(Math.sin(steps * Math.PI * 2));
    this.mole.position.set(-0.55, hop * 0.14, 0.46);
    this.mole.rotation.z = Math.sin(steps * Math.PI * 4) * 0.06;
    this.mole.rotation.y = 0.35;
    this.book.position.set(0.55, 0.42 + (this.calm ? 0 : Math.sin(t * 2.4) * 0.07), 0.4);
    this.book.rotation.y = this.calm ? 0 : Math.sin(t * 1.4) * 0.3;
  }

  override dispose() {
    super.dispose();
    this.kit.dispose();
  }
}
