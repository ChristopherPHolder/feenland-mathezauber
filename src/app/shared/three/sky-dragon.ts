import { DoubleSide, ExtrudeGeometry, Group, Mesh, type Object3D, Shape, Vector3 } from 'three';
import { approach, clamp01, FollowChain, smooth, Spring } from './motion';
import type { Kit } from './toy-kit';
import { tube } from './toy-shapes';

/** What it is made of. The colours stand out from grass, sky and stone alike. */
const PAINT = {
  skin: '#5a76f6',
  shade: '#4054d2',
  belly: '#ffe3ad',
  wing: '#ff9f5a',
  wingTip: '#ff7f6e',
  spike: '#ffc94d',
  ink: '#1f1a45',
  mouth: '#8f2f56',
  tongue: '#ff8fa8',
};
/** Tail links, from the hips to the tip. */
const TAIL = 7;
const TAIL_STEP = 0.135;
/** Wing beats in radians per second: easy cruising, and hard work in a climb or a hover. */
const BEAT = { cruise: 8.5, work: 16 };
/** Its hop through a barrel roll, in seconds. */
const ROLL = 0.85;

export interface Flight {
  /** Top speed in units per second. */
  readonly speed?: number;
  /** Once it is slow enough to hover, it turns to look at this point. */
  readonly face?: Vector3 | null;
}

/**
 * A small dragon that really flies: give it a place to go every frame and it speeds up, banks
 * into the turn, beats its wings harder when it climbs or hovers and spreads them to glide when
 * it drops. Each wing is an arm and a hand, the hand trailing the arm; the tail trails the body,
 * and the head stays level while the body rolls. It is about 1.7 long and 2.3 across the wings,
 * and it looks along +z.
 *
 * `steer` moves it, `animate` poses it (call both every frame), `place` puts it somewhere at
 * once, `breath` opens its mouth, `roll` plays a barrel roll and `mouth` says where its star
 * breath starts. A world adds the stars itself.
 */
export class SkyDragon {
  readonly root = new Group();
  readonly velocity = new Vector3();
  /** 0 mouth shut, 1 wide open: breathing stars. */
  breath = 0;
  /** 0 cheerful, 1 sad: head and tail hang. */
  sad = 0;
  private readonly body = new Group();
  private readonly neck = new Group();
  private readonly head = new Group();
  private readonly jaw = new Group();
  private readonly eyes: Object3D[] = [];
  private readonly arms: Group[] = [];
  private readonly hands: Group[] = [];
  private readonly legs: Group[] = [];
  private readonly tail: Group[] = [];
  private readonly wag = new FollowChain(TAIL, { frequency: 2.2, damping: 0.42, falloff: 0.9 });
  private readonly rise = new FollowChain(TAIL, { frequency: 2.6, damping: 0.45, falloff: 0.9 });
  private readonly gape = new Spring(0, { frequency: 4, damping: 0.5 });
  private yaw = 0;
  private yawRate = 0;
  private bank = 0;
  private pitch = 0;
  private phase = 0;
  private effort = 0.6;
  private hover = 1;
  private rollAge = ROLL;
  private rollWay = 1;
  private clock = 0;
  private nextBlink = 2;
  private readonly wish = new Vector3();

  constructor(private readonly kit: Kit) {
    // Turned to its heading first, then nose up or down, then rolled about its own length.
    this.root.rotation.order = 'YXZ';
    this.root.add(this.body);
    this.build();
    this.root.traverse((part) => (part.castShadow = true));
  }

  /** Puts it down at `at`, heading along `yaw`, without flying there. */
  place(at: Vector3, yaw: number) {
    this.root.position.copy(at);
    this.velocity.set(0, 0, 0);
    this.yaw = yaw;
    this.yawRate = this.bank = 0;
    this.wag.snap(0);
    this.rise.snap(0);
  }

