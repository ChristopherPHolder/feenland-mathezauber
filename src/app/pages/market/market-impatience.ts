import { Color, Group, Mesh, TorusGeometry, Vector3 } from 'three';
import { approach, clamp01, easeOutBack, smooth } from '../../shared/three/motion';
import { ParticleShape, type ParticleSystem } from '../../shared/three/particles';
import type { Kit } from '../../shared/three/toy-kit';
import { type CustomerModel, roundedBox } from './market-models';

const RED = new Color('#ff4a2e');
const STEAM = new Color('#ffffff');
const HAPPY = ['#ffd34d', '#ff8fb0', '#8fe0a0'].map((color) => new Color(color));

/** When a customer whose patience ran out does what, in seconds after it did. */
const HUFF = { walk: 0.55, there: 1.7, back: 3.1, home: 4.4 };

/** What the customer lives through right now. */
export interface Waiting {
  /** Patience left, 1 to 0; null without a timer. */
  readonly patience: number | null;
  readonly served: boolean;
  readonly calm: boolean;
}

/**
 * The customer's patience, played by the customer: looks round, taps a foot, crosses the arms,
 * gets redder and redder and thinks of a clock. When it runs out: a huff, a turn, a few steps
 * away, and back again for the rest of the sale, still sulking. Served in time: jumps for joy.
 */
export class Impatience {
  /** The thought: a cloud with a clock whose hand is the time. */
  readonly cloud = new Group();
  private readonly hand = new Group();
  private readonly face = new Group();
  private readonly brows: Mesh[];
  private readonly cheeks: Mesh[];
  private readonly foot = new Group();
  private readonly spot = new Vector3();
  private gone = 0;
  private outAt = -100;
  private isOut = false;
  private joyAt = -100;
  private wasServed = false;

  constructor(
    private readonly kit: Kit,
    /** The slot of the angry glow on the face. */
    private readonly slot: number,
  ) {
    const white = kit.mat('#ffffff');
    this.cloud.add(
      kit.bake('thought', () => {
        const group = new Group();
        for (const [x, y, r] of [
          [0, 0, 0.3],
          [-0.24, -0.04, 0.2],
          [0.24, -0.03, 0.21],
          [-0.12, 0.17, 0.2],
          [0.13, 0.17, 0.19],
          [0.3, -0.33, 0.07],
          [0.4, -0.46, 0.045],
        ] as const)
          group.add(kit.blob(white, r, r * 0.92, 0.09, x, y, 0));
        const rim = new Mesh(new TorusGeometry(0.2, 0.03, 8, 28), kit.mat('#d6453d'));
        rim.position.set(0, 0.02, 0.1);
        group.add(rim);
        const dark = kit.mat('#3b2a1a');
        for (let hour = 0; hour < 4; hour++) {
          const angle = (hour * Math.PI) / 2;
          group.add(
            kit.blob(
              dark,
              0.018,
              0.018,
              0.01,
              Math.sin(angle) * 0.145,
              0.02 + Math.cos(angle) * 0.145,
              0.1,
            ),
          );
        }
        return group;
      }),
    );
    const pointer = new Mesh(roundedBox(0.04, 0.15, 0.02, 0.01), kit.mat('#3b2a1a'));
    pointer.position.y = 0.07;
    this.hand.add(pointer);
    this.hand.position.set(0, 0.02, 0.12);
    this.cloud.add(this.hand);
    this.cloud.visible = false;

    this.brows = [-1, 1].map((side) => {
      const brow = new Mesh(roundedBox(0.11, 0.032, 0.03, 0.012), kit.mat('#2a1a12'));
      brow.position.set(side * 0.095, 0.115, 0.222);
      return brow;
    });
    this.cheeks = [-1, 1].map((side) =>
      kit.blob(kit.mat('#ff5340'), 1, 1, 1, side * 0.155, -0.045, 0.175),
    );
    this.face.add(...this.brows, ...this.cheeks);
  }

