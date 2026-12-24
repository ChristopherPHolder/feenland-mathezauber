import {
  BoxGeometry,
  CircleGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
} from 'three';
import type { TreasureId } from '../../core/dragons/treasures';
import { buildTreasure } from '../../shared/three/dragons/dragon-treasures';
import { mergeStatic } from '../../shared/three/merge-static';
import { clamp01, smooth } from '../../shared/three/motion';

const WIDTH = 1;
const DEPTH = 0.66;
const HEIGHT = 0.42;
/** How far the lid swings back. */
const OPEN = 1.95;
/** The lid is up after this long, and the treasure has risen out after `RISE`. */
const LID = 0.45;
export const RISE = 1.1;

/**
 * A treasure chest with a round lid and gold bands. `rattle` lets light out under the lid,
 * `open` throws it back, and the treasure inside rises, turning slowly.
 */
export class ChestModel {
  readonly root = new Group();
  private readonly lid = new Group();
  private readonly glow: Mesh<CircleGeometry, MeshBasicMaterial>;
  private readonly prize = new Group();
  private openAt?: number;

  constructor() {
    const wood = new MeshStandardMaterial({ color: '#b06a3f', roughness: 0.75 });
    const dark = new MeshStandardMaterial({ color: '#5f3421', roughness: 0.9, side: DoubleSide });
    const gold = new MeshStandardMaterial({ color: '#ffcf57', roughness: 0.3, metalness: 0.4 });
    const add = (parent: Object3D, mesh: Mesh, x: number, y: number, z: number) => {
      mesh.position.set(x, y, z);
      mesh.castShadow = mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    };
    const box = new Group();
    const wall = 0.05;
    // Four walls and a floor, so it is hollow when the lid is up.
    for (const side of [-1, 1]) {
      const z = (side * (DEPTH - wall)) / 2;
      add(box, new Mesh(new BoxGeometry(WIDTH, HEIGHT, wall), wood), 0, HEIGHT / 2, z);
      const x = (side * (WIDTH - wall)) / 2;
      add(box, new Mesh(new BoxGeometry(wall, HEIGHT, DEPTH), wood), x, HEIGHT / 2, 0);
    }
    add(box, new Mesh(new BoxGeometry(WIDTH, 0.04, DEPTH), dark), 0, 0.03, 0);
    for (const x of [-0.32, 0.32])
      for (const side of [-1, 1])
        add(
          box,
          new Mesh(new BoxGeometry(0.1, HEIGHT + 0.01, 0.02), gold),
          x,
          HEIGHT / 2,
          (side * DEPTH) / 2,
        );
    add(box, new Mesh(new BoxGeometry(WIDTH + 0.03, 0.06, DEPTH + 0.03), gold), 0, 0.03, 0);
    // The lock, on the front of the box.
    add(box, new Mesh(new BoxGeometry(0.17, 0.18, 0.05), gold), 0, HEIGHT - 0.07, DEPTH / 2 + 0.02);
    const keyhole = new Mesh(new CylinderGeometry(0.026, 0.026, 0.02, 12), dark);
    keyhole.rotation.x = Math.PI / 2;
    add(box, keyhole, 0, HEIGHT - 0.06, DEPTH / 2 + 0.046);
    mergeStatic(box);

    // The lid is half a barrel, hinged at the back.
    const half = (radius: number, length: number, material: MeshStandardMaterial) => {
      const mesh = new Mesh(
        new CylinderGeometry(radius, radius, length, 28, 1, false, 0, Math.PI),
        material,
      );
      mesh.rotation.z = Math.PI / 2;
      mesh.scale.x = 0.85;
      return mesh;
    };
    const cover = new Group();
    const inside = wood.clone();
    inside.side = DoubleSide;
    add(cover, half(DEPTH / 2, WIDTH, inside), 0, 0, 0);
    for (const x of [-0.32, 0.32]) add(cover, half(DEPTH / 2 + 0.012, 0.1, gold), x, 0, 0);
    add(cover, new Mesh(new BoxGeometry(WIDTH + 0.02, 0.05, 0.03), gold), 0, 0.02, DEPTH / 2);
    cover.position.z = DEPTH / 2;
    this.lid.add(cover);
    mergeStatic(cover);
    this.lid.position.set(0, HEIGHT, -DEPTH / 2);

    this.glow = new Mesh(
      new CircleGeometry(0.3, 28),
      new MeshBasicMaterial({
        color: '#ffe9a8',
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }),
    );
    this.glow.rotation.x = -Math.PI / 2;
    this.glow.scale.set(1.45, 0.95, 1);
    this.glow.position.y = HEIGHT - 0.05;
    this.prize.visible = false;
    this.root.add(box, this.lid, this.glow, this.prize);
  }

  get opened() {
    return this.openAt !== undefined;
  }

  open(now: number, treasure: TreasureId) {
    this.openAt = now;
    const item = buildTreasure(treasure);
    item.scale.setScalar(1.35);
    this.prize.add(item);
    this.prize.visible = true;
    this.update(now, 0);
  }

  /** `ajar` lifts the lid a crack, from 0 to 1. */
  update(now: number, ajar: number, calm = false) {
    const since = this.openAt === undefined ? -1 : now - this.openAt;
    if (since < 0) {
      this.lid.rotation.x = -0.16 * clamp01(ajar);
      this.glow.material.opacity = 0.85 * clamp01(ajar);
      return;
    }
    const lid = calm ? 1 : smooth(since / LID);
    // The lid swings a little too far and settles back.
    const over = calm ? 0 : Math.sin(clamp01((since - LID * 0.8) / 0.5) * Math.PI) * 0.16;
    this.lid.rotation.x = -(OPEN * lid + over);
    this.glow.material.opacity = 0.95;
    const up = calm ? 1 : smooth((since - 0.2) / (RISE - 0.2));
    this.prize.position.y = 0.2 + up * 0.72 + (calm ? 0 : Math.sin(since * 1.8) * 0.03 * up);
    this.prize.position.z = 0.12 * up;
    this.prize.scale.setScalar(0.3 + up * 0.7);
    // It turns once as it rises, then sways, so its front stays in view.
    this.prize.rotation.y = calm ? -0.3 : (1 - up) * -Math.PI * 2 + Math.sin(since * 0.9) * 0.55;
  }
}
