import {
  BoxGeometry,
  CanvasTexture,
  CylinderGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  RepeatWrapping,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
} from 'three';
import { Kit } from '../../shared/three/toy-kit';

/** How wide the shelf and the row of baskets are, in their own units. */
export const SHOP_WIDTH = 6.4;

/**
 * The rest of Bruno's shop, beside the oven: a long shelf of bread, baskets and flour sacks on a
 * tiled floor. On a wide screen the picture goes on there behind the controls.
 */
export class BakeryShop {
  /** Its board runs through the origin; the bread stands on it. */
  readonly shelf: Mesh;
  /** Stands on the origin. */
  readonly baskets: Mesh;
  readonly floor: Mesh<PlaneGeometry, MeshStandardMaterial>;
  private readonly kit = new Kit();
  private readonly tiles: CanvasTexture;

  constructor() {
    const { kit } = this;
    this.shelf = kit.bake('shelf', () => this.buildShelf());
    this.baskets = kit.bake('baskets', () => this.buildBaskets());
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 64;
    const pen = canvas.getContext('2d');
    if (pen) {
      pen.fillStyle = '#edc394';
      pen.fillRect(0, 0, 64, 64);
      pen.fillStyle = '#dca874';
      pen.fillRect(0, 0, 32, 32);
      pen.fillRect(32, 32, 32, 32);
    }
    this.tiles = new CanvasTexture(canvas);
    this.tiles.colorSpace = SRGBColorSpace;
    this.tiles.wrapS = this.tiles.wrapT = RepeatWrapping;
    this.tiles.repeat.set(26, 10);
    this.floor = new Mesh(
      new PlaneGeometry(104, 40).rotateX(-Math.PI / 2),
      new MeshStandardMaterial({ map: this.tiles, roughness: 0.9 }),
    );
  }

  dispose() {
    this.kit.dispose();
    this.tiles.dispose();
    this.floor.geometry.dispose();
    this.floor.material.dispose();
  }

  private ball(color: string, x: number, y: number, z: number, rx: number, ry = rx, rz = rx) {
    const { kit } = this;
    const mesh = new Mesh(
      kit.shape('lump', () => new SphereGeometry(1, 14, 10)),
      kit.mat(color),
    );
    mesh.position.set(x, y, z);
    mesh.scale.set(rx, ry, rz);
    return mesh;
  }

  private box(color: string, x: number, y: number, z: number, w: number, h: number, d: number) {
    const { kit } = this;
    const mesh = new Mesh(
      kit.shape('box', () => new BoxGeometry(1, 1, 1)),
      kit.mat(color),
    );
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    return mesh;
  }

  private can(color: string, x: number, y: number, z: number, r: number, h: number) {
    const { kit } = this;
    const mesh = new Mesh(
      kit.shape('can', () => new CylinderGeometry(1, 1, 1, 18)),
      kit.mat(color),
    );
    mesh.position.set(x, y + h / 2, z);
    mesh.scale.set(r, h, r);
    return mesh;
  }

  /** A round loaf with three cuts across the crust. */
  private loaf(x: number, y: number, size: number, crust = '#c98642') {
    const loaf = new Group();
    loaf.add(this.ball(crust, 0, 0.3, 0, 0.5, 0.32, 0.3));
    for (const at of [-0.24, 0, 0.24]) {
      const cut = this.ball('#f0cf98', at, 0.56 - Math.abs(at) * 0.3, 0.06, 0.05, 0.05, 0.2);
      cut.rotation.z = 0.35;
      loaf.add(cut);
    }
    loaf.position.set(x, y, 0.3);
    loaf.scale.setScalar(size);
    return loaf;
  }

