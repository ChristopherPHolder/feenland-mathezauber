import { Group, InstancedMesh, Object3D, OctahedronGeometry } from 'three';
import { clamp01, FollowChain, impactSquash, smooth, Spring, squashStretch } from '../motion';
import type { Dragon } from '../../../core/dragons/dragons';
import type { Outfit } from '../../../core/dragons/treasures';
import { buildBaby, buildGrand, buildYoung } from './dragon-forms';
import { DragonRig, paint, paints } from './dragon-parts';
import { buildTreasure } from './dragon-treasures';
import { mergeStatic } from '../merge-static';

export { RAINBOW } from './dragon-parts';

/** Crouch, hop and land: how long a cheer takes, and when its feet leave and touch the ground. */
const CROUCH = 0.13;
const LAND = 0.7;
const HOP_HEIGHT = 0.34;
/** The happy wiggle after praise. */
const WIGGLE = 0.95;
/** The first big stretch of a new hatchling. */
const STRETCH = 1.05;
/** A blink: eyes shut fast and open a little slower. */
const BLINK = 0.17;
/** Curled up: how far the tail wraps round in all, and how the head tucks towards it. */
const CURL_TAIL = 3.2;
const CURL_HEAD_YAW = -0.7;
const CURL_HEAD_PITCH = 0.42;

const pose = new Object3D();

/** A quick 0..1..0 hump over `length` seconds from `start`. */
const hump = (t: number, start: number, length: number) => {
  const x = (t - start) / length;
  return x <= 0 || x >= 1 ? 0 : Math.sin(x * Math.PI);
};

/**
 * A dragon built from soft shapes, in one of its three forms: the chubby hatchling, the lean
 * young dragon standing tall, and the four-legged final form. Each form has its own body and
 * shows its family more strongly.
 *
 * `update` brings it to life: it breathes, blinks, looks round and back at the child, and its
 * tail and wings swing with follow-through, so every hop sweeps down the tail and the tip whips
 * last. `cheer` is a hop with a crouch first and a squash on landing, `wiggle` a happy shimmy,
 * `stretch` a new hatchling's first big stretch and `look` turns its head.
 */
export class DragonModel {
  readonly root = new Group();
  /** A sleeping dragon keeps its eyes shut, for a nap after a lost duel. */
  sleeping = false;
  /**
   * 0 standing, 1 curled up: the body settles low, the head tucks down and round towards the
   * tail, the tail wraps round to the front and the wings fold. Ease it in from the outside.
   */
  curl = 0;
  private readonly rig: DragonRig;
  private readonly specks?: InstancedMesh;
  private readonly spots: readonly (readonly [number, number, number])[] = [];
  private readonly phase = Math.random() * 10;
  private cheerAt = -10;
  private wiggleAt = -10;
  private stretchAt = -10;
  private blinkAt = 1.5;
  private nextBlink = 1.5;
  private lookUntil = -10;
  private nextGlance = 2;
  private last?: number;
  private readonly headRest: { x: number; y: number; z: number };
  private readonly headLift: number;
  private readonly tailRest: Float64Array;
  private readonly yaw = new Spring(0, { frequency: 1.6, damping: 0.62 });
  private readonly pitch = new Spring(0, { frequency: 1.8, damping: 0.6 });
  private readonly wagChain: FollowChain;
  private readonly liftChain: FollowChain;
  /** Each wing chases its beat through a spring, so it lags a flap and overshoots its end. */
  private readonly wingSprings = [
    new Spring(0, { frequency: 4.5, damping: 0.32 }),
    new Spring(0, { frequency: 4.2, damping: 0.32 }),
  ];
  private lookYaw = 0;
  private lookPitch = 0;

  constructor(
    readonly dragon: Dragon,
    /** 0 the hatchling, 1 the young form, 2 the final form. */
    readonly stage = 0,
    /** The treasures it wears. */
    readonly outfit: Outfit = {},
  ) {
    this.rig = {
      dragon,
      trim: (dragon.mix?.wings ?? dragon).element,
      body: new Group(),
      head: new Group(),
      wings: [],
      tail: [],
      eyes: [],
      flames: [],
      flap: 'y',
      covered: !!outfit.head,
      seats: { head: new Group(), neck: new Group() },
    };
    this.root.add(this.rig.body);
    const colours = paints(dragon);
    const build = [buildBaby, buildYoung, buildGrand][stage] ?? buildBaby;
    const spots = build(this.rig, colours);
    const { head, tail, wings, eyes, flames, seats } = this.rig;
    if (outfit.head) seats.head.add(buildTreasure(outfit.head));
    if (outfit.neck) seats.neck.add(buildTreasure(outfit.neck, stage ? 0.12 : 0.62));
    this.headRest = { x: head.rotation.x, y: head.rotation.y, z: head.rotation.z };
    this.headLift = head.position.y;
    this.tailRest = Float64Array.from(tail, (segment) => segment.rotation.x);
    // Longer tails swing slower and whip harder at the tip.
    this.wagChain = new FollowChain(tail.length, { frequency: 2.4, damping: 0.32, falloff: 0.9 });
    this.liftChain = new FollowChain(tail.length, { frequency: 2.8, damping: 0.38, falloff: 0.9 });

    const moving = new Set<Object3D>([head, ...wings, ...tail, ...eyes, ...flames]);
    if (dragon.starlight) {
      // Starlight dragons are sprinkled with tiny glowing stars, all in one draw call.
      const glow = paint('#fff3b0', { emissive: '#ffe27a', emissiveIntensity: 0.9 });
      this.specks = new InstancedMesh(new OctahedronGeometry(0.035), glow, spots.length);
      this.specks.castShadow = true;
      this.spots = spots;
      this.rig.body.add(this.specks);
      moving.add(this.specks);
    }
    // Hundreds of soft shapes become a few meshes per moving part.
    mergeStatic(this.rig.body, moving);
  }

