import {
  Color,
  Group,
  type Mesh,
  type MeshBasicMaterial,
  type DirectionalLight,
  type Object3D,
  type Scene,
  TorusGeometry,
  Mesh as ThreeMesh,
} from 'three';
import { approach, bounce, clamp01, easeOut, smooth } from '../../shared/three/motion';
import { followGone } from '../../shared/three/time-gone';
import type { Kit } from '../../shared/three/toy-kit';
import type { Loom } from './weaver-layout';
import { RollingBall, woolBall } from './weaver-rolling';

const YARN = ['#ef5f86', '#46b7c9', '#ffc23c', '#8f6fe0', '#7cc35c'] as const;
/** Where the balls lie in the basket, and where along the loom they come to rest (0 to 1). */
const IN_BASKET = [
  [-0.24, 0.42, 0.1],
  [0.22, 0.42, 0.12],
  [0, 0.44, -0.16],
  [-0.1, 0.66, 0.05],
  [0.17, 0.68, -0.02],
] as const;
const ROLLED = [0.2, 0.36, 0.55, 0.74, 0.92] as const;
const BALL = 0.25;
/** The grass in front of the loom swells a little, so what lies there shows whole. */
const RISE = 0.13;
/** Seconds the basket takes to fall, and the longest roll after it. */
const FALL = 0.5;
const ROLL = 1.9;
const TIDY = 0.9;

export interface GustState {
  /** Share of the time left before the wind comes; null without wind. */
  readonly timer: number | null;
  readonly gone: boolean;
  readonly solved: boolean;
}

interface Ball {
  readonly root: Mesh;
  readonly tail: Mesh;
}

/** The loom's parts that lean in the wind; their places come from the world's `layout`. */
export interface Leaning {
  readonly forest?: Object3D;
  readonly garlands: Object3D;
  readonly sky: Mesh;
}

/**
 * The wind that has the loom for a while: trees bend, the sky greys over, the loom shakes in the
 * last quarter, and the gust at the end tips the yarn basket so its balls roll through the grass
 * in front, each on its thread. How late it is one sees on a ball that rolls along under the loom.
 * A finished ribbon rolls them home. Without wind only the basket
 * is gone too: an untimed clearing looks as it always did.
 */
export class Gust {
  private readonly basket = new Group();
  private readonly balls: Ball[] = [];
  private loom?: Loom;
  /** How strongly it blows, 0 to 1, and how dark the sky has become. */
  private blow = 0;
  private grey = 0;
  private there = 0;
  /** A ball rolls along under the loom as far as the time has run. */
  private readonly rolling: RollingBall;
  private late = 0;
  private spilledAt = -100;
  private tidyAt = -100;
  private readonly clear = new Color('#ffffff');
  private readonly storm = new Color('#8fa0b8');

  constructor(
    kit: Kit,
    private readonly scene: Scene,
    private readonly sun: DirectionalLight,
  ) {
    const wicker = kit.bake('yarn-basket', () => {
      const group = new Group();
      const [straw, shade] = [kit.mat('#d9a05b'), kit.mat('#a86f35')];
      for (let ring = 0; ring < 5; ring++)
        group.add(kit.can(ring % 2 ? shade : straw, 0.4 + ring * 0.028, 0.1, 0, 0.06 + ring * 0.1));
      const rim = new ThreeMesh(
        kit.shape('basket-rim', () => new TorusGeometry(0.53, 0.055, 8, 26)),
        straw,
      );
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.55;
      const handle = new ThreeMesh(
        kit.shape('basket-handle', () => new TorusGeometry(0.5, 0.045, 8, 22, Math.PI)),
        shade,
      );
      handle.position.y = 0.55;
      group.add(rim, handle);
      return group;
    });
    wicker.castShadow = true;
    this.basket.add(wicker);
    this.basket.visible = false;
    scene.add(this.basket);
    this.rolling = new RollingBall(kit);
    scene.add(this.rolling.root);
    YARN.forEach((tone, index) => {
      const root = woolBall(kit, `yarn-${index}`, tone);
      root.castShadow = true;
      const tail = new ThreeMesh(kit.cylinder, kit.mat(tone, { roughness: 1 }));
      tail.rotation.z = Math.PI / 2;
      tail.visible = root.visible = false;
      scene.add(root, tail);
      this.balls.push({ root, tail });
    });
  }

  /** How far the loom leans right now, in world units at the upper beam. */
  lean = 0;
  /** How hard it blows, for what else flutters. */
  get force(): number {
    return this.blow;
  }

  layout(loom: Loom) {
    this.loom = loom;
  }

  spill(t: number) {
    this.spilledAt = t;
    this.tidyAt = -100;
  }

  tidy(t: number) {
    if (this.spilledAt > this.tidyAt) this.tidyAt = t;
  }

  reset() {
    this.spilledAt = this.tidyAt = -100;
  }