  /** The brows, the red cheeks and the tapping foot go onto a new customer. */
  dress(customer: CustomerModel, paw: string) {
    customer.head.add(this.face);
    this.foot.clear();
    this.foot.add(this.kit.blob(this.kit.mat(paw), 0.09, 0.055, 0.13, 0, 0, 0.09));
    this.foot.position.set(0.14, 0.05, -0.01);
    customer.body.add(this.foot);
    this.gone = 0;
    this.outAt = this.joyAt = -100;
    this.isOut = this.wasServed = false;
  }

  /** Runs after the customer's everyday motion and adds to it. `home` is where it stands. */
  update(
    customer: CustomerModel | null,
    { patience, served, calm }: Waiting,
    home: Vector3,
    fx: ParticleSystem,
    dt: number,
    t: number,
  ) {
    const on = !!customer && patience !== null;
    this.face.visible = this.foot.visible = on;
    if (!on) {
      this.cloud.visible = false;
      fx.hide(this.slot, this.slot + 1);
      return;
    }
    const out = patience <= 0;
    if (out && !this.isOut) this.outAt = t;
    this.isOut = out;
    if (served && !this.wasServed && !out) this.joyAt = t;
    this.wasServed = served;
    // Whoever is served has all the patience in the world again.
    const goal = served ? 0 : 1 - patience;
    this.gone = calm ? goal : approach(this.gone, goal, served ? 5 : 3, dt);
    const { gone } = this;
    const { root, body, head, arms, basket } = customer;
    const since = t - this.outAt;
    const sulk = out && !served;

    // Looks round, then taps a foot, then crosses the arms over the basket.
    const looks = clamp01((gone - 0.18) / 0.2);
    const taps = clamp01((gone - 0.4) / 0.15);
    const cross = smooth(clamp01((gone - 0.58) / 0.14));
    if (!calm) {
      head.rotation.y = sulk ? 0 : Math.sin(t * 1.5) * 0.55 * looks * (1 - cross * 0.6);
      this.foot.rotation.x = -Math.max(0, Math.sin(t * (9 + gone * 5))) * 0.65 * taps;
      body.position.y += Math.abs(Math.sin(t * (4.5 + gone * 2.5))) * 0.025 * taps;
      body.rotation.z = Math.sin(t * 34) * 0.018 * clamp01((gone - 0.8) / 0.2);
    } else {
      head.rotation.y = 0;
      this.foot.rotation.x = body.rotation.z = 0;
    }
    basket.position.y = 0.42 - cross * 0.13;
    arms.forEach((arm, n) => {
      const side = n ? 1 : -1;
      if (n === 0) arm.rotation.set(-0.95, 0, -0.35);
      arm.rotation.x += (-1.35 - arm.rotation.x) * cross;
      arm.rotation.z += (-side * 0.85 - arm.rotation.z) * cross;
    });

    // The face: brows come down, cheeks and the whole head go red.
    const cross2 = clamp01((gone - 0.35) / 0.4);
    this.brows.forEach((brow, n) => {
      brow.visible = cross2 > 0.02;
      brow.rotation.z = (n ? 1 : -1) * (0.1 + 0.42 * cross2);
      brow.position.y = 0.135 - 0.03 * cross2;
      brow.scale.setScalar(0.5 + 0.5 * cross2);
    });
    for (const cheek of this.cheeks) {
      const big = 0.02 + 0.05 * clamp01((gone - 0.3) / 0.6);
      cheek.scale.set(big, big * 0.8, 0.02);
      cheek.visible = gone > 0.3;
    }

    // Out of patience: a huff, a turn, a few steps, and back for the rest of the sale.
    let away = 0;
    let turned = 0;
    if (sulk) {
      turned = 0.85;
      if (!calm) {
        const leave = smooth(clamp01((since - HUFF.walk) / (HUFF.there - HUFF.walk)));
        const back = smooth(clamp01((since - HUFF.back) / (HUFF.home - HUFF.back)));
        away = leave * (1 - back);
        turned = 0.85 + 1.9 * smooth(clamp01((since - 0.35) / 0.4)) * (1 - back);
        const walking = (leave > 0 && leave < 1) || (back > 0 && back < 1);
        if (walking) root.position.y += Math.abs(Math.sin(since * 13)) * 0.09;
        if (since < 0.5) {
          // The huff itself: a big breath in, and out with a stamp.
          const puff = Math.sin(clamp01(since / 0.5) * Math.PI);
          body.scale.set(1 + puff * 0.14, 1 + puff * 0.1, 1 + puff * 0.14);
        } else body.scale.setScalar(1);
      }
    } else body.scale.setScalar(1);
    root.rotation.y = -0.4 + turned;
    root.position.x += away * 0.62;
    // Down from the step on the way.
    root.position.y -= home.y * smooth(clamp01((away - 0.45) / 0.3)) * 0.9;

    // Served while patience was left: three high jumps with a turn, and stars.
    const joy = t - this.joyAt;
    if (!calm && joy < 1.9 && served) {
      const jump = Math.abs(Math.sin((joy / 1.9) * Math.PI * 3));
      root.position.y += jump * 0.42 * (1 - joy / 3.2);
      root.rotation.y += smooth(clamp01((joy - 0.63) / 0.63)) * Math.PI * 2;
      for (const [n, arm] of arms.entries()) {
        arm.rotation.x *= 0.2;
        arm.rotation.z = (n ? 1 : -1) * (2.3 + Math.sin(t * 16) * 0.25);
      }
      if (Math.random() < dt * 22) this.sparkle(root.position, fx);
    }

    const { x, y, z } = root.position;
    head.getWorldPosition(this.spot);
    fx.pin(
      this.slot,
      this.spot.x,
      this.spot.y,
      this.spot.z + 0.45,
      0.85,
      RED,
      clamp01((gone - 0.5) / 0.5) * (away > 0.4 ? 0 : 0.42),
      ParticleShape.Glow,
      0.55,
    );
    if (sulk && !calm && since < 0.7 && Math.random() < dt * 50) {
      // Steam out of both ears.
      const side = Math.random() < 0.5 ? -1 : 1;
      const spec = fx.spec.reset();
      spec.shape = ParticleShape.Smoke;
      spec.life = 0.8;
      spec.size = 0.2;
      spec.grow = 2.2;
      spec.alpha = 0.9;
      spec.cover = 1;
      spec.color.copy(STEAM);
      fx.emit(this.spot.x + side * 0.2, this.spot.y + 0.12, z + 0.2, side * 1.3, 0.5, 0);
    }

    // The clock on the customer's mind.
    const thinks = served ? 0 : smooth(clamp01((gone - 0.26) / 0.08));
    this.cloud.visible = thinks > 0.02 && away < 0.3;
    const shake = calm ? 0 : Math.sin(t * 30) * 0.05 * clamp01((gone - 0.75) / 0.25);
    this.cloud.position.set(x - 0.5, y + 1.62 + (calm ? 0 : Math.sin(t * 1.8) * 0.03), z + 0.1);
    this.cloud.scale.setScalar(calm ? 1 : Math.max(0.01, easeOutBack(thinks)));
    this.cloud.rotation.z = shake;
    this.hand.rotation.z = -Math.PI * 2 * gone;
  }

  private sparkle(at: Vector3, fx: ParticleSystem) {
    const spec = fx.spec.reset();
    spec.shape = ParticleShape.Star;
    spec.life = 0.9;
    spec.size = 0.24;
    spec.fall = 1.6;
    spec.color.copy(HAPPY[Math.floor(Math.random() * HAPPY.length)]!);
    fx.emit(
      at.x + (Math.random() - 0.5) * 0.4,
      at.y + 0.9,
      at.z + 0.3,
      (Math.random() - 0.5) * 2.2,
      1.4 + Math.random(),
      0,
    );
  }
}