  /** Flies on toward `goal` for `dt` seconds. A goal that moves on makes it fly on. */
  steer(goal: Vector3, dt: number, { speed = 2.4, face = null }: Flight = {}) {
    if (dt <= 0) return;
    const { velocity, wish } = this;
    const at = this.root.position;
    wish.subVectors(goal, at);
    const distance = wish.length();
    const slow = Math.min(speed, distance * 2.4);
    if (distance > 1e-4) wish.multiplyScalar(slow / distance);
    // A push toward the wished speed, never harder than its wings can manage.
    wish.sub(velocity).multiplyScalar(3.4);
    const push = wish.length();
    const most = speed * 3.2;
    if (push > most) wish.multiplyScalar(most / push);
    velocity.addScaledVector(wish, dt);
    at.addScaledVector(velocity, dt);

    const over = Math.hypot(velocity.x, velocity.z);
    const going = smooth((over - 0.15) / 0.7);
    this.hover = approach(this.hover, 1 - going, 5, dt);
    let heading = this.yaw;
    if (going > 0.3) heading = Math.atan2(velocity.x, velocity.z);
    else if (face) heading = Math.atan2(face.x - at.x, face.z - at.z);
    const turn = Math.atan2(Math.sin(heading - this.yaw), Math.cos(heading - this.yaw));
    const step = turn * (1 - Math.exp(-6.5 * dt));
    this.yaw += step;
    this.yawRate = approach(this.yawRate, step / dt, 9, dt);
    // Into a left turn the left wing drops, like a bird's.
    const lean = Math.max(-1, Math.min(1, -this.yawRate * 0.34));
    this.bank = approach(this.bank, lean, 7, dt);
    // Nose along the climb; in a hover the body hangs upright under the wings.
    const climb = Math.atan2(velocity.y, Math.max(0.6, over));
    this.pitch = approach(this.pitch, -climb * 0.75 - this.hover * 0.62, 6, dt);
    const work = clamp01(0.32 + velocity.y * 0.55 + this.hover * 0.55 + wish.length() * 0.05);
    this.effort = approach(this.effort, work, 5, dt);
  }

  /** A barrel roll while it flies on. */
  roll() {
    if (this.rollAge < ROLL) return;
    this.rollAge = 0;
    this.rollWay = this.bank > 0 ? -1 : 1;
  }

  /** Where its breath starts, in the world. */
  mouth(out: Vector3): Vector3 {
    return this.head.localToWorld(out.set(0, -0.02, 0.4));
  }
  /** The way its breath blows: straight out of its mouth. */
  aim(out: Vector3): Vector3 {
    return out.set(0, -0.05, 1).transformDirection(this.head.matrixWorld);
  }

