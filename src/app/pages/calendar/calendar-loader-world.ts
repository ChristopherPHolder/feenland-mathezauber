import { Group, Mesh, MeshStandardMaterial, PMREMGenerator, Vector3 } from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { roundedSquare, SoftParts } from '../../shared/archipelago/soft-parts';
import { clamp01, smooth } from '../../shared/three/motion';
import { Stage } from '../../shared/three/stage';
import type { StateWorld } from '../../shared/three/three-stage';
import { Kit } from '../../shared/three/toy-kit';
import { WEEKDAY_COLORS } from './calendar-look';
import { Tilo } from './calendar-folk';

const DEG = Math.PI / 180;
/** Every day has its leaf, and a leaf stays for this long. */
export const LEAF_SECONDS = 1.3;
/** The last part of that it is torn off and sails away. */
export const TEAR_SECONDS = 0.7;
/** The loader's "Loading…" pill sits about this many pixels under the centre line. */
const PILL_CLEAR = 52;
const TILT = 12 * DEG;
const LEAF = { w: 1.12, h: 1.02, x: -0.62, y: 1.24, z: 0.3 };
const FRAME_POINTS: readonly Vector3[] = [
  new Vector3(-1.75, 0, 0.8),
  new Vector3(1.75, 0, 0.8),
  new Vector3(-1.75, 2.25, 0),
  new Vector3(1.75, 2.25, 0),
];

export interface LeafState {
  /** The day on top, counted from 0. */
  readonly day: number;
  /** How far the leaf on top is gone, 0 to 1. */
  readonly torn: number;
}
/** What happens at time `t` of the loop. */
export function leafState(t: number): LeafState {
  const day = Math.max(0, Math.floor(t / LEAF_SECONDS));
  const into = Math.max(0, t) - day * LEAF_SECONDS;
  return { day, torn: clamp01((into - (LEAF_SECONDS - TEAR_SECONDS)) / TEAR_SECONDS) };
}

/**
 * The loading scene of the Calendar House: a tear-off calendar with a day on every leaf, and
 * Tilo beside it, who wakes up a little with each leaf that sails away. Under calm motion the
 * calendar stays on its first day.
 */
export class CalendarLoaderWorld extends Stage implements StateWorld<null> {
  private readonly kit = new Kit();
  private readonly tilo: Tilo;
  private readonly leaf = new Group();
  private readonly under = new Group();
  private readonly probe = new Vector3();

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    super(canvas, host, { fov: 28, shadows: true, shadowSoftness: 4, toneMapping: 'neutral' });
    const { kit, scene } = this;
    this.fill.intensity = 0.7;
    this.sun.color.set('#fff1d6');
    this.sun.intensity = 2.4;
    this.sun.position.set(-3, 7, 6);
    const shade = this.sun.shadow.camera;
    shade.left = shade.bottom = -3;
    shade.right = shade.top = 3;
    const studio = new PMREMGenerator(this.renderer);
    scene.environment = studio.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.5;
    studio.dispose();