  private buildShelf(): Object3D {
    const { kit } = this;
    const group = new Group();
    group.add(this.box('#9a6a3f', 0, -0.06, 0.3, SHOP_WIDTH, 0.12, 0.75));
    for (const x of [-2.6, 0, 2.6]) group.add(this.box('#7a4f2a', x, -0.3, 0.12, 0.12, 0.4, 0.3));
    // Jars of sugar, cocoa and jam.
    for (const [n, [body, lid]] of [
      ['#f6f1e4', '#5aa0c8'],
      ['#7a4a2c', '#e07a94'],
      ['#d9455b', '#f0c24a'],
    ].entries()) {
      const x = -2.85 + n * 0.5;
      group.add(this.can(body!, x, 0, 0.3, 0.19, 0.5), this.can(lid!, x, 0.5, 0.3, 0.2, 0.09));
    }
    group.add(this.loaf(-0.95, 0, 0.95), this.loaf(0.12, 0, 0.9, '#b87436'));
    // A cake under a bell of glass would hide in the glare: it stands on a plate instead.
    group.add(
      this.can('#ffffff', 1.12, 0, 0.3, 0.12, 0.16),
      this.can('#ffffff', 1.12, 0.16, 0.3, 0.46, 0.05),
      this.can('#f9b5cb', 1.12, 0.21, 0.3, 0.36, 0.3),
      this.can('#fff6e6', 1.12, 0.51, 0.3, 0.37, 0.08),
      this.ball('#d9324b', 1.12, 0.66, 0.3, 0.09),
    );
    // Long loaves standing in a basket.
    group.add(this.can('#b98548', 2.35, 0, 0.3, 0.42, 0.42));
    for (const [dx, lean] of [
      [-0.2, 0.22],
      [0.02, -0.04],
      [0.22, -0.24],
    ] as const) {
      const long = this.ball('#d79a52', 2.35 + dx, 0.66, 0.3, 0.11, 0.56, 0.11);
      long.rotation.z = lean;
      group.add(long);
    }
    // Pretzels on hooks under the board.
    const ring = kit.shape('ring', () => new TorusGeometry(0.17, 0.06, 7, 18));
    for (const x of [-1.9, -1.3, 1.3, 1.9]) {
      const left = new Mesh(ring, kit.mat('#b06a30'));
      left.position.set(x - 0.12, -0.42, 0.45);
      const right = new Mesh(ring, kit.mat('#b06a30'));
      right.position.set(x + 0.12, -0.42, 0.45);
      group.add(left, right, this.box('#7a4f2a', x, -0.2, 0.45, 0.04, 0.2, 0.04));
    }
    return group;
  }

  private buildBaskets(): Object3D {
    const { kit } = this;
    const group = new Group();
    const weave = kit.shape('basket', () => new CylinderGeometry(0.72, 0.56, 0.6, 18));
    const brim = kit.shape('brim', () => new TorusGeometry(0.72, 0.07, 7, 22).rotateX(Math.PI / 2));
    for (const [x, crust] of [
      [-2.2, '#c98642'],
      [0.1, '#e0a65c'],
    ] as const) {
      const basket = new Mesh(weave, kit.mat('#b98548'));
      basket.position.set(x, 0.3, 0);
      const rim = new Mesh(brim, kit.mat('#9a6a3f'));
      rim.position.set(x, 0.6, 0);
      group.add(basket, rim);
      for (const [dx, dy, dz] of [
        [-0.34, 0.68, 0.1],
        [0.32, 0.68, 0.14],
        [0, 0.72, -0.24],
        [0, 0.9, 0.06],
      ] as const)
        group.add(this.ball(crust, x + dx, dy, dz, 0.32, 0.24, 0.26));
    }
    // Sacks of flour, tied at the neck.
    for (const [x, size] of [
      [2.05, 1],
      [2.95, 0.82],
    ] as const) {
      group.add(
        this.ball('#f3e7d0', x, 0.5 * size, -0.05, 0.52 * size, 0.56 * size, 0.42 * size),
        this.ball('#f3e7d0', x, 1.12 * size, -0.05, 0.24 * size, 0.2 * size, 0.2 * size),
        this.can('#c8674f', x, 0.95 * size, -0.05, 0.2 * size, 0.08 * size),
      );
    }
    return group;
  }
}