  /** Poses it `dt` seconds on. `calm` holds it still on spread wings. */
  animate(dt: number, calm = false) {
    this.clock += dt;
    this.rollAge += dt;
    const { effort, hover, sad } = this;
    const work = calm ? 0 : effort;
    this.phase += dt * (BEAT.cruise + (BEAT.work - BEAT.cruise) * work);
    const { phase } = this;
    // Under about a quarter of its strength it glides on spread wings with a small tremble.
    const swing = calm ? 0 : 0.1 + 0.72 * smooth((work - 0.12) / 0.45);
    const beat = Math.sin(phase);
    // The hand of the wing follows the arm, and folds a little on the way up.
    const trailing = Math.sin(phase - 1.05);
    const rising = Math.max(0, Math.cos(phase));
    for (const arm of this.arms) {
      arm.rotation.z = 0.2 + beat * swing + this.bank * 0.08;
      arm.rotation.x = -Math.cos(phase) * swing * 0.32;
      arm.rotation.y = -0.1 - rising * swing * 0.22 + smooth(-this.velocity.y / 3) * 0.35;
    }
    for (const hand of this.hands) {
      hand.rotation.z = -0.12 + trailing * swing * 0.95 - rising * swing * 0.35;
      hand.rotation.y = -rising * swing * 0.35;
    }

    // Every beat lifts the body a little, just after the wings push down.
    this.body.position.y = calm ? 0 : -Math.sin(phase - 0.7) * 0.055 * swing;
    const k = clamp01(this.rollAge / ROLL);
    const roll = k < 1 && !calm ? smooth(k) * Math.PI * 2 * this.rollWay : 0;
    this.root.rotation.set(calm ? -0.12 : this.pitch, this.yaw, calm ? 0 : this.bank + roll);

    // The head stays level, looks into the turn and nods against the beat.
    const settle = calm ? 0 : 1;
    const level = -this.pitch * 0.62 * settle;
    this.neck.rotation.set(level * 0.45 + 0.3 * sad, this.yawRate * 0.1 * settle, 0);
    this.head.rotation.set(
      level * 0.55 + Math.sin(phase - 0.4) * 0.05 * swing + 0.35 * sad - this.breath * 0.12,
      this.yawRate * 0.1 * settle,
      -this.bank * 0.7 * settle + Math.sin(this.clock * 1.1) * 0.06 * settle,
    );
    this.jaw.rotation.x = 0.06 + this.gape.step(dt, this.breath) * 0.62;

    // The tail trails every turn and climb, link after link.
    const sway = settle * (this.yawRate * -0.26 + Math.sin(this.clock * 2.1) * 0.14);
    const lift = settle * (this.pitch * -0.35 + Math.sin(phase - 1.4) * 0.12 * swing) - 0.35 * sad;
    const wags = this.wag.step(dt, sway);
    const lifts = this.rise.step(dt, lift);
    this.tail.forEach((link, n) => {
      link.rotation.y = (n ? 0 : sway) + wags[n]! * 1.5;
      link.rotation.x = (n ? 0 : lift * 0.5) + lifts[n]! * 1.3 + (n ? 0.035 : 0);
    });
    // Legs stretch out behind it at speed and dangle in a hover.
    this.legs.forEach((leg, n) => {
      const dangle = 1.15 - hover * 0.95;
      leg.rotation.x = dangle + Math.sin(phase - 1.2 + n) * 0.07 * swing;
    });
    if (this.clock > this.nextBlink) this.nextBlink = this.clock + 2.2 + (n1(this.clock) % 2.4);
    const blink = this.nextBlink - this.clock < 0.13 ? 0.12 : 1;
    for (const eye of this.eyes) eye.scale.y = calm ? 1 : Math.min(blink, 1 - this.breath * 0.25);
  }

  // ---- Model ----