    const ground = kit.bake('loader-ground', () => {
      const p = new SoftParts(kit);
      const flat = [-Math.PI / 2, 0, 0] as const;
      p.slab('#e2b98a', roundedSquare(3.3, 1.2), 0.2, [0, -0.1, 0], flat, 0.07);
      p.slab('#a8713f', roundedSquare(3, 1.1), 0.36, [0, -0.34, 0], flat, 0.14);
      return p.group;
    });
    const frame = kit.bake('loader-calendar', () => {
      const p = new SoftParts(kit);
      p.block('#8f5a30', [LEAF.x, 1.16, 0], [1.42, 1.6, 0.2], undefined, 0.08);
      p.block('#fffaf0', [LEAF.x, LEAF.y - 0.02, 0.17], [LEAF.w, LEAF.h, 0.2], undefined, 0.03);
      p.block(
        '#c8303f',
        [LEAF.x, LEAF.y + LEAF.h / 2 + 0.02, 0.2],
        [1.2, 0.16, 0.28],
        undefined,
        0.05,
      );
      for (const side of [-1, 1]) {
        p.ball('#ffd23f', [LEAF.x + side * 0.42, LEAF.y + LEAF.h / 2 + 0.03, 0.35], 0.04);
        p.rod(
          '#8f5a30',
          [LEAF.x + side * 0.5, 0, 0.25],
          [LEAF.x + side * 0.44, 0.5, 0],
          0.06,
          0.05,
        );
      }
      return p.group;
    });
    ground.receiveShadow = frame.receiveShadow = frame.castShadow = true;
    this.tilo = new Tilo(kit);
    this.tilo.root.position.set(0.92, 0, 0.35);
    this.tilo.root.rotation.y = -0.35;
    this.tilo.root.scale.setScalar(1.45);
    for (const [group, z] of [
      [this.under, 0.285],
      [this.leaf, LEAF.z],
    ] as const) {
      group.position.set(LEAF.x, LEAF.y + LEAF.h / 2 - 0.05, z);
      scene.add(group);
    }
    scene.add(ground, frame, this.tilo.root);
  }

  setState(_: null) {}

  /** Puts day `n` onto a leaf that hangs from its upper edge. */
  private print(group: Group, day: number) {
    if (group.userData['day'] === day) return;
    group.userData['day'] = day;
    const { kit } = this;
    group.clear();
    const number = String((day % 31) + 1);
    const color = WEEKDAY_COLORS[day % 7]!;
    const paper = new Mesh(kit.plane, kit.mat('#fffdf5', { side: 2 }) as MeshStandardMaterial);
    paper.scale.set(LEAF.w - 0.06, LEAF.h - 0.1, 1);
    paper.position.y = -(LEAF.h - 0.1) / 2;
    paper.castShadow = true;
    const band = new Mesh(kit.plane, kit.mat(color));
    band.scale.set(LEAF.w - 0.06, 0.16, 1);
    band.position.set(0, -LEAF.h + 0.2, 0.004);
    const label = new Mesh(
      kit.plane,
      kit.label(`loader-${number}`, number, { ink: '#26315c', width: 256, height: 128 }),
    );
    label.scale.set(1.3, 0.65, 1);
    label.position.set(0, -0.4, 0.006);
    group.add(paper, band, label);
  }

  protected override layout(aspect: number) {
    this.camera.clearViewOffset();
    super.layout(aspect);
    // As big as fits above the loader's "Loading…" pill.
    const { width, height } = this;
    const floor = height / 2 + PILL_CLEAR;
    const room = { x: width * 0.8, y: floor - height * 0.08 };
    let distance = 6;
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
    camera.position.set(0, 1 + Math.sin(TILT) * distance, Math.cos(TILT) * distance);
    camera.lookAt(0, 1, 0);
    camera.updateMatrixWorld();
    const box = { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity };
    for (const point of FRAME_POINTS) {
      const { x, y } = this.probe.copy(point).project(camera);
      box.left = Math.min(box.left, ((x + 1) / 2) * this.width);
      box.right = Math.max(box.right, ((x + 1) / 2) * this.width);
      box.top = Math.min(box.top, ((1 - y) / 2) * this.height);
      box.bottom = Math.max(box.bottom, ((1 - y) / 2) * this.height);
    }
    return box;
  }

  protected update(dt: number, t: number) {
    const { calm, leaf, tilo } = this;
    const { day, torn } = calm ? { day: 0, torn: 0 } : leafState(t);
    this.print(leaf, day);
    this.print(this.under, day + 1);
    // The leaf lifts from below, comes loose and sails off to the front.
    const k = smooth(torn);
    leaf.rotation.set(-k * 1.5, 0, -k * 0.5);
    leaf.position.set(
      LEAF.x - k * k * 0.5,
      LEAF.y + LEAF.h / 2 - 0.05 + Math.sin(k * Math.PI) * 0.35 - k * k * 0.9,
      LEAF.z + k * 1.5,
    );
    leaf.scale.setScalar(1 - k * k * 0.75);
    leaf.visible = torn < 0.98;
    // He nods off and starts up again with every leaf.
    const doze = calm ? 0.2 : 0.85 - torn * 0.85;
    tilo.animate(dt, t, { doze, happy: false }, 0, 0, calm);
  }

  override dispose() {
    this.scene.environment?.dispose();
    super.dispose();
    this.kit.dispose();
  }
}
