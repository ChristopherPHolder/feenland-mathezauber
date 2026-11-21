import { Color, Group, Mesh, PointLight, Vector3 } from 'three';
import { smooth } from '../../shared/three/motion';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { Cart, CART, MineKit } from './mine-models';

/** One trip along the rail takes this long; the scene loops on it. */
export const TRIP_SECONDS = 3;
/** The short rail, left to right. */
const FROM = -1.6;
const TO = 1.6;
const DEG = Math.PI / 180;
const PITCH = 16;
/** The shared loader's "Loading…" pill sits about this many pixels under the centre line. */
const PILL_CLEAR = 52;

/**
 * Where a trip stands at time `t`: how far along the rail the cart is (0 left, 1 right), how
 * much it is shown (it fades in at the left and out at the right), and the hop of the gem on
 * top. Which trip this is picks how full the cart is.
 */
export function tripPhase(t: number) {
  const trip = Math.floor(t / TRIP_SECONDS);
  const into = t / TRIP_SECONDS - trip;
  const along = smooth(into);
  const shown = into < 0.12 ? into / 0.12 : into > 0.88 ? (1 - into) / 0.12 : 1;
  const hop = Math.abs(Math.sin(into * Math.PI * 5)) * 0.25 * (1 - into);
  return { trip, along, shown, hop };
}

/**
 * The mine's loading scene: a little cart heaped with gems, a bar and a block rolls along its
 * rail under a swinging lantern, a big gem hopping on top. Under calm motion it holds one
 * posed frame in the middle.
 */
export class MineLoaderWorld extends Stage implements StateWorld<null> {
  private readonly kit = new MineKit();
  private readonly cart: Cart;
  private readonly topGem: Mesh;
  private readonly lamp = new Group();
  private readonly probe = new Vector3();
  private readonly frameBox: readonly Vector3[];

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { fov: 34 });
    this.fill.color = new Color('#d9ccff');
    this.fill.intensity = 1.5;
    this.sun.position.set(-3, 9, 7);
    const kit = this.kit;
    const steel = kit.mat('#9aa3ad', { metalness: 0.7, roughness: 0.35 });
    const tie = kit.mat('#5e3b22');
    for (const z of [CART.depth / 2 + 0.02, -CART.depth / 2 - 0.02])
      this.scene.add(kit.block(steel, TO - FROM + 2.2, 0.06, 0.07, 0, 0.03, z));
    for (let x = FROM - 1; x <= TO + 1; x += 0.5)
      this.scene.add(kit.block(tie, 0.2, 0.05, CART.depth + 0.4, x, 0, 0));
    this.cart = new Cart(kit, 3);
    const counts = [7, 4, 2] as const;
    for (const place of [0, 1, 2] as const) {
      const material = kit.pileMaterial(place);
      for (let i = 0; i < counts[place]; i++) {
        const item = new Mesh(kit.itemGeometry(place), material);
        item.position.copy(this.cart.slot(place, i));
        this.cart.items.add(item);
      }
    }
    this.topGem = new Mesh(kit.gem, kit.pileMaterial(0));
    this.topGem.scale.setScalar(2.2);
    this.cart.body.add(this.topGem);
    this.cart.root.scale.setScalar(0.62);
    this.scene.add(this.cart.root);
    // A lantern swinging above the rail.
    const iron = kit.mat('#3b3f48', { metalness: 0.6, roughness: 0.4 });
    const glow = kit.mat('#ffcf6a', { emissive: '#ff9a2e', emissiveIntensity: 1.6 });
    this.lamp.add(
      kit.rod(iron, new Vector3(0, 0, 0), new Vector3(0, -0.6, 0), 0.015),
      kit.block(iron, 0.26, 0.05, 0.26, 0, -0.62, 0),
      kit.blob(glow, 0.1, 0.15, 0.1, 0, -0.8, 0),
      kit.block(iron, 0.26, 0.05, 0.26, 0, -0.98, 0),
    );
    this.lamp.position.set(0, 2.7, -0.3);
    const light = new PointLight('#ffb35c', 10, 10, 1.4);
    light.position.set(0, -0.8, 0.2);
    this.lamp.add(light);
    this.scene.add(this.lamp);
    this.frameBox = [
      new Vector3(FROM - 1.0, 0, 0.8),
      new Vector3(TO + 1.0, 0, 0.8),
      new Vector3(0, 2.6, 0),
    ];
  }

  setState(_: null) {}

  protected override layout(aspect: number) {
    this.camera.clearViewOffset();
    super.layout(aspect);
    // As big as fits above the loader's "Loading…" pill, its rail just above it.
    const { width, height } = this;
    const top = height * 0.08;
    const floor = height / 2 + PILL_CLEAR;
    const room = { x: width * 0.9, y: floor - top };
    let distance = 8;
    let box = this.aim(distance);
    while ((box.right - box.left > room.x || box.bottom - box.top > room.y) && distance < 90) {
      distance *= 1.03;
      box = this.aim(distance);
    }
    const centre = (box.left + box.right) / 2 - width / 2;
    this.camera.setViewOffset(width, height, centre, box.bottom - floor, width, height);
  }

  private aim(distance: number) {
    const camera = this.camera;
    camera.position.set(
      0,
      0.9 + Math.sin(PITCH * DEG) * distance,
      Math.cos(PITCH * DEG) * distance,
    );
    camera.lookAt(0, 0.9, 0);
    camera.updateMatrixWorld();
    const box = { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity };
    for (const point of this.frameBox) {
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

  protected update(_: number, t: number) {
    const calm = this.calm;
    const { along, shown, hop } = calm ? { along: 0.5, shown: 1, hop: 0 } : tripPhase(t);
    const x = FROM + (TO - FROM) * along;
    this.cart.root.position.x = x;
    this.cart.root.scale.setScalar(0.62 * Math.max(0.001, shown));
    this.lamp.rotation.z = calm ? 0 : Math.sin(t * 1.6) * 0.12;
    this.cart.spin(x / CART.wheel);
    this.topGem.position.set(0, CART.height + 0.35 + hop, 0);
    this.topGem.rotation.y = calm ? 0.5 : t * 2;
  }

  override dispose() {
    super.dispose();
    this.kit.dispose();
  }
}