  private build() {
    const { kit, body, neck, head, jaw } = this;
    const skin = kit.mat(PAINT.skin);
    const shade = kit.mat(PAINT.shade);
    const belly = kit.mat(PAINT.belly);
    const spike = kit.mat(PAINT.spike);

    body.add(
      kit.bake('sky-dragon-body', () => {
        const parts = new Group();
        parts.add(
          kit.blob(skin, 0.24, 0.23, 0.36, 0, 0, 0.05),
          kit.blob(skin, 0.19, 0.18, 0.26, 0, -0.01, -0.24),
          kit.blob(belly, 0.19, 0.17, 0.33, 0, -0.085, 0.06),
          kit.blob(belly, 0.13, 0.11, 0.2, 0, -0.085, -0.25),
        );
        // Shoulders the wings grow from, and a comb of golden spikes down the back.
        for (const side of [-1, 1])
          parts.add(kit.blob(skin, 0.11, 0.1, 0.16, side * 0.17, 0.12, 0.12));
        for (let n = 0; n < 5; n++) {
          const size = 0.075 - Math.abs(n - 1.5) * 0.009;
          const thorn = new Mesh(kit.cone, spike);
          thorn.scale.set(size * 0.45, size * 2, size);
          thorn.position.set(0, 0.24 - n * n * 0.004, 0.24 - n * 0.14);
          thorn.rotation.x = -0.45;
          parts.add(thorn);
        }
        return parts;
      }),
    );

    neck.position.set(0, 0.09, 0.32);
    neck.add(
      kit.bake('sky-dragon-neck', () => {
        const parts = new Group();
        parts.add(
          tube(
            skin,
            [
              [0, -0.06, -0.08],
              [0, 0.05, 0.08],
              [0, 0.19, 0.17],
              [0, 0.28, 0.24],
            ],
            (share) => 0.155 - share * 0.045,
          ),
          kit.blob(belly, 0.095, 0.17, 0.08, 0, 0.05, 0.155),
        );
        for (const [y, z] of [
          [0.17, 0.02],
          [0.3, 0.1],
        ] as const) {
          const thorn = new Mesh(kit.cone, spike);
          thorn.scale.set(0.032, 0.13, 0.065);
          thorn.position.set(0, y, z);
          thorn.rotation.x = -0.9;
          parts.add(thorn);
        }
        return parts;
      }),
    );
    body.add(neck);

    head.position.set(0, 0.33, 0.27);
    head.scale.setScalar(1.16);
    head.add(
      kit.bake('sky-dragon-head', () => {
        const parts = new Group();
        parts.add(
          kit.blob(skin, 0.2, 0.18, 0.2, 0, 0.05, 0.02),
          kit.blob(skin, 0.135, 0.085, 0.17, 0, 0.0, 0.2),
          kit.blob(skin, 0.05, 0.045, 0.05, -0.06, 0.055, 0.31),
          kit.blob(skin, 0.05, 0.045, 0.05, 0.06, 0.055, 0.31),
        );
        // A smile that curls up at both ends.
        parts.add(
          tube(
            kit.mat(PAINT.ink),
            [
              [-0.152, 0.052, 0.13],
              [-0.133, -0.012, 0.2],
              [-0.08, -0.048, 0.32],
              [0, -0.056, 0.36],
              [0.08, -0.048, 0.32],
              [0.133, -0.012, 0.2],
              [0.152, 0.052, 0.13],
            ],
            0.009,
          ),
        );
        for (const side of [-1, 1]) {
          parts.add(
            kit.blob(kit.mat(PAINT.ink), 0.014, 0.012, 0.012, side * 0.062, 0.07, 0.352),
            kit.blob(kit.mat(PAINT.tongue), 0.045, 0.028, 0.02, side * 0.168, 0.02, 0.105),
            tube(
              spike,
              [
                [side * 0.09, 0.18, -0.02],
                [side * 0.14, 0.31, -0.08],
                [side * 0.13, 0.42, -0.19],
              ],
              (share) => 0.042 * (1 - share) + 0.006,
            ),
          );
          // A frilled ear, swept back.
          for (let ray = 0; ray < 3; ray++) {
            const frill = kit.blob(
              ray % 2 ? shade : kit.mat(PAINT.wing),
              0.03,
              0.15 - ray * 0.022,
              0.055,
              side * (0.21 + ray * 0.012),
              0.09 - ray * 0.075,
              -0.1 - ray * 0.012,
            );
            frill.rotation.set(-0.95, 0, side * -(0.75 + ray * 0.42));
            parts.add(frill);
          }
        }
        return parts;
      }),
    );
    for (const side of [-1, 1]) {
      const eye = new Group();
      eye.position.set(side * 0.105, 0.105, 0.135);
      eye.rotation.y = side * 0.42;
      eye.add(
        kit.bake('sky-dragon-eye', () => {
          const parts = new Group();
          parts.add(
            kit.blob(kit.mat('#fffdf6'), 0.086, 0.1, 0.05),
            kit.blob(kit.mat('#ffb21f'), 0.063, 0.076, 0.03, 0, -0.004, 0.03),
            kit.blob(kit.mat(PAINT.ink), 0.044, 0.058, 0.02, 0, -0.004, 0.05),
            kit.blob(kit.mat('#ffffff'), 0.016, 0.018, 0.01, 0.018, 0.026, 0.066),
          );
          return parts;
        }),
      );
      this.eyes.push(eye);
      head.add(eye);
    }
    jaw.position.set(0, -0.035, 0.05);
    jaw.add(
      kit.bake('sky-dragon-jaw', () => {
        const parts = new Group();
        parts.add(
          kit.blob(skin, 0.12, 0.045, 0.19, 0, -0.03, 0.13),
          kit.blob(belly, 0.095, 0.035, 0.16, 0, -0.045, 0.13),
          kit.blob(kit.mat(PAINT.mouth), 0.1, 0.02, 0.165, 0, 0.0, 0.13),
          kit.blob(kit.mat(PAINT.tongue), 0.05, 0.016, 0.11, 0, 0.012, 0.15),
        );
        return parts;
      }),
    );
    head.add(jaw);
    neck.add(head);

    for (const side of [-1, 1]) this.buildWing(side);

    // Legs: short thighs and round feet with golden claws.
    for (const [x, z, size] of [
      [-0.13, 0.16, 0.85],
      [0.13, 0.16, 0.85],
      [-0.13, -0.26, 1],
      [0.13, -0.26, 1],
    ] as const) {
      const leg = new Group();
      leg.position.set(x, -0.1, z);
      const shape = kit.bake('sky-dragon-leg', () => {
        const parts = new Group();
        parts.add(
          kit.blob(skin, 0.075, 0.12, 0.085, 0, -0.06, 0),
          kit.blob(skin, 0.052, 0.09, 0.055, 0, -0.18, -0.01),
          kit.blob(shade, 0.062, 0.035, 0.08, 0, -0.255, 0.025),
        );
        for (const toe of [-1, 0, 1]) {
          const claw = new Mesh(kit.cone, spike);
          claw.scale.set(0.014, 0.05, 0.014);
          claw.position.set(toe * 0.034, -0.258, 0.11);
          claw.rotation.x = Math.PI / 2;
          parts.add(claw);
        }
        return parts;
      });
      shape.scale.setScalar(size);
      leg.add(shape);
      this.legs.push(leg);
      body.add(leg);
    }

    let link: Object3D = body;
    for (let n = 0; n < TAIL; n++) {
      const segment = new Group();
      segment.position.set(0, n ? 0 : 0.01, n ? -TAIL_STEP : -0.42);
      const thick = 0.125 * (1 - n / (TAIL + 0.6));
      segment.add(
        kit.bake(`sky-dragon-tail-${n}`, () => {
          const parts = new Group();
          parts.add(
            kit.blob(skin, thick, thick, TAIL_STEP * 0.95, 0, 0, -TAIL_STEP * 0.4),
            kit.blob(
              belly,
              thick * 0.72,
              thick * 0.7,
              TAIL_STEP * 0.85,
              0,
              -thick * 0.38,
              -TAIL_STEP * 0.4,
            ),
          );
          if (n < TAIL - 1) {
            const thorn = new Mesh(kit.cone, spike);
            thorn.scale.set(0.02, 0.12 - n * 0.011, 0.045);
            thorn.position.set(0, thick + 0.025, -TAIL_STEP * 0.4);
            thorn.rotation.x = -0.5;
            parts.add(thorn);
          }
          return parts;
        }),
      );
      link.add(segment);
      this.tail.push(segment);
      link = segment;
    }
    // A leaf-shaped fan at the tip.
    const fan = new Mesh(
      kit.shape('sky-dragon-fan', () => {
        const shape = new Shape();
        shape.moveTo(0, 0.02);
        shape.quadraticCurveTo(0.2, -0.05, 0.17, -0.2);
        shape.quadraticCurveTo(0.09, -0.24, 0, -0.38);
        shape.quadraticCurveTo(-0.09, -0.24, -0.17, -0.2);
        shape.quadraticCurveTo(-0.2, -0.05, 0, 0.02);
        return flat(shape);
      }),
      kit.mat(PAINT.wingTip, { side: DoubleSide }),
    );
    fan.position.z = -TAIL_STEP;
    link.add(fan);
  }