  update(dt: number, t: number, calm: boolean, state: GustState, parts: Leaning) {
    const { timer, gone, solved } = state;
    const windy = timer !== null || gone;
    const late = timer === null ? 0 : 1 - timer;
    const last = clamp01((late - 0.75) * 4);
    const burst = gone && !solved ? Math.exp(-Math.max(0, t - this.spilledAt) * 0.9) : 0;
    const force = solved ? 0 : gone ? 0.35 + burst : timer === null ? 0 : 0.12 + late * 0.6;
    this.blow = approach(this.blow, force + last * 0.35, 3.5, dt);
    const dark = solved ? 0 : gone ? 1 : smooth(late) * 0.75;
    this.grey = approach(this.grey, dark, calm ? 30 : 2.4, dt);
    // Once the ribbon is woven the basket stands there until the next one.
    this.there = approach(
      this.there,
      windy || (solved && this.there > 0.3) ? 1 : 0,
      calm ? 30 : 5,
      dt,
    );
    this.sun.intensity = 2.5 - 1.5 * this.grey;
    this.scene.environmentIntensity = 0.5 - 0.22 * this.grey;
    (parts.sky.material as MeshBasicMaterial).color.copy(this.clear).lerp(this.storm, this.grey);

    // Trees lean from their roots, more at the top; the loom only shudders.
    const sway = calm ? 0 : Math.sin(t * 1.7) * 0.5 + Math.sin(t * 4.3) * 0.3;
    shear(parts.forest, this.blow * (0.045 + (calm ? 0 : 0.028 * sway)));
    shear(parts.garlands, calm ? 0 : this.blow * 0.02 * sway);
    const rattle = calm || solved ? 0 : last + burst * 1.4;
    this.lean = rattle * (Math.sin(t * 31) * 0.035 + Math.sin(t * 19) * 0.03);
    this.drawYarn(t, calm, last);
    // With the ribbon woven it rolls home and winds its thread up again.
    this.late = followGone(this.late, gone && !solved ? 1 : timer === null ? null : late, dt, calm);
    if (this.loom)
      this.rolling.update(this.loom, this.late, this.there, RISE, calm ? 0 : this.blow, t);
  }

  private drawYarn(t: number, calm: boolean, last: number) {
    const { basket, loom } = this;
    basket.visible = !!loom && this.there > 0.02;
    if (!loom) return;
    const wide = loom.inner / 2;
    const scale = (loom.narrow ? 0.8 : 1) * Math.max(0.001, this.there);
    const home = -wide + (loom.narrow ? 0.55 : 0.9);
    const spilled = this.spilledAt > -50;
    const age = spilled ? t - this.spilledAt : 0;
    const home01 = this.tidyAt > this.spilledAt ? clamp01((t - this.tidyAt) / TIDY) : 0;
    const back = calm ? (home01 > 0 ? 1 : 0) : smooth(home01);
    const fallen = !spilled ? 0 : (calm ? 1 : bounce(age / FALL)) * (1 - back);
    const tremble = calm || spilled ? 0 : last * Math.sin(t * 27) * 0.09;
    // It tips over its right edge and lies on its side.
    basket.position.set(home + fallen * 0.45 * scale, fallen * 0.44 * scale + RISE, 0.5);
    basket.rotation.z = -fallen * 1.5 + tremble;
    basket.scale.setScalar(scale);
    this.balls.forEach(({ root, tail }, index) => {
      root.visible = basket.visible;
      const [x, y, z] = IN_BASKET[index]!;
      const start = 0.16 + index * 0.09;
      const rolled = !spilled
        ? 0
        : (calm ? 1 : easeOut((age - start) / (ROLL - 0.12 * index))) * (1 - back);
      const end = -wide + ROLLED[index]! * 2 * wide;
      const from = home + x * scale;
      const px = from + (end - from) * rolled;
      const ground = BALL * scale + RISE;
      const drop = clamp01(rolled * 7);
      // A few hops on the way, lower and lower.
      const hop = calm ? 0 : Math.abs(Math.sin(rolled * Math.PI * 3)) * 0.3 * (1 - rolled) * drop;
      const depth = 0.5 + z * scale + rolled * (index % 2 ? 0.28 : 0.02);
      root.position.set(px, (y * scale + RISE) * (1 - drop) + ground * drop + hop, depth);
      root.rotation.z = -(px - from) / (BALL * scale) + tremble * 2;
      root.scale.setScalar(scale * BALL);
      tail.visible = root.visible && rolled > 0.05;
      if (!tail.visible) return;
      const long = Math.max(0.001, px - from);
      tail.position.set(from + long / 2, RISE + 0.03, depth);
      tail.scale.set(0.022, long, 0.022);
    });
  }
}

/** Leans a thing from the ground up: every point moves sideways by its height times `amount`. */
function shear(object: Object3D | undefined, amount: number) {
  if (!object) return;
  object.matrixAutoUpdate = false;
  object.updateMatrix();
  object.matrix.elements[4] = amount;
  object.matrixWorldNeedsUpdate = true;
}