  /** A happy hop with a flap, for a hatch or a cheer: a crouch first, a squash on landing. */
  cheer(now: number) {
    this.cheerAt = now;
    this.look(0, -0.16, now, 1);
  }

  /** A happy shimmy from head to tail, for praise. */
  wiggle(now: number) {
    this.wiggleAt = now;
  }

  /** A new hatchling's first big stretch: up tall, wings wide, eyes shut, then a little shake. */
  stretch(now: number) {
    this.stretchAt = now;
  }

  /** Blinks now (and once more just after, when `twice`). */
  blink(now: number, twice = false) {
    this.blinkAt = now;
    this.nextBlink = twice ? now + 0.32 : now + 3;
  }

  /**
   * Turns the head by `yaw` (left is negative) and `pitch` (up is negative) from looking at
   * the child, holding it for `hold` seconds before it looks round on its own again.
   */
  look(yaw: number, pitch: number, now: number, hold = 1.5) {
    this.lookYaw = yaw;
    this.lookPitch = pitch;
    this.lookUntil = now + hold;
  }

  /** `calm` holds the idle sway, breathing and glances; hops, blinks and looks stay. */
  update(now: number, blink = true, calm = false) {
    const dt = this.last === undefined ? 0 : Math.min(0.1, Math.max(0, now - this.last));
    const first = this.last === undefined;
    this.last = now;
    const { body, head, wings, tail, eyes, flames, flap } = this.rig;
    const t = now + this.phase;
    const idle = calm || this.sleeping ? 0 : 1;

    // The hop: a crouch, a stretched leap, a squash on landing.
    const since = now - this.cheerAt;
    let lift = 0;
    let stretch = 1;
    if (since >= 0 && since < CROUCH) {
      stretch = 1 - 0.14 * smooth(since / CROUCH);
    } else if (since >= CROUCH && since < LAND) {
      const x = (since - CROUCH) / (LAND - CROUCH);
      lift = Math.sin(x * Math.PI) * HOP_HEIGHT;
      stretch = 1 + 0.13 * Math.cos(x * Math.PI);
    } else if (since >= LAND) {
      stretch = impactSquash(since, LAND, 0.2, 0.45);
    }
    const hopping = since >= 0 && since < LAND + 0.45;

    // The first stretch: wind up, reach tall with the wings wide, relax with a shake.
    const reach = this.stretchAmount(now - this.stretchAt);
    stretch *= 1 + reach * 0.13;

    // The wiggle: a quick shimmy that fades.
    const w = now - this.wiggleAt;
    const shimmy = w >= 0 && w < WIGGLE ? Math.sin(w * 19) * (1 - w / WIGGLE) ** 1.5 : 0;

    // Breathing: the chest rises and falls, slower and deeper while asleep.
    const breathRate = this.sleeping ? 1.1 : 2.1;
    const breath = this.sleeping ? Math.sin(t * breathRate) : Math.sin(t * breathRate) * idle;
    stretch *= 1 + breath * (this.sleeping ? 0.03 : 0.016);
    const curl = clamp01(this.curl);
    stretch *= 1 - 0.16 * curl;
    squashStretch(stretch, body.scale);
    body.position.y = lift - 0.04 * curl;
    body.rotation.z = shimmy * 0.13;
    body.rotation.y = shimmy * 0.08;

    // Looking: hold a look, else glance round now and then and come back to the child.
    if (now > this.lookUntil) {
      if (idle && now > this.nextGlance) {
        const roll = Math.abs(Math.sin(t * 12.9898) * 43758.5453) % 1;
        const atChild = roll < 0.4;
        this.lookYaw = atChild ? 0 : (roll - 0.7) * 1.3;
        this.lookPitch = atChild ? -0.04 : ((roll * 7) % 1) * 0.24 - 0.1;
        this.nextGlance = now + 1.8 + roll * 2.4;
      } else if (!idle) {
        this.lookYaw = 0;
        this.lookPitch = 0;
      }
    }
    if (first) {
      this.yaw.snap(this.lookYaw);
      this.pitch.snap(this.lookPitch);
    }
    const yaw = this.yaw.step(dt, this.lookYaw);
    const pitch = this.pitch.step(dt, this.lookPitch - reach * 0.38);
    head.rotation.y = this.headRest.y + yaw + CURL_HEAD_YAW * curl;
    head.rotation.x =
      this.headRest.x + pitch + Math.sin(t * 0.7) * 0.03 * idle + CURL_HEAD_PITCH * curl;
    // A curious tilt while looking aside, and a bob that trails the breath.
    head.rotation.z =
      this.headRest.z - yaw * 0.25 + Math.sin(t * 0.9) * 0.04 * idle + shimmy * -0.16;
    head.position.y = this.headLift + Math.sin(t * breathRate - 0.7) * 0.008 * (idle || 0.6);

    // Wings: a slow idle beat, fast flaps in the air, wide open in a stretch, folded in a crouch.
    const flapping = hopping || (w >= 0 && w < WIGGLE * 0.6);
    const beat = flapping
      ? Math.sin(t * 17) * 0.5
      : Math.sin(t * 2.6) * 0.12 * idle + breath * 0.04;
    const crouched = since >= 0 && since < CROUCH ? -0.25 : 0;
    for (const [index, hinge] of wings.entries()) {
      const side = index ? 1 : -1;
      const spring = this.wingSprings[index] ?? this.wingSprings[0]!;
      const target = beat + crouched + reach * 0.75 - 0.3 * curl;
      if (first) spring.snap(target);
      const angle = spring.step(dt, target);
      if (flap === 'y') {
        hinge.rotation.y = side * (0.25 + angle);
        hinge.rotation.z = side * (-0.1 - reach * 0.25);
      } else {
        hinge.rotation.z = side * (-0.15 + angle * 0.8);
      }
    }

    // The tail: wag and lift travel down the links, so the tip whips last.
    const wag = Math.sin(t * 1.7) * 0.22 * idle + shimmy * 0.9 + yaw * -0.5;
    const rise = -lift * 1.4 + (stretch - 1) * -1.2 - reach * 0.35 + breath * 0.03;
    if (first) {
      this.wagChain.snap(wag);
      this.liftChain.snap(rise);
    }
    const wags = this.wagChain.step(dt, wag);
    const lifts = this.liftChain.step(dt, rise);
    // Curled up, the tail sweeps round to the front a little more at every link.
    const wrap = (CURL_TAIL * curl) / Math.max(1, tail.length);
    for (const [index, segment] of tail.entries()) {
      segment.rotation.y =
        (index ? 0 : wag) + (wags[index] ?? 0) * 1.6 + (index ? wag * 0.12 : 0) + wrap;
      segment.rotation.x =
        (this.tailRest[index] ?? 0) * (1 - 0.6 * curl) +
        (index ? 0 : rise * 0.4) +
        (lifts[index] ?? 0) * 1.4;
    }

    // Blinks: shut fast, open slower; happy squints in a hop or a wiggle; shut in a stretch.
    if (blink && now > this.nextBlink) {
      this.blinkAt = now;
      this.nextBlink = now + 2.4 + ((((t * 7.3) % 1) + 1) % 1) * 2.6;
    }
    const b = now - this.blinkAt;
    const blinkShut =
      blink && b >= 0 && b < BLINK ? (b < 0.06 ? b / 0.06 : 1 - (b - 0.06) / 0.11) : 0;
    const squint = Math.max(hump(since, CROUCH, LAND), w >= 0 && w < WIGGLE ? 1 - w / WIGGLE : 0);
    const shut = this.sleeping ? 1 : Math.max(blinkShut, reach > 0.4 ? 1 : 0, squint * 0.6);
    for (const eye of eyes) eye.scale.y = (1 - 0.88 * clamp01(shut)) * eye.scale.x;

    for (const [index, flame] of flames.entries())
      flame.scale.setScalar(1 + Math.sin(t * 9 + index) * 0.12);
    if (this.specks) {
      for (const [index, [x, y, z]] of this.spots.entries()) {
        pose.position.set(x, y, z);
        pose.rotation.set(0, t * 2 + index, 0);
        pose.scale.setScalar(0.7 + Math.abs(Math.sin(t * 2.5 + index)) * 0.6);
        pose.updateMatrix();
        this.specks.setMatrixAt(index, pose.matrix);
      }
      this.specks.instanceMatrix.needsUpdate = true;
    }
  }

  /** 0 at rest, 1 at the top of the first stretch. */
  private stretchAmount(since: number): number {
    if (since < 0 || since >= STRETCH) return 0;
    if (since < 0.22) return -0.25 * smooth(since / 0.22);
    if (since < 0.72) return -0.25 + 1.25 * smooth((since - 0.22) / 0.28);
    return 1 - smooth((since - 0.72) / (STRETCH - 0.72));
  }
}