  /** One wing: an arm from the shoulder and a hand from the wrist, skin stretched between bones. */
  private buildWing(side: number) {
    const { kit } = this;
    // The left wing is the right one mirrored, so both take the same angles.
    const mirror = new Group();
    mirror.scale.x = side;
    mirror.position.set(side * 0.17, 0.16, 0.16);
    const arm = new Group();
    arm.rotation.order = 'YZX';
    const skin = kit.mat(PAINT.skin);
    const wing = kit.mat(PAINT.wing, { side: DoubleSide });
    const tip = kit.mat(PAINT.wingTip, { side: DoubleSide });
    arm.add(
      new Mesh(
        kit.shape('sky-dragon-arm', () => {
          const shape = new Shape();
          shape.moveTo(-0.04, 0.03);
          shape.quadraticCurveTo(0.24, 0.17, 0.5, 0.14);
          shape.lineTo(0.49, -0.44);
          shape.quadraticCurveTo(0.37, -0.32, 0.24, -0.44);
          shape.quadraticCurveTo(0.12, -0.33, -0.05, -0.4);
          shape.closePath();
          return flat(shape);
        }),
        wing,
      ),
      kit.rod(skin, new Vector3(-0.04, 0.015, 0.03), new Vector3(0.5, 0.015, 0.14), 0.042, 0.028),
      kit.rod(skin, new Vector3(0.5, 0.012, 0.14), new Vector3(0.24, 0.012, -0.42), 0.02, 0.008),
    );
    const hand = new Group();
    hand.position.set(0.5, 0, 0.14);
    hand.add(
      new Mesh(
        kit.shape('sky-dragon-hand', () => {
          const shape = new Shape();
          shape.moveTo(0, 0);
          shape.quadraticCurveTo(0.34, 0.08, 0.66, -0.16);
          shape.quadraticCurveTo(0.5, -0.22, 0.42, -0.46);
          shape.quadraticCurveTo(0.29, -0.4, 0.2, -0.6);
          shape.quadraticCurveTo(0.1, -0.48, -0.01, -0.58);
          shape.closePath();
          return flat(shape);
        }),
        tip,
      ),
      kit.rod(skin, new Vector3(0, 0.015, 0), new Vector3(0.34, 0.015, 0.02), 0.028, 0.018),
      kit.rod(skin, new Vector3(0.34, 0.015, 0.02), new Vector3(0.66, 0.012, -0.16), 0.018, 0.006),
      kit.rod(skin, new Vector3(0, 0.012, 0), new Vector3(0.42, 0.012, -0.45), 0.02, 0.006),
      kit.rod(skin, new Vector3(0, 0.012, 0), new Vector3(0.2, 0.012, -0.59), 0.02, 0.006),
      kit.blob(kit.mat(PAINT.spike), 0.022, 0.022, 0.06, 0.01, 0.02, 0.05),
    );
    arm.add(hand);
    mirror.add(arm);
    this.arms.push(arm);
    this.hands.push(hand);
    this.body.add(mirror);
  }
}

/** A thin sheet lying flat: the outline's second number runs along z. */
function flat(shape: Shape) {
  const sheet = new ExtrudeGeometry(shape, { depth: 0.012, bevelEnabled: false, curveSegments: 6 });
  sheet.translate(0, 0, -0.006);
  return sheet.rotateX(Math.PI / 2);
}

/** A steady scatter from the clock, so blinks do not come in time. */
const n1 = (t: number) => Math.abs(Math.sin(t * 12.9898) * 43758.5453) % 97;
