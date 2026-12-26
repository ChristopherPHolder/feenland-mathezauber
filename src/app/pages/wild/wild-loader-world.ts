import { Group, HemisphereLight, Mesh } from 'three';
import { roundRect } from '../../shared/three/heap';
import { clamp01, easeOutBack, smooth } from '../../shared/three/motion';
import { solid } from '../../shared/bits/bits-solid';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { Kit } from '../../shared/three/toy-kit';
import { kindMesh } from './wild-models';

const DEG = Math.PI / 180;
/** The loader's "Loading…" pill sits about this many pixels under the centre line. */
const PILL_CLEAR = 52;
/** The hare hops along the whole meadow in this time. */
export const WALK_SECONDS = 5.4;
/** Where clover grows; the hare comes from the left of it and goes on to the right. */
export const CLOVERS: readonly number[] = [-3, -1, 1, 3];
const STOPS = [-5.2, ...CLOVERS, 5.2];
/** This part of every hop is in the air; then it nibbles. */
const AIR = 0.45;

/** Where the hare is at this share of its walk, and how high. */
export function hareAt(share: number): { readonly x: number; readonly y: number } {
  const hops = STOPS.length - 1;
  const at = Math.min(hops - 1, Math.floor(share * hops));
  const way = clamp01((share * hops - at) / AIR);
  const [from, to] = [STOPS[at]!, STOPS[at + 1]!];
  return { x: from + (to - from) * smooth(way), y: Math.sin(way * Math.PI) * 1.15 };
}
/** How big a clover is: nibbled away when the hare is there, and back before it comes round again. */
export function cloverAt(n: number, share: number): number {
  const hops = STOPS.length - 1;
  const eaten = (n + AIR + 0.2) / hops;
  // The last ones grow again while the hare is away.
  const since = (share - eaten + 1) % 1;
  const nibbled = 1 - smooth(clamp01(since / 0.06));
  const grown = clamp01((since - 0.34) / 0.12);
  return Math.max(nibbled, grown && easeOutBack(grown));
}

/** The loading scene of The Little Wilderness: a hare hops from clover to clover, and it grows again. */
export class WildLoaderWorld extends Stage implements StateWorld<null> {
  private readonly kit = new Kit();
  private readonly body = new Group();
  private readonly clovers: readonly Mesh[];
  private readonly hare: Mesh;
  private readonly fox: Mesh;

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { fov: 24, toneMapping: 'neutral' });
    const { scene, sun, fill, body, kit } = this;
    sun.position.set(-5, 9, 12);
    sun.intensity = 1.9;
    fill.intensity = 0.8;
    const slab = (color: string, w: number, h: number, y: number, deep: number) => {
      const mesh = new Mesh(solid(roundRect(w, h, h / 2), deep, 0.1), kit.mat(color));
      mesh.position.set(0, y, -deep / 2 - 0.2);
      return mesh;
    };
    body.add(slab('#7cc24e', 9.6, 0.7, -0.35, 2.4), slab('#a97445', 9, 0.9, -0.85, 2));
    this.clovers = CLOVERS.map((x) => {
      const clover = kindMesh(kit, 'clover');
      clover.position.set(x, 0, 0.3);
      return clover;
    });
    this.hare = kindMesh(kit, 'hare');
    this.fox = kindMesh(kit, 'fox');
    this.fox.position.set(-0.4, 0, -1.6);
    this.fox.scale.setScalar(2.1);
    body.add(...this.clovers, this.hare, this.fox);
    scene.add(new HemisphereLight('#ffffff', '#dfe6cc', 2), body);
  }

  setState(_: null) {}

  protected override layout(aspect: number) {
    this.camera.clearViewOffset();
    super.layout(aspect);
    const { width, height, camera } = this;
    const half = Math.tan((camera.fov / 2) * DEG);
    const floor = height / 2 + PILL_CLEAR;
    const room = Math.min((width * 0.86) / 10, (floor - height * 0.05) / 5.4);
    const far = height / 2 / (room * half);
    camera.position.set(0, far * 0.16, far);
    camera.lookAt(0, 0, 0);
    camera.setViewOffset(width, height, 0, height / 2 + room * 1.5 - floor, width, height);
  }

  protected update(_: number, t: number) {
    const { calm, clovers, hare, fox } = this;
    const share = calm ? 0.5 : (t / WALK_SECONDS) % 1;
    clovers.forEach((clover, n) => {
      const size = calm ? 1 : cloverAt(n, share);
      clover.visible = size > 0.01;
      clover.scale.setScalar(Math.max(0.01, size * 1.15));
    });
    const { x, y } = hareAt(share);
    // It comes and goes with a pop at the two ends.
    const pop = smooth(clamp01(Math.min(share, 1 - share) / 0.07));
    hare.position.set(x - 0.5, y, 0);
    hare.scale.setScalar(Math.max(0.01, 1.7 * pop));
    hare.rotation.y = 0.5;
    hare.rotation.z = calm ? 0 : -Math.sin(t * 16) * (y < 0.02 ? 0.05 : 0);
    // The fox only looks: it follows the hare with its nose.
    fox.rotation.y = (x / 5.2) * 0.6;
    fox.scale.y = 2.1 * (calm ? 1 : 1 + Math.sin(t * 2) * 0.012);
  }

  override dispose() {
    super.dispose();
    this.kit.dispose();
  }
}
